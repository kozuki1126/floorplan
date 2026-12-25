import type { AssetModel, Fixture, FixtureTypeDefinition, FloorplanDocument } from '../types';
import { findAssetPreset, resolveAssetRenderProfile } from '../data/fixtureAssets';
import { verifiedNativeManifestForPreset, type VerifiedNativeAsset } from './verifiedImportRegistry';

/** Pure, unconnected experiment admission. No renderer flags, assets, queries,
 * source mutations, or transaction calls. Callers must still use the existing
 * verified planner, actual byte authentication, WebGL proof and rollback. */
type Source=Pick<FloorplanDocument,'project'|'levels'|'fixtures'|'fixtureTypes'|'assets'|'zones'|'obstacles'|'walls'|'openings'|'ceilings'|'verticalConnections'>;
type Request={fixture:Fixture;type:FixtureTypeDefinition;asset?:AssetModel};
type Plan={requests:readonly Request[];budgetSkippedFixtureIds:readonly string[];duplicateFixtureIds:readonly string[]};
type Budget=Readonly<{models:number;bytes:number;triangles:number;draws:number}>;
type Input=Readonly<{source:Source;plan:Plan|null;activeLevelId:string;budget:Budget;experimentEnabled?:boolean}>;
type Lease=Readonly<{activeLevelId:string;sourceRefs:readonly unknown[];plan:Plan;exactSnapshot:string}>;

const maxSourceChars=1_000_000; // candidate-only conservative limit; no general data policy
const exactBudget=(b:Budget)=>b.models===12&&b.bytes===384*1024&&b.triangles===5000&&b.draws===100;
const noDuplicates=<T extends {id:string}>(rows:readonly T[])=>rows.every(x=>typeof x.id==='string'&&x.id.length>0)&&new Set(rows.map(x=>x.id)).size===rows.length;
const referenceFields=(s:Source):readonly unknown[]=>[s.project,s.levels,s.fixtures,s.fixtureTypes,s.assets,s.zones,s.obstacles,s.walls,s.openings,s.ceilings,s.verticalConnections];
const explicitFloor=(f:Fixture)=>f.placementMode==='floor'&&f.phase==='new'&&f.adjustment===undefined&&f.supportFixtureId===undefined&&f.hostWallId===undefined&&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
function matchesRegistry(a:AssetModel|undefined,m:VerifiedNativeAsset|null):boolean{
 if(!a||!m||m.placementMode!=='floor'||!(/^[0-9a-f]{64}$/).test(m.sha256)||!Number.isSafeInteger(m.byteLength)||m.byteLength<=0)return false;
 // SAME immutable token format as builtinAssets.record. This is metadata
 // agreement, NOT proof that the supplied bytes are authentic.
 const token=`${m.presetId}-${m.revision}-${m.lod}-${m.sha256.slice(0,12)}`;
 return a.id===`builtin-${token}`&&a.storageKey===`builtin:${token}`&&a.byteLength===m.byteLength&&a.mimeType==='model/gltf-binary';
}
const exactDimensions=(f:{width:number;depth:number;height?:number},m:VerifiedNativeAsset)=>f.width===m.dimensionsMm.width/1000&&f.depth===m.dimensionsMm.depth/1000&&f.height===m.dimensionsMm.height/1000;

/** Both approved registry metadata and the existing plan are necessary,
 * neither is sufficient alone. This first candidate admits only complete
 * 3..11 distinct explicit-floor authored rosters, no partial/native proxy mix.
 * The historic full-12 path is NOT routed through this helper. */
export function inspectExactAtomicRosterPilot(input:Input):Lease|null{
 try{
  const {source:s,plan,activeLevelId,budget}=input;
  if(input.experimentEnabled!==true||!plan||!exactBudget(budget)||s.levels.length!==1||s.levels[0].id!==activeLevelId
   ||s.fixtures.length<3||s.fixtures.length>11||plan.requests.length!==s.fixtures.length
   ||plan.budgetSkippedFixtureIds.length!==0||plan.duplicateFixtureIds.length!==0
   ||!noDuplicates(s.fixtures)||!noDuplicates(s.fixtureTypes)||!noDuplicates(s.assets)
   ||s.fixtureTypes.length>128||s.assets.length>128)return null;
  const fixtures=new Map(s.fixtures.map(f=>[f.id,f])),types=new Map(s.fixtureTypes.map(t=>[t.id,t])),assets=new Map(s.assets.map(a=>[a.id,a]));
  const seen=new Set<string>();let bytes=0;
  for(const r of plan.requests){
   const f=fixtures.get(r.fixture.id),t=f?.fixtureTypeId?types.get(f.fixtureTypeId):undefined;
   // Reject a stale/cloned plan, not merely a changed display name or ID.
   if(!f||!t||r.fixture!==f||r.type!==t||seen.has(f.id)||f.levelId!==activeLevelId||!explicitFloor(f)
    ||![f.x,f.y,f.rotation,f.width,f.depth,f.height].every(v=>typeof v==='number'&&Number.isFinite(v)))return null;
   const preset=findAssetPreset(f.assetPresetId),profile=resolveAssetRenderProfile(f.assetPresetId);
   if(!preset||!profile||profile.placementMode!=='floor'||f.kind!==preset.kind||f.shapeKey!==profile.shapeKey
    ||f.manufacturer!==preset.manufacturer||f.model!==preset.model||f.sourceUrl!==preset.sourceUrl||f.color!==preset.color
    ||f.width!==preset.widthMm/1000||f.depth!==preset.depthMm/1000||f.height!==preset.heightMm/1000
    ||t.manufacturer!==preset.manufacturer||t.model!==preset.model)return null;
   // Narrow preferred revisions only. A historical/nonpreferred or Near
   // substituted preview remains on the pre-existing direct path.
   const near=verifiedNativeManifestForPreset(preset.id,'near'),far=verifiedNativeManifestForPreset(preset.id,'far');
   if(!near||!far||!exactDimensions(f,near)||!exactDimensions(f,far)||!exactDimensions(t,near)
    ||!t.assetModelId||!matchesRegistry(assets.get(t.assetModelId),near)||!matchesRegistry(r.asset,far))return null;
   bytes+=far.byteLength;if(bytes>budget.bytes)return null;seen.add(f.id);
  }
  if(seen.size!==fixtures.size)return null;
  // Store the exact document/request values, not a collision-prone checksum.
  // This is a pure internal stale-read test, not validation of architecture or
  // manufacturing/installation/function. Captured immutable live ref check
  // is additional to the existing renderer/camera/root/GL context guard.
  const sourceRefs=referenceFields(s), exactSnapshot=JSON.stringify([sourceRefs,plan.requests,plan.budgetSkippedFixtureIds,plan.duplicateFixtureIds,budget,activeLevelId]);
  if(exactSnapshot.length>maxSourceChars)return null;
  return {activeLevelId,sourceRefs,plan,exactSnapshot};
 }catch{return null;}
}
export function exactAtomicRosterPilotStillCurrent(lease:Lease,input:Input):boolean{
 if(input.experimentEnabled!==true||input.activeLevelId!==lease.activeLevelId||input.plan!==lease.plan)return false;
 const refs=referenceFields(input.source);
 if(refs.length!==lease.sourceRefs.length||refs.some((ref,i)=>ref!==lease.sourceRefs[i]))return false;
 return inspectExactAtomicRosterPilot(input)?.exactSnapshot===lease.exactSnapshot;
}
