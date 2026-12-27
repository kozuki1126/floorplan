import type { FloorplanDocument, Fixture, FixtureTypeDefinition, Point } from '../types';
import { placeOpeningOnWall } from './openingGeometry2D';
import { verifiedNativeManifestForPreset } from './verifiedImportRegistry';

/** Explicit operational *reference* audits. No validation issues, route mutation, automatic
 * movement, collision/installation certification or inferred open leaf/cargo geometry.
 * Inputs use native authored rectangular envelopes; physical shape is not reconstructed. */
export type OperationalReferenceSourceV1 = Pick<FloorplanDocument,'app'|'version'|'project'|'levels'|'verticalConnections'|'walls'|'openings'|'fixtures'|'fixtureTypes'|'assets'|'updatedAt'>;
export type ReferenceRectMmV1 = { minX:number; minY:number; maxX:number; maxY:number };
export type ReferenceAreaV1 = { mm2:number; m2:number; exactMm2:string; exactM2:string; exactGridArea:string };
export const OPERATIONAL_REFERENCE_SCOPE_V1 = 'authored-closed-rectangle-reference-only' as const;
type Reason = 'invalid-native-source'|'unsupported-footprint'|'unknown-level'|'ambiguous-id'|'unknown-opening'|'unsupported-opening'|'raw-opening-clamped'|'unsupported-projection'|'projection-outside-footprint'|'unknown-fixture'|'unsupported-fixture-envelope'|'unsupported-orientation'|'unknown-front-basis'|'unknown-fixture-type'|'type-dimension-mismatch'|'unknown-clearance'|'native-reference-mismatch'|'not-opposing-faces';
type Unassessed = { status:'not-assessed'; reason:Reason; scope:typeof OPERATIONAL_REFERENCE_SCOPE_V1; actualOperation:'not-assessed'; snapshot?:Snapshot; targetKind?:'opening'|'fixture'; targetIds?:string[] };
type Snapshot = { projectId:string; levelId:string; nativeVersion:4; updatedAt:string; referenceGeometryKey:string };
type GridRect = readonly [number,number,number,number];
type Cardinal = 0|90|180|270;
type Direction = '+X'|'-X'|'+Y'|'-Y';
type KnownFixture = { fixture:Fixture; box:GridRect; rotation:Cardinal };
type UnknownFixture = { fixtureId:string; reason:Reason };
export type OperationalProjectionRequestV1 = { levelId:string; openingId:string; toward:'positive-normal'|'negative-normal'; depthMm:number; basis:'nominal-opening-cut-from-wall-face' };
export type OperationalFrontReferenceV1 = { fixtureId:string; presetId:string; revision:string; basis:'registered-native-plan-negative-y-reference' };
export type OperationalFrontRequestV1 = { levelId:string; first:OperationalFrontReferenceV1; second:OperationalFrontReferenceV1 };
type ProjectionHit = { fixtureId:string; fixtureBoxMm:ReferenceRectMmV1; intersectionMm:ReferenceRectMmV1; area:ReferenceAreaV1 };
type ProjectionOpening = {id:string;hostWallId:string;nominalWidthMm:number;heightMm:number;sillFlMm:number;toward:OperationalProjectionRequestV1['toward'];depthMm:number};
export type OperationalProjectionResultV1 = Unassessed | {
 status:'complete-reference'|'partial-reference'; scope:typeof OPERATIONAL_REFERENCE_SCOPE_V1; actualOperation:'not-assessed';
 snapshot:Snapshot; opening:ProjectionOpening;
 projectionMm:ReferenceRectMmV1; evaluatedFixtureIds:string[]; excludedDemolitionFixtureIds:string[]; unknownFixtures:UnknownFixture[];
 hits:ProjectionHit[]; knownIntersectionUnion:ReferenceAreaV1; knownIntersectionSum:ReferenceAreaV1;
};
type FrontBand = {
 fixtureId:string; fixtureTypeId:string; assetId:string; frontDirection:Direction; declaredFrontClearanceMm:number; declaredSideClearanceMm:number; fixtureBoxMm:ReferenceRectMmV1; bandMm:ReferenceRectMmV1;
};
export type OperationalFrontResultV1 = Unassessed | {
 status:'reference-only'; scope:typeof OPERATIONAL_REFERENCE_SCOPE_V1; actualOperation:'not-assessed';
 snapshot:Snapshot; first:FrontBand; second:FrontBand; facingGapMm:number; overlapMm:ReferenceRectMmV1|null;
 simultaneousReferenceOverlap:ReferenceAreaV1; firstBandAgainstSecondClosed:ReferenceAreaV1; secondBandAgainstFirstClosed:ReferenceAreaV1;
};

