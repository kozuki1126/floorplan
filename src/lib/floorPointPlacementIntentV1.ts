import type {Fixture,FloorplanDocument,Point} from '../types';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {FIXTURE_KINDS} from '../data/fixtures';
import {builtinAssetForPreset,builtinManifestForPreset} from './builtinAssets';
import {catalogNativeManifest} from './catalogSearch';
import {inspectFixtureModelReference} from './fixtureModelStatus';
import {planExactFloorFixtureProjectedCorner,planPreciseFloorFixtureHeading,type FixturePlacementContext} from './fixtureAutoPlacement';
import {fixturePolygon} from './geometry';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';

/** Dormant floor-point pilot. Not App/Editor2D wiring, not a native commit, no asset registration. */
export const FLOOR_POINT_PILOT_PRESETS=Object.freeze({
 'tanico-tre-wt150nb':Object.freeze({mm:Object.freeze([1500,600,850] as const),sha:'3e21cdca239a063934374af34548a76255cd2b9b78f5d02d0e74c90b1d24a8cd'}),
 'hoshizaki-hr120bt-handle683':Object.freeze({mm:Object.freeze([1200,683,1910] as const),sha:'53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64'}),
 'storeexpress-61-535-29-1-black-board-double':Object.freeze({mm:Object.freeze([1226,876,1200] as const),sha:'e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf'}),
});
type PilotId=keyof typeof FLOOR_POINT_PILOT_PRESETS;
const GHOST_ID='private-floor-point-preview-v1';
const own=(x:object,k:PropertyKey)=>Object.prototype.hasOwnProperty.call(x,k);
const idOK=(v:string)=>typeof v==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(v);
const epochOK=(v:number)=>Number.isSafeInteger(v)&&v>=0;
const tickOK=(n:number)=>Number.isSafeInteger(n)&&Math.abs(n)<=5000000;
const normalizedZero=(n:number)=>n===0?0:n;
const unique=(rows:ReadonlyArray<{id:string}>)=>rows.length===new Set(rows.map(x=>x.id)).size;
export type FloorPointQuarterTurn=0|90|180|270;
export const isFloorPointQuarterTurn=(n:number):n is FloorPointQuarterTurn=>n===0||n===90||n===180||n===270;
export function nextFloorPointQuarterTurn(n:FloorPointQuarterTurn):FloorPointQuarterTurn{return n===0?90:n===90?180:n===180?270:0;}
export function floorPointRotateShortcut(e:{key:string;ctrlKey:boolean;metaKey:boolean;altKey:boolean;repeat:boolean}):boolean{return e.key.toLowerCase()==='r'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat;}
export type FloorPointTicks=Readonly<{xDeciMm:number;yDeciMm:number;snap:'grid'|'point-0.1mm'|'numeric-0.1mm';gridDeciMm:number|null}>;
/** Pointer sample quantization is explicit, distinct from exact numeric input.
 * No magnet snapping, replacement of coordinates, or nearest-location search. */
export function floorPointTicksFromPointer(xM:number,yM:number,gridStepM:number|null):FloorPointTicks|null{
 if(!Number.isFinite(xM)||!Number.isFinite(yM)||Math.abs(xM)>500||Math.abs(yM)>500)return null;
 let grid:number|null=null;
 if(gridStepM!==null){
  if(!Number.isFinite(gridStepM)||gridStepM<=0||gridStepM>10)return null;
  const t=gridStepM*10000;grid=Math.round(t);if(grid<1||Math.abs(t-grid)>1e-7)return null;
 }
 const x=normalizedZero(grid===null?Math.round(xM*10000):Math.round(xM*10000/grid)*grid);
 const y=normalizedZero(grid===null?Math.round(yM*10000):Math.round(yM*10000/grid)*grid);
 return tickOK(x)&&tickOK(y)?Object.freeze({xDeciMm:x,yDeciMm:y,snap:grid===null?'point-0.1mm':'grid',gridDeciMm:grid}):null;
}
export function floorPointTicksFromNumeric(xDeciMm:number,yDeciMm:number):FloorPointTicks|null{
 return tickOK(xDeciMm)&&tickOK(yDeciMm)?Object.freeze({xDeciMm:normalizedZero(xDeciMm),yDeciMm:normalizedZero(yDeciMm),snap:'numeric-0.1mm',gridDeciMm:null}):null;
}
const validTicks=(p:FloorPointTicks)=>!!p&&tickOK(p.xDeciMm)&&tickOK(p.yDeciMm)&&(p.snap==='grid'?typeof p.gridDeciMm==='number'&&Number.isSafeInteger(p.gridDeciMm)&&p.gridDeciMm>=1&&p.gridDeciMm<=100000&&p.xDeciMm%p.gridDeciMm===0&&p.yDeciMm%p.gridDeciMm===0:(p.snap==='point-0.1mm'||p.snap==='numeric-0.1mm')&&p.gridDeciMm===null);
type ModelCounts={linkedMetadata:number;unassigned:number;external:number;invalid:number;unobserved:number;conditionsMatched:number};
/** Exact selected preset/current level metadata only. Never infer a requirement
 * from a similar label, actual rendered proxy from a registry row, or inventory. */
