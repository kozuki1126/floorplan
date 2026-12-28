/** Isolated pure sidecar/geometry/JSON tests on existing adopted sample source. */
import {describe,it,expect} from 'vitest';
import type {FloorplanDocument} from '../types';
import {buildBusinessSampleDocument} from './businessSampleDocument';
import {parseDocument} from './storage';
import bakeryText from '../../assets/samples/business-samples-linked.json?raw';
import treText from '../../assets/samples/bakery-tre-nb-width-trial.json?raw';
import hrText from '../../assets/samples/ramen-hr120bt-cold-access-trial.json?raw';
import {
 dimensionReferenceCandidates,createDimensionReferenceSidecar,parseDimensionReferenceSidecar,
 exportDimensionReferenceSidecar,measureDimensionReferenceSidecar,type ReferenceEntry,
 type ReferenceResult,type DimensionReferenceSidecar,
} from './dimensionReferenceSidecar';
const value=<T>(r:ReferenceResult<T>):T=>{if(!r.ok)throw Error(r.reason);return r.value;};
const catalog=dimensionReferenceCandidates();
const bw=catalog.find(c=>c.candidateKey==='bw186n')!,to=catalog.find(c=>c.candidateKey==='to500-sa1208')!;
const base=():FloorplanDocument=>buildBusinessSampleDocument(JSON.parse(bakeryText).scenes.find((s:{id:string})=>s.id==='bakery')).document;
const tre=():FloorplanDocument=>buildBusinessSampleDocument(JSON.parse(treText)).document;
const hr=():FloorplanDocument=>parseDocument(JSON.stringify(buildBusinessSampleDocument(JSON.parse(hrText)).document))!;
const raw=(d:FloorplanDocument)=>JSON.stringify(d);
const oldPrep='fixture-bakery-prep';
const bwEntry:ReferenceEntry={id:'ref:bw-compare',candidateKey:'bw186n',nearSha256:bw.nearSha256,levelId:'level_ground',xMm:1200,yMm:250,rotationDeg:0,comparisonFixtureId:oldPrep};
const toEntry:ReferenceEntry={id:'ref:to-flour',candidateKey:'to500-sa1208',nearSha256:to.nearSha256,levelId:'level_ground',xMm:2800,yMm:3000,rotationDeg:0,frameMm:[2750,2975,520,650]};
async function create(d:FloorplanDocument,entries:unknown){return value(await createDimensionReferenceSidecar(raw(d),d,entries));}
async function measure(d:FloorplanDocument,s:DimensionReferenceSidecar){return value(await measureDimensionReferenceSidecar(s,raw(d),d));}

