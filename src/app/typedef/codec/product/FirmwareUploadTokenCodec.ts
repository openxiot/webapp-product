import {FirmwareUploadToken, FirmwareUploadTokenCreator} from '../../define/product/FirmwareUploadToken';

export class FirmwareUploadTokenCodec {

  static decode(o: any): FirmwareUploadToken {
    const token = new FirmwareUploadToken();
    if (!o) {
      return token;
    }

    token.id = o.id || '';
    token.name = o.name || '';
    token.firmwareName = o.firmwareName || '';
    token.token = o.token || '';
    if (o.creator) {
      token.creator = new FirmwareUploadTokenCreator(
        o.creator.id || '',
        o.creator.name || '',
        o.creator.timestamp || null,
      );
    }
    token.createTime = o.createTime || null;
    token.expireTime = o.expireTime || null;
    token.lastUsedTime = o.lastUsedTime || null;
    return token;
  }

  static decodeArray(a: any): FirmwareUploadToken[] {
    if (!a) {
      return [];
    }

    return a.map((o: any) => FirmwareUploadTokenCodec.decode(o));
  }

  static encode(token: FirmwareUploadToken): any {
    const o: any = {
      name: token.name,
      expireTime: token.expireTime,
    };
    if (token.id) {
      o.id = token.id;
    }
    if (token.firmwareName) {
      o.firmwareName = token.firmwareName;
    }

    return o;
  }
}
