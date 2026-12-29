/** Ephemeral FOS design reference only. Never creates a persistent Fixture,
 * registers an asset, attaches support, prices a product or commits history. */
import type {AssetModel,Fixture,FixtureTypeDefinition,FloorplanDocument,Point} from '../types';
import {FOS_DOUBLE_PRIVATE_TRIAL as C} from './fosDoublePrivateTrialDescriptor';
import {FOS_DOUBLE_PRIVATE_ASSET_ID,FOS_DOUBLE_PRIVATE_STORAGE_KEY,verifyFosDoublePrivateNear,type FosDoublePrivateDraft} from './fosDoublePrivateNear';
import {floorPointTicksFromNumeric,isFloorPointQuarterTurn,type FloorPointTicks,type FloorPointQuarterTurn} from './floorPointPlacementIntentV1';
import {planExactFloorFixtureProjectedCorner,planPreciseFloorFixtureHeading,type FixturePlacementContext} from './fixtureAutoPlacement';
import {fixturePolygon} from './geometry';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';

export type FosReferenceScope=Readonly<{document:FloorplanDocument;owner:object;present:object;replacementEpoch:number;levelGeneration:number;modeGeneration:number;levelId:string;enabled:boolean;readOnly:boolean}>;
export type FosReferenceReadScope=()=>FosReferenceScope|null;
type Verification=Extract<Awaited<ReturnType<typeof verifyFosDoublePrivateNear>>,{ok:true}>;
export type FosReferenceLease=Readonly<{scope:'private-fos-reference-lease-only';receipt:Verification['receipt']}>;
type Data={scope:FosReferenceScope;canonical:string;verified:Verification};
const leases=new WeakMap<FosReferenceLease,Data>();
const ID='private-fos-reference-envelope-v1';
const WIDTH_MM=1200,DEPTH_MM=880,HEIGHT_MM=1500;
const EXACT_MM=Object.freeze([WIDTH_MM,DEPTH_MM,HEIGHT_MM]as const);
const unique=(rows:ReadonlyArray<{id:string}>)=>rows.length===new Set(rows.map(v=>v.id)).size;
const validEpoch=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const tick=(n:number)=>Number.isSafeInteger(n)&&Math.abs(n)<=5000000;
const sameScope=(a:FosReferenceScope,b:FosReferenceScope)=>a.document===b.document&&a.owner===b.owner&&a.present===b.present&&a.replacementEpoch===b.replacementEpoch&&a.levelGeneration===b.levelGeneration&&a.modeGeneration===b.modeGeneration&&a.levelId===b.levelId&&a.enabled===b.enabled&&a.readOnly===b.readOnly;
const zero=(n:number)=>n===0?0:n;
const noAuthority=Object.freeze({nativeCommitted:false as const,normalRegistryAdmission:false as const,ordinaryExportAdmission:false as const,physicalAdmission:false as const,supportAdmission:false as const,stockEffect:0,budgetEffectYen:0,requirementFulfilled:false as const});
export type FosReferenceFailure={ok:false;reason:'source-unconfirmed'|'level-locked'|'stale-source'|'invalid-point'|'invalid'|'outside'|'fixture'|'wall'|'obstacle'|'core'|'source-verification-hold';blocker?:string;detail?:string};
const failure=(reason:FosReferenceFailure['reason'],blocker?:string,detail?:string):FosReferenceFailure=>({ok:false,reason,...(blocker?{blocker}:{}),...(detail?{detail}:{})});
function sourceGate(s:FosReferenceScope):{ok:true;canonical:string}|FosReferenceFailure{
 try{
  const d=s.document,l=d.levels.filter(x=>x.id===s.levelId);
  if(!s.enabled||s.readOnly||!s.owner||!s.present||!validEpoch(s.replacementEpoch)||!validEpoch(s.levelGeneration)||!validEpoch(s.modeGeneration)||l.length!==1||!unique(d.levels)||!unique(d.fixtures)||!unique(d.fixtureTypes)||!unique(d.assets)||!unique(d.walls)||!unique(d.obstacles)||!unique(d.verticalConnections))return failure('source-unconfirmed');
  if(l[0]!.locked)return failure('level-locked');
  if(!Number.isFinite(l[0]!.height)||l[0]!.height<HEIGHT_MM/1000)return failure('source-unconfirmed');
  // Refuse accidental private ID/shape/asset leaks in the design-authority document.
  if(d.fixtures.some(f=>f.id===ID||f.supportFixtureId===ID||f.assetPresetId===C.presetId||String(f.shapeKey)===C.shapeKey)
  ||d.fixtureTypes.some(t=>t.id===ID||t.assetModelId===FOS_DOUBLE_PRIVATE_ASSET_ID)
  ||d.assets.some(a=>a.id===FOS_DOUBLE_PRIVATE_ASSET_ID||a.storageKey===FOS_DOUBLE_PRIVATE_STORAGE_KEY))return failure('source-unconfirmed');
  const canonical=walkthroughSourceCanonicalV1(d);return canonical===null?failure('source-unconfirmed'):{ok:true,canonical};
 }catch{return failure('source-unconfirmed');}
}
function currentScope(s:FosReferenceScope,read:FosReferenceReadScope,canonical:string):boolean{
 try{const live=read();if(!live||!sameScope(s,live))return false;const gate=sourceGate(live);return gate.ok&&gate.canonical===canonical;}catch{return false;}
}
function drafFor(s:FosReferenceScope):FosDoublePrivateDraft{
 const f:FosDoublePrivateDraft['fixture']={id:ID,name:'FOS 両面・隔離参考',kind:'shelf',levelId:s.levelId,fixtureTypeId:ID,assetPresetId:C.presetId,shapeKey:C.shapeKey,manufacturer:C.maker,model:C.model,sourceUrl:C.sourceUrl,placementMode:'floor',phase:'new',width:1.2,depth:.88,height:1.5,x:0,y:0,rotation:0,locked:false,color:'#e5e5e2'};
 const t:FixtureTypeDefinition={id:ID,name:'隔離参考',manufacturer:C.maker,model:C.model,width:1.2,depth:.88,height:1.5,assetModelId:FOS_DOUBLE_PRIVATE_ASSET_ID,frontClearance:0,sideClearance:0,utilities:[]};
 const a:AssetModel={id:FOS_DOUBLE_PRIVATE_ASSET_ID,name:'隔離参考原本',storageKey:FOS_DOUBLE_PRIVATE_STORAGE_KEY,mimeType:'model/gltf-binary',byteLength:C.lods.near.bytes,updatedAt:'2026-12-29T00:00:00Z'};
 return{fixture:f,fixtureType:t,asset:a,ownedLevels:[s.levelId],fixtures:[f]};
}
/** A lease can only be made by the actual byte verifier, never supplied native
 * metadata, arbitrary receipt strings, or a copied/spoofed lease object. */
