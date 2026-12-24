import {describe,expect,it} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import type {Fixture} from '../types';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {equipmentDrawingFileLineage,equipmentDrawingSvgBlob,splitEquipmentDrawingForPdf,equipmentDrawingPdfBlob} from './fixtureDrawingExport';
import type {SvgNode} from './svgCanvasRenderer';
const fixture:Fixture={id:'sink-1',name:'BS2-126N',kind:'custom',levelId:'level_ground',x:1,y:1,width:1.2,depth:.6,height:.8,rotation:30,color:'#ddd',locked:false,manufacturer:'マルゼン',model:'BS2-126N',assetPresetId:'maruzen-bs2-126n',shapeKey:'sink-double-no-backguard',placementMode:'floor'};
const doc=()=>makeDocument(createDefaultProject('retail'),[],[fixture,{...fixture,id:'sink-2'}],[]);
const find=(node:SvgNode,role:string):SvgNode[]=>[...(node.attributes['data-role']===role?[node]:[]),...node.children.flatMap(child=>find(child,role))];
describe('separate equipment export contract',()=>{
 it('extracts the exact SVG envelope and dimensional labels once, leaves Japanese text raster, retains rounded bowl reference',()=>{
  const d=doc(),svg=buildEquipmentDrawingSvg(d,fixture.id);const split=splitEquipmentDrawingForPdf(svg);
  expect(split.labels.map(v=>v.text)).toEqual(['W 1200','H 800','D 600']);expect(split.labels.filter(v=>v.vertical)).toHaveLength(1);
  expect(split.shapes.filter(v=>v.kind==='rect'&&v.strokeWidth===.45).map(v=>[v.w,v.h])).toEqual([[120,60],[120,80],[60,80]]);
  const bowls=split.shapes.filter(v=>v.rx>0);expect(bowls).toHaveLength(2);expect(bowls.every(v=>v.w===54.5&&v.h===46&&v.dash.join(' ')==='1.5 1')).toBe(true);
  expect(find(split.rasterRoot,'equipment-dimension-label')).toHaveLength(0);expect(find(split.rasterRoot,'equipment-registered-envelope')).toHaveLength(0);expect(find(split.rasterRoot,'equipment-view-title')).toHaveLength(3);
  expect(()=>splitEquipmentDrawingForPdf(svg.replace('data-role="equipment-registered-envelope"','transform="scale(2)" data-role="equipment-registered-envelope"'))).toThrow();
 });
 it('uses an independent deterministic fixture-scoped file ID and does not mutate the document',async()=>{
  const d=doc(),before=JSON.stringify(d);const a=await equipmentDrawingSvgBlob(d,'sink-1').text(),b=await equipmentDrawingSvgBlob(d,'sink-2').text();
  const ma=equipmentDrawingFileLineage(a),mb=equipmentDrawingFileLineage(b);expect(ma.drawingProfile).toBe('a3-equipment-orthographic-preview');expect(ma.fixtureId).toBe('sink-1');expect(ma.levelId).toBe('level_ground');expect(ma.fileId).toMatch(/^[A-F0-9]{32}$/);expect(ma.fileId).not.toEqual(mb.fileId);expect(ma.stableIdentity).not.toEqual(mb.stableIdentity);expect(equipmentDrawingFileLineage(a)).toEqual(ma);expect(JSON.stringify(d)).toBe(before);
  expect(()=>equipmentDrawingSvgBlob(d,'missing')).toThrow();await expect(equipmentDrawingPdfBlob({...d,fixtures:[{...fixture,height:undefined}]},fixture.id)).rejects.toThrow('登録W/D/H');
 });
});
