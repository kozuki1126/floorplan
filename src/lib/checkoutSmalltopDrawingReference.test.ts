import {describe,it,expect,vi} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {CHECKOUT_SMALLTOP_DRAWING,checkoutSmalltopDrawingReference,checkoutSmalltopReferenceMetadata} from './checkoutSmalltopDrawingReference';
import {fixtureSupportPlane,checkoutSmalltopNominal} from './fixturePlacement';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import baselineText from '../../assets/samples/business-samples-linked.json?raw';
import sampleText from '../../assets/samples/apparel-smalltop-checkout.json?raw';
const fixture=():Fixture=>({...createFixtureFromPreset(findAssetPreset(CHECKOUT_SMALLTOP_DRAWING.id)!,3,2),id:'smalltop',rotation:37.125,phase:'new'});
const doc=(f:Fixture)=>makeDocument(createDefaultProject('retail'),[],[f],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const attr=(n:SvgNode,k:string)=>Number(n.attributes[k]);
describe('61-830-18-1 two-height static checkout, exact open SKU',()=>{
 it('keeps exact outer geometry, separate top heights and storage/source-only facts',async()=>{
  const f=fixture(),x=doc(f),before=JSON.stringify(x),ref=checkoutSmalltopDrawingReference(f,x.fixtureTypes,x.levels.map(l=>l.id),x.assets);
  expect(ref?.valid).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(checkoutSmalltopReferenceMetadata(ref)).toMatchObject({CHECKOUT_SMALLTOP_NOMINAL_H_MM:'1100',CHECKOUT_SMALLTOP_STAFF_H_MM:'900',CHECKOUT_SMALLTOP_CUSTOMER_H_MM:'1100',CHECKOUT_SMALLTOP_CLEAR_H_MM:'170',CHECKOUT_SMALLTOP_STORAGE_H_MM:'648',CHECKOUT_SMALLTOP_DRAWER_COUNT:'2',CHECKOUT_SMALLTOP_ADJUSTABLE_SHELVES:'0',CHECKOUT_SMALLTOP_POS_PLACEMENT:'NOT_ADMITTED'});
  const plan=buildPlanSvg(x);expect(plan).toContain('data-checkout-smalltop-staff-h-mm="900"');expect(plan).toContain('data-checkout-smalltop-customer-h-mm="1100"');expect(plan).toContain('data-checkout-smalltop-pos-placement="NOT_ADMITTED"');
  const csv=await fixturesCsvBlob(x).text();expect(csv).toContain('公称1200×600×1100／スタッフ天板H900・客小天板H1100/D200/T30・下空170');expect(csv).toContain('下部開口1156×579×648・閉引出2右鍵・可動棚0');expect(csv).toContain('POS載置・開閉・支持・施工未認証');
  const arch=await dxfBlob(x).text();expect(arch).toContain('CHECKOUT_SMALLTOP_STAFF_H_MM=900');expect(arch).toContain('CHECKOUT_SMALLTOP_CUSTOMER_H_MM=1100');
  const svg=buildEquipmentDrawingSvg(x,f.id),root=parseSvg(svg),m=meta(root),den=attr(root,'data-scale-denominator');
  expect(m.registeredDimensionsMm).toEqual({width:1200,depth:600,height:1100});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);
  expect(m.nominalSourceUrl).toBe(CHECKOUT_SMALLTOP_DRAWING.source);expect(m.reference.nearSha256).toBe(CHECKOUT_SMALLTOP_DRAWING.sha);
  expect(m.checkoutSmalltopReference).toMatchObject({staffTopHeightMm:900,customerTopHeightMm:1100,customerTopDepthMm:200,topThicknessMm:30,clearHeightMm:170,storageOpeningMm:{width:1156,depth:579,height:648},drawerCount:2,drawerState:'closed-static',rightLock:'static',adjustableShelves:0,posPlacement:'not-admitted',topSupport:'unverified'});
  expect(find(root,'equipment-reference-lines')).toHaveLength(3);
  const front=find(root,'equipment-view').find(v=>v.attributes['data-view']==='front')!,storage=find(front,'equipment-reference-smalltop-storage')[0]!;
  expect(attr(storage,'width')*den).toBeCloseTo(1156,5);expect(attr(storage,'height')*den).toBeCloseTo(648,5);
  const right=find(root,'equipment-view').find(v=>v.attributes['data-view']==='right')!,top=find(right,'equipment-reference-smalltop-planes')[0]!;expect(attr(top,'width')*den).toBeCloseTo(200,5);expect(attr(top,'height')*den).toBeCloseTo(30,5);
  expect(find(root,'equipment-dimension-label').map(n=>n.children[0]?.text)).toEqual(['W 1200','H 1100','D 600']);
  const dxf=buildEquipmentDrawingDxf(x,f.id);expect(dxf).toContain('STAFF TOP H900 / CUSTOMER TOP H1100');expect(dxf).toContain('CHECKOUT_SMALLTOP_POS_PLACEMENT=NOT_ADMITTED');
  const native=splitEquipmentDrawingForPdf(svg);expect(native.labels.map(l=>l.text)).toEqual(['W 1200','H 1100','D 600']);expect(native.shapes.length).toBeGreaterThan(20);expect(JSON.stringify(x)).toBe(before);
 });
 it('refuses source details for edited envelope, wrong identity, host or support',async()=>{
  const f=fixture();
  for(const edit of [{height:.9},{height:1.100001},{depth:.600001},{model:'61-838-6-1'},{manufacturer:'Other'},{kind:'table'},{shapeKey:'checkout-counter'},{placementMode:undefined},{placementMode:'surface'},{hostWallId:''},{supportFixtureId:''},{fixtureTypeId:'missing'}] as Partial<Fixture>[]){
   const g={...f,...edit},x=doc(g);x.fixtures=[g];
   expect(checkoutSmalltopDrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);
   const root=parseSvg(buildEquipmentDrawingSvg(x,g.id)),m=meta(root);expect(m.status).toBe('registered-envelope-only');expect(m.reference).toBeNull();expect(m.checkoutSmalltopReference.valid).toBe(false);expect(m.checkoutSmalltopReference.staffTopHeightMm).toBeUndefined();expect(find(root,'equipment-reference-lines')).toHaveLength(0);
   expect(buildPlanSvg(x)).toContain('data-checkout-smalltop-reference-status="NEEDS_REVIEW"');expect(buildPlanSvg(x)).not.toContain('data-checkout-smalltop-staff-h-mm=');expect(await fixturesCsvBlob(x).text()).toContain('61-830-18-1専用固定原寸参照条件外');expect(await dxfBlob(x).text()).not.toContain('CHECKOUT_SMALLTOP_STAFF_H_MM=');
  }
 });
 it('apparel 12th sample preserves 16, two routes, six zones and remaining gap; no POS or BL006 substitution',async()=>{
  const a=JSON.parse(sampleText) as BusinessSampleManifest,old=(JSON.parse(baselineText) as {scenes:BusinessSampleManifest[]}).scenes.find(s=>s.id==='apparel')!;
  expect(a.fixtures.slice(0,16)).toEqual(old.fixtures);expect(a.routes).toEqual(old.routes);expect(a.zones).toEqual(old.zones);expect(a.gaps.slice(1)).toEqual(old.gaps.slice(1));
  expect(a.gaps[0]).toMatchObject({requiredRectMm:[5400,500,600,600],backlogIds:['BL-007']});
  const {document,diagnostics}=buildBusinessSampleDocument(a);expect(diagnostics.issues).toEqual([]);expect(diagnostics.routes.every(r=>r.occupiedBy.length===0)).toBe(true);
  expect(document.fixtures).toHaveLength(17);const f=document.fixtures.find(f=>f.assetPresetId===CHECKOUT_SMALLTOP_DRAWING.id)!;expect([f.width,f.depth,f.height,f.x,f.y,f.rotation]).toEqual([1.2,.6,1.1,4.2,.5,0]);expect(checkoutSmalltopNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(f.supportFixtureId).toBeUndefined();expect(document.fixtureTypes.find(t=>t.id===f.fixtureTypeId)?.assetModelId).toMatch(/^builtin-storeexpress-61-830-18-1/);
  expect(document.fixtures.some(f=>f.assetPresetId?.includes('61-838-6-1'))).toBe(false);
  expect(BUSINESS_SAMPLE_CHOICES[10]).toMatchObject({id:'ramen-fryer-extension',fixtureCount:22,gapCount:5});expect(BUSINESS_SAMPLE_CHOICES[11]).toMatchObject({id:'apparel-smalltop-checkout',fixtureCount:17,gapCount:4});
  const cb=vi.fn((raw:string)=>{expect(parseDocument(raw)?.fixtures.length).toBe(17);return true;});expect(await loadBusinessSample('apparel-smalltop-checkout',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();expect(await loadBusinessSample('apparel-smalltop-checkout',false,cb)).toBe(true);
 });
});