export async function openFosReferenceLease(bytes:ArrayBuffer|Uint8Array,s:FosReferenceScope,read:FosReferenceReadScope,stillRequested:()=>boolean=()=>true):Promise<{ok:true;lease:FosReferenceLease}|FosReferenceFailure>{
 const scope=Object.freeze({...s}),g=sourceGate(scope);if(!g.ok)return g;
 const live=()=>{try{return stillRequested()&&currentScope(scope,read,g.canonical);}catch{return false;}};
 if(!live())return failure('stale-source');
 try{
  const verified=await verifyFosDoublePrivateNear(bytes,drafFor(scope));
  if(!live())return failure('stale-source');
  if(!verified.ok)return failure('source-verification-hold',undefined,verified.reason);
  const lease=Object.freeze({scope:'private-fos-reference-lease-only' as const,receipt:verified.receipt});
  leases.set(lease,{scope,canonical:g.canonical,verified});return {ok:true,lease};
 }catch{return live()?failure('source-verification-hold'):failure('stale-source');}
}
export function closeFosReferenceLease(l:FosReferenceLease):void{leases.delete(l);}
export function fosReferenceLeaseCurrent(l:FosReferenceLease,read:FosReferenceReadScope):boolean{
 const d=leases.get(l);return !!d&&currentScope(d.scope,read,d.canonical);
}
/** Fresh bytes only, never a native-auth credential or transferable scene object. */
export function copyFosReferenceViewerBytes(l:FosReferenceLease,read:FosReferenceReadScope):ArrayBuffer|null{
 if(!fosReferenceLeaseCurrent(l,read))return null;
 return leases.get(l)?.verified.copyVerifiedBytes()??null;
}
export type FosReferencePreview=Readonly<{ok:true;scope:'private-fos-planar-reference-envelope-only';levelId:string;nearSha256:string;point:FloorPointTicks;cornerDeciMm:readonly [number,number];rotation:FloorPointQuarterTurn;dimensionsMm:readonly [number,number,number];polygon:readonly Readonly<Point>[]}&typeof noAuthority>;
const validPoint=(p:FloorPointTicks)=>!!p&&tick(p.xDeciMm)&&tick(p.yDeciMm)&&((p.snap==='grid'&&typeof p.gridDeciMm==='number'&&Number.isSafeInteger(p.gridDeciMm)&&p.gridDeciMm>0&&p.gridDeciMm<=100000&&p.xDeciMm%p.gridDeciMm===0&&p.yDeciMm%p.gridDeciMm===0)||((p.snap==='numeric-0.1mm'||p.snap==='point-0.1mm')&&p.gridDeciMm===null));
/** User-entered centres in mm, at most one decimal, no silent rounding. */
export function parseFosReferenceCenterMm(x:string,y:string):FloorPointTicks|null{
 const value=(s:string)=>{const t=s.normalize('NFKC').trim();if(!/^-?(?:0|[1-9]\d*)(?:\.\d)?$/.test(t))return null;const z=Number(t)*10,n=Math.round(z);return Number.isFinite(z)&&Math.abs(z-n)<1e-7&&tick(n)?zero(n):null;};
 const a=value(x),b=value(y);return a===null||b===null?null:floorPointTicksFromNumeric(a,b);
}
/** Actual verified source lease + exact planar closed-envelope fit only.
 * Internal generic envelope is not returned, persisted or accepted as an asset. */
