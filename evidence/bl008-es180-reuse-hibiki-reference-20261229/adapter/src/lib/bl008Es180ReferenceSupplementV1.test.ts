import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {readFileSync} from 'node:fs';
import {planningReferenceStatus} from './planningReservationReference';
import {bl008ChilledReservationComparison} from './bl008ChilledReservationComparison';
import {bl008Es180ReferenceSupplementV1 as supplement,ES180_REFERENCE as E} from './bl008Es180ReferenceSupplementV1';
import type {FloorplanDocument} from '../types';
const ids=['mini-super','mini-super-sar-es90fu-island-trial','mini-super-mpr3-receiving-trial','mini-super-rcs612n-bagging-trial'];
async function load(id:string):Promise<FloorplanDocument>{
 let d:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{d=parseDocument(raw);return d!==null;})).toBe(true);
 if(!d)throw Error('sample');
 return d;
}
describe('ES180 archived generated-but-unregistered supplement only',()=>{
 it('four exact historical deli gaps, original existing comparison and documents unchanged',async()=>{
  for(const id of ids){
   const d=await load(id),r=d.project.planningReference!,g=r.gaps.find(g=>g.key==='deli')!,before=JSON.stringify(d);
   const status=planningReferenceStatus(d)!;
   expect(status).toBe('original-layout');
   const base=JSON.stringify(bl008ChilledReservationComparison(r,g,d.project,status,'level_ground'));
   const extra=supplement(r,g,d.project,status,'level_ground');
   expect(extra).toMatchObject({scope:'unregistered-source-arithmetic-supplement',candidate:{sku:'SAR-ES180FU',nominalMm:[1770,870,830],adoption:'generated-unregistered-reference',visual:'HOLD'},originalRectMm:[400,4050,4200,1000],sumWidthMm:4110,maxDepthMm:870,nominalDifferenceMm:[90,130],hypotheticalDifferenceMm:[50,130],catalogRatedLArithmetic:693,separateSourcePricesExTaxYen:3408000,placement:null,actualFit:'not-assessed',fulfillsDemand:false,admitsFixture:false,contributesToBudget:false,physicalCertification:false});
   expect(JSON.stringify(d)).toBe(before);
   expect(JSON.stringify(bl008ChilledReservationComparison(r,g,d.project,status,'level_ground'))).toBe(base);
  }
  expect(E.rawArchiveGit).toBe('7972093548ab29687bd4fe203188fe29fc209f0e');
 });
 it('wrong gap, edited layout, wrong level, forged metadata and unrelated current native HIBIKI do not extrapolate',async()=>{
  const d=await load(ids[0]!),r=d.project.planningReference!,g=r.gaps.find(g=>g.key==='deli')!,chilled=r.gaps.find(g=>g.key==='chilled')!;
  expect(supplement(r,chilled,d.project,'original-layout','level_ground')).toBeNull();
  expect(supplement(r,g,d.project,'edited-layout','level_ground')).toBeNull();
  expect(supplement(r,g,d.project,'original-layout','other')).toBeNull();
  expect(supplement(r,{...g},d.project,'original-layout','level_ground')).toBeNull();
  const native=parseDocument(readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8'))!;
  expect(native.project.planningReference).toBeUndefined();
  expect(supplement(r,g,native.project,'original-layout','level_ground')).toBeNull();
 });
});
