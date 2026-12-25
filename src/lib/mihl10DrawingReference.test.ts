import {describe,it,expect,vi} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {MIHL10_DRAWING,mihl10DrawingReference,mihl10ReferenceMetadata} from './mihl10DrawingReference';
import {fixtureSupportPlane,mihl10Nominal} from './fixturePlacement';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import priorText from '../../assets/samples/ramen-mrycl06-fixed-trial.json?raw';
import sampleText from '../../assets/samples/ramen-mihl10-reference-trial.json?raw';
const fixture=():Fixture=>({...createFixtureFromPreset(findAssetPreset(MIHL10_DRAWING.id)!,3,2),id:'mihl10-test',rotation:37.125,phase:'new'});
const doc=(f:Fixture)=>makeDocument(createDefaultProject('restaurant'),[],[f],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
describe('MIHL-10 independent static OFF reference, not installation envelope',()=>{
 it('separates nominal body and total H from estimated D765 and exact plate/pitch',async()=>{
  const f=fixture(),x=doc(f),before=JSON.stringify(x),ref=mihl10DrawingReference(f,x.fixtureTypes,x.levels.map(l=>l.id),x.assets);
  expect(ref?.valid).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(mihl10ReferenceMetadata(ref)).toMatchObject({MIHL10_NOMINAL_H_MM:'450',MIHL10_TOTAL_H_MM:'1325',MIHL10_NOMINAL_D_MM:'750',MIHL10_REFERENCE_D_MM:'765',MIHL10_FRONT_PROJECTION_MM:'15',MIHL10_FRONT_PROJECTION_STATUS:'ESTIMATED',MIHL10_LEG_PITCH_W_MM:'486',MIHL10_LEG_PITCH_D_MM:'593',MIHL10_RING_RADII_STATUS:'ESTIMATED',MIHL10_ACTUAL_OCCUPANCY:'UNVERIFIED',MIHL10_THERMAL:'UNVERIFIED'});
  const plan=buildPlanSvg(x);expect(plan).toContain('data-mihl10-front-projection-status="ESTIMATED"');expect((plan.match(/data-role="fixture-mihl10-ring-reference"/g)||[]).length).toBe(2);expect(plan).toContain('fixture-mihl10-plate-reference');
  const csv=await fixturesCsvBlob(x).text();expect(csv).toContain('公称本体600×750×450・資料総H1325');expect(csv).toContain('前出15推定、設置占有未認証');
  const arch=await dxfBlob(x).text();expect(arch).toContain('MIHL10_FRONT_PROJECTION_STATUS=ESTIMATED');expect(arch).toContain('MIHL10_ACTUAL_OCCUPANCY=UNVERIFIED');
  const svg=buildEquipmentDrawingSvg(x,f.id),root=parseSvg(svg),m=meta(root),den=Number(root.attributes['data-scale-denominator']);
  expect(m.registeredDimensionsMm).toEqual({width:600,depth:765,height:1325});expect(m.manufacturerNominalDimensionsMm).toEqual({width:600,depth:750,height:450});expect(m.reference.nearSha256).toBe(MIHL10_DRAWING.sha);expect(m.nominalSourceUrl).toBe(MIHL10_DRAWING.source);
  expect(m.mihl10Reference).toMatchObject({manufacturerTotalHeightMm:1325,frontProjectionEstimateMm:15,frontProjectionStatus:'estimated',plateWidthMm:500,plateDepthMm:500,legPitchWidthMm:486,legPitchDepthMm:593,state:'static-off',thermal:'unverified'});
  const top=find(root,'equipment-view').find(v=>v.attributes['data-view']==='top')!,plate=find(top,'equipment-reference-mihl10-plate')[0]!;
  expect(Number(plate.attributes.width)*den).toBeCloseTo(500,4);expect(Number(plate.attributes.height)*den).toBeCloseTo(500,4);expect(find(top,'equipment-reference-mihl10-ring')).toHaveLength(48);
  expect(find(root,'equipment-dimension-label').map(n=>n.children[0]?.text)).toEqual(['W 600','H 1325','D 765']);
  const dxf=buildEquipmentDrawingDxf(x,f.id);expect(dxf).toContain('MIHL10_FRONT_PROJECTION_STATUS=ESTIMATED');expect(dxf).toContain('MIHL10_TOTAL_H_MM=1325');
  const native=splitEquipmentDrawingForPdf(svg);expect(native.labels.map(l=>l.text)).toEqual(['W 600','H 1325','D 765']);expect(native.shapes.length).toBeGreaterThan(60);expect(JSON.stringify(x)).toBe(before);
 });
 it('rejects changed nominal/body/model/placement and type without reference shapes',()=>{
  const f=fixture();for(const edit of [{depth:.75},{height:.45},{height:1.325001},{width:.600001},{model:'MIHL-10S'},{manufacturer:'Other'},{kind:'stove'},{placementMode:undefined},{placementMode:'surface'},{hostWallId:''},{supportFixtureId:''},{fixtureTypeId:'missing'}] as Partial<Fixture>[]){
   const g={...f,...edit},x=doc(g);x.fixtures=[g];expect(mihl10DrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);
   const root=parseSvg(buildEquipmentDrawingSvg(x,g.id)),m=meta(root);expect(m.status).toBe('registered-envelope-only');expect(m.reference).toBeNull();expect(m.mihl10Reference.valid).toBe(false);expect(m.mihl10Reference.frontProjectionEstimateMm).toBeUndefined();expect(find(root,'equipment-reference-lines')).toHaveLength(0);expect(buildPlanSvg(x)).not.toContain('data-mihl10-front-projection-mm=');
  }
 });
 it('20th trial preserves all 23 prior fixtures and 5 open requirements; distinct BL036 trial memo',async()=>{
  const a=JSON.parse(sampleText)as BusinessSampleManifest,old=JSON.parse(priorText)as BusinessSampleManifest;
  expect(a.fixtures.slice(0,-1)).toEqual(old.fixtures);expect(a.gaps).toEqual(old.gaps);expect(a.routes).toEqual(old.routes);expect(a.zones).toEqual(old.zones);expect(a.planningMemos?.slice(0,-1)).toEqual(old.planningMemos);
  const soup=a.gaps.find(g=>g.key==='soup')!;expect(soup.backlogIds).toEqual(['BL-036']);expect(soup.requiredRectMm).toBeUndefined();expect(soup.placementState).toBe('unplaced');
  const {document,diagnostics}=buildBusinessSampleDocument(a);expect(diagnostics.issues).toEqual([]);expect(diagnostics.routes.every(r=>r.occupiedBy.length===0)).toBe(true);expect(document.fixtures).toHaveLength(24);expect(diagnostics.unplaced).toHaveLength(5);
  const f=document.fixtures.find(x=>x.assetPresetId===MIHL10_DRAWING.id)!;expect([f.width,f.depth,f.height,f.x,f.y,f.rotation]).toEqual([.6,.765,1.325,2.5,2.2,0]);expect(mihl10Nominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(f.supportFixtureId).toBeUndefined();
  expect(document.project.notes).toContain('幅残150/奥行残60mm');expect(document.project.notes).toContain('厨房境界Y3000まで35mm');
  expect(BUSINESS_SAMPLE_CHOICES[19]).toMatchObject({id:'ramen-mihl10-reference-trial',fixtureCount:24,gapCount:5});
  const cb=vi.fn((raw:string)=>{expect(parseDocument(raw)?.fixtures.length).toBe(24);return true;});expect(await loadBusinessSample('ramen-mihl10-reference-trial',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();expect(await loadBusinessSample('ramen-mihl10-reference-trial',false,cb)).toBe(true);
 });
});
