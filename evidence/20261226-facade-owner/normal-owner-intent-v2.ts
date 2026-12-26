import type {Point,Fixture,Obstacle,Ceiling,Zone} from '../types';
import {planRegisteredWallDesignReference,registeredWallDesignSnapshot,type RegisteredWallDesignSource} from './registeredWallDesignReference';
import {deriveTenantFrontageLayout} from './tenantFrontageLayout';
import {projectTenantFrontagePlan} from './tenantFrontageFrame';
import {normalizeProjectFootprintV4,resolveFootprintSetV4} from './projectFootprintV4';
import {tenantFixturePolygonRelation} from './tenantDepthFixtureAdmission';

/** Design-intent admission ONLY; no persistence, renderer, real approval, or production geometry. */
export const NORMAL_FACADE_OWNER_INTENT='normal-facade-owner-intent-v1';
export type NormalFacadeOwnerSource=RegisteredWallDesignSource&{fixtures:readonly Fixture[];obstacles:readonly Obstacle[];ceilings:readonly Ceiling[];zones:readonly Zone[]};
export type OwnerIdentity={projectId:string;levelId:string;tenantId:string;leaseEdgeId:string;commonAreaId:string;footprintSetId:string;regionId:string;ringId:string;boundaryStart:Point;boundaryEnd:Point;wallId:string;openingId:string;layoutId:string;entranceId:string;opaqueElementIds:readonly string[]};
type R=readonly [number,number,number,number]; // canonical station / FL ticks 0.1mm
export type OwnerRoleRow={id:string;kind:'shell-solid'|'opening-void'|'documented-upper-void'|'facade-job';rect:R;sourceOpeningId?:string;sourceRole?:string};
export type OwnerRoleReviewSource={scope:'synthetic-source-roster-review-only';sourceSnapshot:string;identity:OwnerIdentity;generatedHeightTicks:number;generatedThicknessTicks:number;rows:readonly OwnerRoleRow[]};
export type OwnerRoleDecision={id:string;action:'retain'|'replace-owned'|'split-retain-outside'|'retain-opening-void'|'retain-upper-void';retainedRects:readonly R[]};
export type NormalFacadeOwnerIntent={schemaVersion:1;scope:typeof NORMAL_FACADE_OWNER_INTENT;sourceSnapshot:string;identity:OwnerIdentity;mode:'registered-wall-priority-in-owned-station-fl';upperPolicy:'retain-original-generated-domain';evidence:{state:'reference';label:string};roleReview:{state:'pending'}|{state:'verified-synthetic-review';rosterSnapshot:string;decisions:readonly OwnerRoleDecision[]}};
const fail=(reason:string)=>({ok:false as const,reason});
const q=(m:number):number|null=>Number.isFinite(m)&&Math.abs(m)<=2000&&Math.abs(m*10000-Math.round(m*10000))<=1e-6?Math.round(m*10000):null;
const mm=(m:number):number|null=>typeof m==='number'?q(m/1000):null;
const pointQ=(p:Point):[number,number]|null=>{const x=q(p.x),y=q(p.y);return x===null||y===null?null:[x,y]};
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
const id=(x:unknown):x is string=>typeof x==='string'&&x.length>0&&x.length<=256&&x.trim()===x;
const ids=(a:readonly string[])=>a.every(id)&&new Set(a).size===a.length;
const area=(r:R)=>BigInt(r[1]-r[0])*BigInt(r[3]-r[2]);
const ov=(a:R,b:R):R|null=>{const r:R=[Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.min(a[3],b[3])];return r[1]>r[0]&&r[3]>r[2]?r:null};
const contains=(a:R,b:R)=>a[0]<=b[0]&&a[1]>=b[1]&&a[2]<=b[2]&&a[3]>=b[3];
const sortRects=(a:readonly R[])=>[...a].sort((p,r)=>p[0]-r[0]||p[1]-r[1]||p[2]-r[2]||p[3]-r[3]);
const rectOk=(r:R)=>Array.isArray(r)&&r.length===4&&r.every(x=>Number.isSafeInteger(x)&&Math.abs(x)<=20000000)&&r[1]>r[0]&&r[3]>r[2];
function subtract(a:R,b:R):R[]{
 const x=ov(a,b);if(!x)return [a];
 return sortRects(([ [a[0],x[0],a[2],a[3]], [x[1],a[1],a[2],a[3]], [x[0],x[1],a[2],x[2]], [x[0],x[1],x[3],a[3]] ] as R[]).filter(rectOk));
}
const exactKeys=(value:unknown,keys:readonly string[])=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
export const normalFacadeOwnerSourceSnapshot=(source:NormalFacadeOwnerSource)=>registeredWallDesignSnapshot(source);
export const normalFacadeOwnerRosterSnapshot=(roster:OwnerRoleReviewSource)=>JSON.stringify(roster);

