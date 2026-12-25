import {describe,it,expect,vi} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {makeDocument,parseDocument} from './storage';
import {MBK4_DRAWING,mbk4DrawingReference,mbk4ReferenceMetadata} from './mbk4DrawingReference';
import {fixtureSupportPlane,mbk4Nominal} from './fixturePlacement';
import {buildPlanSvg} from './planSvg';
import {fixturesCsvBlob,dxfBlob} from './exporters';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import priorText from '../../assets/samples/bakery-mixer-line.json?raw';
import sampleText from '../../assets/samples/bakery-mbk4-stand-trial.json?raw';
const fixture=():Fixture=>({...createFixtureFromPreset(findAssetPreset(MBK4_DRAWING.id)!,3,2),id:'mbk4-test',rotation:37.125,phase:'new'});
const doc=(f:Fixture)=>makeDocument(createDefaultProject('restaurant'),[],[f],[]);
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const attr=(n:SvgNode,k:string)=>Number(n.attributes[k]);
describe('MBK-4 independent empty stand, not assembled or support certified',()=>{
 it('draws true reference 7 pairs and right open width, hidden top divider, no upper appliance',async()=>{
  const f=fixture(),x=doc(f),before=JSON.stringify(x),ref=mbk4DrawingReference(f,x.fixtureTypes,x.levels.map(l=>l.id),x.assets);
  expect(ref?.valid).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();
  expect(mbk4ReferenceMetadata(ref)).toMatchObject({MBK4_NOMINAL_H_MM:'850',MBK4_RIGHT_OPEN_BAY_W_MM:'253',MBK4_LEFT_RAIL_PAIRS:'7',MBK4_RAIL_PITCH_MM:'88',MBK4_RAIL_FIRST_FL_STATUS:'ESTIMATED',MBK4_OVEN_INCLUDED:'FALSE',MBK4_ASSEMBLY_CATALOG_H_MM:'1410',MBK4_ASSEMBLY_STANDALONE_SUM_MM:'1460',MBK4_ASSEMBLY_DIFFERENCE_MM:'50',MBK4_SUPPORT:'UNVERIFIED'});
  const plan=buildPlanSvg(x);expect(plan).toContain('data-mbk4-right-open-bay-w-mm="253"');expect((plan.match(/data-role="fixture-mbk4-hidden-divider-reference"/g)||[]).length).toBe(1);expect(plan).toContain('data-reference-kind="occluded-under-top"');expect(plan).not.toContain('fixture-mbk4-visible-rail');
  const csv=await fixturesCsvBlob(x).text();expect(csv).toContain('組合せH1410 vs 単体和1460・差50保留');expect(csv).toContain('支持・接合・荷重・施工未認証');
  const arch=await dxfBlob(x).text();expect(arch).toContain('MBK4_RIGHT_OPEN_BAY_W_MM=253');expect(arch).toContain('MBK4_ASSEMBLY_STATUS=UNVERIFIED');
  const svg=buildEquipmentDrawingSvg(x,f.id),root=parseSvg(svg),m=meta(root),den=attr(root,'data-scale-denominator');
  expect(m.registeredDimensionsMm).toEqual({width:770,depth:645,height:850});expect(m.manufacturerNominalDimensionsMm).toEqual({width:770,depth:645,height:850});expect(m.nominalSourceUrl).toBe(MBK4_DRAWING.source);expect(m.reference.nearSha256).toBe(MBK4_DRAWING.sha);
  expect(m.mbk4Reference).toMatchObject({rightBayWidthMm:253,railPairs:7,railPitchMm:88,railFirstFlStatus:'estimated',legHeightMm:125,bodyHeightMm:685,topHeightMm:40,ovenIncluded:false,traysIncluded:false,assemblyCatalogHeightMm:1410,assemblyStandaloneSumMm:1460,assemblyDifferenceMm:50,support:'unverified'});
  const front=find(root,'equipment-view').find(v=>v.attributes['data-view']==='front')!,top=find(root,'equipment-view').find(v=>v.attributes['data-view']==='top')!;
  const rails=find(front,'equipment-reference-mbk4-rail');expect(rails).toHaveLength(14);expect(attr(find(front,'equipment-reference-mbk4-right-open-bay')[0]!,'width')*den).toBeCloseTo(253,5);expect(find(top,'equipment-reference-mbk4-rail')).toHaveLength(0);expect(find(top,'equipment-reference-mbk4-hidden-divider')).toHaveLength(1);
  for(let i=1;i<7;i++)expect(Math.abs(attr(rails[i]!,'y')-attr(rails[i-1]!,'y'))*den).toBeCloseTo(88,5);
  expect(find(root,'equipment-dimension-label').map(n=>n.children[0]?.text)).toEqual(['W 770','H 850','D 645']);
  const dxf=buildEquipmentDrawingDxf(x,f.id);expect(dxf).toContain('SEVEN RAIL PAIRS PITCH88');expect(dxf).toContain('MBK4_ASSEMBLY_DIFFERENCE_MM=50');
  const native=splitEquipmentDrawingForPdf(svg);expect(native.labels.map(l=>l.text)).toEqual(['W 770','H 850','D 645']);expect(native.shapes.length).toBeGreaterThan(20);expect(JSON.stringify(x)).toBe(before);
 });
 it('rejects changed size and assembly or support, wrong SKU and placement',()=>{
  const f=fixture();
  for(const edit of [{height:1.41},{height:1.46},{height:.850001},{width:.770001},{model:'MBKH-4E'},{manufacturer:'Other'},{kind:'table'},{placementMode:undefined},{placementMode:'surface'},{hostWallId:''},{supportFixtureId:''},{fixtureTypeId:'missing'}] as Partial<Fixture>[]){
   const g={...f,...edit},x=doc(g);x.fixtures=[g];expect(mbk4DrawingReference(g,x.fixtureTypes,x.levels.map(l=>l.id),x.assets)?.valid).toBe(false);
   const m=meta(parseSvg(buildEquipmentDrawingSvg(x,g.id)));expect(m.status).toBe('registered-envelope-only');expect(m.reference).toBeNull();expect(m.mbk4Reference.valid).toBe(false);expect(m.mbk4Reference.railPairs).toBeUndefined();expect(buildPlanSvg(x)).not.toContain('data-mbk4-right-open-bay-w-mm=');
  }
 });
 it('19th independent stand trial retains 14 prior and seven unmet requirements',async()=>{
  const a=JSON.parse(sampleText)as BusinessSampleManifest,old=JSON.parse(priorText)as BusinessSampleManifest;
  expect(a.fixtures.slice(0,-1)).toEqual(old.fixtures);expect(a.gaps).toEqual(old.gaps);expect(a.routes).toEqual(old.routes);expect(a.zones).toEqual(old.zones);
  const {document,diagnostics}=buildBusinessSampleDocument(a);expect(diagnostics.issues).toEqual([]);expect(diagnostics.routes.every(r=>r.occupiedBy.length===0)).toBe(true);expect(document.fixtures).toHaveLength(15);
  const f=document.fixtures.find(x=>x.assetPresetId===MBK4_DRAWING.id)!;expect([f.width,f.depth,f.height,f.x,f.y,f.rotation]).toEqual([.77,.645,.85,4.565,3,180]);expect(mbk4Nominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(f.supportFixtureId).toBeUndefined();
  expect(document.fixtures.some(x=>x.assetPresetId==='maruzen-mbkh4e-handle680-closed')).toBe(true);expect(document.fixtures.some(x=>x.assetPresetId?.includes('mbco4e'))).toBe(false);
  expect(document.project.notes).toContain('幅残130/奥行残105mm');expect(document.project.notes).toContain('差50mm未解決');
  expect(BUSINESS_SAMPLE_CHOICES[17]).toMatchObject({id:'ramen-mrycl06-fixed-trial',fixtureCount:23,gapCount:5});expect(BUSINESS_SAMPLE_CHOICES[18]).toMatchObject({id:'bakery-mbk4-stand-trial',fixtureCount:15,gapCount:7});
  const cb=vi.fn((raw:string)=>{expect(parseDocument(raw)?.fixtures.length).toBe(15);return true;});expect(await loadBusinessSample('bakery-mbk4-stand-trial',true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();expect(await loadBusinessSample('bakery-mbk4-stand-trial',false,cb)).toBe(true);
 });
});