describe('dimension-reference sidecar V1, never normal fixtures',()=>{
 it('preserves six exact prior candidates, adds one explicit USF closed reference, no registration/physical status',async()=>{
  expect(catalog.map(x=>x.candidateKey)).toEqual(['bw186n','to500-sa1208','hr120b3','mrs180fwtr2','rsc-d150kh','sar-v660k','usf120at3']);
  const sixDigest=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(catalog.slice(0,6))));
  expect(Array.from(new Uint8Array(sixDigest),v=>v.toString(16).padStart(2,'0')).join('')).toBe('b68a95a3c624ad882512b03d0842976cb837061169098eec334d1bd7c4d31c3b');
  const priorFiveDigest=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(catalog.slice(0,5))));
  expect(Array.from(new Uint8Array(priorFiveDigest),v=>v.toString(16).padStart(2,'0')).join('')).toBe('4dc9471aa59df9cb6846c747d730ae21597149cfa81d8e9a47ecce5bc2edb75d');
  const priorDigest=await globalThis.crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(catalog.slice(0,4))));
  expect(Array.from(new Uint8Array(priorDigest),v=>v.toString(16).padStart(2,'0')).join('')).toBe('988ba275813154b2b949ff3a78e57cddc7a823c5bca0f7ed4f98258baca816c7');
  expect(catalog.slice(0,4).map(x=>[x.nominalMm,x.modelClosedBoundsMm,x.referencePriceExTaxYen,x.visual,x.adoption,x.realOccupiedMm])).toEqual([
   [[1800,600,800],[-900,-300,0,900,300,800],88000,'HOLD','not-registered',null],
   [[412,570,700],[-206,-285,0,206,285,700],190000,'HOLD','not-registered',null],
   [[1200,800,1910],[-600,-433,0,600,400,1910],1463000,'HOLD','not-registered',null],
   [[1800,650,1900],[-900,-371.75,0,900,371.75,1900],2314000,'HOLD','not-registered',null],
  ]);
  expect(Object.isFrozen(catalog)&&catalog.every(x=>Object.isFrozen(x)&&Object.isFrozen(x.nominalMm)&&Object.isFrozen(x.modelOpenReferenceBoundsMm??x.modelClosedBoundsMm))).toBe(true);
 });
 it('BW same-footprint comparison shows -50 mm without substitution or source/BOM mutation',async()=>{
  const doc=base(),before=raw(doc),s=await create(doc,[bwEntry]),[r]=await measure(doc,s);
  expect(r.modelClosedMm).toEqual([1800,600,800]);for(const [key,v] of Object.entries({minX:1200,minY:250,maxX:3000,maxY:850}))expect(r.aabbMm[key as keyof typeof r.aabbMm]).toBeCloseTo(v,6);
  expect(r.comparison).toMatchObject({originalFixtureId:oldPrep,originalModel:'TRE-WT-180NB',originalMm:[1800,600,850],deltaMm:[0,0,-50],existingManufacturerReferencePrice:null,scope:'comparison-only-not-substitution'});
  const overlap=r.overlaps.find(o=>o.kind==='fixture'&&o.id===oldPrep)!;expect(overlap.relation).toBe('comparison-original');expect(overlap.polygonPositiveAreaMm2).toBeCloseTo(1080000,4);
  expect(r.candidateReferencePrice).toMatchObject({yen:88000,scope:'manufacturer-ex-tax-reference-not-budget'});
  expect([r.fulfillment,r.physicalCertification,r.defaultExport]).toEqual([false,false,false]);expect(r.footprint).toBe('inside-reference');
  expect(doc.fixtures.length).toBe(8);expect(raw(doc)).toBe(before);
 });
 it('TO500 added reference rectangle gives 108/80 frame residual, not real placed fixture or gap closure',async()=>{
  const doc=tre(),before=raw(doc),s=await create(doc,[toEntry]),[r]=await measure(doc,s);
  expect(doc.fixtures.length).toBe(9);expect(doc.project.planningReference!.gaps).toHaveLength(8);
  expect(r.modelClosedMm).toEqual([412,570,700]);expect(r.frame!.sizeResidualMm[0]).toBeCloseTo(108,6);expect(r.frame!.sizeResidualMm[1]).toBeCloseTo(80,6);
  r.frame!.sideResidualMm.forEach((v,i)=>expect(v).toBeCloseTo([50,58,25,55][i],6));
  expect(r.frame).toMatchObject({containsAabb:true,scope:'conceptual-frame-not-clearance'});expect(r.sourceRoutes).toBe('not-materialized-in-project');
  expect(r.candidateReferencePrice.yen).toBe(190000);expect(r.overlaps.filter(o=>o.kind==='fixture'&&o.polygonPositiveAreaMm2>0)).toEqual([]);
  expect(r.fulfillment).toBe(false);expect(raw(doc)).toBe(before);
 });
 it('HR-120B3 shows actual closed-depth deficit without treating nominal, route or requirements as fulfilled',async()=>{
  const doc=hr(),before=raw(doc),c=catalog.find(x=>x.candidateKey==='hr120b3')!;
  const entry:ReferenceEntry={id:'ref:hr-deep',candidateKey:'hr120b3',nearSha256:c.nearSha256,levelId:'level_ground',xMm:250,yMm:2100,rotationDeg:0,comparisonFixtureId:'fixture-ramen-hr120bt-cold-access-trial-fridge',frameMm:[200,2050,1400,750]};
  expect(c).toMatchObject({nearSha256:'b2f688dcf495dad59ec294c2b1170a976dc2bd3670deb1980c1e6ba090c6719c',nearByteLength:121992,rawArchiveBlob:'e68e83693de44b8d5ee356b0fef6b45f5f64f4f2',sourceUrl:'https://www.epoch88.com/wp-content/item_spec/HR-120B3.pdf',priceSourceUrl:'https://www.hoshizaki.co.jp/p/f-refrigerator/vertical/hr-1203/',priceObservedJst:'2026-12-26',realOccupiedMm:null,operatingClearanceMm:null});
  const s=await create(doc,[entry]),[r]=await measure(doc,s);expect(r.modelClosedMm).toEqual([1200,833,1910]);
  for(const [k,v]of Object.entries({minX:250,minY:2100,maxX:1450,maxY:2933}))expect(r.aabbMm[k as keyof typeof r.aabbMm]).toBeCloseTo(v,6);
  r.comparison!.deltaMm.forEach((v,i)=>expect(v).toBeCloseTo([0,150,0][i],6));expect(r.comparison).toMatchObject({originalModel:'HR-120BT',originalMm:[1200,683,1910],scope:'comparison-only-not-substitution',existingManufacturerReferencePrice:null});
  r.frame!.sizeResidualMm.forEach((v,i)=>expect(v).toBeCloseTo([200,-83][i],6));r.frame!.sideResidualMm.forEach((v,i)=>expect(v).toBeCloseTo([50,150,50,-133][i],6));
  expect(r.frame).toMatchObject({containsAabb:false,scope:'conceptual-frame-not-clearance'});expect(r.sourceRoutes).toBe('not-materialized-in-project');
  expect(r.overlaps.filter(o=>o.relation==='other-geometry'&&o.polygonPositiveAreaMm2>0)).toEqual([]);expect(r.overlaps.find(o=>o.relation==='comparison-original')?.polygonPositiveAreaMm2).toBeCloseTo(819600,3);
  expect(doc.fixtures).toHaveLength(22);expect(doc.project.planningReference!.gaps).toHaveLength(5);expect([r.fulfillment,r.physicalCertification,r.defaultExport]).toEqual([false,false,false]);
  const file=value(await exportDimensionReferenceSidecar(s,before,doc));expect(parseDocument(file)).toBeNull();expect(value(await parseDimensionReferenceSidecar(file,before,doc))).toEqual(s);
  expect(await createDimensionReferenceSidecar(before,doc,[{...entry,nearSha256:bw.nearSha256}])).toEqual({ok:false,reason:'source-mismatch'});expect(raw(doc)).toBe(before);
 });
 it('MRS closed envelope, source open drawing and price distinct; sidecar only with exact raw source hash',async()=>{
  const doc=buildBusinessSampleDocument(JSON.parse(bakeryText).scenes.find((s:{id:string})=>s.id==='convenience')).document,before=raw(doc),c=catalog.find(x=>x.candidateKey==='mrs180fwtr2')!;
  expect(c).toMatchObject({nearSha256:'90bd5b655836c3067990709b69d5b315ff2a25b9acbb9f6273d808054c57143d',nearByteLength:166344,rawArchiveBlob:'2ff2b5955f86133b05d855fa7b2ca0b0e2ed5916',sourceOpenDrawingDepthMm:1262,sourceOpenDrawingAngleDeg:110,sourceOpenLateralReferenceMm:227,sourceAdjustHeightMinMm:1895,sourceAdjustHeightMaxMm:1910,realOccupiedMm:null,operatingClearanceMm:null});
  const e:ReferenceEntry={id:'ref:mrs',candidateKey:'mrs180fwtr2',nearSha256:c.nearSha256,levelId:'level_ground',xMm:10425,yMm:3878.25,rotationDeg:90,frameMm:[10900,2550,850,3400]};
  const s=await create(doc,[e]),[m]=await measure(doc,s);expect(m.modelClosedMm).toEqual([1800,743.5,1900]);
  for(const [k,n] of Object.entries({minX:10953.25,maxX:11696.75,minY:3350,maxY:5150}))expect(m.aabbMm[k as keyof typeof m.aabbMm]).toBeCloseTo(n,6);
  m.frame!.sizeResidualMm.forEach((n,i)=>expect(n).toBeCloseTo([106.5,1600][i],6));expect(m.frame).toMatchObject({containsAabb:true,scope:'conceptual-frame-not-clearance'});expect(m.candidateReferencePrice).toMatchObject({yen:2314000,scope:'manufacturer-ex-tax-reference-not-budget'});
  expect([m.fulfillment,m.physicalCertification,m.defaultExport]).toEqual([false,false,false]);expect(doc.fixtures).toHaveLength(30);expect(doc.project.planningReference!.gaps).toHaveLength(5);
  const file=value(await exportDimensionReferenceSidecar(s,before,doc));expect(parseDocument(file)).toBeNull();expect(value(await parseDimensionReferenceSidecar(file,before,doc))).toEqual(s);
  expect(await createDimensionReferenceSidecar(before,doc,[{...e,nearSha256:bw.nearSha256}])).toEqual({ok:false,reason:'source-mismatch'});
  expect(await createDimensionReferenceSidecar(before,doc,[{...e,sourceOpenDrawingDepthMm:1262}])).toEqual({ok:false,reason:'invalid-sidecar'});expect(raw(doc)).toBe(before);
 });
 it('reference rotation uses exact rectangle, not frozen AABB or support',async()=>{
  const doc=base(),s=await create(doc,[{...bwEntry,xMm:3000,yMm:2000,rotationDeg:90,comparisonFixtureId:undefined}].map(x=>Object.fromEntries(Object.entries(x).filter(([,v])=>v!==undefined))));
  const [r]=await measure(doc,s);expect(r.aabbMm.minX).toBeCloseTo(3600,6);expect(r.aabbMm.maxX).toBeCloseTo(4200,6);expect(r.aabbMm.minY).toBeCloseTo(1400,6);expect(r.aabbMm.maxY).toBeCloseTo(3200,6);expect(r.polygonMm).toHaveLength(4);
  const [outside]=await measure(doc,await create(doc,[{...toEntry,xMm:-1000}]));expect(outside.footprint).toBe('outside-reference');
 });
 it('AABB overlap does not imply exact polygon intrusion; local zone geometry uses project offsets',async()=>{
  const doc=base();doc.obstacles.push({id:'corner',kind:'column',name:'corner',levelId:'level_ground',x:.87,y:.95,width:.02,depth:.02,locked:false});
  doc.zones.push({id:'localzone',name:'local',kind:'custom',levelId:'level_ground',x:2,y:2,width:.5,depth:.5,polygon:[{x:0,y:0},{x:.5,y:0},{x:.5,y:.5},{x:0,y:.5}],color:'#aaa',locked:false,required:false,notes:''});
  const s=await create(doc,[{...toEntry,xMm:1000,yMm:1000,rotationDeg:45},{...toEntry,id:'ref:to-two',xMm:2100,yMm:2100}]);const [r,r2]=await measure(doc,s);
  const hit=r.overlaps.find(o=>o.id==='corner')!;expect(hit.aabbPositiveAreaMm2).toBeGreaterThan(0);expect(hit.polygonPositiveAreaMm2).toBe(0);
  expect(r2.overlaps.find(o=>o.id==='localzone')!.polygonPositiveAreaMm2).toBeGreaterThan(0);
 });
 it('authoritative level hole prevents inside claim',async()=>{
  const doc=base();doc.project.footprint={schemaVersion:4,coordinateUnit:'m',base:{id:'reference-test-base-set',regions:[{id:'outer-region',outer:{id:'outer',points:[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}]},holes:[{id:'hole',points:[{x:1,y:1},{x:1,y:2},{x:2,y:2},{x:2,y:1}]}]}]},levelOverrides:[]};
  const s=await create(doc,[{...toEntry,xMm:1200,yMm:1200}]);expect((await measure(doc,s))[0].footprint).toBe('outside-reference');
 });
 it('separate reference JSON only; exact reparse, normal doc parser rejects it',async()=>{
  const doc=base(),before=raw(doc),s=await create(doc,[bwEntry]),text=value(await exportDimensionReferenceSidecar(s,before,doc));
  expect(JSON.parse(text)).toEqual(s);expect(value(await parseDimensionReferenceSidecar(text,before,doc))).toEqual(s);
  const serialized=JSON.parse(text);expect(serialized).not.toHaveProperty('fixtures');expect(serialized).not.toHaveProperty('project');expect(serialized).not.toHaveProperty('assets');
  expect(parseDocument(text)).toBeNull();expect(raw(doc)).toBe(before);
 });
 it('reject stale or mismatched snapshot and alternate base raw bytes',async()=>{
  const doc=base(),before=raw(doc),s=await create(doc,[bwEntry]),src=JSON.stringify(s);
  const changed={...doc,project:{...doc.project,notes:doc.project.notes+' changed'}};
  expect(await parseDimensionReferenceSidecar(src,raw(changed),changed)).toEqual({ok:false,reason:'base-mismatch'});
  expect(await parseDimensionReferenceSidecar(src,before,changed)).toEqual({ok:false,reason:'invalid-base'});
  expect(await parseDimensionReferenceSidecar(src,JSON.stringify(doc,null,2),doc)).toEqual({ok:false,reason:'base-mismatch'});
 });
 it('reject duplicate/foreign/source override, invalid pose/frame, and any normal support/asset/price fields',async()=>{
  const doc=base(),r=raw(doc);
  for(const [patch,reason] of [[{id:'fixture-bakery-prep'},'invalid-identity'],[{candidateKey:'other'},'unknown-candidate'],[{nearSha256:'a'.repeat(64)},'source-mismatch'],[{levelId:'foreign'},'invalid-level'],[{xMm:Infinity},'invalid-pose'],[{rotationDeg:360},'invalid-pose'],[{comparisonFixtureId:'missing'},'invalid-comparison'],[{frameMm:[0,0,-1,1]},'invalid-frame'],[{widthMm:1800},'invalid-sidecar'],[{supportFixtureId:'support'},'invalid-sidecar'],[{hostWallId:'wall'},'invalid-sidecar'],[{assetPresetId:'fake'},'invalid-sidecar'],[{unitCostYen:1},'invalid-sidecar']] as const){
   expect(await createDimensionReferenceSidecar(r,doc,[{...bwEntry,...patch}])).toEqual({ok:false,reason});
  }
  expect(await createDimensionReferenceSidecar(r,doc,[bwEntry,bwEntry])).toEqual({ok:false,reason:'invalid-identity'});
  expect(await createDimensionReferenceSidecar(r,doc,[bwEntry,{...bwEntry,id:'ref:other'}])).toEqual({ok:false,reason:'invalid-comparison'});
  const s=await create(doc,[bwEntry]);
  expect(await exportDimensionReferenceSidecar({...s,fixtures:[]},r,doc)).toEqual({ok:false,reason:'invalid-sidecar'});
 });
 it('reject comparison target with children, unsupported placement and invalid authoritative geometry',async()=>{
  const doc=base();doc.fixtures.push({...doc.fixtures[0],id:'child',supportFixtureId:oldPrep,placementMode:'surface'});
  expect(await createDimensionReferenceSidecar(raw(doc),doc,[bwEntry])).toEqual({ok:false,reason:'invalid-comparison'});
  const invalid=base();invalid.project.footprint={schemaVersion:4,coordinateUnit:'m',base:{id:'reference-test-empty-set',regions:[]},levelOverrides:[]};
  expect(await createDimensionReferenceSidecar(raw(invalid),invalid,[bwEntry])).toEqual({ok:false,reason:'invalid-base'});
 });
});

