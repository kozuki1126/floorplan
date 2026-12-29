import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import type {FloorplanDocument} from '../types';
import {openArchiveReferenceLease,closeArchiveReferenceLease,type ArchiveReadScope,type ArchiveReferenceLease} from './archiveGeneratedReferenceSourceV1';
import type {ArchiveReservation} from './generatedArchiveReferenceCatalogV1.mjs';
import {canRequestBL031PlanComparison,issueBL031PlanComparison,isBL031PlanComparisonCurrent} from './archiveBL031PlanComparisonV1';
import {ArchiveBL031PlanComparisonCardV1} from '../components/ArchiveBL031PlanComparisonCardV1';
const fixture=(name='east-court.floorplan.json')=>JSON.parse(readFileSync(new URL('../../assets/samples/fictional-projects/'+name,import.meta.url),'utf8')) as FloorplanDocument;
const input=(id:ArchiveReservation)=>({descriptor:Uint8Array.from(readFileSync(new URL('./__fixtures__/archive-reference-'+id.toLowerCase()+'-descriptor.json',import.meta.url))),archive:Uint8Array.from(readFileSync(new URL('../../assets/pilots/'+(id==='BL031'?'sdrs-tsr-b090xb-rear-slide-closed-reference-v0.1.0-visual-HOLD.zip':'cleansui-mp02-2-external-reference-v0.1.2-visual-HOLD.zip'),import.meta.url)))});
const setup=async(p=fixture(),id:ArchiveReservation='BL031')=>{
 const owner={present:p};let s:ArchiveReadScope={owner,present:p,levelId:'level_ground',replacementEpoch:1,levelGeneration:1,modeGeneration:1,mode:'viewing',enabled:true};
 const read=()=>s;const opened=await openArchiveReferenceLease(id,input(id),s,read);expect(opened.ok).toBe(true);if(!opened.ok)throw Error('source lease HOLD');
 return{p,get scope(){return s;},read,lease:opened.lease,replace(next:ArchiveReadScope){s=next;}};
};
describe('BL031 exact edited-layout read-only comparator (source candidate)',()=>{
 it('requires explicit issuance, uses nested reservation, exact nominal readout, no native mutation',async()=>{
  const x=await setup(),before=JSON.stringify(x.p),html=renderToStaticMarkup(<ArchiveBL031PlanComparisonCardV1 scope={x.scope} readScope={x.read} lease={x.lease}/>);
  expect(html).toContain('旧予約と閉鎖外形を比較（参考）');expect(html).not.toContain('1283.5');expect(html).not.toContain('現正本内の予約');
  expect(canRequestBL031PlanComparison(x.scope,x.read,x.lease)).toBe(true);
  const q=await issueBL031PlanComparison(x.scope,x.read,x.lease);
  expect(q).toMatchObject({sourceStatus:'edited-layout',reservationMm:[300,4500,1000,650],historicalReservationMm:[300,3850,1000,650],nominalWdhMm:[900,493,1000],centeredNominalRectMm:[350,4578.5,900,493],residualTotalMm:[100,157],rearDirectWallFaceDistanceMm:1283.5,rotation90DepthExcessMm:250,actualPlacement:null,clearance:null,staffRoute:null,airflow:null,quote:null,physicalFit:null,fulfillment:false,budgetContribution:false,nativeAdmission:false,visual:'HOLD'});
  if(!q)throw Error('comparison HOLD');
  expect(isBL031PlanComparisonCurrent(q,x.scope,x.read,x.lease)).toBe(true);
  expect(isBL031PlanComparisonCurrent({...q},x.scope,x.read,x.lease)).toBe(false);
  expect(JSON.stringify(x.p)).toBe(before);
  closeArchiveReferenceLease(x.lease);expect(isBL031PlanComparisonCurrent(q,x.scope,x.read,x.lease)).toBe(false);
 });
 it('rejects BL032, forged lease, original layout, root-only reference, missing source level, old historical rectangle',async()=>{
  const mp=await setup(fixture(),'BL032');expect(canRequestBL031PlanComparison(mp.scope,mp.read,mp.lease)).toBe(false);
  expect(renderToStaticMarkup(<ArchiveBL031PlanComparisonCardV1 scope={mp.scope} readScope={mp.read} lease={mp.lease}/>)).toBe('');
  const x=await setup();expect(await issueBL031PlanComparison(x.scope,x.read,{...x.lease} as ArchiveReferenceLease)).toBeNull();
  const original=await setup(fixture('cafe-original.floorplan.json'));expect(await issueBL031PlanComparison(original.scope,original.read,original.lease)).toBeNull();
  const rootOnly=fixture();Object.assign(rootOnly,{planningReference:rootOnly.project.planningReference});delete rootOnly.project.planningReference;
  const rt=await setup(rootOnly);expect(await issueBL031PlanComparison(rt.scope,rt.read,rt.lease)).toBeNull();
  const old=fixture(),pr=old.project.planningReference!;old.project.planningReference={...pr,gaps:pr.gaps.map(g=>g.key==='pastry'?{...g,rectMm:[300,3850,1000,650]as const}:g)};
  const ov=await setup(old);expect(await issueBL031PlanComparison(ov.scope,ov.read,ov.lease)).toBeNull();
  const missing=fixture();missing.levels=[];const ms=await setup(missing);expect(await issueBL031PlanComparison(ms.scope,ms.read,ms.lease)).toBeNull();
 });
 it('rejects changed geometry or source metadata and same-object mutation, without treating changed layout as fulfilled',async()=>{
  const x=await setup();const q=await issueBL031PlanComparison(x.scope,x.read,x.lease);expect(q).not.toBeNull();if(!q)throw Error('comparison HOLD');
  x.p.fixtures[0]!.x+=.01;
  expect(isBL031PlanComparisonCurrent(q,x.scope,x.read,x.lease)).toBe(false);expect(await issueBL031PlanComparison(x.scope,x.read,x.lease)).toBeNull();
  const y=await setup(),pr=y.p.project.planningReference!;y.p.project.planningReference={...pr,gaps:pr.gaps.map((g,i)=>i===0?{...g,reason:g.reason+'変更'}:g)};
  expect(await issueBL031PlanComparison(y.scope,y.read,y.lease)).toBeNull();
  const z=await setup();z.p.fixtureTypes[0]!.model='OTHER';
  expect(await issueBL031PlanComparison(z.scope,z.read,z.lease)).toBeNull();
  const added=await setup();added.p.fixtures[0]!.model='TSR-B090XB';
  expect(await issueBL031PlanComparison(added.scope,added.read,added.lease)).toBeNull();
 });
 it('missing optional fixtureTypeId hides the card and rejects read-only issuance',async()=>{
  const x=await setup();delete x.p.fixtures[0]!.fixtureTypeId;
  expect(canRequestBL031PlanComparison(x.scope,x.read,x.lease)).toBe(false);expect(await issueBL031PlanComparison(x.scope,x.read,x.lease)).toBeNull();
  expect(renderToStaticMarkup(<ArchiveBL031PlanComparisonCardV1 scope={x.scope} readScope={x.read} lease={x.lease}/>)).toBe('');
 });
 it('missing linked assetModelId hides the card without inventing a default identity',async()=>{
  const x=await setup(),id=x.p.fixtures[0]!.fixtureTypeId,t=x.p.fixtureTypes.find(t=>t.id===id);expect(t).toBeDefined();if(!t)throw Error('fixture type missing from original sample');delete t.assetModelId;
  expect(canRequestBL031PlanComparison(x.scope,x.read,x.lease)).toBe(false);expect(await issueBL031PlanComparison(x.scope,x.read,x.lease)).toBeNull();
  expect(renderToStaticMarkup(<ArchiveBL031PlanComparisonCardV1 scope={x.scope} readScope={x.read} lease={x.lease}/>)).toBe('');
 });
 it('invalidates on owner/epoch/level/mode/generation/disabled and async late result',async()=>{
  const x=await setup(),s=x.scope,q=await issueBL031PlanComparison(s,x.read,x.lease);expect(q).not.toBeNull();if(!q)throw Error('comparison HOLD');
  for(const changed of [{...s,owner:{present:x.p}},{...s,replacementEpoch:2},{...s,levelId:'other'},{...s,mode:'editing' as const},{...s,modeGeneration:2},{...s,levelGeneration:2},{...s,enabled:false}]){
   x.replace(changed);expect(isBL031PlanComparisonCurrent(q,s,x.read,x.lease)).toBe(false);expect(canRequestBL031PlanComparison(s,x.read,x.lease)).toBe(false);
   expect(renderToStaticMarkup(<ArchiveBL031PlanComparisonCardV1 scope={s} readScope={x.read} lease={x.lease}/>)).toBe('');
  }
  x.replace(s);const pending=issueBL031PlanComparison(s,x.read,x.lease);x.replace({...s,replacementEpoch:9});expect(await pending).toBeNull();
 });
});
