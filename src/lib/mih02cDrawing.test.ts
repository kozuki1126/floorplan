import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {equipmentScheduleEntries} from './equipmentSchedule';
import {fixturesCsvBlob,dxfBlob,svgBlob,summaryMarkdown} from './exporters';
const d=makeDocument(createDefaultProject('retail'),[],[],[]),level=d.levels[0]!;
const host:Fixture={id:'host-mih',name:'天板',kind:'counter',width:2,depth:2,height:.8005,placementMode:'floor',levelId:level.id,x:0,y:0,rotation:0,color:'#999',locked:false,phase:'new'};
const f:Fixture={id:'mih',name:'MIH-02C',kind:'custom',manufacturer:'マルゼン',model:'MIH-02C',assetPresetId:'maruzen-mih02c-raised135-static',shapeKey:'induction-single-raised-rear-static',width:.3,depth:.45,height:.135,placementMode:'surface',supportFixtureId:host.id,phase:'new',levelId:level.id,x:.5,y:.5,rotation:0,color:'#707779',locked:false};
const find=(node:SvgNode,role:string):SvgNode[]=>[...(node.attributes['data-role']===role?[node]:[]),...node.children.flatMap(child=>find(child,role))];
const val=(node:SvgNode,key:string)=>Number(node.attributes[key]);
const metadata=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const scene=(fixtures:Fixture[])=>({...d,fixtures});
describe('MIH-02C registered surface reference drawing',()=>{
 it('A3 true local fixed reference H135 versus source H120 without asserting a support certificate',()=>{
  const doc=scene([{...f,supportFixtureId:undefined}]),before=JSON.stringify(doc),svg=buildEquipmentDrawingSvg(doc,f.id),root=parseSvg(svg),m=metadata(root);
  expect(root.attributes.width).toBe('420mm');expect(root.attributes.height).toBe('297mm');expect(root.attributes['data-scale-denominator']).toBe('5');expect(root.attributes['data-conformity']).toBe('not-certified');expect(root.attributes['data-reference-status']).toBe('fixed-envelope-match');
  expect(m.registeredDimensionsMm).toEqual({width:300,depth:450,height:135});expect(m.manufacturerNominalDimensionsMm).toEqual({width:300,depth:450,height:120});expect(m.fixedReferenceEnvelopeDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.manufacturerNominalDetailsMm).toMatchObject({rearLipHeightMm:15,rearLipDepthMm:40,plateMm:[275,300],footPitchMm:[266,325],bodyBottomFLMm:14,cordModeled:false,operationVerified:false,topSupport:false});expect(m.reference.nearSha256).toBe('7166dbda083841a586909572f54d361f418956ec145a740994d6ed6845987de6');
  const rects=find(root,'equipment-registered-envelope');expect(rects.map(e=>[val(e,'width'),val(e,'height')])).toEqual([[60,90],[60,27],[90,27]]);
  expect(find(root,'equipment-reference-mih02c-ring')).toHaveLength(2);expect(find(root,'equipment-reference-mih02c-rib')).toHaveLength(5);expect(find(root,'equipment-mih02c-nominal-body').map(e=>[val(e,'width'),val(e,'height')])).toEqual([[60,24],[90,24]]);
  const split=splitEquipmentDrawingForPdf(svg);expect(split.labels.map(x=>x.text)).toEqual(['W 300','H 135','D 450']);expect(split.shapes.length).toBe(47);
  const raw=buildEquipmentDrawingDxf(doc,f.id);expect(raw).toContain('MIH02C_CATALOG_H_MM=120');expect(raw).toContain('MIH02C_FIXED_H_MM=135');expect(raw).toContain('MIH02C_OPERATION_STATUS=UNVERIFIED');expect(raw).toContain('EQ_NOM_FRONT');expect(raw).toContain('EQ_NOM_RIGHT');expect(JSON.stringify(doc)).toBe(before);
 });
 it('edited, wrong mode or malformed identity never gains dedicated native marks',()=>{
  for(const invalid of [{...f,height:.134},{...f,placementMode:'floor' as const},{...f,manufacturer:'other'},{...f,shapeKey:'electric-griddle-countertop' as const},{...f,fixtureTypeId:'missing'}]){
   const raw=buildEquipmentDrawingSvg(scene([invalid]),invalid.id),root=parseSvg(raw);expect(metadata(root).reference).toBeNull();expect(find(root,'equipment-reference-mih02c-ring')).toHaveLength(0);expect(splitEquipmentDrawingForPdf(raw).shapes.length).toBe(24);
  }
 });
 it('valid edited fractional authored FL independent of source, invalid host FL absent, legacy unaffected',async()=>{
  const edited={...f,id:'edited',height:.1345,x:.9};const invalid={...f,id:'invalid',supportFixtureId:undefined};const gap={...f,id:'gap',x:1.7005};const legacy={...f,id:'legacy',assetPresetId:'tanico-tic-2cpi',shapeKey:'electric-griddle-countertop' as const,model:'TIC-2CPI',height:.125,x:1.2};
  const doc=scene([host,f,edited,invalid,gap,legacy]),before=JSON.stringify(doc),a=equipmentScheduleEntries(doc);expect(a[1]!.lines[5]).toContain('FL+800.5mm');expect(a[1]!.lines[5]).toContain('FL+935.5mm');expect(a[1]!.lines[5]).toContain('公称H120＋後15');expect(a[1]!.mountNeedsReview).toBe(false);expect(a[2]!.lines[5]).toContain('FL+935mm');expect(a[2]!.mountNeedsReview).toBe(true);for(const x of a.slice(3,5)){expect(x.mountNeedsReview).toBe(true);expect(x.lines[5]).not.toContain('FL+');}expect(a[5]!.lines[5]).not.toContain('MIH-02C');
  const csv=(await fixturesCsvBlob(doc).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const i=csv[0]!.indexOf('FL下端参考(mm)');expect(csv[2]![i]).toBe('800.5');expect(csv[3]![i]).toBe('800.5');expect(csv[4]![i]).toBe('');expect(csv[5]![i]).toBe('');
  const svg=await (await svgBlob(doc)).text();expect(svg).toContain('data-mih02c-reference-status="valid"');expect(svg).toContain('data-mih02c-reference-status="needs-review"');expect(svg).toContain('data-mih02c-catalog-h-mm="120"');expect(svg).toContain('data-mih02c-reference-fl-top-mm="935"');
  const raw=await dxfBlob(doc).text();expect(raw).toContain('MIH02C_CATALOG_H_MM=120');expect(raw).toContain('MIH02C_REFERENCE_STATUS=VALID');expect(raw).toContain('MIH02C_REFERENCE_STATUS=NEEDS_REVIEW');expect(raw).toContain('MIH02C_FL_TOP_MM=935.5');expect(raw).toContain('MIH02C_FL_TOP_MM=935');expect(raw).toContain('MIH02C_FL_TOP_MM=UNKNOWN');expect(summaryMarkdown(doc,{issues:[],score:100})).toContain('300×450×135mm（公称H120＋後端15固定参考・作動／荷重未確認）');expect(JSON.stringify(doc)).toBe(before);
 });
});
