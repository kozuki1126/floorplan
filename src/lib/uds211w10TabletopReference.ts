import type {Fixture,FloorplanDocument,Point} from '../types';
import {convexPolygonsOverlap,fixturePolygon} from './geometry';
import {fixtureSupportPlane,measureSurfaceFixtureSupport} from './fixturePlacement';
import {builtinAssetForPreset,builtinManifestForPreset} from './builtinAssets';
import {planningGeometryKey,planningReferenceStatus} from './planningReservationReference';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {MBCO5E_ORIGINS} from './mbco5eReservationComparison';
import baseText from '../../assets/samples/business-samples-linked.json?raw';
import worklineText from '../../assets/samples/bakery-workline-width-variants.json?raw';
import treText from '../../assets/samples/bakery-tre-nb-width-trial.json?raw';
import nkbText from '../../assets/samples/bakery-nkb120-display-trial.json?raw';
import equipmentText from '../../assets/samples/bakery-equipment-line.json?raw';
import mixerText from '../../assets/samples/bakery-mixer-line.json?raw';
import mbkText from '../../assets/samples/bakery-mbk4-stand-trial.json?raw';

/** Detached geometry reference only. Model height is fixed, not adjustable; source
 * H175 is an independent conservative height comparison, not a measured max occupancy. */
