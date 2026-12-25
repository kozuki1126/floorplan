import {describe,it,expect,vi} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {TRE_WT_NB_DRAWINGS,treWtNbDrawingReference,treWtNbReferenceMetadata} from './treWtNbDrawingReference';
import {fixtureSupportPlane,treWtNbNominal} from './fixturePlacement';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import priorText from '../../assets/samples/business-samples-linked.json?raw';
import sampleText from '../../assets/samples/bakery-tre-nb-width-trial.json?raw';
const fixture=(id:string):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),id:'tre-nb-test',rotation:37.125,phase:'new'});
const doc=(f:Fixture)=>makeDocument(createDefaultProject('retail'),[],[f],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const attr=(n:SvgNode,k:string)=>Number(n.attributes[k]);
describe('TRE WT90/150NB actual SKU separate static no-backguard panel supports not admitted',()=>{
 for(const d of TRE_WT_NB_DRAWINGS)it(d.model+' exact top thickness and lower panel source vs estimate',async()=>{
  const f=fixture(d.id),x=doc(f),before=JSON.stringify(x),ref=treWtNbDrawingReference(f,x.fixtureTypes,x.levels.map(l=>l.id),x.assets);
  expect(ref?.valid).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(treWtNbReferenceMetadata(ref)).toMatchObject({TRE_WT_NB_SKU:d.model,TRE_WT_NB_NOMINAL_W_MM:String(d.width),TRE_WT_NB_NOMINAL_D_MM:'600',TRE_WT_NB_NOMINAL_H_MM:'850',TRE_WT_NB_WORKTOP_T_MM:'1.2',TRE_WT_NB_BACKGUARD:'ABSENT',TRE_WT_NB_PANEL_COUNT:String(d.slatNominals.length),TRE_WT_NB_PANEL_NOMINAL_WIDTHS_MM:d.slatNominals.join('/'),TRE_WT_NB_CLEAN_SPACE_STATUS:'SERIES_SOURCE_ONLY',TRE_WT_NB_SHELF_FL_STATUS:'ESTIMATED_MODEL_REFERENCE',TRE_WT_NB_SUPPORT:'UNVERIFIED'});
  const plan=buildPlanSvg(x);expect(plan).toContain('data-tre-wt-nb-panel-count="'+d.slatNominals.length+'"');expect(plan).toContain('data-tre-wt-nb-plan-symbol="TOP_SURFACE_ONLY"');expect(plan).toContain('fixture-tre-nb-top-reference');expect(plan).not.toContain('fixture-tre-nb-hidden-panel');
  const csv=await fixturesCsvBlob(x).text();expect(csv).toContain('公称'+d.width+'×600×850／天板t1.2・BGなし');expect(csv).toContain('下棚'+d.slatNominals.length+'枚（'+d.slatNominals.join('+')+'公称幅）');expect(csv).toContain('棚FL175・脚寸法は独自推定／取り外し・荷重・支持・施工未認証');
  const arch=await dxfBlob(x).text();expect(arch).toContain('TRE_WT_NB_SKU='+d.model);expect(arch).toContain('TRE_WT_NB_PANEL_COUNT='+d.slatNominals.length);
  const svg=buildEquipmentDrawingSvg(x,f.id),root=parseSvg(svg),m=meta(root),den=attr(root,'data-scale-denominator');
  expect(m.registeredDimensionsMm).toEqual({width:d.width,depth:600,height:850});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.nominalSourceUrl).toBe(d.source);expect(m.reference.nearSha256).toBe(d.sha);
  expect(m.treWtNbReference).toMatchObject({sku:d.model,topThicknessMm:1.2,noBackguard:true,slatCount:d.slatNominals.length,slatNominalWidthsMm:d.slatNominals,cleanSpaceMm:150,cleanSpaceStatus:'series-source-only',shelfFLMm:175,shelfFLStatus:'estimated-model-reference',topProjection:'slat-panels-occluded-reference-only',support:'unverified'});
  expect(find(root,'equipment-reference-lines')).toHaveLength(3);const top=find(root,'equipment-view').find(v=>v.attributes['data-view']==='top')!,front=find(root,'equipment-view').find(v=>v.attributes['data-view']==='front')!;
  const hidden=find(top,'equipment-reference-tre-nb-hidden-panel');expect(hidden).toHaveLength(d.slatNominals.length);expect(hidden.every(n=>n.attributes['data-reference-visibility']==='occluded-under-worktop')).toBe(true);
  expect(find(front,'equipment-reference-tre-nb-panel')).toHaveLength(d.slatNominals.length);expect(attr(find(front,'equipment-reference-tre-nb-top')[0]!,'height')*den).toBeCloseTo(1.2,5);
  expect(find(root,'equipment-dimension-label').map(n=>n.children[0]?.text)).toEqual(['W '+d.width,'H 850','D 600']);
  const dxf=buildEquipmentDrawingDxf(x,f.id);expect(dxf).toContain('WORKTOP T1.2 / NO BACKGUARD');expect(dxf).toContain('TRE_WT_NB_PANEL_COUNT='+d.slatNominals.length);
  const native=splitEquipmentDrawingForPdf(svg);expect(native.labels.map(l=>l.text)).toEqual(['W '+d.width,'H 850','D 600']);expect(native.shapes.length).toBeGreaterThan(20);expect(JSON.stringify(x)).toBe(before);
 });
 it('cross-ID same-shape, edited dimensions, wrong host/support are unavailable, old 180NB/BW remain distinct',async()=>{
  for(const d of TRE_WT_NB_DRAWINGS){const f=fixture(d.id),other=TRE_WT_NB_DRAWINGS.find(x=>x.id!==d.id)!;
   for(const edit of [{assetPresetId:other.id},{model:other.model},{width:d.width/1000+.000001},{height:.850001},{manufacturer:'Other'},{kind:'table'},{placementMode:undefined},{placementMode:'surface'},{hostWallId:''},{supportFixtureId:''},{fixtureTypeId:'missing'}] as Partial<Fixture>[]){
    const g={...f,...edit},x=doc(g);x.fixtures=[g];expect(treWtNbDrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);
    const m=meta(parseSvg(buildEquipmentDrawingSvg(x,g.id)));expect(m.status).toBe('registered-envelope-only');expect(m.reference).toBeNull();expect(m.treWtNbReference.valid).toBe(false);expect(m.treWtNbReference.slatCount).toBeUndefined();expect(buildPlanSvg(x)).not.toContain('data-tre-wt-nb-panel-count=');
   }
  }
  for(const id of ['tanico-tre-wt180nb','maruzen-bw096-bg950']){const f=fixture(id),x=doc(f);expect(meta(parseSvg(buildEquipmentDrawingSvg(x,f.id))).treWtNbReference).toBeUndefined();expect(buildPlanSvg(x)).not.toContain('data-tre-wt-nb-reference-status');}
 });
 it('16th bakery trial retains other7 and all8 reservations, leaves original 180/BW unchanged in prior samples',async()=>{
  const a=JSON.parse(sampleText)as BusinessSampleManifest,old=(JSON.parse(priorText)as{scenes:BusinessSampleManifest[]}).scenes.find(s=>s.id==='bakery')!;
  expect(a.fixtures.slice(0,8).filter(f=>f.key!=='prep')).toEqual(old.fixtures.filter(f=>f.key!=='prep'));expect(a.gaps).toEqual(old.gaps);expect(a.routes).toEqual(old.routes);expect(a.zones).toEqual(old.zones);
  const {document,diagnostics}=buildBusinessSampleDocument(a);expect(diagnostics.issues).toEqual([]);expect(diagnostics.routes.every(r=>r.occupiedBy.length===0)).toBe(true);expect(document.fixtures).toHaveLength(9);
  for(const d of TRE_WT_NB_DRAWINGS){const f=document.fixtures.find(x=>x.assetPresetId===d.id)!;expect([f.width,f.depth,f.height]).toEqual([d.width/1000,.6,.85]);expect(treWtNbNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(f.supportFixtureId).toBeUndefined();}
  expect(document.fixtures.filter(f=>f.assetPresetId==='tanico-tre-wt180nb')).toHaveLength(1);expect(document.project.notes).toContain('元幅残300・奥行残0');expect(document.project.notes).toContain('幅残100・奥行残50');
  expect(BUSINESS_SAMPLE_CHOICES[14]).toMatchObject({id:'convenience-board-gondola-trial',fixtureCount:33,gapCount:4});expect(BUSINESS_SAMPLE_CHOICES[15]).toMatchObject({id:'bakery-tre-nb-width-trial',fixtureCount:9,gapCount:8});
  const cb=vi.fn((raw:string)=>{expect(parseDocument(raw)?.fixtures.length).toBe(9);return true;});expect(await loadBusinessSample('bakery-tre-nb-width-trial',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();expect(await loadBusinessSample('bakery-tre-nb-width-trial',false,cb)).toBe(true);
 });
});
