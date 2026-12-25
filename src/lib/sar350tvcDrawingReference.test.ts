import {describe,it,expect,vi} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {SAR350TVC_DRAWING,sar350tvcDrawingReference,sar350tvcReferenceMetadata} from './sar350tvcDrawingReference';
import {fixtureSupportPlane,sar350tvcNominal} from './fixturePlacement';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import priorText from '../../assets/samples/business-samples-linked.json?raw';
import sampleText from '../../assets/samples/convenience-open-chilled-trial.json?raw';
const fixture=(id:string=SAR350TVC_DRAWING.id):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),id:'chiller-test',rotation:37.125,phase:'new'});
const doc=(f:Fixture)=>makeDocument(createDefaultProject('convenience'),[],[f],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const attr=(n:SvgNode,k:string)=>Number(n.attributes[k]);
describe('SAR-350TVC true-open static independent three shelf reference',()=>{
 it('preserves fixed real envelope and separates source shelf position from adjustability',async()=>{
  const f=fixture(),x=doc(f),before=JSON.stringify(x),ref=sar350tvcDrawingReference(f,x.fixtureTypes,x.levels.map(l=>l.id),x.assets);
  expect(ref?.valid).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(sar350tvcReferenceMetadata(ref)).toMatchObject({SAR350TVC_NOMINAL_W_MM:'890',SAR350TVC_NOMINAL_D_MM:'600',SAR350TVC_NOMINAL_H_MM:'1500',SAR350TVC_INNER_W_MM:'845',SAR350TVC_SHELF_COUNT:'3',SAR350TVC_SHELF_REFERENCE_FL_MM:'710/920/1130',SAR350TVC_SHELF_ADJUST_STATUS:'SOURCE_ONLY',SAR350TVC_FRONT_STATE:'OPEN_EMPTY_STATIC',SAR350TVC_CONNECTION:'UNVERIFIED'});
  const plan=buildPlanSvg(x);expect(plan).toContain('data-sar350tvc-shelf-count="3"');expect(plan).toContain('data-sar350tvc-front-state="OPEN_EMPTY_STATIC"');
  const csv=await fixturesCsvBlob(x).text();expect(csv).toContain('公称890×600×1500／正面開放・左右ガラス・空棚3');expect(csv).toContain('棚FL710/920/1130固定参考・底D395/FL485');expect(csv).toContain('棚移動・連結・冷却・荷重・支持・施工未認証');
  expect(await dxfBlob(x).text()).toContain('SAR350TVC_SHELF_COUNT=3');
  const svg=buildEquipmentDrawingSvg(x,f.id),root=parseSvg(svg),m=meta(root),den=attr(root,'data-scale-denominator');
  expect(m.registeredDimensionsMm).toEqual({width:890,depth:600,height:1500});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.nominalSourceUrl).toBe(SAR350TVC_DRAWING.source);expect(m.reference.nearSha256).toBe(SAR350TVC_DRAWING.sha);
  expect(m.sar350tvcReference).toMatchObject({insideDimensionsMm:{width:845,depth:300,height:898},shelfCount:3,shelfReferenceFLMm:[710,920,1130],shelfProjectionMm:305,shelfAdjustmentStatus:'source-only',bottomDeckDepthMm:395,bottomDeckFLMm:485,frontState:'open-empty-static',sideGlass:'illustrative-both-sides',connection:'unverified'});
  const front=find(root,'equipment-view').find(v=>v.attributes['data-view']==='front')!,side=find(root,'equipment-view').find(v=>v.attributes['data-view']==='right')!;
  expect(find(root,'equipment-reference-lines')).toHaveLength(3);expect(find(front,'equipment-reference-sar350-shelf')).toHaveLength(3);
  const sideShelves=find(side,'equipment-reference-sar350-shelf');expect(sideShelves).toHaveLength(6);expect(sideShelves.filter((_,i)=>i%2===0).map(n=>Math.round(attr(n,'width')*den))).toEqual([300,300,300]);
  expect(find(root,'equipment-dimension-label').map(n=>n.children[0]?.text)).toEqual(['W 890','H 1500','D 600']);
  const dxf=buildEquipmentDrawingDxf(x,f.id);expect(dxf).toContain('SAR-350TVC OPEN FRONT / EMPTY 3 SHELVES');expect(dxf).toContain('SAR350TVC_CONNECTION=UNVERIFIED');
  const native=splitEquipmentDrawingForPdf(svg);expect(native.labels.map(l=>l.text)).toEqual(['W 890','H 1500','D 600']);expect(native.shapes.length).toBeGreaterThan(20);expect(JSON.stringify(x)).toBe(before);
 });
 it('rejects edits, cross-references, attached units and does not promote the old island showcase',async()=>{
  const f=fixture();
  for(const edit of [{width:.890001},{height:1.500001},{depth:.600001},{assetPresetId:'panasonic-sar-es120fu-open-glass'},{model:'SAR-ES120FU'},{manufacturer:'Other'},{kind:'table'},{placementMode:undefined},{placementMode:'surface'},{hostWallId:''},{supportFixtureId:''},{fixtureTypeId:'missing'}] as Partial<Fixture>[]){
   const g={...f,...edit},x=doc(g);x.fixtures=[g];expect(sar350tvcDrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);
   const m=meta(parseSvg(buildEquipmentDrawingSvg(x,g.id)));expect(m.status).toBe('registered-envelope-only');expect(m.reference).toBeNull();expect(m.sar350tvcReference.valid).toBe(false);expect(m.sar350tvcReference.shelfCount).toBeUndefined();expect(buildPlanSvg(x)).not.toContain('data-sar350tvc-shelf-count=');
  }
  const island=fixture('panasonic-sar-es120fu-open-glass'),x=doc(island),m=meta(parseSvg(buildEquipmentDrawingSvg(x,island.id)));expect(m.registeredDimensionsMm).toEqual({width:1170,depth:870,height:830});expect(m.sar350tvcReference).toBeUndefined();
 });
 it('14th convenience preserves old 30, zones/routes, other four gaps and creates nine independent units',async()=>{
  const a=JSON.parse(sampleText) as BusinessSampleManifest,old=(JSON.parse(priorText)as{scenes:BusinessSampleManifest[]}).scenes.find(s=>s.id==='convenience')!;
  expect(a.fixtures.slice(0,30)).toEqual(old.fixtures);expect(a.routes).toEqual(old.routes);expect(a.zones).toEqual(old.zones);expect(a.gaps).toEqual(old.gaps.slice(1));
  const {document,diagnostics}=buildBusinessSampleDocument(a);expect(diagnostics.issues).toEqual([]);expect(diagnostics.routes.every(r=>r.occupiedBy.length===0)).toBe(true);expect(document.fixtures).toHaveLength(39);
  const rows=document.fixtures.filter(x=>x.assetPresetId===SAR350TVC_DRAWING.id);expect(rows).toHaveLength(9);
  for(const [i,f]of rows.entries()){expect([f.width,f.depth,f.height,f.rotation]).toEqual([.89,.6,1.5,180]);expect(f.x).toBeCloseTo((3415+i*910)/1000,6);expect(f.y).toBe(.25);expect(sar350tvcNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(f.supportFixtureId).toBeUndefined();}
  expect(document.project.notes).toContain('余幅230（両端115）');expect(document.project.notes).toContain('BL008設備充足の判定ではない');
  expect(BUSINESS_SAMPLE_CHOICES[12]).toMatchObject({id:'ramen-bs096-width-trial',fixtureCount:23,gapCount:5});expect(BUSINESS_SAMPLE_CHOICES[13]).toMatchObject({id:'convenience-open-chilled-trial',fixtureCount:39,gapCount:4});
  const cb=vi.fn((raw:string)=>{expect(parseDocument(raw)?.fixtures.length).toBe(39);return true;});expect(await loadBusinessSample('convenience-open-chilled-trial',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();expect(await loadBusinessSample('convenience-open-chilled-trial',false,cb)).toBe(true);
 });
});
