import {describe,it,expect} from 'vitest';
import type {Point,TenantContextV1,TenantFrontageElementV1,TenantFrontageLayoutV1,TenantFrontageRectMm} from '../types';
import {deriveTenantFrontageFrame} from './tenantFrontageFrame';
import {deriveTenantFrontageLayout} from './tenantFrontageLayout';
import {buildTenantFrontageElevationSvg} from './tenantFrontageElevationSvg';

const level={id:'floor2',height:3.5,elevation:1.2345};
const src={state:'reference',label:'合成参考資料 <未承認>',documentRef:'図面 A & B',recordedOn:'2026-12-25'} as const;
const unknown={state:'unknown'} as const;
const rect=(startStationMm:number,endStationMm:number,bottomFlMm:number,topFlMm:number):TenantFrontageRectMm=>({startStationMm,endStationMm,bottomFlMm,topFlMm});
const context=(p:Point[]=[{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:0,y:12}],fronts=[2]):TenantContextV1=>{
 const vertices=p.map((v,i)=>({...v,id:'v'+i}));
 return {schemaVersion:1,coordinateUnit:'m',mode:'commercial-tenant',id:'test-unit',levelId:level.id,facilityName:'試作施設',unitName:'参考区画',evidence:src,vertices,
 edges:vertices.map((v,i)=>({id:'edge'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%vertices.length]!.id,role:fronts.includes(i)?'mall-front':'unknown',owner:'tenant',evidence:src})),primaryFrontEdgeId:'edge'+fronts[0],
 commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
};
const l=(elements:TenantFrontageElementV1[],edgeId='edge2',heightMm:number|null=2600):TenantFrontageLayoutV1=>({schemaVersion:1,coordinateUnit:'mm',id:'layout-'+edgeId,tenantId:'test-unit',levelId:level.id,edgeId,heightMm,evidence:src,elements});
const panel=(id:string,r:TenantFrontageRectMm,panelKind:'opaque'|'glass'='opaque'):TenantFrontageElementV1=>({id,kind:'panel',panelKind,rect:r,evidence:src});
const p=rect(2000,4000,0,2200);
const entries=[panel('glass',rect(0,2000,0,2600),'glass'),{id:'entry',kind:'entrance',rect:p,evidence:src},panel('above',rect(2000,4000,2200,2600)),panel('solid',rect(4000,8000,0,2600)),{id:'sign',kind:'sign',rect:rect(2100,3900,2300,2500),evidence:src},{id:'shutter',kind:'security-shutter',entranceId:'entry',pose:'closed-reference',rect:p,evidence:src},{id:'no-shape',kind:'unknown',rect:null,evidence:unknown},{id:'unknown-ref',kind:'unknown',rect:rect(5000,5500,100,300),evidence:unknown}] satisfies TenantFrontageElementV1[];
const att=(s:string,k:string)=>s.match(new RegExp(`\\s${k}="([^"]*)"`))?.[1];
const n=(s:string,k:string)=>Number(att(s,k));
const tag=(s:string,r:string)=>s.match(new RegExp(`<[^>]+data-role="${r}"[^>]*>`))?.[0]??'';
const groups=(s:string)=>[...s.matchAll(/<g data-role="component"[^>]*>\n(<rect[^>]*\/>)/g)].map(m=>({group:m[0]!.split('\n')[0]!,rect:m[1]!}));
function ok(ctx:TenantContextV1,layouts:TenantFrontageLayoutV1[],id:string){
 const r=buildTenantFrontageElevationSvg(ctx,[level],layouts,id);if(!r.ok)throw Error(JSON.stringify(r));return r;
}
describe('isolated tenant exact-scale elevation only',()=>{
 it('8m inline 1:50, exact master geometry, negative entrance, separate same-plane closed overlay, unknown schedule only',()=>{
  const c=context(),layout=l(entries),before=JSON.stringify([c,layout,level]),r=ok(c,[layout],'edge2'),s=r.svg;
  expect(r.scale).toBe(50);expect(r.omittedUnknownCount).toBe(2);expect(s).toContain('width="420mm" height="297mm" viewBox="0 0 420 297"');
  expect(s).toContain('概念・施工/承認未確認');expect(s).toContain('FL0 = 建物基準 1234.5 mm');expect(s).toContain('station 右へ減少');expect(s).toContain('&lt;未承認&gt;');expect(s).toContain('図面 A &amp; B');expect(s).toContain('2026-12-25');
  const profile=tag(s,'elevation-profile');expect(n(profile,'data-frame-paper-width')*50).toBe(8000);expect(n(profile,'data-frame-paper-height')*50).toBe(2600);
  const m=deriveTenantFrontageLayout(c,level,layout);if(!m.ok)throw Error(m.issue);
  const g=groups(s);expect(g).toHaveLength(6);expect([...s.matchAll(/data-role="component-schedule-row"/g)]).toHaveLength(8);
  for(const a of g){
   const id=att(a.group,'data-component-id'),v=m.master.elements.find(e=>e.id===id)!;
   const px=n(profile,'data-frame-paper-x'),base=n(profile,'data-frame-paper-y')+n(profile,'data-frame-paper-height');
   expect((n(a.rect,'x')-px)*50).toBeCloseTo(v.viewRect!.leftMm,8);
   expect((base-n(a.rect,'y'))*50).toBeCloseTo(v.rect!.topFlMm,8);
   expect(n(a.rect,'width')*50).toBeCloseTo(v.widthMm!,8);expect(n(a.rect,'height')*50).toBeCloseTo(v.heightMm!,8);
   expect(n(a.group,'data-station-start-mm')).toBe(v.rect!.startStationMm);
  }
  const ent=g.find(x=>att(x.group,'data-component-id')==='entry')!, shut=g.find(x=>att(x.group,'data-component-id')==='shutter')!;
  expect(att(ent.rect,'fill')).toBe('none');expect(att(shut.group,'data-entrance-id')).toBe('entry');
  expect(['x','y','width','height'].map(k=>att(ent.rect,k))).toEqual(['x','y','width','height'].map(k=>att(shut.rect,k)));
  expect(g.some(x=>att(x.group,'data-component-id')==='unknown-ref')).toBe(false);
  expect(s).toContain('未確認・図示なし');expect(s).toContain('data-component-id="unknown-ref"');expect(s).toContain('未確認');
  const callouts=[...s.matchAll(/<g data-role="component-callout"[^>]*>/g)].map(m=>m[0]!);
  expect(callouts.map(t=>att(t,'data-component-id')).sort()).toEqual(['above','entry','shutter','sign']);
  expect(new Set(callouts.map(t=>att(t,'data-reference-x'))).size).toBe(4);
  const printed=[...s.matchAll(/<text[^>]+data-role="component-mark"[^>]*>/g)].map(m=>att(m[0],'data-component-id'));
  expect([...printed,...callouts.map(t=>att(t,'data-component-id'))].sort()).toEqual(['above','entry','glass','shutter','sign','solid']);
  const witnesses=[...s.matchAll(/<g data-role="station-witness"[^>]*>/g)].map(m=>m[0]!);
  expect(witnesses.map(t=>n(t,'data-station-mm-exact'))).toEqual([8000,4000,3900,2100,2000,0]);
  const intervals=[...s.matchAll(/<g data-role="station-interval"[^>]*>/g)].map(m=>m[0]!);
  expect(intervals.map(t=>n(t,'data-width-mm-exact'))).toEqual([4000,100,1800,100,2000]);
  expect(s).toContain('密集station・区間寸法は構成表参照');
  expect(JSON.stringify([c,layout,level])).toBe(before);
 });
 it('L distinct authored 12m and 4m edges are independent physical sheets, latter shared no approval 1:20',()=>{
  const c=context([{x:0,y:0},{x:8,y:0},{x:8,y:12},{x:4,y:12},{x:4,y:7},{x:0,y:7}],[1,2]);c.edges[2]!.owner='shared';
  const ls=[l([panel('a',rect(0,12000,0,2600))],'edge1'),l([panel('b',rect(0,4000,0,2600))],'edge2')];
  const a=ok(c,ls,'edge1'),b=ok(c,ls,'edge2');
  expect(a.scale).toBe(50);expect(b.scale).toBe(20);expect(b.svg).toContain('共用（権限未確認）');
  expect(n(tag(b.svg,'elevation-profile'),'data-frame-paper-width')*20).toBe(4000);
  expect(n(tag(b.svg,'elevation-profile'),'data-frame-paper-height')*20).toBe(2600);
  expect(groups(a.svg).map(x=>att(x.group,'data-component-id'))).toEqual(['a']);expect(groups(b.svg).map(x=>att(x.group,'data-component-id'))).toEqual(['b']);
 });
 it('diagonal exact endpoint; no rounding geometry and negative ring station direction',()=>{
  const c=context([{x:.0001,y:.0002},{x:2,y:7},{x:5.1234,y:3.9876}],[0]);
  const f=deriveTenantFrontageFrame(c,level,'edge0');if(!f.ok)throw Error(f.issue);
  const width=f.frame.lengthMmExact;expect(width).not.toBe(Math.round(width*10)/10);
  const r=ok(c,[l([panel('diag',rect(.1,width,.1,2600))],'edge0')],'edge0'),g=groups(r.svg)[0]!;
  expect(n(g.group,'data-station-end-mm')).toBe(width);expect(n(g.rect,'width')*r.scale).toBeCloseTo(width-.1,8);
  expect(r.svg).toContain('station 右へ増加');expect(r.svg).toContain('丸め');
  expect(r.svg).toMatch(/data-role="station-witness" data-station-mm-exact="0.1" data-label-mode="schedule-reference"/);
  expect(r.svg).toMatch(/data-role="station-interval" data-first-mm-exact="0" data-last-mm-exact="0.1" data-width-mm-exact="0.1" data-label-mode="schedule-reference"/);
 });
 it('fails closed on stale/landlord/owner unknown/missing exact height/unsupported fit instead of substituting or clipping',()=>{
  const c=context(),ls=[l(entries)],build=(id:string,layouts=ls)=>buildTenantFrontageElevationSvg(c,[level],layouts,id);
  expect(build('')).toMatchObject({ok:false,issue:'invalid-selection'});expect(build('stale')).toMatchObject({ok:false,issue:'selected-layout-hold'});
  c.edges[2]!.owner='unknown';expect(build('edge2')).toMatchObject({ok:false,issue:'selected-layout-hold',reason:'owner-unconfirmed'});
  c.edges[2]!.owner='landlord';expect(build('edge2')).toMatchObject({ok:false,issue:'selected-layout-hold',reason:'landlord-reference-only'});
  c.edges[2]!.owner='tenant';expect(build('edge2',[l(entries,'edge2',null)])).toMatchObject({ok:false,issue:'unknown-height'});
  const wide=context([{x:0,y:0},{x:20,y:0},{x:20,y:12},{x:0,y:12}]);expect(buildTenantFrontageElevationSvg(wide,[level],[l([panel('big',rect(0,20000,0,2600))])],'edge2')).toMatchObject({ok:false,issue:'scale-hold'});
  expect(build('edge2',[...ls,...ls])).toMatchObject({ok:false,issue:'invalid-collection'});
 });
 it('keeps 1:20 scale honest when external identifiers cannot fit above a tall narrow face',()=>{
  const c=context([{x:0,y:0},{x:4,y:0},{x:4,y:12},{x:0,y:12}]);
  const opening=rect(1000,2000,0,2100);
  const r=buildTenantFrontageElevationSvg(c,[level],[l([{id:'door',kind:'entrance',rect:opening,evidence:src},{id:'closed',kind:'security-shutter',rect:opening,entranceId:'door',pose:'closed-reference',evidence:src}])],'edge2');
  expect(r).toMatchObject({ok:false,issue:'sheet-content-hold',reason:'component-callout-headroom'});expect('svg'in r).toBe(false);
 });
 it('fails closed if physically same reference x prevents distinct callout stems',()=>{
  const a=panel('tiny-a',rect(1000,1050,0,100)),b=panel('tiny-b',rect(1000,1050,200,300));
  const r=buildTenantFrontageElevationSvg(context(),[level],[l([a,b])],'edge2');
  expect(r).toMatchObject({ok:false,issue:'sheet-content-hold',reason:'component-callout-anchor-collision'});
 });
 it('explicitly holds overflowing schedule/source rather than truncating authored text or fitting smaller type',()=>{
  const e=Array.from({length:24},(_,i)=>({id:'u'+i,kind:'unknown',rect:null,evidence:{state:'reference',label:'出典'+i+'資料'.repeat(120)}} as const));
  const r=buildTenantFrontageElevationSvg(context(),[level],[l(e)],'edge2');
  expect(r).toMatchObject({ok:false,issue:'sheet-content-hold'});expect('svg'in r).toBe(false);
 });
});
