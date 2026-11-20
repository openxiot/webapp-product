import {Component, inject, provideZonelessChangeDetection} from '@angular/core';
import {NonNullableFormBuilder, ReactiveFormsModule} from '@angular/forms';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {NoopAnimationsModule} from '@angular/platform-browser/animations';
import {TranslateService} from '@ngx-translate/core';
import {provideNzIcons} from 'ng-zorro-antd/icon';
import {DeleteOutline, PlusOutline} from '@ant-design/icons-angular/icons';
import {
  Access,
  DataFormat,
  PropertyTemplate,
  PropertyType,
  ServiceTemplate,
  ServiceType,
} from '@openxiot/xiot-core-spec-ts';

import {TemplatePropertyMembersComponent} from './template.property.members.component';
import {MainI18nService} from '../../../../../../../../../service/i18n.service';

/**
 * 回归测试（0.8.8）：
 * 模板组合属性的成员在模型里是成员属性的 piid 数组（PropertyTemplate.members），
 * 属性详情此前没有成员列表（成员 UI 被注释），组合属性看起来「没有成员」。
 * 本测试锁定：members 能回填并显示成员描述 + ID，可增删，且变更通过 changed 冒泡。
 */

const LANG = 'en-US';

const pt = (name: string) => new PropertyType(`urn:test:property:${name}:00000000:org1:model1:1`);
const st = (name: string) => new ServiceType(`urn:test:service:${name}:00000000:org1:model1:1`);

function property(iid: number, name: string, description: string, format = DataFormat.FLOAT, members: number[] = []) {
  return new PropertyTemplate(iid, pt(name), new Map([[LANG, description]]), format,
    Access.of(true, true, true), null, null, members, false, '');
}

@Component({
  selector: 'template-property-members-host',
  standalone: true,
  imports: [ReactiveFormsModule, TemplatePropertyMembersComponent],
  template: `
    <form [formGroup]="form">
      <template-property-members
        formControlName="members"
        [service]="service"
        [property]="property"
        [updatable]="updatable"
        (changed)="changes = changes + 1"
      ></template-property-members>
    </form>
  `,
})
class HostComponent {
  private fb = inject(NonNullableFormBuilder);
  form = this.fb.group({
    members: this.fb.control<number[]>([]),
  });
  service!: ServiceTemplate;
  property!: PropertyTemplate;
  updatable = true;
  changes = 0;
}

describe('TemplatePropertyMembersComponent 组合成员列表', () => {

  let fixture: ComponentFixture<HostComponent>;
  let host: HostComponent;
  let combo: PropertyTemplate;

  beforeEach(async () => {
    const humidity = property(10, 'humidity', 'Humidity');
    const temperature = property(20, 'temperature', 'Temperature');
    combo = property(30, 'coord', 'Coord', DataFormat.COMBINATION, [10, 20]);
    const service = new ServiceTemplate(1, true, st('lights'), new Map([[LANG, 'Lights']]),
      [humidity, temperature, combo], [], [], false, false, false, '');

    await TestBed.configureTestingModule({
      imports: [NoopAnimationsModule],
      providers: [
        provideZonelessChangeDetection(),
        provideNzIcons([PlusOutline, DeleteOutline]),
        {
          provide: TranslateService,
          useValue: {
            instant: (key: string) => key,
            translate: (key: string) => () => key,
            getBrowserLang: () => 'en',
            use: () => undefined,
          },
        },
        {
          provide: MainI18nService,
          useValue: {
            getCurrentLang: () => LANG,
            translate: {instant: (key: string) => key},
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(HostComponent);
    host = fixture.componentInstance;
    host.service = service;
    host.property = combo;
  });

  it('回填 members 后显示成员描述与 iid', async () => {
    fixture.detectChanges();
    host.form.controls.members.setValue([10, 20]);
    await fixture.whenStable();

    const rows = fixture.nativeElement.querySelectorAll('.member-row') as NodeListOf<HTMLElement>;
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('Humidity');
    expect(rows[0].textContent).toContain('(ID: 10)');
    expect(rows[1].textContent).toContain('Temperature');
    expect(rows[1].textContent).toContain('(ID: 20)');
  });

  it('成员 iid 在 service 中不存在时显示兜底文案', async () => {
    fixture.detectChanges();
    host.form.controls.members.setValue([10, 999]);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('未知属性');
    expect(fixture.nativeElement.textContent).toContain('(ID: 999)');
  });

  it('删除成员：写回 FormControl 并冒泡 changed', async () => {
    fixture.detectChanges();
    host.form.controls.members.setValue([10, 20]);
    await fixture.whenStable();

    const deleteButton = fixture.nativeElement.querySelector('.member-actions button') as HTMLButtonElement;
    deleteButton.click();
    await fixture.whenStable();

    expect(host.form.controls.members.value).toEqual([20]);
    expect(host.changes).toBe(1);
  });

  it('只读时只展示成员，不出现增删按钮', async () => {
    host.updatable = false;
    fixture.detectChanges();
    host.form.controls.members.setValue([10, 20]);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelectorAll('.member-actions').length).toBe(0);
    expect(fixture.nativeElement.querySelector('.ant-btn-dashed')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('(ID: 10)');
  });
});