const bad=(reason:Reason):Unassessed=>({status:'not-assessed',reason,scope:OPERATIONAL_REFERENCE_SCOPE_V1,actualOperation:'not-assessed'});
// Input authors can use 0.01mm (including the existing quarter-mm positions). Derived
// centre rotations/half wall thickness may reach 0.005mm. Integer intersection arithmetic
// avoids trig/rounding noise and preserves tiny positive areas. Bounds limit arithmetic.
const GRID=200; // 200 internal units/mm = 0.005mm.
const INPUT_GRID_PER_M=100_000;
const MAX_M=500;
const inputM=(v:unknown):number|null=>{
 if(typeof v!=='number'||!Number.isFinite(v)||Math.abs(v)>MAX_M)return null;
 const g=Math.round(v*INPUT_GRID_PER_M);
 return Math.abs(v*INPUT_GRID_PER_M-g)<=1e-6?g*2:null;
};
const derivedM=(v:number):number|null=>{
 if(!Number.isFinite(v)||Math.abs(v)>MAX_M)return null;const g=Math.round(v*1000*GRID);
 return Math.abs(v*1000*GRID-g)<=1e-6?g:null;
};
const inputMm=(v:unknown):number|null=>typeof v==='number'?inputM(v/1000):null;
const rect=(a:GridRect):ReferenceRectMmV1=>({minX:a[0]/GRID,minY:a[1]/GRID,maxX:a[2]/GRID,maxY:a[3]/GRID});
const pos=(a:GridRect)=>a[2]>a[0]&&a[3]>a[1];
const inside=(a:GridRect,b:GridRect)=>a[0]>=b[0]&&a[1]>=b[1]&&a[2]<=b[2]&&a[3]<=b[3];
const intersect=(a:GridRect,b:GridRect):GridRect|null=>{
 const r:GridRect=[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
 return pos(r)?r:null;
};
const area=(r:GridRect|null):bigint=>r?BigInt(r[2]-r[0])*BigInt(r[3]-r[1]):0n;
function decimal(a:bigint,denominator:bigint,places:number):string{
 const scaled=(a*10n**BigInt(places))/denominator;
 const digits=scaled.toString().padStart(places+1,'0');
 const fraction=digits.slice(-places).replace(/0+$/,'');
 return digits.slice(0,-places)+(fraction?'.'+fraction:'');
}
// Exact decimal witnesses are retained, even where a convenience Number cannot
// represent an individual 0.005mm-grid squared unit in a very large aggregate.
const reportArea=(a:bigint):ReferenceAreaV1=>({mm2:Number(a)/(GRID*GRID),m2:Number(a)/(GRID*GRID*1_000_000),
 exactMm2:decimal(a,BigInt(GRID*GRID),6),exactM2:decimal(a,BigInt(GRID*GRID)*1_000_000n,12),exactGridArea:a.toString()});
/** Exact union rather than summing intersections that may overlap each other. */
function unionArea(rs:readonly GridRect[]):bigint{
 const xs=[...new Set(rs.flatMap(r=>[r[0],r[2]]))].sort((a,b)=>a-b);let total=0n;
 for(let i=1;i<xs.length;i++){
  const x0=xs[i-1],x1=xs[i];
  const spans=rs.filter(r=>r[0]<x1&&r[2]>x0).map(r=>[r[1],r[3]]as const).sort((a,b)=>a[0]-b[0]);
  let start:number|null=null,end=0,covered=0;
  for(const [a,b] of spans){if(start===null){start=a;end=b;}else if(a<=end)end=Math.max(end,b);else{covered+=end-start;start=a;end=b;}}
  if(start!==null)covered+=end-start;
  total+=BigInt(x1-x0)*BigInt(covered);
 }
 return total;
}
const isId=(s:unknown):s is string=>typeof s==='string'&&s.length>0&&s.length<=256&&s.trim()===s;
const unique=(rows:readonly {id:string}[])=>Array.isArray(rows)&&rows.every(r=>r&&isId(r.id))&&new Set(rows.map(r=>r.id)).size===rows.length;
const byId=<T extends {id:string}>(rows:readonly T[])=>[...rows].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
/** Exact reference geometry values in stable row order. This is not an authentication
 * credential or a full project hash; updatedAt alone would miss an in-memory edit. */
const snapshot=(s:OperationalReferenceSourceV1,levelId:string):Snapshot=>({
 projectId:s.project.id,levelId,nativeVersion:4,updatedAt:s.updatedAt,
 referenceGeometryKey:JSON.stringify([
  s.project.footprint?.base.regions[0]?.outer.points.map(p=>[p.x,p.y]),
  byId(s.levels).map(l=>[l.id,l.elevation,l.height]),
  byId(s.walls).map(w=>[w.id,w.levelId,w.start.x,w.start.y,w.end.x,w.end.y,w.thickness,w.height,w.baseOffset,w.phase]),
  byId(s.openings).map(o=>[o.id,o.hostWallId,o.kind,o.offset,o.width,o.height,o.sillHeight,o.operation,o.handing,o.leafCount??null,o.opensToward??null]),
  byId(s.fixtures).map(f=>[f.id,f.levelId,f.x,f.y,f.width,f.depth,f.height??null,f.rotation,f.phase??null,f.placementMode??null,f.assetPresetId??null,f.fixtureTypeId??null,f.manufacturer??null,f.model??null,f.shapeKey??null,f.adjustment??null,f.supportFixtureId??null,f.hostWallId??null,f.hostWallSide??null,f.wallMountBaseElevation??null]),
  byId(s.fixtureTypes).map(t=>[t.id,t.width,t.depth,t.height,t.frontClearance,t.sideClearance,t.assetModelId??null,t.manufacturer??null,t.model??null]),
  byId(s.assets).map(a=>[a.id,a.storageKey,a.byteLength,a.mimeType]),
 ])
});
const cardinal=(v:unknown):v is Cardinal=>v===0||v===90||v===180||v===270;
const pointGrid=(p:Point):readonly[number,number]|null=>{
 if(!p)return null;const x=inputM(p.x),y=inputM(p.y);return x===null||y===null?null:[x,y];
};
function sourceFootprint(s:OperationalReferenceSourceV1,levelId:string):GridRect|Unassessed{
 if(!s||s.app!=='floorplan'||s.version!==4||!s.project||!isId(s.project.id)||typeof s.updatedAt!=='string'||
  !Array.isArray(s.levels)||!Array.isArray(s.verticalConnections)||!Array.isArray(s.fixtures)||s.fixtures.length>512||
  !Array.isArray(s.walls)||!Array.isArray(s.openings)||!Array.isArray(s.fixtureTypes)||!Array.isArray(s.assets))return bad('invalid-native-source');
 if(!unique(s.levels)||!unique(s.fixtures)||!unique(s.walls)||!unique(s.openings)||!unique(s.fixtureTypes)||!unique(s.assets))return bad('ambiguous-id');
 if(!isId(levelId)||s.levels.length!==1||s.levels[0].id!==levelId||s.fixtures.some(f=>f.levelId!==levelId))return bad('unknown-level');
 const p=s.project.footprint;
 if(!p||p.schemaVersion!==4||p.coordinateUnit!=='m'||!Array.isArray(p.levelOverrides)||p.levelOverrides.length||
  !Array.isArray(p.base?.regions)||p.base.regions.length!==1||s.verticalConnections.length)return bad('unsupported-footprint');
 const region=p.base.regions[0];
 if(!Array.isArray(region.holes)||region.holes.length||!Array.isArray(region.outer?.points)||region.outer.points.length!==4)return bad('unsupported-footprint');
 const points=region.outer.points.map(pointGrid);
 if(points.some(q=>q===null))return bad('unsupported-footprint');
 const ps=points as readonly (readonly[number,number])[];
 const xs=[...new Set(ps.map(q=>q[0]))],ys=[...new Set(ps.map(q=>q[1]))];
 if(xs.length!==2||ys.length!==2||new Set(ps.map(q=>q.join(','))).size!==4||
  ps.some((q,i)=>{const n=ps[(i+1)%4];return(q[0]===n[0])===(q[1]===n[1]);}))return bad('unsupported-footprint');
 const b:GridRect=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
 return pos(b)?b:bad('unsupported-footprint');
}
function closed(f:Fixture):KnownFixture|UnknownFixture{
 if(!cardinal(f.rotation))return{fixtureId:f.id,reason:'unsupported-orientation'};
 // Closed authored envelope only. No legacy placement defaults, custom adjustment, wall
 // host, surface support or unknown source shape. Mobile fixture position is a static
 // reference at this instant, not a claim that it is fixed/anchored.
 if(f.placementMode!=='floor'||(f.phase!=='new'&&f.phase!=='existing')||!isId(f.assetPresetId)||!isId(f.shapeKey)||
  f.adjustment!==undefined||f.supportFixtureId!==undefined||f.hostWallId!==undefined||f.hostWallSide!==undefined||f.wallMountBaseElevation!==undefined)
  return{fixtureId:f.id,reason:'unsupported-fixture-envelope'};
 const x=inputM(f.x),y=inputM(f.y),w=inputM(f.width),d=inputM(f.depth),h=inputM(f.height);
 if(x===null||y===null||w===null||d===null||h===null||w<=0||d<=0||h<=0||w>60_000*GRID||d>60_000*GRID||h>20_000*GRID)
  return{fixtureId:f.id,reason:'unsupported-fixture-envelope'};
 const box:GridRect=f.rotation===0||f.rotation===180?[x,y,x+w,y+d]:[x+(w-d)/2,y+(d-w)/2,x+(w+d)/2,y+(d+w)/2];
 return{fixture:f,box,rotation:f.rotation};
}
function projectRect(s:OperationalReferenceSourceV1,r:OperationalProjectionRequestV1,foot:GridRect):
 {box:GridRect;opening:ProjectionOpening}|Unassessed{
 if(!r||r.basis!=='nominal-opening-cut-from-wall-face'||(r.toward!=='positive-normal'&&r.toward!=='negative-normal'))return bad('unsupported-projection');
 const depth=inputMm(r.depthMm);
 if(depth===null||depth<=0||depth>100_000*GRID)return bad('unsupported-projection');
 const o=s.openings.find(o=>o.id===r.openingId);if(!o)return bad('unknown-opening');
 const w=s.walls.find(w=>w.id===o.hostWallId);if(!w||w.levelId!==r.levelId)return bad('unknown-opening');
 if((w.phase!=='new'&&w.phase!=='existing')||w.baseOffset!==0||o.sillHeight!==0||
  !(o.kind==='passage'&&o.operation==='none'||o.kind==='door'&&o.operation==='sliding'&&(o.leafCount===1||o.leafCount===2)))return bad('unsupported-opening');
 const a=pointGrid(w.start),b=pointGrid(w.end),th=inputM(w.thickness),height=inputM(o.height),wh=inputM(w.height),width=inputM(o.width),offset=inputM(o.offset);
 if(!a||!b||th===null||height===null||wh===null||width===null||offset===null||th<=0||height<=0||height>wh||width<=0||width>30_000*GRID||
  (a[0]===b[0])===(a[1]===b[1]))return bad('unsupported-opening');
 const length=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]);
 if(offset-width/2<0||offset+width/2>length)return bad('raw-opening-clamped');
 const p=placeOpeningOnWall(w,o);
 if(!p||derivedM(p.placedWidthM)!==width||derivedM(p.centerOffsetM)!==offset)return bad('raw-opening-clamped');
 const sx=derivedM(p.start.x),sy=derivedM(p.start.y),ex=derivedM(p.end.x),ey=derivedM(p.end.y);
 if(sx===null||sy===null||ex===null||ey===null)return bad('unsupported-opening');
 const sign=r.toward==='positive-normal'?1:-1,nx=-Math.sign(b[1]-a[1])*sign,ny=Math.sign(b[0]-a[0])*sign;
 const pts=[[sx+nx*th/2,sy+ny*th/2],[ex+nx*th/2,ey+ny*th/2],[sx+nx*(th/2+depth),sy+ny*(th/2+depth)],[ex+nx*(th/2+depth),ey+ny*(th/2+depth)]];
 const box:GridRect=[Math.min(...pts.map(q=>q[0])),Math.min(...pts.map(q=>q[1])),Math.max(...pts.map(q=>q[0])),Math.max(...pts.map(q=>q[1]))];
 if(!pos(box)||!inside(box,foot))return bad('projection-outside-footprint');
 return{box,opening:{id:o.id,hostWallId:w.id,nominalWidthMm:width/GRID,heightMm:height/GRID,sillFlMm:0,toward:r.toward,depthMm:depth/GRID}};
}
/** Nominal opening projection only; unknown floor fixture rows make the result partial.
 * It is never a full route/door/obstacle assessment and no boolean safe/pass is returned. */
