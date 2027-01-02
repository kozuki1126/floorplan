import {planNativeFloorMove,prepareNativeFloorMove,runNativeFloorMove,type NativeFloorMoveDraft,type NativeFloorMoveInput} from './lib/nativeFloorMove';
import {flushSync} from 'react-dom';
import {legacyNativeFloorMutationAllowed,isNativeFloorFixture,reservedNativeFloorAsset,validateNativeFloorBindings} from './lib/nativeFloorRuntimeGuard';
import {planNativeFloorCandidate,prepareNativeFloorCommit,type NativeFloorDraft} from './lib/nativeFloorPlacementCandidate';
import {runNativeFloorPlacement,sameNativeFloorLease,type NativeFloorPlacementLease} from './lib/nativeFloorPlacementTransaction';
import type {CatalogEntry} from './lib/nativeCatalogRelease';
import { startTransition, useCallback, useEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { Editor2D } from './components/Editor2D';
import { ThreePreview } from './components/ThreePreview';
import { Inspector } from './components/Inspector';
import { ValidationPanel } from './components/ValidationPanel';
import { ExportPanel } from './components/ExportPanel';
import { MetricsPanel } from './components/MetricsPanel';
import { ViewPanel } from './components/ViewPanel';
import { StorageRecoveryNotice } from './components/StorageRecoveryNotice';
import { SceneErrorBoundary } from './components/SceneErrorBoundary';
import { useAppDialog, type AppDialogCopy } from './components/AppDialog';
import { generateZonesWithDiagnostics, ZONE_KINDS } from './data/templates';
import {
  buildZoneArchitectureTopologyRequest2D,
  generateZoneArchitecture,
  zoneArchitectureNeedsPlanTopology2D,
} from './data/zoneArchitecture';
import { autoGenerateFixtures, createFixture } from './data/fixtures';
import { createFixtureFromPreset, findAssetPreset } from './data/fixtureAssets';
import { createObstacle } from './data/obstacles';
import { applyViewTemplate, createCeiling, createOpening, createWall, fixtureTypeFromFixture } from './data/architecture';
import { loadSnapshots, makeDocument, parseDocument, saveAutosave, saveSnapshots, createInitialDocument, createInitialDocumentRepairProposal, nativeFloorStorageRecoveryHold, nativeStorageConflictHold, observeExternalStorageChange } from './lib/storage';
import { inspectInitialLayoutRepairEligibility } from './lib/initialLayout';
import { useValidation } from './lib/useValidation';
import { analyzeDesign, scopeAnalysisInput } from './lib/analysis';
import { clamp, pointInPolygon, projectFootprintRegions, shellArea, shellPolygon, zoneArea, zonePolygon } from './lib/geometry';
import { deleteAssetBlob, putAssetBlob } from './lib/assetStore';
import {NATIVE_REFERENCE_CATALOG} from './lib/nativeCatalogData';
import {validateCatalogAwareImport} from './lib/nativeCatalogRelease';
import {
  assignModelAssetToFixture,
  collectFixtureTypeReferences,
  countAssetReferences,
  garbageCollectOrphanFixtureTypes,
  purgeAssetMetadata,
} from './lib/assetLibrary';
import { validateAndStoreAssetFile } from './lib/assetValidation';
import { applyFixturePatch, detachChildren, fixturePlacementMode, isSupportFixture, isSurfacePlaceable, placeFixtureOnSupport } from './lib/fixturePlacement';
import { findFreeFixturePlacement } from './lib/fixtureAutoPlacement';
import {placeOpeningOnWall} from './lib/openingGeometry2D';
import { normalizeLevelPatch, selectionLevelId, type LevelEntityCollections } from './lib/levels';
import {
  resolveValidationFocus,
  validationFocusExists,
  validationFocusSelection,
  validationIssueStableId,
  type ValidationFocusEntities,
} from './lib/validationFocus';
import { removeUnderlayReference } from './lib/underlays';
import { protectLockedLevelEdits } from './lib/levelLocks';
import { validate, validateDesignScope } from './lib/validate';
import {
  DEFAULT_ELEVATOR_SPECIFICATION,
  DEFAULT_STAIR_SPECIFICATION,
  hasMeaningfulVerticalRise,
  MIN_VERTICAL_CONNECTION_RISE,
  normalizeElevatorSpecification,
  normalizeStairSpecification,
  normalizeVerticalAccessibility,
  updateLevelPreservingVerticalConnections,
} from './lib/verticalConnections';
import { deriveVerticalConnectionDesign } from './lib/verticalCirculationDesign';
import {
  findVerticalConnectionPlacement,
  type VerticalConnectionPlacementResult,
  verticalConnectionPlacementFootprintsFromDesign,
} from './lib/verticalConnectionPlacement';
import {
  projectArchitectureGeometrySignature,
  synchronizeGeneratedZoneArchitecture,
  zoneArchitectureGeometrySignature,
} from './lib/zoneArchitectureSync';
import { findZonesOutsideShell2D } from './lib/shellPolygonEditing2D';
import { PlanTopology2DAsyncExecutor } from './lib/planTopology2DAsync';
import { updateLegacyCompatibleBaseRingV4 } from './lib/projectFootprintV4';
import type { PlanTopology2D } from './lib/planTopology2D';
import type { InteractionMode } from './lib/renderingPolicy';
import { useSettledValue } from './lib/useSettledValue';
import {
  createInteractionModeTransitionTiming,
  engageInteractionTransitionGuard,
  releaseInteractionTransitionGuard,
  type InteractionModeTransitionTiming,
} from './lib/qualityTransitionTiming';
import type {
  AssetModel,
  Ceiling,
  EntitySelection,
  Fixture,
  FixtureKind,
  FixtureTypeDefinition,
  FloorplanDocument,
  GestureFinalUpdate,
  Level,
  MaterialDefinition,
  Obstacle,
  ObstacleKind,
  Opening,
  OpeningKind,
  SceneExportHandle,
  Selection,
  Snapshot,
  StoreProject,
  Underlay,
  ValidationFocus,
  ValidationIssue,
  VerticalConnection,
  ViewSettings,
  ViewMode,
  Wall,
  Zone,
} from './types';
import { uid } from './types';

interface HistoryState {
  project: StoreProject;
  levels: Level[];
  verticalConnections: VerticalConnection[];
  zones: Zone[];
  walls: Wall[];
  openings: Opening[];
  ceilings: Ceiling[];
  fixtures: Fixture[];
  fixtureTypes: FixtureTypeDefinition[];
  obstacles: Obstacle[];
  materials: MaterialDefinition[];
  assets: AssetModel[];
  underlays: Underlay[];
  viewSettings: ViewSettings;
}

interface AppHistory {
  past: HistoryState[];
  present: HistoryState;
  future: HistoryState[];
  lastKey: string | null;
  lastTime: number;
}

type HistoryAction =
  | { type: 'nativeFloorMove'; expected: AppHistory; draft: NativeFloorMoveDraft }
  | { type: 'nativeFloorCommit'; expected: AppHistory; draft: NativeFloorDraft }
  | { type: 'commit'; next: HistoryState; key?: string }
  | { type: 'transient'; next: HistoryState }
  | { type: 'commitFrom'; base: HistoryState; next: HistoryState }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'purgeAsset'; assetId: string }
  | { type: 'gcFixtureTypes'; protectedTypeIds: string[] }
  | { type: 'restoreSnapshot'; next: HistoryState; reason: 'confirmed-snapshot-restore' }
  | { type: 'replaceWithReference'; next: HistoryState; reason: 'confirmed-golden-repair' }
  | { type: 'reset'; next: HistoryState; reason: 'confirmed-document-import' };

const HISTORY_LIMIT = 100;
const COALESCE_MS = 900;

export function historyReducer(state: AppHistory, action: HistoryAction): AppHistory {
  switch (action.type) {
    case 'nativeFloorMove': {
      if(state!==action.expected)return state;
      const d:FloorplanDocument={app:'floorplan',version:4,updatedAt:'',...state.present};
      const fixtures=prepareNativeFloorMove(d,action.draft);
      if(!fixtures)return state;
      const next=protectLockedLevelEdits(state.present,{...state.present,fixtures});
      if(next===state.present)return state;
      return {past:[...state.past,state.present].slice(-HISTORY_LIMIT),present:next,future:[],lastKey:null,lastTime:0};
    }
    case 'nativeFloorCommit': {
      if(state!==action.expected)return state;
      const d:FloorplanDocument={app:'floorplan',version:4,updatedAt:'',...state.present};
      const patch=prepareNativeFloorCommit(d,action.draft);
      if(!patch||!validateNativeFloorBindings(patch))return state;
      const next=protectLockedLevelEdits(state.present,{...state.present,...patch});
      if(next===state.present)return state;
      return {past:[...state.past,state.present].slice(-HISTORY_LIMIT),present:next,future:[],lastKey:null,lastTime:0};
    }
    case 'commit': {
      if(!legacyNativeFloorMutationAllowed(state.present,action.next))return state;
      const next = protectLockedLevelEdits(state.present, action.next);
      if (next === state.present) return state;
      const now = Date.now();
      if (action.key && action.key === state.lastKey && now - state.lastTime < COALESCE_MS) {
        return { ...state, present: next, lastTime: now };
      }
      return {
        past: [...state.past, state.present].slice(-HISTORY_LIMIT),
        present: next,
        future: [],
        lastKey: action.key ?? null,
        lastTime: now,
      };
    }
    case 'transient': {
      if(!legacyNativeFloorMutationAllowed(state.present,action.next))return state;
      const next = protectLockedLevelEdits(state.present, action.next);
      return next === state.present ? state : { ...state, present: next };
    }
    case 'commitFrom': {
      if(!legacyNativeFloorMutationAllowed(state.present,action.next))return state;
      const next = protectLockedLevelEdits(action.base, action.next);
      if (next === action.base) return { ...state, present: action.base };
      return {
        past: [...state.past, action.base].slice(-HISTORY_LIMIT),
        present: next,
        future: [],
        lastKey: null,
        lastTime: 0,
      };
    }
    case 'undo': {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      return {
        past: state.past.slice(0, -1),
        present: previous,
        future: [state.present, ...state.future].slice(0, HISTORY_LIMIT),
        lastKey: null,
        lastTime: 0,
      };
    }
    case 'redo': {
      if (state.future.length === 0) return state;
      const [next, ...rest] = state.future;
      return {
        past: [...state.past, state.present].slice(-HISTORY_LIMIT),
        present: next,
        future: rest,
        lastKey: null,
        lastTime: 0,
      };
    }
    case 'purgeAsset':
      if(reservedNativeFloorAsset(action.assetId))return state;
      return {
        past: state.past.map((item) => purgeAssetMetadata(item, action.assetId)),
        present: purgeAssetMetadata(state.present, action.assetId),
        future: state.future.map((item) => purgeAssetMetadata(item, action.assetId)),
        lastKey: null,
        lastTime: 0,
      };
    case 'gcFixtureTypes': {
      const presentIndex = state.past.length;
      const states = [...state.past, state.present, ...state.future];
      const collected = garbageCollectOrphanFixtureTypes(states, action.protectedTypeIds);
      if (collected.every((item, index) => item === states[index])) return state;
      return {
        ...state,
        past: collected.slice(0, presentIndex),
        present: collected[presentIndex] ?? state.present,
        future: collected.slice(presentIndex + 1),
      };
    }
    // ユーザーが明示選択したスナップショットはドキュメント単位で復元し、通常の階編集guardとは区別する。
    case 'restoreSnapshot':
    case 'replaceWithReference':
      if(!validateNativeFloorBindings(action.next))return state;
      return {
        past: [...state.past, state.present].slice(-HISTORY_LIMIT),
        present: action.next,
        future: [],
        lastKey: null,
        lastTime: 0,
      };
    // JSON importだけが使う、ロックを含むドキュメント全体の明示的な置換経路。
    case 'reset':
      if(!validateNativeFloorBindings(action.next))return state;
      return { past: [], present: action.next, future: [], lastKey: null, lastTime: 0 };
    default:
      return state;
  }
}

type RightTab = 'edit' | 'view' | 'metrics' | 'check' | 'export';

export type ThreePreviewMountPolicy = Readonly<{
  mount: boolean;
  visible: boolean;
  exportOnly: boolean;
}>;

export type LevelSelectionOwnership = Readonly<{
  levelId: string;
  generation: number;
}>;

export type OwnedSceneSelectionDecision = Readonly<{
  accepted: boolean;
  targetLevelId?: string;
}>;

export function nextLevelSelectionOwnership(
  levelId: string,
  currentGeneration: number,
): LevelSelectionOwnership {
  return Object.freeze({ levelId, generation: currentGeneration + 1 });
}

/**
 * Rejects a scene callback that belongs to a level render superseded by an explicit
 * level choice. Current-generation callbacks may still select an inactive ghost
 * floor in 3D, which is an intentional cross-level navigation action.
 */
export function decideOwnedSceneSelection(
  selection: Selection,
  entities: LevelEntityCollections,
  ownership: LevelSelectionOwnership,
  currentOwnership: LevelSelectionOwnership,
): OwnedSceneSelectionDecision {
  if (ownership.generation !== currentOwnership.generation || ownership.levelId !== currentOwnership.levelId) {
    return Object.freeze({ accepted: false });
  }
  return Object.freeze({
    accepted: true,
    targetLevelId: selectionLevelId(selection, entities),
  });
}

/** Active-level target identity, including opening host ownership. */
function activeDeleteTargetExists(state:HistoryState,selection:EntitySelection,levelId:string):boolean{
 if(selection.type==='opening'){
  const hosts=new Set(state.walls.filter(w=>w.levelId===levelId).map(w=>w.id));
  return state.openings.some(o=>o.id===selection.id&&hosts.has(o.hostWallId));
 }
 const items=selection.type==='zone'?state.zones:selection.type==='fixture'?state.fixtures:selection.type==='obstacle'?state.obstacles:selection.type==='wall'?state.walls:state.ceilings;
 return items.some(item=>item.id===selection.id&&item.levelId===levelId);
}
/** Preflight uses the same central guards as historyReducer. It never edits
 * history or allocates a replacement selection, and never waives a lock. */
export function canCommitSelectionDeletion(current:HistoryState,patch:Partial<HistoryState>,selections:readonly EntitySelection[],levelId:string):boolean{
 const proposed={...current,...patch};
 if(!legacyNativeFloorMutationAllowed(current,proposed))return false;
 const guarded=protectLockedLevelEdits(current,proposed);
 return selections.some(selection=>activeDeleteTargetExists(current,selection,levelId)&&!activeDeleteTargetExists(guarded,selection,levelId));
}
export function planSingleSelectionDeletion(current:HistoryState,selection:Selection,levelId:string):Partial<HistoryState>|null{
 if(!selection||!activeDeleteTargetExists(current,selection,levelId))return null;
 let patch:Partial<HistoryState>;
 if(selection.type==='zone')patch={zones:current.zones.filter(zone=>zone.id!==selection.id||zone.levelId!==levelId)};
 else if(selection.type==='fixture')patch={fixtures:detachChildren(current.fixtures.filter(fixture=>fixture.id!==selection.id||fixture.levelId!==levelId),selection.id,levelId)};
 else if(selection.type==='obstacle')patch={obstacles:current.obstacles.filter(obstacle=>obstacle.id!==selection.id||obstacle.levelId!==levelId)};
 else if(selection.type==='wall'){
  const targetWall=current.walls.find(wall=>wall.id===selection.id&&wall.levelId===levelId);
  const ambiguousHost=current.walls.some(wall=>wall.id===selection.id&&wall.levelId!==levelId);
  patch={walls:current.walls.filter(wall=>wall.id!==selection.id||wall.levelId!==levelId),openings:targetWall&&!ambiguousHost?current.openings.filter(opening=>opening.hostWallId!==targetWall.id):current.openings};
 }else if(selection.type==='opening'){
  const activeHosts=new Set(current.walls.filter(wall=>wall.levelId===levelId).map(wall=>wall.id));
  patch={openings:current.openings.filter(opening=>opening.id!==selection.id||!activeHosts.has(opening.hostWallId))};
 }else patch={ceilings:current.ceilings.filter(ceiling=>ceiling.id!==selection.id||ceiling.levelId!==levelId)};
 return canCommitSelectionDeletion(current,patch,[selection],levelId)?patch:null;
}
/** Do not consume an IME editing event or one already handled by a child control. */
export function ignoreSelectionDeleteShortcut(event:Pick<KeyboardEvent,'defaultPrevented'|'isComposing'|'keyCode'>):boolean{
 return event.defaultPrevented||event.isComposing||event.keyCode===229;
}

/** Arrow nudge is relative movement, not coordinate-grid snapping.
 * Only the requested axis receives a value; preserve the orthogonal source
 * coordinate bit-for-bit and keep the existing step supplied by the caller. */
export function preciseKeyboardAxisNudge(point:Readonly<{x:number;y:number}>,dx:number,dy:number):Partial<{x:number;y:number}>|null{
 if(![point.x,point.y,dx,dy].every(Number.isFinite)||(dx===0)===(dy===0))return null;
 const value=dx!==0?point.x+dx:point.y+dy;
 if(!Number.isFinite(value))return null;
 return dx!==0?{x:value}:{y:value};
}
/** Do not change the existing support/attachment transform contract in this
 * precision-only correction. Native reference placement remains numeric-only. */
export function planKeyboardFixtureNudge(fixtures:readonly Fixture[],fixture:Fixture,dx:number,dy:number):Partial<Fixture>|null{
 const precise=preciseKeyboardAxisNudge(fixture,dx,dy);
 if(!precise)return null;
 if(!isNativeFloorFixture(fixture)&&fixturePlacementMode(fixture)==='floor'&&!fixture.supportFixtureId&&!fixtures.some(child=>child.supportFixtureId===fixture.id)){
  return precise;
 }
 return {x:round2(fixture.x+dx),y:round2(fixture.y+dy)};
}

/** Inspector numeric translation feedback: the rigid-support path may
 * reject an entire movement to preserve its attached equipment. Do not
 * reinterpret other existing mutations or no-op edits as a rejection. */
export function planFixturePropertyEdit(fixtures: Fixture[], id: string, patch: Partial<Fixture>, levelId: string): { fixtures: Fixture[]; supportMoveRejected: boolean } {
 const next=applyFixturePatch(fixtures,id,patch,levelId);
 if(next!==fixtures)return {fixtures:next,supportMoveRejected:false};
 const target=fixtures.filter(f=>f.id===id&&f.levelId===levelId);
 const keys=Object.keys(patch);
 const root=target.length===1?target[0]:undefined;
 const supportMoveRejected=Boolean(root
  && !root.supportFixtureId && fixturePlacementMode(root)==='floor' && isSupportFixture(root)
  && fixtures.some(child=>child.supportFixtureId===root.id)
  && keys.length>0 && keys.every(key=>key==='x'||key==='y')
  && keys.every(key=>Number.isFinite(patch[key as 'x'|'y']))
  && keys.some(key=>patch[key as 'x'|'y']!==root[key as 'x'|'y']));
 return {fixtures:next,supportMoveRejected};
}

/** Numeric hosted-opening edits use authored intervals, not the renderer's
 * clipped geometry. Existing imperfect drawings remain editable: a same-wall
 * correction may reduce a prior conflict, but cannot add or worsen another. */