describe('RSC-D150KH source-bound provisional nominal reference',()=>{
 const c=catalog.find(x=>x.candidateKey==='rsc-d150kh')!;
 const e:ReferenceEntry={id:'ref:rsc',candidateKey:'rsc-d150kh',nearSha256:c.nearSha256,levelId:'level_ground',xMm:350,yMm:5200,rotationDeg:0,frameMm:[350,5200,3500,650]};
 it('pins exact manufacturer nominal, raw model and visual HOLD, closed pose assumed and unknown price',async()=>{
  expect(c).toMatchObject({nominalMm:[1500,450,800],sourceBodyWdMm:[1460,410],modelClosedBoundsMm:[-750,-225,0,750,225,800],modelPoseStatus:'assumed-closed',nearSha256:'dfe036fb4d7de71b1fa54f4901d930d830d08e3e697fc96a77bbfb3e5c6b976d',nearByteLength:44720,rawArchiveBlob:'fb7078f90e8b27f42db6d87aeb65d76026de0897',visualHoldArchive:'0e384651b8c50de19e4af8c0ce05606a2aeeb9c7',visual:'HOLD',adoption:'not-registered',realOccupiedMm:null,operatingClearanceMm:null,referencePriceExTaxYen:null,priceSourceUrl:null,priceObservedJst:null});
  expect(Object.isFrozen(c.sourceBodyWdMm)).toBe(true);
  const doc=base(),before=raw(doc),s=await create(doc,[e]),[m]=await measure(doc,s);
  expect(m.modelClosedMm).toEqual([1500,450,800]);expect(m.flBottomMm).toBe(0);expect(m.flTopMm).toBe(800);
  expect(m.frame?.sizeResidualMm[0]).toBeCloseTo(2000,6);expect(m.frame?.sizeResidualMm[1]).toBeCloseTo(200,6);
  expect(m.candidateReferencePrice).toEqual({yen:null,dateJst:null,sourceUrl:null,scope:'unknown-not-budget'});
  expect(m).toMatchObject({fulfillment:false,physicalCertification:false,defaultExport:false});
  const saved=value(await exportDimensionReferenceSidecar(s,before,doc));expect(value(await parseDimensionReferenceSidecar(saved,before,doc))).toEqual(s);
  expect(JSON.parse(saved).entries).toEqual([e]);expect(parseDocument(saved)).toBeNull();expect(raw(doc)).toBe(before);
 });
 it('keeps prior reference serialization and known price exact alongside new candidate',async()=>{
  const d=base(),before=raw(d),only=await create(d,[bwEntry]),mix=await create(d,[bwEntry,e]);
  expect(mix.entries[0]).toEqual(only.entries[0]);expect(mix.base).toEqual(only.base);
  const onlyJSON=value(await exportDimensionReferenceSidecar(only,before,d));
  expect(onlyJSON).toBe(JSON.stringify({app:'floorplan-dimension-reference',schemaVersion:1,scope:'dimension-reference-only',base:only.base,entries:[bwEntry]},null,2));
  const [b]=await measure(d,only);
  expect(b.candidateReferencePrice).toEqual({yen:88000,dateJst:'2026-12-26',sourceUrl:'https://www.maruzen-kitchen.co.jp/product/work-equipment/cooking-table/item-ct_030/',scope:'manufacturer-ex-tax-reference-not-budget'});
  expect(raw(d)).toBe(before);
 });
 it('fails closed on source, native placement, price and pose overrides; stale source rejected',async()=>{
  const d=base(),before=raw(d);
  for(const [patch,reason] of [[{nearSha256:bw.nearSha256},'source-mismatch'],[{candidateKey:'rsc-d150nh'},'unknown-candidate'],[{placementMode:'floor'},'invalid-sidecar'],[{supportFixtureId:'support'},'invalid-sidecar'],[{hostWallId:'wall'},'invalid-sidecar'],[{unitCostYen:0},'invalid-sidecar'],[{modelPoseStatus:'verified'},'invalid-sidecar'],[{fulfillment:true},'invalid-sidecar'],[{levelId:'foreign'},'invalid-level']] as const){
   expect(await createDimensionReferenceSidecar(before,d,[{...e,...patch}])).toEqual({ok:false,reason});
  }
  const s=await create(d,[e]),edited={...d,project:{...d.project,notes:d.project.notes+' edited'}};
  expect(await parseDimensionReferenceSidecar(JSON.stringify(s),raw(edited),edited)).toEqual({ok:false,reason:'base-mismatch'});
  expect(raw(d)).toBe(before);
 });
});

