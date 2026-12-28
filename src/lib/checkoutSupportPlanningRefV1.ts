import type {FloorplanDocument} from '../types';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';

/** Independent planning reference only. No Fixture, native support edge,
 * load, collision, placement, cost, CG or installation admission. */
export const CHECKOUT_REFERENCE_V1={
 host:{presetId:'storeexpress-61-830-18-1-white-smalltop-open-h1100',revision:'0.1.0',nearSha256:'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2',catalogSha256:'1ced967b2bd9c422ff3a211cef5ce7a3a47de4b89379d34b77528d5d6a32f630'},
 device:{presetId:'toshibatec-qt300-15-white-max419',revision:'0.1.1',nearSha256:'d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c',catalogSha256:'d8296ffa5fb91580c86f338f1786bb4d351765ff8ca84b36789d332e21490802',envelopeMm:[359,280,419] as const},
} as const;
export type CheckoutSurfaceRoleV1='staff-main-exposed'|'customer-small-top';
type Identity={presetId:string;revision:string;nearSha256:string;catalogSha256:string};
type HostPose={xMm:number;yMm:number;rotationDeg:number;widthMm:number;depthMm:number;heightMm:number};
export type CheckoutSupportPlanningRefV1={
 app:'floorplan-checkout-support-planning-reference';version:1;
 source:{projectId:string;documentVersion:4;profile:'native-v4-scene-no-view-time-sha256-v1';canonicalSha256:string;rawNativeSha256:string};
 host:Identity&{fixtureId:string;levelId:string;pose:HostPose};
 role:CheckoutSurfaceRoleV1;
 device:Identity&{envelopeMm:[number,number,number]};
 poseLocalMm:{centerX:number;centerY:number;rotationDeg:number};
 state:'planning-reference-only';
 limits:{load:'unknown';installation:'unknown';operation:'unknown';electrical:'unknown'};
};
export type CheckoutPlanningSourceBytesV1={rawNative:Uint8Array;hostNear:Uint8Array;hostCatalog:Uint8Array;deviceNear:Uint8Array;deviceCatalog:Uint8Array};
type Point={x:number;y:number};
type Issue='invalid-sidecar'|'unsupported-profile'|'unknown-host'|'unknown-device'|'source-unconfirmed'|'stale-source'|'invalid-host'|'asset-mismatch'|'overhang'|'height-outside-level';
const noAdmission={nativeAdmission:false,supportAdmission:false,fixtureCreated:false,physicalAdmission:false,rendererAdmission:false,videoAdmission:false,collision:'not-assessed',load:'unknown',installation:'unknown',operation:'unknown',electrical:'unknown'} as const;
type Geometry={role:CheckoutSurfaceRoleV1;planeLocalMm:[number,number,number,number];planeWorldMm:Point[];deviceWorldMm:Point[];baseFlMm:number;topFlMm:number;levelElevationMm:number;absoluteBaseMm:number;absoluteTopMm:number;marginsMm:{left:number;right:number;front:number;rear:number};boundaryContact:boolean;deviceScreenDirectionPlan:Point};
export type CheckoutSupportPlanningInspectionV1=typeof noAdmission&(
 | {ok:false;issue:Issue;geometry?:Geometry}
 | {ok:true;status:'reference-projection-contained-only';geometry:Geometry});
