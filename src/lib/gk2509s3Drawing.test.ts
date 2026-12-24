import {describe,it,expect} from 'vitest';
import type {Fixture,Wall} from '../types';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {planWallFixturePlacement} from './fixturePlacement';
import {equipmentScheduleEntries} from './equipmentSchedule';
import {fixturesCsvBlob,dxfBlob,svgBlob,summaryMarkdown} from './exporters';
const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
const wall:Wall={id:'wall-gk',name:'壁',levelId:level.id,start:{x:0,y:1},end:{x:7,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
const pending:Fixture={id:'gk',name:'GK-2509S3',kind:'aircon',manufacturer:'三菱電機',model:'GK-2509S3',assetPresetId:'mitsubishi-gk2509s3-wall-reference',shapeKey:'air-curtain-wall-horizontal-static',width:.9,depth:.215,height:.153,placementMode:'wall',wallMountBaseElevation:1.9005,phase:'new',levelId:level.id,x:2,y:0,rotation:0,color:'#e6e0d6',locked:false};
const f=planWallFixturePlacement(pending,wall,3.2)!;
const find=(node:SvgNode,role:string):SvgNode[]=>[...(node.attributes['data-role']===role?[node]:[]),...node.children.flatMap(child=>find(child,role))];
const val=(node:SvgNode,key:string)=>Number(node.attributes[key]);
const metadata=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const scene=(fixtures:Fixture[])=>({...d,walls:[wall],fixtures});
describe('GK-2509S3 registered wall reference drawing',()=>{
 it('preserves true A3 1:5 geometry, source body and projected depth, independent local views, no fabricated fan',()=>{
  const doc=scene([pending]),before=JSON.stringify(doc),svg=buildEquipmentDrawingSvg(doc,pending.id),root=parseSvg(svg),m=metadata(root);
  expect(root.attributes.width).toBe('420mm');expect(root.attributes.height).toBe('297mm');expect(root.attributes['data-scale-denominator']).toBe('5');expect(root.attributes['data-conformity']).toBe('not-certified');expect(root.attributes['data-reference-status']).toBe('fixed-envelope-match');
  expect(m.registeredDimensionsMm).toEqual({width:900,depth:215,height:153});expect(m.manufacturerNominalDimensionsMm).toEqual({width:900,depth:190,height:153});expect(m.fixedReferenceEnvelopeDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.manufacturerNominalDetailsMm).toMatchObject({rearPlateProjectionMm:25,plateHeightMm:105,topIntakeSourceWidthMm:870,undersideSourceSpanMm:130,undersideCentralStripMm:80,actualFixingVerified:false,airflowVerified:false});expect(m.reference.nearSha256).toBe('b554d947d8082fc276db5f425e953e708de80c5ec8b9ad56cf27e11556de8e0c');
  const rects=find(root,'equipment-registered-envelope');expect(rects.map(e=>[val(e,'width'),val(e,'height')])).toEqual([[180,43],[180,30.6],[43,30.6]]);
  expect(find(root,'equipment-reference-gk2509s3-station-rib')).toHaveLength(4);expect(find(root,'equipment-reference-gk2509s3-side-profile')).toHaveLength(11);expect(find(root,'equipment-gk2509s3-nominal-body').map(e=>[val(e,'width'),val(e,'height')])).toEqual([[180,38],[38,30.6]]);expect(find(root,'equipment-reference-gk2509s3-plate')).toHaveLength(2);
  const fact=find(root,'equipment-gk2509s3-nominal-facts')[0]!;expect(Math.min(...fact.children.map(e=>val(e,'x')))-(val(rects[0]!,'x')+val(rects[0]!,'width'))).toBeGreaterThan(5);
  const split=splitEquipmentDrawingForPdf(svg);expect(split.labels.map(x=>x.text)).toEqual(['W 900','H 153','D 215']);expect(split.shapes.length).toBe(46);
  const raw=buildEquipmentDrawingDxf(doc,pending.id);expect(raw).toContain('GK2509S3_BODY_D_MM=190');expect(raw).toContain('GK2509S3_PROJECTED_D_MM=215');expect(raw).toContain('GK2509S3_AIRFLOW_VERIFIED=NO');expect(raw).toContain('EQ_NOM_TOP');expect(raw).toContain('EQ_NOM_RIGHT');expect(JSON.stringify(doc)).toBe(before);
 });
 it('edited, wrong placement or custom geometry never gains dedicated native marks',()=>{
  for(const invalid of [{...f,depth:.214},{...f,placementMode:'floor' as const},{...f,manufacturer:'other'},{...f,shapeKey:'aircon-wall' as const},{...f,fixtureTypeId:'missing'}]){
   const raw=buildEquipmentDrawingSvg(scene([invalid]),invalid.id),root=parseSvg(raw);expect(metadata(root).reference).toBeNull();expect(find(root,'equipment-reference-gk2509s3-intake')).toHaveLength(0);expect(splitEquipmentDrawingForPdf(raw).shapes.length).toBe(24);
  }
 });
 it('keeps exact authored FL separate from model admission, invalid host FL absent, old generic unchanged in six forms',async()=>{
  const edited={...f,id:'edited',depth:.214,y:f.y+.001};const invalid={...f,id:'invalid',hostWallId:undefined};const gap={...f,id:'gap',y:f.y-.005};const legacy={...f,id:'legacy',assetPresetId:undefined,shapeKey:'aircon-wall' as const,model:'generic'};
  const doc=scene([f,edited,invalid,gap,legacy]),before=JSON.stringify(doc),a=equipmentScheduleEntries(doc);expect(a[0]!.lines[5]).toContain('FL+1900.5mm');expect(a[0]!.lines[5]).toContain('本体D190＋後25');expect(a[0]!.mountNeedsReview).toBe(false);expect(a[1]!.lines[5]).toContain('FL+1900.5mm');expect(a[1]!.mountNeedsReview).toBe(true);for(const x of a.slice(2,4)){expect(x.mountNeedsReview).toBe(true);expect(x.lines[5]).not.toContain('FL+');}expect(a[4]!.lines[5]).not.toContain('GK-2509S3');
  const csv=(await fixturesCsvBlob(doc).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=csv[0]!.indexOf('FL下端参考(mm)');expect(csv[1]![i]).toBe('1900.5');expect(csv[2]![i]).toBe('1900.5');expect(csv[3]![i]).toBe('');expect(csv[4]![i]).toBe('');
  const svg=await (await svgBlob(doc)).text();expect(svg).toContain('data-gk2509s3-reference-status="valid"');expect(svg).toContain('data-gk2509s3-reference-status="needs-review"');expect(svg).toContain('data-gk2509s3-body-d-mm="190"');
  const raw=await dxfBlob(doc).text();expect(raw).toContain('GK2509S3_BODY_D_MM=190');expect(raw).toContain('GK2509S3_REFERENCE_STATUS=VALID');expect(raw).toContain('GK2509S3_REFERENCE_STATUS=NEEDS_REVIEW');expect(raw).toContain('GK2509S3_ACTUAL_FIXING=UNVERIFIED');expect(summaryMarkdown(doc,{issues:[],score:100})).toContain('900×215×153mm（水平壁付参考・固定／気流未確認）');expect(JSON.stringify(doc)).toBe(before);
 });
});
