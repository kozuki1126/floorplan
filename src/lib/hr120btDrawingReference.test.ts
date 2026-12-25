import {describe,it,expect,vi} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {HR120BT_DRAWING,hr120btDrawingReference,hr120btReferenceMetadata} from './hr120btDrawingReference';
import {fixtureSupportPlane,hr120btNominal} from './fixturePlacement';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import priorText from '../../assets/samples/ramen-fryer-extension.json?raw';
import sampleText from '../../assets/samples/ramen-hr120bt-cold-access-trial.json?raw';
const fixture=(id:string=HR120BT_DRAWING.id):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),id:'hr120bt-test',rotation:37.125,phase:'new'});
const doc=(f:Fixture)=>makeDocument(createDefaultProject('restaurant'),[],[f],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const attr=(n:SvgNode,k:string)=>Number(n.attributes[k]);
describe('HR-120BT exact all-refrigerator four door fixed closed envelope',()=>{
 it('separates source nominal D650 / closed D683 / open D1191 reference only',async()=>{
  const f=fixture(),x=doc(f),before=JSON.stringify(x),ref=hr120btDrawingReference(f,x.fixtureTypes,x.levels.map(l=>l.id),x.assets);
  expect(ref?.valid).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(hr120btReferenceMetadata(ref)).toMatchObject({HR120BT_NOMINAL_D_MM:'650',HR120BT_FIXED_D_MM:'683',HR120BT_HANDLE_PROJECTION_MM:'33',HR120BT_DOOR_COUNT:'4',HR120BT_DOOR_W_MM:'563',HR120BT_DOOR_H_MM:'706',HR120BT_OPEN_DEPTH_MM:'1191',HR120BT_OPEN_STATUS:'SOURCE_ONLY',HR120BT_FOOT_PITCH_X_MM:'1080',HR120BT_FOOT_PITCH_Y_MM:'480',HR120BT_COOLING:'UNVERIFIED'});
  const plan=buildPlanSvg(x);expect(plan).toContain('data-hr120bt-nominal-d-mm="650"');expect(plan).toContain('data-hr120bt-fixed-d-mm="683"');expect(plan).toContain('data-hr120bt-open-status="SOURCE_ONLY"');expect(plan).toContain('fixture-hr120bt-nominal-body-reference');expect(plan).not.toContain('fixture-hr120bt-open-door');
  const csv=await fixturesCsvBlob(x).text();expect(csv).toContain('公称1200×650×1910／取手33込固定D683・閉4扉563×706・開扉D1191資料値のみ');expect(csv).toContain('冷却・取付・荷重・支持・施工未認証');
  const arch=await dxfBlob(x).text();expect(arch).toContain('HR120BT_FIXED_D_MM=683');expect(arch).toContain('HR120BT_OPEN_STATUS=SOURCE_ONLY');
  const svg=buildEquipmentDrawingSvg(x,f.id),root=parseSvg(svg),m=meta(root),den=attr(root,'data-scale-denominator');
  expect(m.registeredDimensionsMm).toEqual({width:1200,depth:683,height:1910});expect(m.manufacturerNominalDimensionsMm).toEqual({width:1200,depth:650,height:1910});expect(m.nominalSourceUrl).toBe(HR120BT_DRAWING.source);expect(m.reference.nearSha256).toBe(HR120BT_DRAWING.sha);
  expect(m.hr120btReference).toMatchObject({nominalDepthMm:650,fixedDepthMm:683,handleProjectionMm:33,doorCount:4,doorDimensionsMm:{width:563,height:706},doorState:'closed-static',openDepthMm:1191,openSideProjectionMm:58,openStatus:'source-only',footPitchMm:{width:1080,depth:480},support:'unverified',cooling:'unverified'});
  expect(find(root,'equipment-reference-lines')).toHaveLength(3);
  const front=find(root,'equipment-view').find(v=>v.attributes['data-view']==='front')!,top=find(root,'equipment-view').find(v=>v.attributes['data-view']==='top')!;
  expect(find(front,'equipment-reference-hr120bt-door')).toHaveLength(4);for(const door of find(front,'equipment-reference-hr120bt-door')){expect(attr(door,'width')*den).toBeCloseTo(563,5);expect(attr(door,'height')*den).toBeCloseTo(706,5);}
  expect(attr(find(top,'equipment-hr120bt-nominal-body')[0]!,'height')*den).toBeCloseTo(650,5);expect(attr(find(top,'equipment-reference-hr120bt-grip')[0]!,'height')*den).toBeCloseTo(33,5);
  expect(find(root,'equipment-dimension-label').map(n=>n.children[0]?.text)).toEqual(['W 1200','H 1910','D 683']);
  const dxf=buildEquipmentDrawingDxf(x,f.id);expect(dxf).toContain('NOMINAL D650 / CLOSED HANDLE D683 / OPEN D1191 SOURCE ONLY');expect(dxf).toContain('HR120BT_DOOR_COUNT=4');
  const native=splitEquipmentDrawingForPdf(svg);expect(native.labels.map(l=>l.text)).toEqual(['W 1200','H 1910','D 683']);expect(native.shapes.length).toBeGreaterThan(20);expect(JSON.stringify(x)).toBe(before);
 });
 it('wrong SKU, nominal/open depth edits and non-floor reference fail closed; old HR75 separate',async()=>{
  const f=fixture();
  for(const edit of [{depth:.65},{depth:1.191},{depth:.683001},{width:1.200001},{model:'HRF-120BT3'},{manufacturer:'Other'},{kind:'table'},{placementMode:undefined},{placementMode:'surface'},{hostWallId:''},{supportFixtureId:''},{fixtureTypeId:'missing'}] as Partial<Fixture>[]){
   const g={...f,...edit},x=doc(g);x.fixtures=[g];expect(hr120btDrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);
   const m=meta(parseSvg(buildEquipmentDrawingSvg(x,g.id)));expect(m.status).toBe('registered-envelope-only');expect(m.reference).toBeNull();expect(m.hr120btReference.valid).toBe(false);expect(m.hr120btReference.doorCount).toBeUndefined();expect(buildPlanSvg(x)).not.toContain('data-hr120bt-fixed-d-mm=');
  }
  const old=fixture('hoshizaki-hr75bt3'),x=doc(old);expect(meta(parseSvg(buildEquipmentDrawingSvg(x,old.id))).hr120btReference).toBeUndefined();expect(buildPlanSvg(x)).not.toContain('data-hr120bt-reference-status');
 });
 it('17th variant replaces only old single fridge, preserves other21 and open-door concern distinct',async()=>{
  const a=JSON.parse(sampleText)as BusinessSampleManifest,old=JSON.parse(priorText)as BusinessSampleManifest;
  expect(a.fixtures.filter(f=>f.key!=='fridge')).toEqual(old.fixtures.filter(f=>f.key!=='fridge'));expect(a.gaps).toEqual(old.gaps);expect(a.routes).toEqual(old.routes);expect(a.zones).toEqual(old.zones);
  const {document,diagnostics}=buildBusinessSampleDocument(a);expect(diagnostics.issues).toEqual([]);expect(diagnostics.routes.every(r=>r.occupiedBy.length===0)).toBe(true);expect(document.fixtures).toHaveLength(22);
  const f=document.fixtures.find(x=>x.assetPresetId===HR120BT_DRAWING.id)!;expect([f.width,f.depth,f.height,f.x,f.y,f.rotation]).toEqual([1.2,.683,1.91,.25,2.1,0]);expect(hr120btNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(f.supportFixtureId).toBeUndefined();
  expect(document.fixtures.some(x=>x.assetPresetId==='maruzen-mgf18k-bg-chimney1015')).toBe(true);expect(document.project.notes).toContain('幅残200・奥行残67');expect(document.project.notes).toContain('対象動線内408mm重複の参考懸念');
  expect(BUSINESS_SAMPLE_CHOICES[15]).toMatchObject({id:'bakery-tre-nb-width-trial',fixtureCount:9,gapCount:8});expect(BUSINESS_SAMPLE_CHOICES[16]).toMatchObject({id:'ramen-hr120bt-cold-access-trial',fixtureCount:22,gapCount:5});
  const cb=vi.fn((raw:string)=>{expect(parseDocument(raw)?.fixtures.length).toBe(22);return true;});expect(await loadBusinessSample('ramen-hr120bt-cold-access-trial',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();expect(await loadBusinessSample('ramen-hr120bt-cold-access-trial',false,cb)).toBe(true);
 });
});