export function previewFosReferencePose(l:FosReferenceLease,read:FosReferenceReadScope,point:FloorPointTicks,rotation:FloorPointQuarterTurn):FosReferencePreview|FosReferenceFailure{
 const data=leases.get(l);if(!data||!currentScope(data.scope,read,data.canonical))return failure('stale-source');
 if(!validPoint(point))return failure('invalid-point');if(!isFloorPointQuarterTurn(rotation))return failure('invalid');
 const x=zero(point.xDeciMm-WIDTH_MM*5),y=zero(point.yDeciMm-DEPTH_MM*5);if(!tick(x)||!tick(y))return failure('invalid-point');
 const d=data.scope.document,levelId=data.scope.levelId;const context:FixturePlacementContext={project:d.project,levelId,levels:d.levels,fixtures:d.fixtures,walls:d.walls,obstacles:d.obstacles,verticalConnections:d.verticalConnections,authoredWallThickness:true};
 const envelope:Fixture={id:ID,name:'FOS 両面・参考包絡',kind:'shelf',levelId,placementMode:'floor',phase:'new',width:1.2,depth:.88,height:1.5,x:x/10000,y:y/10000,rotation:0,color:'#e5e5e2',locked:false};
 const plan=rotation===0?planExactFloorFixtureProjectedCorner(envelope,{x:x/10000,y:y/10000},'projected-min',context):planPreciseFloorFixtureHeading(envelope,rotation,context);
 if(!plan.ok)return failure(plan.reason,plan.blocker);
 const f=plan.fixture;
 if(f.x!==x/10000||f.y!==y/10000||f.width!==1.2||f.depth!==.88||f.height!==1.5||f.rotation!==rotation)return failure('invalid');
 if(!currentScope(data.scope,read,data.canonical))return failure('stale-source');
 return Object.freeze({ok:true,scope:'private-fos-planar-reference-envelope-only',levelId,nearSha256:l.receipt.sha256,point:Object.freeze({...point}),cornerDeciMm:Object.freeze([x,y]as const),rotation,dimensionsMm:EXACT_MM,polygon:Object.freeze(fixturePolygon(f).map(p=>Object.freeze({...p}))),...noAuthority});
}
/** Local acknowledgement revalidates exact current pose; this does not create a native fixture. */
export function acknowledgeFosReferencePose(l:FosReferenceLease,read:FosReferenceReadScope,shown:FosReferencePreview):{ok:true;reference:FosReferencePreview;nativeCommitted:false}|FosReferenceFailure{
 if(!shown||!shown.ok)return failure('invalid-point');
 const fresh=previewFosReferencePose(l,read,shown.point,shown.rotation);
 if(!fresh.ok)return fresh;
 if(JSON.stringify(fresh)!==JSON.stringify(shown))return failure('stale-source');
 return Object.freeze({ok:true,reference:fresh,nativeCommitted:false});
}
