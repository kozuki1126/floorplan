import {describe,it,expect}from 'vitest';
import {renderToStaticMarkup}from 'react-dom/server';
import {NordenBirchNominalPoseReference}from './DimensionNominalPoseReference';
describe('NORDEN nominal pose read-only disclosure only',()=>{
 it('same source body anchor, all four widths and X intervals, independent synthetic result',()=>{
  const s=renderToStaticMarkup(<NordenBirchNominalPoseReference/>);
  expect(s).toContain('data-nominal-pose-reference="norden-birch-80423883"');expect(s).toMatch(/<details class="drw-pose-reference" data-nominal-pose-reference="norden-birch-80423883">/);
  expect(s).not.toMatch(/<details[^>]*\sopen(?:=|\s|>)/);
  for(const x of ['NORDEN バーチ 804.238.83','本体基準 X 0 / Y 0 mm 固定','奥行 800 / 高さ 740 mm','折畳み','左片翼','右片翼','両翼','260 mm','890 mm','1,520 mm','X -130〜+130 / 外形中心 0 mm','X -760〜+130 / 外形中心 -315 mm','X -130〜+760 / 外形中心 +315 mm','X -760〜+760 / 外形中心 0 mm','仮想矩形（元図面・実障害物ではない）','X +400〜+550 / Y -100〜+100 mm','右片翼 30,000 mm² / 両翼 30,000 mm²','折畳み・左片翼　公称矩形重複なし','折畳み +315 / 左片翼 +630 / 両翼 +315 mm','移動は実行しません'])expect(s).toContain(x);
  expect((s.match(/data-nominal-pose-row=/g)||[])).toHaveLength(4);
  expect((s.match(/data-nominal-pose-bar=/g)||[])).toHaveLength(4);
  expect((s.match(/公称外形のみ・モデル未生成/g)||[])).toHaveLength(3);
  expect((s.match(/右片翼の静止原寸候補あり・未登録・視覚HOLD/g)||[])).toHaveLength(1);
 });
 it('no normal/draft/placement/export action or false physical assertion',()=>{
  const s=renderToStaticMarkup(<NordenBirchNominalPoseReference/>);
  expect(s).not.toMatch(/<(input|button|form|select)\b/);
  expect(s).not.toContain('data-reference-result');expect(s).not.toContain('data-reference-id');expect(s).not.toContain('704.223.94');
  expect(s).toContain('実配置・動作・干渉・通路・支持・施工・安全・価格は未確認');expect(s).toContain('元図面・既存白SKU・参照試験JSONを変更しません');
  expect(s).toContain('https://www.ikea.com/jp/ja/p/norden-gateleg-table-birch-80423883/');expect(s).toContain('公称寸法資料');expect(s).toContain('組立資料');expect(s).not.toContain('実寸確認済み');
 });
});
