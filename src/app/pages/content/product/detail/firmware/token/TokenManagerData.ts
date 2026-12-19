import {ProductFirmware} from '@openxiot/xiot-core-spec-ts';

export class TokenManagerData {

  constructor(
    public productId: string,
    public firmwares: ProductFirmware[] = [],
    public currentFirmware: string = '',
  ) {
  }
}
