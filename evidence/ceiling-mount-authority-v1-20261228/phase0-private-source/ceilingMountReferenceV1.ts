/** PRIVATE phase0 ceiling-mounted body reference resolver (not wired to native schema/UI).
 * All vertical and stock dimensions are exact integer deci-mm; no fallback placement,
 * manufacturing/installation certification, registration, light emission or renderer admission.
 */
import type { Ceiling, Fixture, Level, Point } from '../types';
import { fixturePolygon, polygonInsidePolygon, polygonArea, polygonIntersectionArea } from './geometry';

export type DeciMm = number;
type XY = readonly [DeciMm, DeciMm];
export interface CeilingMountHostV1 {
  readonly levelId: string; readonly ceilingId: string;
  readonly undersideDmm: DeciMm; readonly thicknessDmm: DeciMm;
  readonly footprintKey: string;
}
export interface CeilingMountBodyV1 {
  readonly widthDmm: DeciMm; readonly depthDmm: DeciMm; readonly heightDmm: DeciMm;
  readonly assetPresetId: string; readonly assetVersion: string;
}
export type CeilingMountBasisV1 =
  | { readonly kind: 'bottom-fl'; readonly bottomDmm: DeciMm }
  | { readonly kind: 'ceiling-to-body-bottom'; readonly dropDmm: DeciMm };
export type CeilingMountRangeV1 =
  | { readonly kind: 'unknown' }
  | { readonly kind: 'catalog-reference'; readonly minDropDmm: DeciMm; readonly maxDropDmm: DeciMm; readonly sourceKey: string };
export interface CeilingMountV1 {
  readonly schemaVersion: 1;
  readonly host: CeilingMountHostV1;
  readonly basis: CeilingMountBasisV1;
  readonly body: CeilingMountBodyV1;
  readonly sourceRange: CeilingMountRangeV1;
  readonly state: 'authored-geometric-reference';
}
/** Caller-owned, independently admitted registry only. Never derive authority from document metadata.
 * A known range is the exact authorized SKU/hanger and ceiling-to-body-bottom datum.
 */
export interface CeilingMountAuthorityV1 {
  readonly supportsExplicitCeilingMount: true;
  readonly body: CeilingMountBodyV1;
  readonly sourceRange: CeilingMountRangeV1;
}
export type CeilingMountIssue =
  | 'malformed-descriptor' | 'fixture-mode-conflict' | 'fixture-body-invalid' | 'asset-authority-missing'
  | 'asset-body-mismatch' | 'source-range-mismatch' | 'level-missing-or-invalid' | 'host-missing-or-ambiguous'
  | 'host-invalid' | 'host-snapshot-stale' | 'body-outside-host' | 'other-ceiling-invalid'
  | 'other-ceiling-overlap' | 'vertical-outside-host' | 'drop-outside-source-range';
export type CeilingMountResultV1 =
  | { readonly status: 'legacy'; readonly fl: null }
  | { readonly status: 'malformed'; readonly fl: null; readonly issue: 'malformed-descriptor' }
  | { readonly status: 'needs-review'; readonly fl: null; readonly issue: CeilingMountIssue; readonly storedReference: CeilingMountV1 }
  | { readonly status: 'valid-geometric-reference'; readonly fl: { readonly bottomDmm: DeciMm; readonly topDmm: DeciMm; readonly dropDmm: DeciMm };
      readonly levelFloorDmm: DeciMm; readonly hostId: string; readonly sourceRangeStatus: 'known-in-range' | 'unknown'; readonly installation: 'unverified';
      readonly storedReference: CeilingMountV1 };

