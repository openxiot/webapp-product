import {
  Access,
  Action,
  ActionDefinition,
  ActionType,
  ArgumentDefinition,
  DataFormat,
  Event,
  EventDefinition,
  EventType,
  Property,
  PropertyDefinition,
  PropertyType,
  Service,
  ServiceType,
} from '@openxiot/xiot-core-spec-ts';
import {ServiceInstanceBinder} from './ServiceInstanceBinder';

/**
 * 回归测试（0.8.9）：
 * 产品功能页添加服务时，服务定义里方法/事件参数引用的属性若不在
 * requiredProperties/optionalProperties 中，此前不会被带进 service，参数 piid 悬空。
 * 修复后：参数绑定到已有属性；缺失的属性按定义目录自动补入（不可读、不可写）。
 */

const ORG = 'org1';
const MODEL = 'model1';

const ptDef = (name: string) => new PropertyType(`urn:test:property:${name}:00000000`);
const atDef = (name: string) => new ActionType(`urn:test:action:${name}:00000000`);
const etDef = (name: string) => new EventType(`urn:test:event:${name}:00000000`);
const st = (name: string) => new ServiceType(`urn:test:service:${name}:00000000:${ORG}:${MODEL}:1`);
const pt = (name: string) => new PropertyType(`urn:test:property:${name}:00000000:${ORG}:${MODEL}:1`);

function propDef(name: string, format: DataFormat = DataFormat.FLOAT): PropertyDefinition {
  const def = new PropertyDefinition(ptDef(name), new Map([['zh-CN', name]]));
  def.format = format;
  def.access = Access.of(true, true, true);
  return def;
}

function combinationDef(name: string, members: string[]): PropertyDefinition {
  const def = propDef(name, DataFormat.COMBINATION);
  def.members = members.map(m => ptDef(m));
  return def;
}

function property(iid: number, name: string): Property {
  return new Property(iid, pt(name), new Map([['zh-CN', name]]), DataFormat.FLOAT, Access.of(true, true, true));
}

function makeBinder(service: Service, firstPiid: number, defs: {
  properties?: PropertyDefinition[];
  actions?: ActionDefinition[];
  events?: EventDefinition[];
}): ServiceInstanceBinder {
  return new ServiceInstanceBinder(
    service,
    new Map((defs.properties ?? []).map(d => [d.type.name, d])),
    new Map((defs.actions ?? []).map(d => [d.type.name, d])),
    new Map((defs.events ?? []).map(d => [d.type.name, d])),
    type => new PropertyType(`urn:test:property:${type.name}:00000000:${ORG}:${MODEL}:1`),
    'zh-CN',
    firstPiid,
  );
}

function newService(properties: Property[] = []): Service {
  return new Service(1, st('svc'), new Map([['zh-CN', '服务']]), properties, [], []);
}

