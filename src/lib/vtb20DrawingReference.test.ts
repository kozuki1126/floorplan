import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {VTB20_DRAWING,vtb20DrawingReference,vtb20ReferenceMetadata,vtb20PlanMarks} from './vtb20DrawingReference';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {equipmentScheduleEntries} from './equipmentSchedule';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {convertEquipmentDxfToDimensionObjects} from './fixtureDrawingDxfDimension';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
const f=():Fixture=>({...createFixtureFromPreset(findAssetPreset(VTB20_DRAWING.id)!,3,2),id:'vtb20-qa',rotation:0,phase:'new'});
const doc=(fixture:Fixture)=>makeDocument(createDefaultProject('retail'),[],[fixture],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
// Valid drawings require actual exact registry admission. These are integration tests,
// not mocks of manufacturer maximum or movement. Merge renderer/registry lane before running.
describe('VT-B20 estimated stationary reference, no operation or JIS certification',()=>{
 it('authenticates registered geometry and separates official nominal 300, front350 and estimated360',async()=>{
  const fixture=f(),d=doc(fixture),before=JSON.stringify(d);expect(verifiedNativeManifestForPreset(VTB20_DRAWING.id,'near','0.1.1')).toMatchObject({sha256:VTB20_DRAWING.sha,byteLength:125424,dimensionsMm:{width:600,depth:360,height:1600},placementMode:'floor'});const ref=vtb20DrawingReference(fixture,d.fixtureTypes,d.levels.map(l=>l.id),d.assets);expect(ref?.valid).toBe(true);expect(vtb20ReferenceMetadata(ref)).toMatchObject({VTB20_NOMINAL_D_MM:'300',VTB20_FRONT_ONLY_REFERENCE_D_MM:'350',VTB20_FRONT_PROJECTION_BRACKET_MM:'50',VTB20_REAR_PROJECTION_ESTIMATE_MM:'10',VTB20_ESTIMATED_D_MM:'360',VTB20_ACTUAL_OCCUPANCY:'UNVERIFIED',VTB20_DOOR_SWEEP:'UNVERIFIED',VTB20_PRICE_STATUS:'MANUFACTURER_UNVERIFIED'});
  const plan=vtb20PlanMarks(0,0,600,360);expect(plan.body.height).toBe(300);expect(plan.outlet.height).toBe(50);expect(plan.rear.height).toBe(10);
  const jis=buildPlanSvg(d),fit=buildPlanSvg(d,{drawingScaleMode:'fit'});
  expect(jis).toContain('data-scale-denominator="100"');expect(jis).not.toContain('fixture-vtb20-rear-estimate');expect(jis).toContain('data-vtb20-estimated-d-mm="360"');
  expect(fit).toContain('data-scale-mode="fit"');expect(fit).toContain('fixture-vtb20-rear-estimate');expect(fit).toContain('data-vtb20-estimated-d-mm="360"');expect(await fixturesCsvBlob(d).text()).toContain('後10推定');expect(await dxfBlob(d).text()).toContain('VTB20_ESTIMATED_D_MM=360');expect(equipmentScheduleEntries(d)[0]!.lines[5]).toContain('実機最大未確認');
  const svg=buildEquipmentDrawingSvg(d,fixture.id),root=parseSvg(svg),m=meta(root);expect(m.manufacturerNominalDimensionsMm).toEqual({width:600,depth:300,height:1600});expect(m.registeredDimensionsMm).toEqual({width:600,depth:360,height:1600});expect(m.dimensionScope).toBe('estimated-closed-reference-not-manufacturer-maximum');expect(m.conformityClaim).toBe('not-certified');expect(m.vtb20Reference).toMatchObject({valid:true,frontOnlyReferenceMm:[600,350,1600],rearProjectionEstimateMm:10,buttonCount:64,outputPockets:2,doorSweep:'unverified',manufacturerPrice:'unverified'});expect(find(root,'equipment-reference-vtb20-button')).toHaveLength(64);expect(find(root,'equipment-dimension-label').map(x=>x.children[0]?.text)).toEqual(['W 600','H 1600','D 360']);expect(splitEquipmentDrawingForPdf(svg).shapes.length).toBeGreaterThan(64);const eq=buildEquipmentDrawingDxf(d,fixture.id);expect(eq).toContain('VTB20_REAR_PROJECTION_ESTIMATE_MM=10');expect(convertEquipmentDxfToDimensionObjects(eq)).toContain('DIMENSION');expect(JSON.stringify(d)).toBe(before);
 });
 it('edited, nominal body-only, wrong SKU, support and unknown identity remain envelope-only, never source-specific drawings',()=>{
  for(const e of [{depth:.35},{depth:.3},{depth:.3601},{model:'VT-S20'},{manufacturer:'GLORY'},{sourceUrl:'https://example.com'},{placementMode:'surface'},{supportFixtureId:''},{fixtureTypeId:'missing'}]as Partial<Fixture>[]){const q={...f(),...e},d=doc(q);d.fixtures=[q];expect(vtb20DrawingReference(q,d.fixtureTypes,d.levels.map(l=>l.id),d.assets)?.valid).toBe(false);expect(buildPlanSvg(d,{drawingScaleMode:'fit'})).not.toContain('fixture-vtb20-rear-estimate');const root=parseSvg(buildEquipmentDrawingSvg(d,q.id));expect(meta(root).status).toBe('registered-envelope-only');expect(meta(root).vtb20Reference.valid).toBe(false);expect(find(root,'equipment-reference-vtb20-button')).toHaveLength(0);}
 });
});