const MAX_PLAN_DMM = 5_600_000; // x/y +/-500m plus 60m footprint; bound exact integer operations
const MAX_SPAN_DMM = 600_000;
const MAX_HEIGHT_DMM = 300_000;
const MAX_POINTS = 256;
const MAX_FOOTPRINT_KEY = 10_000;
const BODY_KEYS = ['widthDmm','depthDmm','heightDmm','assetPresetId','assetVersion'] as const;
const ID = /^[A-Za-z0-9._:-]{1,160}$/;
function rec(v: unknown): v is Record<string, unknown> { return typeof v === 'object' && v !== null && !Array.isArray(v); }
function exactKeys(o: Record<string,unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(o); return own.length===keys.length && keys.every(k=>Object.prototype.hasOwnProperty.call(o,k));
}
function id(v: unknown): v is string { return typeof v==='string' && ID.test(v); }
function int(v: unknown, min: number, max: number): v is number {return typeof v==='number' && Number.isSafeInteger(v)&&v>=min&&v<=max;}
/** Round only binary representation noise, never real sub-0.1mm authored values. */
export function metresToExactDeciMm(v: unknown, min: number, max: number): number|null {
  if(typeof v!=='number'||!Number.isFinite(v))return null;
  const q=Math.round(v*10000);
  return int(q,min,max)&&Math.abs(v-q/10000)<=1e-12 ? (q===0?0:q) : null;
}
function body(v:unknown): CeilingMountBodyV1|null {
  if(!rec(v)||!exactKeys(v,BODY_KEYS)||!int(v.widthDmm,1,MAX_SPAN_DMM)||!int(v.depthDmm,1,MAX_SPAN_DMM)||!int(v.heightDmm,1,MAX_HEIGHT_DMM)||!id(v.assetPresetId)||!id(v.assetVersion))return null;
  return {widthDmm:v.widthDmm,depthDmm:v.depthDmm,heightDmm:v.heightDmm,assetPresetId:v.assetPresetId,assetVersion:v.assetVersion};
}
function range(v:unknown): CeilingMountRangeV1|null {
  if(!rec(v))return null;
  if(v.kind==='unknown'&&exactKeys(v,['kind']))return {kind:'unknown'};
  if(v.kind==='catalog-reference'&&exactKeys(v,['kind','minDropDmm','maxDropDmm','sourceKey'])&&int(v.minDropDmm,0,MAX_HEIGHT_DMM)&&int(v.maxDropDmm,v.minDropDmm,MAX_HEIGHT_DMM)&&id(v.sourceKey))return {kind:'catalog-reference',minDropDmm:v.minDropDmm,maxDropDmm:v.maxDropDmm,sourceKey:v.sourceKey};
  return null;
}
function basis(v:unknown): CeilingMountBasisV1|null {
  if(!rec(v))return null;
  if(v.kind==='bottom-fl'&&exactKeys(v,['kind','bottomDmm'])&&int(v.bottomDmm,0,MAX_HEIGHT_DMM))return {kind:'bottom-fl',bottomDmm:v.bottomDmm};
  if(v.kind==='ceiling-to-body-bottom'&&exactKeys(v,['kind','dropDmm'])&&int(v.dropDmm,1,MAX_HEIGHT_DMM))return {kind:'ceiling-to-body-bottom',dropDmm:v.dropDmm};
  return null;
}
function orient(a:XY,b:XY,c:XY): bigint {
  return BigInt(b[0]-a[0])*BigInt(c[1]-a[1])-BigInt(b[1]-a[1])*BigInt(c[0]-a[0]);
}
function between(a:XY,b:XY,p:XY): boolean {
  return p[0]>=Math.min(a[0],b[0])&&p[0]<=Math.max(a[0],b[0])&&p[1]>=Math.min(a[1],b[1])&&p[1]<=Math.max(a[1],b[1]);
}
function intersects(a:XY,b:XY,c:XY,d:XY): boolean {
  const o1=orient(a,b,c),o2=orient(a,b,d),o3=orient(c,d,a),o4=orient(c,d,b);
  return (o1===0n&&between(a,b,c))||(o2===0n&&between(a,b,d))||(o3===0n&&between(c,d,a))||(o4===0n&&between(c,d,b))||
    (((o1>0n&&o2<0n)||(o1<0n&&o2>0n))&&((o3>0n&&o4<0n)||(o3<0n&&o4>0n)));
}
/** Simple exact integer polygon, no self intersection/duplicate vertices/backtracking.
 * Canonical rotation and positive winding; geometry identity only, not a signature.
 */
