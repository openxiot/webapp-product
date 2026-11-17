import {Component, EventEmitter, Input, Output, signal, ViewContainerRef} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from '@angular/forms';
import {NzButtonModule} from 'ng-zorro-antd/button';
import {NzInputModule} from 'ng-zorro-antd/input';
import {NzTooltipModule} from 'ng-zorro-antd/tooltip';
import {NzIconModule} from 'ng-zorro-antd/icon';
import {NzTagModule} from 'ng-zorro-antd/tag';
import {NzModalService} from 'ng-zorro-antd/modal';
import {PropertyDefinition} from '@openxiot/xiot-core-spec-ts';
import {NzColDirective, NzRowDirective} from 'ng-zorro-antd/grid';
import {PropertyDefinitionSelector} from '../../../../../dialog/definition/select/property/PropertyDefinitionSelector';
import {PropertyDefinitionSelectComponent} from '../../../../../dialog/definition/select/property/property.definition.select.component';
import {TranslatePipe} from '@ngx-translate/core';
import {MainI18nService} from '../../../../../../service/i18n.service';

@Component({
  selector: 'property-definition-members',
  templateUrl: './property.definition.members.component.html',
  styleUrl: './property.definition.members.component.less',
  standalone: true,
  imports: [
    NzButtonModule,
    NzInputModule,
    NzTooltipModule,
    NzIconModule,
    NzTagModule,
    NzColDirective,
    NzRowDirective,
    TranslatePipe
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: PropertyDefinitionMembersComponent,
      multi: true
    },
    NzModalService
  ]
})
export class PropertyDefinitionMembersComponent implements ControlValueAccessor {

  @Input() updatable: boolean = true;
  @Input() properties: PropertyDefinition[] = [];
  @Output() changed: EventEmitter<void> = new EventEmitter<void>();

  // 组件内部维护的值
  private _value = signal<PropertyDefinition[]>([]);

  // 禁用状态
  isDisabled = false;

  // 定义变化回调和触摸回调
  onChange: (value: PropertyDefinition[]) => void = () => {};
  onTouched: () => void = () => {};

  constructor(
    private modal: NzModalService,
    private viewContainerRef: ViewContainerRef,
    public i18n: MainI18nService,
  ) {
  }

  // 获取当前值
  get value(): PropertyDefinition[] {
    return this._value();
  }

  // 设置当前值，并通知外部变化
  set value(val: PropertyDefinition[]) {
    if (val !== this._value()) {
      this._value.set(val);
      this.onChange(val); // 重要：通知外部表单值已变化
      this.changed.emit();
    }
    this.onTouched(); // 标记为已触摸
  }

  // --- ControlValueAccessor 接口方法 ---

  // 外部程序设置表单值（如 patchValue、setValue）时，Angular 会调用此方法
  writeValue(obj: any): void {
    if (obj !== undefined && obj !== null && obj !== this._value()) {
      this._value.set(obj);
    }
  }

  // 注册变化回调：Angular 提供给你一个函数，当内部值变化时，你需要调用它来通知外部
  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  // 注册触摸回调：Angular 提供给你一个函数，当组件被触摸（如blur）时，你需要调用它
  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  // 当表单控件的禁用状态变更时（如调用 control.disable()），Angular 会调用此方法
  setDisabledState?(isDisabled: boolean): void {
    this.isDisabled = isDisabled;
  }

  addMemberItem() {
    const exclusion = new Set(this._value().map(x => x.type.name));

    const modal = this.modal.create<PropertyDefinitionSelectComponent, PropertyDefinitionSelector, Set<PropertyDefinition>>({
      nzTitle: '选择属性作为成员',
      nzContent: PropertyDefinitionSelectComponent,
      nzViewContainerRef: this.viewContainerRef,
      nzData: new PropertyDefinitionSelector(this.properties, exclusion),
      nzFooter: [
        {
          label: '取消',
          onClick: component => component!.cancel()
        },
        {
          label: '确认',
          danger: true,
          type: 'primary',
          onClick: component => component!.ok()
        }
      ],
    });

    modal.afterClose.subscribe(result => {
      if (result) {
        // 合并本次选中到已有值，而不是整体替换 —— 否则每次添加都会丢先前已选的成员
        const merged = new Map<string, PropertyDefinition>();
        for (const item of this._value()) {
          merged.set(item.type.name, item);
        }
        const newItems = Array.from(result).sort((a, b) => a.type.name.localeCompare(b.type.name));
        for (const item of newItems) {
          merged.set(item.type.name, item);
        }
        this._value.set([...merged.values()]);
        this.onChange(this._value());
        this.onTouched();
        this.changed.emit();
      }
    });
  }

  addMember(def: PropertyDefinition) {
    console.log('addMember: ', def.type.toString());
    this._value.update(list => [...list, def]);
    this.changed.emit();
  }

  // 删除成员
  removeMember(def: PropertyDefinition): void {
    const index = this._value().indexOf(def);
    if (index > -1) {
      this._value.update(list => {
        const next = [...list];
        next.splice(index, 1);
        return next;
      });
      // 通知外部值已变化
      this.onChange(this._value());
      this.onTouched();
      this.changed.emit();
    }
  }
}
