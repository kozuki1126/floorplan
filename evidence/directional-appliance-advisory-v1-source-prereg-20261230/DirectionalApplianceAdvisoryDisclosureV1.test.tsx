import { describe,it,expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { DirectionalApplianceAdvisoryDisclosureV1 } from './DirectionalApplianceAdvisoryDisclosureV1';
import type { DirectionalApplianceAdvisoryV1 } from '../lib/directionalApplianceAdvisoryV1';
const r:DirectionalApplianceAdvisoryV1={
 status:'review',fixtureId:'rts',summary:'メーカー正面給排気参考帯に重なり（要確認）',scope:'設計変更なし。施工・安全未確認。',
 product:{id:'hoshizaki-rts90std-front459',model:'RTS-90STD',kind:'fridge',shapeKey:'showcase-sliding-glass-left-unit-closed',maker:'ホシザキ',fixtureSourceUrl:'https://www.hoshizaki.co.jp/dimensions/RTS-90STD_D27314.PDF',sourceUrl:'https://pro-chubo.com/cps/manual/m/55201.pdf#page=33',drawing:'L1S105-03 p33',revision:'0.1.2',nearSha256:'e1e1e298b2189ca1edc0df56f2ef1a33ba174ea2bd3c51304c6aabeb847bcbfb',nearBytes:108428,widthMm:900,nominalDepthMm:450,closedDepthMm:459,heightMm:800,openDepthMm:null,documentedSideProjectionMm:null,manufacturerAirflowFrontMm:500,referenceNote:'メーカー正面吸排気500mm、他条件は未確認。'},
 frontDirection:'+Y',manufacturerFrontExtraMm:null,manufacturerAirflowFrontMm:500,authoredReference:{frontMm:0,sideMm:null},
 hits:[{region:'source-airflow-front',kind:'obstacle',id:'o',label:'障害 <A>',overlapAreaMm2:40000}],
 flags:{closed:false,openingFront:false,openingSide:false,sourceAirflowFront:true,authoredFront:false,authoredSide:false,boundary:false,wall:false},
 physicalApproved:false,routeApproved:false,airflowApproved:false,automaticRotation:false,
};
const render=(result:DirectionalApplianceAdvisoryV1)=>renderToStaticMarkup(<DirectionalApplianceAdvisoryDisclosureV1 result={result}/>);
describe('directional appliance advisory presentation only',()=>{
 it('unknown generic assets add no hint and no synthetic known clearance',()=>{
  expect(render({status:'not-applicable'})).toBe('');
 });
 it('known invalid context shows one collapsed hold with visible non-certification language',()=>{
  const h=render({status:'not-assessed',summary:'開扉参考寸法の確認保留',reason:'登録未確認',scope:'設計変更なし。施工・安全未確認。'});
  expect((h.match(/<summary/g)||[])).toHaveLength(1);expect(h).not.toMatch(/<details[^>]*\sopen/);
  expect(h).toContain('施工・安全未確認');expect(h).toContain('登録未確認');expect(h).not.toContain('<button');
 });
 it('separates manufacturer 500mm from authored 0/unknown and does not infer slider opening zero',()=>{
  const h=render(r);expect((h.match(/<summary/g)||[])).toHaveLength(1);expect(h).not.toMatch(/<details[^>]*\sopen/);
  expect(h).toContain('500mm');expect(h).toContain('閉時登録D459mm');expect(h).toContain('操作範囲：未評価');
  expect(h).toContain('設計入力');expect(h).toContain('未評価');expect(h).toContain('障害 &lt;A&gt;');
  expect(h).toContain('pro-chubo.com/cps/manual/m/55201.pdf#page=33');expect(h).not.toContain('<button');
 });
 it('no-positive-area status remains advisory, never implies fit or operation',()=>{
  const clean={...r,status:'no-positive-overlap-in-scoped-reference' as const,summary:'参考範囲に正面積の重なりなし（施工未確認）',hits:[]};
  const h=render(clean);expect(h).toContain('通行可能・施工可とは判定しません');expect(h).not.toContain('<button');
 });
});