export function inspectCatalogPresetPlacementPresence(doc:FloorplanDocument,presetId:string,levelId:string,selectedFixtureId?:string){
 const preset=findAssetPreset(presetId),manifest=preset?builtinManifestForPreset(preset.id):null,native=catalogNativeManifest(preset);
 const catalogState=!preset?'no-preset':native?'registered-metadata-candidate':manifest?'registered-metadata-mismatch':'generic-dimension-only';
 const empty:ModelCounts={linkedMetadata:0,unassigned:0,external:0,invalid:0,unobserved:0,conditionsMatched:0};
 const level=doc.levels.filter(l=>l.id===levelId);
 const base={catalogState,displayState:'not-observed' as const,editorFixtureLayer:doc.viewSettings.layers.fixtures?'enabled-not-render-proof' as const:'hidden-setting' as const,requirementFulfilled:false as const,physicalAdmission:false as const};
 if(!preset||level.length!==1||!unique(doc.fixtures)||!unique(doc.fixtureTypes)||!unique(doc.assets))return {...base,placementState:'source-unconfirmed' as const,placed:null,selectedInstanceId:null,otherLevelRecords:null,counts:empty};
 const placed=doc.fixtures.filter(f=>f.assetPresetId===preset.id&&f.levelId===levelId&&f.phase!=='demolish');
 const counts={...empty};
 for(const f of placed){
  const status=inspectFixtureModelReference(f,{fixtures:doc.fixtures,fixtureTypes:doc.fixtureTypes,assets:doc.assets},{storeyHeight:level[0]!.height,walls:doc.walls.filter(w=>w.levelId===levelId),ceilings:doc.ceilings.filter(c=>c.levelId===levelId),openings:doc.openings});
  switch(status?.registrationStatus){
   case 'matched':counts.linkedMetadata++;break;
   case 'unassigned':counts.unassigned++;break;
   case 'external':counts.external++;break;
   case 'invalid':counts.invalid++;break;
   default:counts.unobserved++;break;
  }
  if(status?.referenceConditionsMatch)counts.conditionsMatched++;
 }
 return {...base,placementState:placed.length?'placed-records' as const:'not-placed-on-current-level' as const,placed:placed.length,selectedInstanceId:placed.find(f=>f.id===selectedFixtureId)?.id??null,otherLevelRecords:doc.fixtures.filter(f=>f.assetPresetId===preset.id&&f.levelId!==levelId&&f.phase!=='demolish').length,counts};
}
type FloorPointIssue='unsupported-preset'|'source-unconfirmed'|'level-locked'|'stale-lease'|'invalid-point'|'outside'|'fixture'|'wall'|'obstacle'|'core'|'invalid'|'asset-conflict'|'invalid-id';
type FloorPointFailure={ok:false;reason:FloorPointIssue;blocker?:string};
const failure=(reason:FloorPointIssue,blocker?:string):FloorPointFailure=>({ok:false,reason,...(blocker?{blocker}:{})});
type Lease=Readonly<{document:FloorplanDocument;epoch:number;levelId:string;presetId:PilotId;canonical:string;nearSha:string;assetId:string}>;
type Preview=Readonly<{ok:true;scope:'planar-closed-envelope-preview-only';presetId:PilotId;levelId:string;point:FloorPointTicks;cornerDeciMm:readonly [number,number];dimensionsMm:readonly [number,number,number];ghost:Readonly<Fixture>;polygon:readonly Readonly<Point>[];assetState:'registered-metadata-candidate';rendererAdmission:false;physicalAdmission:false;requirementFulfilled:false}>;
function registry(presetId:string){
 if(!own(FLOOR_POINT_PILOT_PRESETS,presetId))return null;
 const id=presetId as PilotId,pin=FLOOR_POINT_PILOT_PRESETS[id],p=findAssetPreset(id),profile=resolveAssetRenderProfile(id),n=catalogNativeManifest(p),asset=builtinAssetForPreset(id);
 if(!p||!profile||profile.placementMode!=='floor'||!n||!asset||n.sha256!==pin.sha||n.revision!=='0.1.0'||n.lod!=='near'||n.placementMode!=='floor'||n.byteLength!==asset.byteLength||p.widthMm!==pin.mm[0]||p.depthMm!==pin.mm[1]||p.heightMm!==pin.mm[2])return null;
 return {id,pin,p,profile,n,asset};
}
function conflicts(doc:FloorplanDocument,a:NonNullable<ReturnType<typeof builtinAssetForPreset>>):boolean{
 const rows=doc.assets.filter(x=>x.id===a.id||x.storageKey===a.storageKey);
 return rows.length>1||rows.some(x=>x.id!==a.id||x.storageKey!==a.storageKey||x.mimeType!==a.mimeType||x.byteLength!==a.byteLength);
}
export function beginFloorPointPlacement(doc:FloorplanDocument,presetId:string,levelId:string,epoch:number):{ok:true;lease:Lease}|FloorPointFailure{
 const r=registry(presetId);if(!r)return failure('unsupported-preset');
 const l=doc.levels.filter(x=>x.id===levelId);
 if(l.length!==1||!epochOK(epoch)||!unique(doc.fixtures)||!unique(doc.walls)||!unique(doc.obstacles)||!unique(doc.fixtureTypes)||!unique(doc.assets)||doc.fixtures.some(x=>x.id===GHOST_ID)||doc.fixtures.some(x=>x.supportFixtureId===GHOST_ID))return failure('source-unconfirmed');
 if(l[0]!.locked)return failure('level-locked');
 if(!Number.isFinite(l[0]!.height)||l[0]!.height<r.pin.mm[2]/1000)return failure('source-unconfirmed');
 if(conflicts(doc,r.asset))return failure('asset-conflict');
 const canonical=walkthroughSourceCanonicalV1(doc);if(canonical===null)return failure('source-unconfirmed');
 return {ok:true,lease:Object.freeze({document:doc,epoch,levelId,presetId:r.id,canonical,nearSha:r.pin.sha,assetId:r.asset.id})};
}
/** The source snapshot is immutable by the caller. Preview never writes source;
 * the confirmation path rechecks canonical source + monotonic epoch. */
