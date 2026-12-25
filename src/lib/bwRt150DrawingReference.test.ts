import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {fixtureTypeFromFixture} from '../data/architecture';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {BW096_DRAWING,BW156_DRAWING,bwWidthDrawingReference,bwWidthPlanMarks} from './bwWidthVariantDrawingReference';
import {RT150_DRAWING,strictRefrigerationDrawingReference,refrigerationPlanMarks} from './strictRefrigerationDrawingReference';
import {builtinAssetForPreset} from './builtinAssets';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {inspectFixtureModelReference} from './fixtureModelStatus';
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const attr=(n:SvgNode,k:string)=>Number(n.attributes[k]);
const doc=(f:Fixture)=>makeDocument(createDefaultProject('retail'),[],[f],[]);
const fixture=(id:string):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,2),id,rotation:37.125});
const close=(a:number,b:number)=>expect(a).toBeCloseTo(b,5);
const view=(root:SvgNode,kind:string)=>find(root,'equipment-view').find(v=>v.attributes['data-view']===kind)!;
describe('new width-specific P0 model drawing references',()=>{
 for(const d of [BW096_DRAWING,BW156_DRAWING]){
  const f=fixture(d.id);
  it(d.model+' native plan and export preserves registered H950 and nominal H800; exact leg pitch and deck separate',async()=>{
   const x=doc(f),before=JSON.stringify(x);
   expect(bwWidthDrawingReference(f,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(true);
   const marks=bwWidthPlanMarks(0,0,d.width,d.depth);close(marks.backguard.height,60);close(marks.flatDeck.height,530);
   const plan=buildPlanSvg(x);expect(plan).toContain('fixture-bw-width-backguard-reference');expect(plan).toContain('data-bw-width-leg-pitch-x-mm="'+d.legPitchX+'"');
   expect(await fixturesCsvBlob(x).text()).toContain('公称天面D540／平坦D530参考');
   expect(await dxfBlob(x).text()).toContain('BW_WIDTH_LEG_PITCH_X_MM='+d.legPitchX);
   const svg=buildEquipmentDrawingSvg(x,f.id),root=parseSvg(svg),m=meta(root),den=attr(root,'data-scale-denominator');
   expect(m.registeredDimensionsMm).toEqual({width:d.width,depth:600,height:950});
   expect(m.manufacturerNominalDimensionsMm).toEqual({width:d.width,depth:600,height:800});
   expect(m.reference.nearSha256).toBe(d.sha);expect(m.bwWidthVariantReference).toMatchObject({legPitchXMm:d.legPitchX,legPitchYMm:495,topSupport:'unverified',installation:'unverified'});
   const front=view(root,'front'),right=view(root,'right'),top=view(root,'top');
   const legs=find(front,'equipment-reference-bw-width-leg-width-datum');expect(legs).toHaveLength(4);
   close((attr(legs[1]!,'x1')-attr(legs[0]!,'x1'))*den,38);
   close((attr(legs[2]!,'x1')-attr(legs[0]!,'x1'))*den,d.legPitchX);
   const side=find(right,'equipment-reference-bw-width-leg-width-datum');close((attr(side[2]!,'x1')-attr(side[0]!,'x1'))*den,495);
   close(attr(find(top,'equipment-reference-bw-width-flat-deck')[0]!,'height')*den,530);
   expect(buildEquipmentDrawingDxf(x,f.id)).toContain('BW_WIDTH_MODEL_FLAT_D_MM=530');
   expect(()=>splitEquipmentDrawingForPdf(svg)).not.toThrow();expect(JSON.stringify(x)).toBe(before);
  });
  it(d.model+' rejects changed width/height/shape/wrong assignment, retains generic envelope only',async()=>{
   for(const edit of [{width:f.width+.0001},{height:.8},{assetPresetId:'maruzen-bw126-bg950'},{shapeKey:'worktable-backguard-shelf-open'},{fixtureTypeId:'unknown'},{placementMode:'surface'}]){
    const g={...f,...edit} as Fixture,x=doc(g);x.fixtures=[g];
    expect(bwWidthDrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);
    expect(buildPlanSvg(x)).not.toContain('fixture-bw-width-backguard-reference');
    expect(await fixturesCsvBlob(x).text()).not.toContain('公称天面D540／平坦D530参考');
    expect(await dxfBlob(x).text()).not.toContain('BW_WIDTH_LEG_PITCH_X_MM=');
    const root=parseSvg(buildEquipmentDrawingSvg(x,g.id));expect(find(root,'equipment-registered-envelope')).toHaveLength(3);expect(find(root,'equipment-reference-lines')).toHaveLength(0);
   }
   const asset=builtinAssetForPreset(d.id,'near',d.revision)!;expect(asset).not.toBeNull();
   const g={...f,fixtureTypeId:'type'},type={...fixtureTypeFromFixture(g),id:'type',assetModelId:asset.id};
   expect(bwWidthDrawingReference(g,[type],[g.levelId],[asset])?.valid).toBe(true);
   expect(bwWidthDrawingReference(g,[type],[g.levelId],[{...asset,byteLength:asset.byteLength+1}])?.valid).toBe(false);
   expect(inspectFixtureModelReference(g,{fixtures:[g],fixtureTypes:[type],assets:[asset]})).toMatchObject({referenceConditionsMatch:true,backguardHeightReference:true});
  });
 }
 const rt=fixture(RT150_DRAWING.id);
 it('RT150 explicit refrigerator branch renders closed body +26, 2 doors, and source foot centers, never RTS or HRF marks',async()=>{
  const x=doc(rt),r=strictRefrigerationDrawingReference(rt,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)!;
  expect(r.valid).toBe(true);expect(r.details).toBe(RT150_DRAWING);
  const marks=refrigerationPlanMarks(0,0,1500,626,r.details);close(marks.body.height,600);close(marks.frontStrip.height,26);
  expect(buildPlanSvg(x)).toContain('data-refrigeration-closed-d-mm="626"');
  expect(await fixturesCsvBlob(x).text()).toContain('公称本体D600＋前方参考突起26＝閉時登録参考D626');
  expect(await dxfBlob(x).text()).toContain('REFRIGERATION_CLOSED_D_MM=626');
  const svg=buildEquipmentDrawingSvg(x,rt.id),root=parseSvg(svg),m=meta(root),den=attr(root,'data-scale-denominator');
  expect(m.reference.nearSha256).toBe(RT150_DRAWING.sha);expect(m.registeredDimensionsMm).toEqual({width:1500,depth:626,height:800});expect(m.manufacturerNominalDimensionsMm).toEqual({width:1500,depth:600,height:800});
  const front=view(root,'front'),right=view(root,'right');
  const doors=find(front,'equipment-reference-rt150-source-door');expect(doors).toHaveLength(2);close(attr(doors[0]!,'width')*den,570);close(attr(doors[0]!,'height')*den,623);
  const feet=find(front,'equipment-reference-rt150-source-foot-center');close((attr(feet[1]!,'x1')-attr(feet[0]!,'x1'))*den,1120);
  const side=find(right,'equipment-reference-rt150-source-foot-center');close((attr(side[1]!,'x1')-attr(side[0]!,'x1'))*den,423);
  expect(svg).not.toContain('equipment-reference-rts90-source-width-datum');expect(svg).not.toContain('equipment-reference-hrf120-source-door');
  expect(buildEquipmentDrawingDxf(x,rt.id)).toContain('SOURCE CLOSED DOORS 570 X 623');expect(()=>splitEquipmentDrawingForPdf(svg)).not.toThrow();
 });
 it('rejects RT150 nominal D600 and old reference/shape spoofs, keeps BW126 and other refrigeration legacy semantics',()=>{
  for(const g of [{...rt,depth:.6},{...rt,assetPresetId:'hoshizaki-rts90std-front459'},{...rt,shapeKey:'fridge-four-door-split-freezer-closed'} as Fixture]){
   const x=doc(g);x.fixtures=[g];expect(strictRefrigerationDrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);
   expect(buildPlanSvg(x)).not.toContain('fixture-refrigeration-body-reference');
   const root=parseSvg(buildEquipmentDrawingSvg(x,g.id));expect(find(root,'equipment-reference-lines')).toHaveLength(0);
  }
  const legacy=fixture('maruzen-bw126-bg950'),legacySvg=buildEquipmentDrawingSvg(doc(legacy),legacy.id);
  expect(legacySvg).toContain('equipment-reference-bw126-backguard');expect(legacySvg).not.toContain('equipment-reference-bw-width-backguard');expect(bwWidthDrawingReference(legacy)).toBeNull();
  const asset=builtinAssetForPreset(RT150_DRAWING.id,'near',RT150_DRAWING.revision)!;expect(asset).not.toBeNull();
  const g={...rt,fixtureTypeId:'type'},type={...fixtureTypeFromFixture(g),id:'type',assetModelId:asset.id};
  expect(inspectFixtureModelReference(g,{fixtures:[g],fixtureTypes:[type],assets:[asset]})?.referenceConditionsMatch).toBe(true);
 });
});
