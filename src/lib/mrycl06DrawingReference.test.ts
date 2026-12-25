import {describe,it,expect,vi} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {MRYCL06_DRAWING,mrycl06DrawingReference,mrycl06ReferenceMetadata} from './mrycl06DrawingReference';
import {fixtureSupportPlane,mrycl06Nominal} from './fixturePlacement';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import priorText from '../../assets/samples/ramen-hr120bt-cold-access-trial.json?raw';
import sampleText from '../../assets/samples/ramen-mrycl06-fixed-trial.json?raw';
const fixture=():Fixture=>({...createFixtureFromPreset(findAssetPreset(MRYCL06_DRAWING.id)!,3,2),id:'mrycl06-test',rotation:37.125,phase:'new'});
const doc=(f:Fixture)=>makeDocument(createDefaultProject('restaurant'),[],[f],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const attr=(n:SvgNode,k:string)=>Number(n.attributes[k]);
describe('MRY-CL06 fixed static conservative lift envelope (not operation admission)',()=>{
 it('preserves nominal/body/BG/exhaust/high lift separation in all drawing exports; six closed covers only',async()=>{
  const f=fixture(),x=doc(f),before=JSON.stringify(x),ref=mrycl06DrawingReference(f,x.fixtureTypes,x.levels.map(l=>l.id),x.assets);
  expect(ref?.valid).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(mrycl06ReferenceMetadata(ref)).toMatchObject({MRYCL06_NOMINAL_H_MM:'800',MRYCL06_BG_REF_H_MM:'950',MRYCL06_EXHAUST_REF_H_MM:'1145',MRYCL06_FIXED_H_MM:'1190',MRYCL06_SHUTTER_COUNT:'6',MRYCL06_SHUTTER_STATE:'CLOSED_STATIC',MRYCL06_MODELED_BASKET_COUNT:'0',MRYCL06_LOW_LIFT_HEIGHT_STATUS:'ESTIMATED',MRYCL06_OPERATION:'UNVERIFIED'});
  const plan=buildPlanSvg(x);expect(plan).toContain('data-mrycl06-fixed-h-mm="1190"');expect((plan.match(/data-role="fixture-mrycl06-closed-shutter-reference"/g)||[]).length).toBe(6);expect(plan).not.toContain('fixture-mrycl06-open-shutter');
  const csv=await fixturesCsvBlob(x).text();expect(csv).toContain('公称600×700×800／BG950／排気1145／固定リフト上端1190');expect(csv).toContain('支持・施工未認証');
  const arch=await dxfBlob(x).text();expect(arch).toContain('MRYCL06_FIXED_H_MM=1190');expect(arch).toContain('MRYCL06_SHUTTER_STATE=CLOSED_STATIC');
  const svg=buildEquipmentDrawingSvg(x,f.id),root=parseSvg(svg),m=meta(root),den=attr(root,'data-scale-denominator');
  expect(m.registeredDimensionsMm).toEqual({width:600,depth:700,height:1190});expect(m.manufacturerNominalDimensionsMm).toEqual({width:600,depth:700,height:800});expect(m.nominalSourceUrl).toBe(MRYCL06_DRAWING.source);expect(m.reference.nearSha256).toBe(MRYCL06_DRAWING.sha);
  expect(m.mrycl06Reference).toMatchObject({nominalHeightMm:800,fixedHeightMm:1190,bgReferenceHeightMm:950,exhaustReferenceHeightMm:1145,raisedLiftCount:1,lowerLiftCount:5,lowerLiftStatus:'estimated',shutterCount:6,shutterState:'closed-static',modeledBaskets:0,tankStatus:'source-only',support:'unverified'});
  const front=find(root,'equipment-view').find(v=>v.attributes['data-view']==='front')!,top=find(root,'equipment-view').find(v=>v.attributes['data-view']==='top')!;
  expect(find(top,'equipment-reference-mrycl06-closed-shutter')).toHaveLength(72);expect(attr(find(front,'equipment-mrycl06-nominal-body')[0]!,'height')*den).toBeCloseTo(800,5);
  expect(find(root,'equipment-dimension-label').map(n=>n.children[0]?.text)).toEqual(['W 600','H 1190','D 700']);
  const dxf=buildEquipmentDrawingDxf(x,f.id);expect(dxf).toContain('NOMINAL H800 / BG950 / EXHAUST1145 / FIXED1190');expect(dxf).toContain('MRYCL06_SHUTTER_COUNT=6');
  const native=splitEquipmentDrawingForPdf(svg);expect(native.labels.map(l=>l.text)).toEqual(['W 600','H 1190','D 700']);expect(native.shapes.length).toBeGreaterThan(80);expect(JSON.stringify(x)).toBe(before);
 });
 it('rejects edited nominal or inferred heights, wrong SKU/placement and support; old manual model unrelated',()=>{
  const f=fixture();
  for(const edit of [{height:.8},{height:.95},{height:1.145},{height:1.190001},{width:.600001},{model:'MREY'},{manufacturer:'Other'},{kind:'table'},{placementMode:undefined},{placementMode:'surface'},{hostWallId:''},{supportFixtureId:''},{fixtureTypeId:'missing'}] as Partial<Fixture>[]){
   const g={...f,...edit},x=doc(g);x.fixtures=[g];expect(mrycl06DrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);
   const m=meta(parseSvg(buildEquipmentDrawingSvg(x,g.id)));expect(m.status).toBe('registered-envelope-only');expect(m.reference).toBeNull();expect(m.mrycl06Reference.valid).toBe(false);expect(m.mrycl06Reference.shutterCount).toBeUndefined();expect(buildPlanSvg(x)).not.toContain('data-mrycl06-fixed-h-mm=');
  }
  const unrelated={...f,assetPresetId:'unregistered-mrey-manual-reference',model:'MREY',shapeKey:'separate-manual'} as unknown as Fixture;expect(mrycl06DrawingReference(unrelated)).toBeNull();
 });
 it('18th preserves old22 and five required unplaced gaps; adds only independent size trial',async()=>{
  const a=JSON.parse(sampleText)as BusinessSampleManifest,old=JSON.parse(priorText)as BusinessSampleManifest;
  expect(a.fixtures.slice(0,-1)).toEqual(old.fixtures);expect(a.gaps).toEqual(old.gaps);expect(a.routes).toEqual(old.routes);expect(a.zones).toEqual(old.zones);
  const {document,diagnostics}=buildBusinessSampleDocument(a);expect(diagnostics.issues).toEqual([]);expect(diagnostics.routes.every(r=>r.occupiedBy.length===0)).toBe(true);expect(document.fixtures).toHaveLength(23);
  const f=document.fixtures.find(x=>x.assetPresetId===MRYCL06_DRAWING.id)!;expect([f.width,f.depth,f.height,f.x,f.y,f.rotation]).toEqual([.6,.7,1.19,1.7,2.2,0]);expect(mrycl06Nominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(f.supportFixtureId).toBeUndefined();
  expect(diagnostics.unplaced.find(g=>g.key==='noodle')?.requiredRectMm).toEqual([1550,250,900,650]);expect(document.project.notes).toContain('幅残300・奥行不足50mm');expect(document.project.notes).toContain('仮枠幅残300・奥行残0mm');expect(document.project.notes).toContain('予約は未配置のまま');
  expect(BUSINESS_SAMPLE_CHOICES[16]).toMatchObject({id:'ramen-hr120bt-cold-access-trial',fixtureCount:22,gapCount:5});expect(BUSINESS_SAMPLE_CHOICES[17]).toMatchObject({id:'ramen-mrycl06-fixed-trial',fixtureCount:23,gapCount:5});
  const cb=vi.fn((raw:string)=>{expect(parseDocument(raw)?.fixtures.length).toBe(23);return true;});expect(await loadBusinessSample('ramen-mrycl06-fixed-trial',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();expect(await loadBusinessSample('ramen-mrycl06-fixed-trial',false,cb)).toBe(true);
 });
});
