import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {makeDocument} from './storage';
import {CHECKOUT_CUTAWAY_DRAWING,checkoutCutawayDrawingReference,checkoutCutawayPlanMarks,checkoutCutawayReferenceMetadata} from './checkoutCutawayDrawingReference';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {convertEquipmentDxfToDimensionObjects} from './fixtureDrawingDxfDimension';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
const f=():Fixture=>({...createFixtureFromPreset(findAssetPreset(CHECKOUT_CUTAWAY_DRAWING.id)!,3,2),id:'cutaway-qa',rotation:0,phase:'new'});
const doc=(fixture:Fixture)=>makeDocument(createDefaultProject('retail'),[],[fixture],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
describe('BL007 fixed static cutaway checkout drawing, independent reference only',()=>{
 it('source high/low, step and closed envelope remain exact; staff minus Y, projection estimate separately',async()=>{
  const fixture=f(),d=doc(fixture),before=JSON.stringify(d);
  const ref=checkoutCutawayDrawingReference(fixture,d.fixtureTypes,d.levels.map(l=>l.id),d.assets);expect(ref?.valid).toBe(true);
  expect(checkoutCutawayReferenceMetadata(ref)).toMatchObject({CHECKOUT_CUTAWAY_NOMINAL_W_MM:'1200',CHECKOUT_CUTAWAY_NOMINAL_D_MM:'600',CHECKOUT_CUTAWAY_NOMINAL_H_MM:'900',CHECKOUT_CUTAWAY_HIGH_FL_MM:'900',CHECKOUT_CUTAWAY_LOW_FL_MM:'750',CHECKOUT_CUTAWAY_STEP_MM:'150',CHECKOUT_CUTAWAY_SHELF_FL_ESTIMATE_MM:'310,550,310',CHECKOUT_CUTAWAY_PRIVACY_CAP_D_ESTIMATE_MM:'80',CHECKOUT_CUTAWAY_SUPPORT:'UNVERIFIED'});
  const p=checkoutCutawayPlanMarks(600,300,1200,600);expect(p.split).toMatchObject({x1:expect.closeTo(610,8),x2:expect.closeTo(610,8),y1:0,y2:600});expect(p.cap).toMatchObject({x1:expect.closeTo(610,8),x2:1200,y1:expect.closeTo(520,8),y2:expect.closeTo(520,8)});
  for(const rotation of [0,90,180,37.125]){
   const plan=buildPlanSvg(doc({...fixture,rotation}),{drawingScaleMode:'fit'});expect(plan).toContain('data-role="fixture-cutaway-step-split"');expect(plan).toContain('data-role="fixture-cutaway-rear-cap"');expect(plan).toContain('data-checkout-cutaway-step-mm="150"');
  }
  expect(await fixturesCsvBlob(d).text()).toContain('段差150');expect(await dxfBlob(d).text()).toContain('CHECKOUT_CUTAWAY_STEP_MM=150');
  const svg=buildEquipmentDrawingSvg(d,fixture.id),root=parseSvg(svg),m=meta(root);
  expect(m.conformityClaim).toBe('not-certified');expect(m.registeredDimensionsMm).toEqual({width:1200,depth:600,height:900});expect(m.manufacturerNominalDimensionsMm).toEqual(m.registeredDimensionsMm);
  expect(m.checkoutCutawayReference).toMatchObject({valid:true,highTopFlMm:900,lowTopFlMm:750,stepMm:150,storageHeightsMm:[648,498],drawerCount:2,privacyCapDepthEstimateMm:80,support:'unverified',installation:'unverified'});
  expect(find(root,'equipment-reference-cutaway-high-top')).toHaveLength(2);expect(find(root,'equipment-reference-cutaway-low-top')).toHaveLength(3);expect(find(root,'equipment-reference-cutaway-closed-drawer')).toHaveLength(2);expect(find(root,'equipment-reference-cutaway-shelf')).toHaveLength(3);
  expect(find(root,'equipment-dimension-label').map(v=>v.children[0]?.text)).toEqual(['W 1200','H 900','D 600']);
  expect(splitEquipmentDrawingForPdf(svg).shapes.length).toBeGreaterThan(10);
  const eq=buildEquipmentDrawingDxf(d,fixture.id);expect(eq).toContain('CHECKOUT_CUTAWAY_STEP_MM=150');expect(eq).toContain('CHECKOUT_CUTAWAY_LOW_FL_MM=750');expect(convertEquipmentDxfToDimensionObjects(eq)).toContain('DIMENSION');expect(JSON.stringify(d)).toBe(before);
 });
 it('wrong reference identity, dimensions, support, level or model assignment fail closed',()=>{
  const fixture=f(),d=doc(fixture),asset=builtinAssetForPreset(CHECKOUT_CUTAWAY_DRAWING.id)!;
  const type={...fixtureTypeFromFixture(fixture),id:'cutaway-type',assetModelId:asset.id};
  const typed={...fixture,fixtureTypeId:type.id};
  expect(checkoutCutawayDrawingReference(typed,[type],d.levels.map(l=>l.id),[asset])?.valid).toBe(true);
  expect(checkoutCutawayDrawingReference(typed,[type],d.levels.map(l=>l.id),[{...asset,byteLength:asset.byteLength+1}])?.valid).toBe(false);
  expect(checkoutCutawayDrawingReference(typed,[type],d.levels.map(l=>l.id),[asset,asset])?.valid).toBe(false);
  expect(checkoutCutawayDrawingReference(typed,[type],['other'],[asset])?.valid).toBe(false);
  for(const e of [{width:1.2001},{depth:.6001},{height:1.1},{model:'61-830-18-1'},{manufacturer:'other'},{sourceUrl:'https://example.com'},{shapeKey:'checkout-smalltop-open-reference'},{placementMode:'surface'},{placementMode:undefined},{supportFixtureId:''},{fixtureTypeId:'missing'}]as Partial<Fixture>[]){
   const q={...fixture,...e},edited=doc(q);edited.fixtures=[q];
   expect(checkoutCutawayDrawingReference(q,edited.fixtureTypes,edited.levels.map(l=>l.id),edited.assets)?.valid).toBe(false);
   expect(buildPlanSvg(edited,{drawingScaleMode:'fit'})).not.toContain('fixture-cutaway-step-split');
   const r=parseSvg(buildEquipmentDrawingSvg(edited,q.id));expect(meta(r).status).toBe('registered-envelope-only');expect(meta(r).checkoutCutawayReference.valid).toBe(false);expect(find(r,'equipment-reference-cutaway-low-top')).toHaveLength(0);
   expect(checkoutCutawayReferenceMetadata({valid:false})).not.toHaveProperty('CHECKOUT_CUTAWAY_STEP_MM');
  }
 });
 it('separate BL005 and BL006 retain old reference outputs without cutaway metadata',()=>{
  for(const id of ['storeexpress-61-830-18-1-white-smalltop-open-h1100','storeexpress-61-838-6-1-black-flat-open-h910-reference']){
   const q={...createFixtureFromPreset(findAssetPreset(id)!,3,2),id:'old-qa'},d=doc(q);
   expect(checkoutCutawayDrawingReference(q,d.fixtureTypes,d.levels.map(l=>l.id),d.assets)).toBeNull();
   expect(buildPlanSvg(d)).not.toContain('fixture-cutaway-');expect(buildEquipmentDrawingSvg(d,q.id)).not.toContain('equipment-reference-cutaway-');expect(buildEquipmentDrawingDxf(d,q.id)).not.toContain('CHECKOUT_CUTAWAY_');
  }
 });
});
