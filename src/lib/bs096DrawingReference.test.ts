import {describe,it,expect,vi} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {BS096_DRAWINGS,bs096DrawingReference,bs096ReferenceMetadata} from './bs096DrawingReference';
import {fixtureSupportPlane,bs096BgNominal} from './fixturePlacement';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import priorText from '../../assets/samples/ramen-fryer-extension.json?raw';
import sampleText from '../../assets/samples/ramen-bs096-width-trial.json?raw';
const fixture=(id:string):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),id:'sink-test',rotation:37.125,phase:'new'});
const doc=(f:Fixture)=>makeDocument(createDefaultProject('restaurant'),[],[f],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const attr=(n:SvgNode,k:string)=>Number(n.attributes[k]);
describe('BS1/2-096 independently exact 900mm sink variants with BG950',()=>{
 for(const d of BS096_DRAWINGS)it(d.model+' exact separate bowl count, deck and BG facts',async()=>{
  const f=fixture(d.id),x=doc(f),before=JSON.stringify(x),ref=bs096DrawingReference(f,x.fixtureTypes,x.levels.map(l=>l.id),x.assets);
  expect(ref?.valid).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(bs096ReferenceMetadata(ref)).toMatchObject({BS096_SKU:d.model,BS096_NOMINAL_H_MM:'800',BS096_FIXED_H_MM:'950',BS096_BG_H_MM:'150',BS096_BG_D_MM:'60',BS096_BOWL_COUNT:String(d.bowlCount),BS096_BOWL_W_MM:String(d.bowlWidth),BS096_DRAIN_COUNT:String(d.bowlCount),BS096_LEG_PITCH_X_MM:'834',BS096_LEG_PITCH_Y_MM:'485',BS096_SHELF_FL_MM:'200',BS096_PLUMBING:'UNVERIFIED'});
  const plan=buildPlanSvg(x);expect(plan).toContain('data-bs096-nominal-h-mm="800"');expect(plan).toContain('data-bs096-fixed-h-mm="950"');expect(plan).toContain('data-bs096-bowl-count="'+d.bowlCount+'"');
  const csv=await fixturesCsvBlob(x).text();expect(csv).toContain('公称900×600×800／BG150×60・固定H950');expect(csv).toContain('槽'+d.bowlCount+'×('+d.bowlWidth+'×460×250)・排水口'+d.bowlCount+'×φ186');expect(csv).toContain('支持／給排水／衛生／施工未認証');
  const arch=await dxfBlob(x).text();expect(arch).toContain('BS096_SKU='+d.model);expect(arch).toContain('BS096_BOWL_COUNT='+d.bowlCount);
  const svg=buildEquipmentDrawingSvg(x,f.id),root=parseSvg(svg),m=meta(root),den=attr(root,'data-scale-denominator');
  expect(m.registeredDimensionsMm).toEqual({width:900,depth:600,height:950});expect(m.manufacturerNominalDimensionsMm).toEqual({width:900,depth:600,height:800});
  expect(m.nominalSourceUrl).toBe(d.source);expect(m.reference.nearSha256).toBe(d.sha);
  expect(m.bs096Reference).toMatchObject({sku:d.model,deckHeightMm:800,backguardHeightMm:150,backguardDepthMm:60,fixedHeightMm:950,bowlCount:d.bowlCount,bowlDimensionsMm:{width:d.bowlWidth,depth:460,height:250},drainCount:d.bowlCount,drainDiameterMm:186,legPitchMm:{width:834,depth:485},shelfFLMm:200,plumbing:'unverified'});
  expect(find(root,'equipment-reference-lines')).toHaveLength(3);const top=find(root,'equipment-view').find(v=>v.attributes['data-view']==='top')!;
  const bowls=find(top,'equipment-reference-bs096-bowl');expect(bowls).toHaveLength(d.bowlCount);for(const b of bowls){expect(attr(b,'width')*den).toBeCloseTo(d.bowlWidth,5);expect(attr(b,'height')*den).toBeCloseTo(460,5)}
  if(d.bowlCount===2){expect((attr(bowls[1]!,'x')-attr(bowls[0]!,'x')-attr(bowls[0]!,'width'))*den).toBeCloseTo(30,5);expect(m.bs096Reference.centerPartitionMm).toBe(30)}else expect(m.bs096Reference.centerPartitionMm).toBeUndefined();
  expect(find(top,'equipment-reference-bs096-drain')).toHaveLength(d.bowlCount*16);
  expect(find(root,'equipment-dimension-label').map(n=>n.children[0]?.text)).toEqual(['W 900','H 950','D 600']);
  const dxf=buildEquipmentDrawingDxf(x,f.id);expect(dxf).toContain('NOMINAL H800 / BG150x60 / FIXED H950');expect(dxf).toContain('BS096_DRAIN_COUNT='+d.bowlCount);
  const native=splitEquipmentDrawingForPdf(svg);expect(native.labels.map(l=>l.text)).toEqual(['W 900','H 950','D 600']);expect(native.shapes.length).toBeGreaterThan(20);expect(JSON.stringify(x)).toBe(before);
 });
 it('rejects same envelope cross-SKU swap and edited or mis-mounted reference, retains old no-BG output',async()=>{
  for(const d of BS096_DRAWINGS){const f=fixture(d.id),other=BS096_DRAWINGS.find(x=>x.id!==d.id)!;
   for(const edit of [{assetPresetId:other.id},{model:other.model},{height:.8},{height:.950001},{width:.900001},{kind:'table'},{manufacturer:'Other'},{placementMode:undefined},{placementMode:'surface'},{hostWallId:''},{supportFixtureId:''},{fixtureTypeId:'missing'}] as Partial<Fixture>[]){
    const g={...f,...edit},x=doc(g);x.fixtures=[g];expect(bs096DrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);
    const m=meta(parseSvg(buildEquipmentDrawingSvg(x,g.id)));expect(m.status).toBe('registered-envelope-only');expect(m.reference).toBeNull();expect(m.bs096Reference.valid).toBe(false);expect(m.bs096Reference.bowlCount).toBeUndefined();
    expect(buildPlanSvg(x)).toContain('data-bs096-reference-status="NEEDS_REVIEW"');expect(buildPlanSvg(x)).not.toContain('data-bs096-bowl-count=');expect(await dxfBlob(x).text()).not.toContain('BS096_BOWL_COUNT=');
   }
  }
  const f=fixture('maruzen-bs2-126n'),x=doc(f),m=meta(parseSvg(buildEquipmentDrawingSvg(x,f.id)));expect(m.registeredDimensionsMm).toEqual({width:1200,depth:600,height:800});expect(m.bs096Reference).toBeUndefined();expect(buildPlanSvg(x)).not.toContain('data-bs096-');
 });
 it('13th variant preserves other 21 fixtures and all five reservations, replaces only old sink plus one true single SKU',async()=>{
  const a=JSON.parse(sampleText) as BusinessSampleManifest,old=JSON.parse(priorText) as BusinessSampleManifest;
  expect(a.fixtures.slice(0,22).filter(f=>f.key!=='sink')).toEqual(old.fixtures.filter(f=>f.key!=='sink'));expect(a.gaps).toEqual(old.gaps);expect(a.routes).toEqual(old.routes);expect(a.zones).toEqual(old.zones);
  const {document,diagnostics}=buildBusinessSampleDocument(a);expect(diagnostics.issues).toEqual([]);expect(diagnostics.routes.every(r=>r.occupiedBy.length===0)).toBe(true);expect(document.fixtures).toHaveLength(23);
  for(const d of BS096_DRAWINGS){const f=document.fixtures.find(x=>x.assetPresetId===d.id)!;expect([f.width,f.depth,f.height]).toEqual([.9,.6,.95]);expect(bs096BgNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(f.supportFixtureId).toBeUndefined();expect(document.fixtureTypes.find(t=>t.id===f.fixtureTypeId)?.assetModelId).toMatch(new RegExp('^builtin-'+d.id));}
  expect(document.fixtures.some(f=>f.assetPresetId?.includes('mrey'))).toBe(false);expect(document.fixtures.some(f=>f.assetPresetId==='maruzen-mgf18k-bg-chimney1015')).toBe(true);expect(document.fixtures.some(f=>f.assetPresetId==='maruzen-bs2-126n')).toBe(false);
  expect(BUSINESS_SAMPLE_CHOICES[11]).toMatchObject({id:'apparel-smalltop-checkout',fixtureCount:17,gapCount:4});expect(BUSINESS_SAMPLE_CHOICES[12]).toMatchObject({id:'ramen-bs096-width-trial',fixtureCount:23,gapCount:5});
  const cb=vi.fn((raw:string)=>{expect(parseDocument(raw)?.fixtures.length).toBe(23);return true;});expect(await loadBusinessSample('ramen-bs096-width-trial',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();expect(await loadBusinessSample('ramen-bs096-width-trial',false,cb)).toBe(true);
 });
});