describe('SAR-V660K source-bound front-open empty provisional envelope',()=>{
 const c=catalog.find(x=>x.candidateKey==='sar-v660k')!;
 const e:ReferenceEntry={id:'ref:sar-v660k',candidateKey:'sar-v660k',nearSha256:c.nearSha256,levelId:'level_ground',xMm:3300,yMm:250,rotationDeg:0,frameMm:[3300,250,8400,850]};
 const cvs=():FloorplanDocument=>buildBusinessSampleDocument(JSON.parse(bakeryText).scenes.find((s:{id:string})=>s.id==='convenience')).document;
 it('pins manufacturer nominal650 and actual modeled canopy670, open-front empty without a closed field, price unknown',async()=>{
  expect(c).toMatchObject({nominalMm:[1790,650,1650],modelOpenReferenceBoundsMm:[-895,-345,0,895,325,1650],sourceBodyWdMm:[1790,650],sourceCanopyDepthMm:670,modelPoseStatus:'open-front-empty',nearSha256:'c6319f8f308f9bb9d8c1b6ff427b16ec5f8e3eb190a244e28fc1193fb4d2b615',nearByteLength:238060,rawArchiveBlob:'af5444fdc04235c3f0e80179d2e22cb436a13185',visualHoldArchive:'cd70bc8b9df3f15ef3d68760790a6f6c036ff6d2',visual:'HOLD',adoption:'not-registered',realOccupiedMm:null,operatingClearanceMm:null,referencePriceExTaxYen:null,priceObservedJst:null,priceSourceUrl:null,sourceDrawingUrl:'https://www.epoch88.com/wp-content/item_spec/SAR-V660K.pdf'});
  expect(c).not.toHaveProperty('modelClosedBoundsMm');expect(Object.isFrozen(c.sourceBodyWdMm)).toBe(true);
  const d=cvs(),before=raw(d),s=await create(d,[e]),[m]=await measure(d,s);
  expect(m.modelOpenReferenceMm).toEqual([1790,670,1650]);expect(m).not.toHaveProperty('modelClosedMm');expect(m.flBottomMm).toBe(0);expect(m.flTopMm).toBe(1650);
  expect(m.aabbMm.maxX-m.aabbMm.minX).toBeCloseTo(1790,6);expect(m.aabbMm.maxY-m.aabbMm.minY).toBeCloseTo(670,6);
  expect(m.frame!.sizeResidualMm[0]).toBeCloseTo(6610,6);expect(m.frame!.sizeResidualMm[1]).toBeCloseTo(180,6);expect(m.frame!.scope).toBe('conceptual-frame-not-clearance');
  expect(m.candidateReferencePrice).toEqual({yen:null,dateJst:null,sourceUrl:null,scope:'unknown-not-budget'});
  expect(m).toMatchObject({fulfillment:false,physicalCertification:false,defaultExport:false});
  const saved=value(await exportDimensionReferenceSidecar(s,before,d));expect(value(await parseDimensionReferenceSidecar(saved,before,d))).toEqual(s);
  expect(JSON.parse(saved).entries).toEqual([e]);expect(parseDocument(saved)).toBeNull();expect(raw(d)).toBe(before);
 });
 it('rotated 90° reference uses D670 canopy, never 650 nominal depth; negative frame residual is not a passage',async()=>{
  const d=cvs(),before=raw(d),[m]=await measure(d,await create(d,[{...e,rotationDeg:90}]));
  expect(m.aabbMm.maxX-m.aabbMm.minX).toBeCloseTo(670,6);expect(m.aabbMm.maxY-m.aabbMm.minY).toBeCloseTo(1790,6);
  expect(m.frame!.sizeResidualMm[1]).toBeCloseTo(-940,6);expect(m.frame!.containsAabb).toBe(false);expect(raw(d)).toBe(before);
 });
 it('rejects native host, support, source/pose/price/status override and stale snapshots',async()=>{
  const d=cvs(),before=raw(d);
  for(const [patch,reason] of [[{nearSha256:'0'.repeat(64)},'source-mismatch'],[{candidateKey:'sar-350tvc'},'unknown-candidate'],[{modelPoseStatus:'assumed-closed'},'invalid-sidecar'],[{modelClosedBoundsMm:[0,0,0,1,1,1]},'invalid-sidecar'],[{placementMode:'floor'},'invalid-sidecar'],[{hostWallId:'wall'},'invalid-sidecar'],[{supportFixtureId:'support'},'invalid-sidecar'],[{unitCostYen:0},'invalid-sidecar'],[{fulfillment:true},'invalid-sidecar']] as const){
   expect(await createDimensionReferenceSidecar(before,d,[{...e,...patch}])).toEqual({ok:false,reason});
  }
  const s=await create(d,[e]),edited={...d,project:{...d.project,notes:d.project.notes+' edited'}};
  expect(await parseDimensionReferenceSidecar(JSON.stringify(s),raw(edited),edited)).toEqual({ok:false,reason:'base-mismatch'});expect(raw(d)).toBe(before);
 });
});


