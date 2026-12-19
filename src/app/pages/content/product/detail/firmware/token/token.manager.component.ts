import {Component, OnInit, ViewContainerRef, inject, signal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {NZ_MODAL_DATA, NzModalService} from 'ng-zorro-antd/modal';
import {NzButtonModule} from 'ng-zorro-antd/button';
import {NzTableModule} from 'ng-zorro-antd/table';
import {NzTagModule} from 'ng-zorro-antd/tag';
import {NzDividerModule} from 'ng-zorro-antd/divider';
import {NzMessageService} from 'ng-zorro-antd/message';
import {TranslatePipe} from '@ngx-translate/core';
import {MainService} from '../../../../../../service/main.service';
import {MainI18nService} from '../../../../../../service/i18n.service';
import {environment} from '../../../../../../../environments/environment';
import {FirmwareUploadToken} from '../../../../../../typedef/define/product/FirmwareUploadToken';
import {ConfirmComponent} from '../../../../../../common/dialog/confirm/confirm.component';
import {TokenManagerData} from './TokenManagerData';
import {TokenFormData} from './TokenFormData';
import {TokenFormComponent} from './token.form.component';

@Component({
  selector: 'firmware-token-manager',
  standalone: true,
  templateUrl: './token.manager.component.html',
  styleUrl: './token.manager.component.less',
  imports: [
    DatePipe,
    NzButtonModule,
    NzTableModule,
    NzTagModule,
    NzDividerModule,
    TranslatePipe,
  ],
  providers: [],
})
export class TokenManagerComponent implements OnInit {

  readonly data: TokenManagerData = inject(NZ_MODAL_DATA);
  readonly apiBase: string = environment.server;

  loading = signal(false);
  tokens = signal<FirmwareUploadToken[]>([]);

  constructor(
    private modal: NzModalService,
    private viewContainerRef: ViewContainerRef,
    private service: MainService,
    private msg: NzMessageService,
    public i18n: MainI18nService,
  ) {
  }

  ngOnInit(): void {
    this.load();
  }

  private load() {
    this.loading.set(true);
    this.service.getProductFirmwareUploadTokens(this.data.productId).subscribe({
      next: data => {
        this.tokens.set(data);
        this.loading.set(false);
      },
      error: error => {
        this.msg.warning(error);
        this.loading.set(false);
      }
    });
  }

  protected onCreate() {
    this.openForm(new TokenFormData(this.data.productId, this.data.firmwares, this.data.currentFirmware, null), false);
  }

  protected onEdit(token: FirmwareUploadToken) {
    this.openForm(new TokenFormData(this.data.productId, this.data.firmwares, token.firmwareName, token), true);
  }

  private openForm(formData: TokenFormData, editing: boolean) {
    const modal = this.modal.create<TokenFormComponent, TokenFormData, FirmwareUploadToken>({
      nzTitle: this.i18n.translate.instant(editing ? '编辑Token' : '新建Token'),
      nzWidth: 600,
      nzContent: TokenFormComponent,
      nzViewContainerRef: this.viewContainerRef,
      nzData: formData,
      nzFooter: [
        {
          label: this.i18n.translate.instant('取消'),
          onClick: component => component!.cancel()
        },
        {
          label: this.i18n.translate.instant('确认'),
          type: 'primary',
          onClick: component => component!.ok()
        }
      ],
    });

    modal.afterClose.subscribe(result => {
      if (result) {
        if (editing) {
          this.update(result);
        } else {
          this.create(result);
        }
      }
    });
  }

  private create(token: FirmwareUploadToken) {
    this.loading.set(true);
    this.service.createProductFirmwareUploadToken(this.data.productId, token).subscribe({
      next: () => {
        this.load();
      },
      error: error => {
        this.msg.warning(error);
        this.loading.set(false);
      }
    });
  }

  private update(token: FirmwareUploadToken) {
    this.loading.set(true);
    this.service.updateProductFirmwareUploadToken(this.data.productId, token).subscribe({
      next: () => {
        this.load();
      },
      error: error => {
        this.msg.warning(error);
        this.loading.set(false);
      }
    });
  }

  private delete(token: FirmwareUploadToken) {
    this.loading.set(true);
    this.service.deleteProductFirmwareUploadToken(this.data.productId, token.id).subscribe({
      next: () => {
        this.load();
      },
      error: error => {
        this.msg.warning(error);
        this.loading.set(false);
      }
    });
  }

  protected onDelete(token: FirmwareUploadToken) {
    const modal = this.modal.create<ConfirmComponent, string, string>({
      nzTitle: this.i18n.translate.instant('您真的要删除这个Token吗？'),
      nzContent: ConfirmComponent,
      nzViewContainerRef: this.viewContainerRef,
      nzData: token.name,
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
      if (result) {
        this.delete(token);
      }
    });
  }

  protected copy(token: string) {
    const done = () => this.msg.success(this.i18n.translate.instant('已复制'));
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(token).then(done).catch(() => this.copyFallback(token, done));
    } else {
      this.copyFallback(token, done);
    }
  }

  private copyFallback(text: string, done: () => void) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      if (document.execCommand('copy')) {
        done();
      }
    } finally {
      document.body.removeChild(textarea);
    }
  }
}
