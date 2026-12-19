import {ProductFirmware} from '@openxiot/xiot-core-spec-ts';
import {FirmwareUploadToken} from '../../../../../../typedef/define/product/FirmwareUploadToken';

export class TokenFormData {

  constructor(
    public productId: string,
    public firmwares: ProductFirmware[] = [],
    public currentFirmware: string = '',
    public token: FirmwareUploadToken | null = null,
  ) {
  }
}
