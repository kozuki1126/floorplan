import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planningReferenceStatus} from './planningReservationReference';
import {MRS_HIGH_ORIGINS,mrsHighReservationComparison} from './mrsHighReservationComparison';
import {FS63_SOURCE,fs63FreezerComparison} from './fs63FreezerComparison';
import {PlanningReservationPanel} from '../components/PlanningReservationReference';
import type {FloorplanDocument} from '../types';

async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(MRS_HIGH_ORIGINS);
const noop=()=>{};
const mounted=(doc:FloorplanDocument,key:string|null,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',visible=true,level='level_ground')=>
 renderToStaticMarkup(<PlanningReservationPanel reference={doc.project.planningReference!} status={status} project={doc.project} activeLevelId={level} selectedKey={key} visible={visible} onToggle={noop} onSelect={noop}/>);
describe('FS-63BT3 independent source arithmetic in existing BL040 disclosure',()=>{
 it.each(ids)('exact original frozen gap only: %s',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,cvs=id.startsWith('convenience'),key=cvs?'freezer':'frozen',g=ref.gaps.find(g=>g.key===key)!;
  const original=JSON.stringify(doc);expect(planningReferenceStatus(doc)).toBe('original-layout');
  const mrs=mrsHighReservationComparison(ref,g,doc.project,'original-layout','level_ground');
  if(!mrs||mrs.state!=='source-arithmetic-only')throw Error('existing guard failed');
  const f=fs63FreezerComparison(mrs);
  if(f.state!=='source-arithmetic-only')throw Error('FS source guard failed');
  expect(f.originalRectMm).toEqual(cvs?[10900,2550,850,3400]:[13800,4050,3800,1000]);
  expect(f.comparisonRunDepthMm).toEqual(cvs?[3400,850]:[3800,1000]);
  expect(f.nominalDifferenceMm).toEqual(cvs?[2775,200]:[3175,350]);
  expect(f.closedDifferenceMm).toEqual(cvs?[2775,165]:[3175,315]);
  expect(f.illustratedOpenDepthDifferenceMm).toBe(cvs?-346:-196);
  expect(f.widthArithmetic).toEqual(cvs?{count:5,widthMm:3125,residualMm:275,hypotheticalBetweenMm:80,hypotheticalResidualMm:195}:{count:6,widthMm:3750,residualMm:50,hypotheticalBetweenMm:100,hypotheticalResidualMm:-50});
  expect([f.placement,f.actualFit,f.actualDoorSweep,f.fulfillsDemand,f.admitsFixture,f.contributesToBudget]).toEqual([null,'not-assessed','not-assessed',false,false,false]);
  const html=mounted(doc,key);
  expect(html.match(/data-role="fs63-freezer-reference"/g)).toHaveLength(1);
  expect(html.match(/data-role="mrs-high-reservation-comparison"/g)).toHaveLength(1);
  const details=html.indexOf('data-role="mrs-high-details"'),inside=html.indexOf('data-role="fs63-freezer-reference"');
  expect(details).toBeGreaterThan(-1);expect(inside).toBeGreaterThan(details);expect(inside).toBeLessThan(html.indexOf('</details>',details));
  expect(html).toContain('FS-63BT3（別型番・未登録／外観HOLD）');
  expect(html).toContain('公称 625 × 650 × 1910／閉図 625 × 685 × 1910 mm');
  expect(html).toContain(cvs?'単体閉図差 長手 +2775／奥行 +165 mm':'単体閉図差 長手 +3175／奥行 +315 mm');
  expect(html).toContain(cvs?'開図D 1196：奥行差 −346 mm':'開図D 1196：奥行差 −196 mm');
  expect(html).toContain('資料税抜 1,512,000 円／受注生産');expect(html).toContain('見積・数量・費用に加算なし');
  expect(html).toContain('アイスクリーム除外');expect(html).toContain('標準AC100V＋三相200V');
  expect(html).toContain(FS63_SOURCE.productUrl);expect(html).toContain(FS63_SOURCE.drawingUrl);
  const card=html.slice(inside,html.indexOf('</article>',inside));expect(card).not.toMatch(/<button|<input|<select|<form|適合済/);
  expect(mounted(doc,null)).not.toContain('data-role="fs63-freezer-reference"');
  expect(mounted(doc,key,'original-layout',false)).not.toContain('data-role="fs63-freezer-reference"');
  for(const other of ref.gaps.filter(x=>x!==g))expect(mounted(doc,other.key)).not.toContain('data-role="fs63-freezer-reference"');
  expect(JSON.stringify(doc)).toBe(original);
 });
 it('retains nominal/closed/open/adjusted/source capacity and installation boundaries',()=>{
  expect(FS63_SOURCE.nominalMm).toEqual([625,650,1910]);expect(FS63_SOURCE.closedDrawingMm).toEqual([625,685,1910]);
  expect(FS63_SOURCE.closedDrawingMm[1]).toBe(FS63_SOURCE.nominalMm[1]+FS63_SOURCE.handleProjectionMm);
  expect([FS63_SOURCE.illustratedOpenDepthMm,FS63_SOURCE.illustratedOpenSideProjectionMm,FS63_SOURCE.illustratedAdjustedHeightMm]).toEqual([1196,4,1940]);
  expect([FS63_SOURCE.ratedCapacityL,FS63_SOURCE.coolingVolumeL,FS63_SOURCE.sourceTemperatureC,FS63_SOURCE.sourceAmbientTemperatureC,FS63_SOURCE.excludesIceCream]).toEqual([266,401,-20,30,true]);
  expect(FS63_SOURCE.sourcePriceExTaxYen).toBe(1512000);
  expect([FS63_SOURCE.rawRevision,FS63_SOURCE.rawScope,FS63_SOURCE.wholeVisual,FS63_SOURCE.registered]).toEqual(['0.1.1','raw-geometry-pass-only','HOLD',false]);
  expect(FS63_SOURCE.rawTriangleCounts).toEqual([2206,654,426]);
 });
 it.each(['convenience','mini-super'])('existing MRS original guard fails closed, no FS readout %s',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,key=id==='convenience'?'freezer':'frozen',g=ref.gaps.find(g=>g.key===key)!;
  for(const [status,level] of [['edited-layout','level_ground'],['source-level-missing','level_ground'],['original-layout','other']] as const){
   const mrs=mrsHighReservationComparison(ref,g,doc.project,status,level);if(!mrs)throw Error('missing guard');
   expect(fs63FreezerComparison(mrs)).toEqual({state:'hold',reason:'source-or-layout-unverified'});
   expect(mounted(doc,key,status,true,level)).not.toContain('data-role="fs63-freezer-reference"');
  }
  const good=mrsHighReservationComparison(ref,g,doc.project,'original-layout','level_ground');if(!good||good.state!=='source-arithmetic-only')throw Error('missing good');
  expect(fs63FreezerComparison({...good,comparisonRunDepthMm:[3400,999]}).state).toBe('hold');
  const malformed={...good};
  expect(Reflect.set(malformed,'originalRectMm',[0,0,1,1])).toBe(true);
  expect(malformed.originalRectMm).toEqual([0,0,1,1]);
  expect(fs63FreezerComparison(malformed).state).toBe('hold');
 });
 it.each(['bakery','ramen-quick','cafe-compact','apparel'])('unrelated original not offered %s',async id=>{
  const doc=await load(id);for(const gap of doc.project.planningReference!.gaps)expect(mounted(doc,gap.key)).not.toContain('data-role="fs63-freezer-reference"');
 });
});