export function previewFloorPointPlacement(lease:Lease,doc:FloorplanDocument,epoch:number,point:FloorPointTicks,rotation:FloorPointQuarterTurn=0):Preview|FloorPointFailure{
 if(doc!==lease.document||epoch!==lease.epoch)return failure('stale-lease');
 if(!validTicks(point))return failure('invalid-point');
 if(!isFloorPointQuarterTurn(rotation))return failure('invalid');
 const r=registry(lease.presetId);if(!r||r.pin.sha!==lease.nearSha||r.asset.id!==lease.assetId)return failure('source-unconfirmed');
 const level=doc.levels.filter(l=>l.id===lease.levelId);
 if(level.length!==1||level[0]!.locked)return failure('level-locked');
 if(conflicts(doc,r.asset))return failure('asset-conflict');
 // Center inputs yield the exact integer 0.1mm native unrotated storage corner.
 // Quarter-turns keep source W/D/H and stored center; projected span may swap.
 // All admitted body dimensions are integer mm; half dimensions fit this lattice.
 const [w,d,h]=r.pin.mm;
 const x=normalizedZero(point.xDeciMm-w*5),y=normalizedZero(point.yDeciMm-d*5);
 if(!tickOK(x)||!tickOK(y))return failure('invalid-point');
 const ghost:Fixture={id:GHOST_ID,name:r.p.label,kind:r.p.kind,levelId:lease.levelId,assetPresetId:r.p.id,manufacturer:r.p.manufacturer,model:r.p.model,sourceUrl:r.p.sourceUrl,shapeKey:r.profile.shapeKey,placementMode:'floor',x:0,y:0,width:w/1000,depth:d/1000,height:h/1000,rotation:0,color:r.p.color||FIXTURE_KINDS[r.p.kind].color,phase:'new',locked:false};
 const context:FixturePlacementContext={project:doc.project,levelId:lease.levelId,levels:doc.levels,fixtures:doc.fixtures,walls:doc.walls,obstacles:doc.obstacles,verticalConnections:doc.verticalConnections,authoredWallThickness:true};
 // Preserve prior zero-degree branch exactly; nonzero uses existing strict heading
 // validation at the canonical authored center without swapping native dimensions.
 const checked=rotation===0?planExactFloorFixtureProjectedCorner(ghost,{x:x/10000,y:y/10000},'projected-min',context):planPreciseFloorFixtureHeading({...ghost,x:x/10000,y:y/10000},rotation,context);
 if(!checked.ok)return failure(checked.reason,checked.blocker);
 if(checked.fixture.x!==x/10000||checked.fixture.y!==y/10000||checked.fixture.rotation!==rotation||checked.fixture.width!==w/1000||checked.fixture.depth!==d/1000||checked.fixture.height!==h/1000)return failure('invalid');
 const frozen=Object.freeze({...checked.fixture});
 return Object.freeze({ok:true,scope:'planar-closed-envelope-preview-only',presetId:r.id,levelId:lease.levelId,point:Object.freeze({...point}),cornerDeciMm:Object.freeze([x,y] as const),dimensionsMm:r.pin.mm,ghost:frozen,polygon:Object.freeze(fixturePolygon(frozen).map(p=>Object.freeze({...p}))),assetState:'registered-metadata-candidate',rendererAdmission:false,physicalAdmission:false,requirementFulfilled:false});
}
/** No commit occurs here. App must use its existing metadata attachment, fixture
 * type construction and one atomic history commit, then return actual status. */
