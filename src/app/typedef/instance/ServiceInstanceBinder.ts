import {
  Access,
  Action,
  ActionDefinition,
  Argument,
  DataFormat,
  Event,
  EventDefinition,
  Property,
  PropertyDefinition,
  PropertyType,
  Service,
} from '@openxiot/xiot-core-spec-ts';

/**
 * 产品功能（DeviceInstance）里「添加服务」时，把服务定义中方法与事件的参数绑定到实例属性。
 *
 * 背景：服务定义可以声明方法与事件，而它们参数引用的属性不一定写在
 * requiredProperties/optionalProperties 里。只按后两者建 service，会出现
 * 服务里方法/事件参数指向不存在的 piid（详情里显示 "?"）。这里在参数落地时：
 *  - 服务里已有同名属性 → 直接复用其 piid；
 *  - 没有 → 按属性定义目录补一条实例属性，access 固定为不可读、不可写（不可通知）。
 * 组合属性依赖同理，成员属性也一并补齐。
 */
export class ServiceInstanceBinder {

  private readonly piidByName = new Map<string, number>();
  private nextPiid: number;

  constructor(
    private readonly service: Service,
    private readonly propertyDefinitions: Map<string, PropertyDefinition>,
    private readonly actionDefinitions: Map<string, ActionDefinition>,
    private readonly eventDefinitions: Map<string, EventDefinition>,
    private readonly makePropertyType: (type: PropertyType) => PropertyType,
    private readonly language: string,
    firstPiid: number,
  ) {
    this.nextPiid = Math.max(1, firstPiid);
    for (const property of this.service.properties.values()) {
      this.piidByName.set(property.type.name, property.iid);
    }
  }

  /** 下一个可用的属性 piid（补齐依赖属性后调用方若还要续排，以此为起点）。 */
  get nextPropertyIID(): number {
    return this.nextPiid;
  }

  /**
   * 服务里已有的组合属性补齐成员 piid：成员已有同名属性则复用，缺失则按定义目录补加。
   * 非组合属性 / 已解析过成员的属性跳过。
   */
  fillCombinationMembers(): void {
    for (const property of [...this.service.properties.values()]) {
      this.resolveMembers(property);
    }
  }

  /** 绑定方法 in/out 参数；参数依赖的属性不在服务里时自动补一条不可读/不可写的属性。 */
  bindAction(action: Action): void {
    const def = this.actionDefinitions.get(action.type.name);
    if (!def) return;

    action.in.clear();
    for (const arg of def.in) {
      const piid = this.resolveProperty(arg.type);
      action.in.set(piid, Argument.of(piid, arg.minRepeat, arg.maxRepeat));
    }

    action.out.clear();
    for (const arg of def.out) {
      const piid = this.resolveProperty(arg.type);
      action.out.set(piid, Argument.of(piid, arg.minRepeat, arg.maxRepeat));
    }
  }

  /** 绑定事件参数；依赖属性缺失时同 bindAction。 */
  bindEvent(event: Event): void {
    const def = this.eventDefinitions.get(event.type.name);
    if (!def) return;

    event.arguments.clear();
    for (const arg of def.arguments) {
      const piid = this.resolveProperty(arg.type);
      event.arguments.set(piid, Argument.of(piid, arg.minRepeat, arg.maxRepeat));
    }
  }

  /** 按 type.name 解析属性 piid；缺失时补加属性（不可读、不可写）。 */
  private resolveProperty(type: PropertyType): number {
    const existing = this.piidByName.get(type.name);
    if (existing !== undefined) return existing;

    const def = this.propertyDefinitions.get(type.name);
    const property = this.newProperty(type, def);

    property.iid = this.nextPiid++;
    this.service.properties.set(property.iid, property);
    this.piidByName.set(type.name, property.iid);

    // 先注册再解析成员：自引用/环引用会命中已注册的自己而终止。
    if (def) this.resolveMembers(property);
    return property.iid;
  }

  /** 组合属性按定义 members 写入成员 piid；resolveProperty 负责补加缺失成员。 */
  private resolveMembers(property: Property, visiting: Set<string> = new Set<string>()): void {
    if (property.members.length > 0) return;

    const def = this.propertyDefinitions.get(property.type.name);
    if (!def || def.members.length === 0) return;

    if (visiting.has(property.type.name)) return;
    visiting.add(property.type.name);

    const members: number[] = [];
    for (const member of def.members) {
      members.push(this.resolveProperty(member));
    }

    property.members = members;
    visiting.delete(property.type.name);
  }

  /**
   * 自动补入的属性：不可读、不可写（不可通知）。
   * 定义目录缺失时退化为 BOOL + "not found" 描述，与对话框里 toProperty 的兜底一致。
   */
  private newProperty(type: PropertyType, def: PropertyDefinition | undefined): Property {
    const instanceType = this.makePropertyType(type);

    if (def) {
      return new Property(
        0,
        instanceType,
        def.description,
        def.format,
        Access.of(false, false, false),
        def.constraintValue,
        def.unit,
        [],
      );
    }

    const description = new Map<string, string>();
    description.set(this.language, 'not found: ' + type.name);

    return new Property(
      0,
      instanceType,
      description,
      DataFormat.BOOL,
      Access.of(false, false, false),
      null,
      null,
      [],
    );
  }
}
