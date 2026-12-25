import {describe,it,expect,vi} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {MRS060_DRAWING,mrs060DrawingReference,mrs060ReferenceMetadata} from './mrs060DrawingReference';
import {fixtureSupportPlane,mrs060Nominal} from './fixturePlacement';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import priorText from '../../assets/samples/convenience-board-gondola-trial.json?raw';
import sampleText from '../../assets/samples/convenience-mrs060-closed-freezer-trial.json?raw';
const fixture=():Fixture=>({...createFixtureFromPreset(findAssetPreset(MRS060_DRAWING.id)!,3,2),id:'mrs060-test',rotation:37.125,phase:'new'});
const doc=(f:Fixture)=>makeDocument(createDefaultProject('retail'),[],[f],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const n=(a:SvgNode,k:string)=>Number(a.attributes[k]);
describe('MRS-060FWSR2-15 independent closed six-shelf reference',()=>{
 it('distinguishes 600(602) nominal from exact closed 602×743.5; six estimated-FL shelf references, open and adjusted source only',async()=>{
  const f=fixture(),x=doc(f),before=JSON.stringify(x),ref=mrs060DrawingReference(f,x.fixtureTypes,x.levels.map(l=>l.id),x.assets);expect(ref?.valid).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(mrs060ReferenceMetadata(ref)).toMatchObject({MRS060_NOMINAL_W_MM:'600',MRS060_FRONT_W_MM:'602',MRS060_NOMINAL_D_MM:'650',MRS060_CLOSED_D_MM:'743.5',MRS060_REAR_PROJECTION_MM:'50',MRS060_FRONT_PROJECTION_MM:'93.5',MRS060_SHELF_COUNT:'6',MRS060_SHELF_PITCH_MM:'155/155/130/130/130',MRS060_SHELF_FL_STATUS:'ESTIMATED',MRS060_GLASS_SOURCE:'TRIPLE',MRS060_GLASS_MODEL:'SINGLE_VISUAL_PROXY',MRS060_OPEN_D_MM:'1262',MRS060_ADJUSTED_H_MM:'1510',MRS060_OPEN_ADJUSTED_STATUS:'SOURCE_ONLY',MRS060_FREEZING:'UNVERIFIED'});
  const plan=buildPlanSvg(x);expect(plan).toContain('data-mrs060-closed-d-mm="743.5"');expect(plan).toContain('fixture-mrs060-front-strip-reference');expect(plan).toContain('fixture-mrs060-rear-strip-reference');expect(plan).not.toContain('fixture-mrs060-shelf-reference');
  const csv=await fixturesCsvBlob(x).text();expect(csv).toContain('本体600＋背50＋前93.5');expect(csv).toContain('資料三層ガラス・モデル単層視覚参考');
  const arch=await dxfBlob(x).text();expect(arch).toContain('MRS060_CLOSED_D_MM=743.5');expect(arch).toContain('MRS060_OPEN_ADJUSTED_STATUS=SOURCE_ONLY');
  const svg=buildEquipmentDrawingSvg(x,f.id),root=parseSvg(svg),m=meta(root),den=n(root,'data-scale-denominator');
  expect(m.registeredDimensionsMm).toEqual({width:602,depth:743.5,height:1500});expect(m.manufacturerNominalDimensionsMm).toEqual({width:600,depth:650,height:1500});expect(m.reference.nearSha256).toBe(MRS060_DRAWING.sha);expect(m.nominalSourceUrl).toBe(MRS060_DRAWING.source);
  expect(m.mrs060Reference).toMatchObject({nominalFrontWidthMm:602,carcassDepthMm:600,rearProjectionMm:50,frontProjectionMm:93.5,shelfCount:6,shelfWidthMm:490,shelfDepthMm:400,shelfPitchMm:[155,155,130,130,130],shelfFlStatus:'estimated',glassModel:'single-visual-proxy',openDepthMm:1262,adjustedHeightMm:1510,openAdjustedStatus:'source-only',freezing:'unverified'});
  const front=find(root,'equipment-view').find(v=>v.attributes['data-view']==='front')!,top=find(root,'equipment-view').find(v=>v.attributes['data-view']==='top')!;
  const shelves=find(front,'equipment-reference-mrs060-shelf');expect(shelves).toHaveLength(6);expect(find(top,'equipment-reference-mrs060-shelf')).toHaveLength(0);
  shelves.forEach(s=>expect((n(s,'x2')-n(s,'x1'))*den).toBeCloseTo(490,4));expect(shelves.slice(1).map((s,i)=>Math.round(Math.abs(n(s,'y1')-n(shelves[i]!,'y1'))*den))).toEqual([155,155,130,130,130]);
  expect(n(find(top,'equipment-reference-mrs060-rear')[0]!,'height')*den).toBeCloseTo(50,4);expect(n(find(top,'equipment-reference-mrs060-front')[0]!,'height')*den).toBeCloseTo(93.5,4);
  expect(find(root,'equipment-dimension-label').map(n=>n.children[0]?.text)).toEqual(['W 602','H 1500','D 743.5']);
  const dxf=buildEquipmentDrawingDxf(x,f.id);expect(dxf).toContain('MRS060_OPEN_D_MM=1262');expect(dxf).toContain('MRS060_OPEN_ADJUSTED_STATUS=SOURCE_ONLY');
  const native=splitEquipmentDrawingForPdf(svg);expect(native.labels.map(l=>l.text)).toEqual(['W 602','H 1500','D 743.5']);expect(native.shapes.length).toBeGreaterThan(30);expect(JSON.stringify(x)).toBe(before);
 });
 it('rejects nominal dimensions, open/adjusted states and changed SKU/placement/types',()=>{
  const f=fixture();for(const edit of [{width:.6},{width:.6021},{depth:.65},{depth:1.262},{height:1.51},{model:'MRS-060FWSR-15'},{manufacturer:'Other'},{kind:'shelf'},{placementMode:undefined},{placementMode:'surface'},{hostWallId:''},{supportFixtureId:''},{fixtureTypeId:'missing'}] as Partial<Fixture>[]){
   const g={...f,...edit},x=doc(g);x.fixtures=[g];expect(mrs060DrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);
   const root=parseSvg(buildEquipmentDrawingSvg(x,g.id)),m=meta(root);expect(m.status).toBe('registered-envelope-only');expect(m.reference).toBeNull();expect(m.mrs060Reference.valid).toBe(false);expect(m.mrs060Reference.shelfCount).toBeUndefined();expect(find(root,'equipment-reference-lines')).toHaveLength(0);expect(buildPlanSvg(x)).not.toContain('data-mrs060-closed-d-mm=');
  }
 });
 it('21st trial keeps prior 33 fixtures, all original four requirements and routes; separate BL040 planning memo',async()=>{
  const a=JSON.parse(sampleText)as BusinessSampleManifest,old=JSON.parse(priorText)as BusinessSampleManifest;
  expect(a.fixtures.slice(0,-1)).toEqual(old.fixtures);expect(a.gaps).toEqual(old.gaps);expect(a.routes).toEqual(old.routes);expect(a.zones).toEqual(old.zones);expect(a.planningMemos?.slice(0,-1)).toEqual(old.planningMemos);
  const freezer=a.gaps.find(g=>g.key==='freezer')!;expect(freezer.backlogIds).toEqual(['BL-040']);expect(freezer.requiredRectMm).toEqual([10900,2550,850,3400]);expect(freezer.placementState).toBe('unplaced');
  const {document,diagnostics}=buildBusinessSampleDocument(a);expect(diagnostics.issues).toEqual([]);expect(diagnostics.routes.every(r=>r.occupiedBy.length===0)).toBe(true);expect(document.fixtures).toHaveLength(34);expect(diagnostics.unplaced).toHaveLength(4);
  const f=document.fixtures.find(x=>x.assetPresetId===MRS060_DRAWING.id)!;expect([f.width,f.depth,f.height,f.x,f.y,f.rotation]).toEqual([.602,.7435,1.5,2,2.55,0]);expect(mrs060Nominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(f.supportFixtureId).toBeUndefined();
  expect(document.project.notes).toContain('幅残198/奥行残156.5mm');expect(document.project.notes).toContain('最短図上動線713.935mm');
  expect(BUSINESS_SAMPLE_CHOICES[20]).toMatchObject({id:'convenience-mrs060-closed-freezer-trial',fixtureCount:34,gapCount:4});
  const cb=vi.fn((raw:string)=>{expect(parseDocument(raw)?.fixtures.length).toBe(34);return true;});expect(await loadBusinessSample('convenience-mrs060-closed-freezer-trial',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();expect(await loadBusinessSample('convenience-mrs060-closed-freezer-trial',false,cb)).toBe(true);
 });
});