function canonicalPolygon(points: readonly XY[]): XY[]|null {
  if(points.length<3||points.length>MAX_POINTS)return null;
  const seen=new Set<string>();
  for(const q of points) {
    if(!int(q[0],-MAX_PLAN_DMM,MAX_PLAN_DMM)||!int(q[1],-MAX_PLAN_DMM,MAX_PLAN_DMM))return null;
    const k=q.join(',');if(seen.has(k))return null;seen.add(k);
  }
  let area=0n; const n=points.length;
  for(let i=0;i<n;i++){
    const a=points[i],b=points[(i+1)%n],c=points[(i+2)%n];
    // Consecutive collinear monotone vertices allowed; reversal/backtracking rejected.
    if(orient(a,b,c)===0n&&!between(a,c,b))return null;
    area+=BigInt(a[0])*BigInt(b[1])-BigInt(a[1])*BigInt(b[0]);
    for(let j=i+1;j<n;j++){
      if(j===i+1||(i===0&&j===n-1))continue;
      if(intersects(a,b,points[j],points[(j+1)%n]))return null;
    }
  }
  if(area===0n)return null;
  const a=(area>0n?[...points]:[...points].reverse());
  let k=0;for(let i=1;i<n;i++)if(a[i][0]<a[k][0]||(a[i][0]===a[k][0]&&a[i][1]<a[k][1]))k=i;
  return [...a.slice(k),...a.slice(0,k)];
}
function validFootprintKey(key:unknown): key is string {
  if(typeof key!=='string'||key.length>MAX_FOOTPRINT_KEY)return false;
  try{
    const q:unknown=JSON.parse(key);if(!Array.isArray(q)||q.length<3||q.length>MAX_POINTS||!q.every(x=>Array.isArray(x)&&x.length===2&&int(x[0],-MAX_PLAN_DMM,MAX_PLAN_DMM)&&int(x[1],-MAX_PLAN_DMM,MAX_PLAN_DMM)))return false;
    const c=canonicalPolygon(q as XY[]);return c!==null&&JSON.stringify(c)===key;
  }catch{return false;}
}
function host(v:unknown): CeilingMountHostV1|null {
  if(!rec(v)||!exactKeys(v,['levelId','ceilingId','undersideDmm','thicknessDmm','footprintKey'])||!id(v.levelId)||!id(v.ceilingId)||!int(v.undersideDmm,1,MAX_HEIGHT_DMM)||!int(v.thicknessDmm,1,MAX_HEIGHT_DMM)||!validFootprintKey(v.footprintKey))return null;
  return {levelId:v.levelId,ceilingId:v.ceilingId,undersideDmm:v.undersideDmm,thicknessDmm:v.thicknessDmm,footprintKey:v.footprintKey};
}
/** Presence semantics: undefined is legacy, null/malformed is explicit error. */
export function parseCeilingMountV1(value:unknown): {status:'legacy'}|{status:'malformed'}|{status:'parsed';reference:CeilingMountV1} {
  if(value===undefined)return {status:'legacy'};
  if(!rec(value)||!exactKeys(value,['schemaVersion','host','basis','body','sourceRange','state'])||value.schemaVersion!==1||value.state!=='authored-geometric-reference')return {status:'malformed'};
  const h=host(value.host),b=body(value.body),z=basis(value.basis),r=range(value.sourceRange);
  if(!h||!b||!z||!r)return {status:'malformed'};
  return {status:'parsed',reference:{schemaVersion:1,host:h,basis:z,body:b,sourceRange:r,state:'authored-geometric-reference'}};
}
/** Explicit source host snapshot. Reject sub-grid coordinates instead of silently snapping. */
export function makeCeilingMountHostSnapshot(c: Ceiling): CeilingMountHostV1|null {
  if(!id(c.id)||!id(c.levelId))return null;
  const under=metresToExactDeciMm(c.elevation,1,MAX_HEIGHT_DMM),thick=metresToExactDeciMm(c.thickness,1,MAX_HEIGHT_DMM);
  const x=metresToExactDeciMm(c.x,-MAX_PLAN_DMM,MAX_PLAN_DMM),y=metresToExactDeciMm(c.y,-MAX_PLAN_DMM,MAX_PLAN_DMM),w=metresToExactDeciMm(c.width,1,MAX_SPAN_DMM),d=metresToExactDeciMm(c.depth,1,MAX_SPAN_DMM);
  if(under===null||thick===null||x===null||y===null||w===null||d===null)return null;
  let p:XY[];
  if(c.polygon!==undefined){
    if(!Array.isArray(c.polygon)||c.polygon.length<3||c.polygon.length>MAX_POINTS)return null;
    p=[];
    for(const q of c.polygon){
      if(!q||typeof q!=='object')return null;
      const a=metresToExactDeciMm(q.x,-MAX_PLAN_DMM,MAX_PLAN_DMM),b=metresToExactDeciMm(q.y,-MAX_PLAN_DMM,MAX_PLAN_DMM);
      if(a===null||b===null||a<0||b<0||a>w||b>d)return null;p.push([x+a,y+b]);
    }
  }else p=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]];
  const canonical=canonicalPolygon(p);if(!canonical)return null;
  const key=JSON.stringify(canonical);if(key.length>MAX_FOOTPRINT_KEY)return null;
  return {levelId:c.levelId,ceilingId:c.id,undersideDmm:under,thicknessDmm:thick,footprintKey:key};
}
function toPolygon(h:CeilingMountHostV1): Point[]{
  return (JSON.parse(h.footprintKey) as XY[]).map(q=>({x:q[0]/10000,y:q[1]/10000}));
}
function same(a:unknown,b:unknown):boolean{return JSON.stringify(a)===JSON.stringify(b);}
export function resolveCeilingMountV1(value:unknown, fixture:Fixture, levels:readonly Level[], ceilings:readonly Ceiling[], authority:readonly CeilingMountAuthorityV1[]):CeilingMountResultV1 {
  const parsed=parseCeilingMountV1(value);
  if(parsed.status==='legacy')return {status:'legacy',fl:null};
  if(parsed.status==='malformed')return {status:'malformed',fl:null,issue:'malformed-descriptor'};
  const r=parsed.reference;
  const fail=(issue:CeilingMountIssue):CeilingMountResultV1=>({status:'needs-review',fl:null,issue,storedReference:r});
  if(fixture.placementMode!=='ceiling'||fixture.phase==='demolish'||fixture.supportFixtureId!==undefined||fixture.hostWallId!==undefined||fixture.hostWallSide!==undefined||fixture.wallMountBaseElevation!==undefined)return fail('fixture-mode-conflict');
  if(!id(fixture.id)||!id(fixture.levelId)||!id(fixture.assetPresetId)||!Number.isFinite(fixture.x)||!Number.isFinite(fixture.y)||Math.abs(fixture.x)>500||Math.abs(fixture.y)>500||!Number.isFinite(fixture.rotation)||fixture.rotation<0||fixture.rotation>=360)return fail('fixture-body-invalid');
  const w=metresToExactDeciMm(fixture.width,1,MAX_SPAN_DMM),d=metresToExactDeciMm(fixture.depth,1,MAX_SPAN_DMM),h=metresToExactDeciMm(fixture.height,1,MAX_HEIGHT_DMM);
  if(w===null||d===null||h===null)return fail('fixture-body-invalid');
  if(fixture.assetPresetId!==r.body.assetPresetId||w!==r.body.widthDmm||d!==r.body.depthDmm||h!==r.body.heightDmm)return fail('asset-body-mismatch');
  const auth=authority.filter(a=>a&&a.supportsExplicitCeilingMount===true&&a.body&&a.body.assetPresetId===r.body.assetPresetId&&a.body.assetVersion===r.body.assetVersion);
  if(auth.length!==1)return fail('asset-authority-missing');
  const ab=body(auth[0].body),ar=range(auth[0].sourceRange);
  if(!ab||!same(ab,r.body))return fail('asset-body-mismatch');
  if(!ar||!same(ar,r.sourceRange))return fail('source-range-mismatch');
  const ll=levels.filter(l=>l.id===fixture.levelId);
  if(ll.length!==1||r.host.levelId!==fixture.levelId)return fail('level-missing-or-invalid');
  const levelHeight=metresToExactDeciMm(ll[0].height,1,MAX_HEIGHT_DMM),levelFloor=metresToExactDeciMm(ll[0].elevation,-MAX_PLAN_DMM,MAX_PLAN_DMM);
  if(levelHeight===null||levelFloor===null)return fail('level-missing-or-invalid');
  const hs=ceilings.filter(c=>c.id===r.host.ceilingId);
  if(hs.length!==1||hs[0].levelId!==fixture.levelId)return fail('host-missing-or-ambiguous');
  const actualHost=makeCeilingMountHostSnapshot(hs[0]);
  if(!actualHost||actualHost.undersideDmm>levelHeight)return fail('host-invalid');
  if(!same(actualHost,r.host))return fail('host-snapshot-stale');
  const fp=fixturePolygon(fixture),hp=toPolygon(actualHost),area=polygonArea(fp);
  if(!(area>0)||!Number.isFinite(area)||!polygonInsidePolygon(fp,hp,1e-7))return fail('body-outside-host');
  const overlap=polygonIntersectionArea(fp,hp);
  if(!Number.isFinite(overlap)||Math.abs(area-overlap)>1e-8)return fail('body-outside-host');
  // Conservative: another same-level ceiling projection overlaps body -> explicit review.
  for(const c of ceilings){
    if(c===hs[0]||c.levelId!==fixture.levelId)continue;
    const q=makeCeilingMountHostSnapshot(c);
    if(!q)return fail('other-ceiling-invalid');
    const z=polygonIntersectionArea(fp,toPolygon(q));
    if(!Number.isFinite(z))return fail('other-ceiling-invalid');
    if(z>1e-10)return fail('other-ceiling-overlap');
  }
  const bottom=r.basis.kind==='bottom-fl'?r.basis.bottomDmm:actualHost.undersideDmm-r.basis.dropDmm;
  const top=bottom+h,drop=actualHost.undersideDmm-bottom;
  if(!int(bottom,0,MAX_HEIGHT_DMM)||!int(top,1,MAX_HEIGHT_DMM)||!int(drop,1,MAX_HEIGHT_DMM)||top>actualHost.undersideDmm||top>levelHeight||drop<h)return fail('vertical-outside-host');
  if(r.sourceRange.kind==='catalog-reference'&&(drop<r.sourceRange.minDropDmm||drop>r.sourceRange.maxDropDmm))return fail('drop-outside-source-range');
  return {status:'valid-geometric-reference',fl:{bottomDmm:bottom,topDmm:top,dropDmm:drop},levelFloorDmm:levelFloor,hostId:actualHost.ceilingId,sourceRangeStatus:r.sourceRange.kind==='catalog-reference'?'known-in-range':'unknown',installation:'unverified',storedReference:r};
}
