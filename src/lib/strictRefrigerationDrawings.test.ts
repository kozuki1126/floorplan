import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {fixtureTypeFromFixture} from '../data/architecture';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {strictRefrigerationDrawingReference,refrigerationPlanMarks,RTS90_DRAWING,HRF120_DRAWING} from './strictRefrigerationDrawingReference';
import {builtinAssetForPreset} from './builtinAssets';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {inspectFixtureModelReference} from './fixtureModelStatus';
const find=(node:SvgNode,role:string):SvgNode[]=>[...(node.attributes['data-role']===role?[node]:[]),...node.children.flatMap(child=>find(child,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const doc=(f:Fixture)=>makeDocument(createDefaultProject('retail'),[],[f],[]);
describe('strict refrigeration drawings',()=>{
 for(const d of [RTS90_DRAWING,HRF120_DRAWING]){
  const f:Fixture={...createFixtureFromPreset(findAssetPreset(d.id)!,3,2),id:d.id,rotation:37.125};
  it(d.model+' preserves closed occupied rectangle and separate local nominal depth/prefix',async()=>{
   const x=doc(f),before=JSON.stringify(x);
   const r=strictRefrigerationDrawingReference(f,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)!;
   expect(r.valid).toBe(true);const marks=refrigerationPlanMarks(0,0,d.width,d.depth,d);
   expect(marks.body.height).toBeCloseTo(d.bodyDepth,10);expect(marks.frontStrip.height).toBeCloseTo(d.projection,10);
   const plan=buildPlanSvg(x);
   expect(plan).toContain('fixture-refrigeration-body-reference');expect(plan).toContain('fixture-refrigeration-front-projection-reference');
   expect(plan).toContain('data-refrigeration-body-d-mm="'+d.bodyDepth+'"');
   expect(plan).toContain('data-refrigeration-closed-d-mm="'+d.depth+'"');
   expect(await fixturesCsvBlob(x).text()).toContain('公称本体D'+d.bodyDepth+'＋前方参考突起'+d.projection+'＝閉時登録参考D'+d.depth);
   expect(await dxfBlob(x).text()).toContain('REFRIGERATION_BODY_D_MM='+d.bodyDepth);
   expect(JSON.stringify(x)).toBe(before);
  });
  it(d.model+' refuses edited size, identity, placement, assignment and shape spoof details',async()=>{
   for (const edits of [{depth:d.bodyDepth/1000},{depth:f.depth+.0001},{manufacturer:'別メーカー'},{shapeKey:'fridge-counter'},{assetPresetId:'wrong'},{placementMode:'surface'},{phase:'demolish'},{hostWallId:'host'},{fixtureTypeId:'missing'}]){
    const g={...f,...edits} as Fixture;const x=doc(g); x.fixtures=[g]; // probe direct authored/spoofed state before storage normalization
    const ref=strictRefrigerationDrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)!;
    expect(ref.valid).toBe(false);
    const plan=buildPlanSvg(x);expect(plan,JSON.stringify(edits)).not.toContain('fixture-refrigeration-body-reference');expect(plan).not.toContain('data-refrigeration-body-d-mm=');
    expect(await fixturesCsvBlob(x).text()).not.toContain('公称本体D'+d.bodyDepth);
    expect(await dxfBlob(x).text()).not.toContain('REFRIGERATION_BODY_D_MM='+d.bodyDepth);
   }
  });
  it(d.model+' draws three physical envelopes and only nominal top/right references once exact native manifest is available',()=>{
   const x=doc(f),svg=buildEquipmentDrawingSvg(x,f.id),root=parseSvg(svg),m=meta(root);
   expect(root.attributes['data-reference-status']).toBe('fixed-envelope-match');
   expect(m.reference.nearSha256).toBe(d.sha);
   expect(m.manufacturerNominalDimensionsMm).toEqual({width:d.width,depth:d.bodyDepth,height:d.height});
   expect(m.registeredDimensionsMm).toEqual({width:d.width,depth:d.depth,height:d.height});
   expect(m.strictRefrigerationReference).toMatchObject({valid:true,topSupport:'unverified',installation:'unverified',frontReferenceProjectionMm:d.projection});
   expect(find(root,'equipment-registered-envelope')).toHaveLength(3);expect(find(root,'equipment-refrigeration-nominal-body')).toHaveLength(2);
   expect(buildEquipmentDrawingDxf(x,f.id)).toContain('REFRIGERATION_BODY_D_MM='+d.bodyDepth);
   expect(()=>splitEquipmentDrawingForPdf(svg)).not.toThrow();
   const g={...f,depth:f.depth+.0001},bad=doc(g),generic=parseSvg(buildEquipmentDrawingSvg(bad,g.id));
   expect(meta(generic).manufacturerNominalDimensionsMm).toBeNull();expect(find(generic,'equipment-refrigeration-nominal-body')).toHaveLength(0);
   expect(buildEquipmentDrawingDxf(bad,g.id)).not.toContain('REFRIGERATION_BODY_D_MM=');
  });
  it(d.model+' accepts exact builtin registration but never foreign assignment',()=>{
   const asset=builtinAssetForPreset(d.id,'near',d.revision)!;expect(asset).not.toBeNull();
   const g={...f,fixtureTypeId:'type'},type={...fixtureTypeFromFixture(g),id:'type',assetModelId:asset.id};
   const state={fixtures:[g],fixtureTypes:[type],assets:[asset]};
   expect(strictRefrigerationDrawingReference(g,[type],[g.levelId],[asset])?.valid).toBe(true);
   const status=inspectFixtureModelReference(g,state)!;expect(status.referenceConditionsMatch).toBe(true);expect(status.referenceNote).toContain('閉時登録参考D'+d.depth);
   expect(inspectFixtureModelReference({...g,depth:g.depth+.0001},state)?.referenceConditionsMatch).toBe(false);
   expect(strictRefrigerationDrawingReference(g,[type],[g.levelId],[{...asset,byteLength:asset.byteLength+1}])?.valid).toBe(false);
  });
 }
});