export function prepareFloorPointConfirmation(lease:Lease,doc:FloorplanDocument,epoch:number,shown:Preview,newFixtureId:string):{ok:true;fixture:Fixture;expectedMetadata:{assetId:string;nearSha:string};scope:'candidate-only';nativeCommitted:false}|FloorPointFailure{
 if(doc!==lease.document||epoch!==lease.epoch||walkthroughSourceCanonicalV1(doc)!==lease.canonical)return failure('stale-lease');
 const ids=[...doc.fixtures,...doc.fixtureTypes,...doc.assets,...doc.levels,...doc.walls,...doc.openings,...doc.zones,...doc.obstacles,...doc.ceilings];
 if(!idOK(newFixtureId)||newFixtureId===GHOST_ID||ids.some(x=>x.id===newFixtureId||x.id==='type_'+newFixtureId))return failure('invalid-id');
 if(!shown||shown.ok!==true)return failure('invalid-point');
 if(!shown.ghost||!isFloorPointQuarterTurn(shown.ghost.rotation))return failure('invalid');
 const fresh=previewFloorPointPlacement(lease,doc,epoch,shown.point,shown.ghost.rotation);
 if(!fresh.ok)return fresh;
 if(JSON.stringify(fresh)!==JSON.stringify(shown))return failure('stale-lease');
 return {ok:true,fixture:{...fresh.ghost,id:newFixtureId},expectedMetadata:{assetId:lease.assetId,nearSha:lease.nearSha},scope:'candidate-only',nativeCommitted:false};
}
