import {describe,it,expect} from 'vitest';
import type {Point,TenantContextV1,TenantFrontageElementV1,TenantFrontageLayoutV1,TenantFrontageRectMm} from '../types';
import {deriveTenantFrontageFrame} from './tenantFrontageFrame';
import {deriveTenantFrontageLayout} from './tenantFrontageLayout';
import {buildTenantFrontageElevationSvg,planTenantFlLevelChain} from './tenantFrontageElevationSvg';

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
 it('rebuilds at explicit physical 1:50 only when 1:20 callout headroom is insufficient',()=>{
  const c=context([{x:0,y:0},{x:4,y:0},{x:4,y:12},{x:0,y:12}]);
  const opening=rect(1000,2000,0,2100);
  const layout=l([{id:'door',kind:'entrance',rect:opening,evidence:src},{id:'closed',kind:'security-shutter',rect:opening,entranceId:'door',pose:'closed-reference',evidence:src}]),before=JSON.stringify([c,layout]);
  const r=ok(c,[layout],'edge2');
  expect(r.scale).toBe(50);expect(r.svg).toContain('A3 ｜ 1:50 ｜ mm');expect(r.svg).not.toContain('1:20');
  const profile=tag(r.svg,'elevation-profile');expect(n(profile,'data-frame-paper-width')*50).toBe(4000);expect(n(profile,'data-frame-paper-height')*50).toBe(2600);
  expect(groups(r.svg).map(x=>n(x.rect,'width')*50)).toEqual([1000,1000]);
  const calls=[...r.svg.matchAll(/<g data-role="component-callout"[^>]*>/g)].map(m=>m[0]!);
  expect(calls).toHaveLength(2);expect(new Set(calls.map(x=>att(x,'data-reference-x'))).size).toBe(2);
  expect(JSON.stringify([c,layout])).toBe(before);
 });
 it('keeps original headroom HOLD if 1:50 face is too small or annotation anchors still collide',()=>{
  const narrow=context([{x:0,y:0},{x:.9,y:0},{x:.9,y:12},{x:0,y:12}]);
  const opening=rect(100,700,0,2100);
  const a=buildTenantFrontageElevationSvg(narrow,[level],[l([{id:'door',kind:'entrance',rect:opening,evidence:src},{id:'closed',kind:'security-shutter',rect:opening,entranceId:'door',pose:'closed-reference',evidence:src}])],'edge2');
  const c=context([{x:0,y:0},{x:4,y:0},{x:4,y:12},{x:0,y:12}]);
  const b=buildTenantFrontageElevationSvg(c,[level],[l([panel('tiny-a',rect(1000,1050,0,100)),panel('tiny-b',rect(1000,1050,200,300))])],'edge2');
  for(const r of [a,b]){expect(r).toMatchObject({ok:false,issue:'sheet-content-hold',reason:'component-callout-headroom'});expect('svg'in r).toBe(false);}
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

describe('app-authored full UUID schedule lines',()=>{
 const uuids=[
  'frontage-457f5d34-03dd-45ed-9df9-7dd18755575b',
  'frontage-daa1fedf-5497-4ba2-afca-d651bcce7d03',
  'frontage-d854445b-476e-42c0-95f8-c9fdfba2fd23',
  'frontage-5ed9bf78-eeaa-4987-bf9d-2fb7df008dc6',
 ];
 const sample:TenantFrontageElementV1[]=[
  panel(uuids[0]!,rect(0,2000.1,0,2600),'glass'),
  {id:uuids[1]!,kind:'entrance',rect:rect(2000.1,3600.1,0,2100),evidence:unknown},
  {id:uuids[2]!,kind:'sign',rect:rect(2000.1,3600.1,2200,2490),evidence:unknown},
  {id:uuids[3]!,kind:'security-shutter',entranceId:uuids[1]!,pose:'closed-reference',rect:rect(2000.1,3600.1,0,2100),evidence:unknown},
 ];
 const rowGroups=(svg:string)=>[...svg.matchAll(/<g data-role="component-schedule-row"[^>]*>([\s\S]*?)<\/g>/g)].map(m=>m[0]!);
 it('uses two exact source ID lines, existing glyph size and physical geometry; dynamic rows fit sources',()=>{
  const ctx=context(),layout=l(sample),before=JSON.stringify([ctx,layout]),r=ok(ctx,[layout],'edge2'),s=r.svg;
  expect(r.scale).toBe(50);expect(n(tag(s,'elevation-profile'),'data-frame-paper-width')*50).toBe(8000);
  const rows=rowGroups(s);expect(rows).toHaveLength(4);
  const firstY:number[]=[];
  for(const [i,row] of rows.entries()){
   const id=uuids[i]!;expect(att(row.split('\n')[0]!,'data-component-id')).toBe(id);
   const parts=[...row.matchAll(/<text[^>]*data-role="component-id-line"[^>]*>([^<]+)<\/text>/g)];
   expect(parts).toHaveLength(2);expect(parts.map(x=>x[1]).join('')).toBe(id);expect(parts[0]![1]!.length).toBe(28);expect(parts[1]![1]!.length).toBe(17);
   expect(parts.every(x=>n(x[0],'font-size')===2.6&&x[1]!.length*2.6<=77&&n(x[0],'x')===25)).toBe(true);
   const y=n(parts[0]![0],'y');firstY.push(y);expect(n(parts[1]![0],'y')-y).toBeCloseTo(4.6,8);
   const separator=row.match(/<line[^>]+\/>/)![0];expect(n(separator,'y1')-y).toBeCloseTo(5.8,8);
  }
  for(let i=1;i<firstY.length;i++)expect(firstY[i]!-firstY[i-1]!).toBeCloseTo(9.2,8);
  expect(s).toContain('data-entrance-id="'+uuids[1]+'"');expect(s).toContain('data-station-start-mm="2000.1"');expect(s).toContain('data-station-end-mm="3600.1"');
  const heading=s.match(/<text[^>]+>根拠参照（出典記載は承認・現地測定の保証ではない）<\/text>/)![0];
  expect(n(heading,'y')).toBeCloseTo(243.4,8);
  expect(n(heading,'y')).toBeGreaterThan(firstY.at(-1)!+5.8+2);
  expect(JSON.stringify([ctx,layout])).toBe(before);
 });
 it('mixed short and UUID rows retain one-line size where possible; unknown ID remains exact and no shape',()=>{
  const e:TenantFrontageElementV1={id:uuids[0]!,kind:'unknown',rect:null,evidence:unknown};
  const r=ok(context(),[l([panel('short',rect(0,8000,0,2600)),e])],'edge2'),rows=rowGroups(r.svg);
  expect(rows[0]).not.toContain('component-id-line');expect(rows[0]).toContain('>short</text>');
  expect(rows[1]).toContain('component-id-line');expect(rows[1]).toContain('data-component-id="'+uuids[0]+'"');
  expect(groups(r.svg)).toHaveLength(1);
 });
 it('arbitrary overlong and non-v4 IDs remain HOLD; wrapped capacity retains strict footer gate',()=>{
  const build=(es:TenantFrontageElementV1[])=>buildTenantFrontageElevationSvg(context(),[level],[l(es)],'edge2');
  for(const id of ['x'.repeat(45),uuids[0]!.replace('-45ed-','-55ed-')]){
   expect(build([panel(id,rect(0,8000,0,2600))])).toMatchObject({ok:false,issue:'sheet-content-hold',reason:'component-table-text:'+id});
  }
  const many=Array.from({length:12},(_,i)=>({id:'frontage-00000000-0000-4000-8000-'+String(i).padStart(12,'0'),kind:'unknown' as const,rect:null,evidence:unknown}));
  expect(build(many)).toMatchObject({ok:false,issue:'sheet-content-hold',reason:'rows-or-source-register'});
 });
 it('corner 7m overlapping components plus full UUID rows fit independently at 1:50',()=>{
  const c=context([{x:0,y:0},{x:8,y:0},{x:8,y:5},{x:5,y:5},{x:5,y:12},{x:0,y:12}],[3]);c.edges[3]!.owner='shared';
  const layout=l(sample,'edge3'),before=JSON.stringify([c,layout]),r=ok(c,[layout],'edge3');
  expect(r.scale).toBe(50);expect(r.svg).toContain('共用（権限未確認）');expect(r.svg).toContain('A3 ｜ 1:50 ｜ mm');
  const profile=tag(r.svg,'elevation-profile');expect(n(profile,'data-frame-paper-width')*50).toBe(7000);expect(n(profile,'data-frame-paper-height')*50).toBe(2600);
  const rows=rowGroups(r.svg);expect(rows).toHaveLength(4);
  for(const [i,row] of rows.entries())expect([...row.matchAll(/<text[^>]*data-role="component-id-line"[^>]*>([^<]+)<\/text>/g)].map(m=>m[1]).join('')).toBe(uuids[i]);
  const calls=[...r.svg.matchAll(/<g data-role="component-callout"[^>]*>/g)].map(m=>m[0]!);
  expect(new Set(calls.map(x=>att(x,'data-reference-x'))).size).toBe(calls.length);expect(calls.length).toBeGreaterThan(0);
  expect(JSON.stringify([c,layout])).toBe(before);
 });
});

describe('A3 physical print calibration witness',()=>{
 it.each([[4,20,1000],[8,50,2500]] as const)('keeps scale and existing geometry, %sm at 1:%s maps 50 paper mm to %s model mm',(width,scale,model)=>{
  const c=context([{x:0,y:0},{x:width,y:0},{x:width,y:12},{x:0,y:12}]);
  const ls=[l([panel('calibration-control',rect(0,width*1000,0,2600))])],before=JSON.stringify([c,ls]);
  const r=ok(c,ls,'edge2'),s=r.svg;
  expect(r.scale).toBe(scale);expect(n(tag(s,'elevation-profile'),'data-frame-paper-width')*scale).toBe(width*1000);
  const g=s.match(/<g data-role="print-scale-check"[^>]*>[\s\S]*?<\/g>/g);
  expect(g).toHaveLength(1);const span=tag(g![0]!,'print-scale-span'),group=tag(g![0]!,'print-scale-check');
  expect(n(group,'data-paper-length-mm')).toBe(50);expect(n(group,'data-model-length-mm')).toBe(model);expect(n(group,'data-scale-denominator')).toBe(scale);
  expect(n(span,'x2')-n(span,'x1')).toBe(50);expect(n(span,'y1')).toBe(n(span,'y2'));
  const ticks=[...g![0]!.matchAll(/<line[^>]*data-role="print-scale-tick"[^>]*>/g)].map(x=>x[0]!);
  expect(ticks.map(t=>n(t,'data-paper-station-mm'))).toEqual([0,25,50]);expect(ticks.map(t=>n(t,'x1'))).toEqual([345,370,395]);
  expect(ticks.every(t=>n(t,'x1')===n(t,'x2')&&n(t,'y1')<289&&n(t,'y2')>289)).toBe(true);
  expect(g![0]).toContain('印刷確認（図上50 mm）');expect(g![0]).toContain('実寸 '+model+' mm');
  expect(s).toContain('印刷時は実際のサイズ');expect(s).toContain('概念・施工/承認未確認');
  expect(JSON.stringify([c,ls])).toBe(before);
 });
});

describe('supplementary exact FL height witnesses (separate tenant reference sheet only)',()=>{
 it('packs all 1:50 authored FL labels in order without changing any true witness position',()=>{
  const r=planTenantFlLevelChain([0,2100,2200,2490,2600,2100],2600,50,290,117,169);
  if(r.state!=='ready')throw Error(r.state);
  expect(r.rows.map(x=>x.fl)).toEqual([2600,2490,2200,2100,0]);
  expect(r.rows.map(x=>x.y)).toEqual([117,119.2,125,127,169]);
  expect(r.fs).toBe(3);expect(r.railX).toBe(294);expect(r.labelX).toBe(299);
  expect(r.rows.some(x=>x.y!==x.center)).toBe(true);
  expect(r.rows.every((x,i)=>i===0||x.center-r.rows[i-1]!.center>=5-1e-8)).toBe(true);
  expect(r.rows.every(x=>x.center>=120&&x.center<=166)).toBe(true);
 });
 it('renders exact master geometry only, deduplicates coincident entrance/shutter and omits unknown FL geometry',()=>{
  const c=context(),layout=l(entries),before=JSON.stringify([c,layout,level]),r=ok(c,[layout],'edge2'),s=r.svg;
  const ws=[...s.matchAll(/<g data-role="fl-level-witness"[^>]*>/g)].map(x=>x[0]!);
  expect(ws.map(x=>n(x,'data-fl-mm-exact'))).toEqual([2600,2500,2300,2200,0]);
  expect(ws.every(x=>Math.abs((169-n(x,'data-true-paper-y'))*r.scale-n(x,'data-fl-mm-exact'))<1e-7)).toBe(true);
  expect(ws.some(x=>n(x,'data-fl-mm-exact')===100||n(x,'data-fl-mm-exact')===300)).toBe(false);
  expect(s.match(/data-role="fl-level-tick"/g)).toHaveLength(5);
  expect(s.match(/data-role="fl-level-leader"/g)).toHaveLength(5);
  expect(s).not.toContain('data-role="fl-level-chain-hold"');
  expect(JSON.stringify([c,layout,level])).toBe(before);
 });
 it('uses true 1:20 paper coordinates for a two-panel horizontal split, never changing scale',()=>{
  const c=context([{x:0,y:0},{x:4,y:0},{x:4,y:12},{x:0,y:12}]);
  const r=ok(c,[l([panel('lower',rect(0,4000,0,1200.5)),panel('upper',rect(0,4000,1200.5,2200))],'edge2',2200)],'edge2');
  expect(r.scale).toBe(20);
  const ws=[...r.svg.matchAll(/<g data-role="fl-level-witness"[^>]*>/g)].map(x=>x[0]!);
  expect(ws.map(x=>n(x,'data-fl-mm-exact'))).toEqual([2200,1200.5,0]);
  expect(n(ws[1]!,'data-true-paper-y')).toBeCloseTo(169-1200.5/20,9);
  expect(r.svg).toContain('>FL1200.5</text>');
 });
 it('leaves single full-height panel unchanged, refuses impossible supplementary print fit with an explicit schedule reference',()=>{
  const c=context(),r=ok(c,[l([panel('only',rect(0,8000,0,2600))])],'edge2');
  expect(r.svg).not.toContain('data-role="fl-level-chain"');expect(r.svg).not.toContain('data-role="fl-level-chain-hold"');
  expect(planTenantFlLevelChain([.1,2400],2600,50,290,117,169)).toMatchObject({state:'hold',reason:'print-fit'});
  expect(planTenantFlLevelChain([2100],2600,50,385,117,169)).toMatchObject({state:'hold',reason:'print-fit'});
  expect(planTenantFlLevelChain([NaN],2600,50,290,117,169)).toMatchObject({state:'hold',reason:'invalid-levels'});
  const hold=ok(c,[l([panel('near-zero',rect(0,8000,.1,2600))])],'edge2');
  expect(hold.svg).not.toContain('data-role="fl-level-chain"');expect(hold.svg).toContain('data-role="fl-level-chain-hold"');
  expect(hold.svg).toContain('>0.1 – 2600</text>');
 });
});
