/** Disposable RCS612N example: not adopted; exact actual app contract tests. */
import {describe,it,expect} from 'vitest';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import type {FloorplanDocument,Fixture} from '../types';
import {RCS612N_TRIAL as C} from './rcs612nTrialDescriptor';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from './builtinAssets';
import {authenticateVerifiedNativeAsset} from './verifiedImportRegistry';
import {fixtureSupportPlane,isValidFixtureSupport,isSurfacePlaceable} from './fixturePlacement';
import {summarizeManufacturerReferenceBudget} from './manufacturerReferenceBudget';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {parseSvg} from './svgCanvasRenderer';
import {inspectFixtureModelReference,summarizeFixtureModelReference} from './fixtureModelStatus';
import {createImportedFixtureRoot,parseImportedGltfBuffer,fastBuiltinFixtureImportRequests} from '../components/ThreePreview';
import {assertOpaqueTrialRoles} from './rcs612nTrialRoles';
import baseText from '../../assets/samples/mini-super-mpr3-receiving-trial.json?raw';
import trialText from '../../assets/samples/mini-super-rcs612n-bagging-trial.json?raw';
const oldId='mini-super-mpr3-receiving-trial',trialId='mini-super-rcs612n-bagging-trial';
async function load(id:string):Promise<FloorplanDocument>{let d:FloorplanDocument|undefined;expect(await loadBusinessSample(id,false,raw=>{d=parseDocument(raw)??undefined;return !!d;})).toBe(true);return d!;}
const target=(d:FloorplanDocument)=>d.fixtures.find(f=>f.assetPresetId===C.presetId)!;
describe('RCS612N isolated ordinary app tests',()=>{
 it('all old25, old61 fixtures and gap/route/zone preserved; only two added',async()=>{
  const base=JSON.parse(baseText),trial=JSON.parse(trialText);
  expect(BUSINESS_SAMPLE_CHOICES).toHaveLength(27);expect(BUSINESS_SAMPLE_CHOICES[25]).toMatchObject({id:trialId,fixtureCount:63,gapCount:9});
  for(const k of ['footprintMm','entryMm','ceilingHeightMm','gaps','routes','zones'])expect(trial[k]).toEqual(base[k]);
  expect(trial.fixtures.slice(0,61)).toEqual(base.fixtures);expect(trial.fixtures.slice(61).map((x:any)=>x.rectMm)).toEqual([[3100,18075,1825,600],[5275,18075,1825,600]]);
  const a=await load(oldId),b=await load(trialId),f=target(b);
  expect([a.fixtures.length,b.fixtures.length]).toEqual([61,63]);expect([f.x,f.y,f.width,f.depth,f.height,f.rotation]).toEqual([3.1,18.075,1.825,.6,1.2,0]);
  expect(f).toMatchObject({assetPresetId:C.presetId,shapeKey:C.shapeKey,model:'RCS-612N',placementMode:'floor',manufacturer:C.maker,sourceUrl:C.sourceUrl});
  expect(f.supportFixtureId).toBeUndefined();expect(b.fixtures.some(z=>z.supportFixtureId===f.id)).toBe(false);
  for(const x of a.fixtures){const k=x.id.slice(('fixture-'+oldId+'-').length),g=b.fixtures.find(z=>z.id==='fixture-'+trialId+'-'+k)!;const clean=(z:Fixture,id:string)=>({...z,id:'',fixtureTypeId:'',supportFixtureId:z.supportFixtureId?.replace('fixture-'+id+'-','')});expect(clean(g,trialId)).toEqual(clean(x,oldId));}
  expect(b.project.planningReference?.gaps).toEqual(a.project.planningReference?.gaps);
  expect(b.fixtureTypes.find(t=>t.id===f.fixtureTypeId)?.assetModelId).toBe(builtinAssetForPreset(C.presetId,'near',C.revision)!.id);
  expect(parseDocument(JSON.stringify(b))!.fixtures.find(x=>x.id===f.id)).toEqual(f);
 });
 it('manufacturer price stays unknown, old subtotal/lines unchanged; no support',async()=>{
  const a=await load(oldId),b=await load(trialId),pair=b.fixtures.filter(x=>x.assetPresetId===C.presetId);
  expect(pair.map(x=>[x.x,x.y,x.width,x.depth,x.height,x.rotation])).toEqual([[3.1,18.075,1.825,.6,1.2,0],[5.275,18.075,1.825,.6,1.2,0]]);
  const R=(d:FloorplanDocument)=>summarizeManufacturerReferenceBudget(d.fixtures,d.levels.map(l=>l.id)),ra=R(a),rb=R(b);
  expect(rb.pricedFixtureCount).toBe(ra.pricedFixtureCount);expect(rb.unconfirmedPriceCount-ra.unconfirmedPriceCount).toBe(2);expect(rb.subtotalExTaxYen).toBe(ra.subtotalExTaxYen);expect(rb.lines).toEqual(ra.lines);
  expect(C.referencePriceExTaxYen).toBeNull();expect(C.retailerPriceTaxInc.offer).toBe(163918);
  const ordinary=a.fixtures[0];for(const x of pair){expect([225060,163918]).not.toContain(x.unitCostYen);expect(fixtureSupportPlane(x)).toBeNull();expect(isSurfacePlaceable({...x,placementMode:'surface'})).toBe(false);expect(isValidFixtureSupport([x,ordinary],x,ordinary)).toBe(false);expect(isValidFixtureSupport([x,ordinary],ordinary,x)).toBe(false);}
 });
 it('registered closed envelope for ordinary generic equipment SVG/DXF, no document writes',async()=>{
  const d=await load(trialId),f=target(d),before=JSON.stringify(d);
  const svg=parseSvg(buildEquipmentDrawingSvg(d,f.id)),meta=JSON.parse(svg.children.find(n=>n.name==='metadata')!.children[0]!.text);
  expect(meta.registeredDimensionsMm).toEqual({width:1825,depth:600,height:1200});expect(svg.attributes['data-conformity']).toBe('not-certified');
  const dxf=buildEquipmentDrawingDxf(d,f.id);expect(dxf).toContain('REGISTERED_W_MM=1825');expect(dxf).toContain('REGISTERED_D_MM=600');expect(dxf).toContain('REGISTERED_H_MM=1200');expect(dxf).toContain('CONFORMITY=NOT_CERTIFIED');expect(JSON.stringify(d)).toBe(before);
 });
 it('exact-only status stays visual HOLD',async()=>{
  const d=await load(trialId),f=target(d),state={fixtures:d.fixtures,fixtureTypes:d.fixtureTypes,assets:d.assets};
  const ok=inspectFixtureModelReference(f,state)!;expect(ok).toMatchObject({dimensionStatus:'exact',registrationStatus:'matched',trialVisualHold:true,referenceConditionsMatch:false});expect(ok.headline).toContain('視覚HOLD');expect(summarizeFixtureModelReference(ok).attention).toBe(true);
  for(const bad of [{...f,height:1.200000001},{...f,manufacturer:'other'},{...f,model:'RCS-612N other'},{...f,sourceUrl:'https://example.invalid/'},{...f,hostWallSide:1 as const},{...f,supportFixtureId:'x'}]){
   const r=inspectFixtureModelReference(bad,state)!;expect(r.registrationStatus).toBe('invalid');expect(r.referenceConditionsMatch).toBe(false);
  }
  for(const list of [state.fixtures.filter(x=>x.id!==f.id),[...state.fixtures,{...f}]]){const r=inspectFixtureModelReference(f,{...state,fixtures:list})!;expect(r.registrationStatus).toBe('invalid');expect(r.placementStatus).toBe('unconfirmed');expect(r.referenceConditionsMatch).toBe(false);expect(summarizeFixtureModelReference(r).attention).toBe(true);}
  for(const id of ['', ' ']){const bad={...f,id};expect(inspectFixtureModelReference(bad,{...state,fixtures:[bad]})!.registrationStatus).toBe('invalid');}
  const a=d.assets.find(x=>x.id===d.fixtureTypes.find(t=>t.id===f.fixtureTypeId)?.assetModelId)!;
  for(const bad of [{...a,mimeType:'image/png' as const},{...a,byteLength:a.byteLength+1}])expect(inspectFixtureModelReference(f,{...state,assets:state.assets.map(x=>x.id===a.id?bad:x)})!.registrationStatus).toBe('invalid');
 });
 it('actual authenticated Near SHA and role; Mid/Far raw only and no Fast native claim',async()=>{
  const d=await load(trialId),f=target(d),type=d.fixtureTypes.find(t=>t.id===f.fixtureTypeId)!;
  for(const lod of ['near','mid','far'] as const){
   const a=builtinAssetForPreset(C.presetId,lod,C.revision)!,man=builtinManifestForPreset(C.presetId,lod,C.revision)!;
   const blob=await getBuiltinAssetBlob(a.storageKey),buf=await blob!.arrayBuffer();expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(man.sha256);
   const source=await parseImportedGltfBuffer(buf);expect(()=>assertOpaqueTrialRoles(C,source,lod)).not.toThrow();
   if(lod==='near'){
    const r=createImportedFixtureRoot(source,f,type,a,d.project,d.levels,d.fixtures,[],1);expect(r.userData.importedAssetVerifiedSha256).toBe(man.sha256);expect(r.userData.importedAssetScalePolicy).toBe('manufacturer-envelope-native');expect(r.userData.importedAssetRenderedTriangleCount).toBe(2828);
    for(const bad of [{...a,mimeType:'image/png' as const},{...a,byteLength:a.byteLength+1}])expect(()=>createImportedFixtureRoot(source,f,type,bad,d.project,d.levels,d.fixtures,[],1)).toThrow('RCS612N');
    for(const bad of [{...f,height:1.200000001},{...f,assetPresetId:undefined},{...f,shapeKey:undefined},{...f,manufacturer:'wrong'},{...f,model:'wrong'},{...f,sourceUrl:'wrong'},{...f,supportFixtureId:'x'},{...f,hostWallSide:1 as const},{...f,levelId:'other'}])expect(()=>createImportedFixtureRoot(source,bad as Fixture,type,a,d.project,d.levels,[bad as Fixture],[],1)).toThrow('RCS612N');
    expect(()=>createImportedFixtureRoot(source,f,type,a,d.project,d.levels,[...d.fixtures,{...f,id:'child',supportFixtureId:f.id}],[],1)).toThrow('RCS612N');
    for(const list of [d.fixtures.filter(x=>x.id!==f.id),[...d.fixtures,{...f}]])expect(()=>createImportedFixtureRoot(source,f,type,a,d.project,d.levels,list,[],1)).toThrow('RCS612N');
    for(const id of ['', ' ']){const bad={...f,id};expect(()=>createImportedFixtureRoot(source,bad,type,a,d.project,d.levels,[bad],[],1)).toThrow('RCS612N');}
   }else expect(()=>createImportedFixtureRoot(source,f,{...type,assetModelId:a.id},a,d.project,d.levels,d.fixtures,[],1)).toThrow('RCS612N');
  }
  expect(fastBuiltinFixtureImportRequests(d.fixtures,d.fixtureTypes,d.assets,f.levelId).some(q=>q.fixture.id===f.id)).toBe(false);
 });
});