export const UDS211W10_REFERENCE=Object.freeze({
  presetId:'yamato-uds211w10-min168',maker:'大和製衡',sku:'UDS-211W-10',
  manufacturerSource:'https://www.yamato-scale.co.jp/products/50064/',
  sourceObservedJst:'2026-12-26',sourceCapacityKg:10,sourceDisplayStepG:10,sourceMassKg:3.9,
  sourceTrayMm:Object.freeze([230,230] as const),registeredMm:Object.freeze([248,270,168] as const),
  sourceHeightRangeMm:Object.freeze([168,175] as const),
  sourceActualOccupiedMm:null,sourcePriceExTaxYen:null,
  nearSha256:'7327b6714950bd1367b15df35515a2dd875ae757ec32f4a800c2344d7fc8e924',
  farSha256:'1560ca87c6c7fa6a5ac7787b24330637c6f3452ac1e1ce22fa7e0383c5f163d2',
  revision:'0.1.2',hostPresetId:'tanico-tre-wt180nb',hostSku:'TRE-WT-180NB',
  hostSource:'https://www.tanico.co.jp/catalog/PDF/sougou/88.pdf',
  hostNearSha256:'6da7a17a2970de848137fb943520c35833c4efc4cc9151174485ab0caecb11c7',
  hostMm:Object.freeze([1800,600,850] as const),hostRevision:'0.1.0',
} as const);
export const UDS_BAKERY_ORIGINS=MBCO5E_ORIGINS;
const LEVEL='level_ground', EPS=1e-7; // numerical mm rounding only
const finite=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
const grid=(n:unknown):n is number=>finite(n)&&Math.abs(n)<=120000&&Math.abs(n*10-Math.round(n*10))<EPS;
const same=(a:readonly unknown[]|undefined,b:readonly unknown[])=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>a[i]===v);
const noHost=(f:Fixture)=>f.supportFixtureId===undefined&&f.hostWallId===undefined&&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
const box=(x:number,y:number,w:number,d:number):Point[]=>[{x,y},{x:x+w,y},{x:x+w,y:y+d},{x,y:y+d}];
const clean=(v:number)=>Math.abs(v)<EPS?0:v;
const manifests:readonly BusinessSampleManifest[]=[
 ...(JSON.parse(baseText) as {scenes:BusinessSampleManifest[]}).scenes.filter(s=>s.id==='bakery'),
 ...[worklineText,treText,nkbText,equipmentText,mixerText,mbkText].map(t=>JSON.parse(t) as BusinessSampleManifest),
];
// Build a trusted baseline from bundled source once per exact sample; do not
// accept a forged user-supplied baselineLayoutKey as source authentication.
const baselineCache=new Map<string,string|null>();
function trustedBaseline(id:string):string|null{
 if(baselineCache.has(id))return baselineCache.get(id)??null;
 const matches=manifests.filter(s=>s.id===id);
 let result:string|null=null;
 if(matches.length===1){
  try {
   const {document,diagnostics}=buildBusinessSampleDocument(matches[0]);
   const r=document.project.planningReference;
   if(!diagnostics.issues.length&&r&&r.origin.sampleId===id&&r.origin.sourceVersion===UDS_BAKERY_ORIGINS[id as keyof typeof UDS_BAKERY_ORIGINS]?.version)
    result=r.baselineLayoutKey;
  } catch { /* fail closed on source/build mismatch */ }
 }
 baselineCache.set(id,result);
 return result;
}
function originalHost(f:Fixture,id:string):boolean{
 return f.id===id&&f.levelId===LEVEL&&f.assetPresetId===UDS211W10_REFERENCE.hostPresetId&&f.manufacturer==='タニコー'&&f.model===UDS211W10_REFERENCE.hostSku
  &&f.kind==='counter'&&f.shapeKey==='worktable-open'&&f.placementMode==='floor'&&f.phase==='new'&&f.adjustment===undefined&&noHost(f)
  &&same([f.x,f.y,f.width,f.depth,f.height,f.rotation],[5.9,6.5,1.8,.6,.85,0]);
}
function hostBindingMatches(doc:FloorplanDocument,f:Fixture):boolean{
 const expected=builtinAssetForPreset(UDS211W10_REFERENCE.hostPresetId,'near','0.1.0');
 const hostManifest=builtinManifestForPreset(UDS211W10_REFERENCE.hostPresetId,'near','0.1.0');
 const scaleManifest=builtinManifestForPreset(UDS211W10_REFERENCE.presetId,'near','0.1.2');
 const scaleFar=builtinManifestForPreset(UDS211W10_REFERENCE.presetId,'far','0.1.2');
 if(!expected||hostManifest?.sha256!==UDS211W10_REFERENCE.hostNearSha256||scaleManifest?.sha256!==UDS211W10_REFERENCE.nearSha256||scaleFar?.sha256!==UDS211W10_REFERENCE.farSha256)return false;
 const types=doc.fixtureTypes.filter(t=>t.id===f.fixtureTypeId),type=types[0];
 if(types.length!==1||!type||type.assetModelId!==expected.id||!same([type.width,type.depth,type.height],[1.8,.6,.85]))return false;
 const assets=doc.assets.filter(a=>a.id===type.assetModelId),asset=assets[0];
 return assets.length===1&&!!asset&&asset.storageKey===expected.storageKey&&asset.mimeType===expected.mimeType&&asset.byteLength===expected.byteLength;
}
export interface UdsReferenceSession{readonly sampleId:string;readonly sourceVersion:string;readonly sourceLevelId:string;readonly eligibleHostId:string;readonly sourceKey:string}
export type UdsOpenResult={readonly state:'ready-for-explicit-selection';readonly session:UdsReferenceSession}|{readonly state:'hold';readonly reason:'source-or-layout-unverified'|'host-unverified'};
export function openUdsReferenceSession(doc:FloorplanDocument,activeLevelId:string):UdsOpenResult{
 const r=doc.project.planningReference,id=r?.origin.sampleId;
 const known=id&&Object.prototype.hasOwnProperty.call(UDS_BAKERY_ORIGINS,id)?UDS_BAKERY_ORIGINS[id as keyof typeof UDS_BAKERY_ORIGINS]:undefined;
 const gaps=r?.gaps.filter(g=>g.key==='scale')??[],g=gaps[0],levels=doc.levels.filter(l=>l.id===LEVEL);
 if(!r||!id||!known||r.schemaVersion!==1||r.origin.sourceKind!=='builtin-business-sample'||r.origin.sourceVersion!==known.version||
  r.origin.sourceLevelId!==LEVEL||activeLevelId!==LEVEL||doc.levels.length!==1||levels.length!==1||levels[0].height!==2.8||levels[0].elevation!==0||
  doc.project.id!=='business-sample-'+id||doc.project.frontage!==8||doc.project.depth!==12||doc.project.ceilingHeight!==2.8||
  !same(r.origin.originalFootprintMm,[8000,12000])||planningReferenceStatus(doc)!=='original-layout'||r.baselineLayoutKey!==trustedBaseline(id)||
  r.gaps.length!==known.gaps||doc.fixtures.length!==known.fixtures||gaps.length!==1||!g||g.label!=='秤（載置条件未確認）'||g.priority!=='P1'||
  g.state!=='unplaced-reference'||g.reason!=='業態の必要設備。原寸型番・設置条件を確認して制作/実装'||g.sizeBasis!=='設計仮予約寸法（製品寸法ではない）'||
  g.rectMm!==undefined||g.candidateReference!==undefined||!same(g.backlogIds,['BL-039']))return {state:'hold',reason:'source-or-layout-unverified'};
 const eligibleHostId='fixture-'+id+'-prep2',hosts=doc.fixtures.filter(f=>f.id===eligibleHostId);
 if(hosts.length!==1||new Set(doc.fixtures.map(f=>f.id)).size!==doc.fixtures.length||!originalHost(hosts[0],eligibleHostId)||!hostBindingMatches(doc,hosts[0])||
  doc.fixtures.some(f=>f.assetPresetId===UDS211W10_REFERENCE.presetId))return {state:'hold',reason:'host-unverified'};
 const plane=fixtureSupportPlane(hosts[0]);
 if(!plane||!same([plane.x,plane.y,plane.width,plane.depth,plane.height,plane.rotation],[5.9,6.5,1.8,.6,.85,0]))return {state:'hold',reason:'host-unverified'};
 const sourceKey=JSON.stringify([planningGeometryKey(doc),r,doc.fixtures,doc.fixtureTypes,doc.assets]);
 return {state:'ready-for-explicit-selection',session:{sampleId:id,sourceVersion:known.version,sourceLevelId:LEVEL,eligibleHostId,sourceKey}};
}
export interface UdsReferencePose{readonly uMm:number;readonly vMm:number;readonly rotationDeg:number}
export interface UdsReferenceGeometry{
 readonly hostLocalCornersMm:readonly Point[];readonly worldCornersMm:readonly Point[];readonly worldCenterMm:Point;
 readonly marginsMm:readonly [number,number,number,number];
 readonly bottomFlMm:850;readonly modelTopFlMm:1018;readonly sourceUpperTopFlMm:1025;
}
export function udsReferenceGeometry(pose:UdsReferencePose):UdsReferenceGeometry|null{
 if(!grid(pose.uMm)||!grid(pose.vMm)||!grid(pose.rotationDeg)||pose.rotationDeg<0||pose.rotationDeg>=360)return null;
 const [w,d]=UDS211W10_REFERENCE.registeredMm,a=pose.rotationDeg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 const corners=box(-w/2,-d/2,w,d).map(p=>({x:pose.uMm+p.x*c-p.y*s,y:pose.vMm+p.x*s+p.y*c}));
 const xs=corners.map(p=>p.x),ys=corners.map(p=>p.y);
 return {hostLocalCornersMm:corners,worldCornersMm:corners.map(p=>({x:5900+p.x,y:6500+p.y})),
  worldCenterMm:{x:5900+pose.uMm,y:6500+pose.vMm},
  marginsMm:[Math.min(...xs),1800-Math.max(...xs),Math.min(...ys),600-Math.max(...ys)].map(clean) as [number,number,number,number],
  bottomFlMm:850,modelTopFlMm:1018,sourceUpperTopFlMm:1025};
}
export interface UdsCollisionPeer{readonly id:string;readonly levelId:string;readonly polygonMm:readonly Point[]|null;readonly flMm:readonly [number,number]|null}
function validRect(p:readonly Point[]|null):p is readonly Point[]{
 if(!p||p.length!==4||!p.every(v=>finite(v.x)&&finite(v.y)))return false;
 const turns=p.map((v,i)=>{const a=p[(i+1)%4],b=p[(i+2)%4];return (a.x-v.x)*(b.y-a.y)-(a.y-v.y)*(b.x-a.x);});
 return turns.every(t=>t>EPS)||turns.every(t=>t<-EPS);
}
export function diagnoseUdsReferenceCollision(g:UdsReferenceGeometry,peers:readonly UdsCollisionPeer[],targetLevel:string){
 const model:string[]=[],upperOnly:string[]=[],unknowns:string[]=[],ids=new Set<string>();
 const overlap=(a:readonly [number,number],b:readonly [number,number])=>Math.min(a[1],b[1])-Math.max(a[0],b[0])>EPS;
 for(const p of peers){
  if(p.levelId!==targetLevel)continue;
  if(ids.has(p.id)){unknowns.push(p.id);continue;}ids.add(p.id);
  if(!validRect(p.polygonMm)){unknowns.push(p.id);continue;}
  if(!convexPolygonsOverlap([...g.worldCornersMm],[...p.polygonMm],EPS))continue;
  if(!p.flMm||!p.flMm.every(finite)||p.flMm[1]<=p.flMm[0]){unknowns.push(p.id);continue;}
  if(overlap([g.bottomFlMm,g.modelTopFlMm],p.flMm))model.push(p.id);
  else if(overlap([g.bottomFlMm,g.sourceUpperTopFlMm],p.flMm))upperOnly.push(p.id);
 }
 const unique=(r:string[])=>[...new Set(r)].sort();
 return {modelConflicts:unique(model),sourceUpperOnlyConflicts:unique(upperOnly),unknowns:unique(unknowns)};
}
function peersFor(doc:FloorplanDocument,hostId:string):UdsCollisionPeer[]{
 const peers:UdsCollisionPeer[]=[];
 const rect=(x:number,y:number,w:number,d:number)=>[x,y,w,d].every(finite)&&w>0&&d>0?box(x*1000,y*1000,w*1000,d*1000):null;
 for(const f of doc.fixtures){
  if(f.id===hostId||f.phase==='demolish')continue;
  const valid=[f.x,f.y,f.width,f.depth,f.rotation].every(finite)&&f.width>0&&f.depth>0;
  let fl:readonly [number,number]|null=null;
  if(finite(f.height)&&f.height>0){
   if(f.placementMode==='floor'&&noHost(f))fl=[0,f.height*1000];
   else if(f.placementMode==='surface'){
    const m=measureSurfaceFixtureSupport(f,doc.fixtures);
    if(m?.status==='grounded'&&m.containment!=='overhang'&&finite(m.bottomElevation))fl=[m.bottomElevation*1000,(m.bottomElevation+f.height)*1000];
   }
  }
  peers.push({id:'fixture:'+f.id,levelId:f.levelId,polygonMm:valid?fixturePolygon(f).map(p=>({x:p.x*1000,y:p.y*1000})):null,flMm:fl});
 }
 for(const o of doc.obstacles)peers.push({id:'obstacle:'+o.id,levelId:o.levelId,polygonMm:rect(o.x,o.y,o.width,o.depth),flMm:null});
 for(const w of doc.walls){
  if(w.phase==='demolish')continue;
  const dx=w.end.x-w.start.x,dy=w.end.y-w.start.y,len=Math.hypot(dx,dy),valid=[w.start.x,w.start.y,w.end.x,w.end.y,w.thickness].every(finite)&&len>0&&w.thickness>0;
  const nx=valid?-dy/len*w.thickness/2:0,ny=valid?dx/len*w.thickness/2:0;
  const polygonMm=valid?[{x:w.start.x+nx,y:w.start.y+ny},{x:w.end.x+nx,y:w.end.y+ny},{x:w.end.x-nx,y:w.end.y-ny},{x:w.start.x-nx,y:w.start.y-ny}].map(p=>({x:p.x*1000,y:p.y*1000})):null;
  peers.push({id:'wall:'+w.id,levelId:w.levelId,polygonMm,flMm:null});
 }
 for(const c of doc.ceilings)peers.push({id:'ceiling:'+c.id,levelId:c.levelId,polygonMm:c.polygon===undefined?rect(c.x,c.y,c.width,c.depth):null,flMm:finite(c.elevation)&&finite(c.thickness)&&c.elevation>=0&&c.thickness>0?[c.elevation*1000,(c.elevation+c.thickness)*1000]:null});
 for(const v of doc.verticalConnections)if(v.fromLevelId===LEVEL||v.toLevelId===LEVEL)peers.push({id:'vertical:'+v.id,levelId:LEVEL,polygonMm:null,flMm:null});
 return peers;
}
export type UdsReferenceInput={readonly selectedHostId:string|null;readonly pose:UdsReferencePose|null;readonly acknowledgedReferenceOnly:boolean};
export type UdsReferenceResult=
 |{readonly state:'hold';readonly reason:'stale-session'|'host-not-selected'|'invalid-pose'}
 |{readonly state:'reference-only';readonly geometry:UdsReferenceGeometry;readonly modelConflicts:readonly string[];readonly sourceUpperOnlyConflicts:readonly string[];readonly unknowns:readonly string[];
 readonly diagnostics:'outside-deck'|'model-envelope-conflict'|'source-upper-height-conflict'|'authored-envelope-unknown'|'no-positive-overlap-in-authored-envelope';
 readonly mayRecordReference:boolean;readonly physicalSupportVerified:false;readonly loadsVerified:false;readonly measurementVerified:false;readonly hygieneVerified:false;readonly installationVerified:false;readonly fulfillsDemand:false;readonly contributesToBudget:false;readonly admitsFixture:false};