export function auditNominalOpeningProjectionV1(s:OperationalReferenceSourceV1,r:OperationalProjectionRequestV1):OperationalProjectionResultV1{
 if(!r)return bad('unsupported-projection');
 const fp=sourceFootprint(s,r.levelId);if(!Array.isArray(fp))return fp as Unassessed;
 const pr=projectRect(s,r,fp as GridRect);if('status'in pr)return{...pr,snapshot:snapshot(s,r.levelId),targetKind:'opening',targetIds:[r.openingId]};
 const evaluatedFixtureIds:string[]=[],excludedDemolitionFixtureIds:string[]=[],unknownFixtures:UnknownFixture[]=[],hits:ProjectionHit[]=[],rects:GridRect[]=[];
 let sum=0n;
 for(const f of [...s.fixtures].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0)){
  if(f.phase==='demolish'){excludedDemolitionFixtureIds.push(f.id);continue;}
  const c=closed(f);
  if('reason'in c){unknownFixtures.push(c);continue;}
  evaluatedFixtureIds.push(f.id);
  const cut=intersect(c.box,pr.box);if(!cut)continue;
  const a=area(cut);sum+=a;rects.push(cut);
  hits.push({fixtureId:f.id,fixtureBoxMm:rect(c.box),intersectionMm:rect(cut),area:reportArea(a)});
 }
 return{status:unknownFixtures.length?'partial-reference':'complete-reference',scope:OPERATIONAL_REFERENCE_SCOPE_V1,actualOperation:'not-assessed',
  snapshot:snapshot(s,r.levelId),opening:pr.opening,projectionMm:rect(pr.box),evaluatedFixtureIds,excludedDemolitionFixtureIds,unknownFixtures,hits,
  knownIntersectionUnion:reportArea(unionArea(rects)),knownIntersectionSum:reportArea(sum)};
}
const direction=(r:Cardinal):Direction=>r===0?'-Y':r===90?'+X':r===180?'+Y':'-X';
function frontRect(b:GridRect,dir:Direction,d:number):GridRect{
 return dir==='+X'?[b[2],b[1],b[2]+d,b[3]]:dir==='-X'?[b[0]-d,b[1],b[0],b[3]]:dir==='+Y'?[b[0],b[3],b[2],b[3]+d]:[b[0],b[1]-d,b[2],b[1]];
}
function front(s:OperationalReferenceSourceV1,r:OperationalFrontReferenceV1):
 {known:KnownFixture;band:GridRect;row:FrontBand}|Unassessed{
 if(!r||r.basis!=='registered-native-plan-negative-y-reference'||!isId(r.presetId)||!isId(r.revision))return bad('unknown-front-basis');
 const f=s.fixtures.find(f=>f.id===r.fixtureId);if(!f)return bad('unknown-fixture');
 const c=closed(f);if('reason'in c)return bad(c.reason);
 const t:FixtureTypeDefinition|undefined=s.fixtureTypes.find(t=>t.id===f.fixtureTypeId);if(!t)return bad('unknown-fixture-type');
 if(t.width!==f.width||t.depth!==f.depth||t.height!==f.height||!isId(f.manufacturer)||!isId(f.model)||t.manufacturer!==f.manufacturer||t.model!==f.model)return bad('type-dimension-mismatch');
 const fc=inputM(t.frontClearance),sc=inputM(t.sideClearance);
 if(fc===null||sc===null||fc<0||sc<0||fc>10_000*GRID||sc>10_000*GRID)return bad('unknown-clearance');
 if(f.assetPresetId!==r.presetId)return bad('native-reference-mismatch');
 const native=verifiedNativeManifestForPreset(r.presetId,'near',r.revision);
 if(!native||native.placementMode!=='floor'||inputMm(native.dimensionsMm.width)!==inputM(f.width)||inputMm(native.dimensionsMm.depth)!==inputM(f.depth)||inputMm(native.dimensionsMm.height)!==inputM(f.height))return bad('native-reference-mismatch');
 const token=`${r.presetId}-${native.revision}-near-${native.sha256.slice(0,12)}`;
 const asset=s.assets.find(a=>a.id===t.assetModelId);
 if(!asset||asset.id!==`builtin-${token}`||asset.storageKey!==`builtin:${token}`||asset.mimeType!=='model/gltf-binary'||asset.byteLength!==native.byteLength)return bad('native-reference-mismatch');
 // This compares registry metadata, not actual GLB bytes or physical operating face.
 // Caller explicitly chose source plan −Y reference; no direction is inferred from kind.
 const dir=direction(c.rotation),band=frontRect(c.box,dir,fc);
 return{known:c,band,row:{fixtureId:f.id,fixtureTypeId:t.id,assetId:asset.id,frontDirection:dir,declaredFrontClearanceMm:fc/GRID,declaredSideClearanceMm:sc/GRID,fixtureBoxMm:rect(c.box),bandMm:rect(band)}};
}
function facing(a:GridRect,ad:Direction,b:GridRect,bd:Direction):number|null{
 const crossY=Math.min(a[3],b[3])>Math.max(a[1],b[1]),crossX=Math.min(a[2],b[2])>Math.max(a[0],b[0]);
 const gap=ad==='+X'&&bd==='-X'&&crossY?b[0]-a[2]:ad==='-X'&&bd==='+X'&&crossY?a[0]-b[2]:
 ad==='+Y'&&bd==='-Y'&&crossX?b[1]-a[3]:ad==='-Y'&&bd==='+Y'&&crossX?a[1]-b[3]:-1;
 return gap>=0?gap:null;
}
/** Two expressly selected opposing front bands. Side clearance is reported only as a
 * generic authored type value; no construction requirement or obstacle/path safety. */
