import {describe,it,expect} from 'vitest';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import type {FloorplanDocument,Fixture} from '../types';
import {SAR_ES90_TRIAL as C} from './sarEs90TrialDescriptor';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from './builtinAssets';
import {authenticateVerifiedNativeAsset} from './verifiedImportRegistry';
import {fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable} from './fixturePlacement';
import {summarizeManufacturerReferenceBudget,manufacturerReferencePriceAudit} from './manufacturerReferenceBudget';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {parseSvg} from './svgCanvasRenderer';
import {inspectFixtureModelReference} from './fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests} from '../components/ThreePreview';
import {assertSarEs90TrialRoles} from './sarEs90TrialRoles';
import baseText from '../../assets/samples/mini-super-rcs612n-bagging-trial.json?raw';
import trialText from '../../assets/samples/mini-super-sar-es90fu-island-trial.json?raw';
const oldId='mini-super-rcs612n-bagging-trial',trialId=C.layoutExample;
async function load(id:string):Promise<FloorplanDocument>{let d:FloorplanDocument|undefined;expect(await loadBusinessSample(id,false,raw=>{d=parseDocument(raw)??undefined;return !!d;})).toBe(true);return d!;}
const targets=(d:FloorplanDocument)=>d.fixtures.filter(f=>f.assetPresetId===C.presetId);
describe('SAR-ES90FU independent source-exact trial, visual HOLD',()=>{
 it('old26 and existing63/9/8/5 exact; new65, never fills original deli reservation',async()=>{
  const base=JSON.parse(baseText),trial=JSON.parse(trialText);
  expect(BUSINESS_SAMPLE_CHOICES).toHaveLength(27);expect(BUSINESS_SAMPLE_CHOICES[26]).toMatchObject({id:trialId,fixtureCount:65,gapCount:9});
  for(const k of ['footprintMm','entryMm','ceilingHeightMm','gaps','routes','zones'])expect(trial[k]).toEqual(base[k]);
  expect(trial.fixtures.slice(0,63)).toEqual(base.fixtures);expect(trial.fixtures.slice(63).map((x:{rectMm:number[]})=>x.rectMm)).toEqual([[15000,6265,870,870],[16000,6265,870,870]]);
  const a=await load(oldId),b=await load(trialId),pair=targets(b);
  expect([a.fixtures.length,b.fixtures.length]).toEqual([63,65]);
  expect(pair.map(x=>[x.x,x.y,x.width,x.depth,x.height,x.rotation])).toEqual([[15,6.265,.87,.87,.83,0],[16,6.265,.87,.87,.83,0]]);
  for(const x of a.fixtures){const k=x.id.slice(('fixture-'+oldId+'-').length),g=b.fixtures.find(z=>z.id==='fixture-'+trialId+'-'+k)!;const clean=(z:Fixture,id:string)=>({...z,id:'',fixtureTypeId:'',supportFixtureId:z.supportFixtureId?.replace('fixture-'+id+'-','')});expect(clean(g,trialId)).toEqual(clean(x,oldId));}
  expect(b.project.planningReference?.gaps).toEqual(a.project.planningReference?.gaps);
  expect(b.project.planningReference?.gaps.find(g=>g.key==='deli')?.rectMm).toEqual([400,4050,4200,1000]);
  for(const f of pair){expect(f).toMatchObject({assetPresetId:C.presetId,shapeKey:C.shapeKey,model:C.model,placementMode:'floor',manufacturer:C.maker,sourceUrl:C.sourceUrl});expect(f.supportFixtureId).toBeUndefined();expect(b.fixtureTypes.find(t=>t.id===f.fixtureTypeId)?.assetModelId).toBe(builtinAssetForPreset(C.presetId,'near',C.revision)!.id);}
 });
 it('two new source known prices separately, previous budget lines exact, no support',async()=>{
  const a=await load(oldId),b=await load(trialId),pair=targets(b);
  const R=(d:FloorplanDocument)=>summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id)),ra=R(a),rb=R(b);
  expect(rb.pricedFixtureCount-ra.pricedFixtureCount).toBe(2);expect(rb.unconfirmedPriceCount).toBe(ra.unconfirmedPriceCount);expect((rb.subtotalExTaxYen??0)-(ra.subtotalExTaxYen??0)).toBe(1834000);
  expect(rb.lines.filter(x=>x.reference.presetId!==C.presetId)).toEqual(ra.lines);
  expect(rb.lines.find(x=>x.reference.presetId===C.presetId)).toMatchObject({quantity:2,subtotalExTaxYen:1834000,reference:{unitPriceExTaxYen:917000,checkedDateJst:'2026-12-26'}});
  for(const x of pair){expect(x.unitCostYen).not.toBe(917000);expect(x.unitCostYen).not.toBe(873000);expect(fixtureSupportPlane(x)).toBeNull();expect(isSurfacePlaceable({...x,placementMode:'surface'})).toBe(false);expect(isValidFixtureSupport([x,a.fixtures[0]],x,a.fixtures[0])).toBe(false);expect(isValidFixtureSupport([x,a.fixtures[0]],a.fixtures[0],x)).toBe(false);expect(manufacturerReferencePriceAudit({...x,width:.870001}).status).toBe('identity-dimensions-unconfirmed');}
 });
 it('both exact static envelope equipment SVG/DXF, no document or false conformity claim',async()=>{
  const d=await load(trialId),before=JSON.stringify(d);
  for(const f of targets(d)){const svg=parseSvg(buildEquipmentDrawingSvg(d,f.id)),meta=JSON.parse(svg.children.find(n=>n.name==='metadata')!.children[0]!.text);expect(meta.registeredDimensionsMm).toEqual({width:870,depth:870,height:830});expect(svg.attributes['data-conformity']).toBe('not-certified');
  const dxf=buildEquipmentDrawingDxf(d,f.id);for(const s of ['REGISTERED_W_MM=870','REGISTERED_D_MM=870','REGISTERED_H_MM=830','CONFORMITY=NOT_CERTIFIED'])expect(dxf).toContain(s);}
  expect(JSON.stringify(d)).toBe(before);
 });
 it('exact status and Near authenticated actual import; no wrong identity, Mid/Far/fast bypass or material change',async()=>{
  const d=await load(trialId),f=targets(d)[0],type=d.fixtureTypes.find(t=>t.id===f.fixtureTypeId)!;
  const state={fixtures:d.fixtures,fixtureTypes:d.fixtureTypes,assets:d.assets};expect(inspectFixtureModelReference(f,state)).toMatchObject({dimensionStatus:'exact',registrationStatus:'matched',trialVisualHold:true,referenceConditionsMatch:false});
  for(const lod of ['near','mid','far'] as const){const a=builtinAssetForPreset(C.presetId,lod,C.revision)!,man=builtinManifestForPreset(C.presetId,lod,C.revision)!;
   const blob=await getBuiltinAssetBlob(a.storageKey),buf=await blob!.arrayBuffer();expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(man.sha256);
   const source=await parseImportedGltfBuffer(buf);expect(()=>assertSarEs90TrialRoles(C,source,lod)).not.toThrow();
   if(lod==='near'){
    const result=createImportedFixtureRoot(source,f,type,a,d.project,d.levels,d.fixtures,[],1);expect(result.userData).toMatchObject({importedAssetVerifiedSha256:man.sha256,importedAssetScalePolicy:'manufacturer-envelope-native',importedAssetRenderedTriangleCount:2532});
    for(const bad of [{...f,width:.870001},{...f,assetPresetId:'panasonic-sar-es120fu-open-glass'},{...f,shapeKey:undefined},{...f,manufacturer:'wrong'},{...f,model:'SAR-ES120FU'},{...f,sourceUrl:'wrong'},{...f,supportFixtureId:'x'},{...f,hostWallSide:1 as const},{...f,levelId:'other'}, {...f,placementMode:'surface' as const}])expect(()=>createImportedFixtureRoot(source,bad as Fixture,type,a,d.project,d.levels,[bad as Fixture],[],1)).toThrow('SAR-ES90FU');
    for(const list of [d.fixtures.filter(x=>x.id!==f.id),[...d.fixtures,{...f}],[...d.fixtures,{...f,id:'child',supportFixtureId:f.id}]])expect(()=>createImportedFixtureRoot(source,f,type,a,d.project,d.levels,list,[],1)).toThrow('SAR-ES90FU');
   }else expect(()=>createImportedFixtureRoot(source,f,{...type,assetModelId:a.id},a,d.project,d.levels,d.fixtures,[],1)).toThrow('SAR-ES90FU');
  }
  expect(fastBuiltinFixtureImportRequests(d.fixtures,d.fixtureTypes,d.assets,f.levelId).some(q=>q.fixture.id===f.id)).toBe(false);
 });
});
