import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {planningReferenceStatus} from './planningReservationReference';
import {findAssetPreset,FIXTURE_ASSET_PRESETS} from '../data/fixtureAssets';
import {builtinAssetForPreset} from './builtinAssets';
import {fixturesCsvBlob} from './exporters';
import {summarizeManufacturerReferenceBudget} from './manufacturerReferenceBudget';
import {DELUXE900_REFERENCE as D,S145_REFERENCE as S,BL005_ORIGINAL_COMPARISON as O,DELUXE_AUTHORED_GEOMETRY_HOLD as H,deluxe900ReservationComparison,s145OnDeluxeNominalReference} from './deluxe900ReservationComparison';
import historicalNative from './__fixtures__/deluxe900-fictional-cafe-native-e95789.floorplan.json?raw';
import type {FloorplanDocument,SamplePlanningGap} from '../types';

async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const selected=(doc:FloorplanDocument)=>doc.project.planningReference!.gaps.find(g=>g.key==='counter')!;
const reject={state:'hold',reason:'source-or-layout-unverified'};
const policy={visual:'HOLD',adoption:'not-registered',placement:null,physicalCertification:false,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false};
describe('DELUXE-900 and separate S145 read-only original reservation comparison',()=>{
 it.each(['cafe-compact','cafe-espresso'])('original source only %s; exact native document, price, fixture count and CSV unchanged',async id=>{
  const doc=await load(id),g=selected(doc),before=JSON.stringify(doc),csv=await fixturesCsvBlob(doc).text(),budget=summarizeManufacturerReferenceBudget(doc.fixtures,doc.levels.map(l=>l.id));
  expect(planningReferenceStatus(doc)).toBe('original-layout');
  expect(deluxe900ReservationComparison(doc,g,'level_ground')).toMatchObject({state:'source-arithmetic-only',sampleId:id,originalGapMm:[300,2600,3600,650],referenceResidualMm:[2700,100],originalResidualMm:[2400,50],nominalDifferenceMm:[-300,-50,0],staffTopDeltaMm:0,customerTopDeltaMm:0,customerDepthDeltaMm:-25,optionalBagShelfDepthResidualMm:-50,listedPriceDeltaExTaxYen:-8500,deviceComparison:null,authoredGeometry:null,...policy});
  expect(JSON.stringify(doc)).toBe(before);expect(await fixturesCsvBlob(doc).text()).toBe(csv);expect(summarizeManufacturerReferenceBudget(doc.fixtures,doc.levels.map(l=>l.id))).toEqual(budget);
 });
 it('exact archived fictional café native import (not builtin picker) and its edited-route negative',async()=>{
  const d=parseDocument(historicalNative)!;expect(d).not.toBeNull();
  expect(d.project.id).toBe('business-sample-fictional-cafe-morning-light');
  expect(d.fixtures).toHaveLength(30);expect(d.project.planningReference!.gaps).toHaveLength(4);expect(planningReferenceStatus(d)).toBe('original-layout');
  const g=selected(d),before=JSON.stringify(d),csv=await fixturesCsvBlob(d).text(),budget=summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id));
  expect(deluxe900ReservationComparison(d,g,'level_ground')).toMatchObject({state:'source-arithmetic-only',sampleId:'fictional-cafe-morning-light',sourceVersion:'manifest-v1-fnv32-8602cdf4-9344',originalGapMm:[300,3400,3600,650],referenceResidualMm:[2700,100],authoredGeometry:null,deviceComparison:null,...policy});
  expect(JSON.stringify(d)).toBe(before);expect(await fixturesCsvBlob(d).text()).toBe(csv);expect(summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id))).toEqual(budget);
  const e=structuredClone(d);e.fixtures[0].y+=.1;expect(planningReferenceStatus(e)).toBe('edited-layout');expect(deluxe900ReservationComparison(e,selected(e),'level_ground')).toEqual(reject);
 });
 it('foreign doc, wrong source, edited raw geometry, other floor or nonmember/duplicate/altered gap cannot surface numbers',async()=>{
  const d=await load('cafe-compact'),g=selected(d);
  expect(deluxe900ReservationComparison(d,{...g},'level_ground')).toEqual(reject);
  expect(deluxe900ReservationComparison(d,g,'other')).toEqual(reject);
  const changed=(mutate:(d:FloorplanDocument)=>void)=>{const c=structuredClone(d);mutate(c);expect(deluxe900ReservationComparison(c,selected(c),'level_ground')).toEqual(reject);};
  changed(c=>{c.fixtures[0].x+=.01;});
  changed(c=>{c.project.id='unverified-project';});
  changed(c=>{const r=c.project.planningReference!;c.project.planningReference={...r,origin:{...r.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}};});
  changed(c=>{const r=c.project.planningReference!;c.project.planningReference={...r,origin:{...r.origin,sourceLevelId:'other'}};});

  const patchGap=(patch:Partial<SamplePlanningGap>)=>changed(c=>{const r=c.project.planningReference!;c.project.planningReference={...r,gaps:r.gaps.map(x=>x.key==='counter'?{...x,...patch}:x)};});
  patchGap({rectMm:[300,2600,3599,650]});patchGap({backlogIds:['BL-006','BL-005']});patchGap({priority:'P1'});patchGap({label:'別要求'});patchGap({candidateReference:{label:'未確認',state:'unregistered-reference'}});
  changed(c=>{const r=c.project.planningReference!;c.project.planningReference={...r,gaps:r.gaps.map((x,i)=>i===1?{...x,key:'counter'}:x)};});
  const other=d.project.planningReference!.gaps.find(x=>x.key!=='counter')!;
  expect(deluxe900ReservationComparison(d,other,'level_ground')).toBeNull();
  const unrelated=await load('bakery');for(const gap of unrelated.project.planningReference!.gaps)expect(deluxe900ReservationComparison(unrelated,gap,'level_ground')).toBeNull();
 });
 it('source price scopes remain distinct, no registry, placement or support output',()=>{
  expect(D).toMatchObject({sku:'119889',nominalMm:[900,550,1100],price:{yen:84500,tax:'exclusive',scope:'listed-reference-not-estimate'},...policy});
  expect(O).toMatchObject({model:'61-830-18-1',nominalMm:[1200,600,1100],price:{yen:93000,tax:'exclusive'}});
  expect(S).toMatchObject({model:'S145',nominalMm:[86.4,142.2,63.5],price:{yen:39980,tax:'inclusive',scope:'listed-reference-not-estimate'},...policy});
  for(const source of [D,S]){expect(source).not.toHaveProperty('presetId');expect(source).not.toHaveProperty('unitCostYen');expect(findAssetPreset(source.model)).toBeUndefined();expect(FIXTURE_ASSET_PRESETS.some(p=>p.model===source.model)).toBe(false);expect(builtinAssetForPreset(source.model,'near')).toBeNull();}
  expect(s145OnDeluxeNominalReference('wrong')).toBeNull();
  const r=s145OnDeluxeNominalReference(D.nearSha256)!;
  expect(r).toMatchObject({state:'source-arithmetic-only',host:'DELUXE-900',device:'S145',lipDepthMm:175,depthResidualMm:32.8,centeredDepthMarginEachMm:16.4,support:null,operation:null,cableClearance:null,actualHostFixtureId:null,...policy});
  expect(r.centeredSweepDiameterMm).toBeCloseTo(166.39050453676737,9);
  expect(r.centeredSweepDepthMarginEachMm).toBeCloseTo(4.304747731616317,9);
 });
 it('private historic authored route issue not returned as live fit or actual placement',()=>{
  expect(H).toMatchObject({scope:'private-cafe-historic-static-comparison-not-current-plan',originalReservedMm2:2340000,authoredBodyOverlapMm2:495000,originalReservationResidualMm2:1845000,oldOrderStandingOverlapMm2:675000,requiresAuthoredRouteRevision:true,authoredPortalLeftMarginMm:65,originalFixtureCount:30,originalUnplacedCount:4,actualPlacement:null,actualOperation:null,clearanceApproved:false,...policy});
 });
});
