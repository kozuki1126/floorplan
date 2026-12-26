import {describe,expect,it} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {buildPlanSvg} from './planSvg';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {splitOverallDimensionsForPdf} from './planPdfVectorDimensions';
import {nonrectVectorBandsAreClear,nonrectVectorStrokeBands,splitNonrectOverallDimensionsForPdf} from './planPdfNonrectDimensions';
import type {Point} from '../types';

const L:Point[]=[{x:0,y:0},{x:4,y:0},{x:4,y:4},{x:8,y:4},{x:8,y:12},{x:0,y:12}];
const OBLIQUE:Point[]=[{x:1,y:1},{x:7,y:1},{x:9,y:6},{x:6,y:12},{x:1,y:9}];
const RECT:Point[]=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}];
const docFor=(points:Point[])=>makeDocument({...createDefaultProject('retail'),id:'nonrect-concept-source',name:'非矩形合成参考',frontage:10,depth:14,footprint:undefined,shellPolygon:points},[],[],[]);
const role=(r:SvgNode,name:string)=>r.children.find(n=>n.attributes['data-role']===name)!;
const draw=(points:Point[])=>{
 const doc=docFor(points),level=doc.levels[0]!.id,root=parseSvg(buildPlanSvg(doc,{levelId:level,drawingScaleMode:'jis'}));
 return {doc,level,root};
};
describe('nonrectangular A3 hybrid trial: six native existing external bounding strokes only',()=>{
 it.each([{points:L},{points:OBLIQUE}])('checks actual M/L/Z source, rejects rectangle dialect, preserves raster and input',({points})=>{
  const {doc,level,root}=draw(points),before=JSON.stringify({doc,root});
  expect(splitOverallDimensionsForPdf(root,true,true)).toBeNull();
  const split=splitNonrectOverallDimensionsForPdf(root,doc,level);
  expect(split).not.toBeNull();expect(split!.vectorLines).toHaveLength(6);
  const denom=Number(root.attributes['data-scale-denominator']),x=points.map(p=>p.x),y=points.map(p=>p.y);
  const width=(Math.max(...x)-Math.min(...x))*1000,depth=(Math.max(...y)-Math.min(...y))*1000;
  expect(split!.vectorLines[0]!.x2Mm-split!.vectorLines[0]!.x1Mm).toBeCloseTo(width/denom,7);
  expect(split!.vectorLines[3]!.y2Mm-split!.vectorLines[3]!.y1Mm).toBeCloseTo(depth/denom,7);
  const group=role(root,'overall-dimensions');expect(group.children).toHaveLength(6);
  expect(split!.rasterRoot.children).toEqual(root.children.filter(n=>n!==group));
  expect(split!.tailRoot.children).toEqual([root.children.find(n=>n.name==='defs')!,...root.children.slice(root.children.indexOf(group)+1)]);
  expect(split!.rasterRoot.children).toContain(role(root,'frontage-dimension'));
  expect(split!.rasterRoot.children).toContain(role(root,'depth-dimension'));
  expect(split!.rasterRoot.children).toContain(role(root,'scale-bar'));
  expect(split!.vectorLabels).toEqual([]);expect(split!.vectorRects).toEqual([]);
  expect(JSON.stringify({doc,root})).toBe(before);
  const bands=nonrectVectorStrokeBands(split!.vectorLines,3360,2376);expect(bands).not.toBeNull();
  expect(bands!.length).toBe(6);
  expect(nonrectVectorBandsAreClear(bands!,b=>new Uint8ClampedArray(b.width*b.height*4))).toBe(true);
  expect(nonrectVectorBandsAreClear(bands!,b=>{const a=new Uint8ClampedArray(b.width*b.height*4);a[3]=1;return a;})).toBe(false);
  expect(nonrectVectorBandsAreClear(bands!,()=>new Uint8ClampedArray(0))).toBe(false);
  expect(nonrectVectorStrokeBands(split!.vectorLines,1400,990)).toBeNull();
 });
 it('does not allow rectangle fallback or other level/scale/source identities',()=>{
  const {doc,root,level}=draw(RECT);expect(splitOverallDimensionsForPdf(root)).not.toBeNull();expect(splitNonrectOverallDimensionsForPdf(root,doc,level)).toBeNull();
  const p=draw(L);expect(splitNonrectOverallDimensionsForPdf(p.root,p.doc,'different-level')).toBeNull();
  expect(splitNonrectOverallDimensionsForPdf({...p.root,attributes:{...p.root.attributes,'data-scale-mode':'fit'}},p.doc,p.level)).toBeNull();
  expect(splitNonrectOverallDimensionsForPdf({...p.root,attributes:{...p.root.attributes,'data-footprint-failure-mode':'fail-closed'}},p.doc,p.level)).toBeNull();
  expect(splitNonrectOverallDimensionsForPdf(p.root,doc,p.level)).toBeNull();
 });
 it('fails closed on wrong native stroke or source ring and unsupported styles/identity',()=>{
  const {doc,root,level}=draw(L);
  const mutate=(fn:(r:SvgNode)=>void)=>{const next=structuredClone(root);fn(next);expect(splitNonrectOverallDimensionsForPdf(next,doc,level)).toBeNull();};
  mutate(r=>{role(r,'overall-dimensions').children[1]!.attributes.y1='0';});
  mutate(r=>{role(r,'overall-dimensions').children[2]!.attributes['stroke-width']='3';});
  mutate(r=>{role(r,'overall-dimensions').children[4]=role(r,'overall-dimensions').children[5]!;});
  mutate(r=>{role(r,'overall-dimensions').children.push(role(r,'overall-dimensions').children[0]!);});
  mutate(r=>{role(r,'overall-dimensions').attributes.transform='translate(1 0)';});
  mutate(r=>{role(r,'footprint-floor').attributes.d+=' M 10 10 L 11 10 L 11 11 Z';});
  mutate(r=>{role(r,'footprint-floor').attributes.d=role(r,'footprint-floor').attributes.d!.replace('L','Q');});
  mutate(r=>{const c=r.children.find(n=>n.name==='defs')!.children.find(n=>n.attributes.id==='plan-shell-clip')!;c.children[0]!.attributes.d='M 1 1 L 2 1 L 2 2 Z';});
  mutate(r=>{r.attributes['data-scale-svg-units-per-meter']='100';});
  mutate(r=>{role(r,'frontage-dimension').attributes['data-dimension-value-mm']='1';});
 });
 it('rejects holes/multiple rings and out-of-paper stroke bands',()=>{
  const {doc,root,level}=draw(L),base={id:'fp-test',regions:[{id:'main',outer:{id:'outer',points:L},holes:[{id:'hole',points:[{x:1,y:1},{x:1,y:2},{x:2,y:2},{x:2,y:1}]}]}]};
  const holeDoc={...doc,project:{...doc.project,footprint:{schemaVersion:4 as const,coordinateUnit:'m' as const,base,levelOverrides:[]}}};
  expect(splitNonrectOverallDimensionsForPdf(root,holeDoc,level)).toBeNull();
  const multiple={...holeDoc,project:{...holeDoc.project,footprint:{...holeDoc.project.footprint,base:{...base,regions:[{...base.regions[0]!,holes:[]},{id:'annex',outer:{id:'annex-ring',points:[{x:9,y:1},{x:10,y:1},{x:10,y:2},{x:9,y:2}]},holes:[]}]}}}};
  expect(splitNonrectOverallDimensionsForPdf(root,multiple,level)).toBeNull();
  const valid=splitNonrectOverallDimensionsForPdf(root,doc,level)!;
  expect(nonrectVectorStrokeBands(valid.vectorLines.map((l,i)=>i?l:{...l,x1Mm:-1}),3360,2376)).toBeNull();
 });
});
