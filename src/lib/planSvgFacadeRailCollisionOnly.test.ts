import { createHash } from 'node:crypto';
import {describe,it,expect} from 'vitest';
import denseRaw from '../../evidence/round14/fixtures/round14-34-zone.floorplan.json?raw';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {buildPlanSvg} from './planSvg';
const sha=(ss:string[])=>createHash('sha256').update(ss.join('')).digest('hex');
const labelTags=(svg:string)=>new Map([...svg.matchAll(/<g data-zone-label="(\d+)"[^>]*>[\s\S]*?<\/g>/g)].map(m=>[Number(m[1]),m[0]]));
const leaderTags=(svg:string)=>new Map([...svg.matchAll(/<path data-role="zone-leader" data-zone-leader="(\d+)"[^>]*\/>/g)].map(m=>[Number(m[1]),m[0]]));
const roles=(svg:string,role:string)=>[...svg.matchAll(new RegExp(`<[^>]+data-role="${role}"[^>]*>`,'g'))].map(m=>m[0]!);
const attr=(t:string,key:string)=>t.match(new RegExp(`\\s${key}="([^"]+)"`))?.[1];
const n=(t:string,key:string)=>Number(attr(t,key));
const rect=(t:string)=>['x','y','width','height'].map(k=>n(t,'data-label-screen-'+k)) as [number,number,number,number];
type R=[number,number,number,number];
const overlap=(a:R,b:R)=>Math.max(0,Math.min(a[0]+a[2],b[0]+b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[1]+a[3],b[1]+b[3])-Math.max(a[1],b[1]));
const routeRects=(t:string):R[]=>{
 const path=attr(t,'d')??'';
 const points=[...path.matchAll(/[ML] ([^ ]+) ([^ ]+)/g)].map(m=>[Number(m[1]),Number(m[2])] as const);
 return points.slice(1).map((q,i)=>{const p=points[i]!;return [Math.min(p[0],q[0])-4,Math.min(p[1],q[1])-4,Math.abs(p[0]-q[0])+8,Math.abs(p[1]-q[1])+8]});
};
const exactUnchanged=(m:Map<number,string>,i:number,h:string)=>expect(sha([...m].filter(([k])=>k!==i).map(([,v])=>v))).toBe(h);
describe('bottom facade collision-only conservative repair',()=>{
 it('fixes MRS actual zone5 only; all other original labels and leader paths/metadata byte-exact',async()=>{
  expect(await loadBusinessSample('convenience-mrs060-closed-freezer-trial',false,raw=>{
   const d=parseDocument(raw)!;const before=JSON.stringify(d);const svg=buildPlanSvg(d);expect(JSON.stringify(d)).toBe(before);
   const ls=labelTags(svg),rs=leaderTags(svg);
   expect(ls.size).toBe(5);expect(rs.size).toBe(5);
   exactUnchanged(ls,5,'e5705d8c6fd231d963ff54fbc5ce41dae7effcbc80e29f5732f91ed00513081c');
   exactUnchanged(rs,5,'e8f83f49fb8bcc57b5bf17e25cd70269d348fbc57ffb14286c984be4ba173b97');
   const target=ls.get(5)!,lead=rs.get(5)!;
   expect(target).toContain('data-facade-rail-repair="relocated"');expect(target).toContain('5. 出入口 z5');
   expect(rect(target).slice(2)).toEqual([100.6,30]);expect(lead).toContain('data-route-clear="true"');expect(n(lead,'data-route-clearance')).toBeGreaterThanOrEqual(8);
   const a=rect(target);for(const [id,t] of ls){if(id!==5)expect(overlap(a,rect(t))).toBe(0);}
   for(const [id,t] of rs){if(id!==5)for(const r of routeRects(t)){expect(overlap(a,r)).toBe(0);for(const q of routeRects(lead))expect(overlap(q,r)).toBe(0);}}
   for(const [id,t] of ls){if(id!==5)for(const q of routeRects(lead))expect(overlap(q,rect(t))).toBe(0);}
   for(const [row,halfWidth]of [[roles(svg,'facade-design-label')[0]!,140],[roles(svg,'facade-material-signage-schedule').find(t=>t.startsWith('<text'))!,260],[roles(svg,'street-label')[0]!,72]] as const){
    const x=n(row,'x'),y=n(row,'y');expect(overlap(a,[x-halfWidth,y-16,halfWidth*2,24])).toBe(0);for(const q of routeRects(lead))expect(overlap(q,[x-halfWidth,y-16,halfWidth*2,24])).toBe(0);
   }
   expect(svg).toContain('data-scale-denominator="100"');expect(svg).toContain('data-role="zone-schedule-scale-footer"');
   return true;
  })).toBe(true);
 },30000);
 it('rejects forced crowded wide-legal fallback; all 34 names, old legal other positions and leaders untouched',()=>{
  const d=parseDocument(denseRaw)!;const before=JSON.stringify(d);const svg=buildPlanSvg(d);expect(JSON.stringify(d)).toBe(before);
  const ls=labelTags(svg),rs=leaderTags(svg);expect(ls.size).toBe(34);expect(rs.size).toBe(34);
  exactUnchanged(ls,30,'5128b14b1bd8dcd5deee22057eee64f966d40e626ca3a3089ff521dc52fd2495');
  exactUnchanged(rs,30,'f00483c019d1f4dbed274fc1d87a5f0d6158340ca6a5e8a7b4163c03c46bf5f6');
  const target=ls.get(30)!;expect(target).toContain('30. 区画30 惣菜');
  expect(target).toContain('data-facade-rail-repair="unresolved"');
  expect(sha([target.replace(' data-facade-rail-repair="unresolved"','')])).toBe('fa0a633d89bbf1188af609d72b4fa88417195eec9a701aa6cc1e60d5d0b39fd4');
  expect(sha([rs.get(30)!])).toBe('f302abc456fee103535ea5ded34b4d990a53909520b4bb579fe373363ee78083');
  expect(overlap(rect(target),rect(ls.get(1)!))).toBe(0);
  expect(svg).toContain('尺度 1:100（A3 100%） · 入口側を下 · 対象階 1階 · 3列継続');
 });
});
