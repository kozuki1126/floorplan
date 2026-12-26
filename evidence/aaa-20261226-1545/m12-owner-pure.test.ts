import {describe,it,expect} from 'vitest';
import {planRegisteredShellOwnership,shellOwnershipSnapshot,type ExistingShellCell,type ShellOwnershipChoice} from './registeredShellOwnershipPlan';
import {normalizeProjectFootprintV4,resolveFootprintSetV4} from './projectFootprintV4';
import {createFacadeEdgeId} from './facadeDesign';
type Source=Parameters<typeof planRegisteredShellOwnership>[0];
// Exact relevant source fields from original archived synthetic A-t120-2160 before.json
// SHA347232a39a343e1e0feeab950f7d9f220791842031def90ac97c6fbe6b385ecc.
const archiveA={"project":{"aisleWidth":1.2,"budgetYen":15000000,"ceilingHeight":3.5,"depth":12,"expectedCustomers":200,"facade":{"accentColor":"#b9874e","awningProjection":0.9,"frameColor":"#24322f","glassTint":"#9fc8c8","glassType":"clear-low-e","materialPreset":"warm-stone","maximumBayWidth":1.8,"panelColor":"#ddd8cc","plinthHeight":0.32,"preferredBayWidth":1.5,"signBandHeight":0.62,"signIllumination":"halo","signLetterHeight":0.42,"signText":"STORE","style":"contemporary","targetGlazingRatio":0.62},"floorElevation":1.2345,"floorFinish":"concrete","footprint":{"base":{"id":"fps_sdhmp21mhasnj","regions":[{"holes":[],"id":"fpr_towvru2vossu","outer":{"id":"fpring_outer_1s6cx901na066j","points":[{"x":0,"y":0},{"x":8,"y":0},{"x":8,"y":12},{"x":0,"y":12}]}}]},"coordinateUnit":"m","levelOverrides":[],"schemaVersion":4},"frontage":8,"id":"m11-authored-entrance-reveal-trial","name":"M11 登録正面壁・原寸入口奥行き合成設計","notes":"明示合成QA参考案。実測、物理視認、施工、貸主承認なし。既存サンプル/実プロジェクトは変更しない。","staffCount":4,"storeType":"apparel","tenantContext":{"commonAreas":[{"evidence":{"label":"明示合成設計・実施工承認なし","state":"reference"},"id":"common","name":"4m共用参考","polygon":[{"x":0,"y":12},{"x":8,"y":12},{"x":8,"y":16},{"x":0,"y":16}]}],"coordinateUnit":"m","edges":[{"endVertexId":"v1","evidence":{"label":"明示合成設計・実施工承認なし","state":"reference"},"id":"e0","owner":"tenant","role":"unknown","startVertexId":"v0"},{"endVertexId":"v2","evidence":{"label":"明示合成設計・実施工承認なし","state":"reference"},"id":"e1","owner":"tenant","role":"unknown","startVertexId":"v1"},{"endVertexId":"v3","evidence":{"label":"明示合成設計・実施工承認なし","state":"reference"},"id":"e2","owner":"tenant","role":"mall-front","startVertexId":"v2"},{"endVertexId":"v0","evidence":{"label":"明示合成設計・実施工承認なし","state":"reference"},"id":"e3","owner":"tenant","role":"unknown","startVertexId":"v3"}],"evidence":{"label":"明示合成設計・実施工承認なし","state":"reference"},"facilityName":"合成施設","fixedReferences":[{"bottomFlM":null,"evidence":{"state":"unknown"},"id":"unknown-column","kind":"column","name":"未確認柱","owner":"landlord","polygon":[{"x":0.2,"y":10},{"x":0.5,"y":10},{"x":0.5,"y":10.3},{"x":0.2,"y":10.3}],"topFlM":null}],"heightLimits":[],"id":"demo-tenant","levelId":"l2","mode":"commercial-tenant","primaryFrontEdgeId":"e2","schemaVersion":1,"unitName":"別設計・開口あり","utilityHandoffs":[],"vertices":[{"id":"v0","x":0,"y":0},{"id":"v1","x":8,"y":0},{"id":"v2","x":8,"y":12},{"id":"v3","x":0,"y":12}]},"tenantFrontageLayouts":[{"coordinateUnit":"mm","edgeId":"e2","elements":[{"evidence":{"label":"明示合成設計・実施工承認なし","state":"reference"},"id":"glass","kind":"panel","panelKind":"glass","rect":{"bottomFlMm":0,"endStationMm":1800,"startStationMm":0,"topFlMm":2600}},{"evidence":{"label":"M11 合成明示設計・実施工承認なし","state":"reference"},"id":"opaque-pier","kind":"panel","panelKind":"opaque","rect":{"bottomFlMm":0,"endStationMm":2000,"startStationMm":1800,"topFlMm":2600}},{"evidence":{"label":"明示合成設計・実施工承認なし","state":"reference"},"id":"entry","kind":"entrance","rect":{"bottomFlMm":0,"endStationMm":3600,"startStationMm":2000,"topFlMm":2100}},{"evidence":{"label":"明示合成設計・実施工承認なし","state":"reference"},"id":"above","kind":"panel","panelKind":"opaque","rect":{"bottomFlMm":2100,"endStationMm":3600,"startStationMm":2000,"topFlMm":2600}},{"evidence":{"label":"明示合成設計・実施工承認なし","state":"reference"},"id":"opaque","kind":"panel","panelKind":"opaque","rect":{"bottomFlMm":0,"endStationMm":8000,"startStationMm":3600,"topFlMm":2600}}],"evidence":{"label":"明示合成設計・実施工承認なし","state":"reference"},"heightMm":2600,"id":"m11-front-reveal-compatible","levelId":"l2","schemaVersion":1,"tenantId":"demo-tenant"}]},"levels":[{"elevation":1.2345,"height":3.5,"id":"l2","locked":false,"name":"参考階"}],"walls":[{"baseOffset":0,"end":{"x":7,"y":9},"height":2.6,"id":"interior-wall","levelId":"l2","locked":false,"materialId":"ivory","name":"設計内装壁","phase":"new","start":{"x":1,"y":9},"thickness":0.12},{"baseOffset":0,"end":{"x":6.2,"y":12},"height":2.6,"id":"front-wall-authored","levelId":"l2","locked":false,"materialId":"mat_wall_white","name":"登録正面壁・合成設計","phase":"new","start":{"x":4.2,"y":12},"thickness":0.12}],"openings":[{"handing":"left","height":2.1,"hostWallId":"interior-wall","id":"passage","kind":"passage","locked":false,"name":"設計通り抜け開口（負形）","offset":4.2,"operation":"none","sillHeight":0,"width":1.4},{"handing":"left","height":2.1,"hostWallId":"front-wall-authored","id":"front-passage-authored","kind":"passage","locked":false,"name":"登録正面通路・負形","offset":1,"operation":"none","sillHeight":0,"width":1.6}],"materials":[{"baseColor":"#eee9dd","category":"wall","id":"mat_wall_white","metalness":0,"name":"壁・白塗装","opacity":1,"roughness":0.86,"textureScale":1,"unitCostYen":5600},{"baseColor":"#f5f3ed","category":"ceiling","id":"mat_ceiling_white","metalness":0,"name":"天井・白","opacity":1,"roughness":0.92,"textureScale":1,"unitCostYen":6200},{"baseColor":"#b8895d","category":"floor","id":"mat_floor_oak","metalness":0.01,"name":"オーク調床","opacity":1,"roughness":0.68,"textureScale":1.2,"unitCostYen":8900},{"baseColor":"#bfe8ee","category":"glass","id":"mat_glass_clear","metalness":0,"name":"透明ガラス","opacity":0.28,"roughness":0.12,"textureScale":1},{"baseColor":"#b8c2c1","category":"metal","id":"mat_metal_steel","metalness":0.72,"name":"ステンレス","opacity":1,"roughness":0.28,"textureScale":1},{"baseColor":"#ded8c5","category":"wall","id":"ivory","metalness":0,"name":"合成設計アイボリー","opacity":1,"roughness":0.8,"textureScale":1}],"zones":[],"fixtures":[],"obstacles":[],"ceilings":[{"depth":2.45,"elevation":2.25,"id":"authored-ceiling","levelId":"l2","locked":false,"materialId":"mat_ceiling_white","name":"登録天井参考","thickness":0.12,"width":2.9,"x":3.8,"y":9.15}]} as unknown as Source;
const source=(t=.12)=>{const s=structuredClone(archiveA);s.walls=s.walls.map(w=>w.id==='front-wall-authored'?{...w,thickness:t}:w);return s;};
const old:ExistingShellCell[]=[{id:'old-left',rect:[0,20000,0,35000],thicknessTicks:1600},{id:'old-right',rect:[36000,80000,0,35000],thicknessTicks:1600},{id:'old-lintel',rect:[20000,36000,21000,35000],thicknessTicks:1600}];
function choose(s:Source,domain:readonly ExistingShellCell[]=old):ShellOwnershipChoice{
 const normalized=normalizeProjectFootprintV4(s.project);if(!normalized.ok)throw Error('fixture footprint');const set=resolveFootprintSetV4(normalized.model,'l2'),region=set.regions[0]!,ring=region.outer;
 const p=ring.points.flatMap((a,i)=>{const b=ring.points[(i+1)%ring.points.length]!;return a.y===12&&b.y===12?[{a,b}]:[]})[0]!;
 return {projectId:s.project.id,tenantId:'demo-tenant',levelId:'l2',edgeId:'e2',startVertexId:'v2',endVertexId:'v3',layoutId:'m11-front-reveal-compatible',wallId:'front-wall-authored',openingId:'front-passage-authored',entranceId:'entry',materialId:'mat_wall_white',footprintSetId:set.id,regionId:region.id,ringId:ring.id,boundaryEdgeId:createFacadeEdgeId('l2',region.id,ring.id,p.a,p.b),upperPolicy:'retain-existing-generated-reference',snapshot:shellOwnershipSnapshot(s,domain)};
}
function ready(s:Source,domain:readonly ExistingShellCell[]=old,choice=choose(s,domain)){const r=planRegisteredShellOwnership(s,domain,choice);expect(r.state).toBe('planned-reference-only');if(r.state!=='planned-reference-only')throw Error(r.state==='hold'?r.reason:'legacy');return r;}
const modifyWall=(s:Source,patch:Partial<Source['walls'][number]>)=>({...s,walls:s.walls.map(w=>w.id==='front-wall-authored'?{...w,...patch}:w)});
const vol=(cells:ReturnType<typeof ready>['cells'])=>cells.reduce((n,c)=>n+BigInt(c.rect[1]-c.rect[0])*BigInt(c.rect[3]-c.rect[2])*BigInt(c.normalTicks[1]-c.normalTicks[0]),0n);
const at=(r:ReturnType<typeof ready>,st:number,fl:number,n:number)=>r.cells.filter(c=>st>c.rect[0]&&st<c.rect[1]&&fl>c.rect[2]&&fl<c.rect[3]&&n>c.normalTicks[0]&&n<c.normalTicks[1]);
describe('M12 B1 pure explicit owner partition — synthetic old-shell witness, not actual GLB',()=>{
 it.each([[.12,1200,220800000000n],[.3,3000,552000000000n]] as const)('registered t%s only, exact source and negative aperture', (t,th,v)=>{
  const s=source(t),pre=JSON.stringify(s),r=ready(s),owned=r.cells.filter(c=>c.role==='authored-wall'),upper=r.cells.filter(c=>c.role==='generated-upper-reference');
  expect(r).toMatchObject({datumTicks:12345,aperture:[20000,36000,0,21000],sourceHeightTicks:26000,referenceHeightTicks:35000,sourceThicknessTicks:th,referenceThicknessTicks:1600});
  expect(owned.map(c=>c.rect)).toEqual([[18000,20000,0,26000],[36000,38000,0,26000],[20000,36000,21000,26000]]);
  expect(owned.every(c=>c.wallId==='front-wall-authored'&&c.openingId==='front-passage-authored'&&c.materialId==='mat_wall_white'&&c.normalTicks[0]===-th/2&&c.normalTicks[1]===th/2)).toBe(true);
  expect(vol(owned)).toBe(v);expect(vol(upper)).toBe(288000000000n);
  expect(upper.every(c=>c.wallId===undefined&&c.openingId===undefined&&c.materialId===undefined&&c.normalTicks[0]===-800&&c.normalTicks[1]===800)).toBe(true);
  // Independent ray/volume witnesses, no owner solid in aperture, distinct authored lintel vs upper reference.
  for(const n of [-th/2+1,0,th/2-1])for(const st of [20001,28000,35999])for(const fl of [1,10000,20999])expect(at(r,st,fl,n)).toEqual([]);
  expect(at(r,28000,21001,0).map(c=>c.role)).toEqual(['authored-wall']);
  expect(at(r,28000,26001,0).map(c=>c.role)).toEqual(['generated-upper-reference']);
  expect(at(r,19000,10000,th/2-1).map(c=>c.role)).toEqual(['authored-wall']);
  expect(at(r,19000,10000,th/2+1)).toEqual([]);
  expect(at(r,10000,10000,799).map(c=>c.role)).toEqual(['generated-context-reference']);
  expect(at(r,10000,10000,801)).toEqual([]);
  expect(r.cells.every((c,i)=>r.cells.slice(i+1).every(d=>Math.min(c.rect[1],d.rect[1])<=Math.max(c.rect[0],d.rect[0])||Math.min(c.rect[3],d.rect[3])<=Math.max(c.rect[2],d.rect[2])))).toBe(true);
  expect(JSON.stringify(s)).toBe(pre);
 });
 it('no explicit activation preserves old route; stale/source changed requests HOLD',()=>{
  const a=source(),c=choose(a);expect(planRegisteredShellOwnership(a,old,null)).toEqual({state:'legacy-unchanged'});
  expect(planRegisteredShellOwnership(source(.3),old,c)).toEqual({state:'hold',reason:'explicit-source-stale'});
  expect(planRegisteredShellOwnership(a,old,{...c,upperPolicy:'absent' as ShellOwnershipChoice['upperPolicy']})).toMatchObject({state:'hold'});
  expect(planRegisteredShellOwnership(a,old,{...c,boundaryEdgeId:'wrong'})).toEqual({state:'hold',reason:'boundary-id'});
 });
 it('reversed wall endpoints with fresh explicit source yield identical station volumes; shared edge is reference only',()=>{
  const a=source(),w=a.walls.find(x=>x.id==='front-wall-authored')!,b=modifyWall(a,{start:w.end,end:w.start});
  expect(ready(b).cells).toEqual(ready(a).cells);
  const c=source();c.project.tenantContext!.edges[2]!.owner='shared';expect(ready(c).cells).toEqual(ready(a).cells);
  c.project.tenantContext!.edges[2]!.owner='unknown';expect(planRegisteredShellOwnership(c,old,choose(c))).toMatchObject({state:'hold'});
 });
 it('does not fill a previously absent upper shell sliver or alter non-target depth',()=>{
  const domain:ExistingShellCell[]=[{id:'left-lower',rect:[0,20000,0,26000],thicknessTicks:1600},{id:'left-upper-context',rect:[0,18000,26000,35000],thicknessTicks:1600},{id:'left-upper-half',rect:[18000,19000,26000,35000],thicknessTicks:1600},old[1]!,old[2]!];
  const r=ready(source(),domain);expect(at(r,19500,30000,0)).toEqual([]);expect(at(r,18500,30000,0).map(c=>c.role)).toEqual(['generated-upper-reference']);
  expect(vol(r.cells.filter(c=>c.role==='generated-upper-reference'))).toBe(273600000000n);
 });
 it('off-center/rotated/unknown/other level and exact-grid edge cases HOLD',()=>{
  const a=source(),w=a.walls.find(x=>x.id==='front-wall-authored')!;
  for(const patch of [{start:{...w.start,y:11.9999},end:{...w.end,y:11.9999}},{start:{...w.start,y:9},end:{...w.end,y:9}},{start:{...w.start,y:11.9}},{levelId:'other'},{thickness:.1201},{baseOffset:.0001},{phase:'demolish' as const}]){
   const b=modifyWall(a,patch);expect(planRegisteredShellOwnership(b,old,choose(b))).toMatchObject({state:'hold'});
  }
  const bad=source();bad.openings=bad.openings.map(o=>o.id==='front-passage-authored'?{...o,width:1.6001}:o);expect(planRegisteredShellOwnership(bad,old,choose(bad))).toMatchObject({state:'hold'});
 });
 it('duplicate/multi near shell source, negative or uncovered old domain HOLD',()=>{
  const s=source(),w=s.walls.find(x=>x.id==='front-wall-authored')!;
  for(const walls of [[...s.walls,w],[...s.walls,{...w,id:'other-front',start:{x:0,y:11.99},end:{x:3,y:11.99}}]]){const b={...s,walls};expect(planRegisteredShellOwnership(b,old,choose(b))).toMatchObject({state:'hold'});}
  for(const oldBad of [[],[...old,{id:'bad-positive',rect:[20000,36000,0,21000] as const,thicknessTicks:1600 as const}],[old[1]!,old[2]!],[...old,{...old[0]!,id:'duplicate-region'}]])expect(planRegisteredShellOwnership(s,oldBad,choose(s,oldBad))).toMatchObject({state:'hold'});
 });
});
