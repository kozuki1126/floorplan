/** Isolated pure sidecar/geometry/JSON tests on existing adopted sample source. */
import {describe,it,expect} from 'vitest';
import type {FloorplanDocument} from '../types';
import {buildBusinessSampleDocument} from './businessSampleDocument';
import {parseDocument} from './storage';
import bakeryText from '../../assets/samples/business-samples-linked.json?raw';
import treText from '../../assets/samples/bakery-tre-nb-width-trial.json?raw';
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
const raw=(d:FloorplanDocument)=>JSON.stringify(d);
const oldPrep='fixture-bakery-prep';
const bwEntry:ReferenceEntry={id:'ref:bw-compare',candidateKey:'bw186n',nearSha256:bw.nearSha256,levelId:'level_ground',xMm:1200,yMm:250,rotationDeg:0,comparisonFixtureId:oldPrep};
const toEntry:ReferenceEntry={id:'ref:to-flour',candidateKey:'to500-sa1208',nearSha256:to.nearSha256,levelId:'level_ground',xMm:2800,yMm:3000,rotationDeg:0,frameMm:[2750,2975,520,650]};
async function create(d:FloorplanDocument,entries:unknown){return value(await createDimensionReferenceSidecar(raw(d),d,entries));}
async function measure(d:FloorplanDocument,s:DimensionReferenceSidecar){return value(await measureDimensionReferenceSidecar(s,raw(d),d));}

describe('dimension-reference sidecar V1, never normal fixtures',()=>{
 it('uses only two exact source-bound readonly candidates, no registration/physical status',()=>{
  expect(catalog.map(x=>x.candidateKey)).toEqual(['bw186n','to500-sa1208']);
  expect(catalog.map(x=>[x.nominalMm,x.modelClosedBoundsMm,x.referencePriceExTaxYen,x.visual,x.adoption,x.realOccupiedMm])).toEqual([
   [[1800,600,800],[-900,-300,0,900,300,800],88000,'HOLD','not-registered',null],
   [[412,570,700],[-206,-285,0,206,285,700],190000,'HOLD','not-registered',null],
  ]);
  expect(Object.isFrozen(catalog)&&catalog.every(x=>Object.isFrozen(x)&&Object.isFrozen(x.nominalMm)&&Object.isFrozen(x.modelClosedBoundsMm))).toBe(true);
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
