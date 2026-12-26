import type { Fixture, FloorplanDocument, Point } from '../types';
import { convexPolygonsOverlap, fixturePolygon } from './geometry';
import { planningGeometryKey, planningReferenceStatus } from './planningReservationReference';
import { NOODLE_RAMEN_SOURCE_VERSIONS } from './noodlePlanningComparison';

/** A detached reference only, never a native asset, placement or support permission. */
export const SWD15A_REFERENCE=Object.freeze({
 sku:'SWD15A',effectiveLitres:14,dispenseMethod:'manual-lever' as const,
 catalogue:'https://cd.n-sen.com/catalog.pdf#page=17',nominalMm:Object.freeze([330,355,550] as const),
 projectedCadMm:Object.freeze([378.98,377.5,559] as const),
 conservativeBoxMm:Object.freeze([379,378,560] as const),
 drawing:'https://cd.n-sen.com/sanicook/SWD15A.pdf',drawingRevision:'A340-223A 2025.01.15',
 product:'https://www.n-sen.com/sanicook/SWD10A_15A',
 hostSource:'https://www.tanico.co.jp/catalog/PDF/sougou/88.pdf',
 sourceReceipt:'9a4f5e782a8a7eeef1e4a264484f00e1b7aa0e66',
 actualMaximumVerified:false,exactPhotoAndManualVerified:false,
 physicalSupportVerified:false,installationVerified:false,
} as const);
const levelId='level_ground';
const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
const grid=(n:unknown):n is number=>finite(n)&&Math.abs(n)<=120000&&Math.abs(n*10-Math.round(n*10))<1e-7;
const box=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
const nums=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>a[i]===v);
const noHost=(f:Fixture)=>f.supportFixtureId===undefined&&f.hostWallId===undefined&&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
const originalHost=(f:Fixture,expectedId:string)=>f.id===expectedId&&f.levelId===levelId&&f.assetPresetId==='tanico-tre-wt180nb'&&f.manufacturer==='タニコー'&&f.model==='TRE-WT-180NB'&&f.shapeKey==='worktable-open'&&f.kind==='counter'&&f.placementMode==='floor'&&f.phase==='new'&&f.adjustment===undefined&&noHost(f)&&nums([f.x,f.y,f.width,f.depth,f.height,f.rotation],[2.55,.25,1.8,.6,.85,0]);
const roundoff=1e-7; // mm floating arithmetic only, never a modelling clearance.
const zOverlap=(a:readonly [number,number],b:readonly [number,number])=>Math.min(a[1],b[1])-Math.max(a[0],b[0])>roundoff;
function rot(x:number,y:number,deg:number):Point{
 const rad=deg*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
 return {x:x*c-y*s,y:x*s+y*c};
}
const cleanZero=(v:number)=>Math.abs(v)<roundoff?0:v;
export interface SwdReferencePose {readonly uMm:number;readonly vMm:number;readonly rotationDeg:number}
export interface SwdReferenceSession {readonly sampleId:string;readonly sourceVersion:string;readonly sourceLevelId:string;readonly eligibleHostId:string;readonly sourceKey:string}
export type SwdReferenceInput={readonly selectedHostId:string|null;readonly pose:SwdReferencePose|null;readonly acknowledgedReferenceOnly:boolean};
type OpenResult={readonly state:'ready-for-explicit-selection';readonly session:SwdReferenceSession}|{readonly state:'hold';readonly reason:'source-or-layout-unverified'|'host-unverified'};
/** Scope fingerprint is exact source text, not a security digest or identity by name. */
export function openSwdReferenceSession(doc:FloorplanDocument,activeLevelId:string):OpenResult{
 const r=doc.project.planningReference,id=r?.origin.sampleId;
 const version=id&&Object.prototype.hasOwnProperty.call(NOODLE_RAMEN_SOURCE_VERSIONS,id)?NOODLE_RAMEN_SOURCE_VERSIONS[id as keyof typeof NOODLE_RAMEN_SOURCE_VERSIONS]:undefined;
 const levels=doc.levels.filter(l=>l.id===levelId);
 const gaps=r?.gaps.filter(g=>g.key==='soup')??[],g=gaps[0];
 if(!r||!id||!version||r.origin.sourceVersion!==version||r.schemaVersion!==1||r.origin.sourceKind!=='builtin-business-sample'||r.origin.sourceLevelId!==levelId||
  activeLevelId!==levelId||levels.length!==1||doc.levels.length!==1||levels[0].height!==2.7||levels[0].elevation!==0||
  doc.project.id!=='business-sample-'+id||doc.project.frontage!==7||doc.project.depth!==11||doc.project.ceilingHeight!==2.7||
  !nums(r.origin.originalFootprintMm,[7000,11000])||planningReferenceStatus(doc)!=='original-layout'||
  r.gaps.length!==5||gaps.length!==1||!g||g.label!=='スープ用機器'||g.priority!=='P1'||g.state!=='unplaced-reference'||
  g.reason!=='業態の必要設備。原寸型番・設置条件を確認して制作/実装'||g.sizeBasis!=='設計仮予約寸法（製品寸法ではない）'||
  g.rectMm!==undefined||g.candidateReference!==undefined||!nums(g.backlogIds,['BL-036']))return {state:'hold',reason:'source-or-layout-unverified'};
 const eligibleHostId='fixture-'+id+'-prep',hosts=doc.fixtures.filter(f=>f.id===eligibleHostId);
 if(hosts.length!==1||!originalHost(hosts[0],eligibleHostId)||new Set(doc.fixtures.map(f=>f.id)).size!==doc.fixtures.length)return {state:'hold',reason:'host-unverified'};
 const sourceKey=JSON.stringify([planningGeometryKey(doc),r,doc.fixtures]);
 return {state:'ready-for-explicit-selection',session:{sampleId:id,sourceVersion:version,sourceLevelId:levelId,eligibleHostId,sourceKey}};
}
function sameScope(a:SwdReferenceSession,b:SwdReferenceSession):boolean{
 return a.sampleId===b.sampleId&&a.sourceVersion===b.sourceVersion&&a.sourceLevelId===b.sourceLevelId&&a.eligibleHostId===b.eligibleHostId&&a.sourceKey===b.sourceKey;
}
export interface SwdReferenceGeometry {
 readonly hostLocalCornersMm:readonly Point[];readonly worldCornersMm:readonly Point[];
 readonly worldCenterMm:Point;readonly marginsMm:readonly [number,number,number,number]; // left/right/front/back, deck boundary arithmetic
 readonly bottomFlMm:850;readonly topFlMm:{readonly nominal:1400;readonly projectedCad:1409;readonly conservative:1410};
}
/** This helper admits only numeric geometry; no plan identity or physical support is inferred. */
export function swdReferenceGeometry(pose:SwdReferencePose):SwdReferenceGeometry|null{
 if(!grid(pose.uMm)||!grid(pose.vMm)||!grid(pose.rotationDeg)||pose.rotationDeg<0||pose.rotationDeg>=360)return null;
 const [w,d]=SWD15A_REFERENCE.conservativeBoxMm;
 const hostLocalCornersMm=box(-w/2,-d/2,w,d).map(p=>{const q=rot(p.x,p.y,pose.rotationDeg);return {x:pose.uMm+q.x,y:pose.vMm+q.y};});
 const x=hostLocalCornersMm.map(p=>p.x),y=hostLocalCornersMm.map(p=>p.y);
 return {hostLocalCornersMm,worldCornersMm:hostLocalCornersMm.map(p=>({x:2550+p.x,y:250+p.y})),
  worldCenterMm:{x:2550+pose.uMm,y:250+pose.vMm},
  marginsMm:[Math.min(...x),1800-Math.max(...x),Math.min(...y),600-Math.max(...y)].map(cleanZero) as [number,number,number,number],
  bottomFlMm:850,topFlMm:{nominal:1400,projectedCad:1409,conservative:1410}};
}
export interface SwdCollisionPeer {
 readonly id:string;readonly levelId:string;readonly polygonMm:readonly Point[]|null;
 /** null = no verified authored FL interval; do not substitute zero or generic height. */
 readonly flMm:readonly [number,number]|null;
}
function validRectPolygon(p:readonly Point[]|null):p is readonly Point[]{
 if(!p||p.length!==4||!p.every(v=>finite(v.x)&&finite(v.y)))return false;
 // Validate convex, consistently ordered strict shape, not a padded or degenerate quadrilateral.
 const turns=p.map((v,i)=>{const a=p[(i+1)%4],b=p[(i+2)%4];return (a.x-v.x)*(b.y-a.y)-(a.y-v.y)*(b.x-a.x);});
 return turns.every(t=>t>roundoff)||turns.every(t=>t<-roundoff);
}
export function diagnoseSwdReferenceCollision(geometry:SwdReferenceGeometry,peers:readonly SwdCollisionPeer[],targetLevel:string):{readonly conflicts:readonly string[];readonly unknowns:readonly string[]}{
 const conflicts:string[]=[],unknowns:string[]=[];
 const ids=new Set<string>();
 for(const p of peers){
  if(p.levelId!==targetLevel)continue;
  if(ids.has(p.id)){unknowns.push(p.id);continue;}ids.add(p.id);
  if(!validRectPolygon(p.polygonMm)){unknowns.push(p.id);continue;}
  if(!convexPolygonsOverlap([...geometry.worldCornersMm],[...p.polygonMm],roundoff))continue;
  if(!p.flMm||!p.flMm.every(finite)||p.flMm[1]<=p.flMm[0])unknowns.push(p.id);
  else if(zOverlap([geometry.bottomFlMm,geometry.topFlMm.conservative],p.flMm))conflicts.push(p.id);
 }
 return {conflicts:[...new Set(conflicts)].sort(),unknowns:[...new Set(unknowns)].sort()};
}
function scenePeers(doc:FloorplanDocument,hostId:string):SwdCollisionPeer[]{
 const peers:SwdCollisionPeer[]=[];
 const rect=(x:number,y:number,w:number,d:number)=>[x,y,w,d].every(finite)&&w>0&&d>0?box(x*1000,y*1000,w*1000,d*1000):null;
 for(const f of doc.fixtures){
  if(f.id===hostId||f.phase==='demolish')continue;
  const valid=[f.x,f.y,f.width,f.depth,f.rotation].every(finite)&&f.width>0&&f.depth>0;
  const fl=f.placementMode==='floor'&&noHost(f)&&finite(f.height)&&f.height>0?[0,f.height*1000] as const:null;
  peers.push({id:'fixture:'+f.id,levelId:f.levelId,polygonMm:valid?fixturePolygon(f).map(p=>({x:p.x*1000,y:p.y*1000})):null,flMm:fl});
 }
 for(const o of doc.obstacles)peers.push({id:'obstacle:'+o.id,levelId:o.levelId,polygonMm:rect(o.x,o.y,o.width,o.depth),flMm:null});
 for(const w of doc.walls){
  if(w.phase==='demolish')continue;
  // Wall openings and real occupancy not represented in this reference diagnostic.
  const dx=w.end.x-w.start.x,dy=w.end.y-w.start.y,len=Math.hypot(dx,dy);
  const valid=[w.start.x,w.start.y,w.end.x,w.end.y,w.thickness].every(finite)&&len>0&&w.thickness>0;
  const nx=valid?-dy/len*w.thickness/2:0,ny=valid?dx/len*w.thickness/2:0;
  const polygonMm=valid?[{x:w.start.x+nx,y:w.start.y+ny},{x:w.end.x+nx,y:w.end.y+ny},{x:w.end.x-nx,y:w.end.y-ny},{x:w.start.x-nx,y:w.start.y-ny}].map(p=>({x:p.x*1000,y:p.y*1000})):null;
  peers.push({id:'wall:'+w.id,levelId:w.levelId,polygonMm,flMm:null});
 }
 for(const c of doc.ceilings){
  // Unknown polygon shape is not silently replaced by a verified rectangular volume.
  const polygonMm=c.polygon===undefined?rect(c.x,c.y,c.width,c.depth):null;
  const flMm=finite(c.elevation)&&finite(c.thickness)&&c.elevation>=0&&c.thickness>0?[c.elevation*1000,(c.elevation+c.thickness)*1000] as const:null;
  peers.push({id:'ceiling:'+c.id,levelId:c.levelId,polygonMm,flMm});
 }
 for(const v of doc.verticalConnections)if(v.fromLevelId===levelId||v.toLevelId===levelId)peers.push({id:'vertical:'+v.id,levelId,polygonMm:null,flMm:null});
 return peers;
}
export type SwdReferenceResult=
 |{readonly state:'hold';readonly reason:'stale-session'|'host-not-selected'|'invalid-pose'}
 |{readonly state:'reference-only';readonly geometry:SwdReferenceGeometry;readonly conflicts:readonly string[];readonly unknowns:readonly string[];
   readonly diagnostics:'outside-deck'|'authored-envelope-conflict'|'authored-envelope-unknown'|'no-positive-overlap-in-authored-envelope';
   readonly mayRecordReference:boolean;readonly physicalSupportVerified:false;readonly loadsVerified:false;readonly thermalAndUtilityVerified:false;readonly installationVerified:false;readonly fulfillsDemand:false;readonly contributesToBudget:false;readonly admitsFixture:false};
