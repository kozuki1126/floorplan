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
const wall:Wall={id:'wall-jt',name:'壁',levelId:level.id,start:{x:0,y:1},end:{x:7,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'existing',locked:false};
const pending:Fixture={id:'jt',name:'JT-SB116LH-W',kind:'custom',manufacturer:'三菱電機',model:'JT-SB116LH-W',assetPresetId:'mitsubishi-jtsb116lh-wall-reference',shapeKey:'hand-dryer-wall-open-static',width:.3,depth:.221,height:.755,placementMode:'wall',wallMountBaseElevation:.6005,phase:'new',levelId:level.id,x:2,y:0,rotation:0,color:'#eee',locked:false};
const f=planWallFixturePlacement(pending,wall,3.2)!;
const find=(node:SvgNode,role:string):SvgNode[]=>[...(node.attributes['data-role']===role?[node]:[]),...node.children.flatMap(child=>find(child,role))];const val=(node:SvgNode,key:string)=>Number(node.attributes[key]);const metadata=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);const scene=(fixtures:Fixture[])=>({...d,walls:[wall],fixtures});
describe('JT-SB116LH-W exact wall reference drawing',()=>{
 it('preserves true A3 1:10 body D219 and projected221, open U side source reference only',()=>{
  const doc=scene([pending]),before=JSON.stringify(doc),svg=buildEquipmentDrawingSvg(doc,pending.id),root=parseSvg(svg),m=metadata(root);
  expect(root.attributes.width).toBe('420mm');expect(root.attributes.height).toBe('297mm');expect(root.attributes['data-scale-denominator']).toBe('10');expect(root.attributes['data-conformity']).toBe('not-certified');expect(root.attributes['data-reference-status']).toBe('fixed-envelope-match');expect(m.registeredDimensionsMm).toEqual({width:300,depth:221,height:755});expect(m.manufacturerNominalDimensionsMm).toEqual({width:300,depth:219,height:755});expect(m.fixedReferenceEnvelopeDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.manufacturerNominalDetailsMm).toMatchObject({rearPlateProjectionMm:2,plateSourceMm:[230,63,1.2],frontLipSourceFLMm:722.5,rearPeakSourceFLMm:755,sourceThroatMmAtDatum:77,throatIsNotHandClearance:true,actualFixingVerified:false,airflowVerified:false});expect(m.reference.nearSha256).toBe('56b42093ba0d6b11e7034541ea5d844cc773ee3b6e1af76f70ec86bb34402d69');
  const rects=find(root,'equipment-registered-envelope');expect(rects.map(e=>[val(e,'width'),val(e,'height')])).toEqual([[30,22.1],[30,75.5],[22.1,75.5]]);expect(find(root,'equipment-reference-jtsb116lh-side-profile')).toHaveLength(22);expect(find(root,'equipment-reference-jtsb116lh-lip')).toHaveLength(3);expect(find(root,'equipment-reference-jtsb116lh-rim')).toHaveLength(1);expect(find(root,'equipment-jtsb116lh-nominal-body').map(e=>[val(e,'width'),val(e,'height')])).toEqual([[30,21.9],[21.9,75.5]]);
  const split=splitEquipmentDrawingForPdf(svg);expect(split.labels.map(x=>x.text)).toEqual(['W 300','H 755','D 221']);expect(split.shapes.length).toBe(53);const raw=buildEquipmentDrawingDxf(doc,pending.id);expect(raw).toContain('JTSB116LH_BODY_D_MM=219');expect(raw).toContain('JTSB116LH_FIXED_D_MM=221');expect(raw).toContain('JTSB116LH_HAND_CLEARANCE=UNVERIFIED');expect(raw).toContain('EQ_NOM_TOP');expect(raw).toContain('EQ_NOM_RIGHT');expect(JSON.stringify(doc)).toBe(before);
 });
 it('edited and wrong-mode local sources remain generic envelope',()=>{
  for(const g of [{...f,depth:.2205},{...f,height:.7545},{...f,placementMode:'floor' as const},{...f,model:'other'},{...f,fixtureTypeId:'missing'}]){const raw=buildEquipmentDrawingSvg(scene([g]),g.id),root=parseSvg(raw);expect(metadata(root).reference).toBeNull();expect(find(root,'equipment-reference-jtsb116lh-side-profile')).toHaveLength(0);expect(splitEquipmentDrawingForPdf(raw).shapes.length).toBe(24);}
 });
 it('precise edited valid wall geometry vs strict exact source and invalid FL, prior generic unchanged',async()=>{
  const edited={...f,id:'edited',depth:.2205,y:f.y+.0005};const invalid={...f,id:'invalid',hostWallId:undefined};const gap={...f,id:'gap',y:f.y-.005};const legacy={...f,id:'legacy',assetPresetId:undefined,shapeKey:'cabinet-solid' as const,model:'generic'};const doc=scene([f,edited,invalid,gap,legacy]),before=JSON.stringify(doc),a=equipmentScheduleEntries(doc);expect(a[0]!.lines[5]).toContain('FL+600.5mm');expect(a[0]!.lines[5]).toContain('本体219＋後2');expect(a[0]!.mountNeedsReview).toBe(false);expect(a[1]!.lines[3]).toContain('D220.5');expect(a[1]!.lines[5]).toContain('FL+600.5mm');expect(a[1]!.mountNeedsReview).toBe(true);for(const x of a.slice(2,4)){expect(x.mountNeedsReview).toBe(true);expect(x.lines[5]).not.toContain('FL+');}expect(a[4]!.lines[5]).not.toContain('JT-SB116LH-W');
  const csv=(await fixturesCsvBlob(doc).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const ix=csv[0]!.indexOf('FL下端参考(mm)');expect(csv[1]![ix]).toBe('600.5');expect(csv[2]![ix]).toBe('600.5');expect(csv[3]![ix]).toBe('');expect(csv[4]![ix]).toBe('');const svg=await (await svgBlob(doc)).text();expect(svg).toContain('data-jtsb116lh-reference-status="valid"');expect(svg).toContain('data-jtsb116lh-reference-status="needs-review"');expect(svg).toContain('data-jtsb116lh-body-d-mm="219"');const raw=await dxfBlob(doc).text();expect(raw).toContain('JTSB116LH_BODY_D_MM=219');expect(raw).toContain('JTSB116LH_REFERENCE_STATUS=VALID');expect(raw).toContain('JTSB116LH_REFERENCE_STATUS=NEEDS_REVIEW');expect(raw).toContain('JTSB116LH_ACTUAL_FIXING=UNVERIFIED');expect(summaryMarkdown(doc,{issues:[],score:100})).toContain('300×221×755mm（本体219＋後2固定参考・手の適合／固定未確認）');expect(JSON.stringify(doc)).toBe(before);
 });
});
