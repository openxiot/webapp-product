import {Component, EventEmitter, inject, Input, Output, signal, ViewContainerRef} from '@angular/core';
import {ControlValueAccessor, NG_VALUE_ACCESSOR} from '@angular/forms';
import {NzButtonModule} from 'ng-zorro-antd/button';
import {NzInputModule} from 'ng-zorro-antd/input';
import {NzTooltipModule} from 'ng-zorro-antd/tooltip';
import {NzIconModule} from 'ng-zorro-antd/icon';
import {NzTagModule} from 'ng-zorro-antd/tag';
import {NzModalService} from 'ng-zorro-antd/modal';
import {NzColDirective, NzRowDirective} from 'ng-zorro-antd/grid';
import {TranslatePipe} from '@ngx-translate/core';
import {Property, PropertyTemplate, Service, ServiceTemplate} from '@openxiot/xiot-core-spec-ts';
import {
  SelectMemberComponent
} from '../../../../../../../../../common/dialog/instance/select/member/select.member.component';
import {SelectMember} from '../../../../../../../../../common/dialog/instance/select/member/SelectMember';
import {MainI18nService} from '../../../../../../../../../service/i18n.service';

/**
 * 模板组合属性的「成员列表」：值就是成员属性的 piid 数组（PropertyTemplate.members）。
 * 只读时仅展示成员（描述 + ID），可编辑时可增删，变更通过 changed 冒泡给属性详情发 updateProperty。
 */
@Component({
  selector: 'template-property-members',
  templateUrl: './template.property.members.component.html',
  styleUrl: './template.property.members.component.less',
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
      useExisting: TemplatePropertyMembersComponent,
      multi: true
    },
    NzModalService
  ]
})
export class TemplatePropertyMembersComponent implements ControlValueAccessor {

  @Input({required: true}) service!: ServiceTemplate;
  @Input({required: true}) property!: PropertyTemplate;
  @Input() updatable: boolean = true;
  @Output() changed: EventEmitter<void> = new EventEmitter<void>();

  private i18n = inject(MainI18nService);

  /** 内部维护的成员 piid 数组，绝不与模型共享引用。 */
  private _value = signal<number[]>([]);

  isDisabled = false;

  onChange: (value: number[]) => void = () => {};
  onTouched: () => void = () => {};

  constructor(
    private modal: NzModalService,
    private viewContainerRef: ViewContainerRef,
  ) {
  }

  get value(): number[] {
    return this._value();
  }

  set value(val: number[]) {
    if (val !== this._value()) {
      this._value.set(val);
      this.onChange(val);
      this.changed.emit();
    }
    this.onTouched();
  }

  writeValue(obj: any): void {
    if (obj !== undefined && obj !== null && obj !== this._value()) {
      this._value.set([...(obj as number[])]);
    }
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState?(isDisabled: boolean): void {
    this.isDisabled = isDisabled;
  }

  addMemberItem(): void {
    // SelectMember 的静态类型是实例对象，但成员选择只用到 properties/getProperties/members，
    // 模板对象在运行时同样满足，这里做类型转换复用同一个选择弹窗。
    const modal = this.modal.create<SelectMemberComponent, SelectMember, Set<number>>({
      nzTitle: this.i18n.translate.instant('选择属性作为成员'),
      nzContent: SelectMemberComponent,
      nzViewContainerRef: this.viewContainerRef,
      nzData: new SelectMember(
        this.service as unknown as Service,
        this.property as unknown as Property,
        this.i18n.getCurrentLang(),
      ),
      nzFooter: [
        {
          label: this.i18n.translate.instant('取消'),
          onClick: component => component!.cancel()
        },
        {
          label: this.i18n.translate.instant('确认'),
          danger: true,
          type: 'primary',
          onClick: component => component!.ok()
        }
      ],
    });

    modal.afterClose.subscribe(result => {
      if (!result) {
        return;
      }
      // 弹窗返回全量选中集合：排序后一次性写入，只冒泡一次 updateProperty。
      const members = Array.from(result)
        .filter(iid => this.service.properties.has(iid))
        .sort((a, b) => a - b);
      this._value.set(members);
      // 必须通知 FormControl，否则父组件读到的是加入前的旧数组，updateProperty 会丢成员。
      this.onChange(members);
      this.onTouched();
      this.changed.emit();
    });
  }

  removeMember(iid: number): void {
    const index = this._value().indexOf(iid);
    if (index < 0) {
      return;
    }
    const next = [...this._value()];
    next.splice(index, 1);
    this._value.set(next);
    this.onChange(next);
    this.onTouched();
    this.changed.emit();
  }

  getPropertyName(iid: number): string {
    const p = this.service.properties.get(iid);
    if (!p) {
      return this.i18n.translate.instant('未知属性');
    }
    return p.description.get(this.i18n.getCurrentLang()) || p.type.name;
  }
}