/** Recheck current scope and explicit input every time; no default, auto clamp, or mutation. */
export function evaluateSwdReference(doc:FloorplanDocument,activeLevelId:string,session:SwdReferenceSession,input:SwdReferenceInput):SwdReferenceResult{
 const current=openSwdReferenceSession(doc,activeLevelId);
 if(current.state!=='ready-for-explicit-selection'||!sameScope(current.session,session))return {state:'hold',reason:'stale-session'};
 if(input.selectedHostId!==session.eligibleHostId)return {state:'hold',reason:'host-not-selected'};
 const geometry=input.pose?swdReferenceGeometry(input.pose):null;
 if(!geometry)return {state:'hold',reason:'invalid-pose'};
 const {conflicts,unknowns}=diagnoseSwdReferenceCollision(geometry,scenePeers(doc,session.eligibleHostId),levelId);
 const diagnostics=geometry.marginsMm.some(m=>m<0)?'outside-deck':conflicts.length?'authored-envelope-conflict':unknowns.length?'authored-envelope-unknown':'no-positive-overlap-in-authored-envelope';
 return {state:'reference-only',geometry,conflicts,unknowns,diagnostics,
  mayRecordReference:diagnostics==='no-positive-overlap-in-authored-envelope'&&input.acknowledgedReferenceOnly===true,
  physicalSupportVerified:false,loadsVerified:false,thermalAndUtilityVerified:false,installationVerified:false,fulfillsDemand:false,contributesToBudget:false,admitsFixture:false};
}
