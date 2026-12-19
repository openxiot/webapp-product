export class FirmwareUploadTokenCreator {
  constructor(
    public id: string = '',
    public name: string = '',
    public timestamp: string | null = null,
  ) {
  }
}

export class FirmwareUploadToken {
  id: string = '';
  name: string = '';
  firmwareName: string = '';
  token: string = '';
  creator: FirmwareUploadTokenCreator | null = null;
  createTime: string | null = null;
  expireTime: string | null = null;
  lastUsedTime: string | null = null;
}
