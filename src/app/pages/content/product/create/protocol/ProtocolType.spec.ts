import {ProtocolFromArray, ProtocolToArray} from './ProtocolType';

// 回归测试：产品基本信息页「连接协议」保存后重新进入为空。
// 协议级联树（product.basic.protocol.component.ts）可选叶子除了 wifi/wifi+ble/ethernet/ethernet+ble/
// btmesh/zigbee/knx/485/can/lora 之外，还有 4g / 4g+ble / other，而 ProtocolToArray 的 switch 缺少这三个分支：
// 保存时 onSave() 用 ProtocolFromArray 把 ['Directly','4g'] 存成 '4g'，重新进入时 reset() 调
// ProtocolToArray('4g') 命中 default 返回 ['','']，级联控件无匹配节点 → 显示为空。

describe('ProtocolType 协议存取转换', () => {

  const leafCodes = [
    // Directly 分类
    'wifi', 'wifi+ble', 'ethernet', 'ethernet+ble', '4g', '4g+ble',
    // Non-Directly 分类
    'btmesh', 'zigbee', 'knx', '485', 'can', 'lora', 'other'
  ];

  it('所有可选叶子协议应能 round-trip（数组→字符串→数组还原）', () => {
    for (const code of leafCodes) {
      const arr = ProtocolToArray(code);
      expect(arr).toHaveLength(2);
      // 首元素必须是级联树根（分类），次元素是叶子代码本身
      expect(arr[1]).toBe(code);
      expect(ProtocolFromArray(arr)).toBe(code);
    }
  });

  it('缺少的 4g / 4g+ble / other 应映射到正确分类', () => {
    expect(ProtocolToArray('4g')).toEqual(['Directly', '4g']);
    expect(ProtocolToArray('4g+ble')).toEqual(['Directly', '4g+ble']);
    expect(ProtocolToArray('other')).toEqual(['Non-Directly', 'other']);
  });

  it('未知协议回退为空数组（不抛错）', () => {
    expect(ProtocolToArray('unknown')).toEqual(['', '']);
    expect(ProtocolFromArray([])).toBe('');
  });
});