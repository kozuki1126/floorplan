import { DimensionReferenceAppDialog, type DimensionReferenceAppSession } from './components/DimensionReferenceAppDialog';
import { TenantFrontageReference } from './components/TenantFrontageReference';
import {deriveTenantFrontageGeometry} from './lib/tenantFrontageGeometry';
import {VentilationMountReferencePanel} from './components/VentilationMountReferencePanel';
import {VentilationMountAuthoring} from './components/VentilationMountAuthoring';
import {prepareVentilationAuthoringSave,type VentilationAuthoringState,type VentilationAuthoringSession,type VentilationAuthoringHost,type VentilationAuthoringIssue} from './lib/ventilationMountAuthoringV1';
import type {GvfrMountTarget,GvfrReferenceIssue} from './lib/gvfrMountReferenceV1';
import {TenantFrontageAuthoring} from './components/TenantFrontageAuthoring';
import {prepareTenantFrontageAuthoringSave,type FrontageAuthoringSession,type FrontageAuthoringState,type AuthoringIssue} from './lib/tenantFrontageAuthoring';
import {TenantContextAuthoring} from './components/TenantContextAuthoring';
import {TenantConstraintAuditPanel} from './components/TenantConstraintAuditPanel';
import {TenantWallWorkReferenceDownload} from './components/TenantWallWorkReferenceDownload';
import {TenantShellDimensionReadout} from './components/TenantShellDimensionReadout';
import {RegisteredWallDesignReferenceDownload} from './components/RegisteredWallDesignReferenceDownload';
import {TenantServiceReferencePanel} from './components/TenantServiceReferencePanel';
import {TenantExhaustHandoffAuthoring} from './components/TenantExhaustHandoffAuthoring';
import {TenantHeightLimitAuthoring,type TenantHeightLimitSaveCallback,type TenantHeightLimitSaveResult} from './components/TenantHeightLimitAuthoring';
import {prepareTenantHeightLimitCommit,type TenantHeightLimitSession,type TenantHeightLimitDraft} from './lib/tenantHeightLimitAuthoringV1';
import type {TenantHeightLimitV1,TenantFixedReferenceV1} from './types';
import {TenantFixedReferenceAuthoring,type TenantFixedReferenceSaveCallback,type TenantFixedReferenceSaveResult} from './components/TenantFixedReferenceAuthoring';
import {prepareTenantFixedReferenceCommit,type TenantFixedReferenceSession,type TenantFixedReferenceDraft} from './lib/tenantFixedReferenceAuthoringV1';
import {prepareTenantExhaustHandoffCommit,type TenantExhaustHandoffSession,type TenantExhaustHandoffDraft,type TenantExhaustHandoffSaveResult,type TenantExhaustHandoffSaveCallback} from './lib/tenantExhaustHandoffAuthoringV1';
import type {TenantUtilityHandoffV1} from './types';
import {prepareTenantServiceReferenceCommitV1,type TenantServiceReferenceSaveCallbackV1,type TenantServiceReferenceSaveResultV1} from './lib/tenantServiceReferenceCommitV1';
import type {TenantServiceReferenceAuthoringStateV1,TenantServiceReferenceAuthoringSessionV1} from './lib/tenantServiceReferenceAuthoringV1';
import type {TenantServiceReferenceLinkV1} from './lib/tenantServiceReferenceCoordinationV1';
import {prepareTenantContextAuthoringSave,type TenantContextAuthoringSession,type TenantContextAuthoringState,type TenantContextAuthoringIssue,type TenantContextAuthoringImpact} from './lib/tenantContextAuthoringV1';
import { TenantContextPanel, type TenantContextDisplay } from './components/TenantContextReference';
import { TenantEntranceRevealDetailDownload } from './components/TenantEntranceRevealDetailDownload';
import { PlanningReservationPanel, type PlanningReservationDisplay } from './components/PlanningReservationReference';
import type {NkbPlacementTrialControls} from './components/NkbPlacementTrialPanel';
import type {CheckoutPlacementPreviewControls} from './components/CheckoutPlacementPreviewPanel';
import {checkoutPlacementTrial,CHECKOUT_TRIAL_ROTATIONS,type CheckoutPlacementTrial,type CheckoutTrialRotation,type CheckoutTrialRequest} from './lib/checkoutPlacementTrial';
import {checkoutReservationComparison} from './lib/checkoutReservationComparison';
import type {Sar350PlacementPreviewControls} from './components/Sar350PlacementPreviewPanel';
import {sar350PlacementTrial,SAR350_TRIAL_ROTATIONS,type Sar350PlacementTrial,type Sar350TrialRotation,type Sar350TrialRequest} from './lib/sar350PlacementTrial';
import {bl008ChilledReservationComparison} from './lib/bl008ChilledReservationComparison';
import {nkb120PlacementTrial,NKB_TRIAL_ROTATIONS,type Nkb120PlacementTrial,type NkbTrialRotation,type NkbTrialRequest} from './lib/nkb120PlacementTrial';
import {nkbTrialAuthoringDocument,prepareNkbTrialCommit} from './lib/nkb120PlacementTransaction';
import { planningReferenceStatus } from './lib/planningReservationReference';
import { startTransition, useCallback, useEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import type { LengthInputUnit } from './lib/units';
import { previewFloorReferenceAlignment, referenceAlignmentWarningMessage, referenceAlignmentStillCurrent, referenceAlignmentSameWarning, type ReferenceAlignmentOwnership, type ReferenceAlignmentPreview } from './lib/referenceAlignmentPreview';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { Editor2D } from './components/Editor2DFloorPointPilot';
import { ThreePreview } from './components/ThreePreview';
import { admitGeometryReference, geometryReferenceContextBlock, GEOMETRY_REFERENCE_PILOT_IDS } from './lib/fixtureGeometryInspection';
import { Inspector, resolveInspectorSupportFixture } from './components/InspectorFloorPointPilot';
import { CheckoutSupportReferenceSession } from './components/CheckoutSupportReferenceSession';
import { KzOptionalShelfReferenceSession } from './components/KzOptionalShelfReferenceSession';
import { ValidationPanel } from './components/ValidationPanel';
import { ExportPanel } from './components/ExportPanel';
import { MetricsPanel } from './components/MetricsPanel';
import { ViewPanel } from './components/ViewPanel';
import { WalkthroughSidecarPanel } from './components/WalkthroughSidecarPanel';
import { useWalkthroughSidecarAppSession } from './lib/useWalkthroughSidecarAppSession';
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
import { loadSnapshots, makeDocument, parseDocument, saveAutosave, saveSnapshots, createInitialDocument, createInitialDocumentRepairProposal, readProtectedCeilingMountRecovery, hasAnyProtectedCeilingMountRecord } from './lib/storage';
import { CEILING_MOUNT_UNSUPPORTED_MESSAGE, rawContainsUnsupportedCeilingMount } from './lib/ceilingMountIngressProtection';
import { ProtectedCeilingMountRecoveryPanel, downloadProtectedCeilingMountRecord } from './components/ProtectedCeilingMountRecoveryPanel';
import { projectCommitKeyForFacadeAccentV1 } from './lib/facadeAccentTintV1';
import { inspectInitialLayoutRepairEligibility } from './lib/initialLayout';
import { isDefaultEmptyProjectIdentityDraft } from './lib/projectIdentityDraft';
import { useValidation } from './lib/useValidation';
import { analyzeDesign, scopeAnalysisInput } from './lib/analysis';
import { clamp, fixturePolygon, pointInPolygon, polygonIntersectionArea, projectFootprintRegions, shellArea, shellPolygon, zoneArea, zonePolygon } from './lib/geometry';
import { deleteAssetBlob, getAssetBlob, putAssetBlob } from './lib/assetStore';
import {
  assignModelAssetToFixture,
  collectFixtureTypeReferences,
  countAssetReferences,
  garbageCollectOrphanFixtureTypes,
  purgeAssetMetadata,
} from './lib/assetLibrary';
import { validateAndStoreAssetFile } from './lib/assetValidation';
import { builtinAssetForPreset, builtinManifestForPreset, isBuiltinAssetStorageKey } from './lib/builtinAssets';
import { inspectLateralShowcaseUpgrade, planLateralShowcaseUpgrade } from './lib/lateralShowcaseUpgrade';
import { inspectNocriaUpgrade, planNocriaUpgrade } from './lib/nocriaUpgrade';
import { inspectFixtureModelReference } from './lib/fixtureModelStatus';
import { authenticateVerifiedNativeAsset, hasVerifiedNativeAssetByteLength, type VerifiedNativeAsset } from './lib/verifiedImportRegistry';
import { fixtureHeight, fixturePlacementMode, applyFixturePatch, detachChildren, hasGroundedGeometricSupport, isBkw62kOpenReference, isGk2509s3Reference, isJtsb116lhReference, isYh650Reference, hasValidWallFixtureHost, isSupportFixture, isSurfacePlaceable, normalizeFixtureWallHosts, planWallFixturePlacement, preciseFixtureNudge, type FloorFixtureReferenceDatum, planSurfaceFixtureEdgeAlignment, type SurfaceAlignMode, planSurfaceFixtureSideDuplicate, type SurfaceDuplicateSide, planSurfaceFixtureCenterTransfer, planSurfaceFixtureInPlaceRotation, planPreciseSurfaceFixtureInPlaceRotation, planSupportedFixtureRotationGesture, planSurfaceFixtureLocalNudge, fixtureSupportPlane, placeFixtureOnSupport } from './lib/fixturePlacement';
import { findFreeFixturePlacement, planExactFloorFixtureCenter, planExactFloorFixtureHeading, planStrictFloorFixtureWallGap, planStrictFloorFixturePeerGap, planStrictFloorFixtureDuplicate, planStrictFloorFixtureRepeatedDuplicate, type FloorPeerGapSide, planExactFloorFixtureProjectedCorner, type FloorCoordinateTarget, planPreciseFloorFixtureHeading, planPreciseSupportAssemblyHeading, planExactSupportAssemblyHeading, planExactSupportAssemblyCenter, type FixturePlacementContext, type FixturePlacementResult } from './lib/fixtureAutoPlacement';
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
  CgGlbExportOptions,
  EntitySelection,
  Fixture,
  FixtureKind,
  FixturePlacementMode,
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


import {beginFloorPointPlacement,previewFloorPointPlacement,prepareFloorPointConfirmation,inspectCatalogPresetPlacementPresence,nextFloorPointQuarterTurn,type FloorPointTicks,type FloorPointQuarterTurn} from './lib/floorPointPlacementIntentV1';
import {walkthroughSourceCanonicalV1 as floorPointCanonical} from './lib/walkthroughPlanV1';
import {floorPointNudgeTarget,type FloorPointNudgeDirection,type FloorPointNudgeStep} from './lib/floorPointNudgeIntentV1';
import {floorPointDraftMayCommit,type FloorPointPilotCanvasSession,type FloorPointPreview} from './components/FloorPointPlacementPilotControls';
type FloorPointLease=Extract<ReturnType<typeof beginFloorPointPlacement>,{ok:true}>['lease'];
type FloorPointShown=Extract<FloorPointPreview,{ok:true}>;
type FloorPointDraft={owner:AppHistory;lease:FloorPointLease;levelGeneration:number;modeGeneration:number;replacement:number;point:FloorPointTicks|null;result:FloorPointPreview|null;chosen:boolean;rotation:FloorPointQuarterTurn;numericDirty:boolean};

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
  // Ephemeral UI transaction receipt. Not part of present/past/future or document serialization.
  tenantServiceReferenceReceipt?: {requestId:number;result:TenantServiceReferenceSaveResultV1};
  nkbTrialReceipt?: {requestId:number;ok:boolean;fixtureId?:string};
  exhaustHandoffReceipt?: {requestId:number;result:TenantExhaustHandoffSaveResult};
  heightLimitReceipt?: {requestId:number;result:TenantHeightLimitSaveResult};
  fixedReferenceReceipt?: {requestId:number;result:TenantFixedReferenceSaveResult};
  floorPointPilotReceipt?:{requestId:number;ok:boolean;fixtureId?:string};
}

type HistoryAction =
  | {type:'commitFloorPointPilot';requestId:number;expectedHistory:AppHistory;epoch:number;lease:FloorPointLease;shown:FloorPointShown;fixtureId:string}
  | { type: 'commit'; next: HistoryState; key?: string }
  | {type:'commitNkbPlacementTrial';requestId:number;expectedHistory:AppHistory;issuedUpdatedAt:string;request:NkbTrialRequest;preview:Nkb120PlacementTrial;fixtureId:string}
  | {type:'commitTenantExhaustHandoff';requestId:number;expectedHistory:AppHistory;activeLevelId:string;readOnly:boolean;session:TenantExhaustHandoffSession;rawDraft:TenantExhaustHandoffDraft;checkedHandoff:TenantUtilityHandoffV1}
  | {type:'commitTenantHeightLimit';requestId:number;expectedHistory:AppHistory;activeLevelId:string;readOnly:boolean;session:TenantHeightLimitSession;rawDraft:TenantHeightLimitDraft;checkedReference:TenantHeightLimitV1}
  | {type:'commitTenantFixedReference';requestId:number;expectedHistory:AppHistory;activeLevelId:string;readOnly:boolean;session:TenantFixedReferenceSession;rawDraft:TenantFixedReferenceDraft;checkedReference:TenantFixedReferenceV1}
  | { type:'commitTenantServiceReference';requestId:number;expected:HistoryState;activeLevelId:string;readOnly:boolean;
      session:TenantServiceReferenceAuthoringSessionV1;rawDraft:TenantServiceReferenceLinkV1;checkedLink:TenantServiceReferenceLinkV1 }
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

function normalizeHistoryWallHosts(state: HistoryState): HistoryState {
  const fixtures=normalizeFixtureWallHosts(state.fixtures,state.walls,state.levels,state.ceilings,state.openings);
  return fixtures===state.fixtures?state:{...state,fixtures};
}

function serviceReferenceState(current:HistoryState,activeLevelId:string,readOnly:boolean):TenantServiceReferenceAuthoringStateV1{
  return {scene:{projectId:current.project.id,context:current.project.tenantContext,activeLevelId,levels:current.levels,
    walls:current.walls,openings:current.openings,ceilings:current.ceilings,
    ventilationMountReferences:current.project.ventilationMountReferencesV1,airReturnHandoffs:current.project.tenantAirReturnHandoffReferencesV1},
    links:current.project.tenantServiceReferenceLinksV1,readOnly};
}

export function historyReducer(state: AppHistory, action: HistoryAction): AppHistory {
  if(action.type==='commitFloorPointPilot'){
    const reject=()=>({...state,floorPointPilotReceipt:{requestId:action.requestId,ok:false}});
    if(state!==action.expectedHistory||action.lease.epoch!==action.epoch)return reject();
    const current=state.present;
    if(current.levels.filter(l=>l.id===action.lease.levelId&&!l.locked).length!==1)return reject();
    let currentDoc:FloorplanDocument;
    try{currentDoc=makeDocument(current.project,current.zones,current.fixtures,current.obstacles,documentExtras(current));}catch{return reject();}
    if(floorPointCanonical(currentDoc)!==action.lease.canonical)return reject();
    const planned=prepareFloorPointConfirmation(action.lease,action.lease.document,action.epoch,action.shown,action.fixtureId);
    if(!planned.ok)return reject();
    const fixture=planned.fixture,manifest=builtinManifestForPreset(action.lease.presetId),asset=builtinAssetForPreset(action.lease.presetId);
    if(!manifest||!asset||manifest.sha256!==planned.expectedMetadata.nearSha||asset.id!==planned.expectedMetadata.assetId||verifiedNativeFixtureMismatch(manifest,fixture))return reject();
    const type=fixtureTypeFromFixture(fixture);
    const link=decideBuiltinPresetAttachment(asset,fixture,current.fixtures,current.assets);
    if(link.status!=='linked'||link.assetModelId!==asset.id)return reject();
    fixture.fixtureTypeId=type.id;type.assetModelId=link.assetModelId;
    const next={...current,fixtures:[...current.fixtures,fixture],fixtureTypes:[...current.fixtureTypes,type],assets:link.assets};
    const committed=historyReducer(state,{type:'commit',next});
    if(committed===state||JSON.stringify(committed.present)!==JSON.stringify(next)||committed.past.at(-1)!==current||committed.future.length)return reject();
    return {...committed,floorPointPilotReceipt:{requestId:action.requestId,ok:true,fixtureId:fixture.id}};
  }

  if(action.type==='commitTenantFixedReference'){
    const receipt=(result:TenantFixedReferenceSaveResult)=>({requestId:action.requestId,result});
    // Full history CAS: even a queued Undo/Redo to the same present invalidates the old lease.
    if(state!==action.expectedHistory)return {...state,fixedReferenceReceipt:receipt({ok:false,issue:'stale-session'})};
    const current=state.present;
    const checked=prepareTenantFixedReferenceCommit({source:current,activeLevelId:action.activeLevelId,readOnly:action.readOnly},
      action.session,action.rawDraft,action.checkedReference);
    if(!checked.ok)return {...state,fixedReferenceReceipt:receipt(checked)};
    const project={...current.project,...checked.projectPatch};
    if(projectArchitectureGeometrySignature(current.project)!==projectArchitectureGeometrySignature(project))
      return {...state,fixedReferenceReceipt:receipt({ok:false,issue:'stale-session'})};
    // Metadata-only facility source reference. One keyless history step, no host/topology normalization.
    return {past:[...state.past,current].slice(-HISTORY_LIMIT),present:{...current,project},future:[],lastKey:null,lastTime:0,
      ...(state.nkbTrialReceipt?{nkbTrialReceipt:state.nkbTrialReceipt}:{}),
      ...(state.tenantServiceReferenceReceipt?{tenantServiceReferenceReceipt:state.tenantServiceReferenceReceipt}:{}),
      ...(state.exhaustHandoffReceipt?{exhaustHandoffReceipt:state.exhaustHandoffReceipt}:{}),
      ...(state.heightLimitReceipt?{heightLimitReceipt:state.heightLimitReceipt}:{}),
      fixedReferenceReceipt:receipt({ok:true,referenceId:checked.reference.id})};
  }
  if(action.type==='commitTenantHeightLimit'){
    const receipt=(result:TenantHeightLimitSaveResult)=>({requestId:action.requestId,result});
    // Full history CAS: even a queued Undo/Redo to the same present invalidates the old lease.
    if(state!==action.expectedHistory)return {...state,heightLimitReceipt:receipt({ok:false,issue:'stale-session'})};
    const current=state.present;
    const checked=prepareTenantHeightLimitCommit({source:current,activeLevelId:action.activeLevelId,readOnly:action.readOnly},
      action.session,action.rawDraft,action.checkedReference);
    if(!checked.ok)return {...state,heightLimitReceipt:receipt(checked)};
    const project={...current.project,...checked.projectPatch};
    if(projectArchitectureGeometrySignature(current.project)!==projectArchitectureGeometrySignature(project))
      return {...state,heightLimitReceipt:receipt({ok:false,issue:'stale-session'})};
    // Metadata-only facility source reference. One keyless history step, no host/topology normalization.
    return {past:[...state.past,current].slice(-HISTORY_LIMIT),present:{...current,project},future:[],lastKey:null,lastTime:0,
      ...(state.nkbTrialReceipt?{nkbTrialReceipt:state.nkbTrialReceipt}:{}),
      ...(state.tenantServiceReferenceReceipt?{tenantServiceReferenceReceipt:state.tenantServiceReferenceReceipt}:{}),
      ...(state.exhaustHandoffReceipt?{exhaustHandoffReceipt:state.exhaustHandoffReceipt}:{}),
      ...(state.fixedReferenceReceipt?{fixedReferenceReceipt:state.fixedReferenceReceipt}:{}),
      heightLimitReceipt:receipt({ok:true,referenceId:checked.reference.id})};
  }
  if(action.type==='commitTenantExhaustHandoff'){
    const receipt=(result:TenantExhaustHandoffSaveResult)=>({requestId:action.requestId,result});
    // Full history CAS also rejects a queued Undo/Redo that restores the same present object.
    if(state!==action.expectedHistory)return {...state,exhaustHandoffReceipt:receipt({ok:false,issue:'stale-session'})};
    const current=state.present;
    const checked=prepareTenantExhaustHandoffCommit({source:current,activeLevelId:action.activeLevelId,readOnly:action.readOnly},
      action.session,action.rawDraft,action.checkedHandoff);
    if(!checked.ok)return {...state,exhaustHandoffReceipt:receipt(checked)};
    const project={...current.project,...checked.projectPatch};
    if(projectArchitectureGeometrySignature(current.project)!==projectArchitectureGeometrySignature(project))
      return {...state,exhaustHandoffReceipt:receipt({ok:false,issue:'stale-session'})};
    // Existing facility metadata only. One noncoalesced step; no host normalization or topology.
    return {past:[...state.past,current].slice(-HISTORY_LIMIT),present:{...current,project},future:[],lastKey:null,lastTime:0,
      ...(state.nkbTrialReceipt?{nkbTrialReceipt:state.nkbTrialReceipt}:{}),
      ...(state.tenantServiceReferenceReceipt?{tenantServiceReferenceReceipt:state.tenantServiceReferenceReceipt}:{}),
      ...(state.heightLimitReceipt?{heightLimitReceipt:state.heightLimitReceipt}:{}),
      ...(state.fixedReferenceReceipt?{fixedReferenceReceipt:state.fixedReferenceReceipt}:{}),
      exhaustHandoffReceipt:receipt({ok:true,handoffId:checked.handoff.id})};
  }
  if(action.type==='commitNkbPlacementTrial'){
    const receipt=(ok:boolean)=>({requestId:action.requestId,ok,...(ok?{fixtureId:action.fixtureId}:{})});
    if(state!==action.expectedHistory)return {...state,nkbTrialReceipt:receipt(false)};
    const current=state.present;
    const prepared=prepareNkbTrialCommit(nkbTrialAuthoringDocument(current,action.issuedUpdatedAt),action.request,action.preview,action.fixtureId);
    if(!prepared.ok)return {...state,nkbTrialReceipt:receipt(false)};
    const proposed={...current,...prepared.patch};
    // Ordinary, keyless history step. Never relax locked-level or wall-host checks.
    const next=historyReducerCore(state,{type:'commit',next:proposed});
    // If normalization/protection changed any old source or the precise proposed instance,
    // reject entirely rather than silently accept a different position or data.
    if(next===state||JSON.stringify(next.present)!==JSON.stringify(proposed))return {...state,nkbTrialReceipt:receipt(false)};
    return {...next,...(state.tenantServiceReferenceReceipt?{tenantServiceReferenceReceipt:state.tenantServiceReferenceReceipt}:{}),...(state.exhaustHandoffReceipt?{exhaustHandoffReceipt:state.exhaustHandoffReceipt}:{}),...(state.heightLimitReceipt?{heightLimitReceipt:state.heightLimitReceipt}:{}),...(state.fixedReferenceReceipt?{fixedReferenceReceipt:state.fixedReferenceReceipt}:{}),nkbTrialReceipt:receipt(true)};
  }
  if(action.type==='commitTenantServiceReference'){
    const receipt=(result:TenantServiceReferenceSaveResultV1)=>({requestId:action.requestId,result});
    // CAS against the last committed document object: another queued history
    // action must not be overwritten by a stale full-state spread.
    if(state.present!==action.expected)return {...state,tenantServiceReferenceReceipt:receipt({ok:false,issue:'stale-session'})};
    const current=state.present;
    const checked=prepareTenantServiceReferenceCommitV1(current.project,serviceReferenceState(current,action.activeLevelId,action.readOnly),
      action.session,action.rawDraft,action.checkedLink);
    if(!checked.ok)return {...state,tenantServiceReferenceReceipt:receipt(checked)};
    const project={...current.project,...checked.projectPatch};
    if(projectArchitectureGeometrySignature(current.project)!==projectArchitectureGeometrySignature(project))
      return {...state,tenantServiceReferenceReceipt:receipt({ok:false,issue:'stale-session'})};
    // Metadata-only: never invoke fixture host normalization or topology regeneration.
    // One keyless immutable history step, same history limit/redo reset as ordinary commit.
    return {past:[...state.past,current].slice(-HISTORY_LIMIT),present:{...current,project},future:[],lastKey:null,lastTime:0,
      ...(state.nkbTrialReceipt?{nkbTrialReceipt:state.nkbTrialReceipt}:{}),...(state.exhaustHandoffReceipt?{exhaustHandoffReceipt:state.exhaustHandoffReceipt}:{}),...(state.heightLimitReceipt?{heightLimitReceipt:state.heightLimitReceipt}:{}),...(state.fixedReferenceReceipt?{fixedReferenceReceipt:state.fixedReferenceReceipt}:{}),tenantServiceReferenceReceipt:receipt({ok:true,linkId:checked.link.id})};
  }
  const next=historyReducerCore(state,action);
  // Keep a pending receipt across batched unrelated actions until the mounted
  // effect can settle it. It stays outside every serialized HistoryState.
  const withService=state.tenantServiceReferenceReceipt&&next!==state&&next.tenantServiceReferenceReceipt!==state.tenantServiceReferenceReceipt
    ?{...next,tenantServiceReferenceReceipt:state.tenantServiceReferenceReceipt}:next;
  const withNkb=state.nkbTrialReceipt&&withService!==state&&withService.nkbTrialReceipt!==state.nkbTrialReceipt?{...withService,nkbTrialReceipt:state.nkbTrialReceipt}:withService;
  const withExhaust=state.exhaustHandoffReceipt&&withNkb!==state&&withNkb.exhaustHandoffReceipt!==state.exhaustHandoffReceipt?{...withNkb,exhaustHandoffReceipt:state.exhaustHandoffReceipt}:withNkb;
  const withHeight=state.heightLimitReceipt&&withExhaust!==state&&withExhaust.heightLimitReceipt!==state.heightLimitReceipt?{...withExhaust,heightLimitReceipt:state.heightLimitReceipt}:withExhaust;
  return state.fixedReferenceReceipt&&withHeight!==state&&withHeight.fixedReferenceReceipt!==state.fixedReferenceReceipt?{...withHeight,fixedReferenceReceipt:state.fixedReferenceReceipt}:withHeight;
}

function historyReducerCore(state:AppHistory,action:Exclude<HistoryAction,{type:'commitFloorPointPilot'|'commitTenantServiceReference'|'commitNkbPlacementTrial'|'commitTenantExhaustHandoff'|'commitTenantHeightLimit'|'commitTenantFixedReference'}>):AppHistory{
  switch (action.type) {
    case 'commit': {
      const next = normalizeHistoryWallHosts(protectLockedLevelEdits(state.present, action.next));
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
      const next = normalizeHistoryWallHosts(protectLockedLevelEdits(state.present, action.next));
      return next === state.present ? state : { ...state, present: next };
    }
    case 'commitFrom': {
      const next = normalizeHistoryWallHosts(protectLockedLevelEdits(action.base, action.next));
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
      return {
        past: [...state.past, state.present].slice(-HISTORY_LIMIT),
        present: action.next,
        future: [],
        lastKey: null,
        lastTime: 0,
      };
    // JSON importだけが使う、ロックを含むドキュメント全体の明示的な置換経路。
    case 'reset':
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

/** An open Inspector envelope disclosure owns Escape only for the real
 * event target within the active right drawer. Never delegate other details,
 * closed disclosures, the left drawer or the existing Tab focus trap. */
export function inspectorEnvelopeOwnsDrawerEscape(
  drawer: 'left' | 'right',
  key: string,
  panel: Pick<Element, 'contains'>,
  target: Element | null,
): boolean {
  if (drawer !== 'right' || key !== 'Escape' || !target || !panel.contains(target)) return false;
  const disclosure = target.closest('details.fixture-envelope-disclosure[open]');
  return disclosure !== null && panel.contains(disclosure);
}

/** Only the exact opened precision-duplicate summary owns Escape. Its local
 * handler closes the disclosure; inputs, closed/unrelated details and other
 * drawer targets retain the existing parent Escape behavior. */
export function inspectorPrecisionDuplicateOwnsDrawerEscape(
  drawer: 'left' | 'right',
  key: string,
  panel: Pick<Element, 'contains'>,
  target: Element | null,
): boolean {
  if (drawer !== 'right' || key !== 'Escape' || !target || !panel.contains(target)) return false;
  const disclosure = target.closest('details[data-role="selected-fixture-precision-duplicate"][open]');
  return disclosure !== null && panel.contains(disclosure) && disclosure.querySelector(':scope > summary') === target;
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

export function verifiedNativeFixtureMismatch(asset: VerifiedNativeAsset, fixture: Fixture): string | null {
  const expected = asset.dimensionsMm;
  const actual = { width: fixture.width * 1000, depth: fixture.depth * 1000, height: fixtureHeight(fixture) * 1000 };
  const mode = fixturePlacementMode(fixture);
  const near = (a: number, b: number) => Number.isFinite(a) && Math.abs(a-b)<=1+1e-9;
  if(mode===asset.placementMode && near(actual.width,expected.width) && near(actual.depth,expected.depth) && near(actual.height,expected.height))return null;
  return `実寸GLBと選択什器の寸法または設置方式が一致しません。GLB: ${expected.width}×${expected.depth}×${expected.height} mm / ${asset.placementMode}、什器: ${Math.round(actual.width)}×${Math.round(actual.depth)}×${Math.round(actual.height)} mm / ${mode}。既存の什器は変更していません。対応するプリセットを選択してください。`;
}

export function verifiedNativePlacementMismatch(asset: VerifiedNativeAsset, fixture: Fixture, fixtures: Fixture[]): string | null {
  const mismatch = verifiedNativeFixtureMismatch(asset, fixture);
  if (mismatch || asset.placementMode !== 'surface') return mismatch;
  const unsupported = '卓上実寸GLBには同階の有効な支持面が必要です。対応プリセットを作業台等へ正しく配置してから読み込んでください。図面上の支持形状を確認する条件であり、メーカーの施工条件・耐荷重・安全性は認証していません。';
  return hasGroundedGeometricSupport(fixture, fixtures) ? null : unsupported;
}

export function decideBuiltinPresetAttachment(builtin: AssetModel|null, fixture: Fixture, fixtures: Fixture[], assets: AssetModel[]): { status:'none'|'linked'|'unsupported'|'conflict'; assets:AssetModel[]; assetModelId?:string } {
  if(!builtin)return {status:'none',assets};
  if(fixturePlacementMode(fixture)==='surface'&&!hasGroundedGeometricSupport(fixture,[...fixtures,fixture]))return {status:'unsupported',assets};
  const conflict=assets.some(item=>(item.id===builtin.id||item.storageKey===builtin.storageKey)&&(item.id!==builtin.id||item.storageKey!==builtin.storageKey||item.mimeType!==builtin.mimeType||item.byteLength!==builtin.byteLength));
  if(conflict)return {status:'conflict',assets};
  return {status:'linked',assets:assets.some(item=>item.id===builtin.id)?assets:[...assets,builtin],assetModelId:builtin.id};
}

/** Place one new surface fixture on the explicitly chosen support, preserving actual dimensions.
 * Search only that support's plane and avoid existing siblings. This proves geometric fit, not
 * load, operating clearance or manufacturer installation conditions. */
export function planSurfaceFixtureOnSupport(fixture: Fixture, support: Fixture, fixtures: Fixture[]): Fixture | undefined {
  if (!isSurfacePlaceable(fixture) || !isSupportFixture(support) || fixture.levelId !== support.levelId) return undefined;
  const placed = placeFixtureOnSupport(fixture, support);
  if (placed.supportFixtureId !== support.id) return undefined;
  const centered = {...fixture,...placed};
  const siblings = fixtures.filter(item => item.id !== fixture.id && item.levelId === support.levelId
    && item.supportFixtureId === support.id && item.phase !== 'demolish' && isSurfacePlaceable(item))
    .map(fixturePolygon);
  const angle = support.rotation * Math.PI / 180;
  const exactDeck=fixtureSupportPlane(support)?.strict;
  const round = (value:number) => exactDeck?value:Math.round(value*1000)/1000;
  const accept = (dx:number,dy:number): Fixture | undefined => {
    const candidate = {...centered,x:round(centered.x + dx*Math.cos(angle)-dy*Math.sin(angle)),
      y:round(centered.y + dx*Math.sin(angle)+dy*Math.cos(angle))};
    if (!hasGroundedGeometricSupport(candidate,[...fixtures.filter(item=>item.id!==candidate.id),candidate])) return undefined;
    const polygon=fixturePolygon(candidate);
    return siblings.every(other=>polygonIntersectionArea(polygon,other)<=1e-5) ? candidate : undefined;
  };
  const centerFit=accept(0,0);
  if(centerFit)return centerFit;
  const step=.05;
  const maxRing=Math.min(40,Math.ceil(Math.max(support.width,support.depth)/step));
  let checked=0;
  for(let ring=1;ring<=maxRing && checked<1600;ring++){
    const offsets: [number,number][]=[];
    for(let i=-ring;i<=ring;i++)for(let j=-ring;j<=ring;j++)
      if(Math.max(Math.abs(i),Math.abs(j))===ring)offsets.push([i,j]);
    offsets.sort((a,b)=>a[0]*a[0]+a[1]*a[1]-b[0]*b[0]-b[1]*b[1] || a[1]-b[1] || a[0]-b[0]);
    for(const [i,j] of offsets){
      if(++checked>1600)break;
      const candidate=accept(i*step,j*step);
      if(candidate)return candidate;
    }
  }
  return undefined;
}

export type SurfaceSupportChange = {ok:true; changed:boolean; fixtures:Fixture[]} | {ok:false};
/** Authored support change or explicit same-support re-placement. The pure planning phase never
 * drops a failed child onto the floor and never changes its model, type or physical dimensions. */
export function planExistingSurfaceSupportChange(fixtures: Fixture[], childId: string, targetId: string | null, levelId: string): SurfaceSupportChange {
  const child=fixtures.find(item=>item.id===childId&&item.levelId===levelId);
  if(!child||child.locked||child.phase==='demolish'||!isSurfacePlaceable(child))return {ok:false};
  if(targetId===null){
    if(!child.supportFixtureId)return {ok:true,changed:false,fixtures};
    return {ok:true,changed:true,fixtures:applyFixturePatch(fixtures,child.id,{supportFixtureId:undefined},levelId)};
  }
  const target=fixtures.find(item=>item.id===targetId&&item.levelId===levelId);
  if(!target||target.id===child.id)return {ok:false};
  const placed=planSurfaceFixtureOnSupport(child,target,fixtures);
  if(!placed)return {ok:false};
  if(child.supportFixtureId===target.id&&child.x===placed.x&&child.y===placed.y&&child.rotation===placed.rotation)
    return {ok:true,changed:false,fixtures};
  const updated=applyFixturePatch(fixtures,child.id,{x:placed.x,y:placed.y,rotation:placed.rotation,supportFixtureId:target.id},levelId);
  if(updated.find(item=>item.id===child.id)?.supportFixtureId!==target.id)return {ok:false};
  return {ok:true,changed:true,fixtures:updated};
}

/** One bounded repeat operation; no authored change until every copy has a valid placement.
 * Existing type/asset references are retained; source and context are never mutated. */
export type RepeatedFurniturePlacement = { ok: true; copies: Fixture[]; reducedClearance: boolean; minimumUsedClearanceM: number }
  | { ok: false };
export function planRepeatedFurniture(
  source: Fixture, count: number, context: FixturePlacementContext, createId: () => string,
): RepeatedFurniturePlacement {
  if (!Number.isInteger(count) || count < 2 || count > 4 || source.locked || source.phase === 'demolish'
      || source.levelId !== context.levelId || fixturePlacementMode(source) !== 'floor' || source.supportFixtureId
      || !['chair','table2','table4'].includes(source.kind)) return { ok: false };
  const copies: Fixture[] = [];
  const allocated = new Set(context.fixtures.map(item => item.id));
  let reducedClearance = false, minimumUsedClearanceM = Infinity;
  const angle = source.rotation * Math.PI / 180;
  const cx = source.x + source.width / 2, cy = source.y + source.depth / 2;
  for (let index = 0; index < count; index++) {
    const id = createId();
    if (allocated.has(id)) return { ok: false };
    allocated.add(id);
    const copy: Fixture = { ...source, id, locked: false, supportFixtureId: undefined };
    const offset = (source.width + .1) * (index + 1);
    const placement = findFreeFixturePlacement(copy, {x:cx + Math.cos(angle)*offset,y:cy + Math.sin(angle)*offset},
      {...context, fixtures:[...context.fixtures,...copies]});
    if (!placement.found || placement.scope === 'fallback' || (context.hostZone && placement.scope !== 'zone')
        || placement.clearance.usedPerFixtureM === null) return { ok: false };
    minimumUsedClearanceM = Math.min(minimumUsedClearanceM, placement.clearance.usedPerFixtureM);
    reducedClearance ||= placement.clearance.usedPerFixtureM < placement.clearance.requestedPerFixtureM;
    copies.push({...copy,x:placement.x,y:placement.y,rotation:placement.rotation});
  }
  return { ok: true, copies, reducedClearance, minimumUsedClearanceM };
}

export type NewFixturePlacementDecision = { accepted: true } | { accepted: false; alert: AppDialogCopy };
export function decideNewFixturePlacement(mode: FixturePlacementMode, placement: Pick<FixturePlacementResult, 'found' | 'scope'>): NewFixturePlacementDecision {
  if (mode !== 'floor' || (placement.found && placement.scope !== 'fallback')) return { accepted: true };
  return { accepted: false, alert: {
    title: '床置き什器の配置先が見つかりません',
    message: '床外形内で既存の什器・壁・柱・階段/EVと干渉しない候補を見つけられませんでした。',
    impact: '什器は追加されず、既存の図面は変更していません。',
    recovery: '配置済み什器を移動・整理するか、対象階の外形や什器寸法を確認してから追加してください。',
    tone: 'warning',
  } };
}

type ThreeHandleWaiter = {
  resolve: (handle: SceneExportHandle) => void;
  reject: (error: Error) => void;
  timeout: ReturnType<typeof setTimeout>;
};

const THREE_EXPORT_MOUNT_TIMEOUT_MS = 30_000;

export default function App() {
  const [protectedRecords] = useState(readProtectedCeilingMountRecovery);
  // Do not mount the editor or autosave/snapshot effects on a protected startup.
  if(protectedRecords.length>0)return <ProtectedCeilingMountRecoveryPanel records={protectedRecords}/>;
  return <FloorplanEditorApp/>;
}

function FloorplanEditorApp() {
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
  // UI-only disclosure state survives drawer unmount, never enters document/history.
  const [identityDisclosure,setIdentityDisclosure]=useState(()=>({projectId:project.id,open:isDefaultEmptyProjectIdentityDraft(history.present)}));
  const identityEditorOpen=identityDisclosure.projectId===project.id?identityDisclosure.open:isDefaultEmptyProjectIdentityDraft(history.present);
  useEffect(()=>{
    if(identityDisclosure.projectId!==project.id)setIdentityDisclosure({projectId:project.id,open:identityEditorOpen});
  },[project.id,identityDisclosure.projectId,identityEditorOpen]);
  const [selection, setSelection] = useState<Selection>(null);
  const [selections, setSelections] = useState<EntitySelection[]>([]);
  const [activeLevelId, setActiveLevelId] = useState(() => history.present.levels[0]?.id ?? 'level_ground');
  const [viewMode, setViewMode] = useState<ViewMode>(initialWorkspaceLayout.viewMode);
  // Independent, memory-only sidecar. Explicit replacement invalidates even same project ID.
  const walkthroughReplacementRef=useRef(0);
  const [walkthroughReplacementEpoch,setWalkthroughReplacementEpoch]=useState(0);
  const invalidateWalkthroughReplacement=useCallback(()=>{setWalkthroughReplacementEpoch(++walkthroughReplacementRef.current);},[]);
  const reference=project.planningReference;
  const referenceStatus=useMemo(()=>planningReferenceStatus({project,levels,verticalConnections,zones,fixtures,obstacles,walls,openings,ceilings}),[project,levels,verticalConnections,zones,fixtures,obstacles,walls,openings,ceilings]);
  const [planningUI,setPlanningUI]=useState<{reference:StoreProject['planningReference'];visible:boolean;selectedKey:string|null}>({reference:undefined,visible:false,selectedKey:null});
  // UI-only state, not History/JSON. New document or view-mode switch starts off.
  useEffect(()=>{setPlanningUI({reference,visible:false,selectedKey:null});},[reference,viewMode]);
  const planningVisible=viewMode==='plan'&&!!reference&&planningUI.reference===reference&&planningUI.visible;
  const planningDisplay:PlanningReservationDisplay|undefined=planningVisible&&reference&&referenceStatus?{reference,status:referenceStatus,selectedKey:planningUI.selectedKey}:undefined;
  const tenantContext=project.tenantContext;
  // View-only request carried explicitly from the saved reference card to the
  // existing Three workspace. Neither document nor history/equipment is changed.
  const [tenantConceptIntent,setTenantConceptIntent]=useState<{context:StoreProject['tenantContext'];layouts:StoreProject['tenantFrontageLayouts'];levelId:string;edgeId:string}|null>(null);
  const [tenantConceptActive,setTenantConceptActive]=useState(false);
  const tenantConceptActiveRef=useRef(false);
  const setTenantConceptSessionActive=useCallback((active:boolean)=>{tenantConceptActiveRef.current=active;setTenantConceptActive(active);},[]);
  const [tenantUI,setTenantUI]=useState<{context:StoreProject['tenantContext'];visible:boolean;selectedEdgeId:string|null}>({context:undefined,visible:false,selectedEdgeId:null});
  // Separate optional display; not History, project data, fixture selection or view settings.
  useEffect(()=>{setTenantUI({context:tenantContext,visible:false,selectedEdgeId:null});},[tenantContext,viewMode]);
  const tenantVisible=viewMode==='plan'&&!!tenantContext&&tenantUI.context===tenantContext&&tenantUI.visible;
  const tenantDisplay:TenantContextDisplay|undefined=tenantVisible&&tenantContext?{context:tenantContext,selectedEdgeId:tenantUI.selectedEdgeId}:undefined;


  const [interactionMode, setInteractionMode] = useState<InteractionMode>(readInteractionMode);
  const [interactionModeTransitionTiming, setInteractionModeTransitionTiming] = useState<InteractionModeTransitionTiming | null>(null);
  const [rightTab, setRightTab] = useState<RightTab>('edit');
  // Session UI preference survives Inspector remounts; not part of the project/history.
  const [fixtureInputUnit,setFixtureInputUnit]=useState<LengthInputUnit>('m');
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
  const [snapshots, setSnapshots] = useState<Snapshot[]>(() => loadSnapshots());
  const [autosaveStatus, setAutosaveStatus] = useState<'idle' | 'pending' | 'saved' | 'quota' | 'unavailable' | 'protected-recovery'>('idle');
  const [analysisScopeMode, setAnalysisScopeMode] = useState<'active-level' | 'building'>('active-level');
  const [validationFocus, setValidationFocus] = useState<ValidationFocus | null>(null);
  const [activeValidationIssueId, setActiveValidationIssueId] = useState<string | null>(null);
  const [pendingThreeExports, setPendingThreeExports] = useState(0);
  const [topologyPending, setTopologyPending] = useState(false);
  const [dimensionReferenceSession,setDimensionReferenceSession]=useState<DimensionReferenceAppSession|null>(null);
  const snapStep = 0.25;

  const activeLevel = levels.find((level) => level.id === activeLevelId) ?? levels[0];
  const resolvedActiveLevelId = activeLevel?.id ?? 'level_ground';
  const tenantConceptMaster=useMemo(()=>{
    if(viewMode!=='three'||!tenantConceptIntent||tenantConceptIntent.context!==tenantContext||tenantConceptIntent.layouts!==project.tenantFrontageLayouts||tenantConceptIntent.levelId!==resolvedActiveLevelId)return null;
    const r=deriveTenantFrontageGeometry(tenantContext,levels,project.tenantFrontageLayouts,[tenantConceptIntent.edgeId]);return r.ok?r.master:null;
  },[viewMode,tenantConceptIntent,tenantContext,project.tenantFrontageLayouts,resolvedActiveLevelId,levels]);
  useEffect(()=>{if(tenantConceptIntent&&!tenantConceptMaster)setTenantConceptIntent(null);},[tenantConceptIntent,tenantConceptMaster]);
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
  const selectedFixtureIsReadOnly = Boolean(selectedFixture && (workspaceReadOnly || selectedFixture.locked));
  const showcaseUpgradeStatus=selectedFixture?inspectLateralShowcaseUpgrade(history.present,selectedFixture.id,resolvedActiveLevelId):null;
  const nocriaUpgradeStatus=selectedFixture?inspectNocriaUpgrade(history.present,selectedFixture.id,resolvedActiveLevelId):null;
  const selectedModelReference=selectedFixture?inspectFixtureModelReference(selectedFixture,history.present,{storeyHeight:activeLevel?.height,walls:activeWalls,ceilings:activeCeilings,openings:activeOpenings}):null;
  const geometryReferenceAdmission=selectedFixture&&GEOMETRY_REFERENCE_PILOT_IDS.some(id=>id===selectedFixture.assetPresetId)?admitGeometryReference(history.present,selectedFixture.id,resolvedActiveLevelId):undefined;
  const geometryReferenceBlock=geometryReferenceContextBlock({viewMode,selectedCount:selections.length,topologyPending,pendingThreeExports,deviceMemoryGb:typeof navigator==='undefined'?undefined:(navigator as Navigator&{deviceMemory?:number}).deviceMemory});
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
  const protectedSurfaceRotationRef = useRef<string|null>(null);
  const topologyExecutorRef = useRef<PlanTopology2DAsyncExecutor | null>(null);
  const topologyRequestRevisionRef = useRef(0);
  const assetImportInFlightRef = useRef(false);
  const assetImportAbortRef = useRef<AbortController | null>(null);
  const appMountedRef = useRef(true);
  const interactionModeRef = useRef(interactionMode);
  const interactionModeTransitionGenerationRef = useRef(0);
  const activeLevelIdRef = useRef(activeLevelId);
  const levelSelectionGenerationRef = useRef(0);
  const presentRef = useRef(history.present);
  const heightLimitHistoryRef=useRef(history);
  heightLimitHistoryRef.current=history;
  const heightLimitSequenceRef=useRef(0);
  const heightLimitPendingRef=useRef<{requestId:number;projectId:string;tenantId:string;levelId:string;referenceId:string;referenceJson:string;resolve:(r:TenantHeightLimitSaveResult)=>void}|null>(null);
  const fixedReferenceHistoryRef=useRef(history);
  fixedReferenceHistoryRef.current=history;
  const fixedReferenceSequenceRef=useRef(0);
  const fixedReferencePendingRef=useRef<{requestId:number;projectId:string;tenantId:string;levelId:string;referenceId:string;referenceJson:string;resolve:(r:TenantFixedReferenceSaveResult)=>void}|null>(null);
  const [fixedReferenceNotice,setFixedReferenceNotice]=useState<{history:AppHistory;levelId:string}|null>(null);
  const exhaustHandoffHistoryRef=useRef(history);
  exhaustHandoffHistoryRef.current=history;
  const exhaustHandoffSequenceRef=useRef(0);
  const exhaustHandoffPendingRef=useRef<{requestId:number;projectId:string;tenantId:string;levelId:string;handoffId:string;handoffJson:string;resolve:(r:TenantExhaustHandoffSaveResult)=>void}|null>(null);
  const serviceReferenceSaveSequenceRef=useRef(0);
  const serviceReferencePendingRef=useRef<{requestId:number;projectId:string;linkId:string;checkedLinkJson:string;resolve:(r:TenantServiceReferenceSaveResultV1)=>void}|null>(null);
  presentRef.current = history.present;
  interactionModeRef.current = interactionMode;
  const frontageAuthoringLiveRef=useRef({tenantUI,tenantVisible,viewMode,rightTab,topologyPending});
  frontageAuthoringLiveRef.current={tenantUI,tenantVisible,viewMode,rightTab,topologyPending};
  const floorAlignmentViewRef=useRef({selection,selections,resolvedActiveLevelId,interactionMode,topologyPending,rightTab});
  floorAlignmentViewRef.current={selection,selections,resolvedActiveLevelId,interactionMode,topologyPending,rightTab};
  const captureFloorAlignmentOwnership=():ReferenceAlignmentOwnership=>{
    const live=floorAlignmentViewRef.current;
    return {document:presentRef.current,selection:live.selection,selections:live.selections,levelId:live.resolvedActiveLevelId,
      levelGeneration:levelSelectionGenerationRef.current,modeGeneration:interactionModeTransitionGenerationRef.current,
      editing:live.interactionMode==='editing',topologyPending:live.topologyPending,editTab:live.rightTab==='edit'};
  };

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
  const fixedReferencePanelAvailable=rightPanelOpen&&!focusMode&&activeDrawer!=='left'&&!tenantConceptActive;
  const fixedReferencePanelAvailableRef=useRef(fixedReferencePanelAvailable);
  fixedReferencePanelAvailableRef.current=fixedReferencePanelAvailable;
  const threeMountPolicy = deriveThreePreviewMountPolicy(viewMode, pendingThreeExports);
  const openTenantConceptWorkspace=()=>{
    if(viewMode!=='plan'||!tenantVisible||!tenantContext||!tenantUI.selectedEdgeId||pendingThreeExports>0||topologyPending)return;
    const check=deriveTenantFrontageGeometry(tenantContext,levels,project.tenantFrontageLayouts,[tenantUI.selectedEdgeId]);
    if(!check.ok)return;
    setTenantConceptIntent({context:tenantContext,layouts:project.tenantFrontageLayouts,levelId:resolvedActiveLevelId,edgeId:tenantUI.selectedEdgeId});
    // A narrow drawer would make the existing workspace inert. Close only
    // existing view drawers as part of this explicit workspace transition.
    if(mobileLayout||compactLayout){setLeftPanelOpen(false);setRightPanelOpen(false);}
    setViewMode('three');
  };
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
      if(protectedSurfaceRotationRef.current&&gestureBaseRef.current)dispatch({type:'transient',next:gestureBaseRef.current});
      protectedSurfaceRotationRef.current=null;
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

  useEffect(()=>{
    const pending=fixedReferencePendingRef.current,receipt=history.fixedReferenceReceipt;
    if(!pending||!receipt||pending.requestId!==receipt.requestId)return;
    fixedReferencePendingRef.current=null;
    const context=history.present.project.tenantContext;
    const stillPresent=receipt.result.ok&&receipt.result.referenceId===pending.referenceId&&history.present.project.id===pending.projectId&&
      context?.id===pending.tenantId&&context.levelId===pending.levelId&&context.fixedReferences.some(row=>JSON.stringify(row)===pending.referenceJson);
    // The existing context identity reset closes the panel on metadata change.
    // A scoped receipt outside it confirms only a record still in present.
    const live=frontageAuthoringLiveRef.current;
    setFixedReferenceNotice(stillPresent&&fixedReferencePanelAvailableRef.current&&activeLevelIdRef.current===pending.levelId&&interactionModeRef.current==='editing'&&live.viewMode==='plan'&&live.rightTab==='view'
      ?{history,levelId:pending.levelId}:null);
    pending.resolve(receipt.result.ok&&!stillPresent?{ok:false,issue:'stale-session'}:receipt.result);
  },[history]);
  // Close/reopen and focus/inert-drawer transitions invalidate only this UI receipt.
  // tenantVisible auto-OFF after a committed context change is intentionally excluded.
  useEffect(()=>{setFixedReferenceNotice(null);},[resolvedActiveLevelId,interactionMode,viewMode,rightTab,rightPanelOpen,focusMode,activeDrawer,tenantConceptActive]);

  useEffect(()=>{
    const pending=heightLimitPendingRef.current,receipt=history.heightLimitReceipt;
    if(!pending||!receipt||pending.requestId!==receipt.requestId)return;
    heightLimitPendingRef.current=null;
    const context=history.present.project.tenantContext;
    // A batched Undo/import before paint must not report a missing record as saved.
    const stillPresent=receipt.result.ok&&receipt.result.referenceId===pending.referenceId&&history.present.project.id===pending.projectId&&
      context?.id===pending.tenantId&&context.levelId===pending.levelId&&context.heightLimits.some(row=>JSON.stringify(row)===pending.referenceJson);
    pending.resolve(receipt.result.ok&&!stillPresent?{ok:false,issue:'stale-session'}:receipt.result);
  },[history.heightLimitReceipt,history.present]);

  useEffect(()=>{
    const pending=exhaustHandoffPendingRef.current,receipt=history.exhaustHandoffReceipt;
    if(!pending||!receipt||pending.requestId!==receipt.requestId)return;
    exhaustHandoffPendingRef.current=null;
    const context=history.present.project.tenantContext;
    // A batched Undo/import before paint must not report a missing record as saved.
    const stillPresent=receipt.result.ok&&receipt.result.handoffId===pending.handoffId&&history.present.project.id===pending.projectId&&
      context?.id===pending.tenantId&&context.levelId===pending.levelId&&context.utilityHandoffs.some(row=>JSON.stringify(row)===pending.handoffJson);
    pending.resolve(receipt.result.ok&&!stillPresent?{ok:false,issue:'stale-session'}:receipt.result);
  },[history.exhaustHandoffReceipt,history.present]);

  useEffect(()=>{
    const pending=serviceReferencePendingRef.current,receipt=history.tenantServiceReferenceReceipt;
    if(!pending||!receipt||pending.requestId!==receipt.requestId)return;
    serviceReferencePendingRef.current=null;
    // A later batched Undo/import can remove the just-saved record before paint.
    // Do not show a success acknowledgement for a record no longer present.
    const stillPresent=receipt.result.ok&&receipt.result.linkId===pending.linkId&&history.present.project.id===pending.projectId&&
      history.present.project.tenantServiceReferenceLinksV1?.some(row=>JSON.stringify(row)===pending.checkedLinkJson);
    pending.resolve(receipt.result.ok&&!stillPresent?{ok:false,issue:'stale-session'}:receipt.result);
  },[history.tenantServiceReferenceReceipt,history.present]);

  useEffect(() => {
    appMountedRef.current = true;
    return () => {
      appMountedRef.current = false;
      const pending=serviceReferencePendingRef.current;
      serviceReferencePendingRef.current=null;
      pending?.resolve({ok:false,issue:'stale-session'});
      const exhaustPending=exhaustHandoffPendingRef.current;
      exhaustHandoffPendingRef.current=null;
      exhaustPending?.resolve({ok:false,issue:'stale-session'});
      const heightPending=heightLimitPendingRef.current;
      heightLimitPendingRef.current=null;
      heightPending?.resolve({ok:false,issue:'stale-session'});
      const fixedPending=fixedReferencePendingRef.current;
      fixedReferencePendingRef.current=null;
      fixedPending?.resolve({ok:false,issue:'stale-session'});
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
      // The nested native modal owns Escape and Tab focus; leave the parent drawer open.
      if ((event.key === 'Escape' || event.key === 'Tab') && document.querySelector('dialog.tenant-frontage-dialog[open],dialog.tenant-frontage-workbench[open],dialog.tenant-concept-dialog[open],dialog.ventilation-authoring-dialog[open],dialog.tc-author-dialog[open],dialog.dimension-reference-app-dialog[open],dialog.custom-plate-reference-dialog[open]')) return;
      if (event.key === 'Escape') {
        // A nonempty catalog query clears first; an empty query still closes
        // the drawer. Do not steal an IME's native cancel/composition event.
        const target=event.target;
        if(target instanceof HTMLInputElement&&target.matches('[data-catalog-search]')&&panel.contains(target)
          &&(target.value!==''||event.isComposing||event.keyCode===229))return;
        // The exact opened Inspector disclosure handles its own Escape on the
        // local React handler; do not let this window capture close its drawer.
        if(inspectorEnvelopeOwnsDrawerEscape(activeDrawer,event.key,panel,target instanceof Element ? target : null))return;
        if(inspectorPrecisionDuplicateOwnsDrawerEscape(activeDrawer,event.key,panel,target instanceof Element ? target : null))return;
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

  const saveTenantFrontageDraft=useCallback(async(session:FrontageAuthoringSession,draft:FrontageAuthoringSession['layout']):Promise<{ok:true}|{ok:false;issue:AuthoringIssue}>=>{
    const current=presentRef.current,live=frontageAuthoringLiveRef.current;
    const freshState:FrontageAuthoringState={
      projectId:current.project.id,context:current.project.tenantContext,levels:current.levels,activeLevelId:activeLevelIdRef.current,
      selectedEdgeId:live.tenantVisible&&live.tenantUI.context===current.project.tenantContext?live.tenantUI.selectedEdgeId:null,
      layouts:current.project.tenantFrontageLayouts,readOnly:interactionModeRef.current==='viewing'||live.topologyPending||live.viewMode!=='plan'||live.rightTab!=='view',
    };
    const result=prepareTenantFrontageAuthoringSave(freshState,session,draft);
    if(!result.ok)return result;
    // Deliberately no commit key/coalescing, projection edits, level or export changes.
    return await commit({project:{...current.project,tenantFrontageLayouts:result.layouts}})?{ok:true}:{ok:false,issue:'stale'};
  },[commit]);

  const saveVentilationMountDraft=useCallback(async(session:VentilationAuthoringSession,target:GvfrMountTarget,selectedHost:VentilationAuthoringHost):Promise<{ok:true}|{ok:false;issue:VentilationAuthoringIssue;referenceIssue?:GvfrReferenceIssue}>=>{
    const current=presentRef.current,live=frontageAuthoringLiveRef.current;
    const fresh:VentilationAuthoringState={
      scene:{projectId:current.project.id,activeLevelId:activeLevelIdRef.current,readOnly:interactionModeRef.current==='viewing'||live.topologyPending,
        levels:current.levels,walls:current.walls,ceilings:current.ceilings,openings:current.openings},
      references:current.project.ventilationMountReferencesV1,selectedHost,planViewActive:live.viewMode==='plan'&&live.rightTab==='view',
    };
    const result=prepareVentilationAuthoringSave(fresh,session,target);
    if(!result.ok)return result;
    // One key-less history commit of reference metadata only. No opening/fixture/placement or generated architecture edit.
    return await commit({project:{...current.project,ventilationMountReferencesV1:result.references}})?{ok:true}:{ok:false,issue:'stale'};
  },[commit]);

  const saveTenantServiceReferenceDraft=useCallback<TenantServiceReferenceSaveCallbackV1>((session,rawDraft,checkedLink)=>{
    if(!appMountedRef.current||serviceReferencePendingRef.current)return Promise.resolve({ok:false,issue:'stale-session'});
    const current=presentRef.current,live=frontageAuthoringLiveRef.current,activeLevelId=activeLevelIdRef.current;
    const readOnly=interactionModeRef.current!=='editing'||live.topologyPending||live.viewMode!=='plan'||live.rightTab!=='view';
    const fresh=serviceReferenceState(current,activeLevelId,readOnly);
    const prepared=prepareTenantServiceReferenceCommitV1(current.project,fresh,session,rawDraft,checkedLink);
    if(!prepared.ok)return Promise.resolve(prepared);
    const requestId=++serviceReferenceSaveSequenceRef.current;
    // The lease is installed synchronously before dispatch and released only by
    // its matching reducer receipt (not a Promise completion before React paint).
    return new Promise<TenantServiceReferenceSaveResultV1>(resolve=>{
      serviceReferencePendingRef.current={requestId,projectId:current.project.id,linkId:prepared.link.id,checkedLinkJson:JSON.stringify(prepared.link),resolve};
      dispatch({type:'commitTenantServiceReference',requestId,expected:current,activeLevelId,readOnly,
        session:{...session},rawDraft:JSON.parse(JSON.stringify(rawDraft)),checkedLink:JSON.parse(JSON.stringify(checkedLink))});
    });
  },[]);

  const saveTenantFixedReferenceDraft=useCallback<TenantFixedReferenceSaveCallback>((session,rawDraft,checkedReference)=>{
    if(!appMountedRef.current||fixedReferencePendingRef.current)return Promise.resolve({ok:false,issue:'stale-session'});
    const expectedHistory=fixedReferenceHistoryRef.current,current=presentRef.current,live=frontageAuthoringLiveRef.current,activeLevelId=activeLevelIdRef.current;
    if(expectedHistory.present!==current)return Promise.resolve({ok:false,issue:'stale-session'});
    const readOnly=interactionModeRef.current!=='editing'||live.topologyPending||live.viewMode!=='plan'||live.rightTab!=='view'||!fixedReferencePanelAvailableRef.current||!live.tenantVisible||live.tenantUI.context!==current.project.tenantContext;
    const prepared=prepareTenantFixedReferenceCommit({source:current,activeLevelId,readOnly},session,rawDraft,checkedReference);
    if(!prepared.ok)return Promise.resolve(prepared);
    const requestId=++fixedReferenceSequenceRef.current;
    return new Promise<TenantFixedReferenceSaveResult>(resolve=>{
      fixedReferencePendingRef.current={requestId,projectId:current.project.id,tenantId:session.tenantId,levelId:activeLevelId,referenceId:prepared.reference.id,referenceJson:JSON.stringify(prepared.reference),resolve};
      dispatch({type:'commitTenantFixedReference',requestId,expectedHistory,activeLevelId,readOnly,
        session:{...session},rawDraft:JSON.parse(JSON.stringify(rawDraft)),checkedReference:JSON.parse(JSON.stringify(checkedReference))});
    });
  },[]);

  const saveTenantHeightLimitDraft=useCallback<TenantHeightLimitSaveCallback>((session,rawDraft,checkedReference)=>{
    if(!appMountedRef.current||heightLimitPendingRef.current)return Promise.resolve({ok:false,issue:'stale-session'});
    const expectedHistory=heightLimitHistoryRef.current,current=presentRef.current,live=frontageAuthoringLiveRef.current,activeLevelId=activeLevelIdRef.current;
    if(expectedHistory.present!==current)return Promise.resolve({ok:false,issue:'stale-session'});
    const readOnly=interactionModeRef.current!=='editing'||live.topologyPending||live.viewMode!=='plan'||live.rightTab!=='view';
    const prepared=prepareTenantHeightLimitCommit({source:current,activeLevelId,readOnly},session,rawDraft,checkedReference);
    if(!prepared.ok)return Promise.resolve(prepared);
    const requestId=++heightLimitSequenceRef.current;
    return new Promise<TenantHeightLimitSaveResult>(resolve=>{
      heightLimitPendingRef.current={requestId,projectId:current.project.id,tenantId:session.tenantId,levelId:activeLevelId,referenceId:prepared.reference.id,referenceJson:JSON.stringify(prepared.reference),resolve};
      dispatch({type:'commitTenantHeightLimit',requestId,expectedHistory,activeLevelId,readOnly,
        session:{...session},rawDraft:JSON.parse(JSON.stringify(rawDraft)),checkedReference:JSON.parse(JSON.stringify(checkedReference))});
    });
  },[]);

  const saveTenantExhaustHandoffDraft=useCallback<TenantExhaustHandoffSaveCallback>((session,rawDraft,checkedHandoff)=>{
    if(!appMountedRef.current||exhaustHandoffPendingRef.current)return Promise.resolve({ok:false,issue:'stale-session'});
    const expectedHistory=exhaustHandoffHistoryRef.current,current=presentRef.current,live=frontageAuthoringLiveRef.current,activeLevelId=activeLevelIdRef.current;
    if(expectedHistory.present!==current)return Promise.resolve({ok:false,issue:'stale-session'});
    const readOnly=interactionModeRef.current!=='editing'||live.topologyPending||live.viewMode!=='plan'||live.rightTab!=='view';
    const prepared=prepareTenantExhaustHandoffCommit({source:current,activeLevelId,readOnly},session,rawDraft,checkedHandoff);
    if(!prepared.ok)return Promise.resolve(prepared);
    const requestId=++exhaustHandoffSequenceRef.current;
    return new Promise<TenantExhaustHandoffSaveResult>(resolve=>{
      exhaustHandoffPendingRef.current={requestId,projectId:current.project.id,tenantId:session.tenantId,levelId:activeLevelId,handoffId:prepared.handoff.id,handoffJson:JSON.stringify(prepared.handoff),resolve};
      dispatch({type:'commitTenantExhaustHandoff',requestId,expectedHistory,activeLevelId,readOnly,
        session:{...session},rawDraft:JSON.parse(JSON.stringify(rawDraft)),checkedHandoff:JSON.parse(JSON.stringify(checkedHandoff))});
    });
  },[]);

  const saveTenantContextDraft=useCallback(async(session:TenantContextAuthoringSession,draft:NonNullable<StoreProject['tenantContext']>,acknowledgedImpact?:TenantContextAuthoringImpact):Promise<{ok:true}|{ok:false;issue:TenantContextAuthoringIssue;impact?:TenantContextAuthoringImpact}>=>{
    const current=presentRef.current,live=frontageAuthoringLiveRef.current;
    const freshState:TenantContextAuthoringState={projectId:current.project.id,context:current.project.tenantContext,levels:current.levels,activeLevelId:activeLevelIdRef.current,
      layouts:current.project.tenantFrontageLayouts,readOnly:interactionModeRef.current==='viewing'||live.topologyPending||live.viewMode!=='plan'||live.rightTab!=='view'};
    const result=prepareTenantContextAuthoringSave(freshState,session,draft,acknowledgedImpact);
    if(!result.ok)return result;
    // Single uncoalesced context-only history commit; layouts and real plan stay unchanged.
    return await commit({project:{...current.project,tenantContext:result.context}})?{ok:true}:{ok:false,issue:'stale'};
  },[commit]);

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
      return commit({ project, verticalConnections }, projectCommitKeyForFacadeAccentV1(current.project, patch));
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
      const current=presentRef.current;
      const fixture=current.fixtures.find(item=>item.id===id&&item.levelId===resolvedActiveLevelId);
      if(fixture&&isSurfacePlaceable(fixture)&&fixture.supportFixtureId&&Object.keys(patch).length===1&&patch.rotation!==undefined){
        if(patch.rotation===fixture.rotation)return;
        const candidate=planSurfaceFixtureInPlaceRotation(fixture,current.fixtures,patch.rotation);
        if(!candidate){void showAlert({title:'指定角で台上回転できません',message:'天板外形、支持関係、同じ天板上の他機器の位置を確認してください。',impact:'元の中心・寸法・回転・支持面は変更していません。',recovery:'回転角度を変えるか、台上の空きを確保してください。',tone:'warning'});return;}
        void commit({fixtures:current.fixtures.map(item=>item.id===id?candidate:item)});return;
      }
      commit(
        { fixtures: applyFixturePatch(presentRef.current.fixtures, id, patch, resolvedActiveLevelId) },
        `fixture:${id}:${Object.keys(patch).join(',')}`,
      );
    },
    [activeLevelIsLocked, commit, resolvedActiveLevelId, showAlert],
  );

  const handleUpgradeLateralShowcase=useCallback((id:string)=>{
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==id||selections.length>1)return;
    const current=presentRef.current;
    const result=planLateralShowcaseUpgrade(current,id,resolvedActiveLevelId);
    if(!result)return;
    void commit({fixtures:result.fixtures,fixtureTypes:result.fixtureTypes,assets:result.assets});
  },[activeLevelIsLocked,selection,selections.length,resolvedActiveLevelId,commit]);

  const handleUpgradeNocria=useCallback((id:string)=>{
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==id||selections.length>1)return;
    const result=planNocriaUpgrade(presentRef.current,id,resolvedActiveLevelId);
    if(!result)return;
    void commit({fixtures:result.fixtures,fixtureTypes:result.fixtureTypes,assets:result.assets});
  },[activeLevelIsLocked,selection,selections.length,resolvedActiveLevelId,commit]);

  const handleApplyPreciseSurfaceHeading = useCallback((id:string,rotation:number)=>{
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==id||selections.length>1)return;
    const current=presentRef.current;
    const source=current.fixtures.find(item=>item.id===id&&item.levelId===resolvedActiveLevelId);
    if(!source)return;
    const candidate=planPreciseSurfaceFixtureInPlaceRotation(source,current.fixtures,rotation);
    if(!candidate){void showAlert({title:'指定任意角で台上回転できません',message:'同じ支持面の外形・他の機器と重なるか、支持関係を確認できません。',impact:'元の中心・寸法・回転・支持面・FLは変更していません。',recovery:'角度や支持面上の空きを確認してください。',tone:'warning'});return;}
    if(candidate.rotation===source.rotation)return;
    void commit({fixtures:current.fixtures.map(item=>item===source?candidate:item)});
  },[activeLevelIsLocked,selection,selections.length,resolvedActiveLevelId,commit,showAlert]);

  const checkFloorCenter = useCallback((id:string,x:number,y:number,anchor:FloorCoordinateTarget='center')=>{
    const current=presentRef.current;
    const fixture=current.fixtures.find(item=>item.id===id&&item.levelId===resolvedActiveLevelId);
    if(!fixture)return {ok:false,reason:'invalid'} as const;
    const context={project:current.project,levelId:resolvedActiveLevelId,levels:current.levels,fixtures:current.fixtures,walls:current.walls,obstacles:current.obstacles,verticalConnections:current.verticalConnections};
    if(anchor!=='center')return planExactFloorFixtureProjectedCorner(fixture,{x,y},anchor,context);
    return (current.fixtures.some(item=>item.supportFixtureId===id)?planExactSupportAssemblyCenter:planExactFloorFixtureCenter)(fixture,{x,y},context);
  },[resolvedActiveLevelId]);
  const handleApplyFloorCenter = useCallback((id:string,x:number,y:number,anchor:FloorCoordinateTarget='center')=>{
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==id)return;
    const result=checkFloorCenter(id,x,y,anchor);
    if(!result.ok){void showAlert({title:anchor==='center'?'指定中心へ移動できません':'指定投影外形端へ移動できません',message:'建物外形、壁・障害物・階段等、他の床置き什器との重なりを確認してください。',impact:'元の位置・寸法・回転は変更していません。',recovery:'指定移動先を変更してから再度実行してください。',tone:'warning'});return;}
    const current=presentRef.current;const before=current.fixtures.find(item=>item.id===id);
    if(before&&Math.abs(result.fixture.x-before.x)<1e-9&&Math.abs(result.fixture.y-before.y)<1e-9)return;
    void commit({fixtures:current.fixtures.map(item=>result.assembly?.find(member=>member.id===item.id)??(item.id===id?result.fixture:item))});
  },[activeLevelIsLocked,selection,checkFloorCenter,commit,showAlert]);

  const checkFloorHeading = useCallback((id:string,rotation:number,precise=false)=>{
    const current=presentRef.current;
    const fixture=current.fixtures.find(item=>item.id===id&&item.levelId===resolvedActiveLevelId);
    if(!fixture)return {ok:false,reason:'invalid'} as const;
    const hasChildren=current.fixtures.some(item=>item.supportFixtureId===id);
    return (precise?(hasChildren?planPreciseSupportAssemblyHeading:planPreciseFloorFixtureHeading):hasChildren?planExactSupportAssemblyHeading:planExactFloorFixtureHeading)(fixture,rotation,{project:current.project,levelId:resolvedActiveLevelId,levels:current.levels,fixtures:current.fixtures,walls:current.walls,obstacles:current.obstacles,verticalConnections:current.verticalConnections});
  },[resolvedActiveLevelId]);
  const handleApplyFloorHeading = useCallback((id:string,rotation:number,precise=false)=>{
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==id)return;
    const current=presentRef.current;const before=current.fixtures.find(item=>item.id===id);
    if(before?.rotation===rotation)return;
    const result=checkFloorHeading(id,rotation,precise);
    if(!result.ok){void showAlert({title:'指定角へ床置き回転できません',message:'建物外形、壁・障害物・階段等、他の床置き什器との重なりを確認してください。',impact:'元の中心・寸法・回転は変更していません。',recovery:'角度を変更するか、空きスペースを確保してください。',tone:'warning'});return;}
    if(before?.rotation===result.fixture.rotation)return;
    void commit({fixtures:current.fixtures.map(item=>result.assembly?.find(member=>member.id===item.id)??(item.id===id?result.fixture:item))});
  },[activeLevelIsLocked,selection,checkFloorHeading,commit,showAlert]);

  const handlePreciseFixtureNudge = useCallback((id:string,axis:'x'|'y',millimeters:number) => {
    if(activeLevelIsLocked())return;
    const updated=preciseFixtureNudge(presentRef.current.fixtures,id,resolvedActiveLevelId,axis,millimeters);
    if(updated)void commit({fixtures:updated});
  },[activeLevelIsLocked,resolvedActiveLevelId,commit]);

  const checkFloorFixtureWallGap = useCallback((id:string,wallId:string,gapMm:number)=>{
    const current=presentRef.current;
    const fixture=current.fixtures.find(item=>item.id===id&&item.levelId===resolvedActiveLevelId);
    const wall=current.walls.find(item=>item.id===wallId&&item.levelId===resolvedActiveLevelId);
    if(!fixture||!wall)return {ok:false,reason:'invalid'} as const;
    return planStrictFloorFixtureWallGap(fixture,wall,gapMm,{project:current.project,levelId:resolvedActiveLevelId,levels:current.levels,fixtures:current.fixtures,walls:current.walls,obstacles:current.obstacles,verticalConnections:current.verticalConnections});
  },[resolvedActiveLevelId]);
  const handleFloorFixtureWallGap = useCallback((id:string,wallId:string,gapMm:number)=>{
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==id)return;
    const current=presentRef.current;
    const fixture=current.fixtures.find(item=>item.id===id&&item.levelId===resolvedActiveLevelId);
    const result=checkFloorFixtureWallGap(id,wallId,gapMm);
    if(!fixture||!result.ok){void showAlert({title:'指定した壁面離れを適用できません',message:'同階の有効な壁の端範囲、建物外形、他什器・壁・障害物等との重なりを確認してください。',impact:'元の位置・寸法・回転は変更していません。',recovery:'基準壁、離れ寸法または空きスペースを見直してください。',tone:'warning'});return;}
    if(Math.abs(result.fixture.x-fixture.x)<1e-9&&Math.abs(result.fixture.y-fixture.y)<1e-9)return;
    void commit({fixtures:current.fixtures.map(item=>item.id===id?result.fixture:item)});
  },[activeLevelIsLocked,selection,resolvedActiveLevelId,checkFloorFixtureWallGap,commit,showAlert]);

  const checkFloorFixturePeerGap = useCallback((id:string,referenceId:string,side:FloorPeerGapSide,gapMm:number)=>{
    const current=presentRef.current;
    const fixture=current.fixtures.find(item=>item.id===id&&item.levelId===resolvedActiveLevelId);
    const reference=current.fixtures.find(item=>item.id===referenceId&&item.levelId===resolvedActiveLevelId);
    if(!fixture||!reference)return {ok:false,reason:'invalid'} as const;
    return planStrictFloorFixturePeerGap(fixture,reference,side,gapMm,{project:current.project,levelId:resolvedActiveLevelId,levels:current.levels,fixtures:current.fixtures,walls:current.walls,obstacles:current.obstacles,verticalConnections:current.verticalConnections});
  },[resolvedActiveLevelId]);
  const checkFloorFixtureDuplicate = useCallback((id:string,side:FloorPeerGapSide,gapMm:number,count=1)=>{
    const current=presentRef.current;
    const fixture=current.fixtures.find(item=>item.id===id&&item.levelId===resolvedActiveLevelId);
    if(!fixture||![1,2,3,4].includes(count))return {ok:false,reason:'invalid'} as const;
    const ids:string[]=[];
    for(let i=0;i<count;i++){let previewId='__floor-duplicate-preview-'+i;while(current.fixtures.some(item=>item.id===previewId)||ids.includes(previewId))previewId+='-';ids.push(previewId);}
    const context={project:current.project,levelId:resolvedActiveLevelId,levels:current.levels,fixtures:current.fixtures,walls:current.walls,obstacles:current.obstacles,verticalConnections:current.verticalConnections};
    return count===1?planStrictFloorFixtureDuplicate(fixture,ids[0],side,gapMm,context):planStrictFloorFixtureRepeatedDuplicate(fixture,ids,side,gapMm,context);
  },[resolvedActiveLevelId]);
  const handleFloorFixtureDuplicate = useCallback((id:string,side:FloorPeerGapSide,gapMm:number,count=1)=>{
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==id)return;
    const current=presentRef.current;
    const fixture=current.fixtures.find(item=>item.id===id&&item.levelId===resolvedActiveLevelId);
    const context={project:current.project,levelId:resolvedActiveLevelId,levels:current.levels,fixtures:current.fixtures,walls:current.walls,obstacles:current.obstacles,verticalConnections:current.verticalConnections};
    const ids=[1,2,3,4].includes(count)?Array.from({length:count},()=>uid('fix')):[];
    const result=fixture&&ids.length?(count===1?planStrictFloorFixtureDuplicate(fixture,ids[0],side,gapMm,context):planStrictFloorFixtureRepeatedDuplicate(fixture,ids,side,gapMm,context)):null;
    if(!result?.ok){void showAlert({title:'指定の投影間隔では複製できません',message:'建物外形、壁・障害物・他什器との重なり、支持関係・ロックを確認してください。',impact:'複製は1件も追加せず、元の設計を変更していません。',recovery:'方向・投影間隔を変えるか空きスペースを確保してください。',tone:'warning'});return;}
    void commit({fixtures:[...current.fixtures,...(result.copies??[result.fixture])]});
    const nextSelection:EntitySelection={type:'fixture',id:result.fixture.id};setSelection(nextSelection);setSelections([nextSelection]);
  },[activeLevelIsLocked,selection,resolvedActiveLevelId,commit,showAlert]);

  const handleFloorFixturePeerGap = useCallback((id:string,referenceId:string,side:FloorPeerGapSide,gapMm:number)=>{
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==id)return;
    const current=presentRef.current;
    const fixture=current.fixtures.find(item=>item.id===id&&item.levelId===resolvedActiveLevelId);
    const result=checkFloorFixturePeerGap(id,referenceId,side,gapMm);
    if(!fixture||!result.ok){void showAlert({title:'指定の什器間隔へ移動できません',message:'同階の基準什器と建物外形、壁・障害物・他の床置き什器との重なりを確認してください。',impact:'元の位置・寸法・回転は変更していません。',recovery:'方向・投影間隔または基準什器を見直してください。',tone:'warning'});return;}
    if(Math.abs(result.fixture.x-fixture.x)<1e-9&&Math.abs(result.fixture.y-fixture.y)<1e-9)return;
    void commit({fixtures:current.fixtures.map(item=>item.id===id?result.fixture:item)});
  },[activeLevelIsLocked,selection,resolvedActiveLevelId,checkFloorFixturePeerGap,commit,showAlert]);

  const checkFloorReferenceAlignment = useCallback((id:string,referenceId:string,datum:FloorFixtureReferenceDatum):ReferenceAlignmentPreview=>{
    const current=presentRef.current,levelId=floorAlignmentViewRef.current.resolvedActiveLevelId;
    const fixture=current.fixtures.find(item=>item.id===id&&item.levelId===levelId);
    const reference=current.fixtures.find(item=>item.id===referenceId&&item.levelId===levelId);
    return fixture&&reference?previewFloorReferenceAlignment(fixture,reference,datum,{project:current.project,levelId,levels:current.levels,fixtures:current.fixtures,walls:current.walls,obstacles:current.obstacles,verticalConnections:current.verticalConnections}):{status:'invalid'};
  },[]);
  const handleFloorFixtureReferenceAlign = useCallback(async(id:string,referenceId:string,datum:FloorFixtureReferenceDatum)=>{
    const before=captureFloorAlignmentOwnership();
    if(activeLevelIsLocked()||!referenceAlignmentStillCurrent(before,before,id))return;
    const result=checkFloorReferenceAlignment(id,referenceId,datum);
    if(result.status==='invalid'){void showAlert({title:'指定した什器に整列できません',message:'同階の床置き基準什器と選択中の什器の支持関係・ロックを確認してください。',impact:'元の位置・寸法・回転は変更していません。',recovery:'有効な基準什器を選択してください。',tone:'warning'});return;}
    if(result.status==='unchanged')return;
    if(result.status==='warning'){
      const accepted=await showConfirm({title:'整列先の図面外形を確認',message:referenceAlignmentWarningMessage(result),impact:'続行するとこの図面上の注意点を承知して、従来の指定整列位置へ移動します。',recovery:'取り消すと元の位置を保持します。施工・通路・安全は未確認です。',tone:'warning',confirmLabel:'承知して整列'});
      if(!accepted||!appMountedRef.current||!referenceAlignmentStillCurrent(before,captureFloorAlignmentOwnership(),id))return;
      if(!referenceAlignmentSameWarning(result,checkFloorReferenceAlignment(id,referenceId,datum)))return;
    }
    const current=presentRef.current;
    void commit({fixtures:applyFixturePatch(current.fixtures,id,result.patch,before.levelId)});
  },[activeLevelIsLocked,checkFloorReferenceAlignment,commit,showAlert,showConfirm]);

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
      const activeHosts = new Set(presentRef.current.walls.filter((wall) => wall.levelId === resolvedActiveLevelId).map((wall) => wall.id));
      commit(
        { openings: presentRef.current.openings.map((opening) => (opening.id === id && activeHosts.has(opening.hostWallId) ? { ...opening, ...patch } : opening)) },
        `opening:${id}:${Object.keys(patch).join(',')}`,
      );
    },
    [activeLevelIsLocked, commit, resolvedActiveLevelId],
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
    protectedSurfaceRotationRef.current = null;
    gestureBaseRef.current = presentRef.current;
  }, [activeLevelIsLocked]);

  const endGesture = useCallback(async (finalUpdate?: GestureFinalUpdate) => {
    const base = gestureBaseRef.current;
    gestureBaseRef.current = null;
    const protectedRotationId=protectedSurfaceRotationRef.current;
    protectedSurfaceRotationRef.current=null;
    const requestRevision = ++topologyRequestRevisionRef.current;
    // Pure rotation of a supported appliance must be evaluated against pointer-down state.
    // A pointer cancellation must not commit the last preview, even if that preview fit.
    if(base&&protectedRotationId&&!finalUpdate){
      dispatch({type:'transient',next:base});return;
    }
    if(base&&finalUpdate&&Object.keys(finalUpdate.patch).length===1&&finalUpdate.patch.rotation!==undefined){
      const result=planSupportedFixtureRotationGesture(base.fixtures,finalUpdate.fixtureId,resolvedActiveLevelId,finalUpdate.patch.rotation);
      if(result.status!=='not-applicable'){
        if(result.status==='accepted'){
          dispatch({type:'commitFrom',base,next:{...base,fixtures:result.fixtures}});return;
        }
        dispatch({type:'transient',next:base});
        if(result.status==='rejected')await showAlert({title:'指定角で台上回転できません',message:'天板外形、支持関係、同じ天板上の他機器の位置を確認してください。',impact:'ドラッグ前の中心・寸法・回転・支持面に戻しました。',recovery:'回転角度を変えるか、台上の空きを確保してください。',tone:'warning'});
        return;
      }
    }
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
    const base=gestureBaseRef.current;
    if(base&&Object.keys(patch).length===1&&patch.rotation!==undefined){
      // Supported equipment previews only grid angles that retain the original authored host.
      const snapped=((Math.round(patch.rotation/30)*30)%360+360)%360;
      const result=planSupportedFixtureRotationGesture(base.fixtures,id,resolvedActiveLevelId,snapped);
      if(result.status!=='not-applicable'){
        protectedSurfaceRotationRef.current=id;
        const next=result.status==='accepted'?{...base,fixtures:result.fixtures}:base;
        dispatch({type:'transient',next});return;
      }
    }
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
    const decision = decideNewFixturePlacement(fixturePlacementMode(fixture), placement);
    if (!decision.accepted) { void showAlert(decision.alert); return false; }
    if (placement.found) Object.assign(fixture, { x: placement.x, y: placement.y, rotation: placement.rotation });
    const { clearance } = placement;
    if (placement.found && clearance.usedPerFixtureM !== null && clearance.usedPerFixtureM < clearance.requestedPerFixtureM) {
      const mm = (metres: number | null) => metres === null ? '対象なし' : `約${Math.round(metres * 1000)} mm`;
      void showAlert({
        title: '什器の配置間隔を縮めました',
        message: `通常の片側余裕 ${mm(clearance.requestedPerFixtureM)} を確保できず、探索条件を ${mm(clearance.usedPerFixtureM)} に緩和しました。`,
        detail: `同じ取付層の最寄り什器との離隔：${mm(clearance.nearestSameLayerFixtureM)}
最寄りの壁・柱・階段/EVとの離隔：${mm(clearance.nearestArchitecturalBlockerM)}`,
        impact: '配置候補の図面上の最短距離です。建物外周、必要通路幅や法令適合を保証するものではありません。',
        recovery: '必要な通路幅を確認して移動するか、元に戻してください。',
        tone: 'warning',
      });
    }
    return true;
  }, [showAlert]);

  const handleAddFixture = useCallback(
    (kind: FixtureKind) => {
      if (activeLevelIsLocked()) return;
      const { project: p, zones: zs } = presentRef.current;
      const host = selection?.type === 'zone' ? zs.find((zone) => zone.id === selection.id && zone.levelId === activeLevelId) : undefined;
      const cx = host ? host.x + host.width / 2 : p.frontage / 2;
      const cy = host ? host.y + host.depth / 2 : p.depth / 2;
      const fixture = createFixture(kind, cx, cy, activeLevelId);
      if (!settleNewFixture(fixture, { x: cx, y: cy }, host)) return;
      const type = fixtureTypeFromFixture(fixture);
      fixture.fixtureTypeId = type.id;
      commit({ fixtures: [...presentRef.current.fixtures, fixture], fixtureTypes: [...presentRef.current.fixtureTypes, type] });
      setSelection({ type: 'fixture', id: fixture.id });
    },
    [activeLevelId, activeLevelIsLocked, commit, selection, settleNewFixture],
  );

  const handleAddAssetPreset = useCallback(
    (presetId: string, explicitSupportId?: string) => {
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
      const intendedWall = fixturePlacementMode(fixture)==='wall'&&selection?.type==='wall'
        ? presentRef.current.walls.find(item=>item.id===selection.id&&item.levelId===activeLevelId) : undefined;
      if(fixturePlacementMode(fixture)==='wall'&&selection?.type==='wall'){
        const level=presentRef.current.levels.find(item=>item.id===activeLevelId);
        const mounted=intendedWall&&level&&planWallFixturePlacement(fixture,intendedWall,level.height,presentRef.current.ceilings,presentRef.current.openings);
        if(!mounted){
          void showAlert({title:'指定した壁に配置できません',message:'壁の有効幅・高さ・建具開口との重複を確認してください。',impact:'機器を追加せず、図面は変更していません。',recovery:'別の壁を選択して追加してください。',tone:'warning'});
          return;
        }
        Object.assign(fixture,mounted);
      }
      const intendedSupport = isSurfacePlaceable(fixture)
        ? (explicitSupportId ? currentFixtures.find(item => item.id === explicitSupportId && item.levelId === activeLevelId) : selectedSupport)
        : undefined;
      if (isSurfacePlaceable(fixture) && (intendedSupport || explicitSupportId)) {
        const supported = intendedSupport && planSurfaceFixtureOnSupport(fixture, intendedSupport, currentFixtures);
        if (!supported) {
          void showAlert({
            title:'指定した支持面に卓上機器を配置できません',
            message:'同階の有効な支持面内で、既存卓上機器と重ならない空き位置を見つけられませんでした。',
            impact:'卓上機器は追加せず、既存図面は変更していません。',
            recovery:'設置先を変更するか、台上の機器を整理してからもう一度追加してください。',
            tone:'warning',
          });
          return;
        }
        Object.assign(fixture,supported);
      } else if(!fixture.hostWallId) {
        if (!settleNewFixture(fixture, { x: cx, y: cy }, host)) return;
      }
      const type = fixtureTypeFromFixture(fixture);
      fixture.fixtureTypeId = type.id;
      const manifest=builtinManifestForPreset(presetId);
      const candidate=builtinAssetForPreset(presetId);
      const compatible=manifest && !verifiedNativeFixtureMismatch(manifest,fixture);
      const link=decideBuiltinPresetAttachment(compatible?candidate:null,fixture,currentFixtures,presentRef.current.assets);
      if(link.assetModelId)type.assetModelId=link.assetModelId;
      commit({fixtures:[...currentFixtures,fixture],fixtureTypes:[...presentRef.current.fixtureTypes,type],assets:link.assets});
      setSelection({type:'fixture',id:fixture.id});
      if(link.status==='unsupported')void showAlert({
        title:'実寸モデルの表示には支持面が必要です',
        message:'卓上機器は有効な支持面が確認できないため、従来の汎用表示で追加しました。',
        impact:'寸法・2D配置は保持されます。メーカー指定の施工条件や耐荷重は認証していません。',
        recovery:'対応する作業台を選択して追加し直すか、支持面を確認してからGLBを割り当ててください。',
        tone:'warning',
      });
      else if(isSurfacePlaceable(fixture)&&!fixture.supportFixtureId)void showAlert({
        title:'卓上機器の支持面が未設定です',
        message:'従来の汎用表示で仮配置しました。設置先を指定してください。',
        impact:'寸法は保持されます。設置安全性は確認していません。',
        recovery:'卓上設置先を選択するか、選択中機器の設置先を変更してください。',
        tone:'warning',
      });
      else if(link.status==='conflict'||(candidate&&!compatible))void showAlert({
        title:'内蔵モデルを自動添付できません',
        message:'保存済みアセットまたはプリセット情報が一致しないため、従来の汎用表示で追加しました。',
        impact:'既存アセットや寸法は上書きしていません。',
        recovery:'モデルライブラリと寸法を確認してください。',
        tone:'warning',
      });
    },
    [activeLevelId, activeLevelIsLocked, commit, selection, settleNewFixture, showAlert],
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
    await commit({ openings: [...current.openings, opening] });
    setSelection({ type: 'opening', id: opening.id });
  }, [activeLevelId, activeLevelIsLocked, commit, selection, showAlert]);

  const handleAddCeiling = useCallback(() => {
    if (activeLevelIsLocked()) return;
    const ceiling = createCeiling(presentRef.current.project, activeLevelId);
    commit({ ceilings: [...presentRef.current.ceilings, ceiling] });
    setSelection({ type: 'ceiling', id: ceiling.id });
  }, [activeLevelId, activeLevelIsLocked, commit]);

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
      const verified = role === 'model' && hasVerifiedNativeAssetByteLength(file.size)
        ? await authenticateVerifiedNativeAsset(await file.arrayBuffer()) : null;
      if (importAbortController.signal.aborted || !appMountedRef.current) throw new Error('読み込みを中止しました');
      if (verified && !targetFixtureId && verified.placementMode === 'surface') {
        throw new Error(`卓上実寸GLBです。対応プリセット（${verified.presetId}）を支持面へ配置して選択してから読み込んでください。機器の設置条件は認証していません。`);
      }
      const verifiedPreset = verified && !targetFixtureId ? findAssetPreset(verified.presetId) : undefined;
      if (verified && !targetFixtureId) {
        if (!verifiedPreset) throw new Error('対応する実寸什器プリセットが見つかりません');
        const mismatch = verifiedNativeFixtureMismatch(verified, createFixtureFromPreset(verifiedPreset, 0, 0, targetLevelId));
        if (mismatch) throw new Error(mismatch);
      }
      const assertVerifiedTarget = () => {
        if (!verified || !targetFixtureId) return;
        const live = presentRef.current;
        if (live.levels.find((level) => level.id === targetLevelId)?.locked !== false) throw new Error('読み込み先の階がロック中または削除済みです');
        const fixture = live.fixtures.find((item) => item.id === targetFixtureId && item.levelId === targetLevelId);
        if (!fixture || fixture.locked) throw new Error('読み込み中に割り当て先の什器が削除またはロックされました');
        const mismatch = verifiedNativePlacementMismatch(verified, fixture, live.fixtures);
        if (mismatch) throw new Error(mismatch);
      };
      assertVerifiedTarget();
      const storageKey = uid('blob');
      const mimeType = await validateAndStoreAssetFile(file, role, storageKey, async (key, blob) => { assertVerifiedTarget(); await putAssetBlob(key, blob); }, {
        signal: importAbortController.signal,
      });
      let adopted = false;
      try {
        if (!appMountedRef.current) throw new Error('画面が閉じられたため読み込みを中止しました');
        assertVerifiedTarget();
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
          const fixture = verifiedPreset ? createFixtureFromPreset(verifiedPreset, center.x, center.y, targetLevelId) : createFixture('custom', center.x, center.y, targetLevelId);
          if (!verifiedPreset) fixture.name = file.name.replace(/\.[^.]+$/, '') || fixture.name;
          if (!settleNewFixture(fixture, center, hostZone)) throw new Error('床置き什器の配置先が見つからないため、追加を中止しました');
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

  const handleAssignModelAsset = useCallback(async (assetId: string) => {
    if (interactionModeRef.current === 'viewing') throw new Error('閲覧モード中は3Dモデルを割り当てられません');
    const initial = presentRef.current;
    const asset = initial.assets.find((item) => item.id === assetId && item.mimeType === 'model/gltf-binary');
    if (!asset) throw new Error('GLBアセットが見つかりません');
    if (selection?.type !== 'fixture') throw new Error('割り当て先の什器を選択してください');
    const blob=await getAssetBlob(asset.storageKey);
    if(!blob)throw new Error('GLBアセット本体が見つかりません');
    if (hasVerifiedNativeAssetByteLength(blob.size)) {
      const verified=await authenticateVerifiedNativeAsset(await blob.arrayBuffer());
      if(!appMountedRef.current || (interactionModeRef.current as InteractionMode)==='viewing' || activeLevelIdRef.current!==resolvedActiveLevelId) throw new Error('割り当て先の状態が変わりました');
      const live=presentRef.current;
      if(!live.assets.some(item=>item.id===asset.id&&item.storageKey===asset.storageKey) || live.levels.find(level=>level.id===resolvedActiveLevelId)?.locked!==false) throw new Error('割り当て先の状態が変わりました');
      const fixture=live.fixtures.find(item=>item.id===selection.id&&item.levelId===resolvedActiveLevelId);
      if(!fixture||fixture.locked)throw new Error('什器が変更またはロックされました');
      const mismatch=verified&&verifiedNativePlacementMismatch(verified,fixture,live.fixtures);
      if(mismatch)throw new Error(mismatch);
    }
    if (!appMountedRef.current || (interactionModeRef.current as InteractionMode)==='viewing' || activeLevelIdRef.current!==resolvedActiveLevelId) throw new Error('割り当て先の状態が変わりました');
    const current = presentRef.current;
    if (!current.assets.some(item=>item.id===asset.id && item.storageKey===asset.storageKey) || current.levels.find(level=>level.id===resolvedActiveLevelId)?.locked!==false) throw new Error('割り当て先の状態が変わりました');
    const assigned = assignModelAssetToFixture(current, selection.id, assetId, resolvedActiveLevelId);
    if (!assigned) throw new Error('ロック中または別階の什器には割り当てられません');
    if (assigned.fixtures === current.fixtures && assigned.fixtureTypes === current.fixtureTypes) return;
    commit({ fixtures: assigned.fixtures, fixtureTypes: assigned.fixtureTypes });
  }, [commit, resolvedActiveLevelId, selection]);

  const handleDeleteModelAsset = useCallback(async (assetId: string): Promise<boolean> => {
    if (interactionModeRef.current === 'viewing') throw new Error('閲覧モード中は3Dモデルを削除できません');
    if(hasAnyProtectedCeilingMountRecord())throw new Error('保護された保存データがあるため、GLBを削除できません。');
    const current = presentRef.current;
    const asset = current.assets.find((item) => item.id === assetId && item.mimeType === 'model/gltf-binary');
    if (!asset) throw new Error('GLBアセットが見つかりません');
    const currentReferences = countAssetReferences(current, assetId);
    const recoveryReferences = history.past.reduce((sum, item) => sum + countAssetReferences(item, assetId), 0)
      + history.future.reduce((sum, item) => sum + countAssetReferences(item, assetId), 0)
      + snapshots.reduce((sum, snapshot) => sum + countAssetReferences(snapshot.document, assetId), 0);
    if (currentReferences + recoveryReferences > 0) {
      throw new Error('現在の配置・Undo履歴・スナップショットで使用中のため削除できません');
    }
    const builtin=isBuiltinAssetStorageKey(asset.storageKey);
    if (!await showConfirm({
      title: builtin?'内蔵GLBの登録を解除しますか？':'GLBアセットを完全に削除しますか？',
      message: builtin?`未使用の内蔵GLB「${asset.name}」をこのプロジェクトのライブラリから解除します。`:`未使用のGLB「${asset.name}」をアセット保管領域から削除します。`,
      impact: builtin?'登録のみ解除します。アプリ内蔵のGLB本体は残ります。':'GLB本体・メタデータ・履歴参照を完全に削除します。',
      recovery: builtin?'再利用するには対応プリセットを追加してください。':'この操作はUndoできません。再利用するには元のGLBファイルを読み込み直してください。',
      tone: 'danger',
      confirmLabel: builtin?'登録を解除':'完全に削除',
    })) return false;

    if(hasAnyProtectedCeilingMountRecord())throw new Error('保護された保存データがあるため、GLBを削除できません。');
    await deleteAssetBlob(asset.storageKey);
    const purgedSnapshots = snapshots.map((snapshot) => ({
      ...snapshot,
      document: purgeAssetMetadata(snapshot.document, assetId),
    }));
    const snapshotResult = saveSnapshots(purgedSnapshots);
    setSnapshots(snapshotResult.ok ? snapshotResult.snapshots : purgedSnapshots);
    dispatch({ type: 'purgeAsset', assetId });
    if (!snapshotResult.ok) {
      throw new Error('GLB本体は削除しましたが、スナップショット索引をストレージへ保存できませんでした');
    }
    return true;
  }, [history.future, history.past, showConfirm, snapshots]);

  const updateUnderlay = useCallback((id: string, patch: Partial<Underlay>) => {
    if (activeLevelIsLocked()) return;
    commit({ underlays: presentRef.current.underlays.map((item) => item.id === id && item.levelId === resolvedActiveLevelId ? { ...item, ...patch } : item) }, `underlay:${id}`);
  }, [activeLevelIsLocked, commit, resolvedActiveLevelId]);

  const removeUnderlay = useCallback((id: string) => {
    if (activeLevelIsLocked()) return;
    const current = presentRef.current;
    commit(removeUnderlayReference(current, id, resolvedActiveLevelId));
  }, [activeLevelIsLocked, commit, resolvedActiveLevelId]);

  const handleChangeFixtureWallHost = useCallback((fixtureId:string,wallId:string|null)=>{
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==fixtureId)return;
    const current=presentRef.current;
    const fixture=current.fixtures.find(item=>item.id===fixtureId&&item.levelId===resolvedActiveLevelId);
    const level=current.levels.find(item=>item.id===resolvedActiveLevelId);
    if(!fixture||!level||fixture.locked||fixturePlacementMode(fixture)!=='wall')return;
    if(wallId===null){
      if(fixture.hostWallId||fixture.hostWallSide)void commit({fixtures:current.fixtures.map(item=>item.id===fixture.id?{...item,hostWallId:undefined,hostWallSide:undefined}:item)});
      return;
    }
    const wall=current.walls.find(item=>item.id===wallId&&item.levelId===resolvedActiveLevelId);
    const candidate=wall&&(!(isBkw62kOpenReference(fixture)||isGk2509s3Reference(fixture)||isJtsb116lhReference(fixture)||isYh650Reference(fixture))||current.walls.filter(item=>item.id===wallId).length===1)&&planWallFixturePlacement(fixture,wall,level.height,current.ceilings,current.openings);
    if(!candidate){
      void showAlert({
        title:'指定した壁に配置できません',
        message:'同階の有効な壁、機器幅、壁・階・天井の高さ条件、および建具開口との重複を確認してください。',
        impact:'元の位置・寸法・支持壁は変更していません。',
        recovery:'別の壁を選択するか、壁の寸法と機器を確認してください。',
        tone:'warning',
      });return;
    }
    if(candidate.hostWallId===fixture.hostWallId&&candidate.hostWallSide===fixture.hostWallSide
      &&candidate.x===fixture.x&&candidate.y===fixture.y&&candidate.rotation===fixture.rotation)return;
    void commit({fixtures:current.fixtures.map(item=>item.id===fixture.id?candidate:item)});
  },[activeLevelIsLocked,commit,resolvedActiveLevelId,selection,showAlert]);

  const handleChangeWallMountElevation = useCallback((fixtureId:string,value:number|null)=>{
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==fixtureId)return;
    const current=presentRef.current;
    const fixture=current.fixtures.find(item=>item.id===fixtureId&&item.levelId===resolvedActiveLevelId);
    const level=current.levels.find(item=>item.id===resolvedActiveLevelId);
    if(!fixture||!level||fixture.locked||fixturePlacementMode(fixture)!=='wall')return;
    const candidate={...fixture,wallMountBaseElevation:value===null?undefined:value};
    if(isBkw62kOpenReference(fixture)||isGk2509s3Reference(fixture)||isJtsb116lhReference(fixture)||isYh650Reference(fixture)){
      if(value!==null&&(!Number.isFinite(value)||value<0))return;
      // Explicit authoring is allowed before a host exists; no inferred mount or FL.
      if(value===null||!fixture.hostWallId||!hasValidWallFixtureHost(candidate,current.walls,level.height,current.ceilings,current.openings)){
        if(candidate.wallMountBaseElevation===fixture.wallMountBaseElevation)return;
        const pending={...candidate,hostWallId:undefined,hostWallSide:undefined};
        void commit({fixtures:current.fixtures.map(item=>item.id===fixture.id?pending:item)});
        return;
      }
    }
    if(!hasValidWallFixtureHost(candidate,current.walls,level.height,current.ceilings,current.openings)){
      void showAlert({title:'指定したFL下端高さを適用できません',
        message:'支持壁の有効高さ・天井・建具開口との干渉条件を確認してください。',
        impact:'元の下端高さ・位置・寸法・支持壁は変更していません。',
        recovery:'有効な支持壁を設定するか、干渉しない高さを入力してください。',
        tone:'warning'});
      return;
    }
    if(candidate.wallMountBaseElevation===fixture.wallMountBaseElevation)return;
    void commit({fixtures:current.fixtures.map(item=>item.id===fixture.id?candidate:item)});
  },[activeLevelIsLocked,commit,resolvedActiveLevelId,selection,showAlert]);

  const handleChangeFixtureSupport = useCallback((childId:string,targetId:string|null) => {
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==childId)return;
    const current=presentRef.current;
    const result=planExistingSurfaceSupportChange(current.fixtures,childId,targetId,resolvedActiveLevelId);
    if(!result.ok){
      void showAlert({
        title:'支持什器への再配置ができません',
        message:'指定した支持面が無効、または既存卓上機器と重ならない空き位置を見つけられませんでした。',
        impact:'元の設置先、寸法、位置、3Dモデルは変更していません。',
        recovery:'別の支持什器を選択するか、台上の空きスペースを確保してください。',
        tone:'warning',
      });
      return;
    }
    if(result.changed)void commit({fixtures:result.fixtures});
  },[activeLevelIsLocked,commit,resolvedActiveLevelId,selection,showAlert]);

  const handleSurfaceFixtureLocalNudge = useCallback((id:string,axis:'x'|'y',millimeters:number)=>{
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==id)return;
    const current=presentRef.current;
    const fixture=current.fixtures.find(item=>item.id===id&&item.levelId===resolvedActiveLevelId);
    const candidate=fixture&&planSurfaceFixtureLocalNudge(fixture,current.fixtures,axis,millimeters);
    if(!candidate){void showAlert({title:'指定方向へ台上移動できません',message:'天板外形、支持関係、同じ天板上の他機器との重なりを確認してください。',impact:'元の位置・寸法・回転・支持面は変更していません。',recovery:'移動方向や間隔を変えてください。',tone:'warning'});return;}
    void commit({fixtures:current.fixtures.map(item=>item.id===id?candidate:item)});
  },[activeLevelIsLocked,selection,resolvedActiveLevelId,commit,showAlert]);

  const handleSurfaceFixtureEdgeAlign = useCallback((id:string,mode:SurfaceAlignMode,gapMm:number)=>{
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==id)return;
    const current=presentRef.current;
    const fixture=current.fixtures.find(item=>item.id===id&&item.levelId===resolvedActiveLevelId);
    const candidate=fixture&&planSurfaceFixtureEdgeAlignment(fixture,current.fixtures,mode,gapMm);
    if(!fixture||!candidate){void showAlert({title:'支持面上で整列できません',message:'有効な支持関係、天板外形、および同じ天板上の他機器との重なりを確認してください。',impact:'元の位置・寸法・回転・設置先は変更していません。',recovery:'整列方法や余白を変えるか、天板上の空きを確保してください。',tone:'warning'});return;}
    if(Math.abs(candidate.x-fixture.x)<1e-9&&Math.abs(candidate.y-fixture.y)<1e-9)return;
    void commit({fixtures:current.fixtures.map(item=>item.id===id?candidate:item)});
  },[activeLevelIsLocked,selection,resolvedActiveLevelId,commit,showAlert]);

  const handleSurfaceFixtureSideDuplicate = useCallback((id:string,side:SurfaceDuplicateSide,gapMm:number)=>{
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==id)return;
    const current=presentRef.current;
    const fixture=current.fixtures.find(item=>item.id===id&&item.levelId===resolvedActiveLevelId);
    const copy=fixture&&planSurfaceFixtureSideDuplicate(fixture,current.fixtures,uid('fix'),side,gapMm);
    if(!copy){void showAlert({title:'指定位置へ同面複製できません',message:'同じ支持面の指定位置に外形が収まることと、既存の機器との重なりを確認してください。',impact:'複製は追加せず、既存の位置・寸法・支持関係を変更していません。',recovery:'方向・間隔を変更するか、天板上の空きを確保してください。',tone:'warning'});return;}
    void commit({fixtures:[...current.fixtures,copy]});
    const nextSelection:EntitySelection={type:'fixture',id:copy.id};setSelection(nextSelection);setSelections([nextSelection]);
  },[activeLevelIsLocked,selection,resolvedActiveLevelId,commit,showAlert]);

  const handleSurfaceFixtureCenterTransfer = useCallback((id:string,targetId:string)=>{
    if(activeLevelIsLocked()||selection?.type!=='fixture'||selection.id!==id)return;
    const current=presentRef.current;
    const fixture=current.fixtures.find(item=>item.id===id&&item.levelId===resolvedActiveLevelId);
    const target=current.fixtures.find(item=>item.id===targetId&&item.levelId===resolvedActiveLevelId);
    const candidate=fixture&&target&&planSurfaceFixtureCenterTransfer(fixture,target,current.fixtures);
    if(!candidate){void showAlert({title:'指定支持面の中央へ移動できません',message:'現在と移動先の支持関係、天板外形、および指定中央の他機器との重なりを確認してください。',impact:'元の位置・寸法・回転・支持面は変更していません。',recovery:'別の支持面を選択するか、中央に必要な空きを確保してください。',tone:'warning'});return;}
    void commit({fixtures:current.fixtures.map(item=>item.id===id?candidate:item)});
  },[activeLevelIsLocked,selection,resolvedActiveLevelId,commit,showAlert]);

  const handleRepeatFurniture = useCallback((count: number) => {
    if (activeLevelIsLocked() || selection?.type !== 'fixture') return;
    const current = presentRef.current;
    const source = current.fixtures.find(item => item.id === selection.id && item.levelId === resolvedActiveLevelId);
    if (!source) return;
    const center = { x: source.x + source.width / 2, y: source.y + source.depth / 2 };
    const hostZone = current.zones.find(zone => zone.levelId === source.levelId && pointInPolygon(center, zonePolygon(zone)));
    const result = planRepeatedFurniture(source, count, {
      project: current.project, levelId: source.levelId, levels: current.levels, fixtures: current.fixtures,
      walls: current.walls, obstacles: current.obstacles, verticalConnections: current.verticalConnections, hostZone,
    }, () => uid('fix'));
    if (!result.ok) {
      void showAlert({
        title: 'まとめて複製できません',
        message: `追加する${count}件すべての有効な配置先を見つけられませんでした。`,
        impact: '複製は1件も追加せず、既存の図面は変更していません。',
        recovery: '追加数を減らすか、配置スペースを確保してからもう一度操作してください。',
        tone: 'warning',
      });
      return;
    }
    commit({ fixtures: [...current.fixtures, ...result.copies] });
    const last: EntitySelection = { type: 'fixture', id: result.copies[result.copies.length - 1].id };
    setSelection(last);
    setSelections([last]);
    if (result.reducedClearance) void showAlert({
      title: '複製時の配置間隔を縮めました',
      message: `追加${count}件の一部は通常の片側余裕を確保できず、探索条件を最小約${Math.round(result.minimumUsedClearanceM*1000)}mmに緩和しました。`,
      impact: '配置候補です。必要通路幅や法令適合は保証していません。',
      recovery: '必要な通路幅を確認して移動するか、元に戻してください。1回の操作で全件取り消せます。',
      tone: 'warning',
    });
  }, [activeLevelIsLocked, commit, resolvedActiveLevelId, selection, showAlert]);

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
      if (!source) return;
      const copy: Fixture = { ...source, id: uid('fix'), levelId: activeLevelId, x: source.x + 0.4, y: source.y + 0.4, supportFixtureId: undefined, locked: false };
      // Prefer the spot right next to the source rather than a half-overlapping +0.4 m offset.
      if (!settleNewFixture(copy, { x: source.x + source.width / 2 + source.width + 0.1, y: source.y + source.depth / 2 })) return;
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
      commit({ openings: [...current.openings, copy] });
      setSelection({ type: 'opening', id: copy.id });
    } else if (selection?.type === 'ceiling') {
      const source = current.ceilings.find((ceiling) => ceiling.id === selection.id && ceiling.levelId === resolvedActiveLevelId);
      if (!source) return;
      const copy: Ceiling = { ...source, id: uid('ceiling'), name: `${source.name}のコピー`, levelId: activeLevelId, x: source.x + 0.3, y: source.y + 0.3, locked: false };
      commit({ ceilings: [...current.ceilings, copy] });
      setSelection({ type: 'ceiling', id: copy.id });
    }
  }, [activeLevelId, activeLevelIsLocked, commit, resolvedActiveLevelId, selection, settleNewFixture]);

  const handleDelete = useCallback(() => {
    if (activeLevelIsLocked()) return;
    const current = presentRef.current;
    if (selection?.type === 'zone') {
      commit({ zones: current.zones.filter((zone) => zone.id !== selection.id || zone.levelId !== resolvedActiveLevelId) });
      setSelection(null);
    } else if (selection?.type === 'fixture') {
      commit({ fixtures: detachChildren(current.fixtures.filter((fixture) => fixture.id !== selection.id || fixture.levelId !== resolvedActiveLevelId), selection.id, resolvedActiveLevelId) });
      setSelection(null);
    } else if (selection?.type === 'obstacle') {
      commit({ obstacles: current.obstacles.filter((obstacle) => obstacle.id !== selection.id || obstacle.levelId !== resolvedActiveLevelId) });
      setSelection(null);
    } else if (selection?.type === 'wall') {
      const targetWall = current.walls.find((wall) => wall.id === selection.id && wall.levelId === resolvedActiveLevelId);
      const ambiguousHost = current.walls.some((wall) => wall.id === selection.id && wall.levelId !== resolvedActiveLevelId);
      commit({
        walls: current.walls.filter((wall) => wall.id !== selection.id || wall.levelId !== resolvedActiveLevelId),
        openings: targetWall && !ambiguousHost ? current.openings.filter((opening) => opening.hostWallId !== targetWall.id) : current.openings,
      });
      setSelection(null);
    } else if (selection?.type === 'opening') {
      const activeHosts = new Set(current.walls.filter((wall) => wall.levelId === resolvedActiveLevelId).map((wall) => wall.id));
      commit({ openings: current.openings.filter((opening) => opening.id !== selection.id || !activeHosts.has(opening.hostWallId)) });
      setSelection(null);
    } else if (selection?.type === 'ceiling') {
      commit({ ceilings: current.ceilings.filter((ceiling) => ceiling.id !== selection.id || ceiling.levelId !== resolvedActiveLevelId) });
      setSelection(null);
    }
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
    commit({
      zones: current.zones.filter((item) => item.levelId !== resolvedActiveLevelId || !ids('zone').has(item.id)),
      fixtures: nextFixtures,
      obstacles: current.obstacles.filter((item) => item.levelId !== resolvedActiveLevelId || !ids('obstacle').has(item.id)),
      walls: current.walls.filter((item) => item.levelId !== resolvedActiveLevelId || !wallIds.has(item.id)),
      openings: current.openings.filter((item) => !activeHostIds.has(item.hostWallId) || (!ids('opening').has(item.id) && (!wallIds.has(item.hostWallId) || ambiguousWallIds.has(item.hostWallId)))),
      ceilings: current.ceilings.filter((item) => item.levelId !== resolvedActiveLevelId || !ids('ceiling').has(item.id)),
    });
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
    if(rawContainsUnsupportedCeilingMount(raw,'autosave'))throw new Error(CEILING_MOUNT_UNSUPPORTED_MESSAGE);
    const doc = parseDocument(raw);
    if (!doc) throw new Error('対応していない形式です');
    const lockedNotice = presentRef.current.levels.some((level) => level.locked) ? 'ロック中の階を含む' : '';
    if (!await showConfirm({
      title: 'JSONでドキュメント全体を置き換えますか？',
      message: `${lockedNotice ? `${lockedNotice}現在のドキュメントを含め、` : '現在のドキュメントを'}読み込んだJSONで完全に置き換えます。`,
      impact: '現在のUndo/Redo履歴は破棄され、読み込んだドキュメントが新しい開始点になります。',
      recovery: 'この画面からは戻せません。必要な場合はキャンセルし、先にスナップショットまたはJSONを書き出してください。',
      tone: 'danger',
      confirmLabel: '読み込んで置き換える',
    })) return false;
    invalidateWalkthroughReplacement();
    dispatch({ type: 'reset', next: historyStateFromDocument(doc), reason: 'confirmed-document-import' });
    claimActiveLevel(doc.levels[0]?.id ?? 'level_ground', doc.levels);
    setSelection(null);
    setSelections([]);
    return true;
  }, [claimActiveLevel, showConfirm,invalidateWalkthroughReplacement]);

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
    const result = saveSnapshots([snapshot, ...snapshots]);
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
        message: result.reason === 'protected-recovery' ? '未対応の吊下げ配置を含む保存データを保護しています。' : result.reason === 'quota' ? '保存容量が不足しています。' : 'ブラウザのストレージを利用できません。',
        impact: '新しい復元ポイントは作成されていません。現在の図面は保持しています。',
        recovery: result.reason === 'protected-recovery' ? '対応バージョンで原本を開くか、再読み込みして保護原本を保存してください。' : result.reason === 'quota' ? '不要なスナップショットを削除するか、JSONを書き出してください。' : 'ストレージ設定を確認するか、JSONを書き出してください。',
        tone: 'warning',
      });
    }
  }, [showAlert, showPrompt, snapshots]);

  const handleRestoreSnapshot = useCallback(async (id: string) => {
    if (interactionModeRef.current === 'viewing') return;
    const snapshot = snapshots.find((item) => item.id === id);
    if (!snapshot) return;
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
    invalidateWalkthroughReplacement();
    dispatch({ type: 'restoreSnapshot', next: historyStateFromDocument(doc), reason: 'confirmed-snapshot-restore' });
    claimActiveLevel(doc.levels[0]?.id ?? 'level_ground', doc.levels);
    setSelection(null);
    setSelections([]);
  }, [claimActiveLevel, showConfirm, snapshots,invalidateWalkthroughReplacement]);

  const handleDeleteSnapshot = useCallback(async (id: string) => {
    const target = snapshots.find((item) => item.id === id);
    if (!target) return;
    if (!await showConfirm({
      title: 'スナップショットを削除しますか？',
      message: `復元ポイント「${target.label}」を削除します。`,
      impact: 'この復元ポイントは履歴メニューから利用できなくなります。現在の図面は変わりません。',
      recovery: 'この操作はUndoできません。必要なら先にJSONを書き出してください。',
      tone: 'danger',
      confirmLabel: '削除',
    })) return;
    const result = saveSnapshots(snapshots.filter((item) => item.id !== id));
    if (result.ok) setSnapshots(result.snapshots);
    else await showAlert({
      title: '削除を確定できません',
      message: result.reason === 'protected-recovery' ? '未対応の吊下げ配置を含む保存データを保護しています。' : result.reason === 'quota' ? '保存容量が不足しています。' : 'ブラウザのストレージを利用できません。',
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
      if(floorPointDraftRef.current)return; // Explicit canvas draft owns local keyboard until cancel/confirm.
      if(tenantConceptActiveRef.current)return; // Read-only conceptual renderer lease.
      if(document.querySelector('dialog.ventilation-authoring-dialog[open],dialog.tc-author-dialog[open],dialog.dimension-reference-app-dialog[open],dialog.custom-plate-reference-dialog[open]'))return; // Local draft owns keyboard; no parent fixture/history shortcuts.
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
          if (zone && !zone.locked) {
            commit(
              { zones: current.zones.map((item) => (item.id === zone.id && item.levelId === resolvedActiveLevelId ? { ...item, x: round2(zone.x + dx), y: round2(zone.y + dy) } : item)) },
              `nudge:${zone.id}`,
            );
          }
        } else if (selection.type === 'fixture') {
          const fixture = current.fixtures.find((item) => item.id === selection.id && item.levelId === resolvedActiveLevelId);
          if (fixture && !fixture.locked) {
            commit(
              {
                fixtures: applyFixturePatch(current.fixtures, fixture.id, { x: round2(fixture.x + dx), y: round2(fixture.y + dy) }, resolvedActiveLevelId),
              },
              `nudge:${fixture.id}`,
            );
          }
        } else if (selection.type === 'obstacle') {
          const obstacle = current.obstacles.find((item) => item.id === selection.id && item.levelId === resolvedActiveLevelId);
          if (obstacle && !obstacle.locked) {
            commit(
              {
                obstacles: current.obstacles.map((item) =>
                  item.id === obstacle.id && item.levelId === resolvedActiveLevelId ? { ...item, x: round2(obstacle.x + dx), y: round2(obstacle.y + dy) } : item,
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

  const requestThreeExport = useCallback(async (kind: 'glb' | 'png', cgOptions?: CgGlbExportOptions, cgOwner?: HistoryState): Promise<Blob> => {
    if(tenantConceptActiveRef.current)throw new Error('概念3D検証を閉じて通常3D出力を実行してください。');
    const assertCgOwner=()=>{if(cgOptions&&(kind!=='glb'||!cgOwner||presentRef.current!==cgOwner||frontageAuthoringLiveRef.current.topologyPending||frontageAuthoringLiveRef.current.rightTab!=='export'||gestureBaseRef.current))throw new Error('CG用GLBの設計が変更されました。現在の設計から再度出力してください');};
    assertCgOwner();
    setPendingThreeExports((current) => current + 1);
    try {
      const handle = await acquireThreeExportHandle();
      if(cgOptions){assertCgOwner();const blob=await handle.exportGlb(cgOptions);assertCgOwner();return blob;}
      return kind === 'glb' ? await handle.exportGlb() : await handle.capturePng();
    } finally {
      if (appMountedRef.current) setPendingThreeExports((current) => Math.max(0, current - 1));
    }
  }, [acquireThreeExportHandle]);

  const requestGlb = useCallback(() => requestThreeExport('glb'), [requestThreeExport]);
  const requestCgGlb = useCallback((options:CgGlbExportOptions) => requestThreeExport('glb',options,history.present), [requestThreeExport,history.present]);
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

  const handleSelectSupportFixture = useCallback((childId: string, supportId: string) => {
    if (selection?.type !== 'fixture' || selection.id !== childId ||
        activeLevelIdRef.current !== resolvedActiveLevelId) return;
    const current = presentRef.current;
    const child = current.fixtures.find(item => item.id === childId && item.levelId === resolvedActiveLevelId);
    const support = resolveInspectorSupportFixture(child, current.fixtures, supportId);
    if (!support) return;
    // Existing selection-only path: clear validation focus/multiselect without a design/history commit.
    handleOwnedSceneSelect({ type: 'fixture', id: support.id });
  }, [handleOwnedSceneSelect, resolvedActiveLevelId, selection]);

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

  // Private opt-in pilot: no ghost object is ever part of HistoryState or render/export inputs.
  const floorPointSequence=useRef(0);
  const floorPointDraftRef=useRef<FloorPointDraft|null>(null);
  const [floorPointDraft,setFloorPointDraft]=useState<FloorPointDraft|null>(null);
  const floorPointPending=useRef<{requestId:number;fixtureId:string;levelId:string;replacement:number;levelGeneration:number;modeGeneration:number}|null>(null);
  const floorPointStartAllowed=viewMode==='plan'&&viewSettings.layers.fixtures&&autosaveStatus!=='protected-recovery'&&!workspaceReadOnly&&!appDialog.open&&!dimensionReferenceSession&&!tenantConceptActive&&!tenantConceptIntent&&pendingThreeExports===0&&!focusMode&&rightTab==='edit'&&activeDrawer!=='left';
  const floorPointContinueAllowed=floorPointStartAllowed&&activeDrawer===null;
  const floorPointLive=useRef({history,documentValue,floorPointStartAllowed,floorPointContinueAllowed,resolvedActiveLevelId});
  floorPointLive.current={history,documentValue,floorPointStartAllowed,floorPointContinueAllowed,resolvedActiveLevelId};
  const floorPointSet=(draft:FloorPointDraft|null)=>{floorPointDraftRef.current=draft;setFloorPointDraft(draft);};
  const floorPointCancel=()=>floorPointSet(null);
  const floorPointCurrent=(draft:FloorPointDraft,live=floorPointLive.current)=>live.floorPointContinueAllowed&&draft.owner===live.history&&draft.owner.present===presentRef.current&&draft.lease.document===live.documentValue&&draft.lease.levelId===live.resolvedActiveLevelId&&draft.levelGeneration===levelSelectionGenerationRef.current&&draft.modeGeneration===interactionModeTransitionGenerationRef.current&&draft.replacement===walkthroughReplacementRef.current&&interactionModeRef.current==='editing'&&activeLevelIdRef.current===draft.lease.levelId&&!gestureBaseRef.current;
  const floorPointBegin=(presetId:string)=>{
    const live=floorPointLive.current;
    if(!live.floorPointStartAllowed||floorPointPending.current||gestureBaseRef.current||live.history.present!==presentRef.current)return;
    const epoch=++floorPointSequence.current;
    const result=beginFloorPointPlacement(live.documentValue,presetId,live.resolvedActiveLevelId,epoch);
    if(!result.ok){floorPointCancel();void showAlert({title:'図面指定で配置できません',message:'このモデル・現在階の原本条件を確認してください。',impact:'図面は変更していません。',recovery:'対応する登録モデルを選び直してください。',tone:'warning'});return;}
    floorPointSet({owner:live.history,lease:result.lease,levelGeneration:levelSelectionGenerationRef.current,modeGeneration:interactionModeTransitionGenerationRef.current,replacement:walkthroughReplacementRef.current,point:null,result:null,chosen:false,rotation:0,numericDirty:false});
    if(activeDrawer==='right')setRightPanelOpen(false);
  };
  const floorPointChoose=(point:FloorPointTicks|null,chosen:boolean)=>{
    const draft=floorPointDraftRef.current,live=floorPointLive.current;
    if(!draft||!floorPointCurrent(draft,live)){floorPointCancel();return;}
    if(!chosen&&(draft.chosen||draft.numericDirty))return;
    if(JSON.stringify(draft.point)===JSON.stringify(point)&&draft.chosen===chosen&&!draft.numericDirty)return;
    floorPointSet({...draft,point,result:point?previewFloorPointPlacement(draft.lease,live.documentValue,draft.lease.epoch,point,draft.rotation):null,chosen,numericDirty:false});
  };
  const floorPointNudge=(expectedEpoch:number,direction:FloorPointNudgeDirection,step:FloorPointNudgeStep)=>{
    const draft=floorPointDraftRef.current,live=floorPointLive.current;
    // A button rendered for an earlier lease must not nudge its replacement.
    if(!draft||draft.lease.epoch!==expectedEpoch)return;
    if(!floorPointCurrent(draft,live)||floorPointPending.current){floorPointCancel();return;}
    const point=floorPointNudgeTarget(draft,expectedEpoch,direction,step);
    if(point)floorPointChoose(point,true); // Re-preview only; explicit confirmation is unchanged.
  };
  const floorPointNumericEdit=()=>{
    const draft=floorPointDraftRef.current,live=floorPointLive.current;
    if(!draft||!floorPointCurrent(draft,live)||floorPointPending.current){floorPointCancel();return;}
    if(!draft.numericDirty)floorPointSet({...draft,numericDirty:true});
  };
  const floorPointRotate=()=>{
    const draft=floorPointDraftRef.current,live=floorPointLive.current;
    if(!draft||!floorPointCurrent(draft,live)||floorPointPending.current){floorPointCancel();return;}
    const rotation=nextFloorPointQuarterTurn(draft.rotation);
    floorPointSet({...draft,rotation,result:draft.point?previewFloorPointPlacement(draft.lease,live.documentValue,draft.lease.epoch,draft.point,rotation):null});
  };
  const floorPointConfirm=()=>{
    const draft=floorPointDraftRef.current,live=floorPointLive.current;
    // The app-level synchronous ref, not only a disabled panel button, owns this guard.
    if(draft?.numericDirty){if(!floorPointCurrent(draft,live))floorPointCancel();return;}
    if(!draft||!floorPointDraftMayCommit(draft)||draft.result?.ok!==true||!floorPointCurrent(draft,live)||floorPointPending.current){floorPointCancel();return;}
    const requestId=++floorPointSequence.current,fixtureId=uid('fix');
    floorPointPending.current={requestId,fixtureId,levelId:draft.lease.levelId,replacement:draft.replacement,levelGeneration:draft.levelGeneration,modeGeneration:draft.modeGeneration};
    floorPointCancel();
    dispatch({type:'commitFloorPointPilot',requestId,expectedHistory:draft.owner,epoch:draft.lease.epoch,lease:draft.lease,shown:draft.result,fixtureId});
  };
  useEffect(()=>{
    const pending=floorPointPending.current;if(!pending)return;
    const receipt=history.floorPointPilotReceipt;
    if(receipt?.requestId!==pending.requestId)return;
    floorPointPending.current=null;
    if(receipt.ok&&receipt.fixtureId===pending.fixtureId&&history.present.fixtures.some(f=>f.id===pending.fixtureId&&f.levelId===pending.levelId)&&pending.replacement===walkthroughReplacementRef.current&&pending.levelGeneration===levelSelectionGenerationRef.current&&pending.modeGeneration===interactionModeTransitionGenerationRef.current){
      const next={type:'fixture' as const,id:pending.fixtureId};setSelection(next);setSelections([next]);
    }
  },[history]);
  useEffect(()=>{
    const draft=floorPointDraftRef.current;
    if(draft&&!floorPointCurrent(draft))floorPointCancel();
  },[history,documentValue,resolvedActiveLevelId,floorPointContinueAllowed]);
  useEffect(()=>{
    const cancel=()=>{if(floorPointDraftRef.current)floorPointCancel();};
    const key=(e:KeyboardEvent)=>{if(!floorPointDraftRef.current)return;if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancel();}else if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase()))cancel();};
    window.addEventListener('blur',cancel);window.addEventListener('keydown',key,true);
    return ()=>{window.removeEventListener('blur',cancel);window.removeEventListener('keydown',key,true);};
  },[]);
  const floorPointCanvas:FloorPointPilotCanvasSession|undefined=floorPointDraft&&floorPointCurrent(floorPointDraft)?{
    presetId:floorPointDraft.lease.presetId,label:findAssetPreset(floorPointDraft.lease.presetId)?.label??floorPointDraft.lease.presetId,
    point:floorPointDraft.point,result:floorPointDraft.result,chosen:floorPointDraft.chosen,rotation:floorPointDraft.rotation,numericDirty:floorPointDraft.numericDirty,onNumericEdit:floorPointNumericEdit,onPoint:floorPointChoose,onNudge:(direction,step)=>floorPointNudge(floorPointDraft.lease.epoch,direction,step),onRotate:floorPointRotate,onCancel:floorPointCancel,onConfirm:floorPointConfirm,
  }:undefined;

  const walkthroughSidecar=useWalkthroughSidecarAppSession(documentValue,walkthroughReplacementEpoch,walkthroughReplacementRef,{
    viewMode,committedTemplate:viewSettings.template,rightTab:rightTab==='view'?'view':'other',
    panelAvailable:rightPanelOpen&&!focusMode&&activeDrawer!=='left',topologyPending,
    appDialogOpen:appDialog.open||!!dimensionReferenceSession,tenantConceptActive:tenantConceptActive||!!tenantConceptIntent,pendingThreeExports,
  });
  // One SAR350 case preview: ephemeral view state, independent from checkout/NKB and history.
  const [sar350Rotation,setSar350Rotation]=useState<Sar350TrialRotation>(180);
  const [sar350Draft,setSar350Draft]=useState<{owner:AppHistory;document:typeof documentValue;request:Sar350TrialRequest;preview:Sar350PlacementTrial}|null>(null);
  const sar350Selected=planningVisible&&rightTab==='view'&&viewMode==='plan'?reference?.gaps.find(g=>g.key===planningUI.selectedKey):undefined;
  const sar350Readout=sar350Selected&&reference&&referenceStatus?bl008ChilledReservationComparison(reference,sar350Selected,project,referenceStatus,resolvedActiveLevelId):null;
  const sar350Scope=!!(sar350Selected?.key==='chilled'&&sar350Readout?.state==='source-arithmetic-only'&&sar350Readout.scope==='open-front-multistage-reference'&&rightPanelOpen&&!focusMode&&activeDrawer!=='left');
  const sar350ReadOnly=workspaceReadOnly||appDialog.open||!!dimensionReferenceSession||tenantConceptActive||!!tenantConceptIntent||pendingThreeExports!==0;
  const sar350LiveRef=useRef({history,document:documentValue,scope:sar350Scope,readOnly:sar350ReadOnly,rotation:sar350Rotation,activeLevelId:resolvedActiveLevelId});
  sar350LiveRef.current={history,document:documentValue,scope:sar350Scope,readOnly:sar350ReadOnly,rotation:sar350Rotation,activeLevelId:resolvedActiveLevelId};
  const sar350ActiveDraft=sar350Scope&&!sar350ReadOnly&&sar350Draft?.owner===history&&sar350Draft.document===documentValue&&sar350Draft.request.rotationDeg===sar350Rotation&&sar350Draft.request.activeLevelId===resolvedActiveLevelId?sar350Draft:null;
  useEffect(()=>{if(sar350Draft&&!sar350ActiveDraft)setSar350Draft(null);if(!sar350Scope)setSar350Rotation(180);},[sar350Scope,sar350Draft,sar350ActiveDraft]);
  const sar350PreviewControls:Sar350PlacementPreviewControls|undefined=sar350Scope?{
    readOnly:sar350ReadOnly,rotation:sar350Rotation,trial:sar350ActiveDraft?.preview??null,
    onRotation:angle=>{const live=sar350LiveRef.current;if(!live.scope||live.readOnly||!SAR350_TRIAL_ROTATIONS.includes(angle))return;setSar350Rotation(angle);setSar350Draft(null);},
    onPreview:()=>{
      const live=sar350LiveRef.current;
      if(!appMountedRef.current||!live.scope||live.readOnly||interactionModeRef.current!=='editing'||live.history.present!==presentRef.current||activeLevelIdRef.current!==live.activeLevelId)return;
      const request:Sar350TrialRequest={activeLevelId:live.activeLevelId,gapKey:'chilled',rotationDeg:live.rotation,readOnly:false};
      const preview=sar350PlacementTrial(live.document,request);
      setSar350Draft({owner:live.history,document:live.document,request,preview});
    },
    onCancel:()=>setSar350Draft(null),
  }:undefined;
  // Checkout preview owns only ephemeral view state. No history action or fixture write.
  const [checkoutRotation,setCheckoutRotation]=useState<CheckoutTrialRotation>(0);
  const [checkoutDraft,setCheckoutDraft]=useState<{owner:AppHistory;document:typeof documentValue;request:CheckoutTrialRequest;preview:CheckoutPlacementTrial}|null>(null);
  const checkoutSelected=planningVisible&&rightTab==='view'&&viewMode==='plan'?reference?.gaps.find(g=>g.key===planningUI.selectedKey):undefined;
  const checkoutReadout=checkoutSelected&&reference&&referenceStatus?checkoutReservationComparison(reference,checkoutSelected,project,referenceStatus,resolvedActiveLevelId):null;
  const checkoutScope=!!(checkoutReadout?.state==='source-arithmetic-only'&&checkoutReadout.scope==='cvs'&&rightPanelOpen&&!focusMode&&activeDrawer!=='left');
  const checkoutReadOnly=workspaceReadOnly||appDialog.open||!!dimensionReferenceSession||tenantConceptActive||!!tenantConceptIntent||pendingThreeExports!==0;
  const checkoutLiveRef=useRef({history,document:documentValue,scope:checkoutScope,readOnly:checkoutReadOnly,rotation:checkoutRotation,activeLevelId:resolvedActiveLevelId});
  checkoutLiveRef.current={history,document:documentValue,scope:checkoutScope,readOnly:checkoutReadOnly,rotation:checkoutRotation,activeLevelId:resolvedActiveLevelId};
  const checkoutActiveDraft=checkoutScope&&!checkoutReadOnly&&checkoutDraft?.owner===history&&checkoutDraft.document===documentValue&&checkoutDraft.request.rotationDeg===checkoutRotation&&checkoutDraft.request.activeLevelId===resolvedActiveLevelId?checkoutDraft:null;
  useEffect(()=>{if(checkoutDraft&&!checkoutActiveDraft)setCheckoutDraft(null);if(!checkoutScope)setCheckoutRotation(0);},[checkoutScope,checkoutDraft,checkoutActiveDraft]);
  const checkoutPreviewControls:CheckoutPlacementPreviewControls|undefined=checkoutScope?{
    readOnly:checkoutReadOnly,rotation:checkoutRotation,trial:checkoutActiveDraft?.preview??null,
    onRotation:angle=>{const live=checkoutLiveRef.current;if(!live.scope||live.readOnly||!CHECKOUT_TRIAL_ROTATIONS.includes(angle))return;setCheckoutRotation(angle);setCheckoutDraft(null);},
    onPreview:()=>{
      const live=checkoutLiveRef.current;
      if(!appMountedRef.current||!live.scope||live.readOnly||interactionModeRef.current!=='editing'||live.history.present!==presentRef.current||activeLevelIdRef.current!==live.activeLevelId)return;
      const request:CheckoutTrialRequest={activeLevelId:live.activeLevelId,gapKey:'cash',rotationDeg:live.rotation,readOnly:false};
      const preview=checkoutPlacementTrial(live.document,request);
      setCheckoutDraft({owner:live.history,document:live.document,request,preview});
    },
    onCancel:()=>setCheckoutDraft(null),
  }:undefined;
  // UI-only trial ownership. No geometry, type, asset, cost or history changes until
  // explicit trial-add of one selected candidate. The memo timestamp belongs to this history.
  const [nkbRotation,setNkbRotation]=useState<NkbTrialRotation>(0);
  const [nkbDraft,setNkbDraft]=useState<{owner:AppHistory;request:NkbTrialRequest;preview:Nkb120PlacementTrial;issuedUpdatedAt:string}|null>(null);
  const [nkbPending,setNkbPending]=useState(false);
  const [nkbNotice,setNkbNotice]=useState<{projectId:string;gapKey:string;text:string;fixtureId?:string}|null>(null);
  const nkbPendingRef=useRef<{requestId:number;fixtureId:string;projectId:string;gapKey:string}|null>(null);
  const nkbSequence=useRef(0);
  const nkbSelected=planningVisible&&rightTab==='view'?planningUI.selectedKey:null;
  const nkbReadOnly=interactionMode!=='editing'||topologyPending||levels.some(l=>l.id===resolvedActiveLevelId&&l.locked)||resolvedActiveLevelId!==reference?.origin.sourceLevelId||referenceStatus!=='original-layout';
  const nkbScope=nkbSelected!==null&&['bread1','bread2'].includes(nkbSelected)&&!!reference?.gaps.some(g=>g.key===nkbSelected&&g.backlogIds.includes('BL-028'));
  const nkbLiveRef=useRef({history,nkbSelected,nkbScope,nkbReadOnly,nkbRotation,issuedUpdatedAt:documentValue.updatedAt});
  nkbLiveRef.current={history,nkbSelected,nkbScope,nkbReadOnly,nkbRotation,issuedUpdatedAt:documentValue.updatedAt};
  const nkbActiveDraft=nkbScope&&!nkbReadOnly&&nkbDraft?.owner===history&&nkbDraft.request.gapKey===nkbSelected&&nkbDraft.request.activeLevelId===resolvedActiveLevelId&&nkbDraft.request.rotationDeg===nkbRotation?nkbDraft:null;
  useEffect(()=>{if(nkbDraft&&!nkbActiveDraft)setNkbDraft(null);},[nkbDraft,nkbActiveDraft]);
  useEffect(()=>{
    const pending=nkbPendingRef.current,receipt=history.nkbTrialReceipt;
    if(!pending||!receipt||pending.requestId!==receipt.requestId)return;
    nkbPendingRef.current=null;setNkbPending(false);setNkbDraft(null);
    const valid=receipt.ok&&receipt.fixtureId===pending.fixtureId&&project.id===pending.projectId&&history.present.fixtures.some(f=>f.id===pending.fixtureId);
    setNkbNotice({projectId:pending.projectId,gapKey:pending.gapKey,...(valid?{fixtureId:pending.fixtureId}:{}),text:valid?'試験1台を追加済・要求は未充足。元に戻せます。':'図面が変わりました。再選択してください。'});
  },[history.nkbTrialReceipt,history.present,project.id]);
  const resetNkbTrial=()=>{if(!nkbPendingRef.current){setNkbDraft(null);setNkbNotice(null);setNkbRotation(0);}};
  const nkbControls:NkbPlacementTrialControls|undefined=nkbScope?{
    readOnly:nkbReadOnly,rotation:nkbRotation,trial:nkbActiveDraft?.preview??null,pending:nkbPending,
    notice:nkbNotice?.projectId===project.id&&nkbNotice.gapKey===nkbSelected&&(!nkbNotice.fixtureId||fixtures.some(f=>f.id===nkbNotice.fixtureId))?nkbNotice.text:null,
    onRotation:angle=>{if(nkbPendingRef.current||nkbLiveRef.current.nkbReadOnly||!NKB_TRIAL_ROTATIONS.includes(angle))return;setNkbRotation(angle);setNkbDraft(null);setNkbNotice(null);},
    onPreview:()=>{
      const live=nkbLiveRef.current;
      if(nkbPendingRef.current||!appMountedRef.current||interactionModeRef.current!=='editing'||live.nkbReadOnly||!live.nkbScope||!live.nkbSelected||live.history.present!==presentRef.current||activeLevelIdRef.current!==resolvedActiveLevelId)return;
      const request:NkbTrialRequest={activeLevelId:resolvedActiveLevelId,gapKey:live.nkbSelected,rotationDeg:live.nkbRotation,readOnly:false};
      const preview=nkb120PlacementTrial(nkbTrialAuthoringDocument(live.history.present,live.issuedUpdatedAt),request);
      setNkbDraft({owner:live.history,request,preview,issuedUpdatedAt:live.issuedUpdatedAt});setNkbNotice(null);
    },
    onCancel:()=>{if(!nkbPendingRef.current){setNkbDraft(null);setNkbNotice(null);}},
    onCommit:()=>{
      const live=nkbLiveRef.current,draft=nkbActiveDraft;
      if(!appMountedRef.current||nkbPendingRef.current||!draft||draft.preview.state!=='preview-only'||draft.owner!==live.history||live.history.present!==presentRef.current||activeLevelIdRef.current!==draft.request.activeLevelId||live.nkbReadOnly||interactionModeRef.current!=='editing'||live.nkbSelected!==draft.request.gapKey||live.nkbRotation!==draft.request.rotationDeg||live.issuedUpdatedAt!==draft.issuedUpdatedAt)return;
      // Reducer independently rechecks exact current history and fingerprint. No
      // generic automatic placement, fallback, native registry change or gap mutation.
      const requestId=++nkbSequence.current,fixtureId=uid('fix');
      nkbPendingRef.current={requestId,fixtureId,projectId:presentRef.current.project.id,gapKey:draft.request.gapKey};
      setNkbPending(true);
      dispatch({type:'commitNkbPlacementTrial',requestId,expectedHistory:live.history,issuedUpdatedAt:draft.issuedUpdatedAt,request:draft.request,preview:draft.preview,fixtureId});
    },
  }:undefined;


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
    const recoverySnapshot: Snapshot = {
      id: uid('snap'),
      label: `AAA基準案適用前 ${new Date().toLocaleString('ja-JP')}`,
      savedAt: new Date().toISOString(),
      document: documentValue,
    };
    const snapshotResult = saveSnapshots([recoverySnapshot, ...snapshots]);
    if (!snapshotResult.ok) {
      await showAlert({
        title: '復元ポイントを保存できません',
        message: snapshotResult.reason === 'protected-recovery' ? '未対応の吊下げ配置を含む保存データを保護しています。' : snapshotResult.reason === 'quota' ? '保存容量が不足しています。' : 'ブラウザのストレージを利用できません。',
        impact: '安全な復元ポイントを作成できないため、基準案は適用していません。',
        recovery: '不要なスナップショットを整理するか、JSONを書き出してから再試行してください。',
        tone: 'warning',
      });
      return;
    }
    setSnapshots(snapshotResult.snapshots);
    invalidateWalkthroughReplacement();
    dispatch({ type: 'replaceWithReference', next: historyStateFromDocument(replacement), reason: 'confirmed-golden-repair' });
    claimActiveLevel(replacement.levels[0]?.id ?? 'level_ground', replacement.levels);
    setAnalysisScopeMode('building');
    setSelection(null);
    setSelections([]);
    setValidationFocus(null);
    setActiveValidationIssueId(null);
  }, [claimActiveLevel, documentValue, goldenRepairMode, showAlert, showConfirm, snapshots,invalidateWalkthroughReplacement]);

  const totalArea = shellArea(project, resolvedActiveLevelId);
  const zonedArea = activeZones.reduce((sum, zone) => sum + zoneArea(zone), 0);
  const zonedRatio = totalArea > 0 ? clamp(zonedArea / totalArea, 0, 9.99) : 0;
  const errorCount = validation.issues.filter((issue) => issue.severity === 'error').length;

  return (
    <>
    <div className={`app interaction-${interactionMode}`} data-tenant-concept-active={tenantConceptActive?'true':undefined} inert={appDialog.open || undefined}>
      <Header
        inert={activeDrawer !== null||tenantConceptActive}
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
            inert={tenantConceptActive||undefined}
            modal={activeDrawer === 'left'}
            onClose={() => closeDrawer('left')}
            readOnly={workspaceReadOnly}
            readOnlyReason={topologyPending ? 'processing' : interactionMode === 'viewing' ? 'viewing' : 'level-lock'}
            sharedStructureReadOnly={sharedStructureReadOnly}
            lockedLevelNames={lockedLevelNames}
            project={project}
            zones={activeZones}
            identityEditorOpen={identityEditorOpen}
            onToggleIdentityEditor={open=>setIdentityDisclosure(current=>current.projectId===project.id&&current.open===open?current:{projectId:project.id,open})}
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
              floorPointPilot={floorPointCanvas}
              readOnly={workspaceReadOnly}
              sharedStructureReadOnly={sharedStructureReadOnly}
              interactionMode={interactionMode}
              activeLevelId={resolvedActiveLevelId}
              levelIds={levels.map((level) => level.id)}
              levels={levels}
              verticalConnections={verticalConnections}
              project={project}
              planningReservationDisplay={planningDisplay?{...planningDisplay,nkbTrial:nkbActiveDraft?.preview,checkoutTrial:checkoutActiveDraft?.preview,sar350Trial:sar350ActiveDraft?.preview}:undefined}
              tenantContextDisplay={tenantDisplay}
              zones={activeZones}
              fixtures={activeFixtures}
              fixtureTypes={fixtureTypes}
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
                  tenantConceptMaster={tenantConceptMaster}
                  tenantDepthSource={tenantConceptMaster?{project,levels,walls,openings,materials,fixtures,obstacles,ceilings}:undefined}
                  tenantConceptAllowed={!topologyPending&&pendingThreeExports===0&&activeDrawer===null}
                  onTenantConceptActiveChange={setTenantConceptSessionActive}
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
                  selectionCount={selections.length}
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
        {rightPanelOpen && !focusMode && <aside className="right-panel" aria-label="編集と検証" role={activeDrawer === 'right' ? 'dialog' : undefined} aria-modal={activeDrawer === 'right' || undefined} tabIndex={activeDrawer === 'right' ? -1 : undefined} inert={activeDrawer === 'left'||tenantConceptActive}>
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
                fixtureInputUnit={fixtureInputUnit}
                onChangeFixtureInputUnit={setFixtureInputUnit}
                readOnly={workspaceReadOnly}
                readOnlyReason={topologyPending ? 'processing' : interactionMode === 'viewing' ? 'viewing' : 'level-lock'}
                zones={activeZones}
                fixtures={activeFixtures}
                fixtureTypes={fixtureTypes}
                obstacles={activeObstacles}
                walls={activeWalls}
                openings={activeOpenings}
                ceilings={activeCeilings}
                materials={materials}
                selection={selection}
                selectedCount={selections.length}
                selectedWallReferenceAction={viewMode==='plan'&&tenantContext&&tenantContext.levelId===resolvedActiveLevelId&&selection?.type==='wall'&&selections.length===1&&selections[0]?.type==='wall'&&selections[0].id===selection.id&&walls.filter(w=>w.id===selection.id).length===1&&activeWalls.some(w=>w.id===selection.id)?
                  <TenantWallWorkReferenceDownload projectId={project.id} scene={{context:tenantContext,activeLevelId:resolvedActiveLevelId,levels,walls}} wallId={selection.id} disabled={topologyPending} modeToken={interactionMode}/>:undefined}
                selectedShellDimensionAction={viewMode==='plan'&&!topologyPending&&tenantContext&&tenantContext.levelId===resolvedActiveLevelId&&(selection?.type==='wall'||selection?.type==='opening')&&selections.length===1&&selections[0]?.type===selection.type&&selections[0].id===selection.id?
                  <><TenantShellDimensionReadout source={{project,levels,levelId:resolvedActiveLevelId,walls,openings,zones,selection:{type:selection.type,id:selection.id}}}/>
                    {selection.type==='wall'&&walls.filter(w=>w.id===selection.id).length===1&&activeWalls.some(w=>w.id===selection.id)&&
                      <RegisteredWallDesignReferenceDownload key={JSON.stringify([project.id,resolvedActiveLevelId,selection.id])} source={{project,levels,walls,openings,materials}} activeLevelId={resolvedActiveLevelId} wallId={selection.id} disabled={topologyPending} modeToken={interactionMode}/>}</>:undefined}
                selectedCheckoutReferenceAction={viewMode==='plan'&&!topologyPending&&pendingThreeExports===0&&rightPanelOpen&&!focusMode&&activeDrawer!=='left'&&!appDialog.open&&!dimensionReferenceSession&&!tenantConceptActive&&!tenantConceptIntent&&selectedFixture?.assetPresetId==='storeexpress-61-830-18-1-white-smalltop-open-h1100'&&selectedFixture.shapeKey==='checkout-smalltop-open-reference'&&selection?.type==='fixture'&&selections.length===1&&selections[0]?.type==='fixture'&&selections[0].id===selectedFixture.id?
                  <CheckoutSupportReferenceSession scope={{document:documentValue,owner:history,present:history.present,presentRef,replacementEpoch:walkthroughReplacementEpoch,replacementRef:walkthroughReplacementRef,levelGeneration:levelSelectionGenerationRef.current,levelGenerationRef:levelSelectionGenerationRef,modeGeneration:interactionModeTransitionGenerationRef.current,modeGenerationRef:interactionModeTransitionGenerationRef,activeLevelId:resolvedActiveLevelId,hostId:selectedFixture.id,modeToken:interactionMode+':'+activeLevelLocked+':'+selectedFixture.locked}}/>:undefined}
                selectedKzShelfReferenceAction={viewMode==='plan'&&!topologyPending&&pendingThreeExports===0&&rightPanelOpen&&!focusMode&&activeDrawer!=='left'&&!appDialog.open&&!dimensionReferenceSession&&!tenantConceptActive&&!tenantConceptIntent&&selectedFixture?.assetPresetId==='storeexpress-61-535-29-1-black-board-double'&&selectedFixture.shapeKey==='gondola-double-board-empty-static'&&selection?.type==='fixture'&&selections.length===1&&selections[0]?.type==='fixture'&&selections[0].id===selectedFixture.id?
                  <KzOptionalShelfReferenceSession scope={{document:documentValue,owner:history,present:history.present,presentRef,replacementEpoch:walkthroughReplacementEpoch,replacementRef:walkthroughReplacementRef,levelGeneration:levelSelectionGenerationRef.current,levelGenerationRef:levelSelectionGenerationRef,modeGeneration:interactionModeTransitionGenerationRef.current,modeGenerationRef:interactionModeTransitionGenerationRef,activeLevelId:resolvedActiveLevelId,hostId:selectedFixture.id,modeToken:interactionMode+':'+activeLevelLocked+':'+selectedFixture.locked}}/>:undefined}
                onSelectSupportFixture={handleSelectSupportFixture}
                onChangeFixtureSupport={handleChangeFixtureSupport}
                onSurfaceFixtureEdgeAlign={handleSurfaceFixtureEdgeAlign}
                onSurfaceFixtureLocalNudge={handleSurfaceFixtureLocalNudge}
                onSurfaceFixtureSideDuplicate={handleSurfaceFixtureSideDuplicate}
                onSurfaceFixtureCenterTransfer={handleSurfaceFixtureCenterTransfer}
                onApplyPreciseSurfaceHeading={handleApplyPreciseSurfaceHeading}
                showcaseUpgradeStatus={showcaseUpgradeStatus}
                modelReferenceStatus={selectedModelReference}
                geometryReferenceAdmission={geometryReferenceAdmission}
                geometryReferenceContextBlock={geometryReferenceBlock}
                geometryReferenceModeToken={viewMode+':'+interactionMode}
                onUpgradeLateralShowcase={handleUpgradeLateralShowcase}
                nocriaUpgradeStatus={nocriaUpgradeStatus}
                onUpgradeNocria={handleUpgradeNocria}
                onChangeFixtureWallHost={handleChangeFixtureWallHost}
                onChangeWallMountElevation={handleChangeWallMountElevation}
                onPreciseFixtureNudge={handlePreciseFixtureNudge}
                onCheckFloorCenter={checkFloorCenter}
                onApplyFloorCenter={handleApplyFloorCenter}
                onCheckFloorHeading={checkFloorHeading}
                onApplyFloorHeading={handleApplyFloorHeading}
                onCheckFloorFixtureWallGap={checkFloorFixtureWallGap}
                onFloorFixtureWallGap={handleFloorFixtureWallGap}
                onCheckFloorFixtureDuplicate={checkFloorFixtureDuplicate}
                onFloorFixtureDuplicate={handleFloorFixtureDuplicate}
                onCheckFloorFixturePeerGap={checkFloorFixturePeerGap}
                onFloorFixturePeerGap={handleFloorFixturePeerGap}
                onCheckFloorFixtureReferenceAlign={checkFloorReferenceAlignment}
                onFloorFixtureReferenceAlign={handleFloorFixtureReferenceAlign}
                storeyHeight={levels.find(level=>level.id===resolvedActiveLevelId)?.height}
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
                floorPointPilot={{enabled:floorPointStartAllowed,onBegin:floorPointBegin,presence:(id)=>inspectCatalogPresetPlacementPresence(documentValue,id,resolvedActiveLevelId,selectedFixture?.id)}}
                onAddObstacle={handleAddObstacle}
                onAddWall={handleAddWall}
                onAddOpening={handleAddOpening}
                onAddCeiling={handleAddCeiling}
                onDuplicate={handleDuplicate}
                onRepeatFurniture={handleRepeatFurniture}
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
            {mobileLayout && rightTab === 'view' && viewMode==='plan' && reference && referenceStatus && <PlanningReservationPanel
              reference={reference} status={referenceStatus} project={project} activeLevelId={resolvedActiveLevelId} visible={planningVisible}
              selectedKey={planningVisible?planningUI.selectedKey:null}
              nkbTrialControls={nkbControls}
              checkoutPreviewControls={checkoutPreviewControls}
              sar350PreviewControls={sar350PreviewControls}
              mbcoDocument={documentValue}
              onToggle={()=>{resetNkbTrial();setPlanningUI({reference,visible:!planningVisible,selectedKey:null});}}
              onSelect={key=>{if(key!==planningUI.selectedKey)resetNkbTrial();setPlanningUI({reference,visible:true,selectedKey:key});}}
            />}
            {rightTab === 'view' && viewMode==='plan' && <TenantContextAuthoring
              state={{projectId:project.id,context:tenantContext,levels,activeLevelId:resolvedActiveLevelId,layouts:project.tenantFrontageLayouts,readOnly:interactionMode==='viewing'||topologyPending}}
              onSave={saveTenantContextDraft}
            />}
            {rightTab === 'view' && viewMode==='plan' && tenantContext && <TenantContextPanel
              context={tenantContext} levels={levels} activeLevelId={resolvedActiveLevelId} visible={tenantVisible}
              referenceScene={{fixtures,walls,ceilings,openings}}
              fixedReferenceAuthoring={tenantContext.levelId===resolvedActiveLevelId?<TenantFixedReferenceAuthoring
                state={{source:history.present,activeLevelId:resolvedActiveLevelId,readOnly:interactionMode==='viewing'||topologyPending}}
                onSave={saveTenantFixedReferenceDraft}/>:undefined}
              selectedEdgeId={tenantVisible?tenantUI.selectedEdgeId:null}
              onToggle={()=>setTenantUI({context:tenantContext,visible:!tenantVisible,selectedEdgeId:null})}
              onSelectEdge={id=>setTenantUI({context:tenantContext,visible:true,selectedEdgeId:id})}
            />}
            {rightTab === 'view' && viewMode==='plan' && interactionMode==='editing' && fixedReferencePanelAvailable && tenantContext && fixedReferenceNotice?.history===history && fixedReferenceNotice.levelId===resolvedActiveLevelId && <p role="status" className="hint" data-role="tenant-fixed-reference-receipt">貸主固定参照を記録しました</p>}
            {rightTab === 'view' && tenantVisible && tenantContext && <TenantFrontageReference
              context={tenantContext} levels={levels} activeLevelId={resolvedActiveLevelId} selectedEdgeId={tenantUI.selectedEdgeId}
              layouts={project.tenantFrontageLayouts}
              comparisonScene={{projectId:project.id,activeLevelId:resolvedActiveLevelId,context:tenantContext,layouts:project.tenantFrontageLayouts,levels,walls,openings}}
              onOpenThreeConcept={openTenantConceptWorkspace}
            />}
            {rightTab === 'view' && viewMode==='plan' && tenantVisible && tenantContext && <TenantEntranceRevealDetailDownload
              source={{project,levels,walls,openings,materials,fixtures,obstacles,ceilings,fixtureTypes,assets}}
              activeLevelId={resolvedActiveLevelId} selectedEdgeId={tenantUI.selectedEdgeId} disabled={topologyPending}
            />}
            {rightTab === 'view' && tenantVisible && tenantContext && <TenantFrontageAuthoring
              state={{projectId:project.id,context:tenantContext,levels,activeLevelId:resolvedActiveLevelId,selectedEdgeId:tenantUI.selectedEdgeId,
                layouts:project.tenantFrontageLayouts,readOnly:interactionMode==='viewing'||topologyPending}}
              onSave={saveTenantFrontageDraft}
            />}
            {rightTab === 'view' && viewMode==='plan' && <VentilationMountAuthoring
              references={project.ventilationMountReferencesV1} planViewActive={true}
              scene={{projectId:project.id,activeLevelId:resolvedActiveLevelId,readOnly:interactionMode==='viewing'||topologyPending,levels,walls,ceilings,openings}}
              onSave={saveVentilationMountDraft}
            />}
            {rightTab === 'view' && viewMode==='plan' && project.ventilationMountReferencesV1!==undefined && <VentilationMountReferencePanel
              references={project.ventilationMountReferencesV1}
              scene={{projectId:project.id,activeLevelId:resolvedActiveLevelId,readOnly:true,levels,walls,ceilings,openings}}
            />}
            {!mobileLayout && rightTab === 'view' && viewMode==='plan' && reference && referenceStatus && <PlanningReservationPanel
              reference={reference} status={referenceStatus} project={project} activeLevelId={resolvedActiveLevelId} visible={planningVisible}
              selectedKey={planningVisible?planningUI.selectedKey:null}
              nkbTrialControls={nkbControls}
              checkoutPreviewControls={checkoutPreviewControls}
              sar350PreviewControls={sar350PreviewControls}
              mbcoDocument={documentValue}
              onToggle={()=>{resetNkbTrial();setPlanningUI({reference,visible:!planningVisible,selectedKey:null});}}
              onSelect={key=>{if(key!==planningUI.selectedKey)resetNkbTrial();setPlanningUI({reference,visible:true,selectedKey:key});}}
            />}
            {rightTab === 'view' && viewMode==='plan' && tenantContext && <TenantHeightLimitAuthoring
              state={{source:history.present,activeLevelId:resolvedActiveLevelId,readOnly:interactionMode==='viewing'||topologyPending}}
              onSave={saveTenantHeightLimitDraft}
            />}
            {rightTab === 'view' && viewMode==='plan' && tenantContext && <TenantExhaustHandoffAuthoring
              state={{source:history.present,activeLevelId:resolvedActiveLevelId,readOnly:interactionMode==='viewing'||topologyPending}}
              onSave={saveTenantExhaustHandoffDraft}
            />}
            {rightTab === 'view' && viewMode==='plan' && (tenantContext!==undefined || project.tenantServiceReferenceLinksV1!==undefined || project.tenantAirReturnHandoffReferencesV1!==undefined) && <TenantServiceReferencePanel
              key={project.id+':'+(tenantContext?.id??'no-context')+':'+resolvedActiveLevelId}
              state={{scene:{projectId:project.id,context:tenantContext,activeLevelId:resolvedActiveLevelId,levels,walls,openings,ceilings,ventilationMountReferences:project.ventilationMountReferencesV1,airReturnHandoffs:project.tenantAirReturnHandoffReferencesV1},links:project.tenantServiceReferenceLinksV1,readOnly:interactionMode==='viewing'||topologyPending}}
              onSave={saveTenantServiceReferenceDraft}
            />}
            {rightTab === 'view' && (
              <ViewPanel
                readOnly={interactionMode === 'viewing'}
                viewMode={viewMode}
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
                walkthroughSidecar={<WalkthroughSidecarPanel {...walkthroughSidecar}/>}
                onImportAsset={handleImportAsset}
                modelImportDisabled={selectedFixtureIsReadOnly}
                selectedFixtureName={selectedFixture?.name}
                selectedFixtureAssetId={selectedFixtureAssetId}
                assetUsage={assetUsage}
                onAssignModelAsset={handleAssignModelAsset}
                onDeleteModelAsset={handleDeleteModelAsset}
                onUpdateUnderlay={updateUnderlay}
                onDeleteUnderlay={removeUnderlay}
                onAddLevel={addLevel}
                onUpdateLevel={updateLevel}
                onAddVerticalConnection={addVerticalConnection}
                onUpdateVerticalConnection={updateVerticalConnection}
                onDeleteVerticalConnection={deleteVerticalConnection}
              />
            )}
            {rightTab === 'check' && viewMode==='plan' && tenantContext!==undefined && <TenantConstraintAuditPanel
              key={tenantContext.id+':'+resolvedActiveLevelId}
              scene={{context:tenantContext,activeLevelId:resolvedActiveLevelId,levels,fixtures,walls,ceilings,openings}}
              selectedFixtureId={selection?.type==='fixture'?selection.id:null}
              selectionDisabled={topologyPending}
              onSelectFixture={id=>handleOwnedSceneSelect({type:'fixture',id})}
            />}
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
              <>
                <div className="dimension-reference-entry">
                  <button type="button" className="secondary wide" aria-haspopup="dialog" disabled={topologyPending||pendingThreeExports>0||appDialog.open||tenantConceptActive||!!dimensionReferenceSession} onClick={event=>setDimensionReferenceSession({document:documentValue,levelId:resolvedActiveLevelId,opener:event.currentTarget})}>寸法参考候補（別作業）</button>
                </div>
                <ExportPanel readOnly={interactionMode === 'viewing'} document={documentValue} activeLevelId={resolvedActiveLevelId} validation={activeExportValidation} requestGlb={requestGlb} requestCgGlb={topologyPending?undefined:requestCgGlb} requestThreePng={requestThreePng} onImport={handleImport} />
              </>
            )}
          </div>
        </aside>}
      </main>
      <footer className="status-bar" aria-live="polite" inert={activeDrawer !== null}>
        <span className="status-area">
          <span className="status-wide"><span className="status-level-name" title={activeLevel?.name ?? '階'}>{activeLevel?.name ?? '階'}</span><span className="status-area-values"> · 区画 {totalArea.toFixed(1)}㎡ ／ ゾーン計 {zonedArea.toFixed(1)}㎡（{Math.round(zonedRatio * 100)}%）</span></span>
          <span className="status-compact"><span className="status-level-name" title={activeLevel?.name ?? '階'}>{activeLevel?.name ?? '階'}</span><span className="status-area-values"> · {totalArea.toFixed(0)}㎡ · {Math.round(zonedRatio * 100)}%</span></span>
        </span>
        <span className="status-counts">ゾーン {activeZones.length} ・ 什器 {activeFixtures.length}{activeObstacles.length > 0 ? ` ・ 障害物 ${activeObstacles.length}` : ''}</span>
        <span className={validationPending ? 'score fair' : validation.score >= 80 ? 'score good' : validation.score >= 55 ? 'score fair' : 'score poor'} title="計画の検証スコアです。施工・個別機器の取付適合を保証するものではありません。">
          {validationPending ? '検証更新中…' : `計画検証スコア ${validation.score}`} · {scopedAnalysisInput.scope.kind === 'active-level' ? <><span aria-hidden="true">現在階</span><span className="sr-only">現在階: {activeLevel?.name ?? '現在階'}</span></> : '全館'}
        </span>
        <span className={`autosave-status${autosaveStatus === 'quota' || autosaveStatus === 'unavailable' || autosaveStatus === 'protected-recovery' ? ' error' : ' dim'}`}>{autosaveStatus === 'pending' ? '自動保存: 保存中…' : autosaveStatus === 'saved' ? '自動保存: 保存済み' : autosaveStatus === 'protected-recovery' ? '自動保存停止: 原本保護' : autosaveStatus === 'quota' ? '自動保存失敗: 容量不足' : autosaveStatus === 'unavailable' ? '自動保存失敗: ストレージ利用不可' : '自動保存: 待機中'}</span>
        {autosaveStatus==='protected-recovery'&&<button type="button" className="secondary" onClick={()=>{const record=readProtectedCeilingMountRecovery().find(item=>item.kind==='autosave');if(record)downloadProtectedCeilingMountRecord(record);}}>保護原本を保存</button>}
        {focusMode && <span className="workspace-state">集中表示</span>}
        {topologyPending && <span className="workspace-state"><span className="status-wide">壁・開口を再構築中…</span><span className="status-compact">再構築中…</span></span>}
        {interactionMode === 'viewing' && <span className="workspace-state viewing"><span className="status-wide">閲覧モード · 編集保護</span><span className="status-compact">閲覧 · 保護</span></span>}
        {activeLevelLocked && <span className="workspace-state"><span className="status-wide">階ロック中 · 解除まで編集不可</span><span className="status-compact">階ロック</span></span>}
      </footer>
    </div>
    {dimensionReferenceSession&&<DimensionReferenceAppDialog session={dimensionReferenceSession} currentDocument={documentValue} currentLevelId={resolvedActiveLevelId} onClose={()=>setDimensionReferenceSession(null)}/>}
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

export function historyStateFromDocument(doc: FloorplanDocument): HistoryState {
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
