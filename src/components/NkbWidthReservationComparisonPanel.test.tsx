import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {NKB_WIDTH_ORIGINS} from '../lib/nkbWidthReservationComparison';
import {PlanningReservationPanel,PlanningReservationOverlay} from './PlanningReservationReference';
import {fixturesCsvBlob} from '../lib/exporters';
import {fixtureSpecificationAuditCsvBlob} from '../lib/fixtureSpecificationAudit';
import {summarizeManufacturerReferenceBudget} from '../lib/manufacturerReferenceBudget';
import type {FloorplanDocument} from '../types';
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(NKB_WIDTH_ORIGINS)as(keyof typeof NKB_WIDTH_ORIGINS)[];
const noop=()=>{};
const panel=(d:FloorplanDocument,key:string,status=planningReferenceStatus(d)!,level='level_ground',visible=true)=>renderToStaticMarkup(<PlanningReservationPanel reference={d.project.planningReference!} status={status} project={d.project} activeLevelId={level} visible={visible} selectedKey={key} onToggle={noop} onSelect={noop}/>);
const disclosure=(html:string)=>html.match(/<details data-role="nkb-width-comparison"[\s\S]*?<\/details>/)?.[0];
describe('BL028 one closed-by-default source comparison disclosure',()=>{
 it.each(ids)('two exact source reservations, one visible disclosure per selection %s',async id=>{
  const doc=await load(id),r=doc.project.planningReference!,before=JSON.stringify(doc),csv=await fixturesCsvBlob(doc).text(),spec=await fixtureSpecificationAuditCsvBlob(doc).text(),budget=summarizeManufacturerReferenceBudget(doc.fixtures,doc.levels.map(l=>l.id));
  expect(doc.fixtures).toHaveLength(NKB_WIDTH_ORIGINS[id].fixtures);expect(r.gaps).toHaveLength(NKB_WIDTH_ORIGINS[id].gaps);
  for(const k of ['bread1','bread2']){
   const html=panel(doc,k);expect(html.match(/data-role="nkb-width-comparison"/g)).toHaveLength(1);
   const block=disclosure(html)!;expect(block).toBeTruthy();expect(block.slice(0,block.indexOf('>'))).not.toMatch(/\sopen(?:[=\s]|$)/);
   expect(block.match(/data-role="nkb-width-row"/g)).toHaveLength(3);expect(block.match(/data-role="nkb-width-warning"/g)).toHaveLength(1);
   expect(block.match(/<summary/g)).toHaveLength(1);expect(block).toContain('min-height:44px');expect(block).not.toMatch(/<(button|input|select|form|textarea)\b/);expect(block).not.toContain('¥');
   for(const text of ['NKB 幅違い（公称比較）','W900 × D600 × H1500 mm','W1200 × D600 × H1500 mm','W1500 × D600 × H1500 mm','+500 / +50 mm','+200 / +50 mm','−100 / +50 mm','公称幅が仮枠より100mm大','既存登録・静止参考','資料のみ・未登録','引違扉 4枚','離隔・実配置・必要容量・支持・施工・価格は未確認。要求は未充足。'])expect(block).toContain(text);
   expect(block.match(/引違扉 2枚/g)).toHaveLength(2);expect(block.match(/資料のみ・未登録/g)).toHaveLength(2);
   expect(block).toContain('https://www.aichi-display.co.jp/item/nkb-mokuseiboxhitosyunou');
   expect(html).toContain('必要製品寸法・不足寸法：未確定');expect(html).toContain('元仮枠 W 1400 × D 650 mm（参考）');
   const overlay=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference:r,status:'original-layout',selectedKey:k}} project={doc.project} activeLevelId="level_ground" scale={100}/></svg>);
   expect(overlay).not.toContain('nkb-width-comparison');expect(overlay).toContain('data-rect-mm="350,6500,1400,650"');expect(overlay).toContain('data-rect-mm="350,8700,1400,650"');
  }
  expect(disclosure(panel(doc,'oven'))).toBeUndefined();expect(disclosure(panel(doc,'bread1','original-layout','level_ground',false))).toBeUndefined();
  expect(await fixturesCsvBlob(doc).text()).toBe(csv);expect(await fixtureSpecificationAuditCsvBlob(doc).text()).toBe(spec);expect(summarizeManufacturerReferenceBudget(doc.fixtures,doc.levels.map(l=>l.id))).toEqual(budget);expect(JSON.stringify(doc)).toBe(before);
 });
 it.each(['bakery','bakery-nkb120-display-trial'])('edited or foreign source displays only closed HOLD warning %s',async id=>{
  const doc=await load(id);
  for(const [status,level]of [['edited-layout','level_ground'],['source-level-missing','level_ground'],['original-layout','other']]as const){
   const block=disclosure(panel(doc,'bread1',status,level))!;
   expect(block).toContain('data-state="hold"');expect(block).toContain('原本照合HOLD');expect(block).not.toContain('data-role="nkb-width-row"');expect(block).not.toContain('W900');expect(block).not.toContain('+500');
  }
 });
 it.each(['ramen-quick','convenience','mini-super'])('unrelated samples have no disclosure %s',async id=>{
  const doc=await load(id);for(const g of doc.project.planningReference!.gaps)expect(disclosure(panel(doc,g.key))).toBeUndefined();
 });
});
