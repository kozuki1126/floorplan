import {describe,it,expect,vi} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {MPR3_DRAWING,mpr3DrawingReference,mpr3ReferenceMetadata,mpr3PlanMarks} from './mpr3DrawingReference';
import {fixtureSupportPlane,mpr3Nominal} from './fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from './builtinAssets';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {fixtureSpecificationAudit,fixtureSpecificationAuditCsvBlob} from './fixtureSpecificationAudit';
import {manufacturerReferencePriceAudit} from './manufacturerReferenceBudget';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import priorText from '../../assets/samples/business-samples-linked.json?raw';
import sampleText from '../../assets/samples/mini-super-mpr3-receiving-trial.json?raw';
const f=():Fixture=>({...createFixtureFromPreset(findAssetPreset(MPR3_DRAWING.id)!,3,2),id:'mpr3-test',rotation:37.125,phase:'new'});
const doc=(fixture:Fixture)=>makeDocument(createDefaultProject('retail'),[],[fixture],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const n=(a:SvgNode,k:string)=>Number(a.attributes[k]);
describe('MPR-3 C-type source-specific static cage reference',()=>{
 it('authenticates exact separate Near/Mid revision and byte-exact retained Far; no alias',async()=>{
  for(const [lod,rev,bytes,sha] of [['near','0.1.1',216688,MPR3_DRAWING.sha],['mid','0.1.1',96352,'582488d8d0190dcbc7b8fff46ea023ba5e145d378b4737a53e9bb5a6a3c679f0'],['far','0.1.0',31300,'d12a36b395dc418b1b22bf6a35d9c2a78db3f6db9942fb0b611fd52e184d5885']] as const){
   const m=verifiedNativeManifestForPreset(MPR3_DRAWING.id,lod,rev);expect(m).toMatchObject({revision:rev,byteLength:bytes,sha256:sha,dimensionsMm:{width:857,depth:656,height:1700},placementMode:'floor'});
   expect(verifiedNativeManifestForPreset(MPR3_DRAWING.id,lod,rev==='0.1.0'?'0.1.1':'0.1.0')).toBeNull();
   if(lod!=='mid'){expect(builtinManifestForPreset(MPR3_DRAWING.id,lod,rev)?.sha256).toBe(sha);const a=builtinAssetForPreset(MPR3_DRAWING.id,lod,rev)!;expect((await getBuiltinAssetBlob(a.storageKey))?.size).toBe(bytes);}
  }
 });
 it('exact registered outer, separate catalog and retailer dimensions, fixed bar/grid and unknown price; A3/DXF/CSV native geometry',async()=>{
  const fixture=f(),x=doc(fixture),before=JSON.stringify(x),ref=mpr3DrawingReference(fixture,x.fixtureTypes,x.levels.map(l=>l.id),x.assets);
  expect(ref?.valid).toBe(true);expect(fixtureSupportPlane(fixture)).toBeNull();
  expect(mpr3ReferenceMetadata(ref)).toMatchObject({MPR3_NOMINAL_W_MM:'850',MPR3_FIXED_W_MM:'857',MPR3_NOMINAL_D_MM:'650',MPR3_FIXED_D_MM:'656',MPR3_NOMINAL_DELTA_W_MM:'7',MPR3_NOMINAL_DELTA_D_MM:'6',MPR3_RETAIL_ALT_D_MM:'654.5',MPR3_RETAIL_ALT_STATUS:'SOURCE_DISAGREEMENT_UNVERIFIED',MPR3_CLOSED_BAR_FL_MM:'1255.8',MPR3_DECK_FL_MM:'212',MPR3_WHEEL_DIAMETER_MM:'150',MPR3_SWEEP:'UNVERIFIED',MPR3_PRICE_STATUS:'MANUFACTURER_UNVERIFIED'});
  const marks=mpr3PlanMarks(0,0,857,656);expect(marks.bar.y1).toBe(-312);expect(marks.bar.y2).toBe(-312);expect(marks.deck).toMatchObject({width:792,height:626});expect(marks.grate).toHaveLength(7);
  const plan=buildPlanSvg(x);expect(plan).toContain('data-mpr3-fixed-w-mm="857"');expect(plan).toContain('fixture-mpr3-closed-bar');expect(plan).toContain('fixture-mpr3-deck-reference');
  const csv=await fixturesCsvBlob(x).text();expect(csv).toContain('公式図最外857×656×1700');expect(csv).toContain('差+7/+6/0');expect(csv).toContain('搬入動線');const arch=await dxfBlob(x).text();expect(arch).toContain('MPR3_FIXED_W_MM=857');expect(arch).toContain('MPR3_SWEEP=UNVERIFIED');
  const audited=fixtureSpecificationAudit(fixture,x.fixtureTypes);expect(audited.sourceDimensionReference).toMatchObject({scope:'manufacturer-drawn-static-outer-reference',manufacturerBodyMm:[850,650,1700],modeledEnvelopeMm:[857,656,1700],retailerAlternateMm:[859,654.5,1700],editedVsManufacturerBodyMm:[7,6,0]});expect(manufacturerReferencePriceAudit(fixture)).toEqual({status:'price-unconfirmed',reference:null});expect((await fixtureSpecificationAuditCsvBlob(x).text())).toContain('差+7/+6/0mm');
  const svg=buildEquipmentDrawingSvg(x,fixture.id),root=parseSvg(svg),m=meta(root),den=n(root,'data-scale-denominator');
  expect(m.registeredDimensionsMm).toEqual({width:857,depth:656,height:1700});expect(m.manufacturerNominalDimensionsMm).toEqual({width:850,depth:650,height:1700});expect(m.fixedReferenceEnvelopeDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.reference.nearSha256).toBe(MPR3_DRAWING.sha);
  expect(m.mpr3Reference).toMatchObject({valid:true,nominalDeltaMm:[7,6,0],closedBarFlMm:1255.8,deckFlMm:212,wheelDiameterMm:150,wheelSweep:'unverified',manufacturerPrice:'unverified'});
  const front=find(root,'equipment-view').find(v=>v.attributes['data-view']==='front')!,top=find(root,'equipment-view').find(v=>v.attributes['data-view']==='top')!,env=find(front,'equipment-registered-envelope')[0]!,bar=find(front,'equipment-reference-mpr3-closed-bar')[0]!;
  expect((n(bar,'y1')-n(env,'y'))*den).toBeCloseTo(444.2,3);expect(find(front,'equipment-reference-mpr3-wheel')).toHaveLength(2);expect(find(top,'equipment-reference-mpr3-wheel')).toHaveLength(0);expect(find(top,'equipment-reference-mpr3-grate')).toHaveLength(7);
  expect(find(root,'equipment-dimension-label').map(n=>n.children[0]?.text)).toEqual(['W 857','H 1700','D 656']);
  const dxf=buildEquipmentDrawingDxf(x,fixture.id);expect(dxf).toContain('MPR3_CLOSED_BAR_FL_MM=1255.8');expect(dxf).toContain('MPR3_PRICE_STATUS=MANUFACTURER_UNVERIFIED');
  const native=splitEquipmentDrawingForPdf(svg);expect(native.labels.map(l=>l.text)).toEqual(['W 857','H 1700','D 656']);expect(native.shapes.length).toBeGreaterThan(40);expect(JSON.stringify(x)).toBe(before);
 });
 it('identity, source, nominal body and incompatible host/price regressions fail closed',()=>{
  for(const edit of [{width:.85},{width:.8571},{depth:.65},{depth:.6545},{depth:.6561},{model:'MPR-3C'},{manufacturer:'Other'},{kind:'shelf'},{sourceUrl:'https://example.com'},{placementMode:undefined},{placementMode:'surface'},{hostWallId:''},{supportFixtureId:''},{fixtureTypeId:'missing'}]as Partial<Fixture>[]){
   const g={...f(),...edit},x=doc(g);x.fixtures=[g];expect(mpr3DrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);const p=buildPlanSvg(x);expect(p).toContain('data-mpr3-reference-status="NEEDS_REVIEW"');expect(p).not.toContain('fixture-mpr3-closed-bar');const root=parseSvg(buildEquipmentDrawingSvg(x,g.id)),m=meta(root);expect(m.status).toBe('registered-envelope-only');expect(m.reference).toBeNull();expect(m.mpr3Reference.valid).toBe(false);expect(m.mpr3Reference.nominalMm).toBeUndefined();expect(find(root,'equipment-reference-lines')).toHaveLength(0);
  }
 });
 it('22nd trial preserves all 60 original fixtures, nine unmet demands, routes and zones; new independent 61st static reference',async()=>{
  const a=JSON.parse(sampleText)as BusinessSampleManifest,old=(JSON.parse(priorText).scenes as BusinessSampleManifest[]).find(x=>x.id==='mini-super')!;
  expect(a.fixtures.slice(0,-1)).toEqual(old.fixtures);expect(a.gaps).toEqual(old.gaps);expect(a.routes).toEqual(old.routes);expect(a.zones).toEqual(old.zones);
  const gap=a.gaps.find(g=>g.key==='receiving')!;expect(gap.backlogIds).toEqual(['BL-044']);expect(gap.requiredRectMm).toEqual([400,500,1200,2000]);expect(gap.placementState).toBe('unplaced');
  const {document,diagnostics}=buildBusinessSampleDocument(a);expect(diagnostics.issues).toEqual([]);expect(diagnostics.routes.every(r=>r.occupiedBy.length===0)).toBe(true);expect(document.fixtures).toHaveLength(61);expect(diagnostics.unplaced).toHaveLength(9);
  const m=document.fixtures.find(x=>x.assetPresetId===MPR3_DRAWING.id)!;expect([m.width,m.depth,m.height,m.x,m.y,m.rotation]).toEqual([.857,.656,1.7,1.9715,.772,0]);expect(mpr3Nominal(m)).toBe(true);expect(m.supportFixtureId).toBeUndefined();expect(fixtureSupportPlane(m)).toBeNull();
  expect(BUSINESS_SAMPLE_CHOICES[21]).toMatchObject({id:'mini-super-mpr3-receiving-trial',fixtureCount:61,gapCount:9});expect(document.project.notes).toContain('371.5mm');expect(document.project.notes).toContain('需要充足');
  const cb=vi.fn((raw:string)=>{expect(parseDocument(raw)?.fixtures.length).toBe(61);return true;});expect(await loadBusinessSample(a.id,true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();expect(await loadBusinessSample(a.id,false,cb)).toBe(true);
 });
});
