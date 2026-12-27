import {ProductFirmwareInstance} from '@openxiot/xiot-core-spec-ts';

export class FirmwareView {

  constructor(
    public firmwareName: string,
    public instance: ProductFirmwareInstance,
  ) {
  }
}