export function admitNormalFacadeOwnerIntent(source:NormalFacadeOwnerSource,intent:NormalFacadeOwnerIntent|null,roster?:OwnerRoleReviewSource){
 if(!intent)return fail('explicit-intent-required');
 try{
  if(!exactKeys(intent,['schemaVersion','scope','sourceSnapshot','identity','mode','upperPolicy','evidence','roleReview'])||intent.schemaVersion!==1||intent.scope!==NORMAL_FACADE_OWNER_INTENT||intent.mode!=='registered-wall-priority-in-owned-station-fl'||intent.upperPolicy!=='retain-original-generated-domain'||!exactKeys(intent.evidence,['state','label'])||intent.evidence.state!=='reference'||!id(intent.evidence.label))return fail('intent-schema');
  const snapshot=normalFacadeOwnerSourceSnapshot(source),i=intent.identity;
  if(intent.sourceSnapshot!==snapshot)return fail('source-stale');
  if(!exactKeys(i,['projectId','levelId','tenantId','leaseEdgeId','commonAreaId','footprintSetId','regionId','ringId','boundaryStart','boundaryEnd','wallId','openingId','layoutId','entranceId','opaqueElementIds'])||![i.projectId,i.levelId,i.tenantId,i.leaseEdgeId,i.commonAreaId,i.footprintSetId,i.regionId,i.ringId,i.wallId,i.openingId,i.layoutId,i.entranceId].every(id)||!Array.isArray(i.opaqueElementIds)||!ids(i.opaqueElementIds)||!i.opaqueElementIds.length)return fail('owner-identity');
  if(!exactKeys(i.boundaryStart,['x','y'])||!exactKeys(i.boundaryEnd,['x','y']))return fail('owner-boundary');
  if(source.fixtures.some(f=>f.levelId===i.levelId)||source.obstacles.some(o=>o.levelId===i.levelId)||source.zones.some(z=>z.levelId===i.levelId))return fail('independent-design-conflicts-unsupported');
  if(!ids(source.ceilings.map(c=>c.id)))return fail('ceiling-duplicate');
  const selected=planRegisteredWallDesignReference(source,{projectId:i.projectId,levelId:i.levelId,tenantId:i.tenantId,edgeId:i.leaseEdgeId,commonAreaId:i.commonAreaId,wallId:i.wallId,selectedOpeningId:i.openingId,sourceSnapshot:snapshot});
  if(!selected.ok)return fail('registered-wall:'+selected.reason);
  const m=selected.manifest;
  if(m.apertures.length!==1||m.apertures[0]!.id!==i.openingId||m.apertures[0]!.kind!=='passage'||m.apertures[0]!.source.operation!=='none'||m.apertures[0]!.source.sillHeight!==0||m.apertures[0]!.source.leafCount!==undefined||m.apertures[0]!.source.opensToward!==undefined)return fail('passive-opening-only');
  for(const c of source.ceilings.filter(c=>c.levelId===i.levelId)){
   if([c.x,c.y,c.width,c.depth,c.elevation,c.thickness].some(v=>q(v)===null)||c.width<=0||c.depth<=0||c.thickness<=0)return fail('ceiling-unknown');
   const polygon=c.polygon??[{x:c.x,y:c.y},{x:c.x+c.width,y:c.y},{x:c.x+c.width,y:c.y+c.depth},{x:c.x,y:c.y+c.depth}];
   if(!tenantFixturePolygonRelation(polygon,m.footprintM,'strict-disjoint'))return fail('ceiling-contact');
  }
  const normalized=normalizeProjectFootprintV4(source.project);
  if(!normalized.ok||normalized.model.levelOverrides.length)return fail('footprint-unsupported');
  const fs=resolveFootprintSetV4(normalized.model,i.levelId);
  if(fs.id!==i.footprintSetId||fs.regions.length!==1)return fail('boundary-source');
  const region=fs.regions[0]!;
  if(region.id!==i.regionId||region.outer.id!==i.ringId||region.holes.length||region.outer.points.length!==4)return fail('boundary-source');
  const a=pointQ(i.boundaryStart),b=pointQ(i.boundaryEnd),ring=region.outer.points.map(pointQ);
  if(!a||!b||ring.some(p=>!p))return fail('boundary-grid');
  const ps=ring as [number,number][];
  if(ps.filter((p,j)=>same(p,a)&&same(ps[(j+1)%ps.length],b)||same(p,b)&&same(ps[(j+1)%ps.length],a)).length!==1||ps.some((p,j)=>{const n=ps[(j+1)%ps.length]!;return (p[0]===n[0])===(p[1]===n[1]);}))return fail('boundary-source');
  const context=source.project.tenantContext!,level=source.levels.find(l=>l.id===i.levelId)!,layouts=source.project.tenantFrontageLayouts??[];
  if(!ids(layouts.map(x=>x.id)))return fail('layout-duplicate');
  const layout=layouts.filter(x=>x.id===i.layoutId&&x.edgeId===i.leaseEdgeId&&x.levelId===i.levelId);
  if(layout.length!==1||layout[0]!.evidence.state!=='reference')return fail('layout-source');
  const r=deriveTenantFrontageLayout(context,level,layout[0]);
  if(!r.ok||r.master.status!=='concept-reference-only')return fail('layout-hold');
  const frame=r.master.frame;
  // First scope only: full lease edge exactly equals canonical exterior boundary, direction explicit.
  if(!same(pointQ(frame.start),a)||!same(pointQ(frame.end),b)||![frame.tangent.x,frame.tangent.y,frame.outwardNormal.x,frame.outwardNormal.y].every(v=>[-1,0,1].includes(v))||ps.some(p=>(p[0]-a[0])*frame.outwardNormal.x+(p[1]-a[1])*frame.outwardNormal.y>0))return fail('lease-not-canonical-exterior');
  const L=mm(frame.lengthMmExact),H=q(level.height),wall=m.sourceWall,A=projectTenantFrontagePlan(frame,wall.start),B=projectTenantFrontagePlan(frame,wall.end);
  if(L===null||H===null||H<=m.heightTicks||q(source.project.ceilingHeight)!==H||!A||!B||mm(A.normalMm)!==0||mm(B.normalMm)!==0)return fail('wall-frame');
  const s0=mm(A.stationMm),s1=mm(B.stationMm);
  if(s0===null||s1===null||Math.abs(s1-s0)!==m.lengthTicks)return fail('wall-station');
  const sign=Math.sign(s1-s0),owned:R=[Math.min(s0,s1),Math.max(s0,s1),0,m.heightTicks];
  const canonical=(rr:R):R=>{const u=s0+sign*rr[0],v=s0+sign*rr[1];return [Math.min(u,v),Math.max(u,v),rr[2],rr[3]]};
  const aperture=canonical(m.apertures[0]!.rect),body=m.cells.map(c=>canonical(c.rect));
  const rawRect=(rr:{startStationMm:number;endStationMm:number;bottomFlMm:number;topFlMm:number}|null):R|null=>{
   if(!rr)return null;const v=[mm(rr.startStationMm),mm(rr.endStationMm),mm(rr.bottomFlMm),mm(rr.topFlMm)];return v.every(x=>x!==null)&&rectOk(v as unknown as R)?v as unknown as R:null;
  };
  const elems=layout[0]!.elements,entrance=elems.find(e=>e.id===i.entranceId);
  if(!entrance||entrance.kind!=='entrance'||entrance.evidence.state!=='reference'||!same(rawRect(entrance.rect),aperture))return fail('entrance-source');
  const linkedOpaque:{id:string;rect:R;ownedPieces:R[]}[]=[];
  for(const e of elems){
   const rect=rawRect(e.rect);if(!rect)return fail('unknown-frontage-rect');
   if(e.id===i.entranceId)continue;
   if(!ov(rect,owned))continue;
   if(e.kind!=='panel'||e.panelKind!=='opaque'||e.evidence.state!=='reference'||ov(rect,aperture))return fail('frontage-owned-role-conflict');
   const pieces=body.flatMap(b=>{const x=ov(rect,b);return x?[x]:[];});
   if(!pieces.length)return fail('opaque-source-mismatch');
   linkedOpaque.push({id:e.id,rect,ownedPieces:pieces});
  }
  const linkedIds=linkedOpaque.map(x=>x.id).sort();
  if(!same(linkedIds,[...i.opaqueElementIds].sort()))return fail('opaque-identity');
  for(const b of body){
   const coverage=linkedOpaque.flatMap(x=>{const rr=ov(b,x.rect);return rr?[rr]:[];});
   if(coverage.some((x,j)=>coverage.slice(j+1).some(y=>ov(x,y)))||coverage.reduce((n,x)=>n+area(x),0n)!==area(b))return fail('opaque-coverage');
  }
  const intentProof={scope:NORMAL_FACADE_OWNER_INTENT,normalFacadeUnchanged:true,sourceIntentOnly:true,identity:i,owned,aperture,bodyVolumeTicks3:m.volumeTicks3,linkedOpaque,upperPolicy:intent.upperPolicy,designPermission:false,neverNormalAdmission:true};
  const rev=intent.roleReview;
  if(rev.state==='pending'){
   if(!exactKeys(rev,['state']))return fail('role-review-schema');
   return {ok:true as const,state:'source-intent-valid-role-pending' as const,manifest:intentProof,geometryAdmission:false as const};
  }
  if(rev.state!=='verified-synthetic-review'||!exactKeys(rev,['state','rosterSnapshot','decisions'])||!roster||!exactKeys(roster,['scope','sourceSnapshot','identity','generatedHeightTicks','generatedThicknessTicks','rows'])||roster.scope!=='synthetic-source-roster-review-only'||roster.sourceSnapshot!==snapshot||!same(roster.identity,i)||rev.rosterSnapshot!==normalFacadeOwnerRosterSnapshot(roster))return fail('role-review-stale');
  if(roster.generatedHeightTicks!==H||roster.generatedThicknessTicks!==1600||!Array.isArray(roster.rows)||!roster.rows.length||roster.rows.length>128||!ids(roster.rows.map(x=>x.id))||!Array.isArray(rev.decisions)||!ids(rev.decisions.map(x=>x.id)))return fail('role-roster');
  const full:R=[0,L,0,H],rows=roster.rows;
  for(const x of rows){
   if(x.kind==='facade-job')return fail('unresolved-generated-facade-job');
   if(!rectOk(x.rect)||!contains(full,x.rect)||!id(x.id))return fail('role-rect');
   if(x.kind==='shell-solid'){
    if(!exactKeys(x,['id','kind','rect'])||ov(x.rect,aperture))return fail('solid-source-opening-conflict');
   }else if(x.kind==='opening-void'){
    if(!exactKeys(x,['id','kind','rect','sourceOpeningId'])||x.sourceOpeningId!==i.openingId||!contains(aperture,x.rect))return fail('opening-role-source');
   }else if(x.kind==='documented-upper-void'){
    if(!exactKeys(x,['id','kind','rect'])||x.rect[2]<owned[3])return fail('upper-role-source');
   }else return fail('unknown-role');
  }
  if(rows.some((x,j)=>rows.slice(j+1).some(y=>ov(x.rect,y.rect)))||rows.reduce((n,x)=>n+area(x.rect),0n)!==area(full))return fail('generated-role-partition');
  if(rows.filter(x=>x.kind==='opening-void').reduce((n,x)=>n+area(x.rect),0n)!==area(aperture))return fail('opening-role-coverage');
  const wanted:OwnerRoleDecision[]=rows.map(x=>{
   if(x.kind==='opening-void')return {id:x.id,action:'retain-opening-void',retainedRects:[x.rect]};
   if(x.kind==='documented-upper-void')return {id:x.id,action:'retain-upper-void',retainedRects:[x.rect]};
   const left=subtract(x.rect,owned);return {id:x.id,action:!ov(x.rect,owned)?'retain':left.length?'split-retain-outside':'replace-owned',retainedRects:left};
  });
  if(rev.decisions.length!==wanted.length||rev.decisions.some(x=>!exactKeys(x,['id','action','retainedRects'])||!Array.isArray(x.retainedRects)||x.retainedRects.some((r:R)=>!rectOk(r))))return fail('role-decision-roster');
  const canonicalDecisions=(x:readonly OwnerRoleDecision[])=>[...x].sort((a,b)=>a.id.localeCompare(b.id)).map(d=>({...d,retainedRects:sortRects(d.retainedRects)}));
  if(!same(canonicalDecisions(rev.decisions),canonicalDecisions(wanted)))return fail('role-decision-mismatch');
  return {ok:true as const,state:'verified-synthetic-role-review-only' as const,manifest:{...intentProof,roleDecisions:wanted,generatedHeightTicks:H,generatedThicknessTicks:1600},geometryAdmission:false as const};
 }catch{return fail('intent-source-error');}
}