export function planOpeningPropertyEdit(walls:Wall[],openings:Opening[],id:string,patch:Partial<Opening>,levelId:string): {openings:Opening[]; hold?:'host'|'dimensions'|'geometry'} {
 const activeHosts=new Set(walls.filter(w=>w.levelId===levelId).map(w=>w.id));
 const legacy=()=>openings.map(o=>o.id===id&&activeHosts.has(o.hostWallId)?{...o,...patch}:o);
 const geometryKeys=['hostWallId','offset','width','height','sillHeight'] as const;
 if(!geometryKeys.some(key=>Object.prototype.hasOwnProperty.call(patch,key)))return {openings:legacy()};
 const matches=openings.filter(o=>o.id===id);
 const old=matches.length===1?matches[0]:undefined;
 if(!old||!activeHosts.has(old.hostWallId))return {openings,hold:'host'};
 const next={...old,...patch};
 if(geometryKeys.every(key=>Object.is(next[key],old[key])))return {openings:legacy()};
 const findHost=(hostId:string)=>{
  const matches=walls.filter(w=>w.id===hostId);
  return matches.length===1&&matches[0].levelId===levelId?matches[0]:undefined;
 };
 const oldHost=findHost(old.hostWallId),host=findHost(next.hostWallId);
 if(!oldHost||!host||oldHost.locked||host.locked||old.locked)return {openings,hold:'host'};
 // Same numerical epsilon as 2D opening geometry, not a 1 or 10mm
 // acceptance allowance. The authored source is never clamped.
 const metreEpsilon=1e-7;
 const dimensionsValid=(o:Opening)=>[o.offset,o.width,o.height,o.sillHeight].every(Number.isFinite)&&o.width>metreEpsilon&&o.height>metreEpsilon;
 const score=(o:Opening,w:Wall)=>{
  const length=Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y);
  const a=o.offset-o.width/2,b=o.offset+o.width/2,low=o.sillHeight,high=low+o.height;
  if(!dimensionsValid(o)||![length,w.height,a,b,high].every(Number.isFinite)||length<=metreEpsilon||w.height<=metreEpsilon)return null;
  const bounds=[Math.max(0,-a),Math.max(0,b-length),Math.max(0,-low),Math.max(0,high-w.height)];
  const overlaps:Array<[number,number]>=[];
  for(const other of openings){
   if(other===old||other.hostWallId!==w.id){overlaps.push([0,0]);continue;}
   if(!dimensionsValid(other))return null;
   const c=other.offset-other.width/2,d=other.offset+other.width/2,top=other.sillHeight+other.height;
   if(![c,d,top].every(Number.isFinite))return null;
   const x=Math.min(b,d)-Math.max(a,c),y=Math.min(high,top)-Math.max(low,other.sillHeight);
   if(![x,y].every(Number.isFinite))return null;
   overlaps.push(x>metreEpsilon&&y>metreEpsilon?[x,y]:[0,0]);
  }
  return {bounds,overlaps};
 };
 const proposed=score(next,host);
 if(!proposed)return {openings,hold:'dimensions'};
 const valid=proposed.bounds.every(v=>v<=metreEpsilon)&&proposed.overlaps.every(([x,y])=>x===0&&y===0);
 if(!valid){
  const previous=oldHost===host?score(old,oldHost):null;
  const nonworse=previous&&proposed.bounds.every((v,i)=>v<=previous.bounds[i]+metreEpsilon)
   &&proposed.overlaps.every(([x,y],i)=>x<=previous.overlaps[i][0]+metreEpsilon&&y<=previous.overlaps[i][1]+metreEpsilon);
  const improved=previous&&(proposed.bounds.some((v,i)=>v+metreEpsilon<previous.bounds[i])
   ||proposed.overlaps.some(([x,y],i)=>x+metreEpsilon<previous.overlaps[i][0]||y+metreEpsilon<previous.overlaps[i][1]));
  if(!nonworse||!improved)return {openings,hold:'geometry'};
 }
 return {openings:openings.map(o=>o===old?next:o)};
}

/** Addition/duplication uses the old requested center when valid. Otherwise
 * return a same-wall proposal for explicit confirmation, never a hidden clamp.
 * Reserve both authored and visually clipped peer intervals. */
export function planNewHostedOpening(walls:Wall[],openings:Opening[],requested:Opening,levelId:string,duplicateSourceId?:string):
 {kind:'exact'|'proposal'; opening:Opening;touching?:boolean}|{kind:'hold';reason:'host'|'dimensions'|'space'} {
 const eps=1e-7;
 const hosts=walls.filter(w=>w.id===requested.hostWallId);
 const host=hosts.length===1?hosts[0]:undefined;
 if(!host||host.levelId!==levelId||host.locked||!requested.id||openings.some(o=>o.id===requested.id))return {kind:'hold',reason:'host'};
 if(duplicateSourceId){
  const sources=openings.filter(o=>o.id===duplicateSourceId);
  if(sources.length!==1||sources[0].locked||sources[0].hostWallId!==host.id)return {kind:'hold',reason:'host'};
 }
 const validNumbers=(o:Opening)=>[o.offset,o.width,o.height,o.sillHeight].every(Number.isFinite)&&o.width>eps&&o.height>eps;
 const L=Math.hypot(host.end.x-host.start.x,host.end.y-host.start.y);
 const low=requested.sillHeight,high=low+requested.height;
 if(!validNumbers(requested)||!Number.isFinite(L)||L<=eps||!Number.isFinite(host.height)||!Number.isFinite(high)
  ||requested.width>L+eps||low<-eps||high>host.height+eps||host.height<=eps)return {kind:'hold',reason:'dimensions'};
 const occupied:Array<[number,number]>=[];
 const peers=openings.filter(o=>o.hostWallId===host.id);
 const reserve=(a:number,b:number)=>{const from=Math.max(0,a),to=Math.min(L,b);if(to-from>eps)occupied.push([from,to]);};
 for(const other of peers){
  if(!other.id||openings.filter(o=>o.id===other.id).length!==1)return {kind:'hold',reason:'host'};
  const a=other.offset-other.width/2,b=other.offset+other.width/2,top=other.sillHeight+other.height;
  if(!validNumbers(other)||![a,b,top].every(Number.isFinite))return {kind:'hold',reason:'dimensions'};
  // An invalid vertical peer is conservatively reserved at all heights,
  // rather than inferring an unverified rendered vertical aperture.
  const knownVertical=other.sillHeight>=-eps&&top<=host.height+eps;
  if(knownVertical&&Math.min(high,top)-Math.max(low,other.sillHeight)<=eps)continue;
  reserve(a,b);
  const placed=placeOpeningOnWall(host,other);
  if(!placed)return {kind:'hold',reason:'dimensions'};
  reserve(placed.startOffsetM,placed.endOffsetM);
 }
 const half=requested.width/2;
 const fits=(offset:number)=>{
  const a=offset-half,b=offset+half;
  return Number.isFinite(offset)&&a>=-eps&&b<=L+eps&&occupied.every(([x,y])=>Math.min(b,y)-Math.max(a,x)<=eps);
 };
 if(fits(requested.offset))return {kind:'exact',opening:requested};
 const sorted=occupied.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const gaps:Array<[number,number]>=[];
 let end=0;
 for(const [a,b] of sorted){if(a-end>eps)gaps.push([end,a]);end=Math.max(end,b);}
 if(L-end>eps)gaps.push([end,L]);
 const candidates=gaps.flatMap(([a,b])=>{
  const min=a+half,max=b-half;
  if(min>max+eps)return [];
  const center=Math.max(min,Math.min(max,requested.offset));
  return fits(center)?[center]:[];
 }).sort((a,b)=>{const delta=Math.abs(a-requested.offset)-Math.abs(b-requested.offset);return Math.abs(delta)>eps?delta:a-b;});
 if(!candidates.length)return {kind:'hold',reason:'space'};
 const offset=candidates[0],from=offset-half,to=offset+half;
 const touching=Math.abs(from)<=eps||Math.abs(to-L)<=eps||occupied.some(([a,b])=>Math.abs(from-b)<=eps||Math.abs(to-a)<=eps);
 return {kind:'proposal',opening:{...requested,offset},touching};
}

/** Keeps WebGL alive only for a visible 3D workspace or an in-flight export. */
export function deriveThreePreviewMountPolicy(viewMode: ViewMode, pendingExports: number): ThreePreviewMountPolicy {
  const visible = viewMode !== 'plan';
  const exportRequested = Number.isFinite(pendingExports) && pendingExports > 0;
  return Object.freeze({
    mount: visible || exportRequested,
    visible,
    exportOnly: !visible && exportRequested,
  });
}

export type InitialWorkspaceLayout = Readonly<{
  viewMode: ViewMode;
  leftPanelOpen: boolean;
  rightPanelOpen: boolean;
  compactLayout: boolean;
  mobileLayout: boolean;
}>;

export type WorkspaceSplitOrientation = 'rows' | 'columns';

/** Uses the taller axis for each decision-grade canvas on wide desktop workstations. */
export function deriveWorkspaceSplitOrientation(width: number, height: number): WorkspaceSplitOrientation {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 1680;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 960;
  return safeWidth >= 1560 && safeHeight >= 760 ? 'columns' : 'rows';
}

/**
 * Preserves a decision-grade canvas on laptop and short displays. Panels stay
 * one click away as drawers, while users can still explicitly choose split.
 */
export function deriveInitialWorkspaceLayout(width: number, height: number): InitialWorkspaceLayout {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 1680;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 960;
  const compactLayout = safeWidth <= 1280;
  const mobileLayout = safeWidth <= 1024;
  return Object.freeze({
    viewMode: compactLayout || safeHeight < 930 ? 'plan' : 'split',
    leftPanelOpen: !compactLayout,
    rightPanelOpen: !mobileLayout,
    compactLayout,
    mobileLayout,
  });
}

/**
 * Limits footprint copy-on-write work to levels whose resolved geometry changed.
 * Shared shell dimensions and ceiling height still correctly invalidate all levels.
 */
export function affectedLevelIdsForProjectGeometryChange(
  before: StoreProject,
  after: StoreProject,
  levelIds: readonly string[],
): string[] {
  const uniqueLevelIds = [...new Set(levelIds)].sort((first, second) => first.localeCompare(second));
  const sharedBefore = JSON.stringify({
    frontage: before.frontage,
    depth: before.depth,
    shellPolygon: before.shellPolygon,
    ceilingHeight: before.ceilingHeight,
  });
  const sharedAfter = JSON.stringify({
    frontage: after.frontage,
    depth: after.depth,
    shellPolygon: after.shellPolygon,
    ceilingHeight: after.ceilingHeight,
  });
  if (sharedBefore !== sharedAfter) return uniqueLevelIds;
  const footprintGeometry = (project: StoreProject, levelId: string) => JSON.stringify(
    projectFootprintRegions(project, levelId).map((region) => ({
      outer: region.outer,
      holes: region.holes,
    })),
  );
  return uniqueLevelIds.filter((levelId) => (
    footprintGeometry(before, levelId) !== footprintGeometry(after, levelId)
  ));
}

export type VerticalConnectionPlacementDecision =
  | { accepted: true; point: VerticalConnection['from'] }
  | { accepted: false; alert: AppDialogCopy };

/**
 * Auto placement is a fail-closed transaction boundary. A solver fallback is diagnostic only and
 * must never become authored stair/EV geometry without an explicitly valid placement result.
 */
export function decideVerticalConnectionPlacement(
  placement: Readonly<VerticalConnectionPlacementResult>,
  context: Readonly<{
    kind: VerticalConnection['kind'];
    fromLevelName: string;
    toLevelName: string;
  }>,
): VerticalConnectionPlacementDecision {
  if (placement.found && !placement.usedFallback && placement.reason === 'placed') {
    return { accepted: true, point: placement.point };
  }
  const kindLabel = context.kind === 'elevator' ? 'EV' : '階段';
  const reason = placement.reason === 'invalid-input'
    ? {
        detail: '対象階、実寸外形、または階高の入力が安全配置の条件を満たしていません。',
        recovery: '接続階のFL差と実寸仕様を確認してから、もう一度追加してください。',
      }
    : placement.reason === 'no-common-bounds'
      ? {
          detail: '接続する全停止階の床外形に、必要外形が共通して収まる領域がありません。',
          recovery: '階別外形・中庭と必要外形寸法を見直してから、もう一度追加してください。',
        }
      : {
          detail: '床外形・中庭・既存の階段/EV・什器・障害物・壁を避ける有効候補が見つかりません。',
          recovery: '干渉物を移動するか必要外形を見直してから、もう一度追加してください。',
        };
  return {
    accepted: false,
    alert: {
      title: `${kindLabel}を安全に配置できません`,
      message: `${context.fromLevelName}と${context.toLevelName}を結ぶ${kindLabel}は追加されませんでした。`,
      detail: reason.detail,
      impact: `${kindLabel}は追加されず、既存設計も変更していません。`,
      recovery: reason.recovery,
      tone: 'warning',
    },
  };
}

type ThreeHandleWaiter = {
  resolve: (handle: SceneExportHandle) => void;
  reject: (error: Error) => void;
  timeout: ReturnType<typeof setTimeout>;
};

const THREE_EXPORT_MOUNT_TIMEOUT_MS = 30_000;