describe('USF-120AT3 exact unregistered closed-reference geometry',()=>{
 const c=catalog.find(x=>x.candidateKey==='usf120at3')!;
 const cvs=()=>buildBusinessSampleDocument(JSON.parse(bakeryText).scenes.find((x:{id:string})=>x.id==='convenience')).document;
 const e:ReferenceEntry={id:'ref:usf',candidateKey:'usf120at3',nearSha256:c.nearSha256,levelId:'level_ground',xMm:10725,yMm:3882.5,rotationDeg:90,frameMm:[10900,2550,850,3400]};
 it('pins actual archived GLB source, asymmetric local center, closed/open drawing distinct, no price/physical certification',()=>{
  expect(c).toMatchObject({nominalMm:[1200,700,1945],modelClosedBoundsMm:[-600,-385,0,600,350,1945],sourceClosedCenterOffsetMm:[0,-17.5],sourceOpenDrawingWidthMm:1222,sourceOpenDrawingDepthMm:1246,sourceOpenLateralReferenceMm:11,sourceAdjustHeightMinMm:1945,sourceAdjustHeightMaxMm:1975,nearSha256:'19de81c854d25ee4f95e26ec0ae2dd494fae48507170d57a759c7947d645b9b7',nearByteLength:279432,rawArchiveBlob:'4d6999e8c934958373913c305ab74237eb9a6691',sourceDrawingUrl:'https://www.hoshizaki.co.jp/dimensions/USF-120AT3_D20135.PDF',visual:'HOLD',adoption:'not-registered',realOccupiedMm:null,operatingClearanceMm:null,referencePriceExTaxYen:null,priceObservedJst:null,priceSourceUrl:null});
  expect(c.sourceOpenDrawingAngleDeg).toBeUndefined();expect(Object.isFrozen(c.sourceClosedCenterOffsetMm)).toBe(true);
 });
 it('90 degree closed envelope centred in original CVS frame; open drawing is a separate width deficit, not a door sweep',async()=>{
  const d=cvs(),before=raw(d),s=await create(d,[e]),[m]=await measure(d,s);
  expect(m.modelClosedMm).toEqual([1200,735,1945]);expect(m.flTopMm).toBe(1945);
  for(const [k,n]of Object.entries({minX:10957.5,maxX:11692.5,minY:3650,maxY:4850}))expect(m.aabbMm[k as keyof typeof m.aabbMm]).toBeCloseTo(n,6);
  m.frame!.sizeResidualMm.forEach((n,i)=>expect(n).toBeCloseTo([115,2200][i],6));
  expect(m.frame!.scope).toBe('conceptual-frame-not-clearance');expect(m.sourceOpenEnvelopeArithmetic).toEqual({rotatedSizeMm:[1246,1222],frameResidualMm:[-396,2178],scope:'illustrated-open-envelope-not-clearance'});
  expect(m.candidateReferencePrice).toEqual({yen:null,dateJst:null,sourceUrl:null,scope:'unknown-not-budget'});expect([m.fulfillment,m.physicalCertification,m.defaultExport]).toEqual([false,false,false]);
  expect(d.fixtures).toHaveLength(30);expect(d.project.planningReference!.gaps).toHaveLength(5);expect(raw(d)).toBe(before);
  const saved=value(await exportDimensionReferenceSidecar(s,before,d));expect(value(await parseDimensionReferenceSidecar(saved,before,d))).toEqual(s);expect(parseDocument(saved)).toBeNull();expect(JSON.parse(saved).entries).toEqual([e]);
 });
 it('non-quarter-turn reference does not invent an open envelope or accept caller source, price or normal placement overrides',async()=>{
  const d=cvs(),before=raw(d),[m]=await measure(d,await create(d,[{...e,rotationDeg:45}]));expect(m.sourceOpenEnvelopeArithmetic).toBeUndefined();
  for(const [patch,reason]of [[{nearSha256:bw.nearSha256},'source-mismatch'],[{sourceOpenDrawingWidthMm:100},'invalid-sidecar'],[{sourceClosedCenterOffsetMm:[0,0]},'invalid-sidecar'],[{unitCostYen:1},'invalid-sidecar'],[{assetPresetId:'fake'},'invalid-sidecar'],[{placementMode:'floor'},'invalid-sidecar']] as const)expect(await createDimensionReferenceSidecar(before,d,[{...e,...patch}])).toEqual({ok:false,reason});
  expect(raw(d)).toBe(before);
 });
});
