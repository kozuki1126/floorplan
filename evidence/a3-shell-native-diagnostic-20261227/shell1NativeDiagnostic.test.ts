/** Standalone test recipe; do not run until root grants CPU. */
import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import type {FloorplanDocument,Point} from '../types';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {observeShell1,inspectExactShell1Root,makeShell1Mask,verifyShell1Planes} from './shell1NativeDiagnostic';
const fixture=(name:string)=>JSON.parse(readFileSync(new URL('./openingMarkDiagnosticFixtures/'+name+'.json',import.meta.url),'utf8')) as FloorplanDocument;
const ref=(name:string)=>{const d=fixture(name);return {...d,project:{...d.project,id:'shell1-'+name+'-n',name:'SHELL1 annotation-off reference '+name},viewSettings:{...d.viewSettings,layers:{...d.viewSettings.layers,annotations:false}}}};
function oblique(){const d=makeDocument({...createDefaultProject('retail'),id:'shell1-oblique-n',name:'SHELL1 斜交外形参考',frontage:10,depth:14,footprint:undefined,shellPolygon:[{x:1,y:1},{x:7,y:1},{x:9,y:6},{x:6,y:12},{x:1,y:9}]},[],[],[]);
 return {...d,updatedAt:'2026-12-26T09:30:00.000Z',viewSettings:{...d.viewSettings,layers:{...d.viewSettings.layers,annotations:false}}}}
const tuples=(p:Point[])=>p.map(a=>[a.x,a.y]);
const expected=[
 ['dwp-50',50,[[86.1,77.5],[206.1,77.5],[206.1,177.5],[86.1,177.5]]],
 ['dwp-100',100,[[106.1,67.5],[186.1,67.5],[186.1,187.5],[106.1,187.5]]],
 ['oblique',100,[[106.1,67.5],[166.1,67.5],[186.1,117.5],[156.1,177.5],[106.1,147.5]]],
] as const;
describe('SHELL1 exact independent M1 reference',()=>{
 it.each(expected)('matches predeclared paper geometry, no other node removed: %s',(name,den,points)=>{
  const d=name==='oblique'?oblique():ref(name),before=JSON.stringify(d),level=d.levels[0]!.id,{plan}=observeShell1(d,level,'annotation-off-reference');
  expect(plan.denominator).toBe(den);expect(plan.points).toHaveLength(points.length);
  for(const [i,p] of tuples(plan.points).entries()){expect(p[0]).toBeCloseTo(points[i]![0],7);expect(p[1]).toBeCloseTo(points[i]![1],7)}
  expect(plan.rasterRoot.children).toEqual(plan.root.children.filter(n=>n.attributes['data-role']!=='footprint-shell-outline'));
  const index=plan.root.children.findIndex(n=>n.attributes['data-role']==='footprint-shell-outline');
  expect(plan.lateRoot.children).toEqual([plan.root.children.find(n=>n.name==='defs'),...plan.root.children.slice(index+1)]);
  expect(JSON.stringify(d)).toBe(before);
 });
 it.each(['dwp-50','dwp-100'])('annotated control contains the later facade group, not an M1 writer reference: %s',name=>{
  const d=fixture(name),level=d.levels[0]!.id,{plan}=observeShell1(d,level,'annotated-control');expect(plan.lateRoot.children.some(n=>n.attributes['data-role']==='facade-design-plan')).toBe(true);
  expect(()=>observeShell1(d,level,'annotation-off-reference')).toThrow(/annotations mode/);
 });
 it('rejects derived E01 segmented shell',()=>{const d=fixture('e01');expect(()=>observeShell1(d,d.levels[0]!.id,'annotated-control')).toThrow(/segmented|unique shell/);});
 it('fails closed on literal source mutations and source identity',()=>{
  const d=ref('dwp-50'),level=d.levels[0]!.id,{plan}=observeShell1(d,level,'annotation-off-reference');
  const probe=(mutate:(r:typeof plan.root)=>void)=>{const r=structuredClone(plan.root);mutate(r);expect(()=>inspectExactShell1Root(d,level,r,'annotation-off-reference')).toThrow(/SHELL1 HOLD/)};
  const target=(r:typeof plan.root)=>r.children.find(n=>n.attributes['data-role']==='footprint-shell-outline')!;
  const floor=(r:typeof plan.root)=>r.children.find(n=>n.attributes['data-role']==='footprint-floor')!;
  probe(r=>{target(r).attributes['stroke-width']='3.01'});
  probe(r=>{target(r).attributes['stroke-linejoin']='miter'});
  probe(r=>{target(r).attributes.transform='translate(1 0)'});
  probe(r=>{target(r).attributes.d=target(r).attributes.d!.replace(' Z','')});
  probe(r=>{floor(r).attributes.d+=' M 1 1 L 2 2 Z'});
  probe(r=>{r.attributes['data-scale-svg-units-per-meter']='66'});
  probe(r=>{r.attributes['data-document-revision']='stale'});
  probe(r=>{r.children.push(structuredClone(target(r)))});
  probe(r=>{r.children.push({name:'use',attributes:{href:'#x'},children:[],text:''})});
  expect(()=>inspectExactShell1Root(d,'wrong',plan.root,'annotation-off-reference')).toThrow(/level/);
  expect(()=>inspectExactShell1Root({...d,project:{...d.project,footprint:undefined}},level,plan.root,'annotation-off-reference')).toThrow(/footprint/);
 });
 it('analytical mask and exact alpha/non-target oracle synthetic plane, not real rendering',()=>{
  const points=[{x:10,y:10},{x:20,y:10},{x:20,y:20},{x:10,y:20}],W=3360,H=2376;
  const a=new Uint8ClampedArray(W*H*4),b=new Uint8ClampedArray(a.length),late=new Uint8ClampedArray(a.length);a.fill(255);b.fill(255);
  const i=(x:number,y:number)=>4*(Math.floor(y*8)*W+Math.floor(x*8));
  const pointsOnEdges=[[15,10],[20,15],[15,20],[10,15]] as const;
  for(const [x,y] of pointsOnEdges)b[i(x,y)]=0;
  const v=verifyShell1Planes(points,a,b,late);expect(v.changed).toBe(4);expect(v.changedPerEdge).toEqual([1,1,1,1]);
  expect(makeShell1Mask(points)[i(15,10)/4]).toBe(1);expect(makeShell1Mask(points)[i(15,15)/4]).toBe(0);
  late[i(15,10)+3]=1;expect(()=>verifyShell1Planes(points,a,b,late)).toThrow(/late painter/);late[i(15,10)+3]=0;
  b[i(15,15)]=0;expect(()=>verifyShell1Planes(points,a,b,late)).toThrow(/non-target/);b[i(15,15)]=255;
  b[i(15,10)]=255;expect(()=>verifyShell1Planes(points,a,b,late)).toThrow(/invisible/);
 });
});
