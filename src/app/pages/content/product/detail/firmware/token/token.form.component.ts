import {Component, inject, signal} from '@angular/core';
import {NZ_MODAL_DATA, NzModalRef} from 'ng-zorro-antd/modal';
import {
  FormControl,
  FormGroup,
  FormsModule,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import {NzFormModule} from 'ng-zorro-antd/form';
import {NzInputDirective} from 'ng-zorro-antd/input';
import {NzSelectModule} from 'ng-zorro-antd/select';
import {NzDatePickerModule} from 'ng-zorro-antd/date-picker';
import {NzSwitchModule} from 'ng-zorro-antd/switch';
import {NzMessageService} from 'ng-zorro-antd/message';
import {TranslatePipe} from '@ngx-translate/core';
import {FirmwareUploadToken} from '../../../../../../typedef/define/product/FirmwareUploadToken';
import {TokenFormData} from './TokenFormData';
import {MainI18nService} from '../../../../../../service/i18n.service';

@Component({
  selector: 'firmware-token-form',
  standalone: true,
  templateUrl: './token.form.component.html',
  styleUrl: './token.form.component.less',
  imports: [
    FormsModule,
    ReactiveFormsModule,
    NzFormModule,
    NzInputDirective,
    NzSelectModule,
    NzDatePickerModule,
    NzSwitchModule,
    TranslatePipe,
  ],
  providers: [],
})
export class TokenFormComponent {

  readonly #modal = inject(NzModalRef);
  readonly data: TokenFormData = inject(NZ_MODAL_DATA);
  readonly editing: boolean = this.data.token != null;

  form: FormGroup<{
    firmwareName: FormControl<string>,
    name: FormControl<string>,
  }>;

  // 默认永不过期：开关打开时日期选择禁用，提交 expireTime = null
  neverExpire = signal(true);
  expireDate: Date | null = null;

  constructor(
    private fb: NonNullableFormBuilder,
    private msg: NzMessageService,
    private i18n: MainI18nService,
  ) {
    const token = this.data.token;
    const firmwareName = token?.firmwareName
      || this.data.currentFirmware
      || (this.data.firmwares.length > 0 ? this.data.firmwares[0].name : '');

    this.form = this.fb.group({
      firmwareName: this.fb.control({value: firmwareName, disabled: this.editing}, [Validators.required]),
      name: this.fb.control(token?.name ?? '', [Validators.required]),
    });

    if (token?.expireTime) {
      this.neverExpire.set(false);
      this.expireDate = new Date(token.expireTime);
    }
  }

  protected onNeverExpireChange(value: boolean): void {
    this.neverExpire.set(value);
  }

  protected onExpireDateChange(value: Date | null): void {
    this.expireDate = value;
  }

  cancel(): void {
    this.#modal.destroy(undefined);
  }

  ok(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (!this.neverExpire()) {
      if (!this.expireDate || this.expireDate.getTime() <= Date.now()) {
        this.msg.warning(this.i18n.translate.instant('过期时间必须晚于当前时间'));
        return;
      }
    }

    const token = new FirmwareUploadToken();
    token.id = this.data.token?.id ?? '';
    token.name = this.form.controls.name.value.trim();
    token.firmwareName = this.form.getRawValue().firmwareName;
    token.expireTime = this.neverExpire() || !this.expireDate ? null : this.expireDate.toISOString();
    this.#modal.destroy(token);
  }
}