const fail=(issue:Issue,geometry?:Geometry):CheckoutSupportPlanningInspectionV1=>({...noAdmission,ok:false,issue,...(geometry?{geometry}:{})});
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const keys=(v:Record<string,unknown>,k:readonly string[])=>Object.keys(v).length===k.length&&k.every(n=>Object.hasOwn(v,n));
const id=(v:unknown):v is string=>typeof v==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(v);
const sha=(v:unknown):v is string=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const finite=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
const grid=(v:unknown,min=-1000000,max=1000000):v is number=>finite(v,min,max)&&Number.isSafeInteger(Math.round(v*10))&&Math.abs(v*10-Math.round(v*10))<=1e-7;
const angle=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<360;
const identityFields=['presetId','revision','nearSha256','catalogSha256'];
const sameIdentity=(v:Record<string,unknown>,p:Identity)=>identityFields.every(k=>v[k]===p[k as keyof Identity]);
const equalTuple=(a:unknown,b:readonly number[])=>Array.isArray(a)&&a.length===b.length&&b.every((n,i)=>a[i]===n);
type ParseResult={ok:false;issue:Issue}|{ok:true;reference:CheckoutSupportPlanningRefV1};
/** Strict bounded JSON. No unknown fields, arbitrary scale or proof supplied plane. */
export function parseCheckoutSupportPlanningRefV1(text:string):ParseResult{
 const bad=(issue:Issue):ParseResult=>({ok:false,issue});
 if(typeof text!=='string'||text.length>16384)return bad('invalid-sidecar');
 try{
  const v:unknown=JSON.parse(text);
  if(!obj(v)||v.app!=='floorplan-checkout-support-planning-reference')return bad('invalid-sidecar');
  if(v.version!==1)return bad('unsupported-profile');
  if(!keys(v,['app','version','source','host','role','device','poseLocalMm','state','limits'])||v.state!=='planning-reference-only'||(v.role!=='staff-main-exposed'&&v.role!=='customer-small-top'))return bad('invalid-sidecar');
  const s=v.source,h=v.host,d=v.device,p=v.poseLocalMm,l=v.limits;
  if(!obj(s)||!keys(s,['projectId','documentVersion','profile','canonicalSha256','rawNativeSha256'])||!id(s.projectId)||s.documentVersion!==4||s.profile!=='native-v4-scene-no-view-time-sha256-v1'||!sha(s.canonicalSha256)||!sha(s.rawNativeSha256))return bad('unsupported-profile');
  if(!obj(h)||!keys(h,[...identityFields,'fixtureId','levelId','pose'])||!id(h.fixtureId)||!id(h.levelId)||!sameIdentity(h,CHECKOUT_REFERENCE_V1.host))return bad('unknown-host');
  const hp=h.pose;
  if(!obj(hp)||!keys(hp,['xMm','yMm','rotationDeg','widthMm','depthMm','heightMm'])||!grid(hp.xMm)||!grid(hp.yMm)||!angle(hp.rotationDeg)||hp.widthMm!==1200||hp.depthMm!==600||hp.heightMm!==1100)return bad('invalid-host');
  if(!obj(d)||!keys(d,[...identityFields,'envelopeMm'])||!sameIdentity(d,CHECKOUT_REFERENCE_V1.device)||!equalTuple(d.envelopeMm,CHECKOUT_REFERENCE_V1.device.envelopeMm))return bad('unknown-device');
  if(!obj(p)||!keys(p,['centerX','centerY','rotationDeg'])||!grid(p.centerX,-2000,2000)||!grid(p.centerY,-2000,2000)||!angle(p.rotationDeg))return bad('invalid-sidecar');
  if(!obj(l)||!keys(l,['load','installation','operation','electrical'])||Object.values(l).some(x=>x!=='unknown'))return bad('invalid-sidecar');
  return {ok:true,reference:v as unknown as CheckoutSupportPlanningRefV1};
 }catch{return bad('invalid-sidecar');}
}
const maxSource=2*1024*1024;
const cloneBytes=(v:Uint8Array,max:number)=>v instanceof Uint8Array&&v.byteLength>0&&v.byteLength<=max?new Uint8Array(v):null;
async function hashBytes(v:Uint8Array<ArrayBuffer>):Promise<string>{
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v)),n=>n.toString(16).padStart(2,'0')).join('');
}
function trig(deg:number):[number,number]{
 if(deg===0)return [1,0];if(deg===90)return [0,1];if(deg===180)return [-1,0];if(deg===270)return [0,-1];
 const a=deg*Math.PI/180;return [Math.cos(a),Math.sin(a)];
}
const rot=(p:Point,deg:number):Point=>{const [c,s]=trig(deg);return {x:c*p.x-s*p.y,y:s*p.x+c*p.y};};
const rect=(x0:number,y0:number,x1:number,y1:number):Point[]=>[{x:x0,y:y0},{x:x1,y:y0},{x:x1,y:y1},{x:x0,y:y1}];
/** Only the measured raw asset's two exact local plane references. The
 * staff region excludes all area under the separate customer lip. */
function geometry(r:CheckoutSupportPlanningRefV1,elevation:number):Geometry{
 const b:[number,number,number,number]=r.role==='staff-main-exposed'?[-577.8,-300,577.8,100]:[-600,100,600,300],fl=r.role==='staff-main-exposed'?900:1100;
 const p=r.poseLocalMm,h=r.host.pose;
 const local=rect(-179.5,-140,179.5,140).map(q=>{const a=rot(q,p.rotationDeg);return{x:a.x+p.centerX,y:a.y+p.centerY};});
 const world=(q:Point)=>{const a=rot(q,h.rotationDeg);return{x:a.x+h.xMm+600,y:a.y+h.yMm+300};};
 const marginsMm={left:Math.min(...local.map(q=>q.x))-b[0],right:b[2]-Math.max(...local.map(q=>q.x)),front:Math.min(...local.map(q=>q.y))-b[1],rear:b[3]-Math.max(...local.map(q=>q.y))};
 return {role:r.role,planeLocalMm:b,planeWorldMm:rect(...b).map(world),deviceWorldMm:local.map(world),baseFlMm:fl,topFlMm:fl+419,levelElevationMm:elevation,absoluteBaseMm:elevation+fl,absoluteTopMm:elevation+fl+419,marginsMm,boundaryContact:Object.values(marginsMm).some(n=>n===0),deviceScreenDirectionPlan:rot({x:0,y:-1},(h.rotationDeg+p.rotationDeg)%360)};
}
/** All input evidence is read, never modified. Actual raw bytes are required
 * and hashed against the pinned source references; no caller-provided plane,
 * hash-only asset witness, or generic support-height fallback is accepted.
 * The result means projected rectangle containment only. */
