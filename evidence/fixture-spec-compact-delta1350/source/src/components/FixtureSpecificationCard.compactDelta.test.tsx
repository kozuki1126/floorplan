import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {FixtureSpecificationCard} from './FixtureSpecificationCard';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from '../lib/storage';
import {fixtureSpecificationAudit,fixtureSpecificationAuditCsvBlob} from '../lib/fixtureSpecificationAudit';
import type {Fixture} from '../types';
const make=()=>createFixtureFromPreset(findAssetPreset('tanico-tre-wt120')!,2,2);
const render=(fixture:Fixture,disabled=true,onUpdate=vi.fn())=>renderToStaticMarkup(<FixtureSpecificationCard fixture={fixture} fixtureTypes={[]} disabled={disabled} onUpdate={onUpdate}/>);
const summary=(s:string)=>s.match(/<summary[^>]*>[\s\S]*?<\/summary>/)?.[0]??'';
describe('fixture registered-dimension comparison visible before expanding',()=>{
 it('unchanged registered product remains compact and exact reference detail is retained',()=>{
  const f=make(),html=render(f);expect(summary(html)).toContain('製品寸法・調整・価格根拠');expect(summary(html)).not.toContain('fixture-spec-compact-delta');
  expect(summary(html)).toContain('min-height:44px');expect(html).toContain('登録寸法一致（実機・施工未確認）');
  expect(html).toContain('高さ：資料 850 / 入力 850 mm');expect(html).not.toContain('open=""');
 });
 it('signed W/D/H deviations at 0.1mm precision are visible without opening; not a new manufacturer SKU',()=>{
  const f={...make(),width:1.2005,depth:.5999,height:.9005},before=JSON.stringify(f),update=vi.fn();const html=render(f,false,update);
  expect(summary(html)).toContain('登録差（mm） W+0.5 / D-0.1 / H+50.5');expect(summary(html)).toContain('原寸保証なし');
  expect(html).toContain('幅：資料 1200 / 入力 1200.5 mm');expect(html).toContain('奥行：資料 600 / 入力 599.9 mm');expect(html).toContain('高さ：資料 850 / 入力 900.5 mm');
  expect(update).not.toHaveBeenCalled();expect(JSON.stringify(f)).toBe(before);
 });
 it('unknown height is never converted to zero or hidden behind a dash; known W/D differences persist',()=>{
  const f={...make(),width:1.2001,height:undefined},html=render(f);const s=summary(html);
  expect(s).toContain('登録差（mm） W+0.1 / D0 / H未確認');expect(s).toContain('原寸未確認');expect(s).not.toContain('H0');
  expect(summary(render({...createFixture('custom',2,2),height:undefined}))).toContain('高さ未確認');
 });
 it('custom counter and independent filler never claim original product identity; conflicting filler is warned visibly',()=>{
  const custom={...createFixture('custom',2,2),width:1.2,depth:.6,height:.9,adjustment:{kind:'countertop-height' as const,referencePresetId:'tanico-tre-wt120',reason:'天板高さ調整'}};
  const html=render(custom);expect(summary(html)).toContain('別設計・比較差（mm） W0 / D0 / H+50');expect(summary(html)).toContain('比較のみ');expect(fixtureSpecificationAudit(custom).claimedPresetId).toBeNull();
  const filler={...custom,width:.075,adjustment:{kind:'gap-filler' as const,referencePresetId:'tanico-tre-wt120',reason:'隙間75mm'}};
  expect(summary(render(filler))).toContain('独立フィラー・比較なし');expect(summary(render(filler))).not.toContain('W-1125');
  expect(summary(render({...filler,assetPresetId:'tanico-tre-wt120'}))).toContain('フィラーと登録製品が競合');
 });
 it('forged model or unknown comparison source is not described as a matched product',()=>{
  const f={...make(),model:'別型番',height:.9};
  const s=summary(render(f));expect(s).toContain('登録ID差（mm） W0 / D0 / H+50');expect(s).toContain('製品照合未確認');
  const u={...createFixture('custom',2,2),adjustment:{kind:'custom-dimension' as const,referencePresetId:'unregistered-ref',reason:'特寸'}};
  expect(summary(render(u))).toContain('別設計・比較資料未確認');expect(summary(render(u))).not.toContain('W0');
  expect(summary(render({...make(),assetPresetId:'unregistered-ref'}))).toContain('登録資料未確認');
 });
 it('read-only rendering preserves exact audit/CSV, price and support; no controls are added or invoked',async()=>{
  const f={...make(),width:1.1999,height:.9001,unitCostYen:12345,supportFixtureId:'reference-support'},before=JSON.stringify(f),update=vi.fn();
  const doc=makeDocument(createDefaultProject(),[],[f],[]),auditBefore=fixtureSpecificationAudit(f),csvBefore=await fixtureSpecificationAuditCsvBlob(doc).text();
  const html=render(f,true,update);expect(summary(html)).toContain('W-0.1 / D0 / H+50.1');expect(html).toContain('¥12,345');expect(html).toMatch(/<select[^>]*aria-label="調整の由来"[^>]*disabled=""/);
  expect(fixtureSpecificationAudit(f)).toEqual(auditBefore);expect(await fixtureSpecificationAuditCsvBlob(doc).text()).toBe(csvBefore);expect(JSON.stringify(f)).toBe(before);expect(update).not.toHaveBeenCalled();
  expect(summary(html)).not.toContain('<button');expect(summary(html)).not.toContain('<input');expect(summary(html)).not.toContain('<select');
 });
});