describe('ServiceInstanceBinder', () => {

  it('方法参数：已有属性复用 piid，缺失属性自动补入且不可读/不可写', () => {
    const service = newService([property(1, 'humidity')]);
    const action = new Action(1, new ActionType(`urn:test:action:read:00000000:${ORG}:${MODEL}:1`),
      new Map([['zh-CN', '读']]), [], []);

    const binder = makeBinder(service, 2, {
      properties: [propDef('humidity'), propDef('temperature')],
      actions: [new ActionDefinition(atDef('read'), new Map([['zh-CN', '读']]),
        [new ArgumentDefinition(ptDef('temperature'))], [new ArgumentDefinition(ptDef('humidity'))])],
    });

    binder.bindAction(action);

    // out 参数指向已有 humidity(piid 1)，不新增属性
    expect(action.out.size).toBe(1);
    expect([...action.out.values()][0].piid).toBe(1);

    // in 参数指向自动补入的 temperature(piid 2)
    expect(action.in.size).toBe(1);
    const piid = [...action.in.values()][0].piid;
    expect(piid).toBe(2);
    const added = service.properties.get(piid)!;
    expect(added.type.name).toBe('temperature');
    expect(added.access.isReadable).toBe(false);
    expect(added.access.isWritable).toBe(false);
    expect(added.access.isNotifiable).toBe(false);
  });

  it('事件参数：缺失属性自动补入并绑定 piid', () => {
    const service = newService();
    const event = new Event(1, new EventType(`urn:test:event:report:00000000:${ORG}:${MODEL}:1`),
      new Map([['zh-CN', '上报']]), []);

    const binder = makeBinder(service, 1, {
      properties: [propDef('speed')],
      events: [new EventDefinition(etDef('report'), new Map([['zh-CN', '上报']]),
        [new ArgumentDefinition(ptDef('speed'))])],
    });

    binder.bindEvent(event);

    expect(event.arguments.size).toBe(1);
    const piid = [...event.arguments.values()][0].piid;
    expect(piid).toBe(1);
    expect(service.properties.get(piid)!.type.name).toBe('speed');
    expect(service.properties.get(piid)!.access.isWritable).toBe(false);
  });

  it('同一属性被多个参数引用时只补一次', () => {
    const service = newService();
    const action = new Action(1, new ActionType(`urn:test:action:run:00000000:${ORG}:${MODEL}:1`),
      new Map([['zh-CN', '运行']]), [], []);

    const binder = makeBinder(service, 1, {
      properties: [propDef('speed')],
      actions: [new ActionDefinition(atDef('run'), new Map([['zh-CN', '运行']]),
        [new ArgumentDefinition(ptDef('speed')), new ArgumentDefinition(ptDef('speed'))], [])],
    });

    binder.bindAction(action);

    expect(service.properties.size).toBe(1);
    expect(action.in.size).toBe(1);
    expect(binder.nextPropertyIID).toBe(2);
  });

  it('组合属性依赖：补入组合属性并把成员 piid 写入 members', () => {
    const service = newService();
    const action = new Action(1, new ActionType(`urn:test:action:move:00000000:${ORG}:${MODEL}:1`),
      new Map([['zh-CN', '移动']]), [], []);

    const binder = makeBinder(service, 1, {
      properties: [combinationDef('coord', ['x', 'y']), propDef('x'), propDef('y')],
      actions: [new ActionDefinition(atDef('move'), new Map([['zh-CN', '移动']]),
        [new ArgumentDefinition(ptDef('coord'))], [])],
    });

    binder.bindAction(action);

    const coordPiid = [...action.in.values()][0].piid;
    const coord = service.properties.get(coordPiid)!;
    expect(coord.type.name).toBe('coord');
    expect(coord.members.length).toBe(2);
    expect(service.properties.get(coord.members[0])!.type.name).toBe('x');
    expect(service.properties.get(coord.members[1])!.type.name).toBe('y');
    // 自动补入的属性全部不可读/不可写
    for (const p of service.properties.values()) {
      expect(p.access.isReadable).toBe(false);
      expect(p.access.isWritable).toBe(false);
    }
  });

  it('fillCombinationMembers：已选组合属性按定义补齐成员，已有同名成员复用', () => {
    const coord = new Property(1, pt('coord'), new Map([['zh-CN', '坐标']]), DataFormat.COMBINATION,
      Access.of(true, true, true), null, null, []);
    const x = property(2, 'x');
    const service = newService([coord, x]);

    const binder = makeBinder(service, 3, {
      properties: [combinationDef('coord', ['x', 'y']), propDef('x'), propDef('y')],
    });

    binder.fillCombinationMembers();

    expect(coord.members).toEqual([2, 3]);
    expect(service.properties.get(3)!.type.name).toBe('y');
    expect(binder.nextPropertyIID).toBe(4);
  });

  it('属性定义目录缺失时：退化为 BOOL + not found 描述', () => {
    const service = newService();
    const event = new Event(1, new EventType(`urn:test:event:report:00000000:${ORG}:${MODEL}:1`),
      new Map([['zh-CN', '上报']]), []);

    const binder = makeBinder(service, 1, {
      // 定义目录里没有 missing
      events: [new EventDefinition(etDef('report'), new Map([['zh-CN', '上报']]),
        [new ArgumentDefinition(ptDef('missing'))])],
    });

    binder.bindEvent(event);

    const added = service.properties.get(1)!;
    expect(added.format).toBe(DataFormat.BOOL);
    expect(added.description.get('zh-CN')).toBe('not found: missing');
    expect(added.access.isReadable).toBe(false);
  });
});
