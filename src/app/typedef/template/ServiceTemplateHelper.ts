import {
  ActionDefinition,
  ActionTemplate,
  ActionType,
  Argument,
  EventDefinition,
  EventTemplate,
  EventType,
  PropertyDefinition,
  PropertyTemplate,
  PropertyType,
  ServiceTemplate
} from '@openxiot/xiot-core-spec-ts';

export class ServiceTemplateHelper {

  constructor(
    public service: ServiceTemplate,
    public properties: Map<string, PropertyDefinition> = new Map<string, PropertyDefinition>(),
    public actions: Map<string, ActionDefinition> = new Map<string, ActionDefinition>(),
    public events: Map<string, EventDefinition> = new Map<string, EventDefinition>()
  ) {
  }

  public addPropertyDefinitions(defs: PropertyDefinition[], version: number) {
    // 每次重新取 max + 1：组合属性会顺带新增成员属性，固定递增的计数器会与成员 piid 撞车。
    for (let def of defs) {
      this.addProperty(this.getMaxPropertyIID() + 1, def, true, version);
    }
  }

  public addActionDefinitions(defs: ActionDefinition[], version: number) {
    let iid = this.getMaxActionIID() + 1;

    for (let def of defs) {
      if (this.addAction(iid, def, true, version)) {
        iid++;
      } else {
        console.error('addAction failed');
      }
    }
  }

  public addEventDefinitions(defs: EventDefinition[], version: number) {
    let iid = this.getMaxEventIID() + 1;

    for (let def of defs) {
      if (this.addEvent(iid, def, true, version)) {
        iid++;
      } else {
        console.error('addEvent failed');
      }
    }
  }

  public addProperty(iid: number, def: PropertyDefinition, required: boolean, version: number): boolean {
    const vendor: string = this.service?.type.organization || "null";
    const model: string = this.service?.type.model || "null";
    const t = new PropertyType(def.type.toString() + ":" + vendor + ":" + model + ":" + version);
    const description = def.description;
    const source: string = ''; //  todo：这TM个是啥？

    const property = new PropertyTemplate(
      iid,
      t,
      description,
      def.format,
      def.access,
      def.constraintValue,
      def.unit,
      [],
      required,
      source,
    );

    // 先落库再解析成员：成员 piid 取 max+1，组合属性自己已占住 iid，不会被成员覆盖。
    this.service.properties.set(iid, property);

    // 组合属性：保证成员属性都在本 service 中，members 记录成员的实际 piid。
    if (def.members && def.members.length > 0) {
      const members: number[] = [];
      for (const member of def.members) {
        members.push(this.resolveMember(member, version));
      }
      property.members = members;
    }

    return true;
  }

  /**
   * 保证组合属性的成员在 service 中存在：
   *  - 已有同名属性（按 type.name 匹配）→ 复用其 piid；
   *  - 没有 → 用定义目录里的成员定义新增一条（目录缺失时退化为仅含 type 的默认定义并告警）；
   *  - 成员本身也是组合属性时递归补充它自己的成员。
   */
  private resolveMember(member: PropertyType, version: number): number {
    const found = this.findProperty(member);
    if (found) {
      return found.iid;
    }

    let def = this.properties.get(member.name);
    if (!def) {
      console.error('member property definition not found: ' + member.toString());
      def = new PropertyDefinition(member, new Map<string, string>());
    }

    // 成员属性自身先以 max+1 落库，再递归解析其成员（自引用会命中 findProperty 而终止）。
    const memberIid = this.getMaxPropertyIID() + 1;
    this.addProperty(memberIid, def, true, version);
    return memberIid;
  }

  private findProperty(type: PropertyType): PropertyTemplate | undefined {
    for (let property of this.service.getProperties()) {
      if (property.type.name === type.name) {
        return property;
      }
    }

    return undefined;
  }

  private addArgument(def: PropertyDefinition, required: boolean, version: number): number {
    const iid = this.getMaxPropertyIID() + 1;
    this.addProperty(iid, def, true, version);
    return iid;
  }

  public addAction(iid: number, def: ActionDefinition, required: boolean, version: number): boolean {
    const vendor: string = this.service.type.organization || "null";
    const model: string = this.service.type.model || "null";
    const t = new ActionType(def.type.toString() + ":" + vendor + ":" + model + ":" + version);
    const description = def.description;
    const source: string = ''; //  todo：这TM个是啥？
    const argumentsIn: Argument[] = [];
    const argumentsOut: Argument[] = [];

    for (let arg of def.in) {
      const found = this.findProperty(arg.type);
      if (found) {
        argumentsIn.push(Argument.of(found.iid, arg.minRepeat, arg.maxRepeat));
      } else {
        const p = this.properties.get(arg.type.name);
        if (p) {
          const iid = this.addArgument(p, true, version)
          argumentsIn.push(Argument.of(iid, arg.minRepeat, arg.maxRepeat));
        } else {
          console.log('error: property not found: ' + arg.type.toString())
        }
      }
    }

    for (let arg of def.out) {
      const found = this.findProperty(arg.type);
      if (found) {
        argumentsOut.push(Argument.of(found.iid, arg.minRepeat, arg.maxRepeat));
      } else {
        const p = this.properties.get(arg.type.name);
        if (p) {
          const iid = this.addArgument(p, true, version)
          argumentsOut.push(Argument.of(iid, arg.minRepeat, arg.maxRepeat));
        } else {
          console.log('error: property not found: ' + arg.type.toString())
        }
      }
    }

    const action = new ActionTemplate(
      iid,
      required,
      t,
      description,
      argumentsIn,
      argumentsOut,
      source,
    );

    this.service.actions.set(iid, action);

    return true;
  }

  public addEvent(iid: number, def: EventDefinition, required: boolean, version: number): boolean {
    const vendor: string = this.service.type.organization || "null";
    const model: string = this.service.type.model || "null";
    const t = new EventType(def.type.toString() + ":" + vendor + ":" + model + ":" + version);
    const description = def.description;
    const source: string = ''; //  todo：这TM个是啥？
    const args: Argument[] = [];

    for (let arg of def.arguments) {
      const found = this.findProperty(arg.type);
      if (found) {
        args.push(Argument.of(found.iid, arg.minRepeat, arg.maxRepeat));
      } else {
        const p = this.properties.get(arg.type.name);
        if (p) {
          const iid = this.addArgument(p, true, version)
          args.push(Argument.of(iid, arg.minRepeat, arg.maxRepeat));
        } else {
          console.log('error: property not found: ' + arg.type.toString())
        }
      }
    }

    const event = new EventTemplate(
      iid,
      required,
      t,
      description,
      args,
      source,
    );

    this.service.events.set(iid, event);

    return true;
  }

  /** 下一个可用的属性 piid（组合属性会顺带新增成员，外部递增计数器需以此为续点）。 */
  public nextPropertyIID(): number {
    return this.getMaxPropertyIID() + 1;
  }

  private getMaxPropertyIID() {
    let iid: number = 1;

    for (let item of this.service.getProperties()) {
      if (item.iid > iid) {
        iid = item.iid;
      }
    }

    return iid;
  }

  private getMaxActionIID() {
    let iid: number = 1;

    for (let item of this.service.getActions()) {
      if (item.iid > iid) {
        iid = item.iid;
      }
    }

    return iid;
  }

  private getMaxEventIID() {
    let iid: number = 1;

    for (let item of this.service.getEvents()) {
      if (item.iid > iid) {
        iid = item.iid;
      }
    }

    return iid;
  }
}