export function auditOpposingFrontBandsV1(s:OperationalReferenceSourceV1,r:OperationalFrontRequestV1):OperationalFrontResultV1{
 if(!r||!r.first||!r.second||r.first.fixtureId===r.second.fixtureId)return bad('unknown-front-basis');
 const fp=sourceFootprint(s,r.levelId);if(!Array.isArray(fp))return fp as Unassessed;
 const a=front(s,r.first),b=front(s,r.second);
 const witness=snapshot(s,r.levelId);
 if('status'in a)return{...a,snapshot:witness,targetKind:'fixture',targetIds:[r.first.fixtureId]};
 if('status'in b)return{...b,snapshot:witness,targetKind:'fixture',targetIds:[r.second.fixtureId]};
 const gap=facing(a.known.box,a.row.frontDirection,b.known.box,b.row.frontDirection);if(gap===null)return{...bad('not-opposing-faces'),snapshot:witness,targetKind:'fixture',targetIds:[r.first.fixtureId,r.second.fixtureId]};
 const hit=intersect(a.band,b.band);
 return{status:'reference-only',scope:OPERATIONAL_REFERENCE_SCOPE_V1,actualOperation:'not-assessed',snapshot:witness,
 first:a.row,second:b.row,facingGapMm:gap/GRID,overlapMm:hit?rect(hit):null,simultaneousReferenceOverlap:reportArea(area(hit)),
 firstBandAgainstSecondClosed:reportArea(area(intersect(a.band,b.known.box))),secondBandAgainstFirstClosed:reportArea(area(intersect(b.band,a.known.box)))};
}
