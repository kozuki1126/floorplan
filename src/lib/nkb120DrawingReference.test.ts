import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference} from './fixtureModelStatus';
import {makeDocument} from './storage';
import {NKB120_DRAWING,nkb120DrawingReference,nkb120ReferenceMetadata,nkb120PlanMarks} from './nkb120DrawingReference';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {equipmentScheduleEntries} from './equipmentSchedule';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {convertEquipmentDxfToDimensionObjects} from './fixtureDrawingDxfDimension';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
const f=():Fixture=>({...createFixtureFromPreset(findAssetPreset(NKB120_DRAWING.id)!,3,2),id:'nkb120-qa',rotation:0,phase:'new'});
const doc=(fixture:Fixture)=>makeDocument(createDefaultProject('retail'),[],[fixture],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
describe('NKB-120 closed static back-open display reference only',()=>{
 it('strict original native registry, source envelope and independent estimated details',async()=>{
  const fixture=f(),d=doc(fixture),before=JSON.stringify(d);
  expect(verifiedNativeManifestForPreset(NKB120_DRAWING.id,'near','0.1.1')).toMatchObject({sha256:NKB120_DRAWING.sha,byteLength:63396,dimensionsMm:{width:1200,depth:600,height:1500},placementMode:'floor'});
  const ref=nkb120DrawingReference(fixture,d.fixtureTypes,d.levels.map(l=>l.id),d.assets);expect(ref?.valid).toBe(true);
  expect(nkb120ReferenceMetadata(ref)).toMatchObject({NKB120_NOMINAL_W_MM:'1200',NKB120_NOMINAL_D_MM:'600',NKB120_COUNTER_FL_MM:'600',NKB120_UPPER_REAR:'OPEN',NKB120_TRAY_COUNT:'2',NKB120_TRAY_D_MM:'320',NKB120_TRAY_FL_ESTIMATE_MM:'1000,1400',NKB120_MFR_LOAD_KG_PER_TIER:'30',NKB120_LOAD:'UNVERIFIED',NKB120_SUPPORT:'EXCLUDED_REFERENCE_ONLY'});
  const plan=nkb120PlanMarks(600,300,1200,600);expect(plan.tray).toEqual({x:40,y:expect.closeTo(220,9),width:1120,height:320});expect(plan.posts.every(p=>p.y>540)).toBe(true);expect(plan.tracks.every(p=>p.y<60)).toBe(true);
  const fit=buildPlanSvg(d,{drawingScaleMode:'fit'});expect(fit).toContain('fixture-nkb120-tray-projection');expect(fit).toContain('data-nkb120-tray-d-mm="320"');
  expect(await fixturesCsvBlob(d).text()).toContain('1段30kgメーカー値のみ');expect(await dxfBlob(d).text()).toContain('NKB120_LOAD=UNVERIFIED');expect(equipmentScheduleEntries(d)[0]!.lines[5]).toContain('荷重');
  const svg=buildEquipmentDrawingSvg(d,fixture.id),root=parseSvg(svg),m=meta(root);expect(m.manufacturerNominalDimensionsMm).toEqual({width:1200,depth:600,height:1500});expect(m.registeredDimensionsMm).toEqual(m.manufacturerNominalDimensionsMm);expect(m.conformityClaim).toBe('not-certified');expect(m.nkb120Reference).toMatchObject({valid:true,counterFlMm:600,upperRear:'open',trayDepthMm:320,trayFloorFlEstimateMm:[1000,1400],manufacturerLoadKgPerTier:30,load:'unverified',manufacturerPrice:'quote-required'});expect(find(root,'equipment-reference-nkb120-tray')).toHaveLength(5);expect(find(root,'equipment-reference-nkb120-sliding-door')).toHaveLength(6);expect(find(root,'equipment-dimension-label').map(x=>x.children[0]?.text)).toEqual(['W 1200','H 1500','D 600']);
  expect(splitEquipmentDrawingForPdf(svg).shapes.length).toBeGreaterThan(20);const eq=buildEquipmentDrawingDxf(d,fixture.id);expect(eq).toContain('NKB120_TRAY_D_MM=320');expect(convertEquipmentDxfToDimensionObjects(eq)).toContain('DIMENSION');expect(JSON.stringify(d)).toBe(before);
 });
 it('edited dimensions, fabricated SKU or unsupported placement retain truthful envelope only',()=>{
  for(const e of [{width:1.5},{depth:.7},{width:1.2001},{model:'NKB-150'},{manufacturer:'other'},{sourceUrl:'https://example.com'},{placementMode:'surface'},{supportFixtureId:''},{fixtureTypeId:'missing'}]as Partial<Fixture>[]){
   const q={...f(),...e},d=doc(q);d.fixtures=[q];expect(nkb120DrawingReference(q,d.fixtureTypes,d.levels.map(l=>l.id),d.assets)?.valid).toBe(false);
   expect(buildPlanSvg(d,{drawingScaleMode:'fit'})).not.toContain('fixture-nkb120-tray-projection');const root=parseSvg(buildEquipmentDrawingSvg(d,q.id));expect(meta(root).status).toBe('registered-envelope-only');expect(meta(root).nkb120Reference.valid).toBe(false);expect(find(root,'equipment-reference-nkb120-tray')).toHaveLength(0);
   expect(nkb120ReferenceMetadata({valid:false})).not.toHaveProperty('NKB120_TRAY_D_MM');
  }
 });
 it('Inspector original reference identity, placement and exact dimensions required, not load or support approval',()=>{
  const asset=builtinAssetForPreset(NKB120_DRAWING.id)!;const fixture={...f(),fixtureTypeId:'nkb-type'};
  const state={fixtures:[fixture],fixtureTypes:[{...fixtureTypeFromFixture(fixture),id:'nkb-type',assetModelId:asset.id}],assets:[asset]};const before=JSON.stringify(state);
  const status=inspectFixtureModelReference(fixture,state)!;expect(status.referenceConditionsMatch).toBe(true);expect(status.rows.map(x=>x.deltaMm)).toEqual([0,0,0]);expect(status.referenceNote).toContain('メーカー棚30kg/段資料値のみ');expect(status.referenceNote).toContain('施工未認証');
  for(const changed of [{...fixture,width:1.2001},{...fixture,model:'NKB-150'},{...fixture,placementMode:'surface' as const}])expect(inspectFixtureModelReference(changed,state)?.referenceConditionsMatch).toBe(false);
  expect(inspectFixtureModelReference(fixture,{...state,assets:[{...asset,byteLength:asset.byteLength+1}]})?.referenceConditionsMatch).toBe(false);expect(JSON.stringify(state)).toBe(before);
 });
});
