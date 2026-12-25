import {describe,it,expect} from 'vitest';
import {dxfBlob} from './exporters';
import {makeDocument} from './storage';
import {createDefaultProject} from '../data/templates';
import {fixturePolygon} from './geometry';
import type {Fixture} from '../types';
const create=()=>makeDocument(createDefaultProject('retail'),[],[],[]);
const fixture=(d:ReturnType<typeof create>,e:Partial<Fixture>={}):Fixture=>({id:'f',name:'Reference',kind:'counter',levelId:d.levels[0]!.id,color:'#888',locked:false,placementMode:'floor',x:1.9715,y:.772,width:.857,depth:.656,height:1.7,rotation:0,...e});
const lines=(s:string)=>s.split('0\r\nLINE\r\n').slice(1).map(e=>e.split('\r\n')).filter(t=>t[0]==='8'&&t[1]==='FIXTURE').map(t=>[t[3],t[5],t[9],t[11]]);
const numeric=(raw:string[][])=>raw.map(a=>a.map(Number));
describe('architectural DXF fixture projected vertex precision, R12 metre',()=>{
 it('MPR-sized half-mm anchor keeps physical 857 mm width, 656 mm depth and source unchanged',async()=>{
  const d=create();d.fixtures=[fixture(d)];const original=JSON.stringify(d);const raw=await dxfBlob(d).text(),l=lines(raw),a=numeric(l),xs=a.flatMap(q=>[q[0]!,q[2]!]),ys=a.flatMap(q=>[q[1]!,q[3]!]);
  expect(Math.min(...xs)).toBe(1.9715);expect(Math.max(...xs)).toBe(2.8285);expect((Math.max(...xs)-Math.min(...xs))*1000).toBeCloseTo(857,8);expect((Math.max(...ys)-Math.min(...ys))*1000).toBeCloseTo(656,8);
  expect(l.every(e=>e.every(v=>/^-?\d+\.\d{4}$/.test(v)))).toBe(true);
  expect(raw).toContain('AC1009');expect(raw).toContain('REG_W_MM=857');expect(raw).toContain('REG_D_MM=656');expect(raw).toContain('PLAN_X_WIDTH_MM=857');expect(JSON.stringify(d)).toBe(original);
 });
 it('integer-mm vertices retain legacy three-decimal serialization including 90-degree orientation',async()=>{
  for(const angle of [0,90,180,270]){const d=create(),f=fixture(d,{x:2,y:1,width:1.2,depth:.6,rotation:angle});d.fixtures=[f];const raw=await dxfBlob(d).text();const expected=fixturePolygon(f).map((p,i,ps)=>[p.x,d.project.depth-p.y,ps[(i+1)%ps.length]!.x,d.project.depth-ps[(i+1)%ps.length]!.y].map(v=>v.toFixed(3)));expect(lines(raw)).toEqual(expected);}
 });
 it('fractional authored position rotated37.125 preserves true vertices within 0.05 mm per axis, not rounded AABB',async()=>{
  const d=create(),f=fixture(d,{x:7.0005,y:2.45,width:1.5,depth:.6,rotation:37.125});d.fixtures=[f];const raw=await dxfBlob(d).text(),l=numeric(lines(raw));const expected=fixturePolygon(f).map((p,i,ps)=>[p.x,d.project.depth-p.y,ps[(i+1)%ps.length]!.x,d.project.depth-ps[(i+1)%ps.length]!.y]);expect(l).toHaveLength(4);l.forEach((q,i)=>q.forEach((v,j)=>expect(Math.abs(v-expected[i]![j]!)).toBeLessThanOrEqual(.000050000001)));expect(raw).toContain('XY_ANCHOR=UNROTATED_TOP_LEFT');expect(raw).toContain('REG_W_MM=1500');expect(raw).toContain('REG_D_MM=600');
 });
 it('integer-authored XY/W/D retains legacy 3dp at arbitrary rotation37.125 even with fractional height',async()=>{
  const d=create(),f=fixture(d,{x:7,y:2.45,width:1.5,depth:.6,height:.9503,rotation:37.125});d.fixtures=[f];const raw=await dxfBlob(d).text();const expected=fixturePolygon(f).map((p,i,ps)=>[p.x,d.project.depth-p.y,ps[(i+1)%ps.length]!.x,d.project.depth-ps[(i+1)%ps.length]!.y].map(v=>v.toFixed(3)));expect(lines(raw)).toEqual(expected);expect(raw).toContain('REG_H_MM=950.3');
 });
 it('fractional Y anchor alone preserves 0.1 mm without changing integer dimensions',async()=>{
  const d=create();d.fixtures=[fixture(d,{x:2,y:.7725})];const raw=await dxfBlob(d).text(),l=lines(raw);expect(l.every(e=>e.every(v=>/^-?\d+\.\d{4}$/.test(v)))).toBe(true);const pts=numeric(l).flatMap(q=>[q[1]!,q[3]!]);expect(Math.max(...pts)).toBeCloseTo(d.project.depth-.7725,8);expect((Math.max(...pts)-Math.min(...pts))*1000).toBeCloseTo(656,8);
 });
 it('existing sub-mm authored dimensions retain six decimals and exact half-mm depth',async()=>{
  const d=create();d.fixtures=[fixture(d,{x:1,y:1,width:.423,depth:.4745})];const raw=await dxfBlob(d).text(),l=lines(raw);expect(l.every(e=>e.every(v=>/^-?\d+\.\d{6}$/.test(v)))).toBe(true);const q=numeric(l).flatMap(e=>[e[1]!,e[3]!]);expect((Math.max(...q)-Math.min(...q))*1000).toBeCloseTo(474.5,8);expect(raw).toContain('REG_D_MM=474.5');
 });
});
