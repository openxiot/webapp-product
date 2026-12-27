import {Component, inject} from '@angular/core';
import {NZ_MODAL_DATA, NzModalRef} from 'ng-zorro-antd/modal';
import {FormControl, FormGroup, FormsModule, NonNullableFormBuilder, ReactiveFormsModule} from '@angular/forms';
import {NzFormModule} from 'ng-zorro-antd/form';
import {NzInputDirective} from 'ng-zorro-antd/input';
import {TranslatePipe} from '@ngx-translate/core';
import {FirmwareSample, LifeCycle} from '@openxiot/xiot-core-spec-ts';
import {FirmwareView} from './FirmwareView';

@Component({
  selector: 'view-firmware',
  styleUrl: './view.firmware.component.less',
  templateUrl: './view.firmware.component.html',
  standalone: true,
  imports: [
    FormsModule,
    ReactiveFormsModule,
    NzFormModule,
    NzInputDirective,
    TranslatePipe,
  ],
  providers: [],
})
export class ViewFirmwareComponent {

  readonly #modal = inject(NzModalRef);
  readonly data: FirmwareView = inject(NZ_MODAL_DATA);

  form: FormGroup<{
    firmwareName: FormControl<string>,
    versionName: FormControl<string>,
    versionCode: FormControl<string>,
    releaseNote: FormControl<string>,
    memo: FormControl<string>,
    size: FormControl<string>,
    url: FormControl<string>,
    md5: FormControl<string>,
    sha256: FormControl<string>,
    minUpgradeVersionCode: FormControl<string>,
    lifecycle: FormControl<string>,
    creator: FormControl<string>,
    createTime: FormControl<string>,
  }>;

  constructor(
    private fb: NonNullableFormBuilder,
  ) {
    const instance = this.data.instance;
    const simple = instance.simple as (FirmwareSample & { sha256?: string; releaseNote?: string }) | null;
    this.form = this.fb.group({
      firmwareName: this.fb.control(this.data.firmwareName ?? ''),
      versionName: this.fb.control(instance.version?.name ?? ''),
      versionCode: this.fb.control(this.stringValue(instance.version?.code)),
      releaseNote: this.fb.control(simple?.releaseNote ?? ''),
      memo: this.fb.control(simple?.memo ?? ''),
      size: this.fb.control(this.stringValue(simple?.size)),
      url: this.fb.control(simple?.url ?? ''),
      md5: this.fb.control(simple?.md5 ?? ''),
      sha256: this.fb.control(simple?.sha256 ?? ''),
      minUpgradeVersionCode: this.fb.control(this.stringValue(instance.minUpgradeVersionCode)),
      lifecycle: this.fb.control(this.lifecycleText(instance.lifecycle)),
      creator: this.fb.control(instance.creator?.name ?? ''),
      createTime: this.fb.control(this.stringValue(instance.creator?.timestamp)),
    });
  }

  close(): void {
    this.#modal.destroy(undefined);
  }

  private stringValue(value: string | number | undefined | null): string {
    return value === undefined || value === null ? '' : `${value}`;
  }

  private lifecycleText(lifecycle: LifeCycle | null | undefined): string {
    switch (lifecycle) {
      case LifeCycle.DEVELOPMENT:
        return '开发中';
      case LifeCycle.PREVIEW:
        return '上线中';
      case LifeCycle.RELEASED:
        return '已上线';
      default:
        return '';
    }
  }
}