export function evaluateUdsReference(doc:FloorplanDocument,activeLevelId:string,session:UdsReferenceSession,input:UdsReferenceInput):UdsReferenceResult{
 const current=openUdsReferenceSession(doc,activeLevelId);
 if(current.state!=='ready-for-explicit-selection'||!same([current.session.sampleId,current.session.sourceVersion,current.session.sourceLevelId,current.session.eligibleHostId,current.session.sourceKey],[session.sampleId,session.sourceVersion,session.sourceLevelId,session.eligibleHostId,session.sourceKey]))return {state:'hold',reason:'stale-session'};
 if(input.selectedHostId!==session.eligibleHostId)return {state:'hold',reason:'host-not-selected'};
 const geometry=input.pose?udsReferenceGeometry(input.pose):null;if(!geometry)return {state:'hold',reason:'invalid-pose'};
 const {modelConflicts,sourceUpperOnlyConflicts,unknowns}=diagnoseUdsReferenceCollision(geometry,peersFor(doc,session.eligibleHostId),LEVEL);
 const diagnostics=geometry.marginsMm.some(v=>v<0)?'outside-deck':modelConflicts.length?'model-envelope-conflict':sourceUpperOnlyConflicts.length?'source-upper-height-conflict':unknowns.length?'authored-envelope-unknown':'no-positive-overlap-in-authored-envelope';
 return {state:'reference-only',geometry,modelConflicts,sourceUpperOnlyConflicts,unknowns,diagnostics,mayRecordReference:diagnostics==='no-positive-overlap-in-authored-envelope'&&input.acknowledgedReferenceOnly===true,physicalSupportVerified:false,loadsVerified:false,measurementVerified:false,hygieneVerified:false,installationVerified:false,fulfillsDemand:false,contributesToBudget:false,admitsFixture:false};
}
