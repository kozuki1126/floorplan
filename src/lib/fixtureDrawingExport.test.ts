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

it('keeps lateral reference line order and physical geometry native without touching the old BS2 contract',()=>{
 const lateral:Fixture={...fixture,id:'lateral',name:'61-830-39-2',kind:'shelf',manufacturer:'ストア・エキスプレス',model:'61-830-39-2',assetPresetId:'storeexpress-lateral-showcase-90-180',shapeKey:'lateral-glass-showcase-closed',width:.954,depth:.419,height:1.8};
 const d=makeDocument(createDefaultProject('retail'),[],[lateral,{...lateral,id:'old',shapeKey:'shelf-glass'},fixture],[]);
 const comparison=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,lateral.id));expect(comparison.labels.map(x=>x.text)).toEqual(['W 954','H 1800','D 419']);
 expect(comparison.shapes.filter(x=>x.kind==='rect'&&x.strokeWidth===.45).map(x=>[x.w,x.h])).toEqual([[47.7,20.95],[47.7,90],[20.95,90]]);
 expect(comparison.shapes.filter(x=>x.kind==='rect'&&x.w===23.1&&x.h===70.9)).toHaveLength(2);
 const old=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,'old'));expect(old.shapes.filter(x=>x.dash.length&&x.strokeWidth===.25)).toHaveLength(1); // legend only
 expect(comparison.shapes.length-old.shapes.length).toBe(28); // all validated lateral paths
 expect(find(comparison.rasterRoot,'equipment-lateral-nominal-facts')).toHaveLength(1);
 const firstEnvelope=comparison.shapes.findIndex(x=>x.kind==='rect'&&x.strokeWidth===.45);expect(comparison.shapes.slice(3,firstEnvelope).every(x=>x.dash.length>0)).toBe(true);
 const bs2=splitEquipmentDrawingForPdf(buildEquipmentDrawingSvg(d,fixture.id));expect(bs2.labels.map(x=>x.text)).toEqual(['W 1200','H 800','D 600']);expect(bs2.shapes.filter(x=>x.rx>0)).toHaveLength(2);
});
