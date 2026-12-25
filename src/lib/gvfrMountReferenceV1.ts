import type {Ceiling,Level,Opening,Point,Wall} from '../types';
import {polygonArea,polygonInsidePolygon,polygonIntersectionArea} from './geometry';

/** BL052 exact source geometry only; no registered Fixture or price. */
export const GVFR200_REFERENCE = Object.freeze({
 assetId:'kyoritsu-gvfr200x200-face216-depth74-reference',
 manufacturer:'協立エアテック',model:'GV-FR 200×200',application:'general-return-intake-only',
 drawing:'https://kak-biru.jp/drawing/pdf/air/SG-6239.pdf',drawingRevision:'SG-6239 2015.08.31',
 nominalDuctWidthMm:200,nominalDuctHeightMm:200,faceWidthMm:216,faceHeightMm:216,totalDepthMm:74,
 visibleDepthMm:5,concealedDepthMm:69,faceOpeningMm:180,rearFrameMm:195,sourceCutoutMm:205,
 sourceSlitPitchMm:23,estimatedBladeCount:7,nearGlbSha256:'2db4b8b1db7e65e3665f6bbcd0d8a968058a9d3c860b4b745d0545d6ac0cf725',
 manufacturerPriceStatus:'unconfirmed'
} as const);
type Product=typeof GVFR200_REFERENCE;
export type GvfrReferenceEvidence={state:'unknown'}|{state:'reference';label:string};
export type GvfrMountTarget=
 | {mode:'wall-reference';hostId:string;side:-1|1;stationMm:number;bottomFlMm:number}
 | {mode:'ceiling-reference';hostId:string;centerXMm:number;centerYMm:number;headingDeg:number};
export interface GvfrMountReferenceV1 {
 schemaVersion:1;coordinateUnit:'mm';id:string;projectId:string;levelId:string;product:Product;
 target:GvfrMountTarget;hostFingerprint:string|null;
 /** Neither state is evidence of a real cutout, installation or physical clearance. */
 cutoutState:'unknown'|'proposed-source-reference';
 concealedSpaceState:'unknown'|'proposed-reference';
 evidence:GvfrReferenceEvidence;
}
export interface GvfrMountReferenceScene {
 projectId:string;activeLevelId:string;readOnly:boolean;
 levels:readonly Level[];walls:readonly Wall[];ceilings:readonly Ceiling[];openings:readonly Opening[];
}
type Vec3={x:number;y:number;z:number};
export interface GvfrReferencePose {
 mode:GvfrMountTarget['mode'];hostId:string;levelId:string;
 /** Coordinates in world m; +Z is absolute level elevation plus FL. Axes are local Blender model axes. */
 originWorldM:Vec3;localXAxis:Vec3;localYAxis:Vec3;localZAxis:Vec3;
 roomwardNormal:Vec3;faceCenterWorldM:Vec3;frontCenterWorldM:Vec3;rearCenterWorldM:Vec3;
 faceBottomFlMm:number;faceTopFlMm:number;referenceModelBottomFlMm:number;referenceModelTopFlMm:number;visibleRoomwardMm:5;concealedHostwardMm:69;
 fullDepthMm:74;faceWidthMm:216;faceHeightMm:216;sourceCutoutMm:205;sourceSlitPitchMm:23;
 /** Metadata only, not a placement transform applied to a live object. */
 sourceCutoutIsDrawingReference:true;nativeMounted:false;
}
export type GvfrReferenceIssue='invalid-structure'|'foreign-project'|'foreign-level'|'read-only'|'locked'
 |'missing-host'|'ambiguous-host'|'invalid-host'|'outside-host'|'opening-conflict'|'ceiling-conflict'
 |'stale-host'|'uncaptured-host';
