import {describe,it,expect} from 'vitest';
import type {TenantDepthAuthoredCeilingSource} from './tenantDepthAuthoredCeilingAdmission';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import {deriveTenantFrontageGeometry} from './tenantFrontageGeometry';
import {deriveTenantDepthEntranceRevealAdmission,type TenantEntranceRevealChoice} from './tenantDepthEntranceRevealAdmission';
import {buildTenantEntranceRevealDetailSvg,TENANT_ENTRANCE_DETAIL_PROFILE} from './tenantEntranceRevealDetailSvg';
// Frozen exact source A from the existing public M11 synthetic trial. The
// only B source change is walls[1].thickness=.3, already verified in M11.
const sourceA={"project":{"aisleWidth":1.2,"budgetYen":15000000,"ceilingHeight":3.5,"depth":12,"expectedCustomers":200,"facade":{"accentColor":"#b9874e","awningProjection":0.9,"frameColor":"#24322f","glassTint":"#9fc8c8","glassType":"clear-low-e","materialPreset":"warm-stone","maximumBayWidth":1.8,"panelColor":"#ddd8cc","plinthHeight":0.32,"preferredBayWidth":1.5,"signBandHeight":0.62,"signIllumination":"halo","signLetterHeight":0.42,"signText":"STORE","style":"contemporary","targetGlazingRatio":0.62},"floorElevation":1.2345,"floorFinish":"concrete","footprint":{"base":{"id":"fps_sdhmp21mhasnj","regions":[{"holes":[],"id":"fpr_towvru2vossu","outer":{"id":"fpring_outer_1s6cx901na066j","points":[{"x":0,"y":0},{"x":8,"y":0},{"x":8,"y":12},{"x":0,"y":12}]}}]},"coordinateUnit":"m","levelOverrides":[],"schemaVersion":4},"frontage":8,"id":"m11-authored-entrance-reveal-trial","name":"M11 登録正面壁・原寸入口奥行き合成設計","notes":"明示合成QA参考案。実測、物理視認、施工、貸主承認なし。既存サンプル/実プロジェクトは変更しない。","staffCount":4,"storeType":"apparel","tenantContext":{"schemaVersion":1,"coordinateUnit":"m","mode":"commercial-tenant","id":"demo-tenant","levelId":"l2","facilityName":"合成施設","unitName":"別設計・開口あり","evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"},"vertices":[{"x":0,"y":0,"id":"v0"},{"x":8,"y":0,"id":"v1"},{"x":8,"y":12,"id":"v2"},{"x":0,"y":12,"id":"v3"}],"edges":[{"id":"e0","startVertexId":"v0","endVertexId":"v1","role":"unknown","owner":"tenant","evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}},{"id":"e1","startVertexId":"v1","endVertexId":"v2","role":"unknown","owner":"tenant","evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}},{"id":"e2","startVertexId":"v2","endVertexId":"v3","role":"mall-front","owner":"tenant","evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}},{"id":"e3","startVertexId":"v3","endVertexId":"v0","role":"unknown","owner":"tenant","evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}}],"primaryFrontEdgeId":"e2","commonAreas":[{"id":"common","name":"4m共用参考","polygon":[{"x":0,"y":12},{"x":8,"y":12},{"x":8,"y":16},{"x":0,"y":16}],"evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}}],"fixedReferences":[{"id":"unknown-column","name":"未確認柱","kind":"column","owner":"landlord","polygon":[{"x":0.2,"y":10},{"x":0.5,"y":10},{"x":0.5,"y":10.3},{"x":0.2,"y":10.3}],"bottomFlM":null,"topFlM":null,"evidence":{"state":"unknown"}}],"heightLimits":[],"utilityHandoffs":[]},"tenantFrontageLayouts":[{"schemaVersion":1,"coordinateUnit":"mm","id":"m11-front-reveal-compatible","tenantId":"demo-tenant","levelId":"l2","edgeId":"e2","heightMm":2600,"evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"},"elements":[{"id":"glass","kind":"panel","panelKind":"glass","rect":{"startStationMm":0,"endStationMm":1800,"bottomFlMm":0,"topFlMm":2600},"evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}},{"id":"opaque-pier","kind":"panel","panelKind":"opaque","rect":{"startStationMm":1800,"endStationMm":2000,"bottomFlMm":0,"topFlMm":2600},"evidence":{"state":"reference","label":"M11 合成明示設計・実施工承認なし"}},{"id":"entry","kind":"entrance","rect":{"startStationMm":2000,"endStationMm":3600,"bottomFlMm":0,"topFlMm":2100},"evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}},{"id":"above","kind":"panel","panelKind":"opaque","rect":{"startStationMm":2000,"endStationMm":3600,"bottomFlMm":2100,"topFlMm":2600},"evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}},{"id":"opaque","kind":"panel","panelKind":"opaque","rect":{"startStationMm":3600,"endStationMm":8000,"bottomFlMm":0,"topFlMm":2600},"evidence":{"state":"reference","label":"明示合成設計・実施工承認なし"}}]}]},"levels":[{"id":"l2","height":3.5,"elevation":1.2345,"name":"参考階","locked":false}],"walls":[{"id":"interior-wall","name":"設計内装壁","levelId":"l2","start":{"x":1,"y":9},"end":{"x":7,"y":9},"thickness":0.12,"height":2.6,"baseOffset":0,"materialId":"ivory","phase":"new","locked":false},{"id":"front-wall-authored","name":"登録正面壁・合成設計","levelId":"l2","start":{"x":4.2,"y":12},"end":{"x":6.2,"y":12},"thickness":0.12,"height":2.6,"baseOffset":0,"materialId":"mat_wall_white","phase":"new","locked":false}],"openings":[{"id":"passage","name":"設計通り抜け開口（負形）","hostWallId":"interior-wall","kind":"passage","offset":4.2,"width":1.4,"height":2.1,"sillHeight":0,"handing":"left","operation":"none","locked":false},{"id":"front-passage-authored","name":"登録正面通路・負形","kind":"passage","hostWallId":"front-wall-authored","offset":1,"width":1.6,"height":2.1,"sillHeight":0,"handing":"left","operation":"none","locked":false}],"materials":[{"baseColor":"#eee9dd","category":"wall","id":"mat_wall_white","metalness":0,"name":"壁・白塗装","opacity":1,"roughness":0.86,"textureScale":1,"unitCostYen":5600},{"baseColor":"#f5f3ed","category":"ceiling","id":"mat_ceiling_white","metalness":0,"name":"天井・白","opacity":1,"roughness":0.92,"textureScale":1,"unitCostYen":6200},{"baseColor":"#b8895d","category":"floor","id":"mat_floor_oak","metalness":0.01,"name":"オーク調床","opacity":1,"roughness":0.68,"textureScale":1.2,"unitCostYen":8900},{"baseColor":"#bfe8ee","category":"glass","id":"mat_glass_clear","metalness":0,"name":"透明ガラス","opacity":0.28,"roughness":0.12,"textureScale":1},{"baseColor":"#b8c2c1","category":"metal","id":"mat_metal_steel","metalness":0.72,"name":"ステンレス","opacity":1,"roughness":0.28,"textureScale":1},{"id":"ivory","name":"合成設計アイボリー","category":"wall","baseColor":"#ded8c5","roughness":0.8,"metalness":0,"opacity":1,"textureScale":1}],"fixtures":[],"obstacles":[],"ceilings":[{"id":"authored-ceiling","name":"登録天井参考","levelId":"l2","x":3.8,"y":9.15,"width":2.9,"depth":2.45,"elevation":2.25,"thickness":0.12,"materialId":"mat_ceiling_white","locked":false}],"fixtureTypes":[],"assets":[]};
const clone=()=>JSON.parse(JSON.stringify(sourceA)) as TenantDepthAuthoredCeilingSource;
const selection:TenantDepthConceptSelection={commonAreaId:'common',frontEntranceId:'entry',wallId:'interior-wall',passageId:'passage',stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60};
const choice:TenantEntranceRevealChoice={frontWallId:'front-wall-authored',frontOpeningId:'front-passage-authored',ceilingId:'authored-ceiling'};
function master(s:TenantDepthAuthoredCeilingSource){const m=deriveTenantFrontageGeometry(s.project.tenantContext,s.levels,s.project.tenantFrontageLayouts,['e2']);if(!m.ok)throw Error(m.issue);return m.master;}
function build(s:TenantDepthAuthoredCeilingSource){return buildTenantEntranceRevealDetailSvg(s,master(s),selection,choice);}
function tag(svg:string,role:string){const t=svg.match(new RegExp('<[^>]+data-role="'+role+'"[^>]*>'));if(!t)throw Error(role);return t[0];}
function tags(svg:string,role:string){return [...svg.matchAll(new RegExp('<[^>]+data-role="'+role+'"[^>]*>','g'))].map(m=>m[0]!);}
function attr(t:string,k:string){return t.match(new RegExp('(?:^|\\s)'+k+'="([^"]*)"'))?.[1];}
function n(t:string,k:string){return Number(attr(t,k));}
const rect=(s:string)=>['x','y','width','height'].map(k=>n(s,k));
const line=(s:string)=>['x1','y1','x2','y2'].map(k=>n(s,k));
describe('registered entrance wall A3 detail, source-only M11 admission',()=>{
 it.each([{t:.12,N:60,paper:6},{t:.3,N:150,paper:15}])('exact frozen A/B wall thickness and negative aperture, fixed physical section cuts %o',v=>{
  const s=clone();s.walls=s.walls.map(w=>w.id===choice.frontWallId?{...w,thickness:v.t}:w);
  const before=JSON.stringify(s),r=build(s);if(!r.ok)throw Error(r.reason);
  expect(r.scale).toBe(20);expect(r.profile).toBe(TENANT_ENTRANCE_DETAIL_PROFILE);
  const root=r.svg.split('\n')[0]!;
  expect(attr(root,'width')).toBe('420mm');expect(attr(root,'height')).toBe('297mm');expect(attr(root,'viewBox')).toBe('0 0 420 297');
  expect(['data-wall-station-start-mm','data-wall-station-end-mm','data-opening-station-start-mm','data-opening-station-end-mm','data-opening-width-mm','data-opening-height-mm','data-wall-height-mm','data-level-datum-mm','data-plan-cut-fl-mm','data-section-station-mm','data-wall-thickness-mm','data-normal-min-mm','data-normal-max-mm'].map(k=>n(root,k))).toEqual([1800,3800,2000,3600,1600,2100,2600,1234.5,1050,2800,v.t*1000,-v.N,v.N]);
  const p=tags(r.svg,'plan-solid');expect(p).toHaveLength(2);expect(p.map(x=>attr(x,'data-solid-role'))).toEqual(['front-wall-station-start-jamb','front-wall-station-end-jamb']);
  expect(p.map(rect)).toEqual([[35,100-v.N/20,10,v.paper],[125,100-v.N/20,10,v.paper]]);
  expect(rect(tag(r.svg,'plan-negative-aperture'))).toEqual([45,100-v.N/20,80,v.paper]);expect(attr(tag(r.svg,'plan-negative-aperture'),'fill')).toBe('none');
  expect(rect(tag(r.svg,'section-solid'))).toEqual([295-v.N/20,90,v.paper,25]);expect(attr(tag(r.svg,'section-solid'),'data-solid-role')).toBe('front-wall-lintel');
  expect(rect(tag(r.svg,'section-negative-aperture'))).toEqual([295-v.N/20,115,v.paper,105]);expect(attr(tag(r.svg,'section-negative-aperture'),'fill')).toBe('none');
  expect(line(tag(r.svg,'plan-thickness-dimension'))).toEqual([147,100-v.N/20,147,100+v.N/20]);
  expect(line(tag(r.svg,'section-thickness-dimension'))).toEqual([295-v.N/20,81,295+v.N/20,81]);
  expect(line(tag(r.svg,'section-opening-height-dimension'))).toEqual([260,115,260,220]);
  expect(line(tag(r.svg,'section-lintel-height-dimension'))).toEqual([318,90,318,115]);
  expect(line(tag(r.svg,'print-scale-span'))).toEqual([345,280,395,280]);
  expect(r.svg).toContain('実通行幅未確認');expect(r.svg).toContain('規格適合未認証');
  expect(r.svg).not.toContain('<image');expect(r.svg).not.toContain('<script');expect(JSON.stringify(s)).toBe(before);
  expect(build(s)).toEqual(r);
 });
 it('preserves exact M11 admission HOLD for old glass, sign overlap, 0.1mm centerline offset, and 1mm aperture mismatch',()=>{
  const c=clone();const l=c.project.tenantFrontageLayouts![0]!;
  l.elements=l.elements.filter(e=>e.id!=='opaque-pier').map(e=>e.id==='glass'&&e.rect?{...e,rect:{...e.rect,endStationMm:2000}}:e);
  const d=clone();const dl=d.project.tenantFrontageLayouts![0]!;dl.elements.push({id:'sign-over-entry',kind:'sign',rect:{startStationMm:2000,endStationMm:3600,bottomFlMm:2200,topFlMm:2490},evidence:dl.evidence});
  const e=clone();e.walls=e.walls.map(w=>w.id===choice.frontWallId?{...w,start:{...w.start,y:12.0001},end:{...w.end,y:12.0001}}:w);
  const f=clone();f.openings=f.openings.map(o=>o.id===choice.frontOpeningId?{...o,width:1.599}:o);
  for(const s of [c,d,e,f]){
   const m=master(s),prior=deriveTenantDepthEntranceRevealAdmission(s,m,selection,16/9,choice);
   expect(prior.ok).toBe(false);if(prior.ok)throw Error('original gate accepted negative');
   expect(buildTenantEntranceRevealDetailSvg(s,m,selection,choice)).toEqual({ok:false,reason:prior.reason});
  }
 });
 it('requires explicit fresh identities and refuses unprintable thickness instead of stretching scale',()=>{
  const s=clone(),m=master(s);
  const wrong=buildTenantEntranceRevealDetailSvg(s,m,selection,{...choice,frontOpeningId:'missing'});expect(wrong.ok).toBe(false);expect('svg' in wrong).toBe(false);
  s.project.tenantFrontageLayouts![0]!.id='qa-stale-master-different-layout';
  expect(buildTenantEntranceRevealDetailSvg(s,m,selection,choice)).toEqual({ok:false,reason:'reveal-stale-master-hold'});
  const thin=clone();thin.walls=thin.walls.map(w=>w.id===choice.frontWallId?{...w,thickness:.04}:w);
  const mThin=master(thin),prior=deriveTenantDepthEntranceRevealAdmission(thin,mThin,selection,16/9,choice);
  expect(prior.ok).toBe(true);
  expect(buildTenantEntranceRevealDetailSvg(thin,mThin,selection,choice)).toEqual({ok:false,reason:'detail-paper-fit-hold'});
 });
});
