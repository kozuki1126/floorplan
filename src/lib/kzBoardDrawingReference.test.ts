import {describe,it,expect,vi} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {KZ_BOARD_DRAWINGS,kzBoardDrawingReference,kzBoardReferenceMetadata} from './kzBoardDrawingReference';
import {fixtureSupportPlane,kzBoardNominal} from './fixturePlacement';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import priorText from '../../assets/samples/convenience-open-chilled-trial.json?raw';
import sampleText from '../../assets/samples/convenience-board-gondola-trial.json?raw';
const fixture=(id:string):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),id:'board-test',rotation:37.125,phase:'new'});
const doc=(f:Fixture)=>makeDocument(createDefaultProject('convenience'),[],[f],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const attr=(n:SvgNode,k:string)=>Number(n.attributes[k]);
describe('KZ opaque board distinct exact standalone base SKU only',()=>{
 for(const d of KZ_BOARD_DRAWINGS)it(d.model+' explicit stage count and source scope',async()=>{
  const f=fixture(d.id),x=doc(f),before=JSON.stringify(x),ref=kzBoardDrawingReference(f,x.fixtureTypes,x.levels.map(l=>l.id),x.assets);
  expect(ref?.valid).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(kzBoardReferenceMetadata(ref)).toMatchObject({KZ_BOARD_SKU:d.model,KZ_BOARD_ENVELOPE_W_MM:String(d.width),KZ_BOARD_ENVELOPE_D_MM:String(d.depth),KZ_BOARD_CLASS_W_MM:String(d.widthClass),KZ_BOARD_STAGE_COUNT:String(d.stageCount),KZ_BOARD_STAGE_D_MM:'400',KZ_BOARD_STAGE_FL_STATUS:d.stageHeightSource?'SOURCE':'ESTIMATED_MODEL_REFERENCE',KZ_BOARD_UPPER_SHELVES:'0',KZ_BOARD_CONNECTION:'UNVERIFIED',KZ_BOARD_PANEL:'SOLID_OPAQUE'});
  const plan=buildPlanSvg(x);expect(plan).toContain('data-kz-board-stage-count="'+d.stageCount+'"');expect(plan).toContain('data-kz-board-stage-fl-status="'+(d.stageHeightSource?'SOURCE':'ESTIMATED_MODEL_REFERENCE')+'"');expect(plan).toContain('data-kz-board-panel="SOLID_OPAQUE"');
  const csv=await fixturesCsvBlob(x).text();expect(csv).toContain('外形'+d.width+'×'+d.depth+'×1200');expect(csv).toContain('標準床板D400×'+d.stageCount+'・FL110'+(d.stageHeightSource?'資料値':'独自推定'));expect(csv).toContain('上段棚なし／連結・荷重・支持・施工未認証');
  const arch=await dxfBlob(x).text();expect(arch).toContain('KZ_BOARD_SKU='+d.model);expect(arch).toContain('KZ_BOARD_STAGE_COUNT='+d.stageCount);
  const svg=buildEquipmentDrawingSvg(x,f.id),root=parseSvg(svg),m=meta(root),den=attr(root,'data-scale-denominator');
  expect(m.registeredDimensionsMm).toEqual({width:d.width,depth:d.depth,height:1200});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);
  expect(m.nominalSourceUrl).toBe(d.source);expect(m.reference.nearSha256).toBe(d.sha);
  expect(m.kzBoardReference).toMatchObject({sku:d.model,widthClassMm:d.widthClass,insideWidthMm:d.insideWidth,insideDepthPerSideMm:423,stageCount:d.stageCount,stageDepthMm:400,stageHeightMm:110,stageHeightStatus:d.stageHeightSource?'source':'estimated-model-reference',panel:'solid-opaque',upperShelves:0,connection:'unverified'});
  expect(find(root,'equipment-reference-lines')).toHaveLength(3);
  const top=find(root,'equipment-view').find(v=>v.attributes['data-view']==='top')!,right=find(root,'equipment-view').find(v=>v.attributes['data-view']==='right')!;
  expect(find(top,'equipment-reference-kz-board-stage')).toHaveLength(d.stageCount);expect(find(right,'equipment-reference-kz-board-stage')).toHaveLength(d.stageCount);
  for(const stage of find(top,'equipment-reference-kz-board-stage'))expect(attr(stage,'height')*den).toBeCloseTo(400,5);
  expect(find(top,'equipment-reference-kz-board-panel')).toHaveLength(1);expect(find(root,'equipment-reference-kz-net')).toHaveLength(0);
  expect(find(root,'equipment-dimension-label').map(n=>n.children[0]?.text)).toEqual(['W '+d.width,'H 1200','D '+d.depth]);
  const dxf=buildEquipmentDrawingDxf(x,f.id);expect(dxf).toContain('SOLID OPAQUE PANEL / STANDARD D400 STAGE(S) ONLY');expect(dxf).toContain('KZ_BOARD_UPPER_SHELVES=0');
  const native=splitEquipmentDrawingForPdf(svg);expect(native.labels.map(l=>l.text)).toEqual(['W '+d.width,'H 1200','D '+d.depth]);expect(native.shapes.length).toBeGreaterThan(20);expect(JSON.stringify(x)).toBe(before);
 });
 it('cross SKU, width class, adjusted/mounted references fail closed; old net does not receive new facts',async()=>{
  for(const d of KZ_BOARD_DRAWINGS){const f=fixture(d.id),other=KZ_BOARD_DRAWINGS.find(x=>x.id!==d.id)!;
   for(const edit of [{assetPresetId:other.id},{model:other.model},{width:d.widthClass/1000},{width:d.width/1000+.000001},{manufacturer:'Other'},{kind:'table'},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:''},{hostWallId:''},{fixtureTypeId:'missing'}] as Partial<Fixture>[]){
    const g={...f,...edit},x=doc(g);x.fixtures=[g];expect(kzBoardDrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);
    const m=meta(parseSvg(buildEquipmentDrawingSvg(x,g.id)));expect(m.status).toBe('registered-envelope-only');expect(m.reference).toBeNull();expect(m.kzBoardReference.valid).toBe(false);expect(m.kzBoardReference.stageCount).toBeUndefined();expect(buildPlanSvg(x)).not.toContain('data-kz-board-stage-count=');
   }
  }
  const f=fixture('zap-a25706-single-mesh-925515'),x=doc(f);expect(meta(parseSvg(buildEquipmentDrawingSvg(x,f.id))).kzBoardReference).toBeUndefined();expect(buildPlanSvg(x)).not.toContain('data-kz-board-reference-status');
 });
 it('15th distinct trial removes only eight old proxies, preserves other 31 and unresolved gondola requirement',async()=>{
  const a=JSON.parse(sampleText)as BusinessSampleManifest,old=JSON.parse(priorText)as BusinessSampleManifest;
  expect(a.fixtures.slice(0,31)).toEqual(old.fixtures.filter(f=>!f.key.startsWith('g0-')));expect(a.gaps).toEqual(old.gaps);expect(a.routes).toEqual(old.routes);expect(a.zones).toEqual(old.zones);
  const {document,diagnostics}=buildBusinessSampleDocument(a);expect(diagnostics.issues).toEqual([]);expect(diagnostics.routes.every(r=>r.occupiedBy.length===0)).toBe(true);expect(document.fixtures).toHaveLength(33);
  for(const d of KZ_BOARD_DRAWINGS){const f=document.fixtures.find(x=>x.assetPresetId===d.id)!;expect([f.width,f.depth,f.height,f.rotation]).toEqual([d.width/1000,d.depth/1000,1.2,90]);expect(kzBoardNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(f.supportFixtureId).toBeUndefined();}
  expect(document.fixtures.filter(f=>f.assetPresetId==='panasonic-sar350tvc-open-three-shelf-glass-sides')).toHaveLength(9);expect(document.project.notes).toContain('元要求は残す');expect(document.project.notes).toContain('区画残長1448');
  expect(BUSINESS_SAMPLE_CHOICES[13]).toMatchObject({id:'convenience-open-chilled-trial',fixtureCount:39,gapCount:4});expect(BUSINESS_SAMPLE_CHOICES[14]).toMatchObject({id:'convenience-board-gondola-trial',fixtureCount:33,gapCount:4});
  const cb=vi.fn((raw:string)=>{expect(parseDocument(raw)?.fixtures.length).toBe(33);return true;});expect(await loadBusinessSample('convenience-board-gondola-trial',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();expect(await loadBusinessSample('convenience-board-gondola-trial',false,cb)).toBe(true);
 });
});