export type GvfrMountReferenceResult=
 | {ok:false;state:'hold';issue:GvfrReferenceIssue;nativeAdmission:false;installation:'hold'}
 | {ok:true;state:'reference-only';reference:GvfrMountReferenceV1;pose:GvfrReferencePose;nativeAdmission:false;installation:'hold';
   excludedFrom:{fixtureCount:true;budget:true;normalOutput:true;placement:true;geometry:true;hvacCapacity:true};
   unresolved:readonly ['actual-cutout-unverified','concealed-space-unverified','fixing-load-unverified','airflow-unverified','ownership-approval-unverified','not-grease-exhaust']};
type Obj=Record<string,unknown>;
const obj=(v:unknown):v is Obj=>!!v&&typeof v==='object'&&!Array.isArray(v);
const keys=(v:Obj,k:string[])=>Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const finite=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=2_000_000;
const grid=(v:unknown):v is number=>finite(v)&&Math.abs(v*10-Math.round(v*10))<=1e-6;
const id=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=128&&/^[a-zA-Z0-9_.:-]+$/.test(v);
const pos=(v:unknown):v is number=>finite(v)&&v>0;
const EPS=1e-7; // metres comparison, 0.0001mm; no loose placement tolerance.
const fail=(issue:GvfrReferenceIssue)=>({ok:false,state:'hold',issue,nativeAdmission:false,installation:'hold'} as const);
function exactProduct(p:unknown):p is Product {
 return obj(p)&&keys(p,Object.keys(GVFR200_REFERENCE))&&Object.entries(GVFR200_REFERENCE).every(([k,v])=>p[k]===v);
}
function inspectStructure(raw:unknown):raw is GvfrMountReferenceV1 {
 if(!obj(raw)||!keys(raw,['schemaVersion','coordinateUnit','id','projectId','levelId','product','target','hostFingerprint','cutoutState','concealedSpaceState','evidence'])
  ||raw.schemaVersion!==1||raw.coordinateUnit!=='mm'||!id(raw.id)||!id(raw.projectId)||!id(raw.levelId)||!exactProduct(raw.product)
  ||!(raw.hostFingerprint===null||(typeof raw.hostFingerprint==='string'&&raw.hostFingerprint.length>0&&raw.hostFingerprint.length<=65536))
  ||(raw.cutoutState!=='unknown'&&raw.cutoutState!=='proposed-source-reference')
  ||(raw.concealedSpaceState!=='unknown'&&raw.concealedSpaceState!=='proposed-reference')
  ||!obj(raw.evidence))return false;
 const e=raw.evidence;
 if(e.state==='unknown'){if(!keys(e,['state']))return false;}
 else if(e.state==='reference'){if(!keys(e,['state','label'])||typeof e.label!=='string'||e.label.trim()!==e.label||!e.label.length||e.label.length>256)return false;}
 else return false;
 const t=raw.target;
 if(!obj(t)||!id(t.hostId)||[raw.projectId,raw.levelId,t.hostId].includes(raw.id))return false;
 if(t.mode==='wall-reference')return keys(t,['mode','hostId','side','stationMm','bottomFlMm'])&&(t.side===1||t.side===-1)
  &&grid(t.stationMm)&&t.stationMm>=0&&grid(t.bottomFlMm)&&t.bottomFlMm>=0;
 if(t.mode==='ceiling-reference')return keys(t,['mode','hostId','centerXMm','centerYMm','headingDeg'])&&grid(t.centerXMm)&&grid(t.centerYMm)
  &&finite(t.headingDeg)&&t.headingDeg>=0&&t.headingDeg<360;
 return false;
}
const clone=(v:GvfrMountReferenceV1):GvfrMountReferenceV1=>JSON.parse(JSON.stringify(v)) as GvfrMountReferenceV1;
/** Intrinsic native-v4 metadata only; no host matching or admission during storage. */
export function sanitizeGvfrMountReferenceV1(raw:unknown):GvfrMountReferenceV1|null{return inspectStructure(raw)?clone(raw):null;}
const point=(p:unknown):p is Point=>obj(p)&&finite(p.x)&&finite(p.y);
const ring=(c:Ceiling):Point[]|null=>{
 if(!point(c)||!pos(c.width)||!pos(c.depth))return null;
 const pts=c.polygon===undefined?[{x:0,y:0},{x:c.width,y:0},{x:c.width,y:c.depth},{x:0,y:c.depth}]:c.polygon;
 if(!Array.isArray(pts)||pts.length<3||pts.length>256||!pts.every(point))return null;
 const translated=pts.map(p=>({x:p.x+c.x,y:p.y+c.y}));
 if(!translated.every(point)||polygonArea(translated)<=EPS*EPS)return null;
 // Reject repeated vertices / non-adjacent edge crossing including self-contact.
 const cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
 const same=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)<=EPS;
 const orient=(x:number)=>Math.abs(x)<=EPS*EPS?0:Math.sign(x);
 const on=(a:Point,b:Point,p:Point)=>orient(cross(a,b,p))===0&&p.x>=Math.min(a.x,b.x)-EPS&&p.x<=Math.max(a.x,b.x)+EPS&&p.y>=Math.min(a.y,b.y)-EPS&&p.y<=Math.max(a.y,b.y)+EPS;
 for(let i=0;i<translated.length;i++)for(let j=i+1;j<translated.length;j++){
  if(same(translated[i],translated[j]))return null;
  if(j===i+1||(i===0&&j===translated.length-1))continue;
  const a=translated[i],b=translated[(i+1)%translated.length],c=translated[j],d=translated[(j+1)%translated.length];
  if(orient(cross(a,b,c))*orient(cross(a,b,d))<0&&orient(cross(c,d,a))*orient(cross(c,d,b))<0||on(a,b,c)||on(a,b,d)||on(c,d,a)||on(c,d,b))return null;
 }
 return translated;
};
const vec=(x:number,y:number,z:number):Vec3=>({x,y,z});
const plus=(a:Vec3,b:Vec3,k=1):Vec3=>vec(a.x+b.x*k,a.y+b.y*k,a.z+b.z*k);
/** Exact rigid reference position, only for an already valid metadata pose. */
export function projectGvfrReferenceLocalMm(p:Pick<GvfrReferencePose,'originWorldM'|'localXAxis'|'localYAxis'|'localZAxis'>,xMm:number,yMm:number,zMm:number):Vec3|null{
 if(![xMm,yMm,zMm].every(finite))return null;
 return plus(plus(plus(p.originWorldM,p.localXAxis,xMm/1000),p.localYAxis,yMm/1000),p.localZAxis,zMm/1000);
}
type Derived={ok:true;fingerprint:string;pose:GvfrReferencePose}|ReturnType<typeof fail>;
function finishPose(ref:GvfrMountReferenceV1,level:Level,axes:Pick<GvfrReferencePose,'originWorldM'|'localXAxis'|'localYAxis'|'localZAxis'|'roomwardNormal'>,fingerprint:string):Derived {
 const face=projectGvfrReferenceLocalMm(axes,0,-32,108)!,front=projectGvfrReferenceLocalMm(axes,0,-37,108)!,rear=projectGvfrReferenceLocalMm(axes,0,37,108)!;
 const bottom=ref.target.mode==='wall-reference'?ref.target.bottomFlMm:(face.z-level.elevation)*1000;
 const isWall=ref.target.mode==='wall-reference';
 return {ok:true,fingerprint,pose:{...axes,mode:ref.target.mode,hostId:ref.target.hostId,levelId:ref.levelId,
  faceCenterWorldM:face,frontCenterWorldM:front,rearCenterWorldM:rear,
  faceBottomFlMm:bottom,faceTopFlMm:isWall?bottom+216:bottom,
  referenceModelBottomFlMm:isWall?bottom:bottom-5,referenceModelTopFlMm:isWall?bottom+216:bottom+69,
  visibleRoomwardMm:5,concealedHostwardMm:69,fullDepthMm:74,faceWidthMm:216,faceHeightMm:216,sourceCutoutMm:205,
  sourceSlitPitchMm:23,sourceCutoutIsDrawingReference:true,nativeMounted:false}};
}
function derive(ref:GvfrMountReferenceV1,scene:GvfrMountReferenceScene):Derived {
 if(ref.projectId!==scene.projectId)return fail('foreign-project');
 if(ref.levelId!==scene.activeLevelId)return fail('foreign-level');
 const levels=scene.levels.filter(l=>l.id===ref.levelId);
 if(levels.length!==1)return fail('foreign-level');
 const level=levels[0],target=ref.target;
 if(!finite(level.elevation)||!pos(level.height))return fail('invalid-host');
 if(level.locked)return fail('locked');
 const levelKey=[level.id,level.elevation,level.height,level.locked];
 // Different entity types with the same host identity are ambiguous.
 const matches=[...scene.walls.filter(w=>w.id===target.hostId),...scene.ceilings.filter(c=>c.id===target.hostId)];
 if(matches.length===0)return fail('missing-host');if(matches.length!==1)return fail('ambiguous-host');
 if(target.mode==='wall-reference'){
  const wall=scene.walls.find(w=>w.id===target.hostId);if(!wall)return fail('invalid-host');
  if(wall.levelId!==level.id)return fail('foreign-level');
  if(wall.locked)return fail('locked');
  if(wall.phase==='demolish'||!point(wall.start)||!point(wall.end)||!pos(wall.thickness)||!pos(wall.height)||!finite(wall.baseOffset)||wall.baseOffset<0)return fail('invalid-host');
  const dx=wall.end.x-wall.start.x,dy=wall.end.y-wall.start.y,L=Math.hypot(dx,dy);
  if(!pos(L))return fail('invalid-host');
  const a=target.stationMm/1000,b=target.bottomFlMm/1000,half=.108,top=b+.216;
  if(a-half < -EPS||a+half>L+EPS||b<wall.baseOffset-EPS||top>Math.min(level.height,wall.baseOffset+wall.height)+EPS)return fail('outside-host');
  const localOpenings=scene.openings.filter(o=>o.hostWallId===wall.id);const seen=new Set<string>();
  for(const o of localOpenings){
   if(!id(o.id)||seen.has(o.id)||!finite(o.offset)||!pos(o.width)||!pos(o.height)||!finite(o.sillHeight)||o.sillHeight<0
    ||o.offset-o.width/2< -EPS||o.offset+o.width/2>L+EPS||o.sillHeight+o.height>wall.height+EPS)return fail('invalid-host');
   seen.add(o.id);
   const low=wall.baseOffset+o.sillHeight,high=low+o.height;
   if(Math.min(a+half,o.offset+o.width/2)-Math.max(a-half,o.offset-o.width/2)>EPS&&Math.min(top,high)-Math.max(b,low)>EPS)return fail('opening-conflict');
  }
  const tx=dx/L,ty=dy/L,nx=-ty,ny=tx,s=target.side;
  const F=vec(wall.start.x+a*tx+s*nx*wall.thickness/2,wall.start.y+a*ty+s*ny*wall.thickness/2,level.elevation+b);
  const room=vec(s*nx,s*ny,0),origin=plus(F,room,-.032);
  const fingerprint=JSON.stringify([levelKey,'wall',wall.id,wall.levelId,wall.start.x,wall.start.y,wall.end.x,wall.end.y,wall.thickness,wall.baseOffset,wall.height,wall.phase,wall.locked,
   localOpenings.map(o=>[o.id,o.offset,o.width,o.height,o.sillHeight,o.kind]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])))]);
  return finishPose(ref,level,{originWorldM:origin,localXAxis:vec(-s*tx,-s*ty,0),localYAxis:vec(-s*nx,-s*ny,0),localZAxis:vec(0,0,1),roomwardNormal:room},fingerprint);
 }
 const c=scene.ceilings.find(c=>c.id===target.hostId);if(!c)return fail('invalid-host');
 if(c.levelId!==level.id)return fail('foreign-level');
 if(c.locked)return fail('locked');
 if(!pos(c.elevation)||!pos(c.thickness)||c.elevation>.0000001+level.height||c.elevation<.005)return fail('invalid-host');
 const polygon=ring(c);if(!polygon)return fail('invalid-host');
 const r=target.headingDeg*Math.PI/180,t={x:Math.cos(r),y:Math.sin(r)},n={x:-Math.sin(r),y:Math.cos(r)};
 const Q={x:target.centerXMm/1000,y:target.centerYMm/1000};
 const face=[[-.108,-.108],[.108,-.108],[.108,.108],[-.108,.108]].map(([u,v])=>({x:Q.x+u*t.x+v*n.x,y:Q.y+u*t.y+v*n.y}));
 if(!polygonInsidePolygon(face,polygon,EPS))return fail('outside-host');
 // Explicit selected host only. Any other authored covering ceiling creates ambiguity, even equal heights.
 for(const other of scene.ceilings.filter(v=>v.levelId===level.id&&v.id!==c.id)){
  const q=ring(other);if(!q||!pos(other.elevation)||!pos(other.thickness)||other.elevation>level.height+EPS)return fail('invalid-host');
  if(polygonIntersectionArea(face,q)>EPS*EPS)return fail('ceiling-conflict');
 }
 const fingerprint=JSON.stringify([levelKey,'ceiling',c.id,c.levelId,c.x,c.y,c.width,c.depth,c.elevation,c.thickness,c.locked,c.polygon??null]);
 const O=vec(Q.x+.108*n.x,Q.y+.108*n.y,level.elevation+c.elevation+.032);
 return finishPose(ref,level,{originWorldM:O,localXAxis:vec(t.x,t.y,0),localYAxis:vec(0,0,1),localZAxis:vec(-n.x,-n.y,0),roomwardNormal:vec(0,0,-1)},fingerprint);
}
function referenceResult(ref:GvfrMountReferenceV1,pose:GvfrReferencePose):GvfrMountReferenceResult {
 return {ok:true,state:'reference-only',reference:clone(ref),pose,installation:'hold',nativeAdmission:false,
  excludedFrom:{fixtureCount:true,budget:true,normalOutput:true,placement:true,geometry:true,hvacCapacity:true},
  unresolved:['actual-cutout-unverified','concealed-space-unverified','fixing-load-unverified','airflow-unverified','ownership-approval-unverified','not-grease-exhaust']};
}
/** New explicit authored reference only, with null uncaptured host fingerprint. No writes. */
export function captureGvfrMountReference(raw:unknown,scene:GvfrMountReferenceScene):GvfrMountReferenceResult{
 if(scene.readOnly)return fail('read-only');
 if(!inspectStructure(raw))return fail('invalid-structure');
 if(raw.hostFingerprint!==null)return fail('stale-host');
 const d=derive(raw,scene);if(!d.ok)return d;
 return referenceResult({...raw,hostFingerprint:d.fingerprint},d.pose);
}
/** Existing reference is never silently rebound. HOLD has no usable pose. Read-only review supported. */
export function inspectGvfrMountReference(raw:unknown,scene:GvfrMountReferenceScene):GvfrMountReferenceResult{
 if(!inspectStructure(raw))return fail('invalid-structure');
 if(raw.hostFingerprint===null)return fail('uncaptured-host');
 const d=derive(raw,scene);if(!d.ok)return d;
 if(d.fingerprint!==raw.hostFingerprint)return fail('stale-host');
 return referenceResult(raw,d.pose);
}
