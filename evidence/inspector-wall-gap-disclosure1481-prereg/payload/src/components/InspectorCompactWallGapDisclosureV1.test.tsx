import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {InspectorCompactWallGapDisclosureV1,compactWallGapStatusV1,type WallGapReadoutInputV1} from './InspectorCompactWallGapDisclosureV1';
import type {ExactFloorCenterResult} from '../lib/fixtureAutoPlacement';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
const target={id:'same-name-wall-001',name:'背面壁'};
const fixture=createFixtureFromPreset(findAssetPreset('hoshizaki-hr120bt-handle683')!,3,4);
const clear:ExactFloorCenterResult={ok:true,fixture};
const blocked:ExactFloorCenterResult={ok:false,reason:'obstacle',blocker:'existing-column'};
const base={target:null,targetMm:50,preview:null};
describe('compact wall gap presentation only',()=>{
 it('preserves the exact existing status branches, not a measured clearance',()=>{
  expect(compactWallGapStatusV1(base)).toBe('基準壁を選択');
  for(const n of [0,123.4,3000])expect(compactWallGapStatusV1({target,targetMm:n,preview:clear})).toBe(`指定離れ ${n} mm に外形配置可能`);
  expect(compactWallGapStatusV1({target,targetMm:123.4,preview:clear,nominalReference:true})).toBe('指定離れ 123.4 mm に公称参考配置可能');
  expect(compactWallGapStatusV1({target,targetMm:null,preview:clear})).toBe('0～3000mm・小数1桁まで入力');
  expect(compactWallGapStatusV1({target,targetMm:50,preview:null})).toBe('未確認');
 });
 it('all existing blocked reasons and exact blocker text remain unmodified',()=>{
  const labels={invalid:'対象/壁端/形状未確認',outside:'建物外形・空洞',fixture:'他の床置き什器',wall:'壁外形',obstacle:'障害物',core:'階段・EV等'} as const;
  for(const [reason,label]of Object.entries(labels))expect(compactWallGapStatusV1({target,targetMm:12.3,preview:{ok:false,reason:reason as keyof typeof labels,blocker:'ref-0123'}})).toBe(`配置不可：${label} ref-0123`);
 });
 const click=vi.fn(),edit=vi.fn();
 const markup=(props:WallGapReadoutInputV1&{disabled?:boolean})=>renderToStaticMarkup(<InspectorCompactWallGapDisclosureV1 {...props} disabled={props.disabled??false}><fieldset disabled={props.disabled}><input aria-label="原本入力" value="１２３．４" onChange={edit}/><button type="button" onClick={click}>原本実行</button></fieldset></InspectorCompactWallGapDisclosureV1>);
 const summary=(html:string)=>html.slice(html.indexOf('<summary'),html.indexOf('</summary>')+10);
 it('summary remains closed with exact proposed default and safety, children are untouched once',()=>{
  const h=markup(base),s=summary(h);expect(h).not.toMatch(/<details[^>]* open/);expect(s).toContain('min-height:48px');expect(s).toContain('指定 50 mm');expect(s).toContain('基準壁未選択');expect(s).toContain('図面外形のみ・開口操作／通路幅／施工離隔未確認');expect(s).not.toContain('原本実行');expect(h.match(/aria-label="原本入力"/g)).toHaveLength(1);expect(h).toContain('value="１２３．４"');expect(h.match(/aria-label="壁面離れ配置確認"/g)).toHaveLength(1);
  expect(click).not.toHaveBeenCalled();expect(edit).not.toHaveBeenCalled();
 });
 it('selected identity and every exact nonzero/negative status visible when closed, no duplicate numeric success',()=>{
  const h=markup({target,targetMm:123.4,preview:clear});const s=summary(h);
  expect(s).toContain('背面壁');expect(s).toContain(target.id);expect(s.match(/123\.4/g)).toHaveLength(1);
  const b=summary(markup({target,targetMm:123.4,preview:blocked,disabled:true,nominalReference:true}));
  expect(b).toContain('指定 123.4 mm');expect(b).toContain('配置不可：障害物 existing-column');expect(b).toContain('編集不可');expect(b).toContain('公称図面外形のみ確認。実前面突出・全占有・安全離隔は未確認です。');
  const invalid=summary(markup({target,targetMm:null,preview:null}));expect(invalid).toContain('入力要確認');expect(invalid).toContain('0～3000mm・小数1桁まで入力');
 });
});