export async function inspectCheckoutSupportPlanningRefV1(text:string,live:FloorplanDocument,bytes:CheckoutPlanningSourceBytesV1):Promise<CheckoutSupportPlanningInspectionV1>{
 const p=parseCheckoutSupportPlanningRefV1(text);if(!p.ok)return fail(p.issue);
 const r=p.reference;
 try{
  const raw=cloneBytes(bytes.rawNative,maxSource),hn=cloneBytes(bytes.hostNear,85952),hc=cloneBytes(bytes.hostCatalog,65536),dn=cloneBytes(bytes.deviceNear,52540),dc=cloneBytes(bytes.deviceCatalog,65536);
  if(!raw||!hn||!hc||!dn||!dc)return fail('source-unconfirmed');
  const rawDoc=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw)) as FloorplanDocument;
  const canonical=walkthroughSourceCanonicalV1(rawDoc),liveCanonical=walkthroughSourceCanonicalV1(live);
  if(canonical===null||liveCanonical===null||!captureCanonicalDocument(live)||!captureCanonicalDocument(rawDoc)||!Array.isArray(rawDoc.fixtures)||!Array.isArray(rawDoc.levels))return fail('source-unconfirmed');
  if(rawDoc.project.id!==r.source.projectId||live.project.id!==r.source.projectId||canonical!==liveCanonical)return fail('stale-source');
  const matches=rawDoc.fixtures.filter(f=>f.id===r.host.fixtureId),levels=rawDoc.levels.filter(l=>l.id===r.host.levelId);
  if(matches.length!==1||levels.length!==1)return fail('invalid-host');
  const f=matches[0]!,l=levels[0]!,h=r.host.pose;
  // The original generic support policy remains deliberately excluded.
  if(f.assetPresetId!==r.host.presetId||f.levelId!==r.host.levelId||f.kind!=='counter'||f.shapeKey!=='checkout-smalltop-open-reference'||f.manufacturer!=='ストア・エキスプレス'||f.model!=='61-830-18-1'||f.sourceUrl!=='https://www.store-express.com/shop/g/g61-830-18-1/'||f.placementMode!=='floor'||f.phase==='demolish'||f.adjustment!==undefined||f.supportFixtureId!==undefined||f.hostWallId!==undefined||f.hostWallSide!==undefined||f.wallMountBaseElevation!==undefined||rawDoc.fixtures.some(c=>c.supportFixtureId===f.id)||f.x!==h.xMm/1000||f.y!==h.yMm/1000||f.rotation!==h.rotationDeg||f.width!==1.2||f.depth!==.6||f.height!==1.1||!finite(l.elevation,-1000,1000)||!finite(l.height,.001,100))return fail('invalid-host');
  const [rawSha,canonicalSha,hostSha,hostCatalogSha,deviceSha,deviceCatalogSha]=await Promise.all([hashBytes(raw),recoverySha(canonical),hashBytes(hn),hashBytes(hc),hashBytes(dn),hashBytes(dc)]);
  if(rawSha!==r.source.rawNativeSha256||canonicalSha!==r.source.canonicalSha256||walkthroughSourceCanonicalV1(live)!==canonical)return fail('stale-source');
  if(hostSha!==r.host.nearSha256||hostCatalogSha!==r.host.catalogSha256||deviceSha!==r.device.nearSha256||deviceCatalogSha!==r.device.catalogSha256)return fail('asset-mismatch');
  const g=geometry(r,l.elevation*1000);
  // No epsilon or tolerance can accept a negative projected margin.
  if(Object.values(g.marginsMm).some(n=>n<0))return fail('overhang',g);
  if(g.topFlMm>l.height*1000)return fail('height-outside-level',g);
  return {...noAdmission,ok:true,status:'reference-projection-contained-only',geometry:g};
 }catch{return fail('source-unconfirmed');}
}
