import {FirmwareUploadTokenCodec} from './FirmwareUploadTokenCodec';
import {FirmwareUploadToken} from '../../define/product/FirmwareUploadToken';

describe('FirmwareUploadTokenCodec', () => {

  it('decode 完整字段', () => {
    const token = FirmwareUploadTokenCodec.decode({
      id: 'abc123',
      name: 'CI',
      firmwareName: 'main',
      token: 'fwup_xxx',
      creator: {id: 'dev-1', name: 'Alice', timestamp: '2026-12-19T00:00:00Z'},
      createTime: '2026-12-19T00:00:00Z',
      expireTime: null,
      lastUsedTime: null,
    });

    expect(token.id).toBe('abc123');
    expect(token.name).toBe('CI');
    expect(token.firmwareName).toBe('main');
    expect(token.token).toBe('fwup_xxx');
    expect(token.creator?.id).toBe('dev-1');
    expect(token.creator?.name).toBe('Alice');
    expect(token.createTime).toBe('2026-12-19T00:00:00Z');
    expect(token.expireTime).toBeNull();
    expect(token.lastUsedTime).toBeNull();
  });

  it('decode 空值安全', () => {
    expect(FirmwareUploadTokenCodec.decode(null).token).toBe('');
    expect(FirmwareUploadTokenCodec.decode(undefined).creator).toBeNull();
    expect(FirmwareUploadTokenCodec.decodeArray(null)).toEqual([]);
  });

  it('encode 新建（无 id）不带 id 字段', () => {
    const token = new FirmwareUploadToken();
    token.name = 'CI';
    token.firmwareName = 'main';
    token.expireTime = null;

    const encoded = FirmwareUploadTokenCodec.encode(token);

    expect(encoded).toEqual({name: 'CI', firmwareName: 'main', expireTime: null});
  });

  it('encode 修改带 id 与 ISO 过期时间', () => {
    const token = new FirmwareUploadToken();
    token.id = 'abc123';
    token.name = 'CI';
    token.expireTime = '2027-01-01T00:00:00.000Z';

    const encoded = FirmwareUploadTokenCodec.encode(token);

    expect(encoded.id).toBe('abc123');
    expect(encoded.expireTime).toBe('2027-01-01T00:00:00.000Z');
  });
});
