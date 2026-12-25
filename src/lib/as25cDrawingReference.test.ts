import {describe,it,expect,vi} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {fixtureTypeFromFixture} from '../data/architecture';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {AS25C_DRAWING,as25cDrawingReference,as25cReferenceMetadata} from './as25cDrawingReference';
import {builtinAssetForPreset} from './builtinAssets';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import {as25cNominal,fixtureSupportPlane} from './fixturePlacement';
import equipmentText from '../../assets/samples/bakery-equipment-line.json?raw';
import mixerText from '../../assets/samples/bakery-mixer-line.json?raw';
const fixture=():Fixture=>({...createFixtureFromPreset(findAssetPreset(AS25C_DRAWING.id)!,3,2),id:'as25c',rotation:37.125,phase:'new'});
const doc=(f:Fixture)=>makeDocument(createDefaultProject('restaurant'),[],[f],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const attr=(n:SvgNode,k:string)=>Number(n.attributes[k]);
describe('AS25C static closed drawing scope, separate guard-open source reference',()=>{
 it('official nominal closed envelope, independent closed lines, source reference H1315 and 1:1 DXF',async()=>{
  const f=fixture(),x=doc(f),before=JSON.stringify(x),ref=as25cDrawingReference(f,x.fixtureTypes,x.levels.map(l=>l.id),x.assets);
  expect(ref?.valid).toBe(true);
  expect(as25cReferenceMetadata(ref)).toMatchObject({AS25C_REFERENCE_STATUS:'VALID',AS25C_CLOSED_H_MM:'1055',AS25C_GUARD_OPEN_H_MM:'1315',AS25C_GUARD_OPEN_STATUS:'SOURCE_ONLY',AS25C_TOP_SUPPORT:'UNVERIFIED',AS25C_GUARD_SAFETY:'UNVERIFIED'});
  const plan=buildPlanSvg(x);
  expect(plan).toContain('data-as25c-closed-h-mm="1055"');expect(plan).toContain('data-as25c-guard-open-h-mm="1315"');expect(plan).toContain('data-as25c-guard-open-status="SOURCE_ONLY"');
  const csv=await fixturesCsvBlob(x).text();expect(csv).toContain('公称／閉モデル566×847×1055mm・開H1315資料値のみ');expect(csv).toContain('ガード安全／支持／施工未認証');
  const arch=await dxfBlob(x).text();expect(arch).toContain('AS25C_CLOSED_H_MM=1055');expect(arch).toContain('AS25C_GUARD_OPEN_H_MM=1315');expect(arch).toContain('AS25C_GUARD_OPEN_STATUS=SOURCE_ONLY');
  const svg=buildEquipmentDrawingSvg(x,f.id),root=parseSvg(svg),m=meta(root),den=attr(root,'data-scale-denominator');
  expect(m.registeredDimensionsMm).toEqual({width:566,depth:847,height:1055});
  expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);
  expect(m.nominalSourceUrl).toBe(AS25C_DRAWING.source);expect(m.reference.nearSha256).toBe(AS25C_DRAWING.sha);
  expect(m.as25cReference).toMatchObject({closedDimensionsMm:{width:566,depth:847,height:1055},guardOpenHeightMm:1315,guardOpenStatus:'source-only',bowlOuterDiameterMm:480,bowlBodyDiameterMm:446,bowlHeightMm:300,guardSafety:'unverified',topSupport:'unverified',operation:'not-modeled'});
  expect(svg).toContain('ガード開 H1315 mm（資料値のみ・図示しない）');
  expect(find(root,'equipment-reference-lines')).toHaveLength(3);
  const front=find(root,'equipment-view').find(v=>v.attributes['data-view']==='front')!;
  expect(attr(find(front,'equipment-reference-as25c-bowl')[0]!,'width')*den).toBeCloseTo(480,5);
  expect(attr(find(front,'equipment-reference-as25c-bowl')[1]!,'width')*den).toBeCloseTo(446,5);
  expect(find(root,'equipment-registered-envelope')).toHaveLength(3);
  expect(find(root,'equipment-dimension-label').map(n=>n.children[0]?.text)).toEqual(['W 566','H 1055','D 847']);
  const dxf=buildEquipmentDrawingDxf(x,f.id);expect(dxf).toContain('GUARD OPEN H1315 SOURCE ONLY, NOT DRAWN');
  expect(dxf).toContain('AS25C_GUARD_OPEN_H_MM=1315');expect(dxf).toContain('AS25C_CLOSED_H_MM=1055');
  const native=splitEquipmentDrawingForPdf(svg);expect(native.labels.map(l=>l.text)).toEqual(['W 566','H 1055','D 847']);expect(native.shapes.length).toBeGreaterThan(30);
  expect(JSON.stringify(x)).toBe(before);
 });
 it('authored open-height edit and identity/host/external metadata changes produce envelope only, no false open projection',async()=>{
  const f=fixture();
  for(const edit of [{width:f.width+.0001},{height:1.315},{model:'AS50C'},{shapeKey:'worktable-open'},{placementMode:undefined},{placementMode:'surface'},{hostWallId:''},{fixtureTypeId:'missing'}] as Partial<Fixture>[]){
   const g={...f,...edit},x=doc(g);x.fixtures=[g];
   expect(as25cDrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);
   const root=parseSvg(buildEquipmentDrawingSvg(x,g.id)),m=meta(root);
   expect(m.status).toBe('registered-envelope-only');expect(m.reference).toBeNull();
   expect(m.as25cReference.valid).toBe(false);expect(m.as25cReference.guardOpenHeightMm).toBeUndefined();
   expect(find(root,'equipment-reference-lines')).toHaveLength(0);expect(find(root,'equipment-registered-envelope')).toHaveLength(3);
   expect(buildPlanSvg(x)).toContain('data-as25c-reference-status="NEEDS_REVIEW"');expect(buildPlanSvg(x)).not.toContain('data-as25c-guard-open-h-mm=');
   expect(await fixturesCsvBlob(x).text()).toContain('AS25C専用閉時原寸参照条件外');
   expect(await dxfBlob(x).text()).not.toContain('AS25C_GUARD_OPEN_H_MM=');
   expect(buildEquipmentDrawingDxf(x,g.id)).not.toContain('AS25C_GUARD_OPEN_H_MM=');
  }
  const asset=builtinAssetForPreset(AS25C_DRAWING.id,'near',AS25C_DRAWING.revision)!;
  const g={...f,fixtureTypeId:'type'},t={...fixtureTypeFromFixture(g),id:'type',assetModelId:asset.id};
  expect(as25cDrawingReference(g,[t],[g.levelId],[asset])?.valid).toBe(true);
  expect(as25cDrawingReference(g,[t],[g.levelId],[{...asset,byteLength:asset.byteLength+1}])?.valid).toBe(false);
  expect(as25cDrawingReference(g,[t],[g.levelId,g.levelId],[asset])?.valid).toBe(false);
  expect(as25cDrawingReference(g,[t,t],[g.levelId],[asset])?.valid).toBe(false);
 });
});
describe('10th bakery-mixer-line, original 13 fixtures and old nine unchanged',()=>{
 const prior=JSON.parse(equipmentText) as BusinessSampleManifest;
 const sample=JSON.parse(mixerText) as BusinessSampleManifest;
 it('immutable prior placement, 47mm expansion only, all routes and unplaced reservations preserved except BL037',()=>{
  expect(sample.fixtures.slice(0,13)).toEqual(prior.fixtures);
  expect(sample.routes).toEqual(prior.routes);expect(sample.zones).toEqual(prior.zones);expect(sample.footprintMm).toEqual(prior.footprintMm);
  expect(sample.gaps).toEqual(prior.gaps.filter(g=>g.key!=='mixer'));
  const f=sample.fixtures[13]!,old=prior.gaps.find(g=>g.key==='mixer')!.requiredRectMm!;
  expect(f.rectMm).toEqual([5667,250,566,847]);expect(f.rectMm[2]-old[2]).toBe(-34);expect(f.rectMm[3]-old[3]).toBe(47);
  expect(f.rectMm[0]-(4500+770)).toBe(397);expect(6500-(f.rectMm[0]+f.rectMm[2])).toBe(267);expect(1550-(f.rectMm[1]+f.rectMm[3])).toBe(453);
  const built=buildBusinessSampleDocument(sample);
  expect(built.diagnostics.issues).toEqual([]);expect(built.diagnostics.placed).toBe(14);expect(built.diagnostics.unplaced).toHaveLength(7);expect(built.diagnostics.routes.every(r=>r.occupiedBy.length===0&&r.plannedWidthMm>=r.designMinMm)).toBe(true);
  const model=built.document.fixtures.find(f=>f.assetPresetId===AS25C_DRAWING.id)!;
  expect(as25cNominal(model)).toBe(true);expect(fixtureSupportPlane(model)).toBeNull();
  expect(built.document.fixtureTypes.find(t=>t.id===model.fixtureTypeId)?.assetModelId).toMatch(/^builtin-aicohsha-as25c-closed/);
  expect(as25cDrawingReference(model,built.document.fixtureTypes,built.document.levels.map(l=>l.id),built.document.assets)?.valid).toBe(true);
  expect(built.document.project.notes).toContain('奥行＋47mm');
 });
 it('ordinary import only, new choice appended, previous equipment-line still 13',async()=>{
  expect(BUSINESS_SAMPLE_CHOICES[8]).toMatchObject({id:'bakery-equipment-line',fixtureCount:13,gapCount:8});
  expect(BUSINESS_SAMPLE_CHOICES[9]).toMatchObject({id:'bakery-mixer-line',fixtureCount:14,gapCount:7});
  const cb=vi.fn((raw:string)=>{const d=parseDocument(raw)!;expect(d.fixtures).toHaveLength(14);expect(d.fixtures.filter(f=>f.assetPresetId===AS25C_DRAWING.id)).toHaveLength(1);return true;});
  expect(await loadBusinessSample('bakery-mixer-line',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();
  expect(await loadBusinessSample('bakery-mixer-line',false,cb)).toBe(true);expect(cb).toHaveBeenCalledTimes(1);
 });
});

