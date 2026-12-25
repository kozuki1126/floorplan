import {describe,it,expect,vi} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {fixtureTypeFromFixture} from '../data/architecture';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {MGF18K_DRAWING,mgf18kDrawingReference,mgf18kReferenceMetadata} from './mgf18kDrawingReference';
import {builtinAssetForPreset} from './builtinAssets';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import {mgf18kNominal,fixtureSupportPlane} from './fixturePlacement';
import linkedText from '../../assets/samples/business-samples-linked.json?raw';
import fryerText from '../../assets/samples/ramen-fryer-extension.json?raw';
const fixture=():Fixture=>({...createFixtureFromPreset(findAssetPreset(MGF18K_DRAWING.id)!,3,2),id:'mgf18k',rotation:37.125,phase:'new'});
const doc=(f:Fixture)=>makeDocument(createDefaultProject('restaurant'),[],[f],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const attr=(n:SvgNode,k:string)=>Number(n.attributes[k]);
describe('MGF-18K fixed empty tank, closed controls; nominal H800 vs occupied fixed H1015',()=>{
 it('separates nominal body, BG, chimney, and unmounted accessories in all outputs',async()=>{
  const f=fixture(),x=doc(f),before=JSON.stringify(x),ref=mgf18kDrawingReference(f,x.fixtureTypes,x.levels.map(l=>l.id),x.assets);
  expect(ref?.valid).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(mgf18kReferenceMetadata(ref)).toMatchObject({MGF18K_NOMINAL_H_MM:'800',MGF18K_BG_TOP_MM:'950',MGF18K_FIXED_H_MM:'1015',MGF18K_CONTROL_OPEN_FRONT_MM:'125',MGF18K_CONTROL_OPEN_STATUS:'SOURCE_ONLY',MGF18K_OIL_BOARD:'UNMOUNTED_DIMENSIONS_UNCONFIRMED',MGF18K_GAS_HEAT_OIL_SAFETY:'UNVERIFIED'});
  const plan=buildPlanSvg(x);expect(plan).toContain('data-mgf18k-nominal-h-mm="800"');expect(plan).toContain('data-mgf18k-fixed-h-mm="1015"');expect(plan).toContain('data-mgf18k-bg-top-mm="950"');expect(plan).toContain('data-mgf18k-control-open-status="SOURCE_ONLY"');
  const csv=await fixturesCsvBlob(x).text();expect(csv).toContain('公称430×600×800／BG上端950・煙突込固定H1015mm');expect(csv).toContain('開カバー前出125資料のみ');expect(csv).toContain('油切板未装着／全占有・安全・支持・施工未認証');
  const arch=await dxfBlob(x).text();expect(arch).toContain('MGF18K_FIXED_H_MM=1015');expect(arch).toContain('MGF18K_NOMINAL_H_MM=800');expect(arch).toContain('MGF18K_COMPLETE_OCCUPANCY=UNVERIFIED');
  const svg=buildEquipmentDrawingSvg(x,f.id),root=parseSvg(svg),m=meta(root),den=attr(root,'data-scale-denominator');
  expect(m.registeredDimensionsMm).toEqual({width:430,depth:600,height:1015});expect(m.manufacturerNominalDimensionsMm).toEqual({width:430,depth:600,height:800});expect(m.fixedReferenceEnvelopeDimensionsMm).toEqual(m.registeredDimensionsMm);
  expect(m.nominalSourceUrl).toBe(MGF18K_DRAWING.source);expect(m.reference.nearSha256).toBe(MGF18K_DRAWING.sha);
  expect(m.mgf18kReference).toMatchObject({nominalHeightMm:800,backguardTopMm:950,chimneyAdditionalMm:65,fixedHeightMm:1015,controlCoverOpenFrontMm:125,controlCoverOpenStatus:'source-only',oilBoard:'unmounted-dimensions-unconfirmed',topSupport:'unverified',gasHeatOilSafety:'unverified'});
  expect(find(root,'equipment-reference-lines')).toHaveLength(3);expect(find(root,'equipment-registered-envelope')).toHaveLength(3);expect(find(root,'equipment-mgf18k-nominal-body')).toHaveLength(2);
  const top=find(root,'equipment-view').find(v=>v.attributes['data-view']==='top')!;const tank=find(top,'equipment-reference-mgf18k-tank')[0]!;expect(attr(tank,'width')*den).toBeCloseTo(390,5);expect(attr(tank,'height')*den).toBeCloseTo(440,5);
  expect(find(root,'equipment-dimension-label').map(n=>n.children[0]?.text)).toEqual(['W 430','H 1015','D 600']);
  const dxf=buildEquipmentDrawingDxf(x,f.id);expect(dxf).toContain('MGF-18K NOMINAL H800 / BG TOP950 / FIXED CHIMNEY TOP1015');expect(dxf).toContain('MGF18K_CONTROL_OPEN_STATUS=SOURCE_ONLY');expect(dxf).toContain('FIXED_ENV_H_MM=1015');expect(dxf).toContain('NOMINAL_H_MM=800');expect(dxf).toContain('EQ_NOM_FRONT');
  const native=splitEquipmentDrawingForPdf(svg);expect(native.labels.map(l=>l.text)).toEqual(['W 430','H 1015','D 600']);expect(native.shapes.length).toBeGreaterThan(20);expect(JSON.stringify(x)).toBe(before);
 });
 it('nominal-height and BG-only edits, malformed placement/identity/type/asset produce envelope only, no source facts',async()=>{
  const f=fixture();for(const edit of [{height:.8},{height:.95},{height:1.015001},{depth:.600001},{model:'MGF-13K'},{manufacturer:'Other'},{kind:'shelf'},{shapeKey:'worktable-open'},{placementMode:undefined},{placementMode:'surface'},{hostWallId:''},{supportFixtureId:''},{fixtureTypeId:'missing'},{fixtureTypeId:''}] as Partial<Fixture>[]){
   const g={...f,...edit},x=doc(g);x.fixtures=[g];expect(mgf18kDrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);
   const root=parseSvg(buildEquipmentDrawingSvg(x,g.id)),m=meta(root);expect(m.status).toBe('registered-envelope-only');expect(m.reference).toBeNull();expect(m.mgf18kReference.valid).toBe(false);expect(m.mgf18kReference.fixedHeightMm).toBeUndefined();expect(find(root,'equipment-reference-lines')).toHaveLength(0);expect(find(root,'equipment-registered-envelope')).toHaveLength(3);
   expect(buildPlanSvg(x)).toContain('data-mgf18k-reference-status="NEEDS_REVIEW"');expect(buildPlanSvg(x)).not.toContain('data-mgf18k-fixed-h-mm=');expect(await fixturesCsvBlob(x).text()).toContain('MGF-18K専用固定原寸参照条件外');expect(await dxfBlob(x).text()).not.toContain('MGF18K_FIXED_H_MM=');expect(buildEquipmentDrawingDxf(x,g.id)).not.toContain('MGF18K_FIXED_H_MM=');
  }
  const asset=builtinAssetForPreset(MGF18K_DRAWING.id,'near',MGF18K_DRAWING.revision)!;const g={...f,fixtureTypeId:'type'},t={...fixtureTypeFromFixture(g),id:'type',assetModelId:asset.id};
  expect(mgf18kDrawingReference(g,[t],[g.levelId],[asset])?.valid).toBe(true);expect(mgf18kDrawingReference(g,[t],[g.levelId],[{...asset,byteLength:asset.byteLength+1}])?.valid).toBe(false);expect(mgf18kDrawingReference(g,[t],[g.levelId,g.levelId],[asset])?.valid).toBe(false);expect(mgf18kDrawingReference(g,[t,t],[g.levelId],[asset])?.valid).toBe(false);expect(mgf18kDrawingReference(g,[t],[g.levelId],[asset,asset])?.valid).toBe(false);
 });
});
describe('11th ramen fryer extension: separate from noodle cooker/display case gaps, original ten choices unchanged',()=>{
 const prior=(JSON.parse(linkedText) as {scenes:BusinessSampleManifest[]}).scenes.find(s=>s.id==='ramen-quick')!;const sample=JSON.parse(fryerText) as BusinessSampleManifest;
 it('retains all 21 existing placements and five unmet requirements, one independent kitchen-floor fryer',()=>{
  expect(sample.fixtures.slice(0,21)).toEqual(prior.fixtures);expect(sample.routes).toEqual(prior.routes);expect(sample.zones).toEqual(prior.zones);expect(prior.gaps).toHaveLength(5);expect(prior.gaps.filter(g=>g.key==='noodle')).toHaveLength(1);expect(sample.gaps).toEqual(prior.gaps.map(g=>g.key==='noodle'?{...g,candidateReference:{label:'MREY参考・未登録',state:'unregistered-reference'}}:g));expect(sample.footprintMm).toEqual(prior.footprintMm);
  const p=sample.fixtures[21]!;expect(p.rectMm).toEqual([4100,2200,430,600]);expect(p.nominalMm).toEqual([430,600,1015]);expect(p.rectMm[1]-(prior.routes[0]!.rectMm[1]+prior.routes[0]!.rectMm[3])).toBe(200);expect(3000-p.rectMm[1]-p.rectMm[3]).toBe(200);expect(sample.gaps.find(g=>g.key==='noodle')?.backlogIds).toContain('BL-022');
  const built=buildBusinessSampleDocument(sample);expect(built.diagnostics.issues).toEqual([]);expect(built.diagnostics.placed).toBe(22);expect(built.diagnostics.unplaced).toHaveLength(5);expect(built.diagnostics.routes.every(r=>r.occupiedBy.length===0&&r.plannedWidthMm>=r.designMinMm)).toBe(true);
  const m=built.document.fixtures.find(f=>f.assetPresetId===MGF18K_DRAWING.id)!;expect(mgf18kNominal(m)).toBe(true);expect(fixtureSupportPlane(m)).toBeNull();expect(m.supportFixtureId).toBeUndefined();expect(built.document.fixtureTypes.find(t=>t.id===m.fixtureTypeId)?.assetModelId).toMatch(/^builtin-maruzen-mgf18k/);expect(built.document.fixtures.some(f=>f.assetPresetId?.includes('mrey'))).toBe(false);expect(built.document.project.notes).toContain('MREY参考・未登録');
 });
 it('appends choice only via ordinary import confirmation',async()=>{
  expect(BUSINESS_SAMPLE_CHOICES[1]).toMatchObject({id:'ramen-quick',fixtureCount:21,gapCount:5});expect(BUSINESS_SAMPLE_CHOICES[9]).toMatchObject({id:'bakery-mixer-line',fixtureCount:14,gapCount:7});expect(BUSINESS_SAMPLE_CHOICES[10]).toMatchObject({id:'ramen-fryer-extension',fixtureCount:22,gapCount:5});
  const cb=vi.fn((raw:string)=>{const d=parseDocument(raw)!;expect(d.fixtures).toHaveLength(22);expect(d.fixtures.filter(f=>f.assetPresetId===MGF18K_DRAWING.id)).toHaveLength(1);return true;});expect(await loadBusinessSample('ramen-fryer-extension',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();expect(await loadBusinessSample('ramen-fryer-extension',false,cb)).toBe(true);expect(cb).toHaveBeenCalledTimes(1);
 });
});
