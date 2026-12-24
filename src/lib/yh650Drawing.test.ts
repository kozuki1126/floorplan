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
const pending:Fixture={id:'jt',name:'YH650#NW1',kind:'custom',manufacturer:'TOTO',model:'YH650#NW1',assetPresetId:'toto-yh650-white-empty-wall',shapeKey:'paper-holder-dual-empty-wall-static',width:.325,depth:.110,height:.097,placementMode:'wall',wallMountBaseElevation:.6005,phase:'new',levelId:level.id,x:2,y:0,rotation:0,color:'#eee',locked:false};
const f=planWallFixturePlacement(pending,wall,3.2)!;
const find=(node:SvgNode,role:string):SvgNode[]=>[...(node.attributes['data-role']===role?[node]:[]),...node.children.flatMap(child=>find(child,role))];const val=(node:SvgNode,key:string)=>Number(node.attributes[key]);const metadata=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);const scene=(fixtures:Fixture[])=>({...d,walls:[wall],fixtures});
describe('YH650#NW1 exact wall reference drawing',()=>{
 it('preserves true A3 1:2 exact body, local shelf and source datum only',()=>{
  const doc=scene([pending]),before=JSON.stringify(doc),svg=buildEquipmentDrawingSvg(doc,pending.id),root=parseSvg(svg),m=metadata(root);
  expect(root.attributes.width).toBe('420mm');expect(root.attributes.height).toBe('297mm');expect(root.attributes['data-scale-denominator']).toBe('2');expect(root.attributes['data-conformity']).toBe('not-certified');expect(root.attributes['data-reference-status']).toBe('fixed-envelope-match');expect(m.registeredDimensionsMm).toEqual({width:325,depth:110,height:97});expect(m.manufacturerNominalDimensionsMm).toEqual({width:325,depth:110,height:97});expect(m.fixedReferenceEnvelopeDimensionsMm).toEqual(m.registeredDimensionsMm);expect(m.manufacturerNominalDetailsMm).toMatchObject({shelfThicknessMm:15,shelfLocalBottomMm:82,shelfLocalTopMm:97,referenceMountShelfTopFLMm:700,referenceFixingPitchMm:200,referenceMountHeightNotApplied:true,actualFixingVerified:false,topSupport:false});expect(m.reference.nearSha256).toBe('60291bc8ced5099682df2c59d8643bce40eaa39ad936a1e71aa06756cd53a9af');
  const rects=find(root,'equipment-registered-envelope');expect(rects.map(e=>[val(e,'width'),val(e,'height')])).toEqual([[162.5,55],[162.5,48.5],[55,48.5]]);expect(find(root,'equipment-reference-yh650-side-cover')).toHaveLength(7);expect(find(root,'equipment-reference-yh650-shelf-bottom')).toHaveLength(2);expect(find(root,'equipment-reference-yh650-cover')).toHaveLength(2);expect(find(root,'equipment-reference-yh650-support')).toHaveLength(6);expect(find(root,'equipment-reference-yh650-shelf')).toHaveLength(1);
  const split=splitEquipmentDrawingForPdf(svg);expect(split.labels.map(x=>x.text)).toEqual(['W 325','H 97','D 110']);expect(split.shapes.length).toBe(42);const raw=buildEquipmentDrawingDxf(doc,pending.id);expect(raw).toContain('YH650_SHELF_THICKNESS_MM=15');expect(raw).toContain('YH650_SOURCE_HEIGHT_APPLIED=NO');expect(raw).toContain('YH650_PAPER_FIT=UNVERIFIED');expect(JSON.stringify(doc)).toBe(before);
 });
 it('edited and wrong-mode local sources remain generic envelope',()=>{
  for(const g of [{...f,depth:.1095},{...f,height:.0965},{...f,placementMode:'floor' as const},{...f,model:'other'},{...f,fixtureTypeId:'missing'}]){const raw=buildEquipmentDrawingSvg(scene([g]),g.id),root=parseSvg(raw);expect(metadata(root).reference).toBeNull();expect(find(root,'equipment-reference-yh650-side-cover')).toHaveLength(0);expect(splitEquipmentDrawingForPdf(raw).shapes.length).toBe(24);}
 });
 it('precise edited valid wall geometry vs strict exact source and invalid FL, prior generic unchanged',async()=>{
  const edited={...f,id:'edited',depth:.1095,y:f.y+.0005};const invalid={...f,id:'invalid',hostWallId:undefined};const gap={...f,id:'gap',y:f.y-.005};const legacy={...f,id:'legacy',assetPresetId:undefined,shapeKey:'cabinet-solid' as const,model:'generic'};const doc=scene([f,edited,invalid,gap,legacy]),before=JSON.stringify(doc),a=equipmentScheduleEntries(doc);expect(a[0]!.lines[5]).toContain('FL+600.5mm');expect(a[0]!.lines[5]).toContain('棚厚15');expect(a[0]!.mountNeedsReview).toBe(false);expect(a[1]!.lines[3]).toContain('D109.5');expect(a[1]!.lines[5]).toContain('FL+600.5mm');expect(a[1]!.mountNeedsReview).toBe(true);for(const x of a.slice(2,4)){expect(x.mountNeedsReview).toBe(true);expect(x.lines[5]).not.toContain('FL+');}expect(a[4]!.lines[5]).not.toContain('YH650#NW1');
  const csv=(await fixturesCsvBlob(doc).text()).replace(/^\uFEFF/,'').split('\r\n').map(l=>l.split(','));const ix=csv[0]!.indexOf('FL下端参考(mm)');expect(csv[1]![ix]).toBe('600.5');expect(csv[2]![ix]).toBe('600.5');expect(csv[3]![ix]).toBe('');expect(csv[4]![ix]).toBe('');const svg=await (await svgBlob(doc)).text();expect(svg).toContain('data-yh650-reference-status="valid"');expect(svg).toContain('data-yh650-reference-status="needs-review"');expect(svg).toContain('data-yh650-shelf-thickness-mm="15"');const raw=await dxfBlob(doc).text();expect(raw).toContain('YH650_SHELF_THICKNESS_MM=15');expect(raw).toContain('YH650_REFERENCE_STATUS=VALID');expect(raw).toContain('YH650_REFERENCE_STATUS=NEEDS_REVIEW');expect(raw).toContain('YH650_ACTUAL_FIXING=UNVERIFIED');expect(summaryMarkdown(doc,{issues:[],score:100})).toContain('325×110×97mm（空壁付参考・棚厚15・紙適合／荷重／固定未確認）');expect(JSON.stringify(doc)).toBe(before);
 });
});