export default function App() {
  const appDialog = useAppDialog();
  const { alert: showAlert, confirm: showConfirm, prompt: showPrompt } = appDialog;
  const [history, dispatch] = useReducer(historyReducer, undefined, () => {
    const doc = createInitialDocument();
    return {
      past: [],
      present: historyStateFromDocument(doc),
      future: [],
      lastKey: null,
      lastTime: 0,
    } satisfies AppHistory;
  });
  const {
    project,
    levels,
    verticalConnections,
    zones,
    walls,
    openings,
    ceilings,
    fixtures,
    fixtureTypes,
    obstacles,
    materials,
    assets,
    underlays,
    viewSettings,
  } = history.present;

  const initialWorkspaceLayoutRef = useRef(deriveInitialWorkspaceLayout(
    typeof window === 'undefined' ? 1680 : window.innerWidth,
    typeof window === 'undefined' ? 960 : window.innerHeight,
  ));
  const initialWorkspaceLayout = initialWorkspaceLayoutRef.current;
  const [selection, setSelection] = useState<Selection>(null);
  const [selections, setSelections] = useState<EntitySelection[]>([]);
  const [activeLevelId, setActiveLevelId] = useState(() => history.present.levels[0]?.id ?? 'level_ground');
  const [viewMode, setViewMode] = useState<ViewMode>(initialWorkspaceLayout.viewMode);
  const [interactionMode, setInteractionMode] = useState<InteractionMode>(readInteractionMode);
  const [interactionModeTransitionTiming, setInteractionModeTransitionTiming] = useState<InteractionModeTransitionTiming | null>(null);
  const [rightTab, setRightTab] = useState<RightTab>('edit');
  const [leftPanelOpen, setLeftPanelOpen] = useState(initialWorkspaceLayout.leftPanelOpen);
  const [rightPanelOpen, setRightPanelOpen] = useState(initialWorkspaceLayout.rightPanelOpen);
  const [compactLayout, setCompactLayout] = useState(initialWorkspaceLayout.compactLayout);
  const [mobileLayout, setMobileLayout] = useState(initialWorkspaceLayout.mobileLayout);
  const [focusMode, setFocusMode] = useState(false);
  const [splitRatio, setSplitRatio] = useState(50);
  const [splitOrientation, setSplitOrientation] = useState<WorkspaceSplitOrientation>(() => deriveWorkspaceSplitOrientation(
    typeof window === 'undefined' ? 1680 : window.innerWidth,
    typeof window === 'undefined' ? 960 : window.innerHeight,
  ));
  const [snapEnabled, setSnapEnabled] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [snapshots, setSnapshotState] = useState<Snapshot[]>(() => loadSnapshots());
  const snapshotsRef=useRef(snapshots);
  const setSnapshots=useCallback((next:Snapshot[])=>{snapshotsRef.current=next;setSnapshotState(next);},[]);
  const [autosaveStatus, setAutosaveStatus] = useState<'idle' | 'pending' | 'saved' | 'quota' | 'unavailable'>('idle');
  const [analysisScopeMode, setAnalysisScopeMode] = useState<'active-level' | 'building'>('active-level');
  const [validationFocus, setValidationFocus] = useState<ValidationFocus | null>(null);
  const [activeValidationIssueId, setActiveValidationIssueId] = useState<string | null>(null);
  const [pendingThreeExports, setPendingThreeExports] = useState(0);
  const [topologyPending, setTopologyPending] = useState(false);
  const snapStep = 0.25;

  const activeLevel = levels.find((level) => level.id === activeLevelId) ?? levels[0];
  const resolvedActiveLevelId = activeLevel?.id ?? 'level_ground';
  const activeLevelLocked = activeLevel?.locked ?? false;
  const workspaceReadOnly = interactionMode === 'viewing' || activeLevelLocked || topologyPending;
  const lockedLevelNames = useMemo(() => levels.filter((level) => level.locked).map((level) => level.name), [levels]);
  const sharedStructureReadOnly = lockedLevelNames.length > 0;
  const activeZones = useMemo(() => zones.filter((item) => item.levelId === resolvedActiveLevelId), [zones, resolvedActiveLevelId]);
  const activeFixtures = useMemo(() => fixtures.filter((item) => item.levelId === resolvedActiveLevelId), [fixtures, resolvedActiveLevelId]);
  const activeObstacles = useMemo(() => obstacles.filter((item) => item.levelId === resolvedActiveLevelId), [obstacles, resolvedActiveLevelId]);
  const activeWalls = useMemo(() => walls.filter((item) => item.levelId === resolvedActiveLevelId), [walls, resolvedActiveLevelId]);
  const activeWallIds = useMemo(() => new Set(activeWalls.map((item) => item.id)), [activeWalls]);
  const activeOpenings = useMemo(() => openings.filter((item) => activeWallIds.has(item.hostWallId)), [openings, activeWallIds]);
  const activeCeilings = useMemo(() => ceilings.filter((item) => item.levelId === resolvedActiveLevelId), [ceilings, resolvedActiveLevelId]);
  const activeUnderlays = useMemo(() => underlays.filter((item) => item.levelId === resolvedActiveLevelId), [underlays, resolvedActiveLevelId]);
  const selectedFixture = selection?.type === 'fixture'
    ? activeFixtures.find((fixture) => fixture.id === selection.id)
    : undefined;
  const selectedFixtureIsReadOnly = Boolean(selectedFixture && (workspaceReadOnly || selectedFixture.locked || isNativeFloorFixture(selectedFixture)));
  const selectedFixtureAssetId = selectedFixture?.fixtureTypeId
    ? fixtureTypes.find((type) => type.id === selectedFixture.fixtureTypeId)?.assetModelId
    : undefined;
  const assetUsage = useMemo(() => Object.fromEntries(assets
    .filter((asset) => asset.mimeType === 'model/gltf-binary')
    .map((asset) => [asset.id, {
      currentReferences: countAssetReferences(history.present, asset.id),
      recoveryReferences: history.past.reduce((sum, item) => sum + countAssetReferences(item, asset.id), 0)
        + history.future.reduce((sum, item) => sum + countAssetReferences(item, asset.id), 0)
        + snapshots.reduce((sum, snapshot) => sum + countAssetReferences(snapshot.document, asset.id), 0),
    }])), [assets, history.future, history.past, history.present, snapshots]);
  const activeSelectionKeys = useMemo(() => new Set([
    ...activeZones.map((item) => `zone:${item.id}`),
    ...activeFixtures.map((item) => `fixture:${item.id}`),
    ...activeObstacles.map((item) => `obstacle:${item.id}`),
    ...activeWalls.map((item) => `wall:${item.id}`),
    ...activeOpenings.map((item) => `opening:${item.id}`),
    ...activeCeilings.map((item) => `ceiling:${item.id}`),
  ]), [activeZones, activeFixtures, activeObstacles, activeWalls, activeOpenings, activeCeilings]);

  const threeRef = useRef<SceneExportHandle>(null);
  const threeSceneReadyRef = useRef(false);
  const threeHandleWaitersRef = useRef<Set<ThreeHandleWaiter>>(new Set());
  const workspaceRef = useRef<HTMLElement>(null);
  const splitCleanupRef = useRef<(() => void) | null>(null);
  const gestureBaseRef = useRef<HistoryState | null>(null);
  const topologyExecutorRef = useRef<PlanTopology2DAsyncExecutor | null>(null);
  const topologyRequestRevisionRef = useRef(0);
  const assetImportInFlightRef = useRef(false);
  const assetImportAbortRef = useRef<AbortController | null>(null);
  const appMountedRef = useRef(true);
  const interactionModeRef = useRef(interactionMode);
  const interactionModeTransitionGenerationRef = useRef(0);
  const activeLevelIdRef = useRef(activeLevelId);
  const levelSelectionGenerationRef = useRef(0);
  const nativeFloorHistoryRef=useRef(history);nativeFloorHistoryRef.current=history;
  const nativeFloorSelectionRef=useRef(selection);nativeFloorSelectionRef.current=selection;
  const nativeFloorSelectionEpoch=useRef(0);
  const nativeFloorPreviousSelection=useRef(selection);
  if(nativeFloorPreviousSelection.current!==selection){nativeFloorPreviousSelection.current=selection;nativeFloorSelectionEpoch.current+=1;}
  const nativeFloorBusyRef=useRef(false);
  const openingInsertBusyRef=useRef(false);
  const nativeFloorTopologyRef=useRef(topologyPending);nativeFloorTopologyRef.current=topologyPending;
  const presentRef = useRef(history.present);
  presentRef.current = history.present;
  interactionModeRef.current = interactionMode;
  const claimActiveLevel = useCallback((id: string, candidateLevels: readonly Level[] = presentRef.current.levels) => {
    if (!candidateLevels.some((level) => level.id === id)) return false;
    const ownership = nextLevelSelectionOwnership(id, levelSelectionGenerationRef.current);
    levelSelectionGenerationRef.current = ownership.generation;
    activeLevelIdRef.current = ownership.levelId;
    setActiveLevelId(id);
    return true;
  }, []);
  const activeLevelIsLocked = useCallback(
    () => interactionModeRef.current === 'viewing'
      || topologyPending
      || presentRef.current.levels.some((level) => level.id === resolvedActiveLevelId && level.locked),
    [resolvedActiveLevelId, topologyPending],
  );
  const activeDrawer = !focusMode && compactLayout && leftPanelOpen
    ? 'left'
    : !focusMode && mobileLayout && rightPanelOpen
      ? 'right'
      : null;
  const threeMountPolicy = deriveThreePreviewMountPolicy(viewMode, pendingThreeExports);
  const handleInteractionMode = useCallback((nextMode: InteractionMode, startedAt: number) => {
    const previousMode = interactionModeRef.current;
    if (nextMode === previousMode) return;
    const generation = interactionModeTransitionGenerationRef.current + 1;
    interactionModeTransitionGenerationRef.current = generation;
    // Keep rapid successive Header presses ordered even before React commits the first update.
    interactionModeRef.current = nextMode;
    // The Header paints optimistically while the expensive workspace update runs concurrently.
    // Inert the workspace synchronously so "editing protected" is never presented before the
    // protection is real; the matching committed generation releases this temporary guard.
    const appMain = document.querySelector<HTMLElement>('.app-main');
    if (appMain) engageInteractionTransitionGuard(appMain, generation);
    startTransition(() => {
      setInteractionModeTransitionTiming(createInteractionModeTransitionTiming(
        generation,
        previousMode,
        nextMode,
        startedAt,
      ));
      setInteractionMode(nextMode);
    });
  }, []);

  useEffect(() => {
    if (!interactionModeTransitionTiming || interactionModeTransitionTiming.to !== interactionMode) return;
    const appMain = document.querySelector<HTMLElement>('.app-main');
    if (appMain) releaseInteractionTransitionGuard(appMain, interactionModeTransitionTiming.generation);
  }, [interactionMode, interactionModeTransitionTiming]);
  const closeDrawer = useCallback((drawer: 'left' | 'right') => {
    if (drawer === 'left') setLeftPanelOpen(false); else setRightPanelOpen(false);
    const label = drawer === 'left' ? '条件パネルを開く' : '編集パネルを開く';
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[aria-label="${label}"]`)?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    const compactQuery = window.matchMedia('(max-width: 1280px)');
    const mobileQuery = window.matchMedia('(max-width: 1024px)');
    const soloViewQuery = window.matchMedia('(max-width: 1280px), (max-height: 929px)');
    const columnSplitQuery = window.matchMedia('(min-width: 1560px) and (min-height: 760px)');
    const handleCompact = (event: MediaQueryListEvent) => {
      setCompactLayout(event.matches);
      if (event.matches) setLeftPanelOpen(false);
    };
    const handleMobile = (event: MediaQueryListEvent) => {
      setMobileLayout(event.matches);
      if (event.matches) setRightPanelOpen(false);
    };
    const handleSoloView = (event: MediaQueryListEvent) => {
      if (event.matches) setViewMode((current) => current === 'split' ? 'plan' : current);
    };
    const handleColumnSplit = (event: MediaQueryListEvent) => setSplitOrientation(event.matches ? 'columns' : 'rows');
    compactQuery.addEventListener('change', handleCompact);
    mobileQuery.addEventListener('change', handleMobile);
    soloViewQuery.addEventListener('change', handleSoloView);
    columnSplitQuery.addEventListener('change', handleColumnSplit);
    return () => {
      compactQuery.removeEventListener('change', handleCompact);
      mobileQuery.removeEventListener('change', handleMobile);
      soloViewQuery.removeEventListener('change', handleSoloView);
      columnSplitQuery.removeEventListener('change', handleColumnSplit);
    };
  }, []);

  useEffect(() => {
    if (focusMode) workspaceRef.current?.focus({ preventScroll: true });
  }, [focusMode]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem('floorplan.interaction-mode', interactionMode);
    } catch {
      // Session storage is only a convenience; the current in-memory mode remains authoritative.
    }
    if (interactionMode === 'viewing') {
      gestureBaseRef.current = null;
      topologyRequestRevisionRef.current += 1;
      topologyExecutorRef.current?.dispose();
      topologyExecutorRef.current = null;
      setTopologyPending(false);
      setRightTab((current) => current === 'edit' ? 'view' : current);
    }
  }, [interactionMode]);

  useEffect(() => () => splitCleanupRef.current?.(), []);

  useEffect(() => () => {
    topologyRequestRevisionRef.current += 1;
    topologyExecutorRef.current?.dispose();
    topologyExecutorRef.current = null;
  }, []);

  useEffect(() => {
    if (threeMountPolicy.mount) return;
    threeSceneReadyRef.current = false;
    threeRef.current = null;
  }, [threeMountPolicy.mount]);

  useEffect(() => {
    appMountedRef.current = true;
    return () => {
      appMountedRef.current = false;
      assetImportAbortRef.current?.abort();
      threeHandleWaitersRef.current.forEach((waiter) => {
        clearTimeout(waiter.timeout);
        waiter.reject(new Error('画面が閉じられたため3D書き出しを中止しました'));
      });
      threeHandleWaitersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (!activeDrawer) return undefined;
    const panelSelector = activeDrawer === 'left' ? '.sidebar' : '.right-panel';
    const panel = document.querySelector<HTMLElement>(panelSelector);
    if (!panel) return undefined;
    const focusableSelector = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';
    const focusables = () => Array.from(panel.querySelectorAll<HTMLElement>(focusableSelector)).filter((item) => item.offsetParent !== null);
    requestAnimationFrame(() => focusables()[0]?.focus({ preventScroll: true }));
    const containFocus = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        closeDrawer(activeDrawer);
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (!panel.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', containFocus, true);
    return () => window.removeEventListener('keydown', containFocus, true);
  }, [activeDrawer, closeDrawer]);

  useEffect(() => {
    setSelections((current) => {
      if (!selection) return [];
      return current.some((item) => item.type === selection.type && item.id === selection.id) ? current : [selection];
    });
  }, [selection]);

  useEffect(() => {
    if (activeLevelId !== resolvedActiveLevelId) claimActiveLevel(resolvedActiveLevelId, levels);
  }, [activeLevelId, claimActiveLevel, levels, resolvedActiveLevelId]);

  useEffect(() => {
    const snapshotTypeIds = collectFixtureTypeReferences(snapshots.map((snapshot) => snapshot.document));
    dispatch({ type: 'gcFixtureTypes', protectedTypeIds: [...snapshotTypeIds] });
  }, [history.future, history.past, history.present, snapshots]);

  useEffect(() => {
    setSelections((current) => current.filter((item) => activeSelectionKeys.has(`${item.type}:${item.id}`)));
    if (selection && !activeSelectionKeys.has(`${selection.type}:${selection.id}`)) setSelection(null);
  }, [activeLevelId, activeSelectionKeys, selection]);

  // Another tab's storage notification invalidates the session write lease immediately.
  const [,refreshStorageHold]=useReducer((n:number)=>n+1,0);
  useEffect(()=>{
    const onStorage=(event:StorageEvent)=>{if(observeExternalStorageChange(event))refreshStorageHold();};
    window.addEventListener('storage',onStorage);
    return ()=>window.removeEventListener('storage',onStorage);
  },[]);
  // 自動保存（デバウンス）
  useEffect(() => {
    setAutosaveStatus('pending');
    const snapshot = makeDocument(project, zones, fixtures, obstacles, documentExtras(history.present));
    const persist = (reportStatus: boolean) => {
      try {
        const result = saveAutosave(snapshot);
        if (reportStatus) setAutosaveStatus(result.ok ? 'saved' : result.reason);
      } catch {
        if (reportStatus) setAutosaveStatus('unavailable');
      }
    };
    const timer = setTimeout(() => persist(true), 800);
    const flushOnPageHide = () => {
      clearTimeout(timer);
      persist(false);
    };
    window.addEventListener('pagehide', flushOnPageHide);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pagehide', flushOnPageHide);
    };
  }, [history.present, project, zones, fixtures, obstacles]);

  const buildingAnalysisInput = useMemo(() => ({ project, levels, verticalConnections, zones, fixtures, obstacles, walls, openings, ceilings, fixtureTypes, materials }), [project, levels, verticalConnections, zones, fixtures, obstacles, walls, openings, ceilings, fixtureTypes, materials]);
  const activeScopedAnalysisInput = useMemo(() => scopeAnalysisInput(buildingAnalysisInput, resolvedActiveLevelId), [buildingAnalysisInput, resolvedActiveLevelId]);
  const buildingScopedAnalysisInput = useMemo(() => scopeAnalysisInput(buildingAnalysisInput), [buildingAnalysisInput]);
  const scopedAnalysisInput = analysisScopeMode === 'active-level' ? activeScopedAnalysisInput : buildingScopedAnalysisInput;
  const validationInput = scopedAnalysisInput.input;
  const { result: validation, pending: validationPending } = useValidation(validationInput);
  // Route/cost analysis is only shown on the metrics tab; compute it there, after edits settle,
  // instead of synchronously on every drag frame.
  const settledValidationInput = useSettledValue(validationInput, 200);
  const designAnalysis = useMemo(
    () => rightTab === 'metrics' ? analyzeDesign(settledValidationInput) : null,
    [rightTab, settledValidationInput],
  );
  const validationFocusEntities = useMemo<ValidationFocusEntities>(() => ({
    levels,
    verticalConnections,
    zones,
    fixtures,
    obstacles,
    walls,
    openings,
    ceilings,
  }), [ceilings, fixtures, levels, obstacles, openings, verticalConnections, walls, zones]);
  const validationLevelLabels = useMemo(
    () => Object.fromEntries(levels.map((level) => [level.id, level.name])),
    [levels],
  );
  const handleLocateValidationIssue = useCallback((issue: ValidationIssue, issueId: string) => {
    const focus = resolveValidationFocus(issue, validationFocusEntities, resolvedActiveLevelId);
    const requestedLevelId = focus?.levelId ?? issue.levelId;
    const validRequestedLevelId = requestedLevelId && levels.some((level) => level.id === requestedLevelId)
      ? requestedLevelId
      : undefined;
    if (!focus && !validRequestedLevelId) {
      setValidationFocus(null);
      setActiveValidationIssueId(null);
      return;
    }
    if (validRequestedLevelId) claimActiveLevel(validRequestedLevelId, levels);
    setValidationFocus(focus);
    setActiveValidationIssueId(issueId);
    const nextSelection = focus ? validationFocusSelection(focus) : null;
    setSelection(nextSelection);
    setSelections(nextSelection ? [nextSelection] : []);
    // Locating is an inspection action. Keep the validation context and editing protection intact.
    setRightTab('check');
  }, [claimActiveLevel, levels, resolvedActiveLevelId, validationFocusEntities]);

  useEffect(() => {
    if (!activeValidationIssueId) return;
    const issueStillExists = validation.issues.some((issue) => validationIssueStableId(issue) === activeValidationIssueId);
    const targetStillExists = !validationFocus || validationFocusExists(validationFocus, validationFocusEntities);
    if (issueStillExists && targetStillExists) return;
    setActiveValidationIssueId(null);
    setValidationFocus(null);
  }, [activeValidationIssueId, validation.issues, validationFocus, validationFocusEntities]);
  // 帳票はworkerの120ms debounceや階切替直後の旧resultを使わず、現在documentから同期確定する。
  const activeExportValidation = useMemo(
    () => rightTab === 'export' ? validateDesignScope(buildingAnalysisInput, resolvedActiveLevelId).result : validation,
    [buildingAnalysisInput, resolvedActiveLevelId, rightTab, validation],
  );

  const commit = useCallback(async (next: Partial<HistoryState>, key?: string) => {
    const current = presentRef.current;
    let merged = { ...current, ...next };
    const zonesMayHaveChanged = Object.prototype.hasOwnProperty.call(next, 'zones') && merged.zones !== current.zones;
    const projectMayHaveChanged = Object.prototype.hasOwnProperty.call(next, 'project') && merged.project !== current.project;
    const levelIds = zonesMayHaveChanged || projectMayHaveChanged ? new Set([
      ...current.levels.map((level) => level.id),
      ...merged.levels.map((level) => level.id),
      ...current.zones.map((zone) => zone.levelId),
      ...merged.zones.map((zone) => zone.levelId),
      ...current.walls.filter((wall) => wall.id.startsWith('za-wall-')).map((wall) => wall.levelId),
      ...merged.walls.filter((wall) => wall.id.startsWith('za-wall-')).map((wall) => wall.levelId),
    ]) : new Set<string>();
    const projectGeometryChanged = projectMayHaveChanged
      && projectArchitectureGeometrySignature(current.project) !== projectArchitectureGeometrySignature(merged.project);
    const changedLevelIds = projectGeometryChanged
      ? affectedLevelIdsForProjectGeometryChange(current.project, merged.project, [...levelIds])
      : zonesMayHaveChanged
      ? [...levelIds].filter((levelId) => zoneArchitectureGeometrySignature(current.zones, levelId)
        !== zoneArchitectureGeometrySignature(merged.zones, levelId))
      : [];
    if (changedLevelIds.length > 0) {
      const previouslyGeneratedLevels = new Set(current.walls
        .filter((wall) => wall.id.startsWith('za-wall-'))
        .map((wall) => wall.levelId));
      const forceLevelIds = zonesMayHaveChanged && changedLevelIds.some((levelId) => previouslyGeneratedLevels.has(levelId))
        ? changedLevelIds
        : [];
      const synchronized = synchronizeGeneratedZoneArchitecture({
        project: merged.project,
        zones: merged.zones,
        walls: merged.walls,
        openings: merged.openings,
        baselineProject: current.project,
        baselineZones: current.zones,
      }, changedLevelIds, forceLevelIds);
      if (synchronized.topologyIssues.length > 0) {
        await showAlert({
          title: '変更を適用できません',
          message: `区画形状に${synchronized.topologyIssues.length}件の幾何エラーがあります。`,
          impact: '壁・建具は変更前の有効な状態を保持しています。',
          recovery: '区画の自己交差や重複頂点を修正してから、もう一度操作してください。',
          tone: 'warning',
        });
        return false;
      }
      if (synchronized.conflicts.length > 0 && !await showConfirm({
        title: '個別編集を置き換えますか？',
        message: `自動生成した壁・建具に、形状変更では維持できない個別編集が${synchronized.conflicts.length}件あります。`,
        impact: '続行すると、該当する壁・建具の個別編集を再生成結果で置き換えます。',
        recovery: '適用後もUndoで変更前へ戻せます。',
        tone: 'warning',
        confirmLabel: '置き換える',
      })) return false;
      merged = { ...merged, walls: synchronized.walls, openings: synchronized.openings };
    }
    dispatch({ type: 'commit', next: merged, key });
    return true;
  }, [showAlert, showConfirm]);

  const updateProject = useCallback(
    async (patch: Partial<StoreProject>) => {
      if (interactionModeRef.current === 'viewing') return false;
      const current = presentRef.current;
      let project = { ...current.project, ...patch };
      const legacyGeometryChange = ['frontage', 'depth', 'shellPolygon'].some((key) => (
        Object.prototype.hasOwnProperty.call(patch, key)
      )) && !Object.prototype.hasOwnProperty.call(patch, 'footprint');
      if (legacyGeometryChange) {
        const synchronized = updateLegacyCompatibleBaseRingV4(project, shellPolygon(project));
        if (!synchronized.ok) {
          await showAlert({
            title: '単一外形では編集できません',
            message: 'この建物外形には複数棟・中庭・階別形状が含まれています。',
            impact: '建物外形は変更されていません。',
            recovery: '対応する複合外形の編集機能を使用してください。',
            tone: 'warning',
          });
          return false;
        }
        project = synchronized.project;
      }
      const verticalConnections = current.verticalConnections.map((connection) => ({
        ...connection,
        from: clampVerticalPoint(connection.from, project),
        to: clampVerticalPoint(connection.to, project),
      }));
      return commit({ project, verticalConnections }, `project:${Object.keys(patch).join(',')}`);
    },
    [commit, showAlert],
  );

  const commitActiveLevelFootprint = useCallback(async (footprint: NonNullable<StoreProject['footprint']>) => {
    if (activeLevelIsLocked()) return false;
    return updateProject({ footprint });
  }, [activeLevelIsLocked, updateProject]);

  const updateZoneCommit = useCallback(
    (id: string, patch: Partial<Zone>) => {
      if (activeLevelIsLocked()) return;
      const current = presentRef.current;
      const zones = current.zones.map((zone) => (zone.id === id && zone.levelId === resolvedActiveLevelId ? { ...zone, ...patch } : zone));
      commit({ zones }, `zone:${id}:${Object.keys(patch).join(',')}`);
    },
    [activeLevelIsLocked, commit, resolvedActiveLevelId],
  );

  const updateFixtureCommit = useCallback(
    (id: string, patch: Partial<Fixture>) => {
      if (activeLevelIsLocked()) return;
      const planned=planFixturePropertyEdit(presentRef.current.fixtures,id,patch,resolvedActiveLevelId);
      if(planned.supportMoveRejected){
        void showAlert({
          title: '支持什器の移動を保留しました',
          message: '載置中の機器との支持関係やロック状態を維持した移動ができなかったため、変更を適用しませんでした。',
          impact: '移動前の位置と支持関係を保持しています。',
          recovery: '支持什器と載置中の機器のロック・配置を確認してから、再度操作してください。',
          tone: 'warning',
        });
        return;
      }
      commit(
        { fixtures: planned.fixtures },
        `fixture:${id}:${Object.keys(patch).join(',')}`,
      );
    },
    [activeLevelIsLocked, commit, resolvedActiveLevelId, showAlert],
  );

  const updateObstacleCommit = useCallback(
    (id: string, patch: Partial<Obstacle>) => {
      if (activeLevelIsLocked()) return;
      commit(
        { obstacles: presentRef.current.obstacles.map((obstacle) => (obstacle.id === id && obstacle.levelId === resolvedActiveLevelId ? { ...obstacle, ...patch } : obstacle)) },
        `obstacle:${id}:${Object.keys(patch).join(',')}`,
      );
    },
    [activeLevelIsLocked, commit, resolvedActiveLevelId],
  );

  const updateWallCommit = useCallback(
    (id: string, patch: Partial<Wall>) => {
      if (activeLevelIsLocked()) return;
      commit(
        { walls: presentRef.current.walls.map((wall) => (wall.id === id && wall.levelId === resolvedActiveLevelId ? { ...wall, ...patch } : wall)) },
        `wall:${id}:${Object.keys(patch).join(',')}`,
      );
    },
    [activeLevelIsLocked, commit, resolvedActiveLevelId],
  );

  const updateOpeningCommit = useCallback(
    (id: string, patch: Partial<Opening>) => {
      if (activeLevelIsLocked()) return;
      const current=presentRef.current;
      const planned=planOpeningPropertyEdit(current.walls,current.openings,id,patch,resolvedActiveLevelId);
      if(planned.hold){
        void showAlert({
          title: '開口の変更を保留しました',
          message: planned.hold==='host'
            ? 'ホスト壁・開口の参照先またはロック状態を確認してください。'
            : planned.hold==='dimensions'
              ? '壁・開口の寸法を確認してください。'
              : '開口が壁の範囲を越えるか、同一壁の別の開口と重なる状態を新たに生じる、または悪化させるため、変更を適用しませんでした。',
          impact: '変更前の開口の位置・寸法を保持しています。',
          recovery: 'ホスト壁の範囲内で、既存開口と重ならない位置・寸法に調整してください。',
          tone: 'warning',
        });
        return;
      }
      commit(
        { openings: planned.openings },
        `opening:${id}:${Object.keys(patch).join(',')}`,
      );
    },
    [activeLevelIsLocked, commit, resolvedActiveLevelId, showAlert],
  );

  const updateCeilingCommit = useCallback(
    (id: string, patch: Partial<Ceiling>) => {
      if (activeLevelIsLocked()) return;
      const normalizedPatch = {
        ...patch,
        ...(patch.elevation === undefined ? {} : { elevation: clamp(patch.elevation, 0.2, 30) }),
        ...(patch.thickness === undefined ? {} : { thickness: clamp(patch.thickness, 0.005, 2) }),
      };
      commit(
        { ceilings: presentRef.current.ceilings.map((ceiling) => (ceiling.id === id && ceiling.levelId === resolvedActiveLevelId ? { ...ceiling, ...normalizedPatch } : ceiling)) },
        `ceiling:${id}:${Object.keys(normalizedPatch).join(',')}`,
      );
    },
    [activeLevelIsLocked, commit, resolvedActiveLevelId],
  );

  const updateViewSettings = useCallback(
    (patch: Partial<ViewSettings>) => {
      const current = presentRef.current.viewSettings;
      commit({ viewSettings: { ...current, ...patch } }, `view:${Object.keys(patch).join(',')}`);
    },
    [commit],
  );

  const handleViewTemplate = useCallback(
    (template: ViewSettings['template']) => {
      // Template changes can replace the complete 3D presentation scene. Keep the button event and
      // its focus/pressed feedback in the urgent lane; the staged renderer owns the deferred work.
      startTransition(() => {
        commit({ viewSettings: applyViewTemplate(presentRef.current.viewSettings, template) }, `view-template:${template}`);
      });
    },
    [commit],
  );

  const updateLevel = useCallback(async (id: string, patch: Partial<Level>) => {
    if (interactionModeRef.current === 'viewing') return;
    const normalizedPatch = normalizeLevelPatch(patch);
    const current = presentRef.current;
    const update = updateLevelPreservingVerticalConnections(current.levels, current.verticalConnections, id, normalizedPatch);
    if (!update.accepted) {
      await showAlert({
        title: '階高を変更できません',
        message: `階間接続の立上りが最小値 ${MIN_VERTICAL_CONNECTION_RISE.toFixed(2)}m を下回ります。`,
        impact: 'FLと階間接続は変更されていません。',
        recovery: '先に該当する階間接続を変更または削除してください。',
        tone: 'warning',
      });
      return;
    }
    await commit({ levels: update.levels }, `level:${id}`);
  }, [commit, showAlert]);

  const changeActiveLevel = useCallback((id: string) => {
    if (!claimActiveLevel(id)) return;
    setSelection(null);
    setSelections([]);
    setValidationFocus(null);
    setActiveValidationIssueId(null);
  }, [claimActiveLevel]);

  const addLevel = useCallback(() => {
    if (interactionModeRef.current === 'viewing') return;
    const current = presentRef.current;
    const highest = current.levels.reduce((value, level) => Math.max(value, level.elevation + level.height), 0);
    const normalized = normalizeLevelPatch({ elevation: highest, height: current.project.ceilingHeight });
    const level: Level = {
      id: uid('level'),
      name: `${current.levels.length + 1}階`,
      elevation: normalized.elevation ?? 0,
      height: normalized.height ?? current.project.ceilingHeight,
      locked: false,
    };
    commit({ levels: [...current.levels, level] });
    claimActiveLevel(level.id, [...current.levels, level]);
    setSelection(null);
    setSelections([]);
  }, [claimActiveLevel, commit]);

  const addVerticalConnection = useCallback(async (toLevelId: string, kind: VerticalConnection['kind']) => {
    if (interactionModeRef.current === 'viewing') return;
    const current = presentRef.current;
    const fromLevel = current.levels.find((level) => level.id === resolvedActiveLevelId);
    const toLevel = current.levels.find((level) => level.id === toLevelId);
    if (!fromLevel || !toLevel || fromLevel.id === toLevel.id || fromLevel.locked || toLevel.locked
      || !hasMeaningfulVerticalRise(current.levels, fromLevel.id, toLevel.id)) return;
    const id = uid('vertical');
    const initialCenter = { x: round2(current.project.frontage / 2), y: round2(current.project.depth / 2) };
    const candidate: VerticalConnection = {
      id,
      name: kind === 'elevator' ? 'EV' : '階段',
      kind,
      fromLevelId: fromLevel.id,
      toLevelId: toLevel.id,
      from: initialCenter,
      to: { ...initialCenter },
      ...(kind === 'stair'
        ? { stairSpecification: { ...DEFAULT_STAIR_SPECIFICATION } }
        : { elevatorSpecification: { ...DEFAULT_ELEVATOR_SPECIFICATION } }),
      direction: 'both',
      accessible: kind === 'elevator',
      locked: false,
    };
    const proposal = deriveVerticalConnectionDesign(candidate, current.levels).proposal;
    const connectionPatch = proposal?.connectionPatch ?? (kind === 'elevator'
      ? { width: DEFAULT_ELEVATOR_SPECIFICATION.shaftWidth, depth: DEFAULT_ELEVATOR_SPECIFICATION.shaftDepth }
      : { width: 2.3, depth: 3.5 });
    const width = connectionPatch.width;
    const depth = connectionPatch.depth;
    const proposedConnection: VerticalConnection = { ...candidate, ...connectionPatch };
    const proposedDesign = deriveVerticalConnectionDesign(proposedConnection, current.levels);
    const placement = findVerticalConnectionPlacement({
      project: current.project,
      levels: current.levels,
      existingConnections: current.verticalConnections,
      fixtures: current.fixtures,
      obstacles: current.obstacles,
      walls: current.walls,
      zones: current.zones,
      openings: current.openings,
      fromLevelId: fromLevel.id,
      toLevelId: toLevel.id,
      width,
      depth,
      preferredCenter: initialCenter,
      clearance: 0.3,
      relativeFootprintsMm: proposedDesign.ok
        ? verticalConnectionPlacementFootprintsFromDesign(proposedDesign.design)
        : undefined,
    });
    const placementDecision = decideVerticalConnectionPlacement(placement, {
      kind,
      fromLevelName: fromLevel.name,
      toLevelName: toLevel.name,
    });
    if (!placementDecision.accepted) {
      await showAlert(placementDecision.alert);
      return;
    }
    const center = placementDecision.point;
    const connection: VerticalConnection = {
      ...proposedConnection,
      from: center,
      to: { ...center },
    };
    await commit({ verticalConnections: [...current.verticalConnections, connection] }, `vertical:add:${kind}`);
  }, [commit, resolvedActiveLevelId, showAlert]);

  const updateVerticalConnection = useCallback((id: string, patch: Partial<VerticalConnection>) => {
    if (interactionModeRef.current === 'viewing') return;
    const current = presentRef.current;
    const connection = current.verticalConnections.find((item) => item.id === id);
    if (!connection) return;
    const hasStairSpecificationPatch = Object.prototype.hasOwnProperty.call(patch, 'stairSpecification');
    const hasElevatorSpecificationPatch = Object.prototype.hasOwnProperty.call(patch, 'elevatorSpecification');
    const candidate = {
      ...connection,
      ...patch,
      from: patch.from ? clampVerticalPoint(patch.from, current.project) : connection.from,
      to: patch.to ? clampVerticalPoint(patch.to, current.project) : connection.to,
      width: patch.width !== undefined ? Math.min(12, Math.max(0.6, Number.isFinite(patch.width) ? patch.width : 1.2)) : connection.width,
      depth: patch.depth !== undefined ? Math.min(24, Math.max(0.6, Number.isFinite(patch.depth) ? patch.depth : 1.2)) : connection.depth,
      stairSpecification: hasStairSpecificationPatch
        ? normalizeStairSpecification(patch.stairSpecification)
        : connection.stairSpecification,
      elevatorSpecification: hasElevatorSpecificationPatch
        ? normalizeElevatorSpecification(patch.elevatorSpecification)
        : connection.elevatorSpecification,
    };
    const next = {
      ...candidate,
      accessible: normalizeVerticalAccessibility(candidate.kind, candidate.accessible),
      stairSpecification: candidate.kind === 'stair' ? candidate.stairSpecification : undefined,
      elevatorSpecification: candidate.kind === 'elevator' ? candidate.elevatorSpecification : undefined,
    };
    if (next.fromLevelId === next.toLevelId
      || !current.levels.some((level) => level.id === next.fromLevelId)
      || !current.levels.some((level) => level.id === next.toLevelId)
      || !hasMeaningfulVerticalRise(current.levels, next.fromLevelId, next.toLevelId)) return;
    commit({ verticalConnections: current.verticalConnections.map((item) => item.id === id ? next : item) }, `vertical:${id}:${Object.keys(patch).join(',')}`);
  }, [commit]);

  const deleteVerticalConnection = useCallback((id: string) => {
    if (interactionModeRef.current === 'viewing') return;
    const current = presentRef.current;
    commit({ verticalConnections: current.verticalConnections.filter((connection) => connection.id !== id) }, `vertical:delete:${id}`);
  }, [commit]);

  // 2Dエディタのドラッグ（transient更新 → ジェスチャ終了で1回だけ履歴化）
  const beginGesture = useCallback(() => {
    if (activeLevelIsLocked()) return;
    topologyRequestRevisionRef.current += 1;
    topologyExecutorRef.current?.cancelActive('superseded by a new gesture');
    setTopologyPending(false);
    gestureBaseRef.current = presentRef.current;
  }, [activeLevelIsLocked]);

  const endGesture = useCallback(async (finalUpdate?: GestureFinalUpdate) => {
    const base = gestureBaseRef.current;
    gestureBaseRef.current = null;
    const requestRevision = ++topologyRequestRevisionRef.current;
    let next = finalUpdate
      ? { ...presentRef.current, fixtures: applyFixturePatch(presentRef.current.fixtures, finalUpdate.fixtureId, finalUpdate.patch, resolvedActiveLevelId) }
      : presentRef.current;
    const projectGeometryChanged = Boolean(base
      && projectArchitectureGeometrySignature(base.project) !== projectArchitectureGeometrySignature(next.project));
    const zoneGeometryChanged = Boolean(base
      && zoneArchitectureGeometrySignature(base.zones, resolvedActiveLevelId)
        !== zoneArchitectureGeometrySignature(next.zones, resolvedActiveLevelId));
    if (base && projectGeometryChanged) {
      const baselineOutside = new Set(findZonesOutsideShell2D(shellPolygon(base.project), base.zones));
      const newlyOutside = findZonesOutsideShell2D(shellPolygon(next.project), next.zones)
        .filter((zoneId) => !baselineOutside.has(zoneId));
      if (newlyOutside.length > 0) {
        dispatch({ type: 'transient', next: base });
        await showAlert({
          title: '外形変更を取り消しました',
          message: `${newlyOutside.length}区画が建物外形の外へ出るため、安全に適用できません。`,
          impact: 'ドラッグ前の外形と区画配置へ戻しました。',
          recovery: '先に対象区画を移動してから外形を変更してください。',
          tone: 'warning',
        });
        return;
      }
    }
    if (base && (projectGeometryChanged || zoneGeometryChanged)) {
      const changedLevelIds = projectGeometryChanged ? [...new Set([
        ...base.levels.map((level) => level.id),
        ...next.levels.map((level) => level.id),
        ...base.zones.map((zone) => zone.levelId),
        ...next.zones.map((zone) => zone.levelId),
        ...base.walls.filter((wall) => wall.id.startsWith('za-wall-')).map((wall) => wall.levelId),
        ...next.walls.filter((wall) => wall.id.startsWith('za-wall-')).map((wall) => wall.levelId),
      ])] : [resolvedActiveLevelId];
      let precomputedTopologies: ReadonlyMap<string, PlanTopology2D> | undefined;
      let precomputedBaselineTopologies: ReadonlyMap<string, PlanTopology2D> | undefined;
      const needsAsyncTopology = changedLevelIds.some((levelId) => (
        zoneArchitectureNeedsPlanTopology2D(next.project, next.zones.filter((zone) => zone.levelId === levelId))
        || zoneArchitectureNeedsPlanTopology2D(base.project, base.zones.filter((zone) => zone.levelId === levelId))
      ));
      if (needsAsyncTopology) {
        setTopologyPending(true);
        const executor = topologyExecutorRef.current ?? new PlanTopology2DAsyncExecutor();
        topologyExecutorRef.current = executor;
        try {
          precomputedTopologies = await precomputeZoneArchitectureTopologies2D(
            executor,
            next.project,
            next.zones,
            changedLevelIds,
          );
          precomputedBaselineTopologies = await precomputeZoneArchitectureTopologies2D(
            executor,
            base.project,
            base.zones,
            changedLevelIds,
          );
        } catch (error) {
          if (requestRevision !== topologyRequestRevisionRef.current) return;
          setTopologyPending(false);
          dispatch({ type: 'transient', next: base });
          if (!(error instanceof Error && error.name === 'AbortError')) {
            await showAlert({
              title: '形状の再計算に失敗しました',
              message: '外形・区画の整合性を安全に確認できなかったため、操作を適用していません。',
              impact: 'ドラッグ前の図面へ戻しました。',
              recovery: '図形を簡略化するか、もう一度操作してください。',
              tone: 'warning',
            });
          }
          return;
        }
        if (requestRevision !== topologyRequestRevisionRef.current) return;
        setTopologyPending(false);
      }
      const synchronized = synchronizeGeneratedZoneArchitecture({
        project: next.project,
        zones: next.zones,
        walls: next.walls,
        openings: next.openings,
        baselineProject: base.project,
        baselineZones: base.zones,
        precomputedTopologies,
        precomputedBaselineTopologies,
      }, changedLevelIds);
      if (synchronized.topologyIssues.length > 0) {
        dispatch({ type: 'transient', next: base });
        await showAlert({
          title: '移動・変形を取り消しました',
          message: `外形・区画に${synchronized.topologyIssues.length}件の幾何エラーがあります。`,
          impact: '操作前の有効な形状へ戻しました。',
          recovery: '自己交差や重複頂点を修正してから再操作してください。',
          tone: 'warning',
        });
        return;
      }
      if (synchronized.conflicts.length > 0 && !await showConfirm({
        title: '個別編集を置き換えますか？',
        message: `移動・変形では維持できない壁・建具の個別編集が${synchronized.conflicts.length}件あります。`,
        impact: '続行すると、該当する個別編集を再生成結果で置き換えます。',
        recovery: '適用後もUndoで操作前へ戻せます。',
        tone: 'warning',
        confirmLabel: '置き換えて適用',
      })) {
        dispatch({ type: 'transient', next: base });
        return;
      }
      next = { ...next, walls: synchronized.walls, openings: synchronized.openings };
    }
    if (base && base !== next) {
      dispatch({ type: 'commitFrom', base, next });
    }
  }, [resolvedActiveLevelId, showAlert, showConfirm]);

  const updateProjectTransient = useCallback((patch: Partial<StoreProject>) => {
    if (interactionModeRef.current === 'viewing' || presentRef.current.levels.some((level) => level.locked)) return;
    let project = { ...presentRef.current.project, ...patch };
    const legacyGeometryChange = ['frontage', 'depth', 'shellPolygon'].some((key) => (
      Object.prototype.hasOwnProperty.call(patch, key)
    )) && !Object.prototype.hasOwnProperty.call(patch, 'footprint');
    if (legacyGeometryChange) {
      const synchronized = updateLegacyCompatibleBaseRingV4(project, shellPolygon(project));
      if (!synchronized.ok) return;
      project = synchronized.project;
    }
    dispatch({
      type: 'transient',
      next: {
        ...presentRef.current,
        project,
      },
    });
  }, []);

  const updateZoneTransient = useCallback((id: string, patch: Partial<Zone>) => {
    if (activeLevelIsLocked()) return;
    dispatch({
      type: 'transient',
      next: {
        ...presentRef.current,
        zones: presentRef.current.zones.map((zone) => (zone.id === id && zone.levelId === resolvedActiveLevelId ? { ...zone, ...patch } : zone)),
      },
    });
  }, [activeLevelIsLocked, resolvedActiveLevelId]);

  const updateFixtureTransient = useCallback((id: string, patch: Partial<Fixture>) => {
    if (activeLevelIsLocked()) return;
    dispatch({
      type: 'transient',
      next: {
        ...presentRef.current,
        fixtures: applyFixturePatch(presentRef.current.fixtures, id, patch, resolvedActiveLevelId),
      },
    });
  }, [activeLevelIsLocked, resolvedActiveLevelId]);

  const updateObstacleTransient = useCallback((id: string, patch: Partial<Obstacle>) => {
    if (activeLevelIsLocked()) return;
    dispatch({
      type: 'transient',
      next: {
        ...presentRef.current,
        obstacles: presentRef.current.obstacles.map((obstacle) => (obstacle.id === id && obstacle.levelId === resolvedActiveLevelId ? { ...obstacle, ...patch } : obstacle)),
      },
    });
  }, [activeLevelIsLocked, resolvedActiveLevelId]);

  const handleGenerate = useCallback(async () => {
    if (activeLevelIsLocked()) return;
    const current = presentRef.current;
    const generation = generateZonesWithDiagnostics(current.project, activeLevelId);
    if (!generation.ok) {
      await showAlert({
        title: '区画を生成できません',
        message: '安全な区画構成を確定できませんでした。',
        detail: generation.diagnostics.map((item) => item.message).join('\n'),
        impact: '既存データは変更されていません。',
        recovery: '診断内容に沿って外形や条件を修正してください。',
        tone: 'warning',
      });
      return;
    }
    const generatedZones = generation.zones;
    const generatedArchitecture = generateZoneArchitecture(current.project, generatedZones);
    const architectureBlockers = validate(current.project, generatedZones, [], [], {
      walls: generatedArchitecture.walls,
      openings: generatedArchitecture.openings,
    }).issues.filter((issue) => (
      issue.severity === 'error'
      && (issue.ruleId === 'geometry.room.passable-opening' || issue.ruleId === 'egress.room.opening-chain')
    ));
    if (architectureBlockers.length > 0) {
      await showAlert({
        title: '安全な動線を生成できません',
        message: '通行可能な建具を含む区画構成を確定できませんでした。',
        detail: architectureBlockers.map((issue) => issue.message).join('\n'),
        impact: '既存データは変更されていません。',
        recovery: '外形・区画条件を見直してから再生成してください。',
        tone: 'warning',
      });
      return;
    }
    const currentZones = current.zones.filter((zone) => zone.levelId === activeLevelId);
    if (currentZones.length > 0 && !await showConfirm({
      title: '現在階をテンプレートで置き換えますか？',
      message: '現在のゾーン・什器・間仕切壁・建具を、新しいテンプレート構成へ置き換えます。',
      impact: '現在階の手動配置と個別編集が置き換わります。',
      recovery: '適用後もUndoで置き換え前へ戻せます。',
      tone: 'warning',
      confirmLabel: '生成して置き換える',
    })) {
      return;
    }
    const replacedWallIds = new Set(current.walls.filter((wall) => wall.levelId === activeLevelId).map((wall) => wall.id));
    await commit({
      zones: [...current.zones.filter((zone) => zone.levelId !== activeLevelId), ...generatedZones],
      fixtures: current.fixtures.filter((fixture) => fixture.levelId !== activeLevelId),
      walls: [...current.walls.filter((wall) => wall.levelId !== activeLevelId), ...generatedArchitecture.walls],
      openings: [...current.openings.filter((opening) => !replacedWallIds.has(opening.hostWallId)), ...generatedArchitecture.openings],
    });
    setSelection(null);
    setSelections([]);
  }, [activeLevelId, activeLevelIsLocked, commit, showAlert, showConfirm]);

  const handleAutoFixtures = useCallback(async () => {
    if (activeLevelIsLocked()) return;
    const current = presentRef.current;
    const currentZones = current.zones.filter((zone) => zone.levelId === activeLevelId);
    const currentFixtures = current.fixtures.filter((fixture) => fixture.levelId === activeLevelId);
    const currentObstacles = current.obstacles.filter((obstacle) => obstacle.levelId === activeLevelId);
    const currentWalls = current.walls.filter((wall) => wall.levelId === activeLevelId);
    const currentWallIds = new Set(currentWalls.map((wall) => wall.id));
    if (currentZones.length === 0) {
      await showAlert({
        title: '自動配置の準備が必要です',
        message: '什器を配置するゾーンがありません。',
        impact: '図面は変更されていません。',
        recovery: '先にゾーンを作成してから自動配置を実行してください。',
      });
      return;
    }
    if (currentFixtures.length > 0 && !await showConfirm({
      title: '什器を自動配置で置き換えますか？',
      message: `現在階の什器 ${currentFixtures.length}件を、新しい自動配置結果へ置き換えます。`,
      impact: '現在階の什器配置・回転・個別調整が置き換わります。',
      recovery: '適用後もUndoで置き換え前へ戻せます。',
      tone: 'warning',
      confirmLabel: '自動配置する',
    })) {
      return;
    }
    const generated = autoGenerateFixtures(
      currentZones,
      currentObstacles,
      shellPolygon(current.project),
      {
        walls: currentWalls,
        openings: current.openings.filter((opening) => currentWallIds.has(opening.hostWallId)),
      },
    ).map((fixture) => ({ ...fixture, levelId: activeLevelId }));
    await commit({ fixtures: [...current.fixtures.filter((fixture) => fixture.levelId !== activeLevelId), ...generated] });
  }, [activeLevelId, activeLevelIsLocked, commit, showAlert, showConfirm]);

  const handleGenerateArchitecture = useCallback(async () => {
    if (activeLevelIsLocked()) return;
    const current = presentRef.current;
    const currentZones = current.zones.filter((zone) => zone.levelId === activeLevelId);
    if (currentZones.length === 0) {
      await showAlert({
        title: '壁・建具を生成できません',
        message: '建築要素の基準になるゾーンがありません。',
        impact: '図面は変更されていません。',
        recovery: '先にゾーンを作成してから再生成してください。',
      });
      return;
    }
    const activeWalls = current.walls.filter((wall) => wall.levelId === activeLevelId);
    if (activeWalls.length > 0 && !await showConfirm({
      title: '壁・建具を再生成しますか？',
      message: `現在階の間仕切壁 ${activeWalls.length}件と関連する建具を、ゾーン形状から再生成します。`,
      impact: '現在階の壁・建具の個別編集が置き換わります。',
      recovery: '適用後もUndoで再生成前へ戻せます。',
      tone: 'warning',
      confirmLabel: '再生成して置き換える',
    })) return;
    const architecture = generateZoneArchitecture(current.project, currentZones);
    if (architecture.topologyIssues && architecture.topologyIssues.length > 0) {
      await showAlert({
        title: '壁・建具を再生成できません',
        message: `区画形状に${architecture.topologyIssues.length}件の幾何エラーがあります。`,
        impact: '既存の壁・建具は変更されていません。',
        recovery: '自己交差・重複頂点・過度な交差を修正してから再生成してください。',
        tone: 'warning',
      });
      return;
    }
    const replacedWallIds = new Set(activeWalls.map((wall) => wall.id));
    await commit({
      walls: [...current.walls.filter((wall) => wall.levelId !== activeLevelId), ...architecture.walls],
      openings: [...current.openings.filter((opening) => !replacedWallIds.has(opening.hostWallId)), ...architecture.openings],
    }, `zone-architecture:${activeLevelId}`);
    setSelection(null);
    setSelections([]);
  }, [activeLevelId, activeLevelIsLocked, commit, showAlert, showConfirm]);

  const handleAddZone = useCallback(() => {
    if (activeLevelIsLocked()) return;
    const { project: p } = presentRef.current;
    const zone: Zone = {
      id: uid('zone'),
      name: '新規ゾーン',
      kind: 'custom',
      levelId: activeLevelId,
      x: Math.max(0, p.frontage / 2 - 1.5),
      y: Math.max(0, p.depth / 2 - 1.5),
      width: Math.min(3, p.frontage),
      depth: Math.min(3, p.depth),
      color: ZONE_KINDS.custom.color,
      locked: false,
      required: false,
      notes: '',
    };
    commit({ zones: [...presentRef.current.zones, zone] });
    setSelection({ type: 'zone', id: zone.id });
  }, [activeLevelId, activeLevelIsLocked, commit]);

  /** Moves a new fixture to the nearest free spot (zone first) instead of stacking it on others. */
  const settleNewFixture = useCallback((fixture: Fixture, preferred: { x: number; y: number }, hostZone?: Zone) => {
    const current = presentRef.current;
    // Without an explicit zone, stay in the room the preferred point falls in.
    const zoneAtPoint = hostZone ?? current.zones.find((zone) => zone.levelId === fixture.levelId
      && pointInPolygon(preferred, zonePolygon(zone)));
    const placement = findFreeFixturePlacement(fixture, preferred, {
      project: current.project,
      levelId: fixture.levelId,
      levels: current.levels,
      fixtures: current.fixtures,
      walls: current.walls,
      obstacles: current.obstacles,
      verticalConnections: current.verticalConnections,
      hostZone: zoneAtPoint,
    });
    if (placement.found) Object.assign(fixture, { x: placement.x, y: placement.y, rotation: placement.rotation });
  }, []);

  const handleAddFixture = useCallback(
    (kind: FixtureKind) => {
      if (activeLevelIsLocked()) return;
      const { project: p, zones: zs } = presentRef.current;
      const host = selection?.type === 'zone' ? zs.find((zone) => zone.id === selection.id && zone.levelId === activeLevelId) : undefined;
      const cx = host ? host.x + host.width / 2 : p.frontage / 2;
      const cy = host ? host.y + host.depth / 2 : p.depth / 2;
      const fixture = createFixture(kind, cx, cy, activeLevelId);
      settleNewFixture(fixture, { x: cx, y: cy }, host);
      const type = fixtureTypeFromFixture(fixture);
      fixture.fixtureTypeId = type.id;
      commit({ fixtures: [...presentRef.current.fixtures, fixture], fixtureTypes: [...presentRef.current.fixtureTypes, type] });
      setSelection({ type: 'fixture', id: fixture.id });
    },
    [activeLevelId, activeLevelIsLocked, commit, selection, settleNewFixture],
  );

  const handleAddAssetPreset = useCallback(
    (presetId: string) => {
      if (activeLevelIsLocked()) return;
      const preset = findAssetPreset(presetId);
      if (!preset) return;
      const { project: p, zones: zs, fixtures: currentFixtures } = presentRef.current;
      const host = selection?.type === 'zone' ? zs.find((zone) => zone.id === selection.id && zone.levelId === activeLevelId) : undefined;
      const selectedSupport = selection?.type === 'fixture'
        ? currentFixtures.find((fixture) => fixture.id === selection.id && fixture.levelId === activeLevelId && isSupportFixture(fixture))
        : undefined;
      const cx = selectedSupport ? selectedSupport.x + selectedSupport.width / 2 : host ? host.x + host.width / 2 : p.frontage / 2;
      const cy = selectedSupport ? selectedSupport.y + selectedSupport.depth / 2 : host ? host.y + host.depth / 2 : p.depth / 2;
      const fixture = createFixtureFromPreset(preset, cx, cy, activeLevelId);
      if (selectedSupport && isSurfacePlaceable(fixture)) {
        Object.assign(fixture, placeFixtureOnSupport(fixture, selectedSupport));
      } else {
        settleNewFixture(fixture, { x: cx, y: cy }, host);
      }
      const type = fixtureTypeFromFixture(fixture);
      fixture.fixtureTypeId = type.id;
      commit({ fixtures: [...currentFixtures, fixture], fixtureTypes: [...presentRef.current.fixtureTypes, type] });
      setSelection({ type: 'fixture', id: fixture.id });
    },
    [activeLevelId, activeLevelIsLocked, commit, selection, settleNewFixture],
  );

  const handleAddObstacle = useCallback(
    (kind: ObstacleKind) => {
      if (activeLevelIsLocked()) return;
      const { project: p, zones: zs } = presentRef.current;
      const host = selection?.type === 'zone' ? zs.find((zone) => zone.id === selection.id && zone.levelId === activeLevelId) : undefined;
      const cx = host ? host.x + host.width / 2 : p.frontage / 2;
      const cy = host ? host.y + host.depth / 2 : p.depth / 2;
      const obstacle = createObstacle(kind, cx, cy, activeLevelId);
      commit({ obstacles: [...presentRef.current.obstacles, obstacle] });
      setSelection({ type: 'obstacle', id: obstacle.id });
    },
    [activeLevelId, activeLevelIsLocked, commit, selection],
  );

  const handleAddWall = useCallback(() => {
    if (activeLevelIsLocked()) return;
    const wall = createWall(presentRef.current.project, undefined, undefined, activeLevelId);
    commit({ walls: [...presentRef.current.walls, wall] });
    setSelection({ type: 'wall', id: wall.id });
  }, [activeLevelId, activeLevelIsLocked, commit]);

  const commitNewHostedOpening=useCallback(async(requested:Opening,levelId:string,duplicateSourceId?:string)=>{
    if(openingInsertBusyRef.current||activeLevelIsLocked())return;
    openingInsertBusyRef.current=true;
    try{
      const h=nativeFloorHistoryRef.current,current=h.present;
      const levelEpoch=levelSelectionGenerationRef.current,modeEpoch=interactionModeTransitionGenerationRef.current,selectionEpoch=nativeFloorSelectionEpoch.current;
      const live=()=>appMountedRef.current&&nativeFloorHistoryRef.current===h&&presentRef.current===current
        && activeLevelIdRef.current===levelId&&levelSelectionGenerationRef.current===levelEpoch
        && interactionModeRef.current!=='viewing'&&interactionModeTransitionGenerationRef.current===modeEpoch
        && nativeFloorSelectionEpoch.current===selectionEpoch&&!nativeFloorTopologyRef.current&&!gestureBaseRef.current
        && !current.levels.some(l=>l.id===levelId&&l.locked);
      const title=duplicateSourceId?'開口の複製を保留しました':'開口の追加を保留しました';
      if(!live())return;
      const planned=planNewHostedOpening(current.walls,current.openings,requested,levelId,duplicateSourceId);
      if(planned.kind==='hold'){
        await showAlert({title,message:planned.reason==='space'?'この壁には指定寸法の開口を重なりなく配置できる空きがありません。':planned.reason==='host'?'ホスト壁・開口の参照先またはロックを確認してください。':'ホスト壁・開口の寸法を確認してください。',impact:'元の図面と選択を保持しています。',recovery:'対象壁の空き・寸法・ロックを確認してください。',tone:'warning'});
        return;
      }
      const approved=planned.opening;
      if(planned.kind==='proposal'){
        const mm=(m:number)=>((m*1000).toFixed(3).replace(/\.?0+$/,''));
        if(!await showConfirm({title:'別の位置に開口を配置しますか？',
          message:'元の位置では同一壁の範囲または既存開口と競合します。',detail:'壁始点から中心：'+mm(requested.offset)+' → '+mm(approved.offset)+' mm。幅 '+mm(approved.width)+' mm、その他の寸法は変更しません（表示は0.001mm丸め）。',
          impact:planned.touching?'提案の開口端は既存開口端または壁端に接します。既存開口は変更しません。取付・施工に必要な離隔は未確認です。':'既存開口は変更しません。取付・施工に必要な離隔は未確認です。',recovery:'取消で元の図面に戻り、確定後はUndoで取り消せます。',confirmLabel:'提案位置に配置',tone:'warning'}))return;
      }
      flushSync(()=>{});
      if(!live()){
        if(appMountedRef.current)await showAlert({title,message:'確認中に図面・階または選択状態が変わりました。再度操作してください。',impact:'開口は追加していません。',tone:'warning'});
        return;
      }
      const checked=planNewHostedOpening(current.walls,current.openings,approved,levelId,duplicateSourceId);
      if(checked.kind!=='exact'){await showAlert({title,message:'提案位置を再確認できませんでした。',impact:'開口は追加していません。',tone:'warning'});return;}
      flushSync(()=>{void commit({openings:[...current.openings,approved]});});
      if(!nativeFloorHistoryRef.current.present.openings.some(o=>o===approved)){
        if(appMountedRef.current)await showAlert({title,message:'図面へ反映できませんでした。',impact:'選択は変更していません。',tone:'warning'});
        return;
      }
      setSelection({type:'opening',id:approved.id});
    }finally{openingInsertBusyRef.current=false;}
  },[activeLevelIsLocked,commit,showAlert,showConfirm]);

  const handleAddOpening = useCallback(async (kind: OpeningKind) => {
    if (activeLevelIsLocked()) return;
    const current = presentRef.current;
    const host = selection?.type === 'wall'
      ? current.walls.find((wall) => wall.id === selection.id && wall.levelId === activeLevelId)
      : current.walls.find((wall) => wall.levelId === activeLevelId);
    if (!host) {
      await showAlert({
        title: '開口を追加できません',
        message: '開口を配置できる壁が現在階にありません。',
        impact: '図面は変更されていません。',
        recovery: '先に壁を作成し、その壁を選択してから開口を追加してください。',
      });
      return;
    }
    if (host.locked) {
      await showAlert({
        title: '選択した壁はロック中です',
        message: 'ロック中の壁には開口を追加できません。',
        impact: '壁と開口は変更されていません。',
        recovery: '壁のロックを解除してからもう一度追加してください。',
      });
      return;
    }
    const opening = createOpening(host, kind);
    await commitNewHostedOpening(opening,activeLevelId);
  }, [activeLevelId, activeLevelIsLocked, commitNewHostedOpening, selection, showAlert]);

  const handleAddCeiling = useCallback(() => {
    if (activeLevelIsLocked()) return;
    const ceiling = createCeiling(presentRef.current.project, activeLevelId);
    commit({ ceilings: [...presentRef.current.ceilings, ceiling] });
    setSelection({ type: 'ceiling', id: ceiling.id });
  }, [activeLevelId, activeLevelIsLocked, commit]);

  const handleNativeFloorTrial=useCallback(async(entry:CatalogEntry)=>{
    if(nativeFloorBusyRef.current||assetImportInFlightRef.current||activeLevelIsLocked()||gestureBaseRef.current)return;
    nativeFloorBusyRef.current=true;assetImportInFlightRef.current=true;
    const ctl=new AbortController();assetImportAbortRef.current=ctl;
    let timeout:number|undefined;
    const owner={};
    try{
      const h=nativeFloorHistoryRef.current,p=h.present;
      const d:FloorplanDocument={app:'floorplan',version:4,updatedAt:'',...p};
      const expected:NativeFloorPlacementLease={document:d,history:h,owner,levelId:resolvedActiveLevelId,levelEpoch:levelSelectionGenerationRef.current,modeEpoch:interactionModeTransitionGenerationRef.current,selectionEpoch:nativeFloorSelectionEpoch.current,replacementEpoch:0};
      const canEdit=()=>appMountedRef.current&&!nativeFloorTopologyRef.current&&!gestureBaseRef.current&&interactionModeRef.current!=='viewing'&&activeLevelIdRef.current===expected.levelId&&!presentRef.current.levels.some(l=>l.id===expected.levelId&&l.locked);
      const current=():NativeFloorPlacementLease|null=>nativeFloorHistoryRef.current===h?{...expected,levelEpoch:levelSelectionGenerationRef.current,modeEpoch:interactionModeTransitionGenerationRef.current,selectionEpoch:nativeFloorSelectionEpoch.current}:null;
      const host=nativeFloorSelectionRef.current?.type==='zone'?nativeFloorSelectionRef.current.id:undefined;
      const draft=planNativeFloorCandidate(d,entry,expected.levelId,uid('fix'),host);
      if(!draft){await showAlert({title:'床置参考位置なし',message:'原寸と計画余裕の条件を満たす位置がありません。図面は変更しません。'});return;}
      if(!await showConfirm({title:'床置参考を1台追加しますか？',message:draft.fixture.name,detail:'位置 '+Math.round(draft.fixture.x*1000)+' / '+Math.round(draft.fixture.y*1000)+' mm、回転 '+draft.fixture.rotation+'°。'+draft.warning,impact:'図面の参考什器のみ追加。見積・発注は未確認。',recovery:'Undoで元の図面へ戻せます。',confirmLabel:'この参考位置に1台追加'}))return;
      timeout=window.setTimeout(()=>ctl.abort(),20000);
      const ok=await runNativeFloorPlacement(expected,draft,document.baseURI,ctl.signal,current,canEdit,async()=>{
        flushSync(()=>{});
        const live=current();if(ctl.signal.aborted||!canEdit()||!live||!sameNativeFloorLease(expected,live))return false;
        flushSync(()=>dispatch({type:'nativeFloorCommit',expected:h,draft}));
        return nativeFloorHistoryRef.current.present.fixtures.some(f=>f.id===draft.fixture.id);
      });
      if(!ok)throw Error('参照位置を確定できません。');
      setSelection({type:'fixture',id:draft.fixture.id});
    }catch(err){if(appMountedRef.current)await showAlert({title:'床置参考の追加保留',message:err instanceof Error?err.message:'確認失敗',impact:'未確定の図面変更は行いません。'});}
    finally{if(timeout!==undefined)window.clearTimeout(timeout);nativeFloorBusyRef.current=false;assetImportInFlightRef.current=false;if(assetImportAbortRef.current===ctl)assetImportAbortRef.current=null;}
  },[activeLevelIsLocked,resolvedActiveLevelId,showAlert,showConfirm]);

  const handleNativeFloorMove=useCallback(async(id:string,input:NativeFloorMoveInput):Promise<boolean>=>{
    if(nativeFloorBusyRef.current||assetImportInFlightRef.current||activeLevelIsLocked()||gestureBaseRef.current)return false;
    nativeFloorBusyRef.current=true;assetImportInFlightRef.current=true;
    const ctl=new AbortController();assetImportAbortRef.current=ctl;
    let timeout:number|undefined;const owner={};
    try{
      const h=nativeFloorHistoryRef.current,p=h.present;
      const d:FloorplanDocument={app:'floorplan',version:4,updatedAt:'',...p};
      const expected:NativeFloorPlacementLease={document:d,history:h,owner,levelId:resolvedActiveLevelId,levelEpoch:levelSelectionGenerationRef.current,modeEpoch:interactionModeTransitionGenerationRef.current,selectionEpoch:nativeFloorSelectionEpoch.current,replacementEpoch:0};
      const selected=()=>nativeFloorSelectionRef.current?.type==='fixture'&&nativeFloorSelectionRef.current.id===id;
      const canEdit=()=>selected()&&appMountedRef.current&&!nativeFloorTopologyRef.current&&!gestureBaseRef.current&&interactionModeRef.current!=='viewing'&&activeLevelIdRef.current===expected.levelId&&!presentRef.current.levels.some(l=>l.id===expected.levelId&&l.locked);
      const current=():NativeFloorPlacementLease|null=>nativeFloorHistoryRef.current===h?{...expected,levelEpoch:levelSelectionGenerationRef.current,modeEpoch:interactionModeTransitionGenerationRef.current,selectionEpoch:nativeFloorSelectionEpoch.current}:null;
      const draft=planNativeFloorMove(d,id,input);
      if(!canEdit()||!draft||draft.original.levelId!==expected.levelId){await showAlert({title:'参考位置の変更保留',message:'原寸と450mm計画余裕などの条件を満たす位置がありません。図面は変更しません。'});return false;}
      if(!await showConfirm({title:'参考位置を変更しますか？',message:draft.original.name,detail:'X '+input.xMm+' / Y '+input.yMm+' mm、回転 '+input.rotationDeg+'°。原寸・価格・設置状態は変更しません。',impact:'参考位置のみ変更。Undoで元に戻せます。',confirmLabel:'この位置に変更'}))return false;
      timeout=window.setTimeout(()=>ctl.abort(),20000);
      const ok=await runNativeFloorMove(expected,draft,ctl.signal,current,canEdit,async()=>{
        flushSync(()=>{});const live=current();if(ctl.signal.aborted||!canEdit()||!live||!sameNativeFloorLease(expected,live))return false;
        flushSync(()=>dispatch({type:'nativeFloorMove',expected:h,draft}));
        const f=nativeFloorHistoryRef.current.present.fixtures.find(f=>f.id===id);
        return !!f&&f!==draft.original&&f.x===input.xMm/1000&&f.y===input.yMm/1000&&f.rotation===input.rotationDeg;
      });
      if(!ok)throw Error('参考位置を確定できません。');return true;
    }catch(err){if(appMountedRef.current)await showAlert({title:'参考位置の変更保留',message:err instanceof Error?err.message:'確認失敗',impact:'図面を変更しません。'});return false;}
    finally{if(timeout!==undefined)window.clearTimeout(timeout);nativeFloorBusyRef.current=false;assetImportInFlightRef.current=false;if(assetImportAbortRef.current===ctl)assetImportAbortRef.current=null;}
  },[activeLevelIsLocked,resolvedActiveLevelId,showAlert,showConfirm]);

  const handleImportAsset = useCallback(async (file: File, role: 'underlay' | 'model') => {
    if (interactionModeRef.current === 'viewing') throw new Error('閲覧モード中はアセットを読み込めません。編集モードへ切り替えてください');
    if (assetImportInFlightRef.current) throw new Error('別のアセットを読み込み中です。完了後にもう一度お試しください');
    assetImportInFlightRef.current = true;
    const importAbortController = new AbortController();
    assetImportAbortRef.current = importAbortController;
    try {
      const targetLevelId = resolvedActiveLevelId;
      const targetFixtureId = role === 'model' && selection?.type === 'fixture' ? selection.id : undefined;
      const initial = presentRef.current;
      const initialLevel = initial.levels.find((level) => level.id === targetLevelId);
      if (!initialLevel) throw new Error('読み込み先の階が見つかりません');
      if (initialLevel.locked && (role === 'underlay' || targetFixtureId)) {
        throw new Error('この階はロック中です。ロックを解除してから読み込んでください');
      }
      const selectedLockedFixture = targetFixtureId
        ? initial.fixtures.find((fixture) => fixture.id === targetFixtureId && fixture.levelId === targetLevelId && fixture.locked)
        : undefined;
      if (selectedLockedFixture) {
        throw new Error('選択中の什器はロック中です。ロックを解除してから割り当ててください');
      }
      // Exact released reference GLBs may be viewed/downloaded, not silently converted into ordinary placement.
      const storageKey = uid('blob');
      const mimeType = await validateCatalogAwareImport(file,role,NATIVE_REFERENCE_CATALOG,async bytes=>{
        if(!globalThis.crypto?.subtle)throw Error('公開用モデルの照合に対応していない環境です');
        return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
      },()=>validateAndStoreAssetFile(file, role, storageKey, putAssetBlob, {
        signal: importAbortController.signal,
      }));
      let adopted = false;
      try {
        if (!appMountedRef.current) throw new Error('画面が閉じられたため読み込みを中止しました');
        const current = presentRef.current;
        const targetLevel = current.levels.find((level) => level.id === targetLevelId);
        if (!targetLevel) throw new Error('読み込み中に対象の階が削除されました');
        if (targetLevel.locked && (role === 'underlay' || targetFixtureId)) {
          throw new Error('読み込み中に対象の階がロックされました');
        }
        const asset: AssetModel = {
          id: uid('asset'),
          name: file.name,
          mimeType,
          storageKey,
          byteLength: file.size,
          updatedAt: new Date().toISOString(),
        };
        if (role === 'underlay') {
          const underlay: Underlay = {
            id: uid('underlay'),
            name: file.name,
            levelId: targetLevelId,
            assetModelId: asset.id,
            x: 0,
            y: 0,
            scale: 1,
            rotation: 0,
            opacity: 0.45,
            visible: true,
            locked: true,
          };
          commit({ assets: [...current.assets, asset], underlays: [...current.underlays, underlay] });
          adopted = true;
          return;
        }

        if (!targetFixtureId) {
          if (targetLevel.locked) {
            // Locked level: keep the model in the library only; it can be assigned later.
            commit({ assets: [...current.assets, asset] });
            adopted = true;
            return;
          }
          // No target fixture: place the model as a new custom fixture on free floor, so the
          // import is visible in 2D/3D instead of silently landing only in the library.
          const hostZone = selection?.type === 'zone'
            ? current.zones.find((zone) => zone.id === selection.id && zone.levelId === targetLevelId)
            : undefined;
          const center = hostZone
            ? { x: hostZone.x + hostZone.width / 2, y: hostZone.y + hostZone.depth / 2 }
            : { x: current.project.frontage / 2, y: current.project.depth / 2 };
          const fixture = createFixture('custom', center.x, center.y, targetLevelId);
          fixture.name = file.name.replace(/\.[^.]+$/, '') || fixture.name;
          settleNewFixture(fixture, center, hostZone);
          const type = fixtureTypeFromFixture(fixture);
          fixture.fixtureTypeId = type.id;
          const withFixture = { ...current, assets: [...current.assets, asset], fixtures: [...current.fixtures, fixture], fixtureTypes: [...current.fixtureTypes, type] };
          const placed = assignModelAssetToFixture(withFixture, fixture.id, asset.id, targetLevelId) ?? withFixture;
          commit({ assets: withFixture.assets, fixtures: placed.fixtures, fixtureTypes: placed.fixtureTypes });
          setSelection({ type: 'fixture', id: fixture.id });
          adopted = true;
          return;
        }
        const selectedFixture = current.fixtures.find((fixture) => fixture.id === targetFixtureId && fixture.levelId === targetLevelId);
        if (!selectedFixture) throw new Error('読み込み中に割り当て先の什器が削除されました');
        if (selectedFixture.locked) throw new Error('読み込み中に割り当て先の什器がロックされました');
        const assigned = assignModelAssetToFixture(current, selectedFixture.id, asset.id, targetLevelId);
        if (!assigned) throw new Error('選択中の什器へ割り当てられませんでした');
        commit({
          assets: [...current.assets, asset],
          fixtureTypes: assigned.fixtureTypes,
          fixtures: assigned.fixtures,
        });
        adopted = true;
      } finally {
        if (!adopted) {
          try {
            await deleteAssetBlob(storageKey);
          } catch {
            // A failed cleanup leaves only an unreachable blob; metadata is never committed.
          }
        }
      }
    } finally {
      if (assetImportAbortRef.current === importAbortController) assetImportAbortRef.current = null;
      assetImportInFlightRef.current = false;
    }
  }, [commit, resolvedActiveLevelId, selection, settleNewFixture]);

  const handleAssignModelAsset = useCallback((assetId: string) => {
    if (interactionModeRef.current === 'viewing') throw new Error('閲覧モード中は3Dモデルを割り当てられません');
    const current = presentRef.current;
    const asset = current.assets.find((item) => item.id === assetId && item.mimeType === 'model/gltf-binary');
    if (!asset) throw new Error('GLBアセットが見つかりません');
    if (selection?.type !== 'fixture') throw new Error('割り当て先の什器を選択してください');
    if(reservedNativeFloorAsset(assetId)||current.fixtures.some(f=>f.id===selection.id&&isNativeFloorFixture(f)))throw Error('床置参考のモデル割当変更は未対応です');
    const assigned = assignModelAssetToFixture(current, selection.id, assetId, resolvedActiveLevelId);
    if (!assigned) throw new Error('ロック中または別階の什器には割り当てられません');
    if (assigned.fixtures === current.fixtures && assigned.fixtureTypes === current.fixtureTypes) return;
    commit({ fixtures: assigned.fixtures, fixtureTypes: assigned.fixtureTypes });
  }, [commit, resolvedActiveLevelId, selection]);

  const handleDeleteModelAsset = useCallback(async (_assetId: string): Promise<boolean> => {
    throw Error('他のタブや復元履歴の参照を保全するため、GLB本体の完全削除を一時停止しています。読み込み・割当は引き続き利用できます。');
  }, []);

  const updateUnderlay = useCallback((id: string, patch: Partial<Underlay>) => {
    if (activeLevelIsLocked()) return;
    commit({ underlays: presentRef.current.underlays.map((item) => item.id === id && item.levelId === resolvedActiveLevelId ? { ...item, ...patch } : item) }, `underlay:${id}`);
  }, [activeLevelIsLocked, commit, resolvedActiveLevelId]);

  const removeUnderlay = useCallback((id: string) => {
    if (activeLevelIsLocked()) return;
    const current = presentRef.current;
    commit(removeUnderlayReference(current, id, resolvedActiveLevelId));
  }, [activeLevelIsLocked, commit, resolvedActiveLevelId]);

  const handleDuplicate = useCallback(() => {
    if (activeLevelIsLocked()) return;
    const current = presentRef.current;
    if (selection?.type === 'zone') {
      const source = current.zones.find((zone) => zone.id === selection.id && zone.levelId === resolvedActiveLevelId);
      if (!source) return;
      const copy: Zone = { ...source, id: uid('zone'), name: `${source.name}のコピー`, levelId: activeLevelId, x: source.x + 0.5, y: source.y + 0.5, locked: false };
      commit({ zones: [...current.zones, copy] });
      setSelection({ type: 'zone', id: copy.id });
    } else if (selection?.type === 'fixture') {
      const source = current.fixtures.find((fixture) => fixture.id === selection.id && fixture.levelId === resolvedActiveLevelId);
      if (!source||isNativeFloorFixture(source)) return;
      const copy: Fixture = { ...source, id: uid('fix'), levelId: activeLevelId, x: source.x + 0.4, y: source.y + 0.4, supportFixtureId: undefined, locked: false };
      // Prefer the spot right next to the source rather than a half-overlapping +0.4 m offset.
      settleNewFixture(copy, { x: source.x + source.width / 2 + source.width + 0.1, y: source.y + source.depth / 2 });
      commit({ fixtures: [...current.fixtures, copy] });
      setSelection({ type: 'fixture', id: copy.id });
    } else if (selection?.type === 'obstacle') {
      const source = current.obstacles.find((obstacle) => obstacle.id === selection.id && obstacle.levelId === resolvedActiveLevelId);
      if (!source) return;
      const copy: Obstacle = { ...source, id: uid('obs'), levelId: activeLevelId, x: source.x + 0.4, y: source.y + 0.4, locked: false };
      commit({ obstacles: [...current.obstacles, copy] });
      setSelection({ type: 'obstacle', id: copy.id });
    } else if (selection?.type === 'wall') {
      const source = current.walls.find((wall) => wall.id === selection.id && wall.levelId === resolvedActiveLevelId);
      if (!source) return;
      const copy: Wall = {
        ...source,
        id: uid('wall'),
        name: `${source.name}のコピー`,
        levelId: activeLevelId,
        start: { x: source.start.x + 0.3, y: source.start.y + 0.3 },
        end: { x: source.end.x + 0.3, y: source.end.y + 0.3 },
        locked: false,
      };
      commit({ walls: [...current.walls, copy] });
      setSelection({ type: 'wall', id: copy.id });
    } else if (selection?.type === 'opening') {
      const activeHosts = new Set(current.walls.filter((wall) => wall.levelId === resolvedActiveLevelId).map((wall) => wall.id));
      const source = current.openings.find((opening) => opening.id === selection.id && activeHosts.has(opening.hostWallId));
      if (!source) return;
      const copy: Opening = { ...source, id: uid('opening'), name: `${source.name}のコピー`, offset: source.offset + source.width + 0.2, locked: false };
      void commitNewHostedOpening(copy,resolvedActiveLevelId,source.id);
    } else if (selection?.type === 'ceiling') {
      const source = current.ceilings.find((ceiling) => ceiling.id === selection.id && ceiling.levelId === resolvedActiveLevelId);
      if (!source) return;
      const copy: Ceiling = { ...source, id: uid('ceiling'), name: `${source.name}のコピー`, levelId: activeLevelId, x: source.x + 0.3, y: source.y + 0.3, locked: false };
      commit({ ceilings: [...current.ceilings, copy] });
      setSelection({ type: 'ceiling', id: copy.id });
    }
  }, [activeLevelId, activeLevelIsLocked, commit, commitNewHostedOpening, resolvedActiveLevelId, selection, settleNewFixture]);

  const handleDelete = useCallback(() => {
    if (activeLevelIsLocked()) return;
    const patch=planSingleSelectionDeletion(presentRef.current,selection,resolvedActiveLevelId);
    if(!patch)return;
    // Do not clear selection before a reducer commit (or a topology dialog).
    // The existing activeSelectionKeys effect removes a selection only once
    // its active-level target is actually absent.
    void commit(patch);
  }, [activeLevelIsLocked, commit, resolvedActiveLevelId, selection]);

  const handleBulkDelete = useCallback(() => {
    if (selections.length === 0 || activeLevelIsLocked()) return;
    const current = presentRef.current;
    const ids = (type: EntitySelection['type']) => new Set(selections.filter((item) => item.type === type).map((item) => item.id));
    const wallIds = ids('wall');
    const fixtureIds = ids('fixture');
    const activeHostIds = new Set(current.walls.filter((wall) => wall.levelId === resolvedActiveLevelId).map((wall) => wall.id));
    const ambiguousWallIds = new Set(current.walls.filter((wall) => wall.levelId !== resolvedActiveLevelId && activeHostIds.has(wall.id)).map((wall) => wall.id));
    let nextFixtures = current.fixtures.filter((item) => item.levelId !== resolvedActiveLevelId || !fixtureIds.has(item.id));
    fixtureIds.forEach((fixtureId) => { nextFixtures = detachChildren(nextFixtures, fixtureId, resolvedActiveLevelId); });
    const patch:Partial<HistoryState>={
      zones: current.zones.filter((item) => item.levelId !== resolvedActiveLevelId || !ids('zone').has(item.id)),
      fixtures: nextFixtures,
      obstacles: current.obstacles.filter((item) => item.levelId !== resolvedActiveLevelId || !ids('obstacle').has(item.id)),
      walls: current.walls.filter((item) => item.levelId !== resolvedActiveLevelId || !wallIds.has(item.id)),
      openings: current.openings.filter((item) => !activeHostIds.has(item.hostWallId) || (!ids('opening').has(item.id) && (!wallIds.has(item.hostWallId) || ambiguousWallIds.has(item.hostWallId)))),
      ceilings: current.ceilings.filter((item) => item.levelId !== resolvedActiveLevelId || !ids('ceiling').has(item.id)),
    };
    if(!canCommitSelectionDeletion(current,patch,selections,resolvedActiveLevelId))return;
    commit(patch);
    setSelection(null);
    setSelections([]);
  }, [activeLevelIsLocked, commit, resolvedActiveLevelId, selections]);

  const handleBulkLock = useCallback(() => {
    if (activeLevelIsLocked()) return;
    const selected = new Set(selections.map((item) => `${item.type}:${item.id}`));
    const current = presentRef.current;
    const activeHostIds = new Set(current.walls.filter((wall) => wall.levelId === resolvedActiveLevelId).map((wall) => wall.id));
    commit({
      zones: current.zones.map((item) => item.levelId === resolvedActiveLevelId && selected.has(`zone:${item.id}`) ? { ...item, locked: true } : item),
      fixtures: current.fixtures.map((item) => item.levelId === resolvedActiveLevelId && selected.has(`fixture:${item.id}`) ? { ...item, locked: true } : item),
      obstacles: current.obstacles.map((item) => item.levelId === resolvedActiveLevelId && selected.has(`obstacle:${item.id}`) ? { ...item, locked: true } : item),
      walls: current.walls.map((item) => item.levelId === resolvedActiveLevelId && selected.has(`wall:${item.id}`) ? { ...item, locked: true } : item),
      openings: current.openings.map((item) => activeHostIds.has(item.hostWallId) && selected.has(`opening:${item.id}`) ? { ...item, locked: true } : item),
      ceilings: current.ceilings.map((item) => item.levelId === resolvedActiveLevelId && selected.has(`ceiling:${item.id}`) ? { ...item, locked: true } : item),
    });
  }, [activeLevelIsLocked, commit, resolvedActiveLevelId, selections]);

  const handleBulkAlign = useCallback((axis: 'left' | 'top' | 'center-x' | 'center-y') => {
    if (activeLevelIsLocked()) return;
    const current = presentRef.current;
    const selected = new Set(selections.map((item) => `${item.type}:${item.id}`));
    const rects = [
      ...current.zones.filter((item) => item.levelId === resolvedActiveLevelId && selected.has(`zone:${item.id}`)).map((item) => ({ type: 'zone' as const, id: item.id, x: item.x, y: item.y, width: item.width, depth: item.depth })),
      ...current.fixtures.filter((item) => item.levelId === resolvedActiveLevelId && selected.has(`fixture:${item.id}`)).map((item) => ({ type: 'fixture' as const, id: item.id, x: item.x, y: item.y, width: item.width, depth: item.depth })),
      ...current.obstacles.filter((item) => item.levelId === resolvedActiveLevelId && selected.has(`obstacle:${item.id}`)).map((item) => ({ type: 'obstacle' as const, id: item.id, x: item.x, y: item.y, width: item.width, depth: item.depth })),
      ...current.ceilings.filter((item) => item.levelId === resolvedActiveLevelId && selected.has(`ceiling:${item.id}`)).map((item) => ({ type: 'ceiling' as const, id: item.id, x: item.x, y: item.y, width: item.width, depth: item.depth })),
    ];
    if (rects.length < 2) return;
    const target = axis === 'left' ? Math.min(...rects.map((item) => item.x)) : axis === 'top' ? Math.min(...rects.map((item) => item.y)) : axis === 'center-x' ? rects.reduce((sum, item) => sum + item.x + item.width / 2, 0) / rects.length : rects.reduce((sum, item) => sum + item.y + item.depth / 2, 0) / rects.length;
    const aligned = (item: { type: string; id: string; x: number; y: number; width: number; depth: number }) => ({
      x: axis === 'left' ? target : axis === 'center-x' ? target - item.width / 2 : item.x,
      y: axis === 'top' ? target : axis === 'center-y' ? target - item.depth / 2 : item.y,
    });
    const find = (type: string, id: string) => rects.find((item) => item.type === type && item.id === id);
    let alignedFixtures = current.fixtures;
    rects.filter((item) => item.type === 'fixture').forEach((rect) => {
      alignedFixtures = applyFixturePatch(alignedFixtures, rect.id, aligned(rect), resolvedActiveLevelId);
    });
    commit({
      zones: current.zones.map((item) => { const rect = item.levelId === resolvedActiveLevelId ? find('zone', item.id) : undefined; return rect ? { ...item, ...aligned(rect) } : item; }),
      fixtures: alignedFixtures,
      obstacles: current.obstacles.map((item) => { const rect = item.levelId === resolvedActiveLevelId ? find('obstacle', item.id) : undefined; return rect ? { ...item, ...aligned(rect) } : item; }),
      ceilings: current.ceilings.map((item) => { const rect = item.levelId === resolvedActiveLevelId ? find('ceiling', item.id) : undefined; return rect ? { ...item, ...aligned(rect) } : item; }),
    });
  }, [activeLevelIsLocked, commit, resolvedActiveLevelId, selections]);

  const handleImport = useCallback(async (raw: string) => {
    if (interactionModeRef.current === 'viewing') return false;
    const doc = parseDocument(raw);
    if (!doc) throw new Error('対応していない形式です');
    if(!validateNativeFloorBindings(doc))throw Error('床置参考のモデル情報不一致。図面を変更しません。');
    const lockedNotice = presentRef.current.levels.some((level) => level.locked) ? 'ロック中の階を含む' : '';
    if (!await showConfirm({
      title: 'JSONでドキュメント全体を置き換えますか？',
      message: `${lockedNotice ? `${lockedNotice}現在のドキュメントを含め、` : '現在のドキュメントを'}読み込んだJSONで完全に置き換えます。`,
      impact: '現在のUndo/Redo履歴は破棄され、読み込んだドキュメントが新しい開始点になります。',
      recovery: 'この画面からは戻せません。必要な場合はキャンセルし、先にスナップショットまたはJSONを書き出してください。',
      tone: 'danger',
      confirmLabel: '読み込んで置き換える',
    })) return false;
    dispatch({ type: 'reset', next: historyStateFromDocument(doc), reason: 'confirmed-document-import' });
    claimActiveLevel(doc.levels[0]?.id ?? 'level_ground', doc.levels);
    setSelection(null);
    setSelections([]);
    return true;
  }, [claimActiveLevel, showConfirm]);

  const handleSaveSnapshot = useCallback(async () => {
    const label = await showPrompt({
      title: 'スナップショットを保存',
      message: 'あとで識別できる名前を付けて、現在のドキュメント全体を保存します。',
      fieldLabel: 'スナップショット名',
      defaultValue: `${new Date().toLocaleString('ja-JP')} 時点`,
      required: true,
      maxLength: 80,
      impact: '現在の図面・階・アセット参照を復元ポイントとして保存します。',
      recovery: '保存後は履歴メニューから復元または削除できます。',
      confirmLabel: '保存',
    });
    if (!label) return;
    const current = presentRef.current;
    const snapshot: Snapshot = {
      id: uid('snap'),
      label,
      savedAt: new Date().toISOString(),
      document: makeDocument(current.project, current.zones, current.fixtures, current.obstacles, documentExtras(current)),
    };
    const result = saveSnapshots([snapshot, ...snapshotsRef.current]);
    if (result.ok) {
      setSnapshots(result.snapshots);
      if (result.truncated) await showAlert({
        title: '保存容量を自動調整しました',
        message: '新しいスナップショットは保存されましたが、容量に合わせて古いスナップショットを整理しました。',
        impact: '最も古い復元ポイントの一部は利用できなくなりました。',
        recovery: '重要な状態はJSONとして外部保存することをおすすめします。',
        tone: 'warning',
      });
    } else {
      await showAlert({
        title: 'スナップショットを保存できません',
        message: result.reason === 'quota' ? '保存容量が不足しています。' : 'ブラウザのストレージを利用できません。',
        impact: '新しい復元ポイントは作成されていません。現在の図面は保持しています。',
        recovery: result.reason === 'quota' ? '不要なスナップショットを削除するか、JSONを書き出してください。' : 'ストレージ設定を確認するか、JSONを書き出してください。',
        tone: 'warning',
      });
    }
  }, [showAlert, showPrompt, snapshots]);

  const handleRestoreSnapshot = useCallback(async (id: string) => {
    if (interactionModeRef.current === 'viewing') return;
    const snapshot = snapshots.find((item) => item.id === id);
    if (!snapshot) return;
    if(!validateNativeFloorBindings(snapshot.document)){await showAlert({title:'復元保留',message:'床置参考のモデル情報が一致しません。既存図面は保持します。'});return;}
    const lockedNotice = presentRef.current.levels.some((level) => level.locked) ? 'ロック中の階を含む' : '';
    if (!await showConfirm({
      title: `「${snapshot.label}」を復元しますか？`,
      message: `${lockedNotice ? `${lockedNotice}現在のドキュメントを含め、` : '現在のドキュメントを'}選択したスナップショットで置き換えます。`,
      impact: '現在のRedo履歴は破棄され、選択した復元ポイントが図面全体へ適用されます。',
      recovery: '復元直前の状態は、適用後にUndoで1段階戻せます。',
      tone: 'warning',
      confirmLabel: 'この状態を復元',
    })) return;
    const doc = snapshot.document;
    dispatch({ type: 'restoreSnapshot', next: historyStateFromDocument(doc), reason: 'confirmed-snapshot-restore' });
    claimActiveLevel(doc.levels[0]?.id ?? 'level_ground', doc.levels);
    setSelection(null);
    setSelections([]);
  }, [claimActiveLevel, showAlert, showConfirm, snapshots]);

  const handleDeleteSnapshot = useCallback(async (id: string) => {
    const confirmedList=snapshotsRef.current;
    const target = confirmedList.find((item) => item.id === id);
    if (!target) return;
    if (!await showConfirm({
      title: 'スナップショットを削除しますか？',
      message: `復元ポイント「${target.label}」を削除します。`,
      impact: 'この復元ポイントは履歴メニューから利用できなくなります。現在の図面は変わりません。',
      recovery: 'この操作はUndoできません。必要なら先にJSONを書き出してください。',
      tone: 'danger',
      confirmLabel: '削除',
    })) return;
    if(snapshotsRef.current!==confirmedList){
      await showAlert({title:'削除を保留しました',message:'確認中に履歴が変更されました。最新履歴を確認してください。',tone:'warning'});return;
    }
    const result = saveSnapshots(confirmedList.filter((item) => item.id !== id),false);
    if (result.ok) setSnapshots(result.snapshots);
    else await showAlert({
      title: '削除を確定できません',
      message: result.reason === 'quota' ? '保存容量が不足しています。' : 'ブラウザのストレージを利用できません。',
      impact: 'スナップショット一覧は変更されていません。',
      recovery: 'ストレージ設定と空き容量を確認してから再試行してください。',
      tone: 'warning',
    });
  }, [showAlert, showConfirm, snapshots]);

  const toggleLeftPanel = useCallback(() => {
    if (focusMode) {
      setFocusMode(false);
      setLeftPanelOpen(true);
      if (mobileLayout) setRightPanelOpen(false);
      return;
    }
    setLeftPanelOpen((open) => {
      const next = !open;
      if (next && mobileLayout) setRightPanelOpen(false);
      return next;
    });
  }, [focusMode, mobileLayout]);

  const toggleRightPanel = useCallback(() => {
    if (focusMode) {
      setFocusMode(false);
      setRightPanelOpen(true);
      if (mobileLayout) setLeftPanelOpen(false);
      return;
    }
    setRightPanelOpen((open) => {
      const next = !open;
      if (next && mobileLayout) setLeftPanelOpen(false);
      return next;
    });
  }, [focusMode, mobileLayout]);

  // キーボードショートカット
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      const insideCanvas = Boolean(target?.closest('.editor2d-svg, .three-canvas'));
      const interactive = target?.closest('button, a, summary, label, [role="button"], [role="tab"], [role="slider"], [role="separator"], [role="menuitem"], [role="checkbox"]');
      if (interactive && !insideCanvas) return;
      const meta = event.ctrlKey || event.metaKey;
      if (meta && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (activeLevelIsLocked()) return;
        dispatch({ type: event.shiftKey ? 'redo' : 'undo' });
        return;
      }
      if (meta && event.key.toLowerCase() === 'y') {
        event.preventDefault();
        if (activeLevelIsLocked()) return;
        dispatch({ type: 'redo' });
        return;
      }
      if (meta && event.key.toLowerCase() === 'd') {
        event.preventDefault();
        handleDuplicate();
        return;
      }
      if (meta && event.shiftKey && event.key.toLowerCase() === 'f') {
        event.preventDefault();
        setFocusMode((active) => !active);
        return;
      }
      if (event.altKey && event.key === '[') {
        event.preventDefault();
        toggleLeftPanel();
        return;
      }
      if (event.altKey && event.key === ']') {
        event.preventDefault();
        toggleRightPanel();
        return;
      }
      if (event.altKey && ['1', '2', '3'].includes(event.key)) {
        event.preventDefault();
        setViewMode(event.key === '1' ? 'plan' : event.key === '2' ? 'split' : 'three');
        return;
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        if(ignoreSelectionDeleteShortcut(event))return;
        if (selection) {
          event.preventDefault();
          if (selections.length > 1) handleBulkDelete(); else handleDelete();
        }
        return;
      }
      if (event.key === 'Escape') {
        setSelection(null);
        return;
      }
      if (event.key.toLowerCase() === 'r' && selection?.type === 'fixture') {
        const fixture = presentRef.current.fixtures.find((item) => item.id === selection.id && item.levelId === resolvedActiveLevelId);
        if (fixture) updateFixtureCommit(fixture.id, { rotation: (fixture.rotation + 30) % 360 });
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key) && selection) {
        if(event.defaultPrevented||event.isComposing||event.keyCode===229)return;
        event.preventDefault();
        // historyReducerにも全操作共通のロック境界があるが、キーボード経路でも
        // 早期に遮断して不要なcommitを発行せず、読取専用の操作感を一貫させる。
        if (activeLevelIsLocked()) return;
        const step = (snapEnabled ? snapStep : 0.1) * (event.shiftKey ? 5 : 1);
        const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
        const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
        const current = presentRef.current;
        if (selection.type === 'zone') {
          const zone = current.zones.find((item) => item.id === selection.id && item.levelId === resolvedActiveLevelId);
          const position=zone&&!zone.locked?preciseKeyboardAxisNudge(zone,dx,dy):null;
          if (zone && position) {
            commit(
              { zones: current.zones.map((item) => (item.id === zone.id && item.levelId === resolvedActiveLevelId ? { ...item, ...position } : item)) },
              `nudge:${zone.id}`,
            );
          }
        } else if (selection.type === 'fixture') {
          const fixture = current.fixtures.find((item) => item.id === selection.id && item.levelId === resolvedActiveLevelId);
          const position=fixture&&!fixture.locked?planKeyboardFixtureNudge(current.fixtures,fixture,dx,dy):null;
          if (fixture && position) {
            commit(
              {
                fixtures: applyFixturePatch(current.fixtures, fixture.id, position, resolvedActiveLevelId),
              },
              `nudge:${fixture.id}`,
            );
          }
        } else if (selection.type === 'obstacle') {
          const obstacle = current.obstacles.find((item) => item.id === selection.id && item.levelId === resolvedActiveLevelId);
          const position=obstacle&&!obstacle.locked?preciseKeyboardAxisNudge(obstacle,dx,dy):null;
          if (obstacle && position) {
            commit(
              {
                obstacles: current.obstacles.map((item) =>
                  item.id === obstacle.id && item.levelId === resolvedActiveLevelId ? { ...item, ...position } : item,
                ),
              },
              `nudge:${obstacle.id}`,
            );
          }
        }
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selection, selections.length, snapEnabled, commit, handleDelete, handleBulkDelete, handleDuplicate, resolvedActiveLevelId, updateFixtureCommit, toggleLeftPanel, toggleRightPanel, activeLevelIsLocked]);

  const handleThreeSceneReady = useCallback(() => {
    const handle = threeRef.current;
    if (!handle) return;
    threeSceneReadyRef.current = true;
    const waiters = [...threeHandleWaitersRef.current];
    threeHandleWaitersRef.current.clear();
    waiters.forEach((waiter) => {
      clearTimeout(waiter.timeout);
      waiter.resolve(handle);
    });
  }, []);

  const handleThreeSceneDisposed = useCallback(() => {
    threeSceneReadyRef.current = false;
  }, []);

  const acquireThreeExportHandle = useCallback((): Promise<SceneExportHandle> => {
    const handle = threeRef.current;
    if (handle && threeSceneReadyRef.current) return Promise.resolve(handle);
    return new Promise<SceneExportHandle>((resolve, reject) => {
      const waiter: ThreeHandleWaiter = {
        resolve,
        reject,
        timeout: setTimeout(() => {
          threeHandleWaitersRef.current.delete(waiter);
          reject(new Error('3Dビューの初期化がタイムアウトしました'));
        }, THREE_EXPORT_MOUNT_TIMEOUT_MS),
      };
      threeHandleWaitersRef.current.add(waiter);
    });
  }, []);

  const requestThreeExport = useCallback(async (kind: 'glb' | 'png'): Promise<Blob> => {
    setPendingThreeExports((current) => current + 1);
    try {
      const handle = await acquireThreeExportHandle();
      return kind === 'glb' ? await handle.exportGlb() : await handle.capturePng();
    } finally {
      if (appMountedRef.current) setPendingThreeExports((current) => Math.max(0, current - 1));
    }
  }, [acquireThreeExportHandle]);

  const requestGlb = useCallback(() => requestThreeExport('glb'), [requestThreeExport]);
  const requestThreePng = useCallback(() => requestThreeExport('png'), [requestThreeExport]);

  const handleSceneSelect = useCallback((
    nextSelection: Selection,
    additive = false,
    ownership?: LevelSelectionOwnership,
  ) => {
    const currentOwnership: LevelSelectionOwnership = {
      levelId: activeLevelIdRef.current,
      generation: levelSelectionGenerationRef.current,
    };
    const decision = decideOwnedSceneSelection(
      nextSelection,
      presentRef.current,
      ownership ?? currentOwnership,
      currentOwnership,
    );
    if (!decision.accepted) return;
    setValidationFocus(null);
    setActiveValidationIssueId(null);
    if (decision.targetLevelId && decision.targetLevelId !== currentOwnership.levelId) {
      claimActiveLevel(decision.targetLevelId);
    }
    if (!additive) setSelections(nextSelection ? [nextSelection] : []);
    else if (nextSelection) setSelections((current) => {
      const exists = current.some((item) => item.type === nextSelection.type && item.id === nextSelection.id);
      const next = exists ? current.filter((item) => !(item.type === nextSelection.type && item.id === nextSelection.id)) : [...current, nextSelection];
      setSelection(next.at(-1) ?? null);
      return next;
    });
    if (!additive) setSelection(nextSelection);
    if (nextSelection) setRightTab('edit');
  }, [claimActiveLevel]);

  const renderedLevelSelectionGeneration = levelSelectionGenerationRef.current;
  const handleOwnedSceneSelect = useCallback((nextSelection: Selection, additive = false) => {
    handleSceneSelect(nextSelection, additive, {
      levelId: resolvedActiveLevelId,
      generation: renderedLevelSelectionGeneration,
    });
  }, [handleSceneSelect, renderedLevelSelectionGeneration, resolvedActiveLevelId]);

  const handleSelectMany = useCallback((next: EntitySelection[]) => {
    setValidationFocus(null);
    setActiveValidationIssueId(null);
    setSelections(next);
    setSelection(next.at(-1) ?? null);
    if (next.length > 0) setRightTab('edit');
  }, []);

  const beginSplitResize = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    const workspace = workspaceRef.current;
    if (!workspace) return;
    event.preventDefault();
    splitCleanupRef.current?.();
    const pointerId = event.pointerId;
    event.currentTarget.setPointerCapture?.(pointerId);
    const rect = workspace.getBoundingClientRect();
    const columns = workspace.classList.contains('split-columns');
    const update = (clientX: number, clientY: number) => {
      const next = columns
        ? ((clientX - rect.left) / Math.max(rect.width, 1)) * 100
        : ((clientY - rect.top) / Math.max(rect.height, 1)) * 100;
      setSplitRatio(Math.round(clamp(next, 24, 76) * 10) / 10);
    };
    const move = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId === pointerId) update(moveEvent.clientX, moveEvent.clientY);
    };
    const stop = (stopEvent?: PointerEvent) => {
      if (stopEvent && stopEvent.pointerId !== pointerId) return;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      document.body.classList.remove('resizing-workspace');
      delete document.body.dataset.workspaceResizeAxis;
      splitCleanupRef.current = null;
    };
    update(event.clientX, event.clientY);
    document.body.classList.add('resizing-workspace');
    document.body.dataset.workspaceResizeAxis = columns ? 'columns' : 'rows';
    splitCleanupRef.current = stop;
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  }, []);

  const documentValue = useMemo(
    () => makeDocument(project, zones, fixtures, obstacles, documentExtras(history.present)),
    [history.present, project, zones, fixtures, obstacles],
  );

  // This is intentionally independent from the selected active-floor validation. It runs only
  // while the validation tab is open, so a green floor score cannot conceal an 82-point building.
  const settledBuildingAnalysisInput = useSettledValue(buildingAnalysisInput, 200);
  // Zone/wall/opening/obstacle/ceiling edits make the 3D view rebuild geometry, which stalled
  // 2D drags in split view. Feed those to 3D once edits settle; fixtures keep their live
  // transform-only path. Exports read the 3D scene, so the export tab always gets live values.
  const liveThreeInputs = rightTab === 'export';
  const settledZones = useSettledValue(zones, 150);
  const settledWalls = useSettledValue(walls, 150);
  const settledOpenings = useSettledValue(openings, 150);
  const settledObstacles = useSettledValue(obstacles, 150);
  const settledCeilings = useSettledValue(ceilings, 150);
  const wholeBuildingRepairValidation = useMemo(
    () => rightTab === 'check' ? validateDesignScope(settledBuildingAnalysisInput).result : null,
    [settledBuildingAnalysisInput, rightTab],
  );
  const goldenRepairMode = useMemo<'legacy-upgrade' | 'reference-replacement' | null>(() => {
    if (!wholeBuildingRepairValidation
      || wholeBuildingRepairValidation.score >= 95
      || inspectInitialLayoutRepairEligibility(documentValue).reason === 'already-golden') return null;
    return inspectInitialLayoutRepairEligibility(documentValue).eligible
      ? 'legacy-upgrade'
      : 'reference-replacement';
  }, [documentValue, wholeBuildingRepairValidation]);
  const handleApplyGoldenReference = useCallback(async () => {
    if (!goldenRepairMode || interactionModeRef.current === 'viewing') return;
    const replacement = createInitialDocumentRepairProposal(documentValue, {
      allowAuthoredReferenceReplacement: goldenRepairMode === 'reference-replacement',
    });
    if (!replacement) {
      await showAlert({
        title: '基準案を適用できません',
        message: '現在の図面はすでに基準案か、修復対象の状態ではありません。',
        impact: '現在の図面と履歴は変更していません。',
        recovery: '全館検証を更新して、残っている指摘を確認してください。',
        tone: 'warning',
      });
      return;
    }
    const confirmedPresent=presentRef.current;
    const confirmedList=snapshotsRef.current;
    const replacingAuthored = goldenRepairMode === 'reference-replacement';
    if (!await showConfirm({
      title: replacingAuthored ? '現在案を保存してAAA基準案へ置き換えますか？' : '旧初期案をAAA基準案へ更新しますか？',
      message: replacingAuthored
        ? '現在のドキュメント全体を復元用スナップショットへ保存し、検証済みの2階基準案を適用します。'
        : '未編集の旧初期案を、階段・バリアフリーEV・厨房・バックヤード動線を検証済みの2階基準案へ更新します。',
      impact: 'プロジェクト、階、ゾーン、壁、建具、什器、階段・EVを基準案の内容へ置き換えます。',
      recovery: '適用後はUndo、または自動作成するスナップショットから現在の状態へ戻せます。',
      tone: 'warning',
      confirmLabel: replacingAuthored ? '保存して基準案を適用' : '基準案へ安全更新',
    })) return;
    if(presentRef.current!==confirmedPresent||snapshotsRef.current!==confirmedList){
      await showAlert({title:'基準案を保留しました',message:'確認中に図面または履歴が変更されました。現在の状態は保持します。',tone:'warning'});return;
    }
    const recoverySnapshot: Snapshot = {
      id: uid('snap'),
      label: `AAA基準案適用前 ${new Date().toLocaleString('ja-JP')}`,
      savedAt: new Date().toISOString(),
      document: documentValue,
    };
    const snapshotResult = saveSnapshots([recoverySnapshot, ...confirmedList],false);
    if (!snapshotResult.ok) {
      await showAlert({
        title: '復元ポイントを保存できません',
        message: snapshotResult.reason === 'quota' ? '保存容量が不足しています。' : 'ブラウザのストレージを利用できません。',
        impact: '安全な復元ポイントを作成できないため、基準案は適用していません。',
        recovery: '不要なスナップショットを整理するか、JSONを書き出してから再試行してください。',
        tone: 'warning',
      });
      return;
    }
    setSnapshots(snapshotResult.snapshots);
    dispatch({ type: 'replaceWithReference', next: historyStateFromDocument(replacement), reason: 'confirmed-golden-repair' });
    claimActiveLevel(replacement.levels[0]?.id ?? 'level_ground', replacement.levels);
    setAnalysisScopeMode('building');
    setSelection(null);
    setSelections([]);
    setValidationFocus(null);
    setActiveValidationIssueId(null);
  }, [claimActiveLevel, documentValue, goldenRepairMode, showAlert, showConfirm, snapshots]);

  const totalArea = shellArea(project, resolvedActiveLevelId);
  const zonedArea = activeZones.reduce((sum, zone) => sum + zoneArea(zone), 0);
  const zonedRatio = totalArea > 0 ? clamp(zonedArea / totalArea, 0, 9.99) : 0;
  const errorCount = validation.issues.filter((issue) => issue.severity === 'error').length;

  return (
    <>
    <div className={`app interaction-${interactionMode}`} inert={appDialog.open || undefined}>
      <Header
        inert={activeDrawer !== null}
        projectName={project.name}
        canUndo={interactionMode === 'editing' && history.past.length > 0}
        canRedo={interactionMode === 'editing' && history.future.length > 0}
        interactionMode={interactionMode}
        viewMode={viewMode}
        leftPanelOpen={leftPanelOpen}
        rightPanelOpen={rightPanelOpen}
        focusMode={focusMode}
        snapshots={snapshots}
        onUndo={() => { if (interactionMode === 'editing') dispatch({ type: 'undo' }); }}
        onRedo={() => { if (interactionMode === 'editing') dispatch({ type: 'redo' }); }}
        onInteractionMode={handleInteractionMode}
        onViewMode={setViewMode}
        onToggleLeftPanel={toggleLeftPanel}
        onToggleRightPanel={toggleRightPanel}
        onToggleFocusMode={() => setFocusMode((active) => !active)}
        onSaveSnapshot={handleSaveSnapshot}
        onRestoreSnapshot={handleRestoreSnapshot}
        onDeleteSnapshot={handleDeleteSnapshot}
      />
      <main className={`app-main${leftPanelOpen && !focusMode ? '' : ' left-collapsed'}${rightPanelOpen && !focusMode ? '' : ' right-collapsed'}`}>
        {activeDrawer && (
          <div
            className="panel-scrim"
            aria-hidden="true"
            onClick={() => closeDrawer(activeDrawer)}
          />
        )}
        {leftPanelOpen && !focusMode && (
          <Sidebar
            modal={activeDrawer === 'left'}
            onClose={() => closeDrawer('left')}
            readOnly={workspaceReadOnly}
            readOnlyReason={topologyPending ? 'processing' : interactionMode === 'viewing' ? 'viewing' : 'level-lock'}
            sharedStructureReadOnly={sharedStructureReadOnly}
            lockedLevelNames={lockedLevelNames}
            project={project}
            zones={activeZones}
            selection={selection}
            onUpdateProject={updateProject}
            onGenerate={handleGenerate}
            onGenerateArchitecture={handleGenerateArchitecture}
            onAutoFixtures={handleAutoFixtures}
            onAddZone={handleAddZone}
            onSelect={handleOwnedSceneSelect}
          />
        )}
        <section
          ref={workspaceRef}
          className={`workspace mode-${viewMode}${viewMode === 'split' ? ` split-${splitOrientation}` : ''}`}
          style={{ '--split-ratio': `${splitRatio}%` } as CSSProperties}
          aria-label="設計ワークスペース"
          tabIndex={-1}
          inert={activeDrawer !== null}
        >
          {viewMode !== 'three' && (
            <Editor2D
              readOnly={workspaceReadOnly}
              sharedStructureReadOnly={sharedStructureReadOnly}
              interactionMode={interactionMode}
              activeLevelId={resolvedActiveLevelId}
              levelIds={levels.map((level) => level.id)}
              levels={levels}
              verticalConnections={verticalConnections}
              project={project}
              zones={activeZones}
              fixtures={activeFixtures}
              obstacles={activeObstacles}
              walls={activeWalls}
              openings={activeOpenings}
              ceilings={activeCeilings}
              assets={assets}
              underlays={activeUnderlays}
              viewSettings={viewSettings}
              selection={selection}
              selections={selections}
              validationFocus={validationFocus}
              snapEnabled={snapEnabled}
              snapStep={snapStep}
              showGrid={showGrid && viewSettings.showGrid && viewSettings.layers.annotations}
              onToggleSnap={() => setSnapEnabled((value) => !value)}
              onToggleGrid={() => setShowGrid((value) => !value)}
              onSelect={handleOwnedSceneSelect}
              onSelectMany={handleSelectMany}
              onBeginGesture={beginGesture}
              onEndGesture={endGesture}
              onUpdateProject={updateProjectTransient}
              onCommitFootprint={commitActiveLevelFootprint}
              onUpdateZone={updateZoneTransient}
              onUpdateFixture={updateFixtureTransient}
              onUpdateObstacle={updateObstacleTransient}
            />
          )}
          {viewMode === 'split' && (
            <div
              className="workspace-divider"
              role="separator"
              aria-label="2Dと3Dの表示比率"
              aria-orientation={splitOrientation === 'columns' ? 'vertical' : 'horizontal'}
              aria-valuemin={24}
              aria-valuemax={76}
              aria-valuenow={Math.round(splitRatio)}
              aria-valuetext={`2D ${Math.round(splitRatio)}%、3D ${100 - Math.round(splitRatio)}%`}
              tabIndex={0}
              onPointerDown={beginSplitResize}
              onDoubleClick={() => setSplitRatio(50)}
              onKeyDown={(event) => {
                const decreaseKey = splitOrientation === 'columns' ? 'ArrowLeft' : 'ArrowUp';
                const increaseKey = splitOrientation === 'columns' ? 'ArrowRight' : 'ArrowDown';
                if (event.key === decreaseKey || event.key === increaseKey) {
                  event.preventDefault();
                  event.stopPropagation();
                  setSplitRatio((value) => clamp(value + (event.key === decreaseKey ? -5 : 5), 24, 76));
                } else if (event.key === 'Home') {
                  event.preventDefault();
                  event.stopPropagation();
                  setSplitRatio(24);
                } else if (event.key === 'End') {
                  event.preventDefault();
                  event.stopPropagation();
                  setSplitRatio(76);
                }
              }}
            >
              <span />
            </div>
          )}
          {threeMountPolicy.mount && (
            <div className={threeMountPolicy.exportOnly ? 'three-wrap hidden' : 'three-wrap'}>
              <SceneErrorBoundary resetKey={`${project.id}:${viewMode}:${viewSettings.template}:${resolvedActiveLevelId}:${zones.length}:${fixtures.length}:${walls.length}:${ceilings.length}`}>
                <ThreePreview
                  ref={threeRef}
                  onSceneReady={handleThreeSceneReady}
                  onSceneDisposed={handleThreeSceneDisposed}
                  readOnly={workspaceReadOnly}
                  interactionMode={interactionMode}
                  interactionModeTransitionTiming={interactionModeTransitionTiming}
                  project={project}
                  levels={levels}
                  verticalConnections={verticalConnections}
                  activeLevelId={resolvedActiveLevelId}
                  zones={liveThreeInputs ? zones : settledZones}
                  fixtures={fixtures}
                  fixtureTypes={fixtureTypes}
                  obstacles={liveThreeInputs ? obstacles : settledObstacles}
                  walls={liveThreeInputs ? walls : settledWalls}
                  openings={liveThreeInputs ? openings : settledOpenings}
                  ceilings={liveThreeInputs ? ceilings : settledCeilings}
                  materials={materials}
                  assets={assets}
                  viewSettings={viewSettings}
                  selection={selection}
                  validationFocus={validationFocus}
                  snapEnabled={snapEnabled}
                  snapStep={snapStep}
                  onToggleSnap={() => setSnapEnabled((value) => !value)}
                  onSelect={handleOwnedSceneSelect}
                  onBeginGesture={beginGesture}
                  onEndGesture={endGesture}
                  onUpdateZone={updateZoneTransient}
                  onUpdateFixture={updateFixtureTransient}
                  onUpdateObstacle={updateObstacleTransient}
                />
              </SceneErrorBoundary>
            </div>
          )}
        </section>
        {rightPanelOpen && !focusMode && <aside className="right-panel" aria-label="編集と検証" role={activeDrawer === 'right' ? 'dialog' : undefined} aria-modal={activeDrawer === 'right' || undefined} tabIndex={activeDrawer === 'right' ? -1 : undefined} inert={activeDrawer === 'left'}>
          {activeDrawer === 'right' && (
            <div className="drawer-dialog-header">
              <strong>{interactionMode === 'viewing' ? '情報と検証' : '編集と検証'}</strong>
              <button type="button" className="icon-tool" aria-label="編集パネルを閉じる" onClick={() => closeDrawer('right')}>×</button>
            </div>
          )}
          <nav
            className="tab-bar"
            role="tablist"
            aria-label="サイドパネル"
            onKeyDown={(event) => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
              event.preventDefault();
              event.stopPropagation();
              const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
              const current = Math.max(0, tabs.indexOf(document.activeElement as HTMLButtonElement));
              const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (current + (event.key === 'ArrowLeft' ? -1 : 1) + tabs.length) % tabs.length;
              tabs[next]?.focus();
              tabs[next]?.click();
            }}
          >
            <button type="button" role="tab" id="right-tab-edit" aria-controls="right-tabpanel" aria-selected={rightTab === 'edit'} tabIndex={rightTab === 'edit' ? 0 : -1} className={rightTab === 'edit' ? 'tab active' : 'tab'} onClick={() => setRightTab('edit')}>
              {interactionMode === 'viewing' ? '情報' : '編集'}
            </button>
            <button type="button" role="tab" id="right-tab-view" aria-controls="right-tabpanel" aria-selected={rightTab === 'view'} tabIndex={rightTab === 'view' ? 0 : -1} className={rightTab === 'view' ? 'tab active' : 'tab'} onClick={() => setRightTab('view')}>
              表示
            </button>
            <button type="button" role="tab" id="right-tab-metrics" aria-controls="right-tabpanel" aria-selected={rightTab === 'metrics'} tabIndex={rightTab === 'metrics' ? 0 : -1} className={rightTab === 'metrics' ? 'tab active' : 'tab'} onClick={() => setRightTab('metrics')}>
              指標
            </button>
            <button type="button" role="tab" id="right-tab-check" aria-controls="right-tabpanel" aria-selected={rightTab === 'check'} tabIndex={rightTab === 'check' ? 0 : -1} className={rightTab === 'check' ? 'tab active' : 'tab'} onClick={() => setRightTab('check')}>
              検証{errorCount > 0 && <span className="tab-badge">{errorCount}</span>}
            </button>
            <button type="button" role="tab" id="right-tab-export" aria-controls="right-tabpanel" aria-selected={rightTab === 'export'} tabIndex={rightTab === 'export' ? 0 : -1} className={rightTab === 'export' ? 'tab active' : 'tab'} onClick={() => setRightTab('export')}>
              出力
            </button>
          </nav>
          <div id="right-tabpanel" className="tab-body" role="tabpanel" aria-labelledby={`right-tab-${rightTab}`}>
            {rightTab === 'edit' && (
              <Inspector
                readOnly={workspaceReadOnly}
                readOnlyReason={topologyPending ? 'processing' : interactionMode === 'viewing' ? 'viewing' : 'level-lock'}
                zones={activeZones}
                fixtures={activeFixtures}
                obstacles={activeObstacles}
                walls={activeWalls}
                openings={activeOpenings}
                ceilings={activeCeilings}
                materials={materials}
                selection={selection}
                selectedCount={selections.length}
                onBulkAlign={handleBulkAlign}
                onBulkLock={handleBulkLock}
                onBulkDelete={handleBulkDelete}
                onUpdateZone={updateZoneCommit}
                onUpdateFixture={updateFixtureCommit}
                onUpdateObstacle={updateObstacleCommit}
                onUpdateWall={updateWallCommit}
                onUpdateOpening={updateOpeningCommit}
                onUpdateCeiling={updateCeilingCommit}
                onAddFixture={handleAddFixture}
                onAddAssetPreset={handleAddAssetPreset}
                onNativeFloorTrial={handleNativeFloorTrial}
                onNativeFloorMove={handleNativeFloorMove}
                onAddObstacle={handleAddObstacle}
                onAddWall={handleAddWall}
                onAddOpening={handleAddOpening}
                onAddCeiling={handleAddCeiling}
                onDuplicate={handleDuplicate}
                onDelete={handleDelete}
              />
            )}
            {rightTab === 'metrics' && designAnalysis && (
              <MetricsPanel
                project={project}
                zones={validationInput.zones}
                fixtures={validationInput.fixtures}
                analysis={designAnalysis}
                scope={scopedAnalysisInput.scope}
                onScopeChange={setAnalysisScopeMode}
              />
            )}
            {rightTab === 'view' && (
              <ViewPanel
                readOnly={interactionMode === 'viewing'}
                project={project}
                levels={levels}
                walls={activeWalls}
                openings={activeOpenings}
                verticalConnections={verticalConnections}
                activeLevelId={resolvedActiveLevelId}
                onActiveLevel={changeActiveLevel}
                assets={assets}
                underlays={activeUnderlays}
                settings={viewSettings}
                onUpdate={updateViewSettings}
                onUpdateProject={updateProject}
                onTemplate={handleViewTemplate}
                onImportAsset={handleImportAsset}
                modelImportDisabled={selectedFixtureIsReadOnly}
                selectedFixtureName={selectedFixture?.name}
                selectedFixtureAssetId={selectedFixtureAssetId}
                assetUsage={assetUsage}
                onAssignModelAsset={handleAssignModelAsset}
                onDeleteModelAsset={handleDeleteModelAsset}
                modelDeletionHold={"復元履歴を保全するため、GLB本体の削除は一時停止中。読み込み・割当は利用できます。"}
                onUpdateUnderlay={updateUnderlay}
                onDeleteUnderlay={removeUnderlay}
                onAddLevel={addLevel}
                onUpdateLevel={updateLevel}
                onAddVerticalConnection={addVerticalConnection}
                onUpdateVerticalConnection={updateVerticalConnection}
                onDeleteVerticalConnection={deleteVerticalConnection}
              />
            )}
            {rightTab === 'check' && (
              <ValidationPanel
                result={validation}
                pending={validationPending}
                scope={scopedAnalysisInput.scope}
                onScopeChange={setAnalysisScopeMode}
                activeIssueId={activeValidationIssueId}
                levelLabels={validationLevelLabels}
                onLocate={handleLocateValidationIssue}
                goldenRepair={goldenRepairMode && wholeBuildingRepairValidation ? {
                  mode: goldenRepairMode,
                  buildingScore: wholeBuildingRepairValidation.score,
                  disabled: interactionMode === 'viewing' || topologyPending,
                  onApply: handleApplyGoldenReference,
                } : undefined}
              />
            )}
            {rightTab === 'export' && (
              <ExportPanel readOnly={interactionMode === 'viewing'} document={documentValue} activeLevelId={resolvedActiveLevelId} validation={activeExportValidation} requestGlb={requestGlb} requestThreePng={requestThreePng} onImport={handleImport} />
            )}
          </div>
        </aside>}
      </main>
      <StorageRecoveryNotice recovery={nativeFloorStorageRecoveryHold()} conflict={nativeStorageConflictHold()} document={documentValue} inert={activeDrawer!==null}/>
      <footer className="status-bar" aria-live="polite" inert={activeDrawer !== null}>
        <span className="status-area">
          <span className="status-wide">{activeLevel?.name ?? '階'} · 区画 {totalArea.toFixed(1)}㎡ ／ ゾーン計 {zonedArea.toFixed(1)}㎡（{Math.round(zonedRatio * 100)}%）</span>
          <span className="status-compact">{activeLevel?.name ?? '階'} · {totalArea.toFixed(0)}㎡ · {Math.round(zonedRatio * 100)}%</span>
        </span>
        <span className="status-counts">ゾーン {activeZones.length} ・ 什器 {activeFixtures.length}{activeObstacles.length > 0 ? ` ・ 障害物 ${activeObstacles.length}` : ''}</span>
        <span className={validationPending ? 'score fair' : validation.score >= 80 ? 'score good' : validation.score >= 55 ? 'score fair' : 'score poor'}>
          {validationPending ? '検証更新中…' : `検証スコア ${validation.score}`} · {scopedAnalysisInput.scope.kind === 'active-level' ? (activeLevel?.name ?? '現在階') : '全館'}
        </span>
        <span className={`autosave-status${autosaveStatus === 'quota' || autosaveStatus === 'unavailable' ? ' error' : ' dim'}`}>{nativeStorageConflictHold().autosave||nativeFloorStorageRecoveryHold().autosave ? '自動保存: 保留' : autosaveStatus === 'pending' ? '自動保存: 保存中…' : autosaveStatus === 'saved' ? '自動保存: 保存済み' : autosaveStatus === 'quota' ? '自動保存失敗: 容量不足' : autosaveStatus === 'unavailable' ? '自動保存失敗: ストレージ利用不可' : '自動保存: 待機中'}</span>
        {focusMode && <span className="workspace-state">集中表示</span>}
        {topologyPending && <span className="workspace-state"><span className="status-wide">壁・開口を再構築中…</span><span className="status-compact">再構築中…</span></span>}
        {interactionMode === 'viewing' && <span className="workspace-state viewing"><span className="status-wide">閲覧モード · 高品質描画 · 編集保護</span><span className="status-compact">閲覧 · 保護</span></span>}
        {activeLevelLocked && <span className="workspace-state"><span className="status-wide">階ロック中 · 解除まで編集不可</span><span className="status-compact">階ロック</span></span>}
      </footer>
    </div>
    {appDialog.portal}
    </>
  );
}

async function precomputeZoneArchitectureTopologies2D(
  executor: PlanTopology2DAsyncExecutor,
  project: StoreProject,
  zones: readonly Zone[],
  levelIds: readonly string[],
): Promise<ReadonlyMap<string, PlanTopology2D>> {
  const topologies = new Map<string, PlanTopology2D>();
  for (const levelId of [...new Set(levelIds)].sort()) {
    const levelZones = zones.filter((zone) => zone.levelId === levelId);
    if (!zoneArchitectureNeedsPlanTopology2D(project, levelZones)) continue;
    const request = buildZoneArchitectureTopologyRequest2D(project, levelZones);
    // The executor is intentionally latest-only; levels and baseline are awaited serially.
    const result = await executor.computeLatest(request.zones, request.options);
    topologies.set(levelId, result.topology);
  }
  return topologies;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function readInteractionMode(): InteractionMode {
  if (typeof window === 'undefined') return 'editing';
  try {
    return window.sessionStorage.getItem('floorplan.interaction-mode') === 'viewing' ? 'viewing' : 'editing';
  } catch {
    return 'editing';
  }
}

function clampVerticalPoint(point: VerticalConnection['from'], project: StoreProject): VerticalConnection['from'] {
  return {
    x: round2(clamp(Number.isFinite(point.x) ? point.x : 0, 0, project.frontage)),
    y: round2(clamp(Number.isFinite(point.y) ? point.y : 0, 0, project.depth)),
  };
}

function historyStateFromDocument(doc: FloorplanDocument): HistoryState {
  return {
    project: doc.project,
    levels: doc.levels,
    verticalConnections: doc.verticalConnections,
    zones: doc.zones,
    walls: doc.walls,
    openings: doc.openings,
    ceilings: doc.ceilings,
    fixtures: doc.fixtures,
    fixtureTypes: doc.fixtureTypes,
    obstacles: doc.obstacles,
    materials: doc.materials,
    assets: doc.assets,
    underlays: doc.underlays,
    viewSettings: doc.viewSettings,
  };
}

function documentExtras(state: HistoryState) {
  return {
    levels: state.levels,
    verticalConnections: state.verticalConnections,
    walls: state.walls,
    openings: state.openings,
    ceilings: state.ceilings,
    fixtureTypes: state.fixtureTypes,
    materials: state.materials,
    assets: state.assets,
    underlays: state.underlays,
    viewSettings: state.viewSettings,
  };
}
