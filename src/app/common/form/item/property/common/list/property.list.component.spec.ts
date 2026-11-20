import {Component, inject, provideZonelessChangeDetection} from '@angular/core';
import {NonNullableFormBuilder, ReactiveFormsModule} from '@angular/forms';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {NoopAnimationsModule} from '@angular/platform-browser/animations';
import {TranslateService} from '@ngx-translate/core';
import {provideNzIcons} from 'ng-zorro-antd/icon';
import {DeleteOutline, PlusOutline} from '@ant-design/icons-angular/icons';

import {PropertyListComponent} from './property.list.component';
import {ValueItem} from './ValueItem';
import {MainI18nService} from '../../../../../../service/i18n.service';

// 回归测试（0.8.5）：
// 取值列表每一行的 <description> 此前没有绑定到 fake FormGroup 的 desc 控件，
// 用户在界面上填写的取值描述只存在于 DescriptionComponent 内部，
// formArray.value 里的 desc 始终是初始 Map（空），保存时 ValueListCodec.encode
// 得到 "description": ""，服务端回读的取值描述全部丢失。
// 修复：<description formControlName="desc" .../>，并补本测试防止回退。

@Component({
  selector: 'property-list-repro-host',
  standalone: true,
  imports: [ReactiveFormsModule, PropertyListComponent],
  template: `
    <form [formGroup]="form">
      <property-list formControlName="list" [updatable]="true"/>
    </form>
  `,
})
class PropertyListReproHost {
  private fb = inject(NonNullableFormBuilder);
  form = this.fb.group({
    list: this.fb.control<ValueItem[]>([]),
  });
}

function descriptionInput(fixture: ComponentFixture<PropertyListReproHost>, index = 0): HTMLInputElement {
  const inputs = fixture.nativeElement.querySelectorAll('.desc-part input') as NodeListOf<HTMLInputElement>;
  const el = inputs[index];
  if (!el) throw new Error(`description input #${index} not found`);
  return el;
}

describe('PropertyListComponent 取值描述回归测试', () => {

  let fixture: ComponentFixture<PropertyListReproHost>;

  beforeEach(async () => {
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
            languages: [
              {code: 'en', name: 'English', bcp47: 'en-US'},
              {code: 'zh', name: '中文', bcp47: 'zh-CN'},
            ],
            getCurrentLang: () => 'en-US',
            translate: {instant: (key: string) => key},
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PropertyListReproHost);
    fixture.detectChanges(); // 仅首次渲染，后续依赖 Zoneless 调度器
  });

  it('回填 ValueItem 后应显示当前语言的取值描述', async () => {
    fixture.componentInstance.form.controls.list.setValue([
      new ValueItem(1, new Map([['en-US', 'one'], ['zh-CN', '一']])),
    ]);
    await fixture.whenStable();

    expect(descriptionInput(fixture).value).toBe('one');
  });

  it('界面输入描述应写回 desc 控件，并保留其它语言', async () => {
    fixture.componentInstance.form.controls.list.setValue([
      new ValueItem(1, new Map([['en-US', 'one'], ['zh-CN', '一']])),
    ]);
    await fixture.whenStable();

    const input = descriptionInput(fixture);
    input.value = 'first';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    const desc = fixture.componentInstance.form.controls.list.value[0].desc;
    expect(desc.get('en-US')).toBe('first');
    expect(desc.get('zh-CN')).toBe('一');
  });

  it('新增行的描述输入同样应写回 desc 控件', async () => {
    // 模拟 updatable 空表单初始只提供一行
    fixture.componentInstance.form.controls.list.setValue([]);
    await fixture.whenStable();

    const input = descriptionInput(fixture);
    input.value = 'added';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    const list = fixture.componentInstance.form.controls.list.value;
    expect(list.length).toBe(1);
    expect(list[0].desc.get('en-US')).toBe('added');
  });
});
