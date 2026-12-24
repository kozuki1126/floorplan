import { forwardRef, useEffect, useImperativeHandle, useId, useMemo, useRef, useState } from 'react';
import { Box, Eye, EyeOff, Footprints, Layers3, Magnet, Move3D, Rotate3D, RotateCw, Scan, View } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clone as cloneSkinnedObject } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { ZONE_KINDS } from '../data/templates';
import { FIXTURE_KINDS, isTableOnlyFixture } from '../data/fixtures';
import { resolveAssetRenderProfile } from '../data/fixtureAssets';
import { OBSTACLE_KINDS } from '../data/obstacles';
import { pointInPolygon, shellPolygon, snapValue, zoneArea, zoneCentroid, zonePolygon } from '../lib/geometry';
import { normalizeProjectFootprintV4, resolveFootprintSetV4 } from '../lib/projectFootprintV4';
import { fixturePlacementBaseElevation, fixturePlacementMode, mshcRampNominal, isMgtxNominalReference, mgtxNominal, isSarOpenGlassReference, sarOpenGlassNominal, isRftColdFreezerReference, rftColdFreezerNominal, isVisualOnlyQt300, qt300Nominal, hasValidQt300Support, isVisualOnlyQt30h, qt30hNominal, hasValidQt30hSupport, BILLY_PRESET_ID, isBillyAnchoringReference, isBillyKnownFamily, billyNominal, hasGroundedGeometricSupport, hasValidWallFixtureHost, hasValidCeilingPanelHost, XFX_LIGHT_PRESET_ID, isVisualOnlyXfxLight, xfxLightNominal, hasValidDirectCeilingReferenceHost, unconfirmedDirectCeilingReferenceIds } from '../lib/fixturePlacement';
import { createGltfCompatibleMaterial, exportDrawableDataTexture } from '../lib/gltfMaterialCompatibility';
import { deduplicateEmbeddedGlbImages } from '../lib/glbImageDedup';
import { snapFixturePosition, snapRectPosition } from '../lib/magnetSnap';
import { getAssetBlob } from '../lib/assetStore';
import { builtinAssetForPreset, builtinManifestForPreset } from '../lib/builtinAssets';
import { authenticateVerifiedNativeAsset, type VerifiedNativeAsset } from '../lib/verifiedImportRegistry';
import { auditThreeShaderLease } from '../lib/threeShaderLeaseAdapter';
import { releaseShaderMaterialLease, SOFTWARE_SHADER_LEASE_CAP } from '../lib/shaderMaterialLease';
import { stageAtomicNativePreview, validateNativeBatchPlan, verifyNativeBatchEvidence } from '../lib/atomicNativePreview';
import { verifiedImportedFixtureScale } from '../lib/verifiedImportScale';
import { decideCameraViewRequest, isSafeSelectedNdc, validateCameraViewToken, type CameraViewFrame, type CameraViewToken } from '../lib/cameraViewContract';
import { levelElevation, levelHeight, levelWorldY } from '../lib/levels';
import { buildOpeningPlanGeometry, resolveOpeningPlanSemantics } from '../lib/openingGeometry2D';
import {
  buildExteriorShellSegments2D,
  deriveExteriorOpeningPlans2D,
  type ExteriorOpeningPlan2D,
  type ExteriorShellSegment2D,
} from '../lib/storefrontPlan2D';
import {
  applyArchitecturalMacroResponse,
  createFixtureContactShadow,
  createProceduralFloorMaterial,
  FIXTURE_CONTACT_SHADOW_VISUAL_PROFILE,
} from '../lib/threeMaterials';
import {
  bindProceduralMaterialMaps,
  clearProceduralMaterialMapCache,
  createProceduralMaterialTextureSet,
  prewarmProceduralMaterialMapData,
  PROCEDURAL_PBR_MACRO_RESPONSE_GATES,
  PROCEDURAL_PBR_PRESETS,
  type ProceduralPbrProfile,
  type ProceduralMaterialTextureSources,
} from '../lib/proceduralMaterialMaps';
import { installRgba8MipChain } from '../lib/textureMipChain';
import {
  deriveProgressiveDetailedCorePolicy,
  deriveRenderingPolicy,
  RENDERING_FIXTURE_THRESHOLDS,
  renderingResourceDecision,
  shouldCreateRenderingResource,
  viewTemplateAllowsVisualizationStaging,
  type InteractionMode,
  type PbrQuality,
  type RenderingPolicy,
} from '../lib/renderingPolicy';
import {
  bindQualityTransitionTiming,
  formatQualityTransitionElapsedMs,
  preserveMatchingOptimisticQualityTransition,
  QUALITY_TRANSITION_DATA_ATTRIBUTES,
  qualityReadyMilestonesForStage,
  qualityTransitionElapsedMs,
  resetQualityTransitionMilestoneAttributes,
  type BoundQualityTransitionTiming,
  type InteractionModeTransitionTiming,
  type QualityTransitionMilestone,
} from '../lib/qualityTransitionTiming';
import type { AssetModel, Ceiling, EntitySelection, Fixture, FixtureTypeDefinition, FootprintRingV4, FootprintSetV4, GestureFinalUpdate, Level, MaterialDefinition, Obstacle, Opening, Point, SceneExportHandle, Selection, StoreProject, ValidationFocus, VerticalConnection, ViewSettings, Wall, Zone } from '../types';
import {
  deriveVerticalConnectionDesign,
  deriveVerticalCirculationDesign,
  findVerticalRequiredFootprintConflicts,
  type ElevatorVerticalConnectionDesign,
  type StairVerticalConnectionDesign,
  type VerticalConnectionDesign,
} from '../lib/verticalCirculationDesign';
import { analyzeVerticalFootprintSafety } from '../lib/verticalFootprintSafety';
import {
  runCooperativeJobGraph,
  type CooperativeJob,
  type CooperativeJobGraphStats,
} from '../lib/cooperativeJobGraph';
import {
  createFacadeEdgeId,
  deriveFacadeDesign,
  facadeStoreyRoleForLevel,
  type FacadeDesign,
} from '../lib/facadeDesign';
import {
  resolveFacadeMaterialProfiles,
  type FacadeMaterialProfile,
  type FacadeMaterialRole,
} from '../lib/facadeMaterialProfiles';
import {
  deriveFacadeAssembly,
  facadeOpeningIntervalsFromPlans,
  type FacadeAssembly,
  type FacadeAssemblyElement,
  type FacadeOpeningIntervalMm,
  type FacadeStoreyRole,
} from '../lib/facadeAssembly';
import { resolveWallJoints, trimSolidInterval } from '../lib/wallJoints2D';

interface ThreePreviewProps {
  project: StoreProject;
  levels: Level[];
  verticalConnections?: VerticalConnection[];
  activeLevelId: string;
  zones: Zone[];
  fixtures: Fixture[];
  fixtureTypes: FixtureTypeDefinition[];
  obstacles: Obstacle[];
  walls: Wall[];
  openings: Opening[];
  ceilings: Ceiling[];
  materials: MaterialDefinition[];
  assets: AssetModel[];
  viewSettings: ViewSettings;
  interactionMode: InteractionMode;
  interactionModeTransitionTiming?: InteractionModeTransitionTiming | null;
  selection: Selection;
  validationFocus?: ValidationFocus | null;
  readOnly: boolean;
  snapEnabled: boolean;
  snapStep: number;
  onSceneReady?: () => void;
  onSceneDisposed?: () => void;
  onToggleSnap: () => void;
  onSelect: (selection: Selection, additive?: boolean) => void;
  onBeginGesture: () => void;
  onEndGesture: (finalUpdate?: GestureFinalUpdate) => void;
  onUpdateZone: (id: string, patch: Partial<Zone>) => void;
  onUpdateFixture: (id: string, patch: Partial<Fixture>) => void;
  onUpdateObstacle: (id: string, patch: Partial<Obstacle>) => void;
}

export type CameraPreset = 'iso' | 'top' | 'front' | 'walk';
export type ViewportCameraMemory = Readonly<{
  position: readonly [number, number, number];
  quaternion: readonly [number, number, number, number];
  target: readonly [number, number, number];
  zoom: number;
  viewOffset: readonly [number, number, number, number, number, number] | null;
  preset: CameraPreset;
  userAdjusted: boolean;
}>; 

export type CameraRefitTrigger = 'viewport-resize' | 'content-bounds' | 'preset' | 'home' | 'automatic-memory';

/**
 * Automatic cameras follow the current viewport and visible model bounds. A camera the user has
 * deliberately orbited/panned/zoomed is projection-adjusted only until an explicit preset/Home
 * request takes ownership again.
 */
export function firstLiveProgramProfile(before: ReadonlySet<number> | undefined, after: readonly Readonly<{ id: number; name?: string }>[] | null | undefined) {
  if (!before || !after) return null;
  return { before: before.size, after: after.length, added: after.filter(p => !before.has(p.id)).map(p => ({ id: p.id, name: p.name ?? '' })) };
}

export function shouldRefitLiveCamera(
  userAdjusted: boolean,
  preset: CameraPreset,
  trigger: CameraRefitTrigger,
): boolean {
  if (trigger === 'preset' || trigger === 'home') return true;
  if (trigger === 'automatic-memory') return !userAdjusted;
  return !userAdjusted && preset !== 'walk';
}

const viewportCameraMemory = new Map<string, ViewportCameraMemory>();
const VIEWPORT_CAMERA_MEMORY_LIMIT = 8;

function rememberViewportCamera(
  projectId: string,
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  controls: OrbitControls,
  preset: CameraPreset,
  userAdjusted: boolean,
): void {
  if (!projectId) return;
  viewportCameraMemory.delete(projectId);
  viewportCameraMemory.set(projectId, {
    position: [camera.position.x, camera.position.y, camera.position.z],
    quaternion: [camera.quaternion.x, camera.quaternion.y, camera.quaternion.z, camera.quaternion.w],
    target: [controls.target.x, controls.target.y, controls.target.z],
    zoom: camera.zoom,
    viewOffset: camera instanceof THREE.PerspectiveCamera && camera.view?.enabled
      ? [camera.view.fullWidth, camera.view.fullHeight, camera.view.offsetX, camera.view.offsetY, camera.view.width, camera.view.height]
      : null,
    preset,
    userAdjusted,
  });
  while (viewportCameraMemory.size > VIEWPORT_CAMERA_MEMORY_LIMIT) {
    const oldest = viewportCameraMemory.keys().next().value as string | undefined;
    if (!oldest) break;
    viewportCameraMemory.delete(oldest);
  }
}

export const WALK_CAMERA_VERTICAL_FOV = 67;
export const ISO_LIVE_PRESENTATION_SCALE = 1.015;
export const CAMERA_FRAME_SAFE_NDC = 0.92;
const CAMERA_FRAME_FIT_SCALE = 0.9;
export type RenderLod = 'fast' | 'detailed';
type TransformMode = 'move' | 'rotate';
export type LevelDisplayMode = 'active-only' | 'ghost' | 'all';
export const THREE_ARIA_KEY_SHORTCUTS = 'W A S D ArrowUp ArrowDown ArrowLeft ArrowRight Q E + - N P [ ] Home';
export const SCENE_ASSET_TIMEOUT_MS = 20_000;
export type SceneReadinessStatus = { pending: number; failures: number; cancellations: number };
export type SceneReadinessTrackOptions = { timeoutMs?: number; onCancel?: () => void };

export function threeQualitySwitchPhase(
  committedKey: string,
  releasedKey: string,
  requestedKey: string,
  retainedFailureKey = '',
): 'ready' | 'switching' | 'retained' {
  if (retainedFailureKey && retainedFailureKey === requestedKey) return 'retained';
  return committedKey === requestedKey && releasedKey === requestedKey ? 'ready' : 'switching';
}

export function canReleaseDetailedEnhancements(
  coreReadyKey: string,
  committedKey: string,
  enhancedKey: string,
  requestedKey: string,
): boolean {
  return coreReadyKey === requestedKey
    && committedKey === requestedKey
    && enhancedKey !== requestedKey;
}

export function renderedQualityStageForPolicy(
  policy: RenderingPolicy,
  progressiveCore: boolean,
  singlePassDetailed = false,
): RenderedQualityStage {
  if (progressiveCore) return 'detailed-core';
  if (singlePassDetailed && policy.renderLod === 'detailed') return 'detailed-final';
  return policy.renderLod === 'detailed' ? 'detailed-enhanced' : 'fast';
}

type RetainedQualitySceneCommit = Readonly<{
  setCoreSceneReadyKey: (key: string) => void;
  setEnhancedQualityStateKey: (key: string) => void;
  setCommittedQualityStateKey: (key: string) => void;
  invalidate: () => void;
}>;

/**
 * A retained scene has already passed a real WebGL frame. When only the quality ownership key
 * changes (for example a failed detailed request falling back to the existing fast scene), commit
 * that exact visible scene under the new key instead of leaving aria-busy on an unreachable key.
 */
export function commitRetainedQualityScene(
  canvas: Pick<HTMLCanvasElement, 'dataset'>,
  key: string,
  stage: RenderedQualityStage,
  commit: RetainedQualitySceneCommit,
): void {
  canvas.dataset.qualityStage = stage;
  canvas.dataset.qualityBuildStage = canvas.dataset.qualityFallback ? 'fallback-rendered' : 'rendered';
  canvas.dataset.renderedQualityKey = key;
  if (stage === 'detailed-core') {
    commit.setCoreSceneReadyKey(key);
  } else {
    commit.setCoreSceneReadyKey('');
    commit.setEnhancedQualityStateKey(key);
  }
  commit.setCommittedQualityStateKey(key);
  commit.invalidate();
}

/**
 * Desktop-class detailed viewing builds one final-capable candidate. The previous rendered scene
 * remains visible while that candidate uploads and compiles, then one real WebGL frame proves both
 * core and enhanced readiness. Constrained devices keep the lower-peak progressive fallback.
 */
export function shouldBuildDetailedSceneInSinglePass(policy: RenderingPolicy): boolean {
  return policy.intent === 'viewing'
    && policy.renderLod === 'detailed'
    && !policy.reasons.includes('low-memory-cap')
    && !policy.reasons.includes('progressive-detailed-core');
}

export function architecturalShapeSegmentsForPolicy(
  policy: RenderingPolicy | undefined,
  renderLod: RenderLod,
): 3 | 4 {
  return policy?.features.pbr === 'full' && renderLod === 'detailed' ? 4 : 3;
}

/**
 * Deliberately restrained architectural-visualization palette. Values live here instead of
 * being scattered through the scene graph so automated QA can enforce contrast and light ratios.
 */
export const THREE_VISUAL_PROFILE = Object.freeze({
  background: '#3b454a',
  fog: '#3b454a',
  fogDensity: 0.015,
  contextGround: '#3b454a',
  contextInset: '#363e43',
  shellWall: '#c4b49e',
  shellBaseboard: '#3b3f42',
  environmentIntensity: 0.58,
  exposureScale: 0.88,
  hemisphereIntensity: 0.17,
  sunIntensity: 2.24,
  fillIntensity: 0.13,
  warmAreaIntensity: 0.62,
  coolAreaIntensity: 0.34,
  contactShadowOpacity: 0.115,
  presentationShadowIntensity: 0.84,
});

/** Unit vector toward the sun: front-left of the street facade, ~38° above the horizon. */
export const ARCHITECTURAL_SUN_DIRECTION = Object.freeze(new THREE.Vector3(-0.55, 0.62, 0.56).normalize());

/** Broad, low-peak pendant response: warm locality without a decal-like circular hotspot. */
export const PENDANT_POOL_VISUAL_PROFILE = Object.freeze({
  fillColor: '#ffe9ca',
  fillIntensity: 4.2,
  fillDistance: 1.35,
  keyColor: '#ffb66f',
  keyIntensity: 5.8,
  keyDistance: 5.2,
  decay: 2,
  maximumCenterIlluminance: 1.7,
  minimumFloorGradientDiameterMeters: 8,
});

export type ArchitecturalMicroSurface = 'eggshell' | 'timber' | 'fabric' | 'powder-coat' | 'brushed-metal' | 'ceramic';

const architecturalTextureDataCache = {
  micro: new Map<string, Uint8Array>(),
  albedo: new Map<string, Uint8Array>(),
  normal: new Map<string, Uint8Array>(),
  roughness: new Map<string, Uint8Array>(),
};

type ArchitecturalBuildTextureBundle = Readonly<{
  pipeline: 'legacy' | 'pbr';
  albedo: THREE.Texture;
  roughness: THREE.Texture;
  normal: THREE.Texture;
  metalness?: THREE.Texture;
  size: number;
}>;

/**
 * Texture instances may be shared inside one synchronous scene build, where `disposeObject`
 * deduplicates them by identity. The cache is deliberately build-scoped: viewport and export
 * scenes must never share GPU ownership or invalidate one another during disposal.
 */
let activeArchitecturalBuildTextureCache: Map<string, ArchitecturalBuildTextureBundle> | null = null;
export type ArchitecturalViewportTexturePool = Map<string, THREE.Texture>;
let activeArchitecturalBuildSourcePool: ArchitecturalViewportTexturePool | null = null;
let activeArchitecturalViewportTexturePool: ArchitecturalViewportTexturePool | null = null;
let activeArchitecturalBuildTextureSize: 0 | 128 | 256 = 256;
let activeArchitecturalBuildMaxAnisotropy = 1;
let activeArchitecturalBuildPbrQuality: PbrQuality = 'full';
let activeArchitecturalBuildShapeSegments = 4;

type ArchitecturalSceneBuildSession = {
  textureCache: Map<string, ArchitecturalBuildTextureBundle>;
  sourcePool: ArchitecturalViewportTexturePool;
  viewportTexturePool: ArchitecturalViewportTexturePool | null;
  textureSize: 0 | 128 | 256;
  maxAnisotropy: number;
  pbrQuality: PbrQuality;
  shapeSegments: number;
  ownsSourcePool: boolean;
  disposed: boolean;
};

function createArchitecturalSceneBuildSession(
  renderLod: RenderLod,
  maxAnisotropy: number,
  renderingPolicy?: RenderingPolicy,
  viewportTexturePool?: ArchitecturalViewportTexturePool,
): ArchitecturalSceneBuildSession {
  return {
    textureCache: new Map(),
    sourcePool: viewportTexturePool ?? new Map<string, THREE.Texture>(),
    viewportTexturePool: viewportTexturePool ?? null,
    textureSize: renderingPolicy?.budgets.pbrTextureSize ?? 256,
    pbrQuality: renderingPolicy?.features.pbr ?? 'full',
    shapeSegments: architecturalShapeSegmentsForPolicy(renderingPolicy, renderLod),
    maxAnisotropy: THREE.MathUtils.clamp(
      Number.isFinite(maxAnisotropy) ? Math.round(maxAnisotropy) : 1,
      1,
      16,
    ),
    ownsSourcePool: !viewportTexturePool,
    disposed: false,
  };
}

function withArchitecturalSceneBuildSession<T>(session: ArchitecturalSceneBuildSession, callback: () => T): T {
  const previousTextureCache = activeArchitecturalBuildTextureCache;
  const previousSourcePool = activeArchitecturalBuildSourcePool;
  const previousViewportTexturePool = activeArchitecturalViewportTexturePool;
  const previousTextureSize = activeArchitecturalBuildTextureSize;
  const previousMaxAnisotropy = activeArchitecturalBuildMaxAnisotropy;
  const previousPbrQuality = activeArchitecturalBuildPbrQuality;
  const previousShapeSegments = activeArchitecturalBuildShapeSegments;
  activeArchitecturalBuildTextureCache = session.textureCache;
  activeArchitecturalBuildSourcePool = session.sourcePool;
  activeArchitecturalViewportTexturePool = session.viewportTexturePool;
  activeArchitecturalBuildTextureSize = session.textureSize;
  activeArchitecturalBuildPbrQuality = session.pbrQuality;
  activeArchitecturalBuildShapeSegments = session.shapeSegments;
  activeArchitecturalBuildMaxAnisotropy = session.maxAnisotropy;
  try {
    return callback();
  } finally {
    activeArchitecturalBuildTextureCache = previousTextureCache;
    activeArchitecturalBuildSourcePool = previousSourcePool;
    activeArchitecturalViewportTexturePool = previousViewportTexturePool;
    activeArchitecturalBuildTextureSize = previousTextureSize;
    activeArchitecturalBuildMaxAnisotropy = previousMaxAnisotropy;
    activeArchitecturalBuildPbrQuality = previousPbrQuality;
    activeArchitecturalBuildShapeSegments = previousShapeSegments;
  }
}

function disposeArchitecturalSceneBuildSession(session: ArchitecturalSceneBuildSession): void {
  if (session.disposed) return;
  session.disposed = true;
  if (session.ownsSourcePool) disposeArchitecturalTexturePool(session.sourcePool);
}

function texturePoolKey(
  scope: 'source' | 'exact',
  pipeline: ArchitecturalBuildTextureBundle['pipeline'],
  profile: ArchitecturalMicroSurface | ProceduralPbrProfile,
  size: number,
  role: string,
  anisotropy: number,
  repeat?: THREE.Vector2,
): string {
  return `${scope}:${pipeline}:${profile}:${size}:${role}:a${anisotropy}${repeat ? `:${repeat.x.toFixed(6)}:${repeat.y.toFixed(6)}` : ''}`;
}

function disposeArchitecturalTexturePool(pool: ArchitecturalViewportTexturePool): void {
  new Set(pool.values()).forEach((texture) => texture.dispose());
  pool.clear();
}

export type TextureUploadRequest = Readonly<{ key: string; texture: THREE.Texture }>;

export type TextureUploadScheduleStats = Readonly<{
  completed: number;
  total: number;
  frameCount: number;
  maximumUploadsInFrame: number;
  cpuMs: number;
  maximumUploadMs: number;
}>;

export type TextureUploadScheduleOptions = Readonly<{
  /** Maximum uploads dispatched by one animation frame even when every upload is cheap. */
  maxUploadsPerFrame?: number;
  /** Cooperative main-thread budget. At least one source is initialized per frame. */
  frameBudgetMs?: number;
  /** Run the first budgeted slice immediately; later slices still yield through scheduleFrame. */
  startImmediately?: boolean;
  now?: () => number;
  onProgress?: (stats: TextureUploadScheduleStats) => void;
}>;

export type ViewportPreparationTaskScheduler = Readonly<{
  schedule: (callback: FrameRequestCallback) => number;
  cancel: (handle: number) => void;
  dispose: () => void;
}>;

/**
 * A MessageChannel task yields to the browser event loop like a frame slice but is not subject to
 * hidden-tab rAF throttling. That matters both for automated QA and for a backgrounded design tab:
 * four 0.5 ms uploads must not become four seconds merely because the tab is temporarily hidden.
 */
export function createViewportPreparationTaskScheduler(): ViewportPreparationTaskScheduler {
  let nextHandle = 0;
  let disposed = false;
  const callbacks = new Map<number, FrameRequestCallback>();
  const timeoutHandles = new Map<number, ReturnType<typeof setTimeout>>();
  const channel = typeof MessageChannel === 'function' ? new MessageChannel() : null;
  const run = (handle: number) => {
    const callback = callbacks.get(handle);
    callbacks.delete(handle);
    const timeout = timeoutHandles.get(handle);
    if (timeout !== undefined) {
      clearTimeout(timeout);
      timeoutHandles.delete(handle);
    }
    if (!disposed && callback) callback(typeof performance === 'undefined' ? Date.now() : performance.now());
  };
  if (channel) {
    channel.port1.onmessage = (event: MessageEvent<number>) => run(event.data);
    channel.port1.start();
  }
  return Object.freeze({
    schedule: (callback) => {
      nextHandle += 1;
      const handle = nextHandle;
      if (disposed) return handle;
      callbacks.set(handle, callback);
      if (channel) channel.port2.postMessage(handle);
      else timeoutHandles.set(handle, setTimeout(() => run(handle), 0));
      return handle;
    },
    cancel: (handle) => {
      callbacks.delete(handle);
      const timeout = timeoutHandles.get(handle);
      if (timeout !== undefined) clearTimeout(timeout);
      timeoutHandles.delete(handle);
    },
    dispose: () => {
      disposed = true;
      callbacks.clear();
      timeoutHandles.forEach((timeout) => clearTimeout(timeout));
      timeoutHandles.clear();
      channel?.port1.close();
      channel?.port2.close();
    },
  });
}

export function textureUploadIdentity(texture: THREE.Texture): string {
  const sourceVersion = Number((texture.source as unknown as { version?: number }).version ?? 0);
  return [
    texture.source.uuid,
    sourceVersion,
    texture.wrapS,
    texture.wrapT,
    texture.magFilter,
    texture.minFilter,
    texture.anisotropy,
    texture.format,
    texture.type,
    texture.generateMipmaps,
    texture.premultiplyAlpha,
    texture.flipY,
    texture.unpackAlignment,
    texture.colorSpace,
  ].join(':');
}

export function collectUniqueTextureUploads(root: THREE.Object3D): TextureUploadRequest[] {
  const requests = new Map<string, THREE.Texture>();
  root.traverse((object) => {
    const renderable = object as THREE.Object3D & { material?: THREE.Material | THREE.Material[] };
    const materials = renderable.material
      ? Array.isArray(renderable.material) ? renderable.material : [renderable.material]
      : [];
    materials.forEach((material) => {
      Object.values(material as unknown as Record<string, unknown>).forEach((value) => {
        if (!(value instanceof THREE.Texture)) return;
        const key = textureUploadIdentity(value);
        if (!requests.has(key)) requests.set(key, value);
      });
    });
  });
  return [...requests.entries()]
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([key, texture]) => Object.freeze({ key, texture }));
}

export function scheduleTextureUploads(
  requests: readonly TextureUploadRequest[],
  initialize: (request: TextureUploadRequest) => void,
  onComplete: () => void,
  scheduleFrame: (callback: FrameRequestCallback) => number,
  cancelFrame: (handle: number) => void,
  options: TextureUploadScheduleOptions = {},
): () => void {
  let cancelled = false;
  let index = 0;
  let handle: number | null = null;
  let frameCount = 0;
  let maximumUploadsInFrame = 0;
  let cpuMs = 0;
  let maximumUploadMs = 0;
  const maxUploadsPerFrame = Math.max(1, Math.floor(options.maxUploadsPerFrame ?? 1));
  const frameBudgetMs = Math.max(0, options.frameBudgetMs ?? Number.POSITIVE_INFINITY);
  const now = options.now ?? (() => (typeof performance === 'undefined' ? Date.now() : performance.now()));
  const report = () => options.onProgress?.(Object.freeze({
    completed: index,
    total: requests.length,
    frameCount,
    maximumUploadsInFrame,
    cpuMs,
    maximumUploadMs,
  }));
  const step: FrameRequestCallback = () => {
    handle = null;
    if (cancelled) return;
    frameCount += 1;
    const frameStartedAt = now();
    let uploadedThisFrame = 0;
    while (index < requests.length && uploadedThisFrame < maxUploadsPerFrame) {
      const request = requests[index];
      const uploadStartedAt = now();
      initialize(request);
      index += 1;
      uploadedThisFrame += 1;
      const uploadMs = Math.max(0, now() - uploadStartedAt);
      cpuMs += uploadMs;
      maximumUploadMs = Math.max(maximumUploadMs, uploadMs);
      // A single driver upload can exceed the budget; always yield immediately afterwards.
      if (now() - frameStartedAt >= frameBudgetMs) break;
    }
    maximumUploadsInFrame = Math.max(maximumUploadsInFrame, uploadedThisFrame);
    report();
    if (cancelled) return;
    if (index < requests.length) handle = scheduleFrame(step);
    else onComplete();
  };
  if (options.startImmediately) step(now());
  else handle = scheduleFrame(step);
  return () => {
    cancelled = true;
    if (handle !== null) cancelFrame(handle);
  };
}

export type ShaderCompileRepresentative = Readonly<{
  key: string;
  object: THREE.Object3D;
}>;

export type ShaderCompileScheduleStats = Readonly<{
  completedBatches: number;
  dispatchedBatches: number;
  totalBatches: number;
  representativeCount: number;
  dispatchCpuMs: number;
  maximumDispatchMs: number;
}>;

export type ShaderCompileScheduleResult = Readonly<{
  cancelled: boolean;
  error?: unknown;
  stats: ShaderCompileScheduleStats;
}>;

export type ShaderCompileScheduleOptions = Readonly<{
  batchSize?: number;
  /** Dispatch the first bounded batch immediately; later batches still yield to input. */
  startImmediately?: boolean;
  now?: () => number;
  onProgress?: (stats: ShaderCompileScheduleStats) => void;
}>;

/**
 * Reduces a viewport hierarchy to shader-program representatives. The key mirrors the program
 * switches relevant to the app's built-in materials and geometry while deliberately excluding
 * uniforms such as color/roughness. The representative is the original, unmodified renderable;
 * compile batching only exposes it through an ephemeral traversal list so class-specific program
 * flags cannot diverge from the final frame and export ownership remains untouched.
 */
export function collectShaderCompileRepresentatives(
  roots: readonly THREE.Object3D[],
): ShaderCompileRepresentative[] {
  const representatives = new Map<string, THREE.Object3D>();
  roots.forEach((root) => root.traverse((object) => {
    const renderable = object as THREE.Object3D & {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    if (!object.visible || !renderable.geometry || !renderable.material) return;
    const materials = (Array.isArray(renderable.material) ? renderable.material : [renderable.material])
      .filter((material) => material.visible);
    if (materials.length === 0) return;
    const key = `${shaderCompileObjectKey(object, renderable.geometry)}::${materials.map(shaderCompileMaterialKey).join('||')}`;
    if (representatives.has(key)) return;
    representatives.set(key, object);
  }));
  return [...representatives.entries()]
    .sort(([first], [second]) => first.localeCompare(second))
    .map(([key, object]) => Object.freeze({ key, object }));
}

export type ViewportMaterialNormalizationStats = Readonly<{
  normalizedOpaquePhysicalMaterials: number;
  normalizedTransmissionMaterials: number;
  canonicalTextureBindings: number;
  uniqueMaterials: number;
}>;

function createCanonicalShaderTexture(
  name: string,
  rgba: readonly [number, number, number, number],
  colorSpace: THREE.ColorSpace = THREE.NoColorSpace,
): THREE.DataTexture {
  const texture = new THREE.DataTexture(new Uint8Array(rgba), 1, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.name = name;
  texture.colorSpace = colorSpace;
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  texture.userData = { ...texture.userData, viewportCanonicalShaderTexture: true };
  return texture;
}

/**
 * Collapses presentation-only material feature permutations before GPU compilation. Uniform
 * response stays authored: opaque Physical clearcoat/anisotropy/sheen remain uniforms while their
 * compile-time gates are aligned into one shared Physical family. True transmission keeps a
 * separate glass family. Canonical 1 px maps make untextured and textured PBR materials use one
 * shader layout without changing any authored texture.
 */
export function normalizeDetailedViewportMaterials(root: THREE.Object3D): ViewportMaterialNormalizationStats {
  const albedo = createCanonicalShaderTexture('Viewport_Canonical_Albedo', [255, 255, 255, 255], THREE.SRGBColorSpace);
  const roughness = createCanonicalShaderTexture('Viewport_Canonical_Roughness', [255, 255, 255, 255]);
  const normal = createCanonicalShaderTexture('Viewport_Canonical_Normal', [128, 128, 255, 255]);
  const metalness = createCanonicalShaderTexture('Viewport_Canonical_Metalness', [255, 255, 255, 255]);
  const replacements = new Map<THREE.Material, THREE.Material>();
  const retained = new Set<THREE.Material>();
  let normalizedOpaquePhysicalMaterials = 0;
  let normalizedTransmissionMaterials = 0;
  let canonicalTextureBindings = 0;
  const normalize = (source: THREE.Material): THREE.Material => {
    const cached = replacements.get(source);
    if (cached) return cached;
    let result = source;
    if (source instanceof THREE.MeshPhysicalMaterial && source.transmission <= 0) {
      source.clearcoat = Math.max(source.clearcoat, 0.0001);
      source.anisotropy = Math.max(source.anisotropy, 0.0001);
      source.sheen = Math.max(source.sheen, 0.0001);
      source.userData = {
        ...source.userData,
        viewportShaderFamily: 'architectural-physical-v1',
      };
      source.needsUpdate = true;
      normalizedOpaquePhysicalMaterials += 1;
    } else if (source instanceof THREE.MeshPhysicalMaterial) {
      source.clearcoat = Math.max(source.clearcoat, 0.32);
      source.clearcoatRoughness = Math.min(source.clearcoatRoughness, 0.24);
      source.transparent = true;
      source.depthWrite = false;
      source.side = THREE.DoubleSide;
      source.userData = { ...source.userData, viewportShaderFamily: 'architectural-transmission-v1' };
      source.needsUpdate = true;
      normalizedTransmissionMaterials += 1;
    }
    if (result instanceof THREE.MeshStandardMaterial) {
      if (!result.map) { result.map = albedo; canonicalTextureBindings += 1; }
      if (!result.roughnessMap) { result.roughnessMap = roughness; canonicalTextureBindings += 1; }
      if (!result.normalMap) { result.normalMap = normal; canonicalTextureBindings += 1; }
      if (!result.metalnessMap) { result.metalnessMap = metalness; canonicalTextureBindings += 1; }
      // Presentation meshes use one color-management path and remain readable from cutaway and
      // walkthrough viewpoints. Opacity is the only remaining Standard surface branch.
      result.toneMapped = true;
      result.side = THREE.DoubleSide;
      result.needsUpdate = true;
    }
    replacements.set(source, result);
    retained.add(result);
    return result;
  };
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh || object instanceof THREE.InstancedMesh)) return;
    object.material = Array.isArray(object.material)
      ? object.material.map(normalize)
      : normalize(object.material);
  });
  replacements.forEach((replacement, source) => {
    if (replacement !== source && !retained.has(source)) source.dispose();
  });
  // If a source hierarchy contained no Standard material, no mesh owns these placeholders.
  if (canonicalTextureBindings === 0) [albedo, roughness, normal, metalness].forEach((texture) => texture.dispose());
  return Object.freeze({
    normalizedOpaquePhysicalMaterials,
    normalizedTransmissionMaterials,
    canonicalTextureBindings,
    uniqueMaterials: replacements.size,
  });
}

/**
 * Dispatches small compile roots on successive frames while allowing KHR_parallel_shader_compile
 * promises to overlap. This caps synchronous traversal/link dispatch without serializing GPU work.
 */
export function scheduleShaderCompileBatches(
  representatives: readonly ShaderCompileRepresentative[],
  compile: (batch: readonly ShaderCompileRepresentative[]) => Promise<unknown>,
  onSettled: (result: ShaderCompileScheduleResult) => void,
  scheduleFrame: (callback: FrameRequestCallback) => number,
  cancelFrame: (handle: number) => void,
  options: ShaderCompileScheduleOptions = {},
): () => void {
  const batchSize = Math.max(1, Math.floor(options.batchSize ?? 6));
  const now = options.now ?? (() => (typeof performance === 'undefined' ? Date.now() : performance.now()));
  const totalBatches = Math.ceil(representatives.length / batchSize);
  let cancelled = false;
  let settled = false;
  let frameHandle: number | null = null;
  let nextIndex = 0;
  let dispatchedBatches = 0;
  let completedBatches = 0;
  let pendingBatches = 0;
  let dispatchFinished = representatives.length === 0;
  let firstError: unknown;
  let dispatchCpuMs = 0;
  let maximumDispatchMs = 0;
  const stats = (): ShaderCompileScheduleStats => Object.freeze({
    completedBatches,
    dispatchedBatches,
    totalBatches,
    representativeCount: representatives.length,
    dispatchCpuMs,
    maximumDispatchMs,
  });
  const finishIfSettled = () => {
    if (settled || !dispatchFinished || pendingBatches > 0) return;
    settled = true;
    onSettled(Object.freeze({ cancelled, error: firstError, stats: stats() }));
  };
  const dispatch: FrameRequestCallback = () => {
    frameHandle = null;
    if (cancelled) {
      dispatchFinished = true;
      finishIfSettled();
      return;
    }
    const batch = representatives.slice(nextIndex, nextIndex + batchSize);
    nextIndex += batch.length;
    dispatchedBatches += 1;
    pendingBatches += 1;
    const dispatchStartedAt = now();
    let work: Promise<unknown>;
    try {
      work = Promise.resolve(compile(batch));
    } catch (error) {
      work = Promise.reject(error);
    }
    const dispatchMs = Math.max(0, now() - dispatchStartedAt);
    dispatchCpuMs += dispatchMs;
    maximumDispatchMs = Math.max(maximumDispatchMs, dispatchMs);
    options.onProgress?.(stats());
    void work.then(
      () => undefined,
      (error) => { firstError ??= error; },
    ).finally(() => {
      pendingBatches -= 1;
      completedBatches += 1;
      options.onProgress?.(stats());
      finishIfSettled();
    });
    if (!cancelled && nextIndex < representatives.length) frameHandle = scheduleFrame(dispatch);
    else {
      dispatchFinished = true;
      finishIfSettled();
    }
  };
  if (options.startImmediately) dispatch(now());
  else frameHandle = scheduleFrame(dispatch);
  return () => {
    cancelled = true;
    if (frameHandle !== null) cancelFrame(frameHandle);
    frameHandle = null;
    dispatchFinished = true;
    finishIfSettled();
  };
}

function shaderCompileObjectKey(object: THREE.Object3D, geometry: THREE.BufferGeometry): string {
  const color = geometry.getAttribute('color');
  const attributes = [
    `normal:${geometry.hasAttribute('normal') ? 1 : 0}`,
    `tangent:${geometry.hasAttribute('tangent') ? 1 : 0}`,
    `color:${color?.itemSize ?? 0}`,
    `uv1:${geometry.hasAttribute('uv1') ? 1 : 0}`,
    `uv2:${geometry.hasAttribute('uv2') ? 1 : 0}`,
    `uv3:${geometry.hasAttribute('uv3') ? 1 : 0}`,
  ].join(',');
  const morph = Object.entries(geometry.morphAttributes)
    .map(([name, attributesForKind]) => `${name}:${attributesForKind.length}`)
    .sort()
    .join(',');
  const instanced = object instanceof THREE.InstancedMesh
    ? `instanced:${object.instanceColor ? 1 : 0}:${object.morphTexture ? 1 : 0}`
    : 'single';
  const batched = (object as THREE.Object3D & { isBatchedMesh?: boolean; _colorsTexture?: THREE.Texture | null }).isBatchedMesh
    ? `batched:${(object as THREE.Object3D & { _colorsTexture?: THREE.Texture | null })._colorsTexture ? 1 : 0}`
    : 'unbatched';
  const renderClass = object instanceof THREE.Points
    ? 'points'
    : object instanceof THREE.Line ? 'line' : 'mesh';
  return `${renderClass}:${instanced}:${batched}:${object instanceof THREE.SkinnedMesh ? 'skinned' : 'rigid'}:${attributes}:${morph}`;
}

function shaderCompileMaterialKey(material: THREE.Material): string {
  const candidate = material as THREE.Material & Record<string, unknown>;
  const textureKey = (name: string) => {
    const texture = candidate[name];
    return texture instanceof THREE.Texture
      ? `${name}:${texture.channel}:${texture.mapping}:${texture.format}:${texture.type}:${texture.colorSpace}:${texture instanceof THREE.VideoTexture ? 1 : 0}`
      : `${name}:0`;
  };
  const textureProperties = [
    'map', 'matcap', 'aoMap', 'lightMap', 'bumpMap', 'normalMap', 'displacementMap',
    'emissiveMap', 'metalnessMap', 'roughnessMap', 'anisotropyMap', 'clearcoatMap',
    'clearcoatNormalMap', 'clearcoatRoughnessMap', 'iridescenceMap',
    'iridescenceThicknessMap', 'sheenColorMap', 'sheenRoughnessMap', 'specularMap',
    'specularColorMap', 'specularIntensityMap', 'transmissionMap', 'thicknessMap',
    'gradientMap', 'alphaMap', 'envMap',
  ];
  const positiveGate = (name: string) => Number(candidate[name] ?? 0) > 0 ? 1 : 0;
  return [
    // WebGLShaderCache identifies custom stages by source, not material UUID. Mirror that public
    // shader-source identity so hundreds of identical contact patches contribute one compile
    // representative. Built-in materials use the WebGLPrograms switches below.
    (candidate.isShaderMaterial || candidate.isRawShaderMaterial)
      ? `${String(candidate.vertexShader ?? '')}::${String(candidate.fragmentShader ?? '')}`
      : 'builtin',
    material.type,
    material.customProgramCacheKey(),
    JSON.stringify(candidate.defines ?? {}),
    ...textureProperties.map(textureKey),
    `physical:${['anisotropy', 'clearcoat', 'dispersion', 'iridescence', 'sheen', 'transmission'].map(positiveGate).join('')}`,
    `alpha:${positiveGate('alphaTest')}:${candidate.alphaHash ? 1 : 0}:${material.transparent ? 1 : 0}:${material.alphaToCoverage ? 1 : 0}:${material.blending}`,
    `surface:${material.side}:${candidate.normalMapType ?? ''}:${candidate.vertexColors ? 1 : 0}:${candidate.flatShading ? 1 : 0}:${candidate.wireframe ? 1 : 0}:${candidate.combine ?? ''}`,
    `render:${candidate.fog === false ? 0 : 1}:${material.toneMapped ? 1 : 0}:${material.premultipliedAlpha ? 1 : 0}:${candidate.dithering ? 1 : 0}:${candidate.precision ?? ''}:${candidate.sizeAttenuation ? 1 : 0}`,
    `depth:${candidate.depthPacking ?? ''}:${candidate.index0AttributeName ?? ''}:${candidate.glslVersion ?? ''}`,
    `clip:${Array.isArray(material.clippingPlanes) ? material.clippingPlanes.length : 0}:${material.clipIntersection ? 1 : 0}:${material.clipShadows ? 1 : 0}`,
  ].join('|');
}

function pbrTextureSourcesForActiveBuild(
  profile: ProceduralPbrProfile,
  size: number,
): ProceduralMaterialTextureSources {
  const pool = activeArchitecturalBuildSourcePool ?? new Map<string, THREE.Texture>();
  const anisotropy = activeArchitecturalBuildMaxAnisotropy;
  const roles = ['albedo', 'roughness', 'normal', 'metalness'] as const;
  const existing = Object.fromEntries(roles.map((role) => [
    role,
    pool.get(texturePoolKey('source', 'pbr', profile, size, role, anisotropy)),
  ])) as Partial<ProceduralMaterialTextureSources>;
  if (roles.every((role) => existing[role] instanceof THREE.DataTexture)) {
    return existing as ProceduralMaterialTextureSources;
  }
  const created = createProceduralMaterialTextureSet(profile, {
    size,
    maxAnisotropy: anisotropy,
    repeat: [1, 1],
  });
  roles.forEach((role) => {
    const texture = created[role];
    texture.userData = { ...texture.userData, architecturalCanonicalSource: true };
    pool.set(texturePoolKey('source', 'pbr', profile, size, role, anisotropy), texture);
  });
  return created;
}

function exactPbrTexturesForActiveBuild(
  profile: ProceduralPbrProfile,
  size: number,
  repeat: THREE.Vector2,
): ProceduralMaterialTextureSources | undefined {
  const pool = activeArchitecturalViewportTexturePool;
  if (!pool) return undefined;
  const anisotropy = activeArchitecturalBuildMaxAnisotropy;
  const roles = ['albedo', 'roughness', 'normal', 'metalness'] as const;
  const exact = Object.fromEntries(roles.map((role) => [
    role,
    pool.get(texturePoolKey('exact', 'pbr', profile, size, role, anisotropy, repeat)),
  ])) as Partial<ProceduralMaterialTextureSources>;
  return roles.every((role) => exact[role] instanceof THREE.DataTexture)
    ? exact as ProceduralMaterialTextureSources
    : undefined;
}

function retainExactPbrTexturesForActiveBuild(
  profile: ProceduralPbrProfile,
  size: number,
  repeat: THREE.Vector2,
  textures: ProceduralMaterialTextureSources,
): void {
  const pool = activeArchitecturalViewportTexturePool;
  if (!pool) return;
  const anisotropy = activeArchitecturalBuildMaxAnisotropy;
  (['albedo', 'roughness', 'normal', 'metalness'] as const).forEach((role) => {
    const texture = textures[role];
    texture.userData = { ...texture.userData, sharedResource: true, viewportTexturePool: true };
    pool.set(texturePoolKey('exact', 'pbr', profile, size, role, anisotropy, repeat), texture);
  });
}

function legacyTextureForActiveBuild(
  profile: ArchitecturalMicroSurface,
  size: number,
  role: 'albedo' | 'roughness' | 'normal',
  repeat: THREE.Vector2,
  factory: () => THREE.Texture,
): THREE.Texture {
  const anisotropy = activeArchitecturalBuildMaxAnisotropy;
  const exactKey = texturePoolKey('exact', 'legacy', profile, size, role, anisotropy, repeat);
  const retained = activeArchitecturalViewportTexturePool?.get(exactKey);
  if (retained) return retained;

  const sourceKey = texturePoolKey('source', 'legacy', profile, size, role, anisotropy);
  let source = activeArchitecturalBuildSourcePool?.get(sourceKey);
  if (!source) {
    source = factory();
    source.repeat.set(1, 1);
    source.anisotropy = anisotropy;
    source.userData = { ...source.userData, architecturalCanonicalSource: true };
    activeArchitecturalBuildSourcePool?.set(sourceKey, source);
  }
  const texture = source.clone();
  texture.repeat.copy(repeat);
  texture.anisotropy = anisotropy;
  if (activeArchitecturalViewportTexturePool) {
    texture.userData = { ...texture.userData, sharedResource: true, viewportTexturePool: true };
    activeArchitecturalViewportTexturePool.set(exactKey, texture);
  }
  return texture;
}

export function architecturalTextureDataCacheSize(): number {
  return Object.values(architecturalTextureDataCache).reduce((count, cache) => count + cache.size, 0);
}

/** Releases bounded CPU source maps on viewport teardown or an explicit low-memory transition. */
export function releaseViewportPresentationCpuCaches(): void {
  Object.values(architecturalTextureDataCache).forEach((cache) => cache.clear());
  clearProceduralMaterialMapCache();
}

/** Prepares immutable source arrays only; returned DataTexture wrappers are never uploaded. */
export function prewarmArchitecturalTextureData(
  profile: ArchitecturalMicroSurface,
  requestedSize = 256,
): void {
  const textures = [
    createArchitecturalMicroTexture(profile, requestedSize),
    createArchitecturalAlbedoTexture(profile, requestedSize),
    createArchitecturalRoughnessTexture(profile, requestedSize),
    createArchitecturalNormalTexture(profile, requestedSize),
  ];
  textures.forEach((texture) => texture.dispose());
}

export type PresentationPrewarmScheduler = Readonly<{
  requestIdle?: (callback: () => void) => number;
  cancelIdle?: (handle: number) => void;
  requestDeferred: (callback: () => void) => ReturnType<typeof setTimeout>;
  cancelDeferred: (handle: ReturnType<typeof setTimeout>) => void;
}>;

export function presentationEnhancementPrewarmTasks(
  policy: RenderingPolicy,
  floorFinish: StoreProject['floorFinish'],
): readonly (() => void)[] {
  // Essential Work/coordination materials are deliberately compact enough to build directly.
  // Prewarming every hero profile there costs more scheduling time than it removes; reserve the
  // staged CPU preparation for Presentation/walkthrough's full material stack.
  if (policy.features.pbr !== 'full' || policy.budgets.pbrTextureSize === 0) return Object.freeze([]);
  const tasks: Array<() => void> = [];
  const pbrSize = policy.budgets.pbrTextureSize;
  // These five source sets cover all built-in viewport finishes. Each task writes immutable CPU
  // bytes only; GPU Texture wrappers remain owned by the subsequent candidate scene build.
  (['terrazzo', 'timber', 'fabric', 'brushed-metal', 'ceramic'] as const).forEach((profile) => {
    tasks.push(() => { prewarmProceduralMaterialMapData(profile, pbrSize); });
  });
  // Eggshell and powder coat use the legacy deterministic generator; the remaining architectural
  // profiles are backed by the procedural PBR sets above.
  (['eggshell', 'powder-coat'] as const).forEach((profile) => {
    tasks.push(() => { prewarmArchitecturalTextureData(profile, pbrSize); });
  });
  const heroFloorProfile: ProceduralPbrProfile | null = floorFinish === 'terrazzo'
    ? 'terrazzo'
    : floorFinish === 'oak'
      ? 'timber'
      : null;
  if (heroFloorProfile && policy.budgets.floorPbrTextureSize > 0) {
    tasks.unshift(() => {
      prewarmProceduralMaterialMapData(heroFloorProfile, policy.budgets.floorPbrTextureSize);
    });
  }
  return Object.freeze(tasks);
}

/**
 * Runs at most one CPU-map preparation per idle turn and never invokes work synchronously.
 * Returning a disposer makes an edit→view transition cancel stale prewarm before scene rebuild.
 */
export function schedulePresentationPrewarmTasks(
  sourceTasks: readonly (() => void)[],
  scheduler: PresentationPrewarmScheduler,
  onComplete: () => void = () => undefined,
): () => void {
  const tasks = [...sourceTasks];
  let cancelled = false;
  let idleHandle: number | undefined;
  let deferredHandle: ReturnType<typeof setTimeout> | undefined;
  const runOne = () => {
    idleHandle = undefined;
    deferredHandle = undefined;
    if (cancelled) return;
    tasks.shift()?.();
    if (tasks.length > 0) schedule();
    else onComplete();
  };
  const schedule = () => {
    if (cancelled || tasks.length === 0) return;
    if (scheduler.requestIdle) idleHandle = scheduler.requestIdle(runOne);
    else deferredHandle = scheduler.requestDeferred(runOne);
  };
  if (tasks.length > 0) schedule();
  else deferredHandle = scheduler.requestDeferred(() => {
    deferredHandle = undefined;
    if (!cancelled) onComplete();
  });
  return () => {
    cancelled = true;
    if (idleHandle !== undefined) scheduler.cancelIdle?.(idleHandle);
    if (deferredHandle !== undefined) scheduler.cancelDeferred(deferredHandle);
  };
}

/**
 * RepeatWrapping samples across the final and first texels. Generated architectural maps reserve
 * their last row/column as an exact copy of the first, matching the periodic-map convention used
 * by the hero PBR pipeline and preventing albedo, roughness and normal seams from diverging.
 */
function sealArchitecturalTextureEdges(
  data: Uint8Array,
  width: number,
  height = width,
): void {
  if (width < 2 || height < 2 || data.length < width * height * 4) return;
  const lastX = width - 1;
  const lastY = height - 1;
  for (let y = 0; y < lastY; y += 1) {
    copyArchitecturalTexturePixel(data, (y * width) * 4, (y * width + lastX) * 4);
  }
  for (let x = 0; x < width; x += 1) {
    copyArchitecturalTexturePixel(data, x * 4, (lastY * width + x) * 4);
  }
}

function copyArchitecturalTexturePixel(data: Uint8Array, source: number, target: number): void {
  data[target] = data[source];
  data[target + 1] = data[source + 1];
  data[target + 2] = data[source + 2];
  data[target + 3] = data[source + 3];
}

function architecturalTextureSeed(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0 || 1;
}

function periodicDistance(value: number): number {
  return Math.abs(value - Math.round(value));
}

export const ARCHITECTURAL_SURFACE_TILE_METERS = Object.freeze({
  eggshell: [0.45, 0.45],
  timber: [1.2, 0.22],
  fabric: [0.1, 0.1],
  'powder-coat': [0.12, 0.12],
  'brushed-metal': [0.22, 0.06],
  ceramic: [0.3, 0.3],
} satisfies Record<ArchitecturalMicroSurface, readonly [number, number]>);

export function architecturalSurfaceRepeatForDimensions(
  profile: ArchitecturalMicroSurface,
  widthMeters: number,
  heightMeters: number,
): [number, number] {
  const [tileWidth, tileHeight] = ARCHITECTURAL_SURFACE_TILE_METERS[profile];
  return [
    Math.max(0.5, Math.abs(widthMeters) / tileWidth),
    Math.max(0.5, Math.abs(heightMeters) / tileHeight),
  ];
}

/**
 * Tiny deterministic linear-data texture used to separate common architectural finishes by
 * reflection response. It is intentionally procedural: screenshots, offline exports and saved
 * plans remain independent from network assets while still avoiding flat single-value roughness.
 */
export function createArchitecturalMicroTexture(
  profile: ArchitecturalMicroSurface,
  requestedSize = 256,
): THREE.DataTexture {
  const size = THREE.MathUtils.clamp(Math.round(requestedSize), 16, 256);
  const period = size - 1;
  const cacheKey = `${profile}:${size}`;
  const cached = architecturalTextureDataCache.micro.get(cacheKey);
  const data = cached ?? new Uint8Array(size * size * 4);
  let state = 2166136261;
  for (let index = 0; index < profile.length; index += 1) {
    state ^= profile.charCodeAt(index);
    state = Math.imul(state, 16777619);
  }
  const random = () => {
    state = Math.imul(state ^ (state >>> 15), 1 | state);
    state ^= state + Math.imul(state ^ (state >>> 7), 61 | state);
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };
  if (!cached) for (let y = 0; y < period; y += 1) {
    for (let x = 0; x < period; x += 1) {
      const noise = random() - 0.5;
      const u = x / period;
      const v = y / period;
      let value = 205;
      if (profile === 'eggshell') value = 226 + noise * 11 + Math.sin((u * 9 + v * 5) * Math.PI * 2) * 2.2;
      else if (profile === 'timber') value = 158 + Math.sin((v * 7 + Math.sin(u * Math.PI * 2) * 0.34) * Math.PI * 2) * 34 + Math.sin((v * 29 + u * 2) * Math.PI * 2) * 7 + noise * 12;
      else if (profile === 'fabric') value = 232 + Math.sin(u * Math.PI * 64) * 14 + Math.cos(v * Math.PI * 64) * 14 + Math.sin((u + v) * Math.PI * 32) * 4 + noise * 6;
      else if (profile === 'powder-coat') value = 199 + noise * 27 + Math.sin((u * 17 + v * 13) * Math.PI * 2) * 3;
      else if (profile === 'brushed-metal') value = 142 + Math.sin(v * Math.PI * 96) * 42 + Math.sin(v * Math.PI * 224) * 8 + Math.sin(u * Math.PI * 4) * 4 + noise * 5;
      else if (profile === 'ceramic') value = 238 + Math.sin((u + v) * Math.PI * 12) * 3 + noise * 2.5;
      const channel = Math.max(0, Math.min(255, Math.round(value)));
      const offset = (y * size + x) * 4;
      data[offset] = channel;
      data[offset + 1] = channel;
      data[offset + 2] = channel;
      data[offset + 3] = 255;
    }
  }
  if (!cached) {
    sealArchitecturalTextureEdges(data, size);
    architecturalTextureDataCache.micro.set(cacheKey, data);
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.name = `ArchitecturalMicro_${profile}`;
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = activeArchitecturalBuildMaxAnisotropy;
  texture.needsUpdate = true;
  texture.userData = { architecturalMicroSurface: profile, deterministic: true, tileable: true };
  return texture;
}

export function createArchitecturalAlbedoTexture(
  profile: ArchitecturalMicroSurface,
  requestedSize = 256,
): THREE.DataTexture {
  const size = THREE.MathUtils.clamp(Math.round(requestedSize), 16, 256);
  const cacheKey = `${profile}:${size}`;
  const cached = architecturalTextureDataCache.albedo.get(cacheKey);
  const micro = createArchitecturalMicroTexture(profile, size);
  const source = micro.image.data as Uint8Array;
  const data = cached ?? new Uint8Array(source.length);
  const tint = profile === 'timber'
    ? { base: [244, 241, 235], center: 158, contrast: 0.34 }
    : profile === 'fabric'
      ? { base: [246, 246, 246], center: 232, contrast: 0.22 }
      : profile === 'brushed-metal'
        ? { base: [242, 243, 244], center: 142, contrast: 0.18 }
        : profile === 'eggshell'
          ? { base: [249, 248, 246], center: 226, contrast: 0.14 }
          : profile === 'ceramic'
            ? { base: [250, 250, 249], center: 238, contrast: 0.1 }
            : { base: [244, 244, 244], center: 199, contrast: 0.16 };
  if (!cached) for (let index = 0; index < source.length; index += 4) {
    const centered = source[index] - tint.center;
    data[index] = THREE.MathUtils.clamp(Math.round(tint.base[0] + centered * tint.contrast), 198, 255);
    data[index + 1] = THREE.MathUtils.clamp(Math.round(tint.base[1] + centered * tint.contrast), 198, 255);
    data[index + 2] = THREE.MathUtils.clamp(Math.round(tint.base[2] + centered * tint.contrast), 198, 255);
    data[index + 3] = 255;
  }
  if (!cached) architecturalTextureDataCache.albedo.set(cacheKey, data);
  const texture = new THREE.DataTexture(data, micro.image.width, micro.image.height, THREE.RGBAFormat, THREE.UnsignedByteType);
  micro.dispose();
  texture.name = `ArchitecturalAlbedo_${profile}`;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = activeArchitecturalBuildMaxAnisotropy;
  texture.userData = { architecturalAlbedoSurface: profile, deterministic: true, tileable: true };
  return installRgba8MipChain(texture, 'srgb-color', true);
}

/** Deterministic tangent-space normal map derived from the same finish height field. */
export function createArchitecturalNormalTexture(
  profile: ArchitecturalMicroSurface,
  requestedSize = 256,
): THREE.DataTexture {
  const size = THREE.MathUtils.clamp(Math.round(requestedSize), 16, 256);
  const cacheKey = `${profile}:${size}`;
  const cached = architecturalTextureDataCache.normal.get(cacheKey);
  const height = createArchitecturalMicroTexture(profile, size);
  const source = height.image.data as Uint8Array;
  const width = height.image.width;
  const depth = height.image.height;
  const periodX = width - 1;
  const periodY = depth - 1;
  const data = cached ?? new Uint8Array(source.length);
  const strength = profile === 'fabric' ? 2.8 : profile === 'timber' ? 2.6 : profile === 'brushed-metal' ? 1.9 : profile === 'powder-coat' ? 1.25 : profile === 'eggshell' ? 0.9 : 0.6;
  const sample = (x: number, y: number) => {
    const wrappedX = ((x % periodX) + periodX) % periodX;
    const wrappedY = ((y % periodY) + periodY) % periodY;
    return source[(wrappedY * width + wrappedX) * 4] / 255;
  };
  if (!cached) for (let y = 0; y < periodY; y += 1) for (let x = 0; x < periodX; x += 1) {
    const dx = (sample(x + 1, y) - sample(x - 1, y)) * strength;
    const dy = (sample(x, y + 1) - sample(x, y - 1)) * strength;
    const inverseLength = 1 / Math.hypot(dx, dy, 1);
    const offset = (y * width + x) * 4;
    data[offset] = Math.round((-dx * inverseLength * 0.5 + 0.5) * 255);
    data[offset + 1] = Math.round((-dy * inverseLength * 0.5 + 0.5) * 255);
    data[offset + 2] = Math.round((inverseLength * 0.5 + 0.5) * 255);
    data[offset + 3] = 255;
  }
  if (!cached) {
    sealArchitecturalTextureEdges(data, width, depth);
    architecturalTextureDataCache.normal.set(cacheKey, data);
  }
  height.dispose();
  const texture = new THREE.DataTexture(data, width, depth, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.name = `ArchitecturalNormal_${profile}`;
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = activeArchitecturalBuildMaxAnisotropy;
  texture.userData = { architecturalNormalSurface: profile, deterministic: true, tileable: true };
  return installRgba8MipChain(texture, 'tangent-normal', true);
}

export function createArchitecturalRoughnessTexture(
  profile: ArchitecturalMicroSurface,
  requestedSize = 256,
): THREE.DataTexture {
  const size = THREE.MathUtils.clamp(Math.round(requestedSize), 16, 256);
  const cacheKey = `${profile}:${size}`;
  const cached = architecturalTextureDataCache.roughness.get(cacheKey);
  const micro = createArchitecturalMicroTexture(profile, size);
  const source = micro.image.data as Uint8Array;
  const data = cached ?? new Uint8Array(source.length);
  const range = profile === 'fabric' ? [0.88, 0.94]
    : profile === 'timber' ? [0.42, 0.5]
      : profile === 'brushed-metal' ? [0.28, 0.36]
        : profile === 'powder-coat' ? [0.52, 0.66]
          : profile === 'eggshell' ? [0.64, 0.72]
            : [0.18, 0.26];
  if (!cached) for (let index = 0; index < source.length; index += 4) {
    const value = range[0] + (source[index] / 255) * (range[1] - range[0]);
    const channel = Math.round(value * 255);
    data[index] = channel;
    data[index + 1] = channel;
    data[index + 2] = channel;
    data[index + 3] = 255;
  }
  if (!cached) architecturalTextureDataCache.roughness.set(cacheKey, data);
  const width = micro.image.width;
  const height = micro.image.height;
  micro.dispose();
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.name = `ArchitecturalRoughness_${profile}`;
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = activeArchitecturalBuildMaxAnisotropy;
  texture.userData = { architecturalRoughnessSurface: profile, deterministic: true, tileable: true };
  return installRgba8MipChain(texture, 'linear-data', true);
}

export function createArchitecturalFloorPresentationMap(
  finish: StoreProject['floorFinish'],
  requestedSize = 64,
): THREE.DataTexture {
  const size = THREE.MathUtils.clamp(Math.round(requestedSize), 32, 128);
  const period = size - 1;
  const data = new Uint8Array(size * size * 4);
  let state = architecturalTextureSeed(`floor:${finish ?? 'concrete'}`);
  const random = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
  for (let y = 0; y < period; y += 1) for (let x = 0; x < period; x += 1) {
    const noise = random() - 0.5;
    const u = x / period;
    const v = y / period;
    const controlJoint = periodicDistance(u * 2) <= 1.15 / period || periodicDistance(v * 2) <= 1.15 / period;
    let red = 238;
    let green = 238;
    let blue = 238;
    if (finish === 'oak') {
      const grain = Math.sin((v * 8 + Math.sin(u * Math.PI * 2) * 0.34) * Math.PI * 2) * 12 + noise * 8;
      red = 241 + grain;
      green = 236 + grain * 0.84;
      blue = 226 + grain * 0.56;
    } else if (finish === 'terrazzo') {
      const chip = random() > 0.89 ? -24 - random() * 18 : noise * 10;
      red = 241 + chip;
      green = 240 + chip * 0.92;
      blue = 235 + chip * 0.78;
    } else if (finish === 'dark-tile') {
      const grout = controlJoint ? 176 : 226 + noise * 12;
      red = grout;
      green = grout + (controlJoint ? 4 : 7);
      blue = grout + (controlJoint ? 5 : 8);
    } else {
      const mottle = Math.sin(u * Math.PI * 4) * 4 + Math.cos(v * Math.PI * 4) * 5 + noise * 18;
      const grout = controlJoint ? -28 : 0;
      red = 240 + mottle + grout;
      green = 239 + mottle + grout;
      blue = 234 + mottle * 0.88 + grout;
    }
    const offset = (y * size + x) * 4;
    data[offset] = THREE.MathUtils.clamp(Math.round(red), 0, 255);
    data[offset + 1] = THREE.MathUtils.clamp(Math.round(green), 0, 255);
    data[offset + 2] = THREE.MathUtils.clamp(Math.round(blue), 0, 255);
    data[offset + 3] = 255;
  }
  sealArchitecturalTextureEdges(data, size);
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.name = `ArchitecturalFloorAlbedo_${finish ?? 'concrete'}`;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = activeArchitecturalBuildMaxAnisotropy;
  texture.userData = { architecturalFloorPresentation: finish ?? 'concrete', deterministic: true, tileable: true };
  return installRgba8MipChain(texture, 'srgb-color', true);
}

/**
 * Exhibition-grade terrazzo albedo used by the live renderer. The authored 512 px normal and
 * roughness maps stay intact; only the colour layer is re-authored so aggregate does not read as
 * confetti or dirt at room scale. Chips occupy well under one percent of the tile and stay nearly
 * achromatic, while a one-value broad modulation prevents the base from becoming digitally flat.
 */
export function createQuietTerrazzoAlbedoTexture(
  source?: THREE.Texture | null,
  requestedSize = 512,
): THREE.DataTexture {
  const size = THREE.MathUtils.clamp(Math.round(requestedSize), 256, 512);
  const period = size - 1;
  const data = new Uint8Array(size * size * 4);
  const base = [244, 241, 235] as const;
  for (let y = 0; y < period; y += 1) for (let x = 0; x < period; x += 1) {
    const broad = Math.sin((x / period) * Math.PI * 4 + 0.7) * 0.75
      + Math.cos((y / period) * Math.PI * 4 - 0.35) * 0.55;
    const offset = (y * size + x) * 4;
    data[offset] = Math.round(base[0] + broad);
    data[offset + 1] = Math.round(base[1] + broad);
    data[offset + 2] = Math.round(base[2] + broad);
    data[offset + 3] = 255;
  }

  let state = 0x6d2b79f5;
  const random = () => {
    state = Math.imul(state ^ (state >>> 15), 1 | state);
    state ^= state + Math.imul(state ^ (state >>> 7), 61 | state);
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };
  const palette = [
    [220, 219, 214],
    [229, 226, 219],
    [211, 212, 209],
    [225, 220, 213],
  ] as const;
  const occupied = new Uint8Array(size * size);
  let occupiedPixels = 0;
  for (let chip = 0; chip < 88; chip += 1) {
    const centerX = Math.floor(random() * period);
    const centerY = Math.floor(random() * period);
    const radiusX = 0.85 + random() * 1.25;
    const radiusY = 0.7 + random() * 1.05;
    const color = palette[Math.floor(random() * palette.length)];
    const extentX = Math.ceil(radiusX);
    const extentY = Math.ceil(radiusY);
    for (let dy = -extentY; dy <= extentY; dy += 1) for (let dx = -extentX; dx <= extentX; dx += 1) {
      if ((dx / radiusX) ** 2 + (dy / radiusY) ** 2 > 1) continue;
      const x = (centerX + dx + period) % period;
      const y = (centerY + dy + period) % period;
      const pixel = y * size + x;
      if (occupied[pixel] === 0) {
        occupied[pixel] = 1;
        occupiedPixels += 1;
      }
      const offset = pixel * 4;
      data[offset] = color[0];
      data[offset + 1] = color[1];
      data[offset + 2] = color[2];
    }
  }
  sealArchitecturalTextureEdges(data, size);
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.name = 'ArchitecturalFloorAlbedo_terrazzo_quiet';
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = source?.wrapS ?? THREE.RepeatWrapping;
  texture.wrapT = source?.wrapT ?? THREE.RepeatWrapping;
  texture.repeat.copy(source?.repeat ?? new THREE.Vector2(1, 1));
  texture.offset.copy(source?.offset ?? new THREE.Vector2(0, 0));
  texture.center.copy(source?.center ?? new THREE.Vector2(0, 0));
  texture.rotation = source?.rotation ?? 0;
  texture.anisotropy = source?.anisotropy ?? 1;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.userData = {
    architecturalFloorPresentation: 'terrazzo-quiet',
    architecturalTextureResolution: size,
    chipCoverage: occupiedPixels / (period * period),
    maximumChipSaturation: 0.1,
    chipDiameterPixels: [1, 3],
    deterministic: true,
    tileable: true,
  };
  return installRgba8MipChain(texture, 'srgb-color', true);
}

export function applyArchitecturalMicrostructure<T extends THREE.MeshStandardMaterial>(
  material: T,
  profile: ArchitecturalMicroSurface,
  repeatX = 3,
  repeatY = repeatX,
): T {
  const repeat = new THREE.Vector2(Math.max(0.25, repeatX), Math.max(0.25, repeatY));
  const authoredMap = material.map;
  const requestedTextureSize = activeArchitecturalBuildTextureSize;
  if (activeArchitecturalBuildPbrQuality === 'off' || requestedTextureSize === 0) {
    if (profile === 'timber' || profile === 'fabric' || profile === 'brushed-metal' || profile === 'ceramic') {
      applyProceduralPbrResponse(material, profile);
    } else {
      material.roughness = profile === 'powder-coat' ? 0.72 : 0.88;
      material.metalness = profile === 'eggshell' ? 0 : material.metalness;
      material.envMapIntensity = Math.max(0.5, material.envMapIntensity);
      if (material instanceof THREE.MeshPhysicalMaterial) material.specularIntensity = 0.42;
    }
    material.userData = {
      ...material.userData,
      architecturalMicroSurface: profile,
      architecturalPhysicalTileMeters: profile in PROCEDURAL_PBR_PRESETS
        ? PROCEDURAL_PBR_PRESETS[profile as ProceduralPbrProfile].tileMeters
        : undefined,
      proceduralPbrMapsSkipped: true,
      proceduralPbrRepeat: repeat.toArray(),
    };
    material.needsUpdate = true;
    return material;
  }
  if (profile === 'timber' || profile === 'fabric' || profile === 'brushed-metal' || profile === 'ceramic') {
    const pbrProfile: ProceduralPbrProfile = profile;
    const cacheKey = architecturalBuildTextureCacheKey('pbr', profile, repeat, requestedTextureSize);
    const cached = authoredMap ? undefined : activeArchitecturalBuildTextureCache?.get(cacheKey);
    let textureSize: number = requestedTextureSize;
    if (cached?.pipeline === 'pbr' && cached.metalness) {
      material.map = cached.albedo;
      material.roughnessMap = cached.roughness;
      material.normalMap = cached.normal;
      material.metalnessMap = cached.metalness;
      textureSize = cached.size;
      applyProceduralPbrResponse(material, pbrProfile);
    } else {
      const [tileWidth, tileHeight] = PROCEDURAL_PBR_PRESETS[pbrProfile].tileMeters;
      const sourceTextures = pbrTextureSourcesForActiveBuild(pbrProfile, requestedTextureSize);
      const exactTextures = exactPbrTexturesForActiveBuild(pbrProfile, requestedTextureSize, repeat);
      const binding = bindProceduralMaterialMaps(
        material,
        pbrProfile,
        repeat.x * tileWidth,
        repeat.y * tileHeight,
        {
          size: requestedTextureSize,
          maxAnisotropy: activeArchitecturalBuildMaxAnisotropy,
          sourceTextures,
          textures: exactTextures,
        },
      );
      [
        binding.textures.albedo,
        binding.textures.roughness,
        binding.textures.normal,
        binding.textures.metalness,
      ].forEach((map) => map.repeat.copy(repeat));
      textureSize = binding.textures.size;
      if (!exactTextures) retainExactPbrTexturesForActiveBuild(
        pbrProfile,
        requestedTextureSize,
        repeat,
        binding.textures,
      );
      if (authoredMap) {
        if (!binding.textures.albedo.userData.sharedResource) binding.textures.albedo.dispose();
        material.map = authoredMap;
      } else {
        activeArchitecturalBuildTextureCache?.set(cacheKey, {
          pipeline: 'pbr',
          albedo: binding.textures.albedo,
          roughness: binding.textures.roughness,
          normal: binding.textures.normal,
          metalness: binding.textures.metalness,
          size: binding.textures.size,
        });
      }
    }
    material.bumpMap = null;
    material.bumpScale = 0;
    material.userData = {
      ...material.userData,
      architecturalMicroSurface: profile,
      architecturalTextureResolution: textureSize,
      architecturalPhysicalTileMeters: PROCEDURAL_PBR_PRESETS[pbrProfile].tileMeters,
      proceduralPbrRepeat: repeat.toArray(),
      hdrReflectionEquivalent: true,
      normalOnlyMicroRelief: true,
      proceduralPbrPipeline: true,
    };
    if (activeArchitecturalBuildPbrQuality === 'full') {
      applyArchitecturalMacroResponse(material, pbrProfile);
    }
    material.needsUpdate = true;
    return material;
  }
  const cacheKey = architecturalBuildTextureCacheKey('legacy', profile, repeat, requestedTextureSize);
  const cached = authoredMap ? undefined : activeArchitecturalBuildTextureCache?.get(cacheKey);
  let texture: THREE.Texture;
  let albedo: THREE.Texture;
  let normal: THREE.Texture;
  let textureSize: number;
  if (cached?.pipeline === 'legacy') {
    texture = cached.roughness;
    albedo = cached.albedo;
    normal = cached.normal;
    textureSize = cached.size;
  } else {
    texture = legacyTextureForActiveBuild(
      profile,
      requestedTextureSize,
      'roughness',
      repeat,
      () => createArchitecturalRoughnessTexture(profile, requestedTextureSize),
    );
    albedo = legacyTextureForActiveBuild(
      profile,
      requestedTextureSize,
      'albedo',
      repeat,
      () => createArchitecturalAlbedoTexture(profile, requestedTextureSize),
    );
    normal = legacyTextureForActiveBuild(
      profile,
      requestedTextureSize,
      'normal',
      repeat,
      () => createArchitecturalNormalTexture(profile, requestedTextureSize),
    );
    textureSize = (texture.image as { width: number }).width;
    if (!authoredMap) activeArchitecturalBuildTextureCache?.set(cacheKey, {
      pipeline: 'legacy',
      albedo,
      roughness: texture,
      normal,
      size: textureSize,
    });
  }
  if (!authoredMap) material.map = albedo;
  else if (!cached && !albedo.userData.sharedResource) albedo.dispose();
  material.roughnessMap = texture;
  material.bumpMap = null;
  material.normalMap = normal;
  material.bumpScale = 0;
  const normalScale = profile === 'powder-coat' ? 0.14 : 0.055;
  material.normalScale.set(normalScale, normalScale);
  material.roughness = 1;
  if (profile === 'eggshell') material.metalness = 0;
  material.envMapIntensity = Math.max(0.66, material.envMapIntensity);
  if (material instanceof THREE.MeshPhysicalMaterial) {
    material.specularIntensity = 0.46;
  }
  material.userData = {
    ...material.userData,
    architecturalMicroSurface: profile,
    architecturalTextureResolution: textureSize,
    architecturalPhysicalTileMeters: ARCHITECTURAL_SURFACE_TILE_METERS[profile],
    hdrReflectionEquivalent: true,
    normalOnlyMicroRelief: true,
  };
  if (activeArchitecturalBuildPbrQuality === 'full') {
    applyArchitecturalMacroResponse(material, profile === 'eggshell' ? 'wall-eggshell' : profile);
  }
  material.needsUpdate = true;
  return material;
}

function architecturalBuildTextureCacheKey(
  pipeline: ArchitecturalBuildTextureBundle['pipeline'],
  profile: ArchitecturalMicroSurface,
  repeat: THREE.Vector2,
  size: number,
): string {
  return `${pipeline}:${profile}:${size}:${repeat.x.toFixed(6)}:${repeat.y.toFixed(6)}`;
}

function applyProceduralPbrResponse(material: THREE.MeshStandardMaterial, profile: ProceduralPbrProfile): void {
  const preset = PROCEDURAL_PBR_PRESETS[profile];
  material.roughness = 1;
  material.metalness = profile === 'brushed-metal' ? 1 : preset.metalnessRange[1];
  material.normalScale.set(preset.normalScale[0], preset.normalScale[1]);
  material.envMapIntensity = preset.envMapIntensity;
  if (material instanceof THREE.MeshPhysicalMaterial) {
    material.specularIntensity = preset.specularIntensity;
    material.anisotropy = preset.anisotropy;
    material.anisotropyRotation = 0;
    material.sheen = preset.sheen;
    material.sheenRoughness = preset.sheenRoughness;
    material.clearcoat = preset.clearcoat;
    material.clearcoatRoughness = preset.clearcoatRoughness;
    if (profile === 'ceramic') material.ior = 1.52;
  }
  material.userData = {
    ...material.userData,
    proceduralPbrProfile: profile,
    proceduralPbrTileMeters: preset.tileMeters,
    albedoContainsLighting: false,
    proceduralPbrResourceOwnership: 'scene-build-shared',
    proceduralPbrMacroResponseGate: PROCEDURAL_PBR_MACRO_RESPONSE_GATES,
  };
}

export function applyArchitecturalMicrostructurePhysical<T extends THREE.MeshStandardMaterial>(
  material: T,
  profile: ArchitecturalMicroSurface,
  widthMeters: number,
  heightMeters: number,
): T {
  const [repeatX, repeatY] = architecturalSurfaceRepeatForDimensions(profile, widthMeters, heightMeters);
  const result = applyArchitecturalMicrostructure(material, profile, repeatX, repeatY);
  result.userData = {
    ...result.userData,
    architecturalSurfaceDimensionsMeters: [Math.abs(widthMeters), Math.abs(heightMeters)],
    architecturalRepeatMode: 'real-world',
  };
  return result;
}

/** Keeps the studio floor edge beyond every supported camera fit, removing a false horizon seam. */
export function architecturalContextGroundSize(project: Pick<StoreProject, 'frontage' | 'depth'>): number {
  return Math.max(200, Math.max(project.frontage, project.depth) * 24);
}

function contextSurface(
  name: string,
  width: number,
  depth: number,
  y: number,
  z: number,
  material: THREE.MeshStandardMaterial,
  role: string,
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), material);
  mesh.name = name;
  mesh.position.set(0, y, z);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  mesh.userData = { siteContext: true, contextRole: role, exportExcluded: true, ignoreRaycast: true };
  return mesh;
}

/** Low-draw-call exterior context used only by detailed presentation/walkthrough viewports. */
export function createArchitecturalSiteContext(
  project: Pick<StoreProject, 'frontage' | 'depth'>,
  detailed: boolean,
): THREE.Group {
  const groundWidth = architecturalContextGroundSize(project);
  const context = new THREE.Group();
  context.name = 'Context_Ground';
  context.userData = {
    exportExcluded: true,
    ignoreRaycast: true,
    seamlessContext: true,
    siteContextVersion: detailed ? 'architectural-arrival-v1' : 'atmosphere-continuation-v1',
  };
  if (!detailed) {
    const material = new THREE.MeshBasicMaterial({
      color: THREE_VISUAL_PROFILE.contextGround,
      fog: true,
      toneMapped: false,
      depthWrite: true,
    });
    const base = new THREE.Mesh(new THREE.PlaneGeometry(groundWidth, groundWidth), material);
    base.rotation.x = -Math.PI / 2;
    base.position.y = -0.19;
    base.name = 'Context_Ground_Base';
    base.userData = { seamlessContext: true, contextRole: 'atmosphere-ground', ignoreRaycast: true, exportExcluded: true };
    context.add(base);
    return context;
  }

  // The storefront faces the street at plan bottom (+z), matching the 2D 「道路側」 and the
  // entrance validation rule; `street` is the outward unit direction from that facade.
  const street = 1;
  const frontZ = street * project.depth / 2;
  const sidewalkDepth = 2.5;
  const roadDepth = 6.4;
  const contextWidth = Math.min(groundWidth * 0.46, project.frontage + 30);
  const roadCenterZ = frontZ + street * (sidewalkDepth + roadDepth / 2);
  const materials = {
    ground: new THREE.MeshStandardMaterial({ color: '#343d41', roughness: 1, metalness: 0, envMapIntensity: 0.18 }),
    site: new THREE.MeshStandardMaterial({ color: '#666a66', roughness: 0.94, metalness: 0.01, envMapIntensity: 0.24 }),
    road: new THREE.MeshStandardMaterial({ color: '#202527', roughness: 0.97, metalness: 0.01, envMapIntensity: 0.16 }),
    sidewalk: new THREE.MeshStandardMaterial({ color: '#a9a69d', roughness: 0.91, metalness: 0.01, envMapIntensity: 0.32 }),
    approach: new THREE.MeshStandardMaterial({ color: '#c6b49b', roughness: 0.78, metalness: 0.01, envMapIntensity: 0.42 }),
    curb: new THREE.MeshStandardMaterial({ color: '#d1ccc0', roughness: 0.86, metalness: 0.01, envMapIntensity: 0.34 }),
    marking: new THREE.MeshStandardMaterial({ color: '#d9c989', roughness: 0.82, metalness: 0, envMapIntensity: 0.3 }),
    metal: new THREE.MeshStandardMaterial({ color: '#344140', roughness: 0.26, metalness: 0.72, envMapIntensity: 1.08 }),
    planter: new THREE.MeshStandardMaterial({ color: '#4c504c', roughness: 0.72, metalness: 0.08, envMapIntensity: 0.44 }),
    foliage: new THREE.MeshStandardMaterial({ color: '#3e6750', roughness: 0.8, metalness: 0, envMapIntensity: 0.34 }),
    figure: new THREE.MeshStandardMaterial({ color: '#354844', roughness: 0.68, metalness: 0.03, envMapIntensity: 0.38 }),
    skin: new THREE.MeshStandardMaterial({ color: '#b58e72', roughness: 0.74, metalness: 0, envMapIntensity: 0.28 }),
  };
  context.add(
    contextSurface('Context_Ground_Base', groundWidth, groundWidth, -0.205, 0, materials.ground, 'shadow-receiving-ground'),
    contextSurface('Context_Site_Apron', project.frontage + 10, project.depth + 9, -0.115, -street * 0.65, materials.site, 'site-apron'),
    contextSurface('Context_Road', contextWidth, roadDepth, -0.17, roadCenterZ, materials.road, 'street'),
    contextSurface('Context_Sidewalk', contextWidth, sidewalkDepth, -0.045, frontZ + street * sidewalkDepth / 2, materials.sidewalk, 'sidewalk'),
    contextSurface('Context_Entrance_Approach', Math.min(3.6, project.frontage * 0.34), sidewalkDepth + 0.35, -0.012, frontZ + street * (sidewalkDepth / 2 - 0.08), materials.approach, 'entrance-approach'),
  );
  const curb = new THREE.Mesh(new THREE.BoxGeometry(contextWidth, 0.16, 0.2), materials.curb);
  curb.name = 'Context_Curb';
  curb.position.set(0, -0.105, frontZ + street * sidewalkDepth);
  curb.castShadow = true;
  curb.receiveShadow = true;
  curb.userData = { siteContext: true, contextRole: 'curb', exportExcluded: true, ignoreRaycast: true };
  context.add(curb);

  const laneGeometry = new THREE.BoxGeometry(2.7, 0.018, 0.11);
  const laneCount = Math.max(4, Math.floor(contextWidth / 4.2));
  const laneMarkers = new THREE.InstancedMesh(laneGeometry, materials.marking, laneCount);
  laneMarkers.name = 'Context_Road_LaneMarkers';
  const laneMatrix = new THREE.Matrix4();
  for (let index = 0; index < laneCount; index += 1) {
    const x = (index - (laneCount - 1) / 2) * 4.15;
    laneMarkers.setMatrixAt(index, laneMatrix.makeTranslation(x, -0.151, roadCenterZ));
  }
  laneMarkers.instanceMatrix.needsUpdate = true;
  laneMarkers.receiveShadow = true;
  laneMarkers.userData = { siteContext: true, contextRole: 'road-scale-markings', exportExcluded: true, ignoreRaycast: true };
  context.add(laneMarkers);

  const bollardGeometry = new THREE.CylinderGeometry(0.075, 0.09, 0.68, 12);
  const bollards = new THREE.InstancedMesh(bollardGeometry, materials.metal, 4);
  bollards.name = 'Context_Entrance_Bollards';
  [-2.05, -1.42, 1.42, 2.05].forEach((x, index) => {
    bollards.setMatrixAt(index, new THREE.Matrix4().makeTranslation(x, 0.325, frontZ + street * 0.58));
  });
  bollards.instanceMatrix.needsUpdate = true;
  bollards.castShadow = true;
  bollards.receiveShadow = true;
  bollards.userData = { siteContext: true, contextRole: 'arrival-bollards', exportExcluded: true, ignoreRaycast: true };
  context.add(bollards);

  const landscapeX = project.frontage / 2 + 1.45;
  const landscapePositions = [
    new THREE.Vector3(-landscapeX, 0.13, frontZ + street * 1.05),
    new THREE.Vector3(landscapeX, 0.13, frontZ + street * 1.05),
    new THREE.Vector3(-landscapeX, 0.13, frontZ - street * 2.7),
    new THREE.Vector3(landscapeX, 0.13, frontZ - street * 2.7),
  ];
  const planters = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.48, 0.54, 0.38, 14), materials.planter, landscapePositions.length);
  const foliage = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.72, 2), materials.foliage, landscapePositions.length);
  landscapePositions.forEach((position, index) => {
    planters.setMatrixAt(index, new THREE.Matrix4().makeTranslation(position.x, position.y, position.z));
    foliage.setMatrixAt(index, new THREE.Matrix4().compose(
      new THREE.Vector3(position.x, 1.02, position.z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), index * 1.17),
      new THREE.Vector3(0.84, 1.18 + (index % 2) * 0.12, 0.84),
    ));
  });
  [planters, foliage].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { siteContext: true, contextRole: mesh === planters ? 'landscape-planters' : 'landscape-foliage', exportExcluded: true, ignoreRaycast: true };
  });
  planters.name = 'Context_Landscape_Planters';
  foliage.name = 'Context_Landscape_Foliage';
  context.add(planters, foliage);

  const humanBodyRadius = 0.18;
  const humanBodyLength = 1.05;
  const humanBodyCenterY = (humanBodyLength + humanBodyRadius * 2) / 2;
  const humanHeadRadius = 0.17;
  const humanHeadCenterY = 1.55;
  const bodyGeometry = new THREE.CapsuleGeometry(humanBodyRadius, humanBodyLength, 4, 10);
  const headGeometry = new THREE.SphereGeometry(humanHeadRadius, 12, 8);
  const figures = new THREE.InstancedMesh(bodyGeometry, materials.figure, 2);
  const heads = new THREE.InstancedMesh(headGeometry, materials.skin, 2);
  const figurePositions = [
    new THREE.Vector3(-0.82, humanBodyCenterY, frontZ + street * 1.28),
    new THREE.Vector3(0.94, humanBodyCenterY, frontZ + street * 1.68),
  ];
  figurePositions.forEach((position, index) => {
    figures.setMatrixAt(index, new THREE.Matrix4().makeTranslation(position.x, position.y, position.z));
    heads.setMatrixAt(index, new THREE.Matrix4().makeTranslation(position.x, humanHeadCenterY, position.z));
  });
  [figures, heads].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = {
      siteContext: true,
      contextRole: 'human-scale-cue',
      humanScaleHeightMeters: humanHeadCenterY + humanHeadRadius,
      exportExcluded: true,
      ignoreRaycast: true,
    };
  });
  figures.name = 'Context_HumanScale_Bodies';
  heads.name = 'Context_HumanScale_Heads';
  context.add(figures, heads);
  return context;
}

export function architecturalFogTransmittanceAtDistance(distance: number): number {
  const safeDistance = Math.max(0, Number.isFinite(distance) ? distance : 0);
  return Math.exp(-((THREE_VISUAL_PROFILE.fogDensity * safeDistance) ** 2));
}

export function architecturalAtmosphereLowerColor(): THREE.Color {
  return new THREE.Color(THREE_VISUAL_PROFILE.fog);
}

export function calibratedToneMappingExposure(exposure: number): number {
  const finite = Number.isFinite(exposure) ? exposure : 1;
  return THREE.MathUtils.clamp(finite * THREE_VISUAL_PROFILE.exposureScale, 0.42, 1.48);
}

/** Variance shadows provide a stable, physically softer penumbra in r185. */
export function architecturalShadowMapType(): THREE.ShadowMapType {
  return THREE.VSMShadowMap;
}

export function architecturalEnvironmentIntensityForTemplate(template: ViewSettings['template']): number {
  return template === 'presentation' || template === 'walkthrough'
    ? THREE_VISUAL_PROFILE.environmentIntensity
    : 0.48;
}

/** Stable renderer defaults. The scene already expands its far plane from measured bounds, so
 * standard depth is preferred over making an optional reverse-Z extension a runtime dependency. */
export function threeRendererParameters(): THREE.WebGLRendererParameters {
  return {
    antialias: true,
    alpha: false,
    depth: true,
    stencil: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
    reversedDepthBuffer: false,
  };
}

export type ViewportEnvironmentResources = Readonly<{
  texture: THREE.Texture;
  dispose: () => void;
}>;

export type ViewportEnvironmentFactory = (renderer: THREE.WebGLRenderer) => ViewportEnvironmentResources;

/** Environment memory is never allocated when the policy rejects the enhancement. */
export function createViewportEnvironmentResources(
  policy: RenderingPolicy,
  renderer: THREE.WebGLRenderer,
  factory: ViewportEnvironmentFactory = createRoomEnvironmentResources,
): ViewportEnvironmentResources | null {
  const decision = renderingResourceDecision(policy, { kind: 'environment-map', importance: 'enhancement' });
  if (!decision.create) return null;
  const created = factory(renderer);
  let disposed = false;
  return Object.freeze({
    texture: created.texture,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      created.dispose();
    },
  });
}

export function shouldRetainViewportEnvironmentResources(policy: RenderingPolicy): boolean {
  return !policy.reasons.includes('low-memory-cap');
}

/**
 * Builds an isolated target scene for shader preparation. Candidate geometry, local lights,
 * architectural lighting, fog and environment must be compiled together: using the live scene as
 * `compileAsync`'s target leaks the requested light/shadow defines into the still-visible previous
 * quality tier and can make an ordinary interleaved frame synchronously link unfinished programs.
 */
export function createCandidateCompilationScene(
  liveScene: THREE.Scene,
  candidateModelRoot: THREE.Group,
  candidateHelperRoot: THREE.Group,
  candidateLightingRoot: THREE.Group,
  candidateAtmosphere: THREE.Mesh | null,
  environment: THREE.Texture | null,
  environmentIntensity: number,
): THREE.Scene {
  const target = new THREE.Scene();
  target.name = 'Floorplan_CandidateCompilationScene';
  target.background = liveScene.background;
  target.backgroundBlurriness = liveScene.backgroundBlurriness;
  target.backgroundIntensity = liveScene.backgroundIntensity;
  target.backgroundRotation.copy(liveScene.backgroundRotation);
  target.environment = environment;
  target.environmentIntensity = environmentIntensity;
  target.environmentRotation.copy(liveScene.environmentRotation);
  target.fog = liveScene.fog;
  target.overrideMaterial = liveScene.overrideMaterial;
  target.add(candidateModelRoot, candidateHelperRoot, candidateLightingRoot);
  if (candidateAtmosphere) target.add(candidateAtmosphere);
  target.updateMatrixWorld(true);
  return target;
}

/** Atomic, reversible scene-root exchange used by candidate commit and rollback (including HMR). */
export function swapViewportSceneResourceRoots(
  scene: THREE.Scene,
  outgoingLighting: THREE.Group | null | undefined,
  incomingLighting: THREE.Group | null | undefined,
  outgoingAtmosphere: THREE.Mesh | null | undefined,
  incomingAtmosphere: THREE.Mesh | null | undefined,
): void {
  if (outgoingLighting?.parent === scene) scene.remove(outgoingLighting);
  if (outgoingAtmosphere?.parent === scene) scene.remove(outgoingAtmosphere);
  if (incomingLighting && incomingLighting.parent !== scene) scene.add(incomingLighting);
  if (incomingAtmosphere && incomingAtmosphere.parent !== scene) scene.add(incomingAtmosphere);
}

export function candidateProgramPreparationAudit(
  preparedProgramCount: number | undefined,
  renderedProgramCount: number | undefined,
): Readonly<{ measured: boolean; valid: boolean; delta: number | null }> {
  if (
    !Number.isInteger(preparedProgramCount)
    || preparedProgramCount === undefined
    || preparedProgramCount < 0
    || !Number.isInteger(renderedProgramCount)
    || renderedProgramCount === undefined
    || renderedProgramCount < 0
  ) {
    return Object.freeze({ measured: false, valid: false, delta: null });
  }
  const delta = renderedProgramCount - preparedProgramCount;
  return Object.freeze({ measured: true, valid: delta === 0, delta });
}

export const CANDIDATE_PROGRAM_STABILIZATION_MAX_FRAMES = 6;
export const CANDIDATE_PROGRAM_STABILIZATION_BUDGET_MS = 3_000;

export function candidateProgramStabilizationDecision(
  audit: ReturnType<typeof candidateProgramPreparationAudit>,
  consecutiveStableFrames: number,
  currentFrameCount: number,
  elapsedMs: number,
): Readonly<{ action: 'settle' | 'pass' | 'fail'; nextStableFrames: number }> {
  if (!audit.measured || audit.delta === null || audit.delta < 0) {
    return Object.freeze({ action: 'fail', nextStableFrames: 0 });
  }
  const withinBound = currentFrameCount < CANDIDATE_PROGRAM_STABILIZATION_MAX_FRAMES
    && Number.isFinite(elapsedMs)
    && elapsedMs <= CANDIDATE_PROGRAM_STABILIZATION_BUDGET_MS;
  if (audit.delta > 0) {
    return Object.freeze({ action: withinBound ? 'settle' : 'fail', nextStableFrames: 0 });
  }
  const nextStableFrames = consecutiveStableFrames + 1;
  if (nextStableFrames >= 2) return Object.freeze({ action: 'pass', nextStableFrames });
  return Object.freeze({ action: withinBound ? 'settle' : 'fail', nextStableFrames });
}

export type CandidateProgramAuditRecord = Readonly<{
  key: string;
  stage: RenderedQualityStage;
  prepared: number | null;
  rendered: number | null;
  delta: number | null;
  valid: boolean;
  outcome: 'checkpoint' | 'settling-growth' | 'settling-stable' | 'pass' | 'fail' | 'degraded-baseline';
  unexpected: readonly Readonly<{ id: number; name?: string }>[];
}>;

export function appendCandidateProgramAuditHistory(
  canvas: Pick<HTMLCanvasElement, 'dataset'>,
  record: CandidateProgramAuditRecord,
): readonly CandidateProgramAuditRecord[] {
  let previous: CandidateProgramAuditRecord[] = [];
  try {
    const parsed = JSON.parse(canvas.dataset.candidateProgramAuditHistory ?? '[]') as unknown;
    if (Array.isArray(parsed)) previous = parsed as CandidateProgramAuditRecord[];
  } catch {
    previous = [];
  }
  const history = [...previous, record].slice(-8);
  canvas.dataset.candidateProgramAuditHistory = JSON.stringify(history);
  return Object.freeze(history);
}

/**
 * The exact pass deliberately names the candidate scene as both traversal root and target scene.
 * Keeping the third argument explicit prevents a refactor from compiling against the live scene's
 * light/environment state while the old scene is still serving interaction frames.
 */
export function compileExactCandidateScene(
  renderer: THREE.WebGLRenderer,
  candidateScene: THREE.Scene,
  camera: THREE.Camera,
): Promise<unknown> {
  return renderer.compileAsync(candidateScene, camera, candidateScene);
}

export function renderCandidateRollbackFrame(
  renderer: THREE.WebGLRenderer,
  previousScene: THREE.Scene,
  camera: THREE.Camera,
): Readonly<{ drawCalls: number; triangles: number; lines: number; programCount: number }> {
  renderer.setRenderTarget(null);
  renderer.render(previousScene, camera);
  return Object.freeze({
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    lines: renderer.info.render.lines,
    programCount: renderer.info.programs?.length ?? 0,
  });
}

export function hasRenderableModelContent(root: THREE.Object3D): boolean {
  let found = false;
  root.traverse((object) => {
    if (found) return;
    const renderable = object as THREE.Object3D & {
      isMesh?: boolean;
      isLine?: boolean;
      isLineSegments?: boolean;
      isPoints?: boolean;
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };
    if (
      (renderable.isMesh || renderable.isLine || renderable.isLineSegments || renderable.isPoints)
      && renderable.geometry
      && renderable.material
    ) found = true;
  });
  return found;
}

export function candidateRollbackFallbackLod(
  buildStage: 'cancelled' | 'failed',
  failedLod: RenderLod,
): RenderLod | null {
  return buildStage === 'failed' && failedLod === 'detailed' ? 'fast' : null;
}

export type WebglRendererClass = 'software' | 'hardware' | 'unknown';
export type WebglRendererInspection = Readonly<{
  classification: WebglRendererClass;
  rendererName: string;
  reason: string;
}>;

const SOFTWARE_WEBGL_RENDERER_TOKENS = Object.freeze([
  'swiftshader',
  'llvmpipe',
  'softpipe',
  'software rasterizer',
  'microsoft basic render',
  'lavapipe',
  'warp renderer',
] as const);
const HARDWARE_WEBGL_RENDERER_TOKENS = Object.freeze([
  'nvidia',
  'geforce',
  'amd',
  'radeon',
  'intel',
  'iris',
  'apple gpu',
  'mali',
  'adreno',
  'powervr',
] as const);

/** Unknown or masked renderer strings are deliberately not treated as software. */
export function classifyWebglRendererName(rendererName: string | null | undefined): WebglRendererInspection {
  const normalizedName = rendererName?.trim() ?? '';
  if (!normalizedName) {
    return Object.freeze({
      classification: 'unknown',
      rendererName: '',
      reason: 'renderer-name-unavailable',
    });
  }
  const comparableName = normalizedName.toLocaleLowerCase('en-US');
  const softwareToken = SOFTWARE_WEBGL_RENDERER_TOKENS.find((token) => comparableName.includes(token));
  if (softwareToken) {
    return Object.freeze({
      classification: 'software',
      rendererName: normalizedName,
      reason: `software-token:${softwareToken}`,
    });
  }
  const hardwareToken = HARDWARE_WEBGL_RENDERER_TOKENS.find((token) => comparableName.includes(token));
  if (hardwareToken) {
    return Object.freeze({
      classification: 'hardware',
      rendererName: normalizedName,
      reason: `hardware-token:${hardwareToken}`,
    });
  }
  return Object.freeze({
    classification: 'unknown',
    rendererName: normalizedName,
    reason: 'renderer-name-unrecognized',
  });
}

export function inspectWebglRenderer(renderer: THREE.WebGLRenderer): WebglRendererInspection {
  try {
    const context = renderer.getContext();
    const debugInfo = context.getExtension('WEBGL_debug_renderer_info') as null | {
      UNMASKED_RENDERER_WEBGL: number;
    };
    const rendererName = String(context.getParameter(
      debugInfo?.UNMASKED_RENDERER_WEBGL ?? context.RENDERER,
    ) ?? '').trim();
    const classified = classifyWebglRendererName(rendererName);
    const source = debugInfo ? 'unmasked-renderer' : 'masked-renderer';
    return Object.freeze({
      ...classified,
      reason: `${source}:${classified.reason}`,
    });
  } catch {
    return Object.freeze({
      classification: 'unknown',
      rendererName: '',
      reason: 'renderer-query-failed',
    });
  }
}

const ARCHITECTURAL_ENVIRONMENT_FACE_SIZE = 16;
const ARCHITECTURAL_ENVIRONMENT_FILTER_LEVELS = 7;

function architecturalEnvironmentDirection(face: number, u: number, v: number): THREE.Vector3 {
  const direction = face === 0 ? new THREE.Vector3(1, v, u)
    : face === 1 ? new THREE.Vector3(-u, 1, -v)
      : face === 2 ? new THREE.Vector3(-u, v, 1)
        : face === 3 ? new THREE.Vector3(-1, v, -u)
          : face === 4 ? new THREE.Vector3(-u, -1, v)
            : new THREE.Vector3(u, v, -1);
  return direction.normalize();
}

/**
 * Creates a build-time-equivalent CubeUV atlas without invoking PMREMGenerator in the transition.
 * The seven 16 px lobes are already roughness-filtered, so every candidate shares one predictable
 * 84 KiB upload and low-gloss glass/metal retain directional warm/cool studio reflections.
 */
export function createArchitecturalEnvironmentTexture(): THREE.DataTexture {
  const faceSize = ARCHITECTURAL_ENVIRONMENT_FACE_SIZE;
  const width = faceSize * 3 * ARCHITECTURAL_ENVIRONMENT_FILTER_LEVELS;
  const height = faceSize * 4;
  const pixels = new Uint8Array(width * height * 4);
  const warmKey = new THREE.Vector3(-0.72, 0.48, 0.26).normalize();
  const coolKey = new THREE.Vector3(0.62, 0.56, -0.55).normalize();
  const neutral = new THREE.Vector3(0.155, 0.17, 0.19);
  const detailByFilter = [1, 0.78, 0.59, 0.42, 0.28, 0.17, 0.09] as const;
  const write = (x: number, y: number, color: THREE.Vector3) => {
    const offset = (y * width + x) * 4;
    pixels[offset] = Math.round(THREE.MathUtils.clamp(color.x, 0, 1) * 255);
    pixels[offset + 1] = Math.round(THREE.MathUtils.clamp(color.y, 0, 1) * 255);
    pixels[offset + 2] = Math.round(THREE.MathUtils.clamp(color.z, 0, 1) * 255);
    pixels[offset + 3] = 255;
  };
  detailByFilter.forEach((detail, filterIndex) => {
    for (let face = 0; face < 6; face += 1) {
      const faceX = filterIndex * faceSize * 3 + (face % 3) * faceSize;
      const faceY = face >= 3 ? faceSize : 0;
      for (let y = 0; y < faceSize; y += 1) {
        for (let x = 0; x < faceSize; x += 1) {
          const u = ((x + 0.5) / faceSize) * 2 - 1;
          const v = ((y + 0.5) / faceSize) * 2 - 1;
          const direction = architecturalEnvironmentDirection(face, u, v);
          const sky = THREE.MathUtils.smoothstep(direction.y, -0.28, 0.86);
          const ground = 1 - THREE.MathUtils.smoothstep(direction.y, -0.46, 0.08);
          const warm = Math.pow(Math.max(0, direction.dot(warmKey)), 20) * 0.82;
          const cool = Math.pow(Math.max(0, direction.dot(coolKey)), 15) * 0.54;
          const ceiling = Math.pow(Math.max(0, direction.y), 10) * 0.24;
          // Bright band just above the horizon: vertical glazing mostly reflects these directions,
          // so it reads as sky-over-street instead of a uniform grey pane.
          const horizon = Math.exp(-(((direction.y - 0.06) / 0.14) ** 2)) * (direction.y > -0.04 ? 1 : 0.35);
          const directional = new THREE.Vector3(
            0.07 + sky * 0.11 + ground * 0.045 + warm * 1.00 + cool * 0.18 + ceiling * 0.52 + horizon * 0.26,
            0.08 + sky * 0.14 + ground * 0.035 + warm * 0.58 + cool * 0.46 + ceiling * 0.48 + horizon * 0.29,
            0.10 + sky * 0.20 + ground * 0.025 + warm * 0.24 + cool * 0.86 + ceiling * 0.43 + horizon * 0.33,
          );
          write(faceX + x, faceY + y, neutral.clone().lerp(directional, detail));
        }
      }
    }
  });
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.name = 'Architectural_Studio_CubeUV_16';
  texture.mapping = THREE.CubeUVReflectionMapping;
  texture.colorSpace = THREE.LinearSRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  texture.userData = {
    ...texture.userData,
    architecturalPrefilteredEnvironment: true,
    faceSize,
    filterLevels: ARCHITECTURAL_ENVIRONMENT_FILTER_LEVELS,
  };
  return texture;
}

function createRoomEnvironmentResources(_renderer: THREE.WebGLRenderer): ViewportEnvironmentResources {
  const texture = createArchitecturalEnvironmentTexture();
  return Object.freeze({
    texture,
    dispose: () => texture.dispose(),
  });
}

export function describeSceneReadiness(status: SceneReadinessStatus): string {
  if (status.pending > 0) return `3D資産読込中（${status.pending}処理）`;
  if (status.cancellations > 0) return '3D資産の読込をキャンセルしました';
  if (status.failures > 0) return '一部の3D資産を簡易表示中';
  return '';
}

/** Tracks the current scene's asynchronous asset work and serializes capture/export consumers. */
export class SceneReadinessBarrier {
  private tasks = new Map<symbol, { settled: Promise<void>; cancel: (userInitiated: boolean) => void }>();
  private listeners = new Set<(status: SceneReadinessStatus) => void>();
  private failureCount = 0;
  private cancellationCount = 0;
  private operationTail: Promise<void> = Promise.resolve();

  get status(): SceneReadinessStatus {
    return { pending: this.tasks.size, failures: this.failureCount, cancellations: this.cancellationCount };
  }

  subscribe(listener: (status: SceneReadinessStatus) => void): () => void {
    this.listeners.add(listener);
    listener(this.status);
    return () => { this.listeners.delete(listener); };
  }

  track(work: Promise<unknown>, options: SceneReadinessTrackOptions = {}): () => void {
    if (this.tasks.size === 0) {
      this.failureCount = 0;
      this.cancellationCount = 0;
    }
    const token = Symbol('scene-readiness');
    let active = true;
    let resolveSettled: () => void = () => undefined;
    const settled = new Promise<void>((resolve) => { resolveSettled = resolve; });
    let timeout: ReturnType<typeof setTimeout> | undefined;
    const finish = (outcome: 'success' | 'failure' | 'cancelled' | 'silent') => {
      if (!active) return;
      active = false;
      if (timeout !== undefined) clearTimeout(timeout);
      this.tasks.delete(token);
      if (outcome === 'failure') this.failureCount += 1;
      if (outcome === 'cancelled') this.cancellationCount += 1;
      resolveSettled();
      this.emit();
    };
    const cancel = (userInitiated: boolean) => {
      if (!active) return;
      options.onCancel?.();
      finish(userInitiated ? 'cancelled' : 'silent');
    };
    this.tasks.set(token, { settled, cancel });
    const timeoutMs = Math.max(0, options.timeoutMs ?? SCENE_ASSET_TIMEOUT_MS);
    if (timeoutMs > 0) {
      timeout = setTimeout(() => {
        if (!active) return;
        options.onCancel?.();
        finish('failure');
      }, timeoutMs);
    }
    this.emit();
    void work.then(() => finish('success'), () => finish('failure'));
    return () => cancel(false);
  }

  async waitUntilSettled(): Promise<SceneReadinessStatus> {
    while (this.tasks.size > 0) await Promise.all([...this.tasks.values()].map((task) => task.settled));
    return this.status;
  }

  cancelAll(): void {
    [...this.tasks.values()].forEach((task) => task.cancel(true));
  }

  clearFailures(): void {
    if (this.tasks.size > 0 || (this.failureCount === 0 && this.cancellationCount === 0)) return;
    this.failureCount = 0;
    this.cancellationCount = 0;
    this.emit();
  }

  runWhenReady<T>(operation: () => Promise<T> | T): Promise<T> {
    const task = this.operationTail.then(async () => {
      await this.waitUntilSettled();
      return operation();
    });
    this.operationTail = task.then(() => undefined, () => undefined);
    return task;
  }

  private emit(): void {
    const status = this.status;
    this.listeners.forEach((listener) => listener(status));
  }
}

type MoveDrag3DState = {
  mode: 'move';
  selection: Exclude<Selection, null>;
  startClientX: number;
  startClientY: number;
  offsetX: number;
  offsetY: number;
  active: boolean;
};
type RotateDrag3DState = {
  mode: 'rotate';
  fixtureId: string;
  startClientX: number;
  startClientY: number;
  initialRotation: number;
  currentRotation: number;
  active: boolean;
};
type Drag3DState = MoveDrag3DState | RotateDrag3DState;
type GltfCacheEntry = { signature: string; promise: Promise<THREE.Group> };
export type CutawayTarget = { object: THREE.Object3D; sectionTrace?: THREE.Object3D };
export type RenderedQualityStage = 'fast' | 'detailed-core' | 'detailed-enhanced' | 'detailed-final';
type PendingQualityFrameSwap = {
  key: string;
  stage: RenderedQualityStage;
  transitionGeneration?: number;
  shaderLeaseScopeToken?:string;
  previousModelRoot: THREE.Group;
  previousHelperRoot: THREE.Group;
  candidateModelRoot: THREE.Group;
  candidateHelperRoot: THREE.Group;
  candidateCutawayTargets: CutawayTarget[];
  structuralSignature: string;
  fixtureGeometrySignature: string;
  presentationSettings: string;
  shadowPresentation: string;
  renderingPolicy: RenderingPolicy;
  candidateLightingRoot: THREE.Group;
  previousLightingRoot: THREE.Group;
  candidateAtmosphere: THREE.Mesh | null;
  previousAtmosphere: THREE.Mesh | null;
  candidateEnvironmentResources: ViewportEnvironmentResources | null;
  previousEnvironmentResources: ViewportEnvironmentResources | null;
  candidateOwnsEnvironmentResources: boolean;
  candidateEnvironmentEnabled: boolean;
  previousSceneEnvironment: THREE.Texture | null;
  previousEnvironmentIntensity: number;
  previousShadowMapEnabled: boolean;
  previousToneMappingExposure: number;
  previousShadowMapSizeDataset?: string;
  previousAreaLightCountDataset?: string;
  previousEnvironmentAllocatedDataset?: string;
  preparedProgramCount?: number;
  preparedProgramIds?: Set<number>;
  /** First exact live-target frame establishes the authoritative program checkpoint. */
  liveProofPending?: boolean;
  liveProofStartedAt?: number;
  liveProofFrameCount?: number;
  liveProofStableFrameCount?: number;
  /** Optional only so an already-live pre-update HMR payload can still roll back safely. */
  candidateLevelPresentationState?: LevelPresentationState;
  /** Optional only so an already-live pre-update HMR payload can still roll back safely. */
  previousLevelPresentationState?: LevelPresentationState;
};
type PendingEnhancementPreparation = {
  key: string;
  candidateModelRoot: THREE.Group;
  cancel: () => void;
};
type LevelPresentationRecord = {
  object: THREE.Object3D;
  levelId: string;
  /** Visibility before transient active/ghost/all presentation is applied. */
  registeredVisible: boolean;
  /** Heavy authored detail that is omitted only from inactive ghost-floor rendering. */
  suppressInGhost: boolean;
  baseVisible?: boolean;
  baseCastShadow: boolean;
  baseReceiveShadow: boolean;
  baseRenderOrder: number;
  baseMaterial?: THREE.Material | THREE.Material[];
};
type LevelRootPresentationRecord = {
  root: THREE.Object3D;
  levelId: string;
  elevation: number;
  baseVisible: boolean;
  objects: LevelPresentationRecord[];
};
export type LevelPresentationState = {
  roots: Map<THREE.Object3D, LevelRootPresentationRecord>;
  objects: Map<THREE.Object3D, LevelPresentationRecord>;
  ghostMaterialCache: Map<THREE.Material, Map<string, THREE.Material>>;
  ghostMaterials: Set<THREE.Material>;
  mode: LevelDisplayMode | null;
  activeLevelId: string | null;
};

export function createLevelPresentationState(): LevelPresentationState {
  return {
    roots: new Map(),
    objects: new Map(),
    ghostMaterialCache: new Map(),
    ghostMaterials: new Set(),
    mode: null,
    activeLevelId: null,
  };
}

type LevelPresentationStateOwner = { current: LevelPresentationState };

/** Installs a fully prepared candidate's isolated presentation registry for its proof frame. */
export function activateCandidateLevelPresentationState(
  owner: LevelPresentationStateOwner,
  candidateState: LevelPresentationState,
): void {
  owner.current = candidateState;
}

/**
 * Releases the previous registry only after the candidate proof frame passed. A missing previous
 * state is an intentional HMR compatibility path for transactions created by an older module.
 */
export function commitCandidateLevelPresentationState(
  owner: LevelPresentationStateOwner,
  candidateState?: LevelPresentationState,
  previousState?: LevelPresentationState,
): void {
  const committedState = candidateState ?? owner.current;
  if (previousState && previousState !== committedState) restoreLevelPresentation(previousState);
  owner.current = committedState;
}

/**
 * Restores presentation ownership and schedules a real old-scene frame on every rollback path.
 * The fallbacks preserve the legacy single-registry semantics for a transaction already pending
 * when HMR replaces this module.
 */
export function rollbackCandidateLevelPresentationState(
  owner: LevelPresentationStateOwner,
  previousModelRoot: THREE.Group,
  previousHelperRoot: THREE.Group,
  activeLevelId: string,
  mode: LevelDisplayMode,
  invalidate: () => void,
  candidateState?: LevelPresentationState,
  previousState?: LevelPresentationState,
): void {
  const stateToRelease = candidateState ?? owner.current;
  restoreLevelPresentation(stateToRelease);
  const restoredState = previousState ?? stateToRelease;
  owner.current = restoredState;
  updateActiveLevelHelperVisibility(previousHelperRoot, activeLevelId, restoredState);
  applyLevelPresentation(previousModelRoot, previousHelperRoot, activeLevelId, mode, restoredState, true);
  invalidate();
}

export function isLevelVisible(mode: LevelDisplayMode, isActiveLevel: boolean): boolean {
  return mode !== 'active-only' || isActiveLevel;
}

export function isLevelInteractive(mode: LevelDisplayMode, activeLevelId: string, candidateLevelId?: string): boolean {
  void mode;
  return !candidateLevelId || candidateLevelId === activeLevelId;
}

export function canStart3DGesture(readOnly: boolean, locked: boolean): boolean {
  return !readOnly && !locked;
}

export function canContinue3DGesture(readOnly: boolean, active: boolean): boolean {
  return !readOnly && active;
}

export function selectable3DEntities(
  activeLevelId: string,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  walls: Wall[],
  openings: Opening[],
  ceilings: Ceiling[],
  layers: ViewSettings['layers'],
): EntitySelection[] {
  const activeWalls = walls.filter((wall) => wall.levelId === activeLevelId);
  const activeWallIds = new Set(activeWalls.map((wall) => wall.id));
  return [
    ...(layers.spaces ? zones.filter((zone) => zone.levelId === activeLevelId).map((zone) => ({ type: 'zone' as const, id: zone.id })) : []),
    ...(layers.walls ? activeWalls.map((wall) => ({ type: 'wall' as const, id: wall.id })) : []),
    ...(layers.openings ? openings.filter((opening) => activeWallIds.has(opening.hostWallId)).map((opening) => ({ type: 'opening' as const, id: opening.id })) : []),
    ...(layers.ceilings ? ceilings.filter((ceiling) => ceiling.levelId === activeLevelId).map((ceiling) => ({ type: 'ceiling' as const, id: ceiling.id })) : []),
    ...(layers.fixtures ? fixtures.filter((fixture) => fixture.levelId === activeLevelId).map((fixture) => ({ type: 'fixture' as const, id: fixture.id })) : []),
    ...(layers.obstacles ? obstacles.filter((obstacle) => obstacle.levelId === activeLevelId).map((obstacle) => ({ type: 'obstacle' as const, id: obstacle.id })) : []),
  ];
}

export function cycle3DSelection(
  candidates: EntitySelection[],
  current: Selection,
  direction: -1 | 1,
): Selection {
  if (candidates.length === 0) return null;
  const currentIndex = current
    ? candidates.findIndex((candidate) => candidate.type === current.type && candidate.id === current.id)
    : -1;
  if (currentIndex < 0) return direction > 0 ? candidates[0] : candidates[candidates.length - 1];
  return candidates[(currentIndex + direction + candidates.length) % candidates.length];
}

/** Keyboard zoom/orbit for a focused non-walk canvas. Arrow-key panning remains delegated to OrbitControls. */
export function apply3DKeyboardCameraCommand(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  target: THREE.Vector3,
  key: string,
  minDistance = 1.2,
  maxDistance = 160,
): boolean {
  const normalized = key.toLowerCase();
  if (normalized === '+' || normalized === '=' || normalized === '-' || normalized === '_') {
    const zoomIn = normalized === '+' || normalized === '=';
    if (camera instanceof THREE.OrthographicCamera) {
      camera.zoom = THREE.MathUtils.clamp(camera.zoom * (zoomIn ? 1.18 : 1 / 1.18), 0.08, 40);
      camera.updateProjectionMatrix();
      return true;
    }
    const offset = camera.position.clone().sub(target);
    const distance = offset.length();
    if (distance < 0.0001) return false;
    const nextDistance = THREE.MathUtils.clamp(distance * (zoomIn ? 0.84 : 1 / 0.84), minDistance, maxDistance);
    camera.position.copy(target).add(offset.multiplyScalar(nextDistance / distance));
    return true;
  }
  if (normalized === 'q' || normalized === 'e') {
    const angle = THREE.MathUtils.degToRad(normalized === 'q' ? -10 : 10);
    const offset = camera.position.clone().sub(target);
    if (offset.lengthSq() < 0.0001) return false;
    const verticalView = Math.abs(offset.clone().normalize().y) > 0.98;
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
    camera.position.copy(target).add(offset);
    if (verticalView) camera.up.applyAxisAngle(new THREE.Vector3(0, 1, 0), angle).normalize();
    camera.lookAt(target);
    return true;
  }
  return false;
}

/** Preserve authored storey height in the scene; only malformed/non-positive data gets a safe fallback. */
export function storeyHeightForScene(height: number): number {
  return Number.isFinite(height) && height > 0 ? height : 3;
}

export function effectiveRenderLod(requested: RenderLod, fixtureCount: number): RenderLod {
  return fixtureCount > 160 ? 'fast' : requested;
}

export type FixtureImportRequest = {
  fixture: Fixture;
  type: FixtureTypeDefinition;
  asset?: AssetModel;
};

/** Ordinary fast LOD never loads arbitrary GLB imports. Bounded bundled native previews use a separate admission path. */
export function fixtureImportRequestsForLod(
  renderLod: RenderLod,
  fixtures: Fixture[],
  fixtureTypes: FixtureTypeDefinition[],
  assets: AssetModel[],
): FixtureImportRequest[] {
  if (renderLod === 'fast') return [];
  const typesById = new Map(fixtureTypes.map((type) => [type.id, type]));
  const assetsById = new Map(assets.filter((asset) => asset.mimeType === 'model/gltf-binary').map((asset) => [asset.id, asset]));
  return fixtures.flatMap((fixture) => {
    const type = fixture.fixtureTypeId ? typesById.get(fixture.fixtureTypeId) : undefined;
    if (!type?.assetModelId) return [];
    // A historical BILLY saved before the new exact shape is never auto-linked to
    // these new built-ins. Unrelated user-authored external GLB assignments remain.
    if(isBillyKnownFamily(fixture)&&!billyNominal(fixture)&&(['near','far'] as const).some(lod=>builtinAssetForPreset(BILLY_PRESET_ID,lod,'0.1.1')?.id===type.assetModelId))return [];
    return [{ fixture, type, asset: assetsById.get(type.assetModelId) }];
  }).sort((first, second) => first.fixture.id.localeCompare(second.fixture.id)
    || first.type.id.localeCompare(second.type.id)
    || (first.asset?.id ?? '').localeCompare(second.asset?.id ?? ''));
}

export const FAST_BUILTIN_PREVIEW_BUDGET = Object.freeze({ models: 12, bytes: 384 * 1024, triangles: 5_000, draws: 100 });
// Measured opaque, texture-free GLB primitive counts only. Small equipment takes priority over
// the much denser refrigerator. The refrigerator keeps its existing near LOD when it fits.
const FAST_BUILTIN_PREVIEW_SPECS = Object.freeze([
  { presetId: 'maruzen-m822e', lod: 'far' as const, revision: '0.1.1', triangles: 244, draws: 15 },
  { presetId: 'maruzen-mgtx126f-backguard1000', lod: 'far' as const, revision: '0.1.3', triangles: 498, draws: 4 },
  { presetId: 'tanico-tre-pr-150', lod: 'far' as const, revision: '0.1.1', triangles: 432, draws: 2 },
  { presetId: 'tanico-tre-wt180nb', lod: 'far' as const, revision: '0.1.1', triangles: 392, draws: 2 },
  { presetId: 'maruzen-bsm1-126rn', lod: 'far' as const, revision: '0.1.0', triangles: 448, draws: 3 },
  { presetId: 'hoshizaki-hr75bt3', lod: 'near' as const, revision: '0.1.0', triangles: 4_700, draws: 25 },
  { presetId: 'hoshizaki-hr75bt3', lod: 'far' as const, revision: '0.1.1', triangles: 300, draws: 4 },
  // Last priority: two separately sorted double-sided BLEND sheets each require two passes.
  { presetId: 'hoshizaki-ssb48dt', lod: 'far' as const, revision: '0.1.0', triangles: 272, draws: 26 },
  { presetId: 'ikea-sandsberg-09420394-black', lod: 'far' as const, revision: '0.1.0', triangles: 156, draws: 3 },
  { presetId: 'ikea-sandsberg-chair-80605430-black', lod: 'far' as const, revision: '0.1.2', triangles: 440, draws: 3 },
  { presetId: 'teraoka-webspeeza-sl-s', lod: 'far' as const, revision: '0.1.2', triangles: 384, draws: 4 },
  { presetId: 'toshibatec-qt300-15-white-max419', lod: 'far' as const, revision: '0.1.1', triangles: 456, draws: 4 },
  { presetId: 'toshibatec-qt30h-12-black-18deg', lod: 'far' as const, revision: '0.1.2', triangles: 216, draws: 4 },
  { presetId: BILLY_PRESET_ID, lod: 'far' as const, revision: '0.1.1', triangles: 132, draws: 2 },
  { presetId: XFX_LIGHT_PRESET_ID, lod: 'far' as const, revision: '0.1.1', triangles: 500, draws: 3 },
  { presetId: 'maruzen-mshc30se-ramp-reference', lod: 'far' as const, revision: '0.1.2', triangles: 444, draws: 4 },
  { presetId: 'teraoka-web3800p-g3-customer104', lod: 'far' as const, revision: '0.1.1', triangles: 88, draws: 4 },
  { presetId: 'teraoka-web3800p-g3-customer104', lod: 'far' as const, revision: '0.1.0', triangles: 88, draws: 4 },
  { presetId: 'fujitsu-as-x404r2', lod: 'far' as const, revision: '0.1.2', triangles: 468, draws: 4 },
  { presetId: 'panasonic-cslx903d2', lod: 'far' as const, revision: '0.1.2', triangles: 104, draws: 3 },
  { presetId: 'hoshizaki-rts120std', lod: 'far' as const, revision: '0.1.0', triangles: 308, draws: 6 },
  { presetId: 'okamura-63y6am-za75', lod: 'far' as const, revision: '0.1.2', triangles: 440, draws: 1 },
  { presetId: 'tanico-tic-a2cpi', lod: 'far' as const, revision: '0.1.1', triangles: 132, draws: 4 },
  { presetId: 'ikea-norden-70422394-white-one-leaf', lod: 'far' as const, revision: '0.1.1', triangles: 360, draws: 2 },
  { presetId: 'storeexpress-61-809-53-2-white', lod: 'far' as const, revision: '0.1.0', triangles: 368, draws: 3 },
  { presetId: 'toto-ls705-nw1', lod: 'far' as const, revision: '0.1.1', triangles: 384, draws: 1 },
  { presetId: 'lixil-ybc-s40s-dv-s826-bw1', lod: 'far' as const, revision: '0.1.0', triangles: 372, draws: 3 },
  { presetId: 'ikea-stig-10498419-black-63', lod: 'far' as const, revision: '0.1.1', triangles: 320, draws: 2 },
  { presetId: 'mitsubishi-pl-zrp80ea-plp-p160ewf-panel', lod: 'far' as const, revision: '0.1.0', triangles: 468, draws: 2 },
  { presetId: 'hoshizaki-im25m2', lod: 'far' as const, revision: '0.1.3', triangles: 432, draws: 2 },
  { presetId: 'hoshizaki-hmn18d', lod: 'far' as const, revision: '0.1.2', triangles: 348, draws: 4 },
  { presetId: 'hoshizaki-jwe400tuc', lod: 'far' as const, revision: '0.1.2', triangles: 332, draws: 4 },
  { presetId: 'tiger-jno-a361xs', lod: 'far' as const, revision: '0.1.1', triangles: 488, draws: 3 },
  { presetId: 'hoshizaki-diw30ap', lod: 'far' as const, revision: '0.1.2', triangles: 492, draws: 4 },
  { presetId: 'yamato-uds211w10-min168', lod: 'far' as const, revision: '0.1.2', triangles: 308, draws: 4 },
  { presetId: 'maruzen-mef5tae', lod: 'far' as const, revision: '0.1.2', triangles: 472, draws: 4 },
  { presetId: 'maruzen-cr44', lod: 'far' as const, revision: '0.1.3', triangles: 488, draws: 4 },
  { presetId: 'maruzen-bds156', lod: 'far' as const, revision: '0.1.1', triangles: 500, draws: 4 },
  { presetId: 'hoshizaki-mic3a-min403', lod: 'far' as const, revision: '0.1.2', triangles: 480, draws: 4 },
  { presetId: 'hoshizaki-rt120mncgml', lod: 'far' as const, revision: '0.1.2', triangles: 496, draws: 4 },
  { presetId: 'hoshizaki-rft120mtcj-handle476', lod: 'far' as const, revision: '0.1.2', triangles: 478, draws: 4 },
  { presetId: 'maruzen-bshd064h', lod: 'far' as const, revision: '0.1.2', triangles: 488, draws: 4 },
  { presetId: 'yamazaki-yw20lid', lod: 'far' as const, revision: '0.1.1', triangles: 472, draws: 4 },
  { presetId: 'hoshizaki-pte100h3wb-wh-min840', lod: 'far' as const, revision: '0.1.1', triangles: 492, draws: 4 },
  { presetId: 'maruzen-mcf085b', lod: 'far' as const, revision: '0.1.2', triangles: 492, draws: 4 },
  { presetId: 'maruzen-msdl5151', lod: 'far' as const, revision: '0.1.2', triangles: 472, draws: 4 },
  { presetId: 'yamazaki-ca387000xmb', lod: 'far' as const, revision: '0.1.3', triangles: 468, draws: 4 },
  { presetId: 'yamazaki-ya97lidbl', lod: 'far' as const, revision: '0.1.3', triangles: 492, draws: 4 },
  { presetId: 'yamazaki-yg41lpc', lod: 'far' as const, revision: '0.1.3', triangles: 476, draws: 4 },
  { presetId: 'yamazaki-yo52lpc', lod: 'far' as const, revision: '0.1.2', triangles: 476, draws: 4 },
  { presetId: 'maruzen-mbrc620', lod: 'far' as const, revision: '0.1.2', triangles: 488, draws: 4 },
  { presetId: 'yamazaki-yb173lle-min600', lod: 'far' as const, revision: '0.1.1', triangles: 424, draws: 3 },
  // Exact texture-free historical geometry; preferred textured near remains for GLB export.
  { presetId: 'yamazaki-yb168lwn', lod: 'far' as const, revision: '0.1.1', triangles: 456, draws: 4 },
  { presetId: 'yamato-pvn901ec100', lod: 'far' as const, revision: '0.1.2', triangles: 496, draws: 4 },
  { presetId: 'yamato-sl20-red-darkgray-folded', lod: 'far' as const, revision: '0.1.3', triangles: 458, draws: 3 },
  { presetId: 'storeexpress-61-818-91-2-black-min1160', lod: 'far' as const, revision: '0.1.2', triangles: 480, draws: 4 },
  { presetId: 'storeexpress-61-427-34-1-white-curtainless', lod: 'far' as const, revision: '0.1.3', triangles: 368, draws: 4 },
  { presetId: 'storeexpress-61-139-7-1-shoe-mirror-stool', lod: 'far' as const, revision: '0.1.1', triangles: 488, draws: 4 },
  { presetId: 'storeexpress-lateral-showcase-90-180', lod: 'far' as const, revision: '0.1.2', triangles: 488, draws: 4 },
  { presetId: 'panasonic-sar-es120fu-open-glass', lod: 'far' as const, revision: '0.1.2', triangles: 486, draws: 4 },
  { presetId: 'maruzen-meg066', lod: 'far' as const, revision: '0.1.2', triangles: 470, draws: 4 },
  { presetId: 'maruzen-bs2-126n', lod: 'far' as const, revision: '0.1.1', triangles: 496, draws: 4 },
  { presetId: 'first-comabo-cm691-yellow-open', lod: 'far' as const, revision: '0.1.2', triangles: 476, draws: 4 },
]);

/** Only a canonical linked bundled asset can request an optional fast preview; document metadata
 * is never authentication. Actual bytes must still pass the existing SHA-256 and native-scale gate. */
type FastBuiltinWallContext=Readonly<{walls:Wall[];levels:Level[];ceilings:Ceiling[];openings?:Opening[];defaultStoreyHeight:number}>;
export function planFastBuiltinFixtureImports(fixtures: Fixture[], fixtureTypes: FixtureTypeDefinition[], assets: AssetModel[], activeLevelId: string, wallContext?:FastBuiltinWallContext): { requests:FixtureImportRequest[]; budgetSkippedFixtureIds:string[]; duplicateFixtureIds:string[] } {
  // A malformed duplicate identity must not cause two geometry instances to hide the same
  // measured proxy (possibly on another level). Exclude every occurrence, not just the second.
  const idCounts=new Map<string,number>();
  fixtures.forEach(f=>idCounts.set(f.id,(idCounts.get(f.id)??0)+1));
  const duplicateFixtureIds=[...idCounts].filter(([id,count])=>id&&count>1).map(([id])=>id).sort();
  const candidates = fixtureImportRequestsForLod('detailed', fixtures.filter(f=>f.id&&idCounts.get(f.id)===1&&f.levelId===activeLevelId), fixtureTypes, assets);
  const groups=[...new Set(FAST_BUILTIN_PREVIEW_SPECS.map(spec=>spec.presetId))].flatMap(presetId=>{
    // The baked 0.1.2 chair near and the separately reviewed 0.1.3 near may reference
    // the same exact far revision. No other historical source (including failed 0.1.0) is eligible.
    const pairedPos=presetId==='teraoka-web3800p-g3-customer104';
    const linkRevisions=presetId==='ikea-sandsberg-chair-80605430-black'?['0.1.2','0.1.3']:pairedPos?['0.1.1','0.1.0']:[undefined];
    const links=linkRevisions.flatMap(revision=>{const asset=builtinAssetForPreset(presetId,'near',revision);return asset?[{asset,revision}]:[];});
    const options=FAST_BUILTIN_PREVIEW_SPECS.filter(spec=>spec.presetId===presetId).flatMap(spec=>{
      const asset=builtinAssetForPreset(spec.presetId,spec.lod,spec.revision),manifest=builtinManifestForPreset(spec.presetId,spec.lod,spec.revision);
      return asset&&manifest?.revision===spec.revision?[{spec,asset}]:[];
    });
    const requests=candidates.flatMap(request=>{
      const {asset:selected,fixture}=request;
      const link=links.find(({asset:linked})=>!!selected&&selected.id===linked.id&&selected.storageKey===linked.storageKey&&selected.byteLength===linked.byteLength&&selected.mimeType===linked.mimeType);
      if(isVisualOnlyQt300(fixture)&&presetId!=='toshibatec-qt300-15-white-max419')return [];
      if(isVisualOnlyQt30h(fixture)&&presetId!=='toshibatec-qt30h-12-black-18deg')return [];
      if(isBillyAnchoringReference(fixture)&&presetId!==BILLY_PRESET_ID)return [];
      if(isRftColdFreezerReference(fixture)&&presetId!=='hoshizaki-rft120mtcj-handle476')return [];
      if(isSarOpenGlassReference(fixture)&&presetId!=='panasonic-sar-es120fu-open-glass')return [];
      if(isMgtxNominalReference(fixture)&&presetId!=='maruzen-mgtx126f-backguard1000')return [];
      if(!link||((pairedPos||presetId==='tanico-tic-a2cpi'||presetId==='toto-ls705-nw1'||presetId==='hoshizaki-hmn18d'||presetId==='tiger-jno-a361xs'||presetId==='hoshizaki-diw30ap'||presetId==='yamato-uds211w10-min168'||presetId==='maruzen-mef5tae'||presetId==='maruzen-meg066'||presetId==='hoshizaki-mic3a-min403'||presetId==='hoshizaki-pte100h3wb-wh-min840'||presetId==='yamato-sl20-red-darkgray-folded')&&(fixturePlacementMode(fixture)!=='surface'||!hasGroundedGeometricSupport(fixture,fixtures))))return [];
      if(presetId==='fujitsu-as-x404r2'&&(knownMeasuredSanitaryProxy(fixture,fixtures)!=='aircon-wall-dual-side-pods'||!wallContext||!wallContext.levels.some(level=>level.id===fixture.levelId)||!hasValidWallFixtureHost(fixture,wallContext.walls,levelHeight(wallContext.levels,fixture.levelId,wallContext.defaultStoreyHeight),wallContext.ceilings,wallContext.openings??[])))return [];
      if(presetId==='panasonic-cslx903d2'&&(!wallContext||!wallContext.levels.some(level=>level.id===fixture.levelId)||!hasValidWallFixtureHost(fixture,wallContext.walls,levelHeight(wallContext.levels,fixture.levelId,wallContext.defaultStoreyHeight),wallContext.ceilings,wallContext.openings??[])))return [];
      if(presetId==='hoshizaki-im25m2'&&!isKnownMeasuredIceMakerProxy(fixture))return [];
      if(presetId==='hoshizaki-jwe400tuc'&&!isKnownMeasuredDishwasherProxy(fixture))return [];
      if(presetId==='tiger-jno-a361xs'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='rice-cooker-closed')return [];
      if(presetId==='hoshizaki-diw30ap'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='water-dispenser-counter')return [];
      if(presetId==='yamato-uds211w10-min168'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='digital-scale-counter')return [];
      if(presetId==='maruzen-mshc30se-ramp-reference'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='cart-in-disinfection-cabinet-ramp-reference')return [];
      if(presetId==='toshibatec-qt300-15-white-max419'&&!hasValidQt300Support(fixture,fixtures))return [];
      if(presetId==='toshibatec-qt30h-12-black-18deg'&&(!hasValidQt30hSupport(fixture,fixtures)||(wallContext&&!wallContext.levels.some(level=>level.id===fixture.levelId))))return [];
      if(presetId===BILLY_PRESET_ID&&(!billyNominal(fixture)||(wallContext&&!wallContext.levels.some(level=>level.id===fixture.levelId))))return [];
      if(presetId==='teraoka-webspeeza-sl-s'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='pos-checkout-lane-tower')return [];
      if(presetId==='storeexpress-lateral-showcase-90-180'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='lateral-glass-showcase-closed')return [];
      if(presetId==='panasonic-sar-es120fu-open-glass'&&(!sarOpenGlassNominal(fixture)||(wallContext&&!wallContext.levels.some(level=>level.id===fixture.levelId))))return [];
      if(presetId==='maruzen-mgtx126f-backguard1000'&&(!mgtxNominal(fixture)||(wallContext&&!wallContext.levels.some(level=>level.id===fixture.levelId))))return [];
      if(presetId==='maruzen-meg066'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='electric-griddle-countertop')return [];
      if(presetId==='maruzen-mef5tae'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='fryer-counter')return [];
      if(presetId==='maruzen-cr44'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='rice-cart-low')return [];
      if(presetId==='maruzen-bds156'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='dish-cupboard-closed')return [];
      if(presetId==='hoshizaki-mic3a-min403'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='combi-oven-closed')return [];
      if(presetId==='hoshizaki-rt120mncgml'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='cold-worktable-closed')return [];
      if(presetId==='hoshizaki-rft120mtcj-handle476'&&(!rftColdFreezerNominal(fixture)||(wallContext&&!wallContext.levels.some(level=>level.id===fixture.levelId))))return [];
      if(presetId==='maruzen-bshd064h'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='handwash-dispenser-stand')return [];
      if(presetId==='yamazaki-yw20lid'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='dual-inlet-wastebin')return [];
      if(presetId==='hoshizaki-pte100h3wb-wh-min840'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='tea-dispenser-counter')return [];
      if(presetId==='maruzen-mcf085b'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='knife-board-cabinet-closed')return [];
      if(presetId==='maruzen-msdl5151'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='open-lift-dish-dispenser')return [];
      if(presetId==='yamazaki-ca387000xmb'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='x-frame-dust-cart-open')return [];
      if(presetId==='yamazaki-ya97lidbl'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='umbrella-stand-octo-open')return [];
      if(presetId==='yamazaki-yg41lpc'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='guide-pole-belt-stowed')return [];
      if(presetId==='yamazaki-yo52lpc'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='sign-brilliant-c-blank')return [];
      if(presetId==='maruzen-mbrc620'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='bakery-rack-cart-empty')return [];
      if(presetId==='yamazaki-yb173lle-min600'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='stand-support-chair-min600')return [];
      if(presetId==='yamazaki-yb168lwn'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='three-seat-plywood-bench')return [];
      if(presetId==='yamato-pvn901ec100'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='shopping-cart-two-tier-empty')return [];
      if(presetId==='yamato-sl20-red-darkgray-folded'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='shopping-basket-perforated-folded')return [];
      if(presetId==='storeexpress-61-818-91-2-black-min1160'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='garment-rack-h-base-min1160')return [];
      if(presetId==='storeexpress-61-427-34-1-white-curtainless'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='fitting-room-curtainless-open-top')return [];
      if(presetId==='storeexpress-61-139-7-1-shoe-mirror-stool'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='shoe-mirror-stool-dual-ended')return [];
      if(presetId==='maruzen-bs2-126n'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='sink-double-no-backguard')return [];
      if(presetId==='first-comabo-cm691-yellow-open'&&knownMeasuredSanitaryProxy(fixture,fixtures)!=='signage-digital-a-frame-open')return [];
      if(presetId==='mitsubishi-pl-zrp80ea-plp-p160ewf-panel'&&(!wallContext||!wallContext.levels.some(level=>level.id===fixture.levelId)||!hasValidCeilingPanelHost(fixture,levelHeight(wallContext.levels,fixture.levelId,wallContext.defaultStoreyHeight),wallContext.ceilings)))return [];
      if(presetId===XFX_LIGHT_PRESET_ID&&(!wallContext||!xfxLightNominal(fixture)||!wallContext.levels.some(level=>level.id===fixture.levelId)||!hasValidDirectCeilingReferenceHost(fixture,levelHeight(wallContext.levels,fixture.levelId,wallContext.defaultStoreyHeight),wallContext.ceilings)))return [];
      const allowed=pairedPos?options.filter(option=>option.spec.revision===link.revision):options;
      return allowed.length?[{request,options:allowed,cheap:[...allowed].sort((a,b)=>a.spec.triangles-b.spec.triangles||a.spec.draws-b.spec.draws||a.asset.byteLength-b.asset.byteLength)}]:[];
    });
    return requests.length?[{requests}]:[];
  });
  type Option=typeof groups[number]['requests'][number]['options'][number];
  type Cost={models:number;bytes:number;triangles:number;draws:number};
  const zero:Cost={models:0,bytes:0,triangles:0,draws:0};
  const used={...zero};const result:FixtureImportRequest[]=[];const selected=new Set<string>();
  const addCost=(cost:Cost,option:Option)=>{cost.models++;cost.bytes+=option.asset.byteLength;cost.triangles+=option.spec.triangles;cost.draws+=option.spec.draws;};
  const fits=(option:Option,reserve:Cost=zero)=>used.models+1+reserve.models<=FAST_BUILTIN_PREVIEW_BUDGET.models
    &&used.bytes+option.asset.byteLength+reserve.bytes<=FAST_BUILTIN_PREVIEW_BUDGET.bytes
    &&used.triangles+option.spec.triangles+reserve.triangles<=FAST_BUILTIN_PREVIEW_BUDGET.triangles
    &&used.draws+option.spec.draws+reserve.draws<=FAST_BUILTIN_PREVIEW_BUDGET.draws;
  const admit=(request:FixtureImportRequest,option:Option)=>{result.push({...request,asset:option.asset});selected.add(request.fixture.id);addCost(used,option);};
  // One-per-SKU fairness comes first. Reserve the remaining distinct SKUs' least expensive
  // option so a large first refrigerator cannot consume the entire budget before chairs.
  groups.forEach((group,index)=>{
    const reserve={...zero};for(const later of groups.slice(index+1))addCost(reserve,later.requests[0].cheap[0]);
    const first=group.requests[0];
    const option=first.options.find(o=>fits(o,reserve))??first.cheap.find(o=>fits(o));
    if(option)admit(first.request,option);
  });
  // Stable round-robin continuation. Each extra instance is conservatively charged the full
  // verified asset cost even when the decoded source geometry is cached/shared by asset ID.
  while(used.models<FAST_BUILTIN_PREVIEW_BUDGET.models){
    let progress=false;
    for(const group of groups){
      const candidate=group.requests.find(r=>!selected.has(r.request.fixture.id)&&r.cheap.some(o=>fits(o)));
      const option=candidate?.cheap.find(o=>fits(o));
      if(candidate&&option){admit(candidate.request,option);progress=true;}
    }
    if(!progress)break;
  }
  return {requests:result,budgetSkippedFixtureIds:groups.flatMap(g=>g.requests.filter(r=>!selected.has(r.request.fixture.id)).map(r=>r.request.fixture.id)).sort(),duplicateFixtureIds};
}

export function fastBuiltinFixtureImportRequests(fixtures: Fixture[], fixtureTypes: FixtureTypeDefinition[], assets: AssetModel[], activeLevelId: string, wallContext?:FastBuiltinWallContext): FixtureImportRequest[] {
  return planFastBuiltinFixtureImports(fixtures,fixtureTypes,assets,activeLevelId,wallContext).requests;
}

/** Sequential preparation bounds additional temporary retained resources. Cancellation is checked
 * between requests; an in-flight driver task still owns its resources until its own settlement. */
export async function settleFastBuiltinPreviews<T>(requests: readonly T[], run: (request:T)=>Promise<void>, cancelled:()=>boolean): Promise<PromiseSettledResult<void>[]> {
  const results: PromiseSettledResult<void>[] = [];
  for (const request of requests) {
    if (cancelled()) break;
    try { await run(request); results.push({status:'fulfilled',value:undefined}); }
    catch (reason) { results.push({status:'rejected',reason}); }
  }
  return results;
}

/** Scene rebuild key: intentionally excludes active-level and descriptive/lock metadata. */
export function sceneGeometrySignature(
  project: StoreProject,
  levels: Level[],
  zones: Zone[],
  obstacles: Obstacle[],
  walls: Wall[],
  openings: Opening[],
  ceilings: Ceiling[],
  materials: MaterialDefinition[],
  viewSettings: ViewSettings,
  verticalConnections: VerticalConnection[] = [],
): string {
  return JSON.stringify({
    project: {
      frontage: project.frontage,
      depth: project.depth,
      shellPolygon: project.shellPolygon,
      footprint: project.footprint,
      floorElevation: project.floorElevation,
      ceilingHeight: project.ceilingHeight,
      floorFinish: project.floorFinish,
      facade: project.facade,
    },
    levels: levels.map(({ id, elevation, height }) => ({ id, elevation, height })),
    zones: zones.map(({ id, levelId, kind, x, y, width, depth, polygon, color }) => ({ id, levelId, kind, x, y, width, depth, polygon, color })),
    obstacles: obstacles.map(({ id, levelId, kind, x, y, width, depth }) => ({ id, levelId, kind, x, y, width, depth })),
    walls: walls.map(({ id, levelId, start, end, thickness, height, baseOffset, materialId, phase }) => ({ id, levelId, start, end, thickness, height, baseOffset, materialId, phase })),
    openings: openings.map(({ id, hostWallId, kind, offset, width, height, sillHeight, handing, operation, opensToward, leafCount }) => ({ id, hostWallId, kind, offset, width, height, sillHeight, handing, operation, opensToward, leafCount })),
    ceilings: ceilings.map(({ id, levelId, x, y, width, depth, polygon, elevation, thickness, materialId }) => ({ id, levelId, x, y, width, depth, polygon, elevation, thickness, materialId })),
    verticalConnections: verticalConnections.map(({ id, kind, fromLevelId, toLevelId, from, to, width, depth, stairSpecification, elevatorSpecification, servedLevelIds, direction, accessible }) => ({ id, kind, fromLevelId, toLevelId, from, to, width, depth, stairSpecification, elevatorSpecification, servedLevelIds, direction, accessible })),
    materials: materials.map(({ id, category, baseColor, roughness, metalness, opacity, textureScale, baseColorAssetId, normalAssetId }) => ({ id, category, baseColor, roughness, metalness, opacity, textureScale, baseColorAssetId, normalAssetId })),
    view: {
      layers: viewSettings.layers,
      showGrid: viewSettings.showGrid,
      showEdges: viewSettings.showEdges,
      template: viewSettings.template,
    },
  });
}

export function describe3DSelection(
  selection: Selection,
  readOnly: boolean,
  entities: Pick<ThreePreviewProps, 'zones' | 'fixtures' | 'obstacles' | 'walls' | 'openings' | 'ceilings'>,
  readOnlyReason: 'viewing' | 'level-lock' = 'level-lock',
): string {
  if (!selection) return '3D選択なし';
  const labels: Record<Exclude<Selection, null>['type'], string> = {
    zone: 'ゾーン',
    fixture: '什器',
    obstacle: '障害物',
    wall: '壁',
    opening: '開口',
    ceiling: '天井',
  };
  const selected = selection.type === 'zone' ? entities.zones.find((item) => item.id === selection.id)
    : selection.type === 'fixture' ? entities.fixtures.find((item) => item.id === selection.id)
      : selection.type === 'obstacle' ? entities.obstacles.find((item) => item.id === selection.id)
        : selection.type === 'wall' ? entities.walls.find((item) => item.id === selection.id)
          : selection.type === 'opening' ? entities.openings.find((item) => item.id === selection.id)
            : entities.ceilings.find((item) => item.id === selection.id);
  const hostLocked = selection.type === 'opening'
    && Boolean(entities.walls.find((wall) => wall.id === (selected as Opening | undefined)?.hostWallId)?.locked);
  const individuallyLocked = Boolean((selected as { locked?: boolean } | undefined)?.locked || hostLocked);
  const state = readOnly
    ? readOnlyReason === 'viewing' ? '閲覧モード（編集保護）' : '読取専用（階ロック中）'
    : individuallyLocked ? 'ロック中' : '編集可能';
  const name = selected?.name?.trim() || selection.id;
  return `3D選択: ${labels[selection.type]}「${name}」、${state}`;
}

/** Clone the live camera for a deterministic 16:9 export without mutating the viewport. */
export function cameraForCapture(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  aspect: number,
): THREE.PerspectiveCamera | THREE.OrthographicCamera {
  const safeAspect = Number.isFinite(aspect) && aspect > 0 ? aspect : 16 / 9;
  const captureCamera = camera.clone();
  if (captureCamera instanceof THREE.PerspectiveCamera) {
    captureCamera.clearViewOffset();
    captureCamera.aspect = safeAspect;
  } else {
    const centerX = (captureCamera.left + captureCamera.right) / 2;
    const halfHeight = Math.max(0.001, (captureCamera.top - captureCamera.bottom) / 2);
    captureCamera.left = centerX - halfHeight * safeAspect;
    captureCamera.right = centerX + halfHeight * safeAspect;
  }
  captureCamera.updateProjectionMatrix();
  return captureCamera;
}

export function cameraForSceneCapture(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  aspect: number,
  project: StoreProject,
  preset: CameraPreset,
  visibleBounds: THREE.Box3,
): THREE.PerspectiveCamera | THREE.OrthographicCamera {
  const captureCamera = cameraForCapture(camera, aspect);
  if (preset !== 'walk') fitCameraForBounds(captureCamera, project, preset, visibleBounds, aspect);
  return captureCamera;
}

export const ThreePreview = forwardRef<SceneExportHandle, ThreePreviewProps>(function ThreePreview(
  {
    project,
    levels,
    verticalConnections = [],
    activeLevelId,
    zones,
    fixtures,
    fixtureTypes,
    obstacles,
    walls,
    openings,
    ceilings,
    materials,
    assets,
    viewSettings,
    interactionMode,
    interactionModeTransitionTiming = null,
    selection,
    validationFocus = null,
    readOnly,
    snapEnabled,
    snapStep,
    onSceneReady,
    onSceneDisposed,
    onToggleSnap,
    onSelect,
    onBeginGesture,
    onEndGesture,
    onUpdateZone,
    onUpdateFixture,
    onUpdateObstacle,
  },
  ref,
) {
  const activeLevel = levels.find((level) => level.id === activeLevelId) ?? levels[0];
  const activeProject = useMemo(() => ({
    ...project,
    floorElevation: activeLevel?.elevation ?? project.floorElevation ?? 0,
    ceilingHeight: activeLevel?.height ?? project.ceilingHeight,
  }), [project, activeLevel]);
  const initialCameraMemoryRef = useRef<ViewportCameraMemory | null>(viewportCameraMemory.get(project.id) ?? null);
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | THREE.OrthographicCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const modelRootRef = useRef<THREE.Group | null>(null);
  const focusNearRef=useRef<{request:(id:string)=>void;clear:()=>void}|null>(null);
  const focusNearBusy=useRef(false);
  const focusViewFrameSerialRef=useRef(0);
  const focusViewGestureRef=useRef(false);
  const focusViewProbeRef=useRef<null|(()=>void)>(null);
  const focusViewProbeCancelRef=useRef<null|(()=>void)>(null);
  const focusViewMonitorRef=useRef<null|(()=>void)>(null);
  const focusViewSelectionRef=useRef(selection);
  focusViewSelectionRef.current=selection;
  const [focusViewReason,setFocusViewReason]=useState('');
  const [focusNearPending,setFocusNearPending]=useState(false);
  const [focusNearStatus,setFocusNearStatus]=useState<'far'|'loading'|'near'|'fallback'>('far');
  const helperRootRef = useRef<THREE.Group | null>(null);
  const selectionRootRef = useRef<THREE.Group | null>(null);
  const [hideViewingSelection,setHideViewingSelection]=useState(false);
  const hideViewingSelectionRef=useRef(false);
  const [viewIsolationId,setViewIsolationId]=useState<string|null>(null);
  const viewIsolationRef=useRef<{id:string;ids:string[]}|null>(null);

  const viewingSelectionHidden=interactionMode==='viewing'&&selection?.type==='fixture'&&!validationFocus&&hideViewingSelection;
  hideViewingSelectionRef.current=viewingSelectionHidden;

  const validationCameraJumpRef = useRef<ValidationFocus | null>(null);
  const lightingRootRef = useRef<THREE.Group | null>(null);
  const environmentResourcesRef = useRef<ViewportEnvironmentResources | null>(null);
  const viewportTexturePoolRef = useRef<ArchitecturalViewportTexturePool>(new Map());
  const atmosphereRef = useRef<THREE.Mesh | null>(null);
  const cutawayTargetsRef = useRef<CutawayTarget[]>([]);
  const animationRef = useRef<number | null>(null);
  const invalidateRef = useRef<() => void>(() => undefined);
  const pendingQualityFrameRef = useRef<PendingQualityFrameSwap | null>(null);
  const pendingEnhancementPreparationRef = useRef<PendingEnhancementPreparation | null>(null);
  const materialShaderLeaseRef=useRef<null|{
    renderer:THREE.WebGLRenderer;token:string;expiresAt:number;materials:ReadonlySet<THREE.Material>;
    programIds:readonly number[];textureBytes:number;dispose:()=>void;timer:number;pendingReason:string|null;
  }>(null);
  const shaderLeaseScopeTokenRef=useRef('');
  const committedShaderLeaseScopeTokenRef=useRef('');
  const candidatePreparationTelemetryRef = useRef<null | {
    key: string;
    phase: 'building' | 'uploading' | 'compiling' | 'probing';
    interleavedRenderCount: number;
  }>(null);
  const deferredDetailedAfterBaselineRef = useRef(false);
  const deferredDetailedUpgradeFrameRef = useRef<number | null>(null);
  const pendingQualityFallbackNoticeRef = useRef<string | null>(null);
  const initializedTextureUploadKeysRef = useRef<Set<string>>(new Set());
  const structuralSignatureRef = useRef('');
  const fixtureGeometrySignatureRef = useRef('');
  const presentationSceneSettingsRef = useRef('');
  const shadowPresentationRef = useRef('');
  const projectRef = useRef(activeProject);
  const floorElevationRef = useRef(activeProject.floorElevation ?? 0);
  const onSceneReadyRef = useRef(onSceneReady);
  const onSceneDisposedRef = useRef(onSceneDisposed);
  const selectRef = useRef(onSelect);
  const updateFixtureRef = useRef(onUpdateFixture);
  const zonesRef = useRef(zones);
  const fixturesRef = useRef(fixtures);
  const obstaclesRef = useRef(obstacles);
  const ceilingsRef = useRef(ceilings);
  const snapRef = useRef({ enabled: snapEnabled, step: snapStep });
  const sectionBoxRef = useRef(viewSettings.sectionBox);
  const clickStartRef = useRef<{ x: number; y: number } | null>(null);
  const dragRef = useRef<Drag3DState | null>(null);
  const rotationFrameRef = useRef<number | null>(null);
  const pendingRotationRef = useRef<{ id: string; rotation: number } | null>(null);
  const activePointerRef = useRef<{ element: HTMLDivElement; pointerId: number } | null>(null);
  const finishDragRef = useRef<() => boolean>(() => false);
  const endGestureRef = useRef(onEndGesture);
  const readOnlyRef = useRef(readOnly);
  const interactionModeRef = useRef(interactionMode);
  const qualityTransitionTimingRef = useRef<BoundQualityTransitionTiming | null>(null);
  const cameraPresetRef = useRef<CameraPreset>(initialCameraMemoryRef.current?.preset ?? 'iso');
  const cameraUserAdjustedRef = useRef(initialCameraMemoryRef.current?.userAdjusted ?? false);
  const activeOnlyCameraFitRef = useRef('');
  const gltfCacheRef = useRef<Map<string, GltfCacheEntry>>(new Map());
  const levelPresentationRef = useRef<LevelPresentationState>(createLevelPresentationState());
  const webglRendererInspectionRef = useRef<WebglRendererInspection>(classifyWebglRendererName(undefined));
  const levelDisplayModeRef = useRef<LevelDisplayMode>('ghost');
  const activeLevelIdRef = useRef(activeLevelId);
  const sceneReadinessRef = useRef<SceneReadinessBarrier | null>(null);
  if (!sceneReadinessRef.current) sceneReadinessRef.current = new SceneReadinessBarrier();
  const sceneReadiness = sceneReadinessRef.current;
  const [renderLod, setRenderLod] = useState<RenderLod>('detailed');
  const [webglRendererClass, setWebglRendererClass] = useState<WebglRendererClass>('unknown');
  const [qualityFallbackNotice, setQualityFallbackNotice] = useState<string | null>(null);
  const [transformMode, setTransformMode] = useState<TransformMode>('move');
  const [dragging, setDragging] = useState(false);
  const mobileToolsId = useId();
  const [mobileToolsExpanded, setMobileToolsExpanded] = useState(false);
  const [cameraPreset, setCameraPresetState] = useState<CameraPreset>(() => initialCameraMemoryRef.current?.preset ?? 'iso');
  const [overviewLock,setOverviewLock]=useState(false);
  const overviewLockRef=useRef(false);
  overviewLockRef.current=overviewLock&&interactionMode==='viewing'&&cameraPreset!=='walk';
  useEffect(()=>{
    const camera=cameraRef.current,controls=controlsRef.current;
    if(!camera||!controls)return;
    controls.enableDamping=!overviewLockRef.current;
    controls.zoomToCursor=!overviewLockRef.current;
    controls.enablePan=!overviewLockRef.current&&cameraPreset!=='walk';
    const canvas=rendererRef.current?.domElement;if(canvas)canvas.dataset.cameraOverviewLock=String(overviewLockRef.current);
    if(overviewLockRef.current){
      focusNearRef.current?.clear();
      const bounds=collectRenderableBounds(modelRootRef.current,projectRef.current);
      if(!inspectCameraBoundsFraming(camera,bounds).safeContainsBounds){
        const fit=fitCameraForBounds(camera,projectRef.current,cameraPreset,bounds);controls.target.copy(fit.target);controls.maxDistance=fit.maxDistance;controls.update();
      }
      recordLiveCameraFraming(camera,bounds,'overview-lock',false);
      if(canvas)publishLiveCameraFraming(canvas,camera);
      invalidateRef.current();
    }
  },[overviewLock,interactionMode,cameraPreset]);
  const [frontWallCutaway,setFrontWallCutaway]=useState<'front'|'right'|'left'|'front-right'|null>(null);
  const frontWallCutawayRef=useRef<'front'|'right'|'left'|'front-right'|null>(null);
  frontWallCutawayRef.current=interactionMode==='viewing'?frontWallCutaway:null;
  useEffect(()=>{invalidateRef.current();},[frontWallCutaway,interactionMode]);
  const [levelDisplayMode, setLevelDisplayMode] = useState<LevelDisplayMode>(() => readSessionLevelDisplayMode());
  const [sceneReadinessStatus, setSceneReadinessStatus] = useState<SceneReadinessStatus>(() => sceneReadiness.status);
  const [importBudgetFeedback, setImportBudgetFeedback] = useState<null | Readonly<{
    skipped: number;
    byteBudget: number;
  }>>(null);
  const devicePixelRatio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  const deviceMemoryGb = typeof navigator === 'undefined'
    ? undefined
    : (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const renderingPolicy = useMemo(() => deriveRenderingPolicy({
    intent: interactionMode,
    viewSettings,
    fixtureCount: fixtures.length,
    requestedLod: renderLod,
    devicePixelRatio,
    deviceMemoryGb,
  }), [interactionMode, viewSettings, fixtures.length, renderLod, devicePixelRatio, deviceMemoryGb]);
  const effectiveViewSettings = renderingPolicy.effectiveViewSettings;
  const effectiveLod = renderingPolicy.renderLod;
  const qualityStateKey = `${renderingPolicy.intent}:${effectiveLod}:${effectiveViewSettings.template}`;
  const initialProgressiveDetailed = renderingPolicy.intent === 'viewing' && effectiveLod === 'detailed';
  const [committedQualityStateKey, setCommittedQualityStateKey] = useState(() => initialProgressiveDetailed ? '' : qualityStateKey);
  const [releasedQualityStateKey, setReleasedQualityStateKey] = useState(qualityStateKey);
  const [enhancedQualityStateKey, setEnhancedQualityStateKey] = useState(() => initialProgressiveDetailed ? '' : qualityStateKey);
  const [coreSceneReadyKey, setCoreSceneReadyKey] = useState('');
  const [fastBuiltinGeneration, setFastBuiltinGeneration] = useState(0);
  const [retainedFailureKey, setRetainedFailureKey] = useState('');
  const singlePassDetailedRequested = shouldBuildDetailedSceneInSinglePass(renderingPolicy);
  const progressiveCoreRequested = renderingPolicy.intent === 'viewing'
    && effectiveLod === 'detailed'
    && !singlePassDetailedRequested
    && enhancedQualityStateKey !== qualityStateKey;
  const sceneRenderingPolicy = useMemo(
    () => progressiveCoreRequested ? deriveProgressiveDetailedCorePolicy(renderingPolicy) : renderingPolicy,
    [progressiveCoreRequested, renderingPolicy],
  );
  const sceneViewSettings = sceneRenderingPolicy.effectiveViewSettings;
  const progressiveCoreActive = sceneRenderingPolicy !== renderingPolicy;
  // Keep all allocation-bearing effects on the already-painted policy until the feedback frame
  // releases the requested key. This includes effect cleanup, which an in-body early return cannot
  // defer because React runs cleanup before the new effect callback.
  const allocatedScenePolicyRef = useRef(sceneRenderingPolicy);
  if (releasedQualityStateKey === qualityStateKey) allocatedScenePolicyRef.current = sceneRenderingPolicy;
  const allocatedSceneRenderingPolicy = allocatedScenePolicyRef.current;
  const allocatedSceneViewSettings = allocatedSceneRenderingPolicy.effectiveViewSettings;
  const qualityStateKeyRef = useRef(qualityStateKey);
  qualityStateKeyRef.current = qualityStateKey;
  const resetQualityTransitionCanvas = (
    canvas: HTMLCanvasElement,
    timing: BoundQualityTransitionTiming,
  ) => {
    const transitionKey = `${timing.generation}:${timing.from}->${timing.to}:${timing.qualityKey}`;
    const alreadyBound = canvas.dataset.qualityTransitionKey === transitionKey;
    const optimistic = preserveMatchingOptimisticQualityTransition(canvas, timing);
    if (!alreadyBound) resetQualityTransitionMilestoneAttributes(canvas);
    canvas.dataset.qualityTransitionGeneration = String(timing.generation);
    canvas.dataset.qualityTransitionDirection = `${timing.from}-to-${timing.to}`;
    canvas.dataset.qualityTransitionKey = transitionKey;
    canvas.dataset.qualityTransitionStartedAt = String(timing.startedAt);
    if (optimistic.feedbackFrameMs) canvas.setAttribute(QUALITY_TRANSITION_DATA_ATTRIBUTES['feedback-frame'], optimistic.feedbackFrameMs);
  };
  const recordQualityTransitionMilestone = (
    milestone: QualityTransitionMilestone,
    expectedGeneration: number | undefined,
    expectedQualityKey: string,
    now: number,
  ): boolean => {
    if (expectedQualityKey !== qualityStateKeyRef.current) return false;
    const timing = qualityTransitionTimingRef.current;
    const elapsedMs = qualityTransitionElapsedMs(
      timing,
      expectedGeneration,
      interactionModeRef.current,
      expectedQualityKey,
      now,
    );
    const canvas = rendererRef.current?.domElement;
    if (elapsedMs === null || !canvas) return false;
    const attribute = QUALITY_TRANSITION_DATA_ATTRIBUTES[milestone];
    if (!canvas.hasAttribute(attribute)) canvas.setAttribute(attribute, formatQualityTransitionElapsedMs(elapsedMs));
    if (milestone === 'enhanced-ready' && qualityTransitionTimingRef.current === timing) {
      qualityTransitionTimingRef.current = null;
    }
    return true;
  };
  const publishDeferredFallbackNotice = () => {
    const notice = pendingQualityFallbackNoticeRef.current;
    if (!notice) return;
    pendingQualityFallbackNoticeRef.current = null;
    setQualityFallbackNotice(notice);
  };
  const scheduleDeferredDetailedUpgrade = (settledFastKey: string) => {
    if (!deferredDetailedAfterBaselineRef.current || typeof window === 'undefined') return;
    deferredDetailedAfterBaselineRef.current = false;
    if (deferredDetailedUpgradeFrameRef.current !== null) {
      window.cancelAnimationFrame(deferredDetailedUpgradeFrameRef.current);
    }
    deferredDetailedUpgradeFrameRef.current = window.requestAnimationFrame(() => {
      deferredDetailedUpgradeFrameRef.current = null;
      if (qualityStateKeyRef.current === settledFastKey) setRenderLod('detailed');
    });
  };
  const qualitySwitchPhase = threeQualitySwitchPhase(
    committedQualityStateKey,
    releasedQualityStateKey,
    qualityStateKey,
    retainedFailureKey,
  );
  const qualitySwitchPending = qualitySwitchPhase === 'switching';
  const visualizationStagingActive = effectiveLod === 'detailed'
    && renderingPolicy.features.decorativeDetails
    && viewTemplateAllowsVisualizationStaging(effectiveViewSettings.template);
  const structuralSignature = useMemo(
    () => `${sceneGeometrySignature(project, levels, zones, obstacles, walls, openings, ceilings, materials, sceneViewSettings, verticalConnections)}:${sceneRenderingPolicy.signature}`,
    [project, levels, zones, obstacles, walls, openings, ceilings, materials, sceneViewSettings, verticalConnections, sceneRenderingPolicy.signature],
  );
  // Separate saved scene identity; the ordinary structural key includes the rendering
  // policy and necessarily differs between editing and viewing.
  const shaderLeaseScopeToken=useMemo(()=>{
    if(webglRendererClass!=='software'||(deviceMemoryGb??0)<8||levels.length!==1||validationFocus
      ||viewSettings.sectionBox.enabled||!viewSettings.showShadows||viewSettings.template!=='work')return '';
    return JSON.stringify([project.id,sceneGeometrySignature(project,levels,zones,obstacles,walls,openings,ceilings,materials,viewSettings,verticalConnections),
      fixtures,fixtureTypes,assets.map(a=>[a.id,a.storageKey,a.byteLength,a.updatedAt]),viewSettings,activeLevelId,levelDisplayMode]);
  },[webglRendererClass,deviceMemoryGb,levels,validationFocus,viewSettings,project,zones,obstacles,walls,openings,ceilings,materials,verticalConnections,fixtures,fixtureTypes,assets,activeLevelId,levelDisplayMode]);
  shaderLeaseScopeTokenRef.current=shaderLeaseScopeToken;
  const releaseMaterialShaderLease=(reason:string,settled=false)=>{
    const lease=materialShaderLeaseRef.current;
    if(!lease)return;
    if(!settled&&(pendingQualityFrameRef.current||pendingEnhancementPreparationRef.current||candidatePreparationTelemetryRef.current)){
      lease.pendingReason=reason;lease.renderer.domElement.dataset.shaderLeasePendingRelease=reason;return;
    }
    materialShaderLeaseRef.current=null;window.clearTimeout(lease.timer);
    const d=lease.renderer.domElement.dataset;
    try{lease.dispose();d.shaderLeaseState='released';}
    catch(error){d.shaderLeaseState='cleanup-error';console.error('Shader material lease cleanup failed',error);}
    d.shaderLeaseReleaseReason=reason;d.shaderLeaseActiveMaterials='0';d.shaderLeaseActivePrograms='0';d.shaderLeaseActiveTextureBytes='0';
    delete d.shaderLeasePendingRelease;
    const afterIds=(lease.renderer.info.programs??[]).map(p=>p.id);
    d.shaderLeaseAfterRelease=JSON.stringify({retainedIds:lease.programIds,stillLinked:lease.programIds.filter(id=>afterIds.includes(id)),programIds:afterIds,geometries:lease.renderer.info.memory.geometries,textures:lease.renderer.info.memory.textures});
  };
  useEffect(()=>{
    const lease=materialShaderLeaseRef.current;
    if(lease&&lease.token!==shaderLeaseScopeToken)releaseMaterialShaderLease('identity-change');
  },[shaderLeaseScopeToken]);
  const allocatedStructuralSignatureRef = useRef(structuralSignature);
  if (releasedQualityStateKey === qualityStateKey) allocatedStructuralSignatureRef.current = structuralSignature;
  const allocatedStructuralSignature = allocatedStructuralSignatureRef.current;
  const fixtureGeometrySignature = useMemo(() => JSON.stringify(fixtures.map(fixture => {
    const { id, levelId, kind, width, depth, height, color, assetPresetId, shapeKey, fixtureTypeId, supportFixtureId, placementMode, wallMountBaseElevation }=fixture;
    return { id, levelId, kind, width, depth, height, color, assetPresetId, shapeKey, fixtureTypeId, supportFixtureId, placementMode, wallMountBaseElevation, sanitaryProxy:knownMeasuredSanitaryProxy(fixture,fixtures), xfxNominal:isVisualOnlyXfxLight(fixture)?xfxLightNominal(fixture):undefined, qt300Nominal:isVisualOnlyQt300(fixture)?qt300Nominal(fixture):undefined, qt30hNominal:isVisualOnlyQt30h(fixture)?qt30hNominal(fixture):undefined, billyNominal:isBillyKnownFamily(fixture)?billyNominal(fixture):undefined, rftNominal:isRftColdFreezerReference(fixture)?rftColdFreezerNominal(fixture):undefined, sarNominal:isSarOpenGlassReference(fixture)?sarOpenGlassNominal(fixture):undefined, mgtxNominal:isMgtxNominalReference(fixture)?mgtxNominal(fixture):undefined };
  })), [fixtures]);
  const keyboardSelections = useMemo(
    () => selectable3DEntities(activeLevelId, zones, fixtures, obstacles, walls, openings, ceilings, effectiveViewSettings.layers),
    [activeLevelId, zones, fixtures, obstacles, walls, openings, ceilings, effectiveViewSettings.layers],
  );
  const selectedEntityAnnouncement = useMemo(
    () => describe3DSelection(
      selection,
      readOnly,
      { zones, fixtures, obstacles, walls, openings, ceilings },
      interactionMode === 'viewing' ? 'viewing' : 'level-lock',
    ),
    [selection, readOnly, zones, fixtures, obstacles, walls, openings, ceilings, interactionMode],
  );

  projectRef.current = activeProject;
  onSceneReadyRef.current = onSceneReady;
  onSceneDisposedRef.current = onSceneDisposed;
  selectRef.current = onSelect;
  updateFixtureRef.current = onUpdateFixture;
  endGestureRef.current = onEndGesture;
  zonesRef.current = zones;
  fixturesRef.current = fixtures;
  obstaclesRef.current = obstacles;
  ceilingsRef.current = ceilings;
  snapRef.current = { enabled: snapEnabled, step: snapStep };
  sectionBoxRef.current = effectiveViewSettings.sectionBox;
  levelDisplayModeRef.current = levelDisplayMode;
  activeLevelIdRef.current = activeLevelId;
  readOnlyRef.current = readOnly;
  interactionModeRef.current = interactionMode;

  useEffect(() => sceneReadiness.subscribe(setSceneReadinessStatus), [sceneReadiness]);
  // Also update a retained fast root when a detailed requested view falls back to the same scene.
  useEffect(()=>{const root=modelRootRef.current;if(root&&setFastFixtureFrontIndicatorsVisible(root,interactionMode==='editing'))invalidateRef.current();},[interactionMode]);

  useEffect(() => {
    if (!interactionModeTransitionTiming || interactionModeTransitionTiming.to !== interactionMode) {
      qualityTransitionTimingRef.current = null;
      return;
    }
    const timing = bindQualityTransitionTiming(interactionModeTransitionTiming, qualityStateKey);
    qualityTransitionTimingRef.current = timing;
    const canvas = rendererRef.current?.domElement;
    if (canvas) {
      resetQualityTransitionCanvas(canvas, timing);
      [
        'coreBuildMs', 'coreRenderMs', 'enhancedBuildMs', 'enhancedRenderMs',
        'singlePassBuildMs', 'singlePassRenderMs', 'detailedBuildMs', 'detailedRenderMs',
        'enhancementPrewarmMs', 'enhancementPrewarmTaskCount',
        'enhancementUploadMs', 'enhancementUploadCpuMs', 'enhancementUploadMaximumMs',
        'enhancementUploadFrameCount', 'enhancementUploadMaximumPerFrame',
        'enhancementUploadTextureCount', 'enhancementUploadTextureTotal',
        'enhancementCompileMs', 'enhancementCompileDispatchCpuMs',
        'enhancementCompileMaximumDispatchMs', 'enhancementCompileBatchCount',
        'enhancementCompileRepresentativeCount',
        'sceneBuildCpuMs', 'sceneBuildWallMs', 'sceneBuildMaximumJobMs',
        'sceneBuildMaximumJobId', 'sceneBuildJobCount', 'sceneBuildCompletedJobCount',
        'sceneBuildBudgetStatus', 'sceneBuildJobProfile',
        'sceneBuildInterleavedRenderCount', 'sceneBuildInterleavedRenderPhase',
        'candidateResourceBuildMs', 'candidateExactCompileDispatchMs',
        'candidateLightingBuildMs', 'candidateEnvironmentBuildMs', 'candidateAtmosphereBuildMs',
        'candidateCompilationSceneBuildMs', 'candidateExactCompileWallMs',
        'enhancementCompileBatchWallProfile',
        'candidateNewProgramProfile',
        'candidateMaterialNormalizationMs', 'candidateMaterialNormalizationProfile',
        'candidateShadowCasterBudgetProfile',
        'candidateFirstLiveRenderMs', 'candidateFirstLiveShadowEnabled', 'candidateFirstLiveProgramProfile', 'candidateProbeMs', 'candidateProbeProgramCount', 'candidateRollbackFrameMs',
        'candidateRollbackFrameValidation', 'qualityFallback',
        'candidatePreparedProgramCount', 'candidateRenderedProgramCount',
        'candidateProgramCountDelta', 'candidateProgramValidation', 'candidateUnexpectedProgramProfile',
        'candidateProgramStabilizationFrameCount', 'candidateProgramStabilizationMs',
        'candidateProgramStableFrameCount',
        'qualityPipelineVariant',
      ].forEach((key) => { delete canvas.dataset[key]; });
    }
  }, [interactionModeTransitionTiming, interactionMode]);

  useEffect(() => {
    if (releasedQualityStateKey === qualityStateKey || typeof window === 'undefined') return undefined;
    const activeTransition = qualityTransitionTimingRef.current;
    const transitionGeneration = activeTransition?.qualityKey === qualityStateKey
      ? activeTransition.generation
      : undefined;
    // Commit aria-busy/pressed feedback first. The expensive scene effect is gated until at least
    // one complete paint has occurred; allocation is released from the following animation frame.
    if (typeof window.requestAnimationFrame === 'function') {
      let releaseFrame: number | undefined;
      const feedbackFrame = window.requestAnimationFrame(() => {
        recordQualityTransitionMilestone('feedback-frame', transitionGeneration, qualityStateKey, performance.now());
        releaseFrame = window.requestAnimationFrame(() => setReleasedQualityStateKey(qualityStateKey));
      });
      return () => {
        window.cancelAnimationFrame(feedbackFrame);
        if (releaseFrame !== undefined) window.cancelAnimationFrame(releaseFrame);
      };
    }
    const timeout = window.setTimeout(() => {
      recordQualityTransitionMilestone('feedback-frame', transitionGeneration, qualityStateKey, performance.now());
      setReleasedQualityStateKey(qualityStateKey);
    }, 34);
    return () => window.clearTimeout(timeout);
  }, [qualityStateKey, releasedQualityStateKey]);

  useEffect(() => {
    // An idle callback still becomes an uninterruptible main-thread texture task once it starts,
    // delaying delivery of the next edit→view click. Progressive core construction replaces
    // speculative prewarm; constrained devices additionally release retained source bytes.
    if (renderingPolicy.intent === 'editing' && renderingPolicy.reasons.includes('low-memory-cap')) {
      releaseViewportPresentationCpuCaches();
    }
  }, [renderingPolicy.intent, renderingPolicy.reasons]);

  useEffect(() => {
    // The single-full-candidate pipeline already owns final CPU textures during its only build.
    // Running the legacy post-core prewarm here would add redundant work and stale phase telemetry.
    if (singlePassDetailedRequested) return undefined;
    if (!canReleaseDetailedEnhancements(
      coreSceneReadyKey,
      committedQualityStateKey,
      enhancedQualityStateKey,
      qualityStateKey,
    ) || typeof window === 'undefined') return undefined;
    const canvas = rendererRef.current?.domElement;
    const prewarmTasks = presentationEnhancementPrewarmTasks(renderingPolicy, project.floorFinish);
    const prewarmStartedAt = performance.now();
    if (canvas) {
      canvas.dataset.qualityBuildStage = 'prewarming-enhancements';
      canvas.dataset.enhancementPrewarmTaskCount = String(prewarmTasks.length);
    }
    const prewarmScheduler = createViewportPreparationTaskScheduler();
    let releaseHandle: number | undefined;
    // CPU source maps are generated one cooperative task at a time only after the detailed core
    // survived a real frame. A pointer/keyboard event therefore has a scheduling boundary between
    // every deterministic map set, without inheriting hidden-tab idle/rAF throttling.
    const cancelPrewarm = schedulePresentationPrewarmTasks(prewarmTasks, {
      requestIdle: (callback) => prewarmScheduler.schedule(() => callback()),
      cancelIdle: (handle) => prewarmScheduler.cancel(handle),
      requestDeferred: (callback) => setTimeout(callback, 0),
      cancelDeferred: (handle) => clearTimeout(handle),
    }, () => {
      if (qualityStateKeyRef.current !== qualityStateKey) return;
      if (canvas) canvas.dataset.enhancementPrewarmMs = (performance.now() - prewarmStartedAt).toFixed(1);
      releaseHandle = prewarmScheduler.schedule(() => setEnhancedQualityStateKey(qualityStateKey));
    });
    return () => {
      cancelPrewarm();
      if (releaseHandle !== undefined) prewarmScheduler.cancel(releaseHandle);
      prewarmScheduler.dispose();
    };
  }, [committedQualityStateKey, coreSceneReadyKey, enhancedQualityStateKey, project.floorFinish, qualityStateKey, renderingPolicy, singlePassDetailedRequested]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(THREE_VISUAL_PROFILE.background);
    scene.fog = new THREE.FogExp2(THREE_VISUAL_PROFILE.fog, THREE_VISUAL_PROFILE.fogDensity);

    const renderer = new THREE.WebGLRenderer(threeRendererParameters());
    // Production builds skip per-program info-log queries: in Chromium each one is a synchronous
    // GPU round-trip that waits for the driver compile, turning async shader linking into a
    // main-thread stall (160-240 ms per quality switch). Development keeps full diagnostics.
    renderer.debug.checkShaderErrors = import.meta.env.DEV;
    // Start at the allocation-minimal baseline. The policy effect opts into higher DPR later.
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = calibratedToneMappingExposure(viewSettings.exposure);
    renderer.shadowMap.enabled = false;
    renderer.shadowMap.type = architecturalShadowMapType();
    renderer.localClippingEnabled = true;
    const rendererInspection = inspectWebglRenderer(renderer);
    webglRendererInspectionRef.current = rendererInspection;
    setWebglRendererClass(rendererInspection.classification);
    renderer.domElement.dataset.webglRendererClass = rendererInspection.classification;
    renderer.domElement.dataset.webglRendererReason = rendererInspection.reason;
    renderer.domElement.dataset.webglRendererName = rendererInspection.rendererName || 'unavailable';
    renderer.domElement.setAttribute('aria-label', '店舗3Dプレビュー');
    renderer.domElement.setAttribute('aria-describedby', 'three-keyboard-help');
    renderer.domElement.setAttribute('aria-keyshortcuts', THREE_ARIA_KEY_SHORTCUTS);
    renderer.domElement.setAttribute('role', 'application');
    renderer.domElement.tabIndex = 0;
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);
    const onShaderLeaseContextLost=()=>{releaseMaterialShaderLease('context-lost',true);committedShaderLeaseScopeTokenRef.current='';};
    const onShaderLeaseContextRestored=()=>{releaseMaterialShaderLease('context-restored',true);committedShaderLeaseScopeTokenRef.current='';};
    renderer.domElement.addEventListener('webglcontextlost',onShaderLeaseContextLost);
    renderer.domElement.addEventListener('webglcontextrestored',onShaderLeaseContextRestored);
    const activeTransitionTiming = qualityTransitionTimingRef.current;
    if (activeTransitionTiming) resetQualityTransitionCanvas(renderer.domElement, activeTransitionTiming);

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 500);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.2;
    controls.maxDistance = 160;
    controls.minPolarAngle = 0.04;
    controls.maxPolarAngle = Math.PI / 2.02;
    controls.screenSpacePanning = true;
    controls.zoomToCursor = true;
    controls.keyPanSpeed = 14;
    controls.target.set(0, 0.6, 0);
    controls.listenToKeyEvents(renderer.domElement);

    // Expensive light/environment factories are policy-owned and run only after refs exist.
    const lightingRoot = new THREE.Group();
    lightingRoot.name = 'Architectural_LightingRig';
    scene.add(lightingRoot);
    scene.environment = null;

    const modelRoot = new THREE.Group();
    modelRoot.name = 'Floorplan_Model';
    scene.add(modelRoot);
    const helperRoot = new THREE.Group();
    helperRoot.name = 'Floorplan_Helpers';
    scene.add(helperRoot);
    const selectionRoot = new THREE.Group();
    selectionRoot.name = 'Floorplan_Selection';
    selectionRoot.visible=!hideViewingSelectionRef.current;
    scene.add(selectionRoot);

    const resize = () => {
      const width = Math.max(1, container.clientWidth);
      const height = Math.max(1, container.clientHeight);
      renderer.setSize(width, height, false);
      const activeCamera = cameraRef.current ?? camera;
      const aspect = width / height;
      const bounds = collectRenderableBounds(modelRootRef.current ?? modelRoot, projectRef.current);
      if (shouldRefitLiveCamera(cameraUserAdjustedRef.current, cameraPresetRef.current, 'viewport-resize')) {
        if (activeCamera instanceof THREE.PerspectiveCamera) activeCamera.aspect = aspect;
        else configureOrthographicFrustum(activeCamera, projectRef.current, cameraPresetRef.current, aspect);
        setCamera(activeCamera, controls, projectRef.current, cameraPresetRef.current, bounds, 'viewport-resize');
      } else {
        configureCameraProjectionPreservingFraming(activeCamera, projectRef.current, cameraPresetRef.current, aspect);
        configureCameraRangeForBounds(activeCamera, controls, bounds);
        recordLiveCameraFraming(activeCamera, bounds, 'viewport-resize-preserved', cameraUserAdjustedRef.current);
      }
      publishLiveCameraFraming(renderer.domElement, activeCamera);
      invalidateRef.current();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();

    sceneRef.current = scene;
    rendererRef.current = renderer;
    cameraRef.current = camera;
    controlsRef.current = controls;
    modelRootRef.current = modelRoot;
    helperRootRef.current = helperRoot;
    selectionRootRef.current = selectionRoot;
    lightingRootRef.current = lightingRoot;
    setCamera(camera, controls, projectRef.current, 'iso', undefined, 'initial-fit');
    let settleFrames = 0;
    const restoreOptionalDataset = (key: string, value: string | undefined) => {
      if (value === undefined) delete renderer.domElement.dataset[key];
      else renderer.domElement.dataset[key] = value;
    };
    const disposeLightingRoot = (root: THREE.Group) => {
      disposeLightingRigResources(root);
      clearGroup(root);
    };
    const rollbackPendingQualitySwap = (pending: PendingQualityFrameSwap, buildStage: 'cancelled' | 'failed') => {
      pending.candidateModelRoot.visible = false;
      pending.candidateHelperRoot.visible = false;
      pending.previousModelRoot.visible = true;
      pending.previousHelperRoot.visible = true;
      modelRootRef.current = pending.previousModelRoot;
      helperRootRef.current = pending.previousHelperRoot;
      cutawayTargetsRef.current = collectCutawayTargets(pending.previousModelRoot);
      rollbackCandidateLevelPresentationState(
        levelPresentationRef,
        pending.previousModelRoot,
        pending.previousHelperRoot,
        activeLevelIdRef.current,
        levelDisplayModeRef.current,
        invalidateRef.current,
        pending.candidateLevelPresentationState,
        pending.previousLevelPresentationState,
      );
      scene.remove(pending.candidateModelRoot, pending.candidateHelperRoot);
      swapViewportSceneResourceRoots(
        scene,
        pending.candidateLightingRoot,
        pending.previousLightingRoot,
        pending.candidateAtmosphere,
        pending.previousAtmosphere,
      );
      if (pending.previousLightingRoot) lightingRootRef.current = pending.previousLightingRoot;
      atmosphereRef.current = pending.previousAtmosphere;
      environmentResourcesRef.current = pending.previousEnvironmentResources;
      scene.environment = pending.previousSceneEnvironment ?? null;
      if (Number.isFinite(pending.previousEnvironmentIntensity)) scene.environmentIntensity = pending.previousEnvironmentIntensity;
      if (typeof pending.previousShadowMapEnabled === 'boolean') renderer.shadowMap.enabled = pending.previousShadowMapEnabled;
      if (Number.isFinite(pending.previousToneMappingExposure)) renderer.toneMappingExposure = pending.previousToneMappingExposure;
      restoreOptionalDataset('shadowMapSize', pending.previousShadowMapSizeDataset);
      restoreOptionalDataset('areaLightCount', pending.previousAreaLightCountDataset);
      restoreOptionalDataset('environmentAllocated', pending.previousEnvironmentAllocatedDataset);
      disposeObject(pending.candidateModelRoot);
      disposeObject(pending.candidateHelperRoot);
      if (pending.candidateLightingRoot) disposeLightingRoot(pending.candidateLightingRoot);
      if (pending.candidateAtmosphere) disposeObject(pending.candidateAtmosphere);
      if (pending.candidateOwnsEnvironmentResources) pending.candidateEnvironmentResources?.dispose();
      pendingQualityFrameRef.current = null;
      candidatePreparationTelemetryRef.current = null;
      releaseMaterialShaderLease('rollback-'+buildStage);
      renderer.domElement.dataset.qualityBuildStage = buildStage;
      const rollbackFrameStartedAt = performance.now();
      try {
        const rollbackCamera = cameraRef.current ?? camera;
        const rollbackAudit = renderCandidateRollbackFrame(renderer, scene, rollbackCamera);
        renderer.domElement.dataset.drawCalls = String(rollbackAudit.drawCalls);
        renderer.domElement.dataset.renderedTriangles = String(rollbackAudit.triangles);
        renderer.domElement.dataset.renderedLines = String(rollbackAudit.lines);
        renderer.domElement.dataset.shaderProgramCount = String(rollbackAudit.programCount);
        renderer.domElement.dataset.candidateRollbackFrameValidation = 'pass';
      } catch (error) {
        renderer.domElement.dataset.candidateRollbackFrameValidation = 'fail';
        console.error('3D candidate rollback frame failed; a follow-up recovery frame was scheduled.', error);
      }
      renderer.domElement.dataset.candidateRollbackFrameMs = (performance.now() - rollbackFrameStartedAt).toFixed(1);
      const fallbackLod = candidateRollbackFallbackLod(buildStage, pending.renderingPolicy.renderLod);
      if (fallbackLod) {
        // A failed detailed transaction must not leave aria-busy latched to an unreachable key.
        // Request a real fast candidate under the current viewing intent and settle normally.
        renderer.domElement.dataset.qualityFallback = 'fast';
        deferredDetailedAfterBaselineRef.current = false;
        const fallbackNotice = '高品質候補を安全に確定できなかったため、軽量表示を継続しています。';
        if (hasRenderableModelContent(pending.previousModelRoot)) setQualityFallbackNotice(fallbackNotice);
        else pendingQualityFallbackNoticeRef.current = fallbackNotice;
        setCoreSceneReadyKey('');
        setEnhancedQualityStateKey('');
        setReleasedQualityStateKey(
          `${pending.renderingPolicy.intent}:${fallbackLod}:${pending.renderingPolicy.effectiveViewSettings.template}`,
        );
        setRenderLod(fallbackLod);
      } else if (buildStage === 'failed' && pending.key === qualityStateKeyRef.current && hasRenderableModelContent(pending.previousModelRoot)) {
        // The failed fast candidate has no lower LOD to request. Keep the last
        // successfully rendered scene without masquerading as a completed switch.
        pendingQualityFallbackNoticeRef.current = null;
        renderer.domElement.dataset.qualityFallback = 'retained-previous-frame';
        setRetainedFailureKey(pending.key);
      }
    };
    const commitPendingQualityResources = (pending: PendingQualityFrameSwap) => {
      if (pending.previousLightingRoot) {
        scene.remove(pending.previousLightingRoot);
        disposeLightingRoot(pending.previousLightingRoot);
      }
      if (pending.previousAtmosphere) {
        scene.remove(pending.previousAtmosphere);
        disposeObject(pending.previousAtmosphere);
      }
      if (
        pending.previousEnvironmentResources
        && pending.previousEnvironmentResources !== pending.candidateEnvironmentResources
      ) pending.previousEnvironmentResources.dispose();
    };
    const renderFrame = () => {
      animationRef.current = null;
      controls.update();
      const activeCamera = cameraRef.current ?? camera;
      focusViewMonitorRef.current?.();
      publishLiveCameraFraming(renderer.domElement, activeCamera);
      updateArchitecturalCutaway(cutawayTargetsRef.current, activeCamera, cameraPresetRef.current, controls.target, frontWallCutawayRef.current);
      updateFixtureSelectionOverlayForCamera(selectionRoot, activeCamera, modelRootRef.current ?? modelRoot, renderer.domElement.clientHeight);
      const pending = pendingQualityFrameRef.current;
      const preparationTelemetry = candidatePreparationTelemetryRef.current;
      if (preparationTelemetry && !pending) {
        preparationTelemetry.interleavedRenderCount += 1;
        renderer.domElement.dataset.sceneBuildInterleavedRenderCount = String(preparationTelemetry.interleavedRenderCount);
        renderer.domElement.dataset.sceneBuildInterleavedRenderPhase = preparationTelemetry.phase;
      }
      const firstProofPrograms = pending?.liveProofPending && renderer.info.programs
        ? new Set(renderer.info.programs.map(program => program.id)) : undefined;
      const frameRenderStartedAt = performance.now();
      let frameRenderFinishedAt = frameRenderStartedAt;
      try {
        const isolation=!pending&&viewIsolationRef.current?nativeFixtureIsolationTargets(modelRootRef.current??modelRoot,viewIsolationRef.current):null;
        renderer.domElement.dataset.viewingIsolatedFixtureId=isolation?viewIsolationRef.current!.id:'';
        renderer.domElement.dataset.viewingIsolatedHiddenCount=String(isolation?.length??0);
        if(isolation)for(const item of isolation)item.visible=false;
        try{renderer.render(scene,activeCamera);}finally{if(isolation)for(const item of isolation)item.visible=true;}

        frameRenderFinishedAt = performance.now();
        renderer.domElement.dataset.drawCalls = String(renderer.info.render.calls);
        renderer.domElement.dataset.renderedTriangles = String(renderer.info.render.triangles);
        renderer.domElement.dataset.renderedLines = String(renderer.info.render.lines);
        renderer.domElement.dataset.shaderProgramCount = String(renderer.info.programs?.length ?? 0);
        focusViewFrameSerialRef.current++;
        if(renderer.domElement.dataset.focusViewAudit)renderer.domElement.dataset.focusViewResources=JSON.stringify({programs:renderer.info.programs?.length,textures:renderer.info.memory.textures});
        focusViewProbeRef.current?.();
      } catch (error) {
        if (pending) rollbackPendingQualitySwap(pending, 'failed');
        console.error('3D quality candidate render failed; the previously rendered scene was restored.', error);
        return;
      }
      if (pending && pendingQualityFrameRef.current === pending) {
        const frameRenderedAt = performance.now();
        if (pending.liveProofPending) {
          renderer.domElement.dataset.candidateFirstLiveRenderMs = (frameRenderFinishedAt - frameRenderStartedAt).toFixed(1);
          renderer.domElement.dataset.candidateFirstLiveShadowEnabled = String(renderer.shadowMap.enabled);
          renderer.domElement.dataset.candidateFirstLiveProgramProfile = JSON.stringify(firstLiveProgramProfile(firstProofPrograms, renderer.info.programs));
          const proofProgramCount = renderer.info.programs?.length;
          renderer.domElement.dataset.candidateProbeProgramCount = proofProgramCount === undefined
            ? 'unavailable'
            : String(proofProgramCount);
          if (proofProgramCount === undefined) {
            renderer.domElement.dataset.candidateProgramValidation = 'fail';
            rollbackPendingQualitySwap(pending, 'failed');
            console.error('3D candidate live proof did not expose a shader program count; the previous scene was restored.');
            return;
          }
          pending.preparedProgramCount = proofProgramCount;
          pending.preparedProgramIds = renderer.info.programs
            ? new Set(renderer.info.programs.map((program) => program.id))
            : undefined;
          pending.liveProofPending = false;
          pending.liveProofFrameCount = 1;
          pending.liveProofStableFrameCount = 0;
          renderer.domElement.dataset.candidateProgramStabilizationFrameCount = '1';
          renderer.domElement.dataset.candidateProgramStableFrameCount = '0';
          renderer.domElement.dataset.candidatePreparedProgramCount = String(proofProgramCount);
          renderer.domElement.dataset.candidateProgramValidation = 'checkpoint';
          renderer.domElement.dataset.candidateProbeMs = pending.liveProofStartedAt === undefined
            ? 'unavailable'
            : (frameRenderedAt - pending.liveProofStartedAt).toFixed(1);
          appendCandidateProgramAuditHistory(renderer.domElement, Object.freeze({
            key: pending.key,
            stage: pending.stage,
            prepared: proofProgramCount,
            rendered: proofProgramCount,
            delta: 0,
            valid: true,
            outcome: 'checkpoint',
            unexpected: Object.freeze([]),
          }));
          // Audit a second exact live-target frame. Any lazy program allocation still fails closed,
          // while the first frame can no longer disagree merely because it used another Scene.
          invalidateRef.current();
          return;
        }
        const frameRenderMs = frameRenderedAt - frameRenderStartedAt;
        if (pending.stage === 'detailed-core') renderer.domElement.dataset.coreRenderMs = frameRenderMs.toFixed(1);
        else if (pending.stage === 'detailed-final') {
          renderer.domElement.dataset.singlePassRenderMs = frameRenderMs.toFixed(1);
          renderer.domElement.dataset.detailedRenderMs = frameRenderMs.toFixed(1);
        } else if (pending.stage === 'detailed-enhanced') renderer.domElement.dataset.enhancedRenderMs = frameRenderMs.toFixed(1);
        else renderer.domElement.dataset.fastRenderMs = frameRenderMs.toFixed(1);
        const renderedProgramCount = renderer.info.programs?.length;
        const programAudit = candidateProgramPreparationAudit(pending.preparedProgramCount, renderedProgramCount);
        const liveProofFrameCount = (pending.liveProofFrameCount ?? 1) + 1;
        const liveProofElapsedMs = pending.liveProofStartedAt === undefined
          ? Number.POSITIVE_INFINITY
          : frameRenderedAt - pending.liveProofStartedAt;
        const stabilization = candidateProgramStabilizationDecision(
          programAudit,
          pending.liveProofStableFrameCount ?? 0,
          liveProofFrameCount,
          liveProofElapsedMs,
        );
        pending.liveProofFrameCount = liveProofFrameCount;
        renderer.domElement.dataset.candidateProgramStabilizationFrameCount = String(liveProofFrameCount);
        renderer.domElement.dataset.candidateProgramStabilizationMs = Number.isFinite(liveProofElapsedMs)
          ? liveProofElapsedMs.toFixed(1)
          : 'unavailable';
        renderer.domElement.dataset.candidateProgramStableFrameCount = String(stabilization.nextStableFrames);
        renderer.domElement.dataset.candidatePreparedProgramCount = pending.preparedProgramCount === undefined
          ? 'unavailable'
          : String(pending.preparedProgramCount);
        renderer.domElement.dataset.candidateRenderedProgramCount = renderedProgramCount === undefined
          ? 'unavailable'
          : String(renderedProgramCount);
        renderer.domElement.dataset.candidateProgramCountDelta = programAudit.delta === null
          ? 'unavailable'
          : String(programAudit.delta);
        const unexpectedPrograms = pending.preparedProgramIds
          ? (renderer.info.programs ?? [])
            .filter((program) => !pending.preparedProgramIds?.has(program.id))
            .map((program) => ({ id: program.id, name: program.name }))
          : [];
        renderer.domElement.dataset.candidateUnexpectedProgramProfile = JSON.stringify(unexpectedPrograms);
        const isDegradedBaseline = stabilization.action === 'fail'
          && pending.stage === 'fast'
          && !hasRenderableModelContent(pending.previousModelRoot)
          && renderer.info.render.calls > 0
          && (renderer.info.render.triangles > 0 || renderer.info.render.lines > 0);
        const outcome: CandidateProgramAuditRecord['outcome'] = stabilization.action === 'settle'
          ? programAudit.delta && programAudit.delta > 0 ? 'settling-growth' : 'settling-stable'
          : stabilization.action === 'pass'
            ? 'pass'
            : isDegradedBaseline
              ? 'degraded-baseline'
              : 'fail';
        const auditRecord: CandidateProgramAuditRecord = Object.freeze({
          key: pending.key,
          stage: pending.stage,
          prepared: pending.preparedProgramCount ?? null,
          rendered: renderedProgramCount ?? null,
          delta: programAudit.delta,
          valid: stabilization.action === 'pass',
          outcome,
          unexpected: Object.freeze(unexpectedPrograms),
        });
        appendCandidateProgramAuditHistory(renderer.domElement, auditRecord);
        if (stabilization.action === 'settle') {
          renderer.domElement.dataset.candidateProgramValidation = outcome;
          pending.liveProofStableFrameCount = stabilization.nextStableFrames;
          if (programAudit.delta !== null && programAudit.delta > 0 && renderedProgramCount !== undefined) {
            pending.preparedProgramCount = renderedProgramCount;
            pending.preparedProgramIds = renderer.info.programs
              ? new Set(renderer.info.programs.map((program) => program.id))
              : undefined;
          }
          invalidateRef.current();
          return;
        }
        renderer.domElement.dataset.candidateProgramValidation = stabilization.action === 'pass'
          ? 'pass'
          : isDegradedBaseline
            ? 'degraded-baseline'
            : 'fail';
        if (stabilization.action === 'fail' && !isDegradedBaseline) {
          rollbackPendingQualitySwap(pending, 'failed');
          const diagnostic = programAudit.measured
            ? `changed the prepared shader program count by ${programAudit.delta}`
            : 'could not prove an exact prepared/rendered shader program count';
          console.error(
            `3D quality candidate ${diagnostic}; the previous scene was restored. ${JSON.stringify(auditRecord)}`,
          );
          return;
        }
        if (isDegradedBaseline) {
          deferredDetailedAfterBaselineRef.current = false;
          renderer.domElement.dataset.qualityFallback = 'baseline-program-stabilization';
          pendingQualityFallbackNoticeRef.current = '描画プログラムの安定確認が完了しなかったため、安全な軽量表示を継続しています。';
          console.error(
            `3D fast baseline exceeded the bounded program stabilization gate; the successfully rendered non-empty baseline was retained. ${JSON.stringify(auditRecord)}`,
          );
        }
        if (pending.key !== qualityStateKeyRef.current) {
          rollbackPendingQualitySwap(pending, 'cancelled');
          return;
        }
        commitCandidateLevelPresentationState(
          levelPresentationRef,
          pending.candidateLevelPresentationState,
          pending.previousLevelPresentationState,
        );
        // Lease eligibility only after the exact existing edit/view proof passes.
        // Retain actual prior material owners, never roots/geometries or private program counts.
        const leasePriorKey=renderer.domElement.dataset.renderedQualityKey;
        const leaseToken=pending.shaderLeaseScopeToken??'';
        const retiring=materialShaderLeaseRef.current;
        if(retiring){
          const ids=new Set((renderer.info.programs??[]).map(p=>p.id));
          renderer.domElement.dataset.shaderLeaseBeforeRelease=JSON.stringify({retainedIds:retiring.programIds,stillLinked:retiring.programIds.filter(id=>ids.has(id)),reason:retiring.pendingReason??'next-commit'});
          releaseMaterialShaderLease(retiring.pendingReason??'next-commit',true);
        }
        let retainedMaterials:ReadonlySet<THREE.Material>|undefined;
        const leaseEligible=!!leaseToken&&leaseToken===shaderLeaseScopeTokenRef.current&&leaseToken===committedShaderLeaseScopeTokenRef.current
          &&renderer.domElement.dataset.webglRendererClass==='software'&&!renderer.extensions.has('KHR_parallel_shader_compile')
          &&leasePriorKey?.startsWith('viewing:fast:')&&pending.key.startsWith('editing:fast:')
          &&!viewIsolationRef.current&&!sectionBoxRef.current.enabled&&!renderer.getContext().isContextLost();
        if(leaseEligible){
          try{
            const {plan,observation}=auditThreeShaderLease(renderer,[pending.previousModelRoot,pending.previousHelperRoot],[pending.candidateModelRoot,pending.candidateHelperRoot]);
            renderer.domElement.dataset.shaderLeaseObservation=JSON.stringify(observation);
            if(plan){
              const expiresAt=performance.now()+SOFTWARE_SHADER_LEASE_CAP.ttlMs;
              const retained=new Set(plan.materials);
              const dispose=releaseShaderMaterialLease(plan.materials,m=>m.dispose());
              const lease={renderer,token:leaseToken,expiresAt,materials:retained,programIds:plan.programIds,textureBytes:plan.estimatedTextureBytes,dispose,timer:0,pendingReason:null};
              lease.timer=window.setTimeout(()=>{
                if(materialShaderLeaseRef.current===lease)releaseMaterialShaderLease('ttl-expired');
              },SOFTWARE_SHADER_LEASE_CAP.ttlMs);
              materialShaderLeaseRef.current=lease;retainedMaterials=retained;
              const d=renderer.domElement.dataset;delete d.shaderLeaseReleaseReason;delete d.shaderLeaseAfterRelease;delete d.shaderLeaseBeforeRelease;d.shaderLeaseState='active';d.shaderLeaseActiveMaterials=String(retained.size);d.shaderLeaseActivePrograms=String(plan.programIds.length);d.shaderLeaseActiveTextureBytes=String(plan.estimatedTextureBytes);
              d.shaderLeaseExpiryMs=String(expiresAt);d.shaderLeaseRetainedIds=JSON.stringify(plan.programIds);
            }else renderer.domElement.dataset.shaderLeaseState='skipped-'+observation.reason;
          }catch(error){
            const arming=materialShaderLeaseRef.current;
            if(arming){window.clearTimeout(arming.timer);materialShaderLeaseRef.current=null;}
            retainedMaterials=undefined;
            renderer.domElement.dataset.shaderLeaseState='skipped-arming-error';
            console.error('Shader lease could not be armed; normal disposal continues',error);
          }
        }
        scene.remove(pending.previousModelRoot, pending.previousHelperRoot);
        disposeObject(pending.previousModelRoot,false,retainedMaterials);
        disposeObject(pending.previousHelperRoot,false,retainedMaterials);
        commitPendingQualityResources(pending);
        const activeLease=materialShaderLeaseRef.current;
        if(activeLease){
          const ids=(renderer.info.programs??[]).map(p=>p.id);
          renderer.domElement.dataset.shaderLeaseAfterNormalDispose=JSON.stringify({retainedIds:activeLease.programIds,stillLinked:activeLease.programIds.filter(id=>ids.includes(id)),programIds:ids,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures});
          if(activeLease.programIds.some(id=>!ids.includes(id)))releaseMaterialShaderLease('ownership-proof-failed',true);
        }
        committedShaderLeaseScopeTokenRef.current=leaseToken;
        structuralSignatureRef.current = pending.structuralSignature;
        fixtureGeometrySignatureRef.current = pending.fixtureGeometrySignature;
        presentationSceneSettingsRef.current = pending.presentationSettings;
        shadowPresentationRef.current = pending.shadowPresentation;
        cutawayTargetsRef.current = pending.candidateCutawayTargets;
        pendingQualityFrameRef.current = null;
        candidatePreparationTelemetryRef.current = null;
        renderer.domElement.dataset.qualityStage = pending.stage;
        renderer.domElement.dataset.qualityBuildStage = 'rendered';
        renderer.domElement.dataset.renderedQualityKey = pending.key;
        setRetainedFailureKey('');
        if (pending.stage === 'detailed-core') {
          setCoreSceneReadyKey(pending.key);
          // The requested detailed geometry has now survived a real WebGL render. Treat that core
          // as the stable user-visible result; PMREM/maps/shadows/dressing enhance it independently.
          setCommittedQualityStateKey(pending.key);
        } else {
          setCoreSceneReadyKey('');
          setEnhancedQualityStateKey(pending.key);
          setCommittedQualityStateKey(pending.key);
        }
        for (const milestone of qualityReadyMilestonesForStage(pending.stage)) {
          recordQualityTransitionMilestone(
            milestone,
            pending.transitionGeneration,
            pending.key,
            frameRenderedAt,
          );
        }
        if (pending.stage === 'fast') {
          if (pending.renderingPolicy.intent === 'viewing') setFastBuiltinGeneration(generation => generation + 1);
          publishDeferredFallbackNotice();
          scheduleDeferredDetailedUpgrade(pending.key);
        }
      }
      if (settleFrames > 0) {
        settleFrames -= 1;
        invalidateRef.current();
      }
    };
    invalidateRef.current = () => {
      if (animationRef.current === null) animationRef.current = requestAnimationFrame(renderFrame);
    };
    let controlGestureActive = false;
    let overviewGesture:{bounds:THREE.Box3;pose:OverviewCameraPose}|null=null;
    const onControlStart = () => {
      focusViewGestureRef.current=true;
      focusNearRef.current?.clear();
      controlGestureActive = true;
      overviewGesture=null;
      if(overviewLockRef.current){
        const active=cameraRef.current??camera,bounds=collectRenderableBounds(modelRootRef.current??modelRoot,projectRef.current);
        if(!inspectCameraBoundsFraming(active,bounds).safeContainsBounds){
          const fit=fitCameraForBounds(active,projectRef.current,cameraPresetRef.current,bounds);controls.target.copy(fit.target);controls.maxDistance=fit.maxDistance;
        }
        overviewGesture={bounds,pose:captureOverviewCameraPose(active,controls.target)};
      }
      cameraUserAdjustedRef.current = true;
      renderer.domElement.dataset.cameraUserAdjusted = 'true';
      settleFrames = 30;
      invalidateRef.current();
    };
    const onControlChange = () => {
      // Programmatic camera fits also emit `change`; one invalidation is sufficient for those.
      // Only an active gesture needs damping settle frames after the first render.
      if(controlGestureActive&&overviewLockRef.current&&overviewGesture){
        const active=cameraRef.current??camera;
        if(enforceOverviewCameraPose(active,controls.target,overviewGesture.bounds,overviewGesture.pose))overviewGesture.pose=captureOverviewCameraPose(active,controls.target);
      }
      if (controlGestureActive) settleFrames = Math.max(settleFrames, 3);
      invalidateRef.current();
    };
    const onControlEnd = () => {
      focusViewGestureRef.current=false;
      controlGestureActive = false;overviewGesture=null;
      const activeCamera = cameraRef.current ?? camera;
      recordLiveCameraFraming(
        activeCamera,
        collectRenderableBounds(modelRootRef.current ?? modelRoot, projectRef.current),
        'user-gesture',
        true,
      );
      publishLiveCameraFraming(renderer.domElement, activeCamera);
      settleFrames = 8;
      invalidateRef.current();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);
    controls.addEventListener('end', onControlEnd);
    invalidateRef.current();

    return () => {
      onSceneDisposedRef.current?.();
      sceneReadiness.cancelAll();
      pendingEnhancementPreparationRef.current?.cancel();
      pendingEnhancementPreparationRef.current = null;
      const pendingSwap = pendingQualityFrameRef.current;
      if (pendingSwap) rollbackPendingQualitySwap(pendingSwap, 'cancelled');
      initializedTextureUploadKeysRef.current.clear();
      const currentCamera = cameraRef.current;
      if (currentCamera) {
        rememberViewportCamera(
          projectRef.current.id,
          currentCamera,
          controls,
          cameraPresetRef.current,
          cameraUserAdjustedRef.current,
        );
      }
      observer.disconnect();
      if (animationRef.current !== null) cancelAnimationFrame(animationRef.current);
      animationRef.current = null;
      if (deferredDetailedUpgradeFrameRef.current !== null) {
        cancelAnimationFrame(deferredDetailedUpgradeFrameRef.current);
        deferredDetailedUpgradeFrameRef.current = null;
      }
      if (rotationFrameRef.current !== null) cancelAnimationFrame(rotationFrameRef.current);
      rotationFrameRef.current = null;
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.removeEventListener('end', onControlEnd);
      controls.stopListenToKeyEvents();
      controls.dispose();
      restoreLevelPresentation(levelPresentationRef.current);
      const currentLightingRoot = lightingRootRef.current;
      if (currentLightingRoot) disposeLightingRigResources(currentLightingRoot);
      disposeObject(scene);
      disposeGltfCache(gltfCacheRef.current);
      environmentResourcesRef.current?.dispose();
      environmentResourcesRef.current = null;
      disposeArchitecturalTexturePool(viewportTexturePoolRef.current);
      atmosphereRef.current = null;
      releaseViewportPresentationCpuCaches();
      releaseMaterialShaderLease('unmount',true);
      committedShaderLeaseScopeTokenRef.current='';
      renderer.domElement.removeEventListener('webglcontextlost',onShaderLeaseContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored',onShaderLeaseContextRestored);
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
      sceneRef.current = null;
      rendererRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      modelRootRef.current = null;
      helperRootRef.current = null;
      selectionRootRef.current = null;
      lightingRootRef.current = null;
      pendingQualityFrameRef.current = null;
      candidatePreparationTelemetryRef.current = null;
      qualityTransitionTimingRef.current = null;
      cutawayTargetsRef.current = [];
      invalidateRef.current = () => undefined;
      structuralSignatureRef.current = '';
      fixtureGeometrySignatureRef.current = '';
      presentationSceneSettingsRef.current = '';
      shadowPresentationRef.current = '';
      activeOnlyCameraFitRef.current = '';
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    if (!scene || !renderer) return undefined;
    // Keep the rendered scene on its committed resource generation. Candidate preparation owns
    // requested environment state transactionally and installs it only immediately before the
    // candidate's proof frame; an effect cleanup here must never strip the previous live frame.
    if (committedQualityStateKey !== qualityStateKey) return undefined;
    const retainForWarmTransition = shouldRetainViewportEnvironmentResources(allocatedSceneRenderingPolicy);
    const wantsEnvironment = shouldCreateRenderingResource(
      allocatedSceneRenderingPolicy,
      { kind: 'environment-map', importance: 'enhancement' },
    );
    if (!wantsEnvironment) {
      scene.environment = null;
      if (!retainForWarmTransition) {
        environmentResourcesRef.current?.dispose();
        environmentResourcesRef.current = null;
      }
      renderer.domElement.dataset.environmentAllocated = 'false';
      invalidateRef.current();
      return undefined;
    }
    const resources = environmentResourcesRef.current
      ?? createViewportEnvironmentResources(allocatedSceneRenderingPolicy, renderer);
    environmentResourcesRef.current = resources;
    scene.environment = resources?.texture ?? null;
    renderer.domElement.dataset.environmentAllocated = String(Boolean(resources));
    invalidateRef.current();
    return undefined;
  }, [allocatedSceneRenderingPolicy, committedQualityStateKey, qualityStateKey]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return undefined;
    if (committedQualityStateKey !== qualityStateKey) return undefined;
    const createAtmosphere = allocatedSceneRenderingPolicy.intent === 'viewing'
      && allocatedSceneRenderingPolicy.renderLod === 'detailed'
      && !allocatedSceneRenderingPolicy.reasons.includes('progressive-detailed-core');
    if (!createAtmosphere) {
      const previous = atmosphereRef.current;
      if (previous) {
        scene.remove(previous);
        disposeObject(previous);
      }
      atmosphereRef.current = null;
      return undefined;
    }
    const atmosphere = atmosphereRef.current ?? createAtmosphereDome();
    atmosphereRef.current = atmosphere;
    if (atmosphere.parent !== scene) scene.add(atmosphere);
    invalidateRef.current();
    return undefined;
  }, [allocatedSceneRenderingPolicy, committedQualityStateKey, qualityStateKey]);

  useEffect(() => {
    const root = lightingRootRef.current;
    const renderer = rendererRef.current;
    if (!root || !renderer) return undefined;
    if (committedQualityStateKey !== qualityStateKey) return undefined;
    if (root.children.length === 0) {
      const built = createLightingRig(
        activeProject,
        Math.min(renderer.capabilities.maxTextureSize, Math.max(1, allocatedSceneRenderingPolicy.budgets.shadowMapSize)),
        allocatedSceneRenderingPolicy,
      );
      while (built.children.length > 0) root.add(built.children[0]);
    } else {
      updateLightingRig(
        root,
        activeProject,
        allocatedSceneRenderingPolicy.features.shellShadows,
        Math.min(renderer.capabilities.maxTextureSize, Math.max(1, allocatedSceneRenderingPolicy.budgets.shadowMapSize)),
        allocatedSceneViewSettings.template,
        collectRenderableBounds(modelRootRef.current, activeProject),
      );
    }
    renderer.domElement.dataset.areaLightCount = String(allocatedSceneRenderingPolicy.budgets.maxAreaLights);
    invalidateRef.current();
    return undefined;
  }, [activeProject, allocatedSceneViewSettings.template, allocatedSceneRenderingPolicy, committedQualityStateKey, qualityStateKey]);

  useEffect(() => {
    const canvas = rendererRef.current?.domElement;
    if (!canvas) return;
    canvas.setAttribute('aria-readonly', String(readOnly));
  }, [readOnly]);

  useEffect(() => {
    const canvas = rendererRef.current?.domElement;
    if (!canvas) return;
    canvas.setAttribute('aria-busy', String(qualitySwitchPending || sceneReadinessStatus.pending > 0));
  }, [qualitySwitchPending, sceneReadinessStatus.pending]);

  useEffect(() => {
    if (sceneReadinessStatus.pending > 0 || (sceneReadinessStatus.failures === 0 && sceneReadinessStatus.cancellations === 0)) return;
    const timeout = setTimeout(() => sceneReadiness.clearFailures(), 5_000);
    return () => clearTimeout(timeout);
  }, [sceneReadiness, sceneReadinessStatus]);

  useEffect(() => {
    if (releasedQualityStateKey !== qualityStateKey) return;
    const activeShaderLease=materialShaderLeaseRef.current;
    if(activeShaderLease&&(activeShaderLease.token!==shaderLeaseScopeTokenRef.current||performance.now()>=activeShaderLease.expiresAt)){
      releaseMaterialShaderLease(activeShaderLease.token!==shaderLeaseScopeTokenRef.current?'identity-change':'ttl-expired');
    }
    const modelRoot = modelRootRef.current;
    const helperRoot = helperRootRef.current;
    const controls = controlsRef.current;
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const lightingRoot = lightingRootRef.current;
    if (!modelRoot || !helperRoot || !controls || !scene || !renderer || !lightingRoot) return;
    const activeRenderer = renderer;
    const rendererInspection = webglRendererInspectionRef.current;
    if (
      sceneRenderingPolicy.intent === 'viewing'
      && sceneRenderingPolicy.renderLod === 'detailed'
      && rendererInspection.classification === 'software'
    ) {
      // Exact detailed proof can monopolize software WebGL for minutes. Preserve the already-live
      // frame, the viewing/read-only intent and input responsiveness; only lower the render LOD.
      renderer.domElement.dataset.qualityFallback = 'software-webgl-fast';
      renderer.domElement.dataset.qualityBuildStage = 'fallback-software-webgl';
      renderer.domElement.dataset.webglRendererClass = rendererInspection.classification;
      renderer.domElement.dataset.webglRendererReason = rendererInspection.reason;
      deferredDetailedAfterBaselineRef.current = false;
      pendingQualityFallbackNoticeRef.current = 'この描画環境では高品質を安全に準備できないため、軽量表示を継続しています。';
      setCoreSceneReadyKey('');
      setEnhancedQualityStateKey('');
      setReleasedQualityStateKey(`${sceneRenderingPolicy.intent}:fast:${sceneViewSettings.template}`);
      setRenderLod('fast');
      invalidateRef.current();
      return;
    }
    if (
      sceneRenderingPolicy.intent === 'viewing'
      && sceneRenderingPolicy.renderLod === 'detailed'
      && !hasRenderableModelContent(modelRoot)
    ) {
      // A first-mount detailed transaction has nothing useful to roll back to. Establish and prove
      // a real fast frame first; the deferred upgrade starts only after that baseline is committed.
      deferredDetailedAfterBaselineRef.current = true;
      renderer.domElement.dataset.qualityBuildStage = 'establishing-fast-baseline';
      setCoreSceneReadyKey('');
      setEnhancedQualityStateKey('');
      setReleasedQualityStateKey(`${sceneRenderingPolicy.intent}:fast:${sceneViewSettings.template}`);
      setRenderLod('fast');
      invalidateRef.current();
      return;
    }
    if (sceneRenderingPolicy.renderLod === 'detailed') {
      delete renderer.domElement.dataset.qualityFallback;
      setQualityFallbackNotice(null);
    }
    setRetainedFailureKey('');
    const stage = renderedQualityStageForPolicy(
      sceneRenderingPolicy,
      progressiveCoreActive,
      singlePassDetailedRequested,
    );
    const canRetain = structuralSignatureRef.current === structuralSignature
      && fixtureGeometrySignatureRef.current === `${fixtureGeometrySignature}:${sceneRenderingPolicy.renderLod}`
      && hasRetainableStoreModel(modelRoot, levels);
    if (canRetain && updateRetainedFixtureTransforms(modelRoot, fixtures, project, levels, ceilings)) {
      updateRetainedLevelMetadata(modelRoot, helperRoot, levels);
      const nextPresentationSettings = JSON.stringify({ sectionBox: sceneViewSettings.sectionBox, shadows: sceneViewSettings.showShadows, renderLod: sceneRenderingPolicy.renderLod });
      if (presentationSceneSettingsRef.current !== nextPresentationSettings) {
        applySectionBox(modelRoot, sceneViewSettings.sectionBox, project, levelPresentationRef.current);
        const contactShadowsVisible = sceneRenderingPolicy.features.contactShadows;
        setContactShadowVisibility(modelRoot, contactShadowsVisible);
        setShellShadowCasterVisibility(modelRoot, sceneRenderingPolicy.features.shellShadows);
        setPresentationBaseVisibility(levelPresentationRef.current, (object) => object.name.startsWith('Fixture_ContactShadow'), contactShadowsVisible);
        setPresentationBaseVisibility(levelPresentationRef.current, (object) => Boolean(object.userData.shadowOnly), sceneRenderingPolicy.features.shellShadows);
        updateActiveLevelHelperVisibility(helperRoot, activeLevelIdRef.current, levelPresentationRef.current);
        applyLevelPresentation(modelRoot, helperRoot, activeLevelIdRef.current, levelDisplayModeRef.current, levelPresentationRef.current, true);
        presentationSceneSettingsRef.current = nextPresentationSettings;
        shadowPresentationRef.current = `${contactShadowsVisible}:${sceneRenderingPolicy.features.shellShadows}`;
      }
      if (lightingRoot) updateLightingRig(
        lightingRoot,
        activeProject,
        sceneRenderingPolicy.features.shellShadows,
        Math.min(renderer.capabilities.maxTextureSize, Math.max(1, sceneRenderingPolicy.budgets.shadowMapSize)),
        sceneViewSettings.template,
        collectRenderableBounds(modelRoot, activeProject),
      );
      const committedAt = performance.now();
      if(sceneRenderingPolicy.intent==='viewing')releaseMaterialShaderLease('retained-view-commit',true);
      committedShaderLeaseScopeTokenRef.current=shaderLeaseScopeTokenRef.current;
      commitRetainedQualityScene(renderer.domElement, qualityStateKey, stage, {
        setCoreSceneReadyKey,
        setEnhancedQualityStateKey,
        setCommittedQualityStateKey,
        invalidate: invalidateRef.current,
      });
      for (const milestone of qualityReadyMilestonesForStage(stage)) {
        recordQualityTransitionMilestone(
          milestone,
          qualityTransitionTimingRef.current?.qualityKey === qualityStateKey
            ? qualityTransitionTimingRef.current.generation
            : undefined,
          qualityStateKey,
          committedAt,
        );
      }
      if (stage === 'fast') {
        if (sceneRenderingPolicy.intent === 'viewing') setFastBuiltinGeneration(generation => generation + 1);
        publishDeferredFallbackNotice();
        scheduleDeferredDetailedUpgrade(qualityStateKey);
      }
      return;
    }
    const candidateModelRoot = new THREE.Group();
    candidateModelRoot.name = 'Floorplan_Model';
    const candidateHelperRoot = new THREE.Group();
    candidateHelperRoot.name = 'Floorplan_Helpers';
    // Candidate ghost materials and root/object registries are never shared with the old live frame.
    const candidateLevelPresentationState = createLevelPresentationState();
    const nextPresentationSettings = JSON.stringify({ sectionBox: sceneViewSettings.sectionBox, shadows: sceneViewSettings.showShadows, renderLod: sceneRenderingPolicy.renderLod });
    const nextShadowPresentation = `${sceneRenderingPolicy.features.contactShadows}:${sceneRenderingPolicy.features.shellShadows}`;
    renderer.domElement.dataset.qualityPipelineVariant = stage === 'detailed-final'
      ? 'single-full-candidate-v1'
      : stage === 'fast'
        ? 'fast-scene-v1'
        : 'progressive-double-candidate-v1';
    const candidateBuildStartedAt = performance.now();
    const buildScheduler = createViewportPreparationTaskScheduler();
    const buildInput: StackedStoreModelBuildInput = {
      modelRoot: candidateModelRoot,
      helperRoot: candidateHelperRoot,
      project,
      levels,
      activeLevelId,
      zones,
      fixtures,
      obstacles,
      walls,
      openings,
      ceilings,
      materials,
      viewSettings: sceneViewSettings,
      renderLod: sceneRenderingPolicy.renderLod,
      maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
      floorMaterialFactory: createProceduralFloorMaterial,
      renderingPolicy: sceneRenderingPolicy,
      verticalConnections,
      viewportTexturePool: sceneRenderingPolicy.reasons.includes('low-memory-cap')
        ? undefined
        : viewportTexturePoolRef.current,
    };
    let effectCancelled = false;
    let candidateDisposed = false;
    let candidateOwnedByPreparation = false;
    let candidateActivated = false;
    let candidateLightingRootResource: THREE.Group | null = null;
    let candidateAtmosphereResource: THREE.Mesh | null = null;
    let candidateEnvironmentResource: ViewportEnvironmentResources | null = null;
    let candidateOwnsEnvironmentResource = false;
    let candidateEnvironmentEnabled = false;
    let candidateCompilationScene: THREE.Scene | null = null;
    let cancelActivePreparation: () => void = () => undefined;
    const preparationTelemetry: {
      key: string;
      phase: 'building' | 'uploading' | 'compiling' | 'probing';
      interleavedRenderCount: number;
    } = {
      key: qualityStateKey,
      phase: 'building',
      interleavedRenderCount: 0,
    };
    candidatePreparationTelemetryRef.current = preparationTelemetry;
    renderer.domElement.dataset.sceneBuildInterleavedRenderCount = '0';
    renderer.domElement.dataset.sceneBuildInterleavedRenderPhase = 'building';
    const disposeCandidate = () => {
      if (candidateDisposed || candidateActivated) return;
      candidateDisposed = true;
      restoreLevelPresentation(candidateLevelPresentationState);
      disposeObject(candidateModelRoot);
      disposeObject(candidateHelperRoot);
      if (candidateLightingRootResource) {
        disposeLightingRigResources(candidateLightingRootResource);
        clearGroup(candidateLightingRootResource);
      }
      if (candidateAtmosphereResource) disposeObject(candidateAtmosphereResource);
      if (candidateOwnsEnvironmentResource) candidateEnvironmentResource?.dispose();
      candidateCompilationScene?.clear();
      if (candidatePreparationTelemetryRef.current === preparationTelemetry) {
        candidatePreparationTelemetryRef.current = null;
      }
      if(materialShaderLeaseRef.current)releaseMaterialShaderLease('candidate-disposed');
    };
    const failCandidateBuild = (
      error: unknown,
      message = '3D quality candidate build failed; the previously rendered scene was preserved.',
    ) => {
      disposeCandidate();
      renderer.domElement.dataset.qualityBuildStage = 'failed';
      const rollbackFrameStartedAt = performance.now();
      try {
        const rollbackCamera = cameraRef.current;
        if (!rollbackCamera) throw new Error('The previous scene camera is unavailable.');
        const rollbackAudit = renderCandidateRollbackFrame(renderer, scene, rollbackCamera);
        renderer.domElement.dataset.drawCalls = String(rollbackAudit.drawCalls);
        renderer.domElement.dataset.renderedTriangles = String(rollbackAudit.triangles);
        renderer.domElement.dataset.renderedLines = String(rollbackAudit.lines);
        renderer.domElement.dataset.shaderProgramCount = String(rollbackAudit.programCount);
        renderer.domElement.dataset.candidateRollbackFrameValidation = 'pass';
      } catch (rollbackError) {
        renderer.domElement.dataset.candidateRollbackFrameValidation = 'fail';
        console.error('3D candidate recovery frame failed; a follow-up frame was scheduled.', rollbackError);
      }
      renderer.domElement.dataset.candidateRollbackFrameMs = (performance.now() - rollbackFrameStartedAt).toFixed(1);
      if (sceneRenderingPolicy.renderLod === 'detailed') {
        renderer.domElement.dataset.qualityFallback = 'fast';
        deferredDetailedAfterBaselineRef.current = false;
        const fallbackNotice = '高品質候補を安全に確定できなかったため、軽量表示を継続しています。';
        if (hasRenderableModelContent(modelRoot)) setQualityFallbackNotice(fallbackNotice);
        else pendingQualityFallbackNoticeRef.current = fallbackNotice;
        setCoreSceneReadyKey('');
        setEnhancedQualityStateKey('');
        setReleasedQualityStateKey(`${sceneRenderingPolicy.intent}:fast:${sceneViewSettings.template}`);
        setRenderLod('fast');
      } else if (qualityStateKey === qualityStateKeyRef.current && hasRenderableModelContent(modelRoot)) {
        pendingQualityFallbackNoticeRef.current = null;
        renderer.domElement.dataset.qualityFallback = 'retained-previous-frame';
        setRetainedFailureKey(qualityStateKey);
      }
      invalidateRef.current();
      console.error(message, error);
    };
    const finishCandidateBuild = (buildStats: CooperativeJobGraphStats) => {
      if (effectCancelled || qualityStateKeyRef.current !== qualityStateKey) {
        disposeCandidate();
        return;
      }
      try {
      const nextFloorElevation = activeProject.floorElevation ?? 0;
      controls.target.y += nextFloorElevation - floorElevationRef.current;
      floorElevationRef.current = nextFloorElevation;
      controls.update();
      if (sceneRenderingPolicy.renderLod === 'detailed' && sceneRenderingPolicy.features.pbr !== 'off') {
        const normalizationStartedAt = performance.now();
        const modelNormalizationStats = normalizeDetailedViewportMaterials(candidateModelRoot);
        const helperNormalizationStats = normalizeDetailedViewportMaterials(candidateHelperRoot);
        const normalizationStats: ViewportMaterialNormalizationStats = Object.freeze({
          normalizedOpaquePhysicalMaterials:
            modelNormalizationStats.normalizedOpaquePhysicalMaterials
            + helperNormalizationStats.normalizedOpaquePhysicalMaterials,
          normalizedTransmissionMaterials:
            modelNormalizationStats.normalizedTransmissionMaterials
            + helperNormalizationStats.normalizedTransmissionMaterials,
          canonicalTextureBindings:
            modelNormalizationStats.canonicalTextureBindings
            + helperNormalizationStats.canonicalTextureBindings,
          uniqueMaterials: modelNormalizationStats.uniqueMaterials + helperNormalizationStats.uniqueMaterials,
        });
        renderer.domElement.dataset.candidateMaterialNormalizationMs = (
          performance.now() - normalizationStartedAt
        ).toFixed(1);
        renderer.domElement.dataset.candidateMaterialNormalizationProfile = JSON.stringify(normalizationStats);
      }
      if (sceneRenderingPolicy.renderLod === 'detailed' && sceneRenderingPolicy.features.shellShadows) {
        renderer.domElement.dataset.candidateShadowCasterBudgetProfile = JSON.stringify(
          applyDetailedViewportShadowCasterBudget(candidateModelRoot),
        );
      }
      applySectionBox(candidateModelRoot, sceneViewSettings.sectionBox, project);
      setContactShadowVisibility(candidateModelRoot, sceneRenderingPolicy.features.contactShadows);
      setShellShadowCasterVisibility(candidateModelRoot, sceneRenderingPolicy.features.shellShadows);
      updateActiveLevelHelperVisibility(candidateHelperRoot, activeLevelIdRef.current, candidateLevelPresentationState);
      applyLevelPresentation(candidateModelRoot, candidateHelperRoot, activeLevelIdRef.current, levelDisplayModeRef.current, candidateLevelPresentationState);
      const candidateBounds = collectRenderableBounds(candidateModelRoot, activeProject);
      const resourceBuildStartedAt = performance.now();
      const lightingBuildStartedAt = performance.now();
      candidateLightingRootResource = createLightingRig(
        activeProject,
        Math.min(renderer.capabilities.maxTextureSize, Math.max(1, sceneRenderingPolicy.budgets.shadowMapSize)),
        sceneRenderingPolicy,
      );
      updateLightingRig(
        candidateLightingRootResource,
        activeProject,
        sceneRenderingPolicy.features.shellShadows,
        Math.min(renderer.capabilities.maxTextureSize, Math.max(1, sceneRenderingPolicy.budgets.shadowMapSize)),
        sceneViewSettings.template,
        candidateBounds,
      );
      renderer.domElement.dataset.candidateLightingBuildMs = (performance.now() - lightingBuildStartedAt).toFixed(1);
      const environmentBuildStartedAt = performance.now();
      candidateEnvironmentEnabled = shouldCreateRenderingResource(
        sceneRenderingPolicy,
        { kind: 'environment-map', importance: 'enhancement' },
      );
      const previousEnvironmentResource = environmentResourcesRef.current;
      candidateEnvironmentResource = candidateEnvironmentEnabled
        ? previousEnvironmentResource ?? createViewportEnvironmentResources(sceneRenderingPolicy, renderer)
        : shouldRetainViewportEnvironmentResources(sceneRenderingPolicy)
          ? previousEnvironmentResource
          : null;
      if (candidateEnvironmentEnabled && !candidateEnvironmentResource) {
        throw new Error('The candidate rendering policy requires an environment map, but none was created.');
      }
      renderer.domElement.dataset.candidateEnvironmentBuildMs = (performance.now() - environmentBuildStartedAt).toFixed(1);
      candidateOwnsEnvironmentResource = Boolean(
        candidateEnvironmentResource && candidateEnvironmentResource !== previousEnvironmentResource,
      );
      const wantsCandidateAtmosphere = sceneRenderingPolicy.intent === 'viewing'
        && sceneRenderingPolicy.renderLod === 'detailed'
        && !sceneRenderingPolicy.reasons.includes('progressive-detailed-core');
      const atmosphereBuildStartedAt = performance.now();
      candidateAtmosphereResource = wantsCandidateAtmosphere ? createAtmosphereDome() : null;
      renderer.domElement.dataset.candidateAtmosphereBuildMs = (performance.now() - atmosphereBuildStartedAt).toFixed(1);
      const compilationSceneBuildStartedAt = performance.now();
      candidateCompilationScene = createCandidateCompilationScene(
        scene,
        candidateModelRoot,
        candidateHelperRoot,
        candidateLightingRootResource,
        candidateAtmosphereResource,
        candidateEnvironmentEnabled ? candidateEnvironmentResource?.texture ?? null : null,
        sceneRenderingPolicy.features.environmentReflections
          ? architecturalEnvironmentIntensityForTemplate(sceneViewSettings.template)
          : 0,
      );
      renderer.domElement.dataset.candidateCompilationSceneBuildMs = (performance.now() - compilationSceneBuildStartedAt).toFixed(1);
      renderer.domElement.dataset.candidateResourceBuildMs = (performance.now() - resourceBuildStartedAt).toFixed(1);
      const activeCamera = cameraRef.current;
      if (activeCamera && cameraPresetRef.current !== 'walk') {
        if (shouldRefitLiveCamera(cameraUserAdjustedRef.current, cameraPresetRef.current, 'content-bounds')) {
          setCamera(activeCamera, controls, activeProject, cameraPresetRef.current, candidateBounds, 'scene-bounds');
        } else {
          configureCameraRangeForBounds(activeCamera, controls, candidateBounds);
          recordLiveCameraFraming(activeCamera, candidateBounds, 'scene-bounds-preserved', true);
        }
      }
      if (activeCamera) {
        const renderState = inspectModelRenderState(candidateModelRoot, activeCamera, activeProject);
        renderer.domElement.dataset.visibleRenderables = String(renderState.visibleRenderableCount);
        renderer.domElement.dataset.visibleRenderableProfile = JSON.stringify(renderState.visibleRenderableProfile);
        renderer.domElement.dataset.visibleTriangleProfile = JSON.stringify(renderState.visibleTriangleProfile);
        renderer.domElement.dataset.cameraFramed = String(renderState.cameraContainsBounds);
      }
    } catch (error) {
      failCandidateBuild(error);
      return;
    }
    const candidateBuildMs = performance.now() - candidateBuildStartedAt;
    renderer.domElement.dataset.sceneBuildCpuMs = buildStats.cpuMs.toFixed(1);
    renderer.domElement.dataset.sceneBuildMaximumJobMs = buildStats.maximumJobMs.toFixed(1);
    renderer.domElement.dataset.sceneBuildMaximumJobId = buildStats.maximumJobId;
    renderer.domElement.dataset.sceneBuildJobCount = String(buildStats.completedJobCount);
    renderer.domElement.dataset.sceneBuildWallMs = candidateBuildMs.toFixed(1);
    renderer.domElement.dataset.sceneBuildBudgetStatus = buildStats.maximumJobMs < 100 ? 'pass' : 'fail';
    renderer.domElement.dataset.sceneBuildJobProfile = JSON.stringify(
      [...buildStats.timings]
        .sort((first, second) => second.durationMs - first.durationMs || first.id.localeCompare(second.id))
        .slice(0, 12)
        .map((timing) => ({ id: timing.id, durationMs: Number(timing.durationMs.toFixed(1)) })),
    );
    if (stage === 'detailed-core') renderer.domElement.dataset.coreBuildMs = candidateBuildMs.toFixed(1);
    else if (stage === 'detailed-final') {
      // This is one physical build on both milestone paths. Do not duplicate it into core/enhanced
      // fields: the variant and dedicated wall-duration fields keep phase accounting unambiguous.
      renderer.domElement.dataset.singlePassBuildMs = candidateBuildMs.toFixed(1);
      renderer.domElement.dataset.detailedBuildMs = candidateBuildMs.toFixed(1);
    } else if (stage === 'detailed-enhanced') renderer.domElement.dataset.enhancedBuildMs = candidateBuildMs.toFixed(1);
    else renderer.domElement.dataset.fastBuildMs = candidateBuildMs.toFixed(1);
    if (!candidateLightingRootResource || !candidateCompilationScene) {
      failCandidateBuild(new Error('Candidate render resources were not prepared.'));
      return;
    }
    const preparedLightingRoot = candidateLightingRootResource;
    const preparedCompilationScene = candidateCompilationScene;
    const candidateCutawayTargets = collectCutawayTargets(candidateModelRoot);
    const candidatePreparationCamera = cameraRef.current;
    if (candidatePreparationCamera) {
      updateArchitecturalCutaway(
        candidateCutawayTargets,
        candidatePreparationCamera,
        cameraPresetRef.current,
        controls.target,
        frontWallCutawayRef.current,
      );
      const selectionRoot = selectionRootRef.current;
      if (selectionRoot) updateFixtureSelectionOverlayForCamera(
        selectionRoot,
        candidatePreparationCamera,
        candidateModelRoot,
        renderer.domElement.clientHeight,
      );
    }
    const pendingSwap: PendingQualityFrameSwap = {
      shaderLeaseScopeToken:shaderLeaseScopeTokenRef.current,
      key: qualityStateKey,
      stage,
      transitionGeneration: qualityTransitionTimingRef.current?.qualityKey === qualityStateKey
        ? qualityTransitionTimingRef.current.generation
        : undefined,
      previousModelRoot: modelRoot,
      previousHelperRoot: helperRoot,
      candidateModelRoot,
      candidateHelperRoot,
      candidateCutawayTargets,
      structuralSignature,
      fixtureGeometrySignature: `${fixtureGeometrySignature}:${sceneRenderingPolicy.renderLod}`,
      presentationSettings: nextPresentationSettings,
      shadowPresentation: nextShadowPresentation,
      renderingPolicy: sceneRenderingPolicy,
      candidateLightingRoot: preparedLightingRoot,
      previousLightingRoot: lightingRoot,
      candidateAtmosphere: candidateAtmosphereResource,
      previousAtmosphere: atmosphereRef.current,
      candidateEnvironmentResources: candidateEnvironmentResource,
      previousEnvironmentResources: environmentResourcesRef.current,
      candidateOwnsEnvironmentResources: candidateOwnsEnvironmentResource,
      candidateEnvironmentEnabled,
      previousSceneEnvironment: scene.environment,
      previousEnvironmentIntensity: scene.environmentIntensity,
      previousShadowMapEnabled: renderer.shadowMap.enabled,
      previousToneMappingExposure: renderer.toneMappingExposure,
      previousShadowMapSizeDataset: renderer.domElement.dataset.shadowMapSize,
      previousAreaLightCountDataset: renderer.domElement.dataset.areaLightCount,
      previousEnvironmentAllocatedDataset: renderer.domElement.dataset.environmentAllocated,
      candidateLevelPresentationState,
      previousLevelPresentationState: levelPresentationRef.current,
    };
    const activateCandidate = () => {
      candidateActivated = true;
      candidateOwnedByPreparation = false;
      preparedCompilationScene.remove(candidateModelRoot, candidateHelperRoot, preparedLightingRoot);
      if (candidateAtmosphereResource) preparedCompilationScene.remove(candidateAtmosphereResource);
      swapViewportSceneResourceRoots(
        scene,
        lightingRoot,
        preparedLightingRoot,
        pendingSwap.previousAtmosphere,
        candidateAtmosphereResource,
      );
      scene.add(candidateModelRoot, candidateHelperRoot);
      modelRoot.visible = false;
      helperRoot.visible = false;
      modelRootRef.current = candidateModelRoot;
      helperRootRef.current = candidateHelperRoot;
      activateCandidateLevelPresentationState(levelPresentationRef, candidateLevelPresentationState);
      lightingRootRef.current = preparedLightingRoot;
      atmosphereRef.current = candidateAtmosphereResource;
      environmentResourcesRef.current = candidateEnvironmentResource;
      scene.environment = candidateEnvironmentEnabled ? candidateEnvironmentResource?.texture ?? null : null;
      scene.environmentIntensity = sceneRenderingPolicy.features.environmentReflections
        ? architecturalEnvironmentIntensityForTemplate(sceneViewSettings.template)
        : 0;
      renderer.shadowMap.enabled = sceneRenderingPolicy.features.shellShadows;
      renderer.toneMappingExposure = calibratedToneMappingExposure(sceneViewSettings.exposure);
      renderer.domElement.dataset.environmentAllocated = String(candidateEnvironmentEnabled && Boolean(candidateEnvironmentResource));
      renderer.domElement.dataset.areaLightCount = String(sceneRenderingPolicy.budgets.maxAreaLights);
      renderer.domElement.dataset.shadowMapSize = String(sceneRenderingPolicy.budgets.shadowMapSize);
      cutawayTargetsRef.current = candidateCutawayTargets;
      pendingQualityFrameRef.current = pendingSwap;
      renderer.domElement.dataset.qualityBuildStage = stage === 'detailed-core'
        ? 'core-ready'
        : stage === 'detailed-final'
          ? 'single-pass-final-ready'
          : 'enhancement-ready';
      invalidateRef.current();
    };
    if (typeof window === 'undefined') {
      activateCandidate();
      return;
    }

    const allTextureUploads = collectUniqueTextureUploads(candidateModelRoot);
    const textureUploads = allTextureUploads.filter((request) => !initializedTextureUploadKeysRef.current.has(request.key));
    const compilationRoots: THREE.Object3D[] = [candidateModelRoot, candidateHelperRoot];
    if (candidateAtmosphereResource) compilationRoots.push(candidateAtmosphereResource);
    const selectionRootForCompilation = selectionRootRef.current;
    if (selectionRootForCompilation) compilationRoots.push(selectionRootForCompilation);
    const compileRepresentatives = collectShaderCompileRepresentatives(compilationRoots);
    const preexistingProgramIds = new Set((renderer.info.programs ?? []).map((program) => program.id));
    const uploadStartedAt = performance.now();
    let compileStartedAt = 0;
    let completed = false;
    let disposed = false;
    let cancelled = false;
    let uploadReady = false;
    let compileReady = false;
    let compilePending = false;
    let cancelUploads: () => void = () => undefined;
    let cancelCompilation: () => void = () => undefined;
    const compileBatchWallProfile: Array<Readonly<{
      representativeCount: number;
      wallMs: number;
      keys: readonly string[];
      names: readonly string[];
    }>> = [];
    const preparationScheduler = createViewportPreparationTaskScheduler();
    const preparation: PendingEnhancementPreparation = {
      key: qualityStateKey,
      candidateModelRoot,
      cancel: () => undefined,
    };
    const disposeUncommittedCandidate = () => {
      if (disposed || completed) return;
      disposed = true;
      preparationScheduler.dispose();
      candidateOwnedByPreparation = false;
      disposeCandidate();
    };
    const activatePreparedCandidate = () => {
      if (!uploadReady || !compileReady || cancelled || completed) return;
      if (pendingEnhancementPreparationRef.current !== preparation || qualityStateKeyRef.current !== qualityStateKey) {
        disposeUncommittedCandidate();
        return;
      }
      completed = true;
      preparationScheduler.dispose();
      pendingEnhancementPreparationRef.current = null;
      activateCandidate();
    };
    preparationTelemetry.phase = 'uploading';
    renderer.domElement.dataset.sceneBuildInterleavedRenderPhase = 'uploading';
    renderer.domElement.dataset.qualityBuildStage = 'uploading-enhancements';
    renderer.domElement.dataset.enhancementUploadTextureCount = '0';
    renderer.domElement.dataset.enhancementUploadTextureTotal = String(textureUploads.length);
    renderer.domElement.dataset.enhancementCompileRepresentativeCount = String(compileRepresentatives.length);
    pendingEnhancementPreparationRef.current = preparation;
    cancelUploads = scheduleTextureUploads(
      textureUploads,
      (request) => {
        if (qualityStateKeyRef.current !== qualityStateKey) return;
        renderer.initTexture(request.texture);
        initializedTextureUploadKeysRef.current.add(request.key);
        renderer.domElement.dataset.enhancementUploadTextureCount = String(
          Number(renderer.domElement.dataset.enhancementUploadTextureCount ?? 0) + 1,
        );
      },
      () => {
        if (pendingEnhancementPreparationRef.current !== preparation || qualityStateKeyRef.current !== qualityStateKey) {
          disposeUncommittedCandidate();
          return;
        }
        uploadReady = true;
        renderer.domElement.dataset.enhancementUploadMs = (performance.now() - uploadStartedAt).toFixed(1);
        startCompilation();
      },
      preparationScheduler.schedule,
      preparationScheduler.cancel,
      {
        // The full Golden100 Work candidate has 30 unique sources whose combined upload() CPU
        // cost stays below the 6 ms cooperative budget. Let the budget, rather than an arbitrary
        // eight-source cap, end that slice so background-tab task latency cannot dominate wall time.
        maxUploadsPerFrame: 32,
        frameBudgetMs: 6,
        startImmediately: true,
        now: performance.now.bind(performance),
        onProgress: (stats) => {
          renderer.domElement.dataset.enhancementUploadCpuMs = stats.cpuMs.toFixed(1);
          renderer.domElement.dataset.enhancementUploadMaximumMs = stats.maximumUploadMs.toFixed(1);
          renderer.domElement.dataset.enhancementUploadFrameCount = String(stats.frameCount);
          renderer.domElement.dataset.enhancementUploadMaximumPerFrame = String(stats.maximumUploadsInFrame);
        },
      },
    );
    function startCompilation() {
      if (cancelled || disposed || completed) return;
      compileStartedAt = performance.now();
      compilePending = true;
      preparationTelemetry.phase = 'compiling';
      activeRenderer.domElement.dataset.sceneBuildInterleavedRenderPhase = 'compiling';
      activeRenderer.domElement.dataset.qualityBuildStage = 'compiling-enhancements';
      cancelCompilation = scheduleShaderCompileBatches(
      compileRepresentatives,
      (batch) => {
        const activeCamera = cameraRef.current;
        if (!activeCamera) return Promise.resolve();
        const batchWallStartedAt = performance.now();
        const compileRoot = new THREE.Group();
        compileRoot.name = 'Floorplan_EnhancementCompileBatch';
        // WebGLRenderer.compile only traverses this list. Keep each renderable's real parent and
        // exact subclass state intact instead of reparenting/cloning it into the compile root.
        compileRoot.children.push(...batch.map(({ object }) => object));
        const previousShadowMapEnabled = activeRenderer.shadowMap.enabled;
        activeRenderer.shadowMap.enabled = sceneRenderingPolicy.features.shellShadows;
        try {
          return activeRenderer.compileAsync(compileRoot, activeCamera, preparedCompilationScene)
            .finally(() => {
              compileRoot.children.length = 0;
              compileBatchWallProfile.push(Object.freeze({
                representativeCount: batch.length,
                wallMs: Number((performance.now() - batchWallStartedAt).toFixed(1)),
                keys: Object.freeze(batch.map(({ key }) => key)),
                names: Object.freeze(batch.map(({ object }) => object.name || object.type)),
              }));
              activeRenderer.domElement.dataset.enhancementCompileBatchWallProfile = JSON.stringify(
                [...compileBatchWallProfile].sort((first, second) => second.wallMs - first.wallMs),
              );
            });
        } finally {
          activeRenderer.shadowMap.enabled = previousShadowMapEnabled;
        }
      },
      (result) => {
        activeRenderer.domElement.dataset.enhancementCompileDispatchCpuMs = result.stats.dispatchCpuMs.toFixed(1);
        activeRenderer.domElement.dataset.enhancementCompileMaximumDispatchMs = result.stats.maximumDispatchMs.toFixed(1);
        activeRenderer.domElement.dataset.enhancementCompileBatchCount = String(result.stats.totalBatches);
        if (result.error && !cancelled) {
          compilePending = false;
          cancelled = true;
          cancelUploads();
          if (pendingEnhancementPreparationRef.current === preparation) pendingEnhancementPreparationRef.current = null;
          disposeUncommittedCandidate();
          failCandidateBuild(
            result.error,
            '3D enhancement shader preparation failed; the rendered core was preserved.',
          );
          return;
        }
        if (result.cancelled || cancelled || qualityStateKeyRef.current !== qualityStateKey) {
          compilePending = false;
          disposeUncommittedCandidate();
          return;
        }
        // Representative batches bound synchronous dispatch work, but the final full hierarchy is
        // authoritative. This second compile catches clipping, cutaway, skinning and shadow-receive
        // variants that a heuristic key must never be allowed to omit.
        activeRenderer.domElement.dataset.qualityBuildStage = 'compiling-exact-candidate';
        preparationScheduler.schedule(() => {
          if (
            cancelled
            || disposed
            || completed
            || pendingEnhancementPreparationRef.current !== preparation
            || qualityStateKeyRef.current !== qualityStateKey
          ) {
            disposeUncommittedCandidate();
            return;
          }
          const activeCamera = cameraRef.current;
          if (!activeCamera) {
            compilePending = false;
            disposeUncommittedCandidate();
            return;
          }
          const previousShadowMapEnabled = activeRenderer.shadowMap.enabled;
          const exactCompileDispatchStartedAt = performance.now();
          const exactCompileWallStartedAt = exactCompileDispatchStartedAt;
          let exactCompile: Promise<unknown>;
          try {
            activeRenderer.shadowMap.enabled = sceneRenderingPolicy.features.shellShadows;
            exactCompile = compileExactCandidateScene(activeRenderer, preparedCompilationScene, activeCamera);
          } catch (error) {
            compilePending = false;
            cancelled = true;
            if (pendingEnhancementPreparationRef.current === preparation) pendingEnhancementPreparationRef.current = null;
            disposeUncommittedCandidate();
            failCandidateBuild(
              error,
              '3D exact candidate shader preparation failed; the previous scene was preserved.',
            );
            return;
          } finally {
            activeRenderer.shadowMap.enabled = previousShadowMapEnabled;
          }
          activeRenderer.domElement.dataset.candidateExactCompileDispatchMs = (
            performance.now() - exactCompileDispatchStartedAt
          ).toFixed(1);
          void exactCompile.then(() => {
            activeRenderer.domElement.dataset.candidateExactCompileWallMs = (
              performance.now() - exactCompileWallStartedAt
            ).toFixed(1);
            activeRenderer.domElement.dataset.candidateNewProgramProfile = JSON.stringify(
              (activeRenderer.info.programs ?? [])
                .filter((program) => !preexistingProgramIds.has(program.id))
                .map((program) => {
                  const diagnostic = program as typeof program & { cacheKey?: string; type?: string };
                  return {
                    id: program.id,
                    type: diagnostic.type ?? '',
                    name: program.name ?? '',
                    cacheKey: diagnostic.cacheKey ?? '',
                  };
                }),
            );
            if (
              cancelled
              || disposed
              || completed
              || pendingEnhancementPreparationRef.current !== preparation
              || qualityStateKeyRef.current !== qualityStateKey
            ) {
              disposeUncommittedCandidate();
              return;
            }
            preparationTelemetry.phase = 'probing';
            activeRenderer.domElement.dataset.sceneBuildInterleavedRenderPhase = 'probing';
            activeRenderer.domElement.dataset.qualityBuildStage = 'probing-candidate';
            preparationScheduler.schedule(() => {
              if (
                cancelled
                || disposed
                || completed
                || pendingEnhancementPreparationRef.current !== preparation
                || qualityStateKeyRef.current !== qualityStateKey
              ) {
                disposeUncommittedCandidate();
                return;
              }
              const probeCamera = cameraRef.current;
              if (!probeCamera) {
                disposeUncommittedCandidate();
                return;
              }
              if (
                cancelled
                || disposed
                || completed
                || pendingEnhancementPreparationRef.current !== preparation
                || qualityStateKeyRef.current !== qualityStateKey
              ) {
                disposeUncommittedCandidate();
                return;
              }
              compilePending = false;
              activeRenderer.domElement.dataset.enhancementCompileMs = (performance.now() - compileStartedAt).toFixed(1);
              // Move into the exact live Scene transactionally. renderFrame owns both the first
              // live-target checkpoint and the second-frame zero-delta audit, so scene-specific
              // shader variants cannot appear only after an off-scene proof.
              pendingSwap.liveProofPending = true;
              pendingSwap.liveProofStartedAt = performance.now();
              compileReady = true;
              activatePreparedCandidate();
            });
          }, (error) => {
            activeRenderer.domElement.dataset.candidateExactCompileWallMs = (
              performance.now() - exactCompileWallStartedAt
            ).toFixed(1);
            compilePending = false;
            cancelled = true;
            if (pendingEnhancementPreparationRef.current === preparation) pendingEnhancementPreparationRef.current = null;
            disposeUncommittedCandidate();
            failCandidateBuild(
              error,
              '3D exact candidate shader preparation failed; the previous scene was preserved.',
            );
          });
        });
      },
      preparationScheduler.schedule,
      preparationScheduler.cancel,
      {
        batchSize: 24,
        startImmediately: true,
        now: performance.now.bind(performance),
        onProgress: (stats) => {
          activeRenderer.domElement.dataset.enhancementCompileDispatchCpuMs = stats.dispatchCpuMs.toFixed(1);
          activeRenderer.domElement.dataset.enhancementCompileMaximumDispatchMs = stats.maximumDispatchMs.toFixed(1);
          activeRenderer.domElement.dataset.enhancementCompileBatchCount = String(stats.totalBatches);
        },
      },
      );
    }
    preparation.cancel = () => {
      cancelled = true;
      cancelUploads();
      cancelCompilation();
      if (pendingEnhancementPreparationRef.current === preparation) pendingEnhancementPreparationRef.current = null;
      if (!compilePending) disposeUncommittedCandidate();
    };
    candidateOwnedByPreparation = true;
    cancelActivePreparation = preparation.cancel;
    };
    renderer.domElement.dataset.qualityBuildStage = 'building-job-graph';
    renderer.domElement.dataset.sceneBuildCompletedJobCount = '0';
    const cooperativeBuild = startCooperativeStackedStoreModelBuild(buildInput, buildScheduler, {
      onProgress: (stats) => {
        if (effectCancelled) return;
        renderer.domElement.dataset.sceneBuildCompletedJobCount = String(stats.completedJobCount);
        renderer.domElement.dataset.sceneBuildMaximumJobMs = stats.maximumJobMs.toFixed(1);
        renderer.domElement.dataset.sceneBuildMaximumJobId = stats.maximumJobId;
      },
      onComplete: (stats) => {
        if (effectCancelled) {
          disposeCandidate();
          return;
        }
        // Keep final presentation/camera bookkeeping outside the terminal iterator task so the
        // last geometry job and commit preparation remain independently observable long tasks.
        buildScheduler.schedule(() => {
          buildScheduler.dispose();
          finishCandidateBuild(stats);
        });
      },
      onError: (error) => {
        buildScheduler.dispose();
        if (!effectCancelled) failCandidateBuild(error);
      },
    });
    return () => {
      effectCancelled = true;
      cooperativeBuild.cancel();
      buildScheduler.dispose();
      cancelActivePreparation();
      if (!candidateActivated && !candidateOwnedByPreparation) disposeCandidate();
      if (!candidateActivated && candidatePreparationTelemetryRef.current === preparationTelemetry) {
        candidatePreparationTelemetryRef.current = null;
      }
    };
  }, [project, zones, fixtures, obstacles, walls, openings, ceilings, materials, sceneViewSettings, structuralSignature, fixtureGeometrySignature, sceneRenderingPolicy, progressiveCoreActive, singlePassDetailedRequested, qualityStateKey, releasedQualityStateKey, activeLevelId, activeProject, levels, verticalConnections]);

  useEffect(() => {
    const modelRoot = modelRootRef.current;
    const helperRoot = helperRootRef.current;
    if (!modelRoot || !helperRoot) return;
    updateActiveLevelHelperVisibility(helperRoot, activeLevelId, levelPresentationRef.current);
    applyLevelPresentation(modelRoot, helperRoot, activeLevelId, levelDisplayMode, levelPresentationRef.current);
    const lightingRoot = lightingRootRef.current;
    if (lightingRoot && committedQualityStateKey === qualityStateKey) updateLightingRig(
      lightingRoot,
      activeProject,
      allocatedSceneRenderingPolicy.features.shellShadows,
      Math.min(rendererRef.current?.capabilities.maxTextureSize ?? 4096, Math.max(1, allocatedSceneRenderingPolicy.budgets.shadowMapSize)),
      allocatedSceneViewSettings.template,
      collectRenderableBounds(modelRoot, activeProject),
    );
    writeSessionLevelDisplayMode(levelDisplayMode);
    if (cameraPresetRef.current !== 'walk') {
      const fitKey = `${activeLevelId}:${levelDisplayMode}:${activeProject.frontage}:${activeProject.depth}`;
      if (activeOnlyCameraFitRef.current !== fitKey) {
        const camera = cameraRef.current;
        const controls = controlsRef.current;
        if (camera && controls) {
          const bounds = collectRenderableBounds(modelRoot, activeProject);
          if (shouldRefitLiveCamera(cameraUserAdjustedRef.current, cameraPresetRef.current, 'content-bounds')) {
            setCamera(camera, controls, activeProject, cameraPresetRef.current, bounds, 'level-bounds');
          } else {
            configureCameraRangeForBounds(camera, controls, bounds);
            recordLiveCameraFraming(camera, bounds, 'level-bounds-preserved', true);
          }
        }
        activeOnlyCameraFitRef.current = fitKey;
      }
    }
    invalidateRef.current();
  }, [activeLevelId, levelDisplayMode, activeProject, allocatedSceneViewSettings.template, allocatedSceneRenderingPolicy, committedQualityStateKey, qualityStateKey]);

  useEffect(() => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const controls = controlsRef.current;
    const container = containerRef.current;
    const oldCamera = cameraRef.current;
    if (!renderer || !scene || !controls || !container || !oldCamera) return;
    const resourceGenerationCommitted = committedQualityStateKey === qualityStateKey;
    if (resourceGenerationCommitted) {
      renderer.toneMappingExposure = calibratedToneMappingExposure(allocatedSceneViewSettings.exposure);
      scene.environmentIntensity = allocatedSceneRenderingPolicy.features.environmentReflections
        ? architecturalEnvironmentIntensityForTemplate(allocatedSceneViewSettings.template)
        : 0;
      renderer.shadowMap.enabled = allocatedSceneRenderingPolicy.features.shellShadows;
      renderer.domElement.dataset.shadowMapSize = String(allocatedSceneRenderingPolicy.budgets.shadowMapSize);
    }
    const aspect = Math.max(0.1, container.clientWidth / Math.max(1, container.clientHeight));
    const modelRoot = modelRootRef.current;
    const helperRoot = helperRootRef.current;
    const bounds = collectRenderableBounds(modelRoot, activeProject);
    const wantsOrtho = allocatedSceneViewSettings.projection === 'orthographic';
    let activeCamera = oldCamera;
    if (wantsOrtho !== (oldCamera instanceof THREE.OrthographicCamera)) {
      const transition = createProjectionCameraForBounds(
        oldCamera,
        allocatedSceneViewSettings.projection,
        aspect,
        activeProject,
        cameraPresetRef.current,
        bounds,
      );
      cameraRef.current = transition.camera;
      activeCamera = transition.camera;
      controls.object = transition.camera;
      controls.target.copy(transition.fit.target);
      controls.maxDistance = transition.fit.maxDistance;
      cameraUserAdjustedRef.current = false;
      recordLiveCameraFraming(transition.camera, bounds, 'projection-change', false);
    } else if (shouldRefitLiveCamera(cameraUserAdjustedRef.current, cameraPresetRef.current, 'content-bounds')) {
      setCamera(oldCamera, controls, activeProject, cameraPresetRef.current, bounds, 'render-settings');
    } else {
      configureCameraProjectionPreservingFraming(oldCamera, activeProject, cameraPresetRef.current, aspect);
      configureCameraRangeForBounds(oldCamera, controls, bounds);
      recordLiveCameraFraming(oldCamera, bounds, 'render-settings-preserved', true);
    }
    configureControlsForPreset(controls, cameraPresetRef.current);
    controls.update();
    publishLiveCameraFraming(renderer.domElement, activeCamera);
    if (modelRoot && helperRoot && resourceGenerationCommitted) {
      const contactShadowsVisible = allocatedSceneRenderingPolicy.features.contactShadows;
      const shadowKey = `${contactShadowsVisible}:${allocatedSceneRenderingPolicy.features.shellShadows}`;
      if (shadowPresentationRef.current !== shadowKey) {
        setContactShadowVisibility(modelRoot, contactShadowsVisible);
        setShellShadowCasterVisibility(modelRoot, allocatedSceneRenderingPolicy.features.shellShadows);
        setPresentationBaseVisibility(levelPresentationRef.current, (object) => object.name.startsWith('Fixture_ContactShadow'), contactShadowsVisible);
        setPresentationBaseVisibility(levelPresentationRef.current, (object) => Boolean(object.userData.shadowOnly), allocatedSceneRenderingPolicy.features.shellShadows);
        applyLevelPresentation(modelRoot, helperRoot, activeLevelIdRef.current, levelDisplayModeRef.current, levelPresentationRef.current, true);
        shadowPresentationRef.current = shadowKey;
      }
    }
    invalidateRef.current();
  }, [allocatedSceneViewSettings, activeProject, allocatedSceneRenderingPolicy, committedQualityStateKey, qualityStateKey]);

  useEffect(() => {
    const renderer = rendererRef.current;
    const container = containerRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!renderer || !container || !camera || !controls) return;
    renderer.setPixelRatio(allocatedSceneRenderingPolicy.pixelRatio);
    renderer.domElement.dataset.pixelRatio = String(allocatedSceneRenderingPolicy.pixelRatio);
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false);
    const bounds = collectRenderableBounds(modelRootRef.current, activeProject);
    if (shouldRefitLiveCamera(cameraUserAdjustedRef.current, cameraPresetRef.current, 'viewport-resize')) {
      configureCameraProjection(camera, activeProject, cameraPresetRef.current, width / height);
      setCamera(camera, controls, activeProject, cameraPresetRef.current, bounds, 'pixel-ratio-resize');
    } else {
      configureCameraProjectionPreservingFraming(camera, activeProject, cameraPresetRef.current, width / height);
      configureCameraRangeForBounds(camera, controls, bounds);
      recordLiveCameraFraming(camera, bounds, 'pixel-ratio-resize-preserved', cameraUserAdjustedRef.current);
    }
    publishLiveCameraFraming(renderer.domElement, camera);
    invalidateRef.current();
  }, [activeProject, allocatedSceneRenderingPolicy.pixelRatio]);

  useEffect(() => {
    const canvas = rendererRef.current?.domElement;
    if (!canvas) return;
    canvas.dataset.renderingIntent = renderingPolicy.intent;
    canvas.dataset.renderLod = renderingPolicy.renderLod;
    canvas.dataset.requestedQualityKey = qualityStateKey;
  }, [qualityStateKey, renderingPolicy.intent, renderingPolicy.renderLod]);

  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const container = containerRef.current;
    if (!camera || !controls || !container) return;
    const aspect = Math.max(0.1, container.clientWidth / Math.max(1, container.clientHeight));
    const bounds = collectRenderableBounds(modelRootRef.current, activeProject);
    if (shouldRefitLiveCamera(cameraUserAdjustedRef.current, cameraPresetRef.current, 'content-bounds')) {
      configureCameraProjection(camera, activeProject, cameraPresetRef.current, aspect);
      setCamera(camera, controls, activeProject, cameraPresetRef.current, bounds, 'project-bounds');
    } else {
      configureCameraProjectionPreservingFraming(camera, activeProject, cameraPresetRef.current, aspect);
      configureCameraRangeForBounds(camera, controls, bounds);
      controls.update();
      recordLiveCameraFraming(camera, bounds, 'project-bounds-preserved', cameraUserAdjustedRef.current);
    }
    const canvas = rendererRef.current?.domElement;
    if (canvas) publishLiveCameraFraming(canvas, camera);
    invalidateRef.current();
  }, [activeProject]);

  const fastBuiltinReady = allocatedSceneRenderingPolicy.intent === 'viewing'
    && allocatedSceneRenderingPolicy.renderLod === 'fast' && allocatedSceneViewSettings.layers.fixtures
    && !allocatedSceneRenderingPolicy.reasons.includes('low-memory-cap')
    && !allocatedSceneRenderingPolicy.reasons.includes('fixture-density-fast-lod')
    && committedQualityStateKey === qualityStateKey && releasedQualityStateKey === qualityStateKey;
  const viewIsolationEligible=fastBuiltinReady&&levels.length===1&&!validationFocus&&!allocatedSceneViewSettings.sectionBox.enabled&&selection?.type==='fixture'&&fixtures.length>=2&&fixtures.length<=12&&fixtures.every(f=>f.levelId===activeLevelId&&fixturePlacementMode(f)==='floor');
  viewIsolationRef.current=viewIsolationEligible&&viewIsolationId===selection?.id?{id:viewIsolationId,ids:fixtures.map(f=>f.id)}:null;
  useEffect(()=>{setViewIsolationId(null);invalidateRef.current();},[interactionMode,selection?.type,selection?.id,activeLevelId,fixtureGeometrySignature,validationFocus,fastBuiltinReady,allocatedSceneViewSettings.sectionBox.enabled,levels.length]);
  useEffect(()=>{invalidateRef.current();},[viewIsolationId]);
  const fastBuiltinRefresh = fastBuiltinReady ? `${activeLevelId}:${fastBuiltinGeneration}` : '';
  const fastPlan=useMemo(()=>fastBuiltinReady?planFastBuiltinFixtureImports(fixtures,fixtureTypes,assets,activeLevelId,{walls,levels,ceilings,openings,defaultStoreyHeight:project.ceilingHeight}):null,[fastBuiltinReady,fixtures,fixtureTypes,assets,activeLevelId,walls,levels,ceilings,openings,project.ceilingHeight]);
  const wallImportHostSignature=useMemo(()=>allocatedSceneRenderingPolicy.intent==='viewing'?JSON.stringify(fixtures.filter(f=>fixturePlacementMode(f)==='wall'||f.assetPresetId==='mitsubishi-pl-zrp80ea-plp-p160ewf-panel').map(f=>[f.id,f.levelId,f.x,f.y,f.rotation,f.hostWallId,f.hostWallSide,f.wallMountBaseElevation])):'',[fixtures,allocatedSceneRenderingPolicy.intent]);
  const xfxImportHostSignature=useMemo(()=>JSON.stringify(fixtures.filter(isVisualOnlyXfxLight).map(f=>[f.id,f.levelId,f.x,f.y,f.rotation,xfxLightNominal(f),f.hostWallId,f.hostWallSide,f.wallMountBaseElevation])),[fixtures]);
  const qt300ImportSupportSignature=useMemo(()=>JSON.stringify(fixtures.filter(isVisualOnlyQt300).map(f=>[f.id,f.levelId,f.x,f.y,f.rotation,qt300Nominal(f),f.supportFixtureId,hasValidQt300Support(f,fixtures)])),[fixtures]);
  const qt30hImportSupportSignature=useMemo(()=>JSON.stringify(fixtures.filter(isVisualOnlyQt30h).map(f=>[f.id,f.levelId,f.x,f.y,f.rotation,qt30hNominal(f),f.supportFixtureId,hasValidQt30hSupport(f,fixtures)])),[fixtures]);
  const [fastBuiltinFailureFeedback,setFastBuiltinFailureFeedback]=useState<{plan:typeof fastPlan;generation:string;count:number}|null>(null);
  const fastFailureCount=fastBuiltinFailureFeedback?.plan===fastPlan&&fastBuiltinFailureFeedback?.generation===fastBuiltinRefresh?fastBuiltinFailureFeedback.count:0;
  useEffect(() => {
    let cancelled = false;
    const loadedImportedRoots: THREE.Group[] = [];
    const root = modelRootRef.current;
    if (!root) return;
    root.children.filter((child) => child.name.startsWith('Imported_')).forEach((child) => {
      unregisterLevelPresentationRoot(levelPresentationRef.current, child);
      root.remove(child);
      disposeObject(child);
    });
    resetProceduralFixtureProxyVisibility(root);
    updateRetainedFixtureTransforms(root, fixturesRef.current, projectRef.current, levels, ceilingsRef.current);
    const refreshLevelPresentation = () => {
      const helperRoot = helperRootRef.current;
      if (!helperRoot || cancelled) return;
      applyLevelPresentation(root, helperRoot, activeLevelIdRef.current, levelDisplayModeRef.current, levelPresentationRef.current, true);
      invalidateRef.current();
    };
    refreshLevelPresentation();
    setFastBuiltinFailureFeedback(null);
    const requestedImports = fastPlan
      ? fastPlan.requests
      : allocatedSceneViewSettings.layers.fixtures && allocatedSceneRenderingPolicy.features.importedModels
        ? fixtureImportRequestsForLod(allocatedSceneRenderingPolicy.renderLod, fixtures, fixtureTypes, assets)
        : [];
    const importRequests = fastBuiltinReady ? requestedImports : requestedImports
      .filter(({ asset }, ordinal) => shouldCreateRenderingResource(allocatedSceneRenderingPolicy, {
        kind: 'imported-model',
        ordinal,
        estimatedBytes: asset?.byteLength ?? 0,
      }));
    const canvas = rendererRef.current?.domElement;
    if (canvas) {
      canvas.dataset.importedModelRequestCount = String(requestedImports.length);
      canvas.dataset.importedModelAcceptedCount = String(importRequests.length);
      canvas.dataset.importedModelBudgetSkippedCount = String(requestedImports.length - importRequests.length);
      canvas.dataset.importedModelByteBudget = String(allocatedSceneRenderingPolicy.budgets.maxSingleEnhancementBytes);
      canvas.dataset.importedModelTriangleCount = '0';
      canvas.dataset.fastBuiltinRequestedCount = String(fastBuiltinReady ? importRequests.length : 0);
      canvas.dataset.fastBuiltinBudgetSkippedCount = String(fastPlan?.budgetSkippedFixtureIds.length??0);
      canvas.dataset.fastBuiltinBudgetSkippedFixtureIds = JSON.stringify(fastPlan?.budgetSkippedFixtureIds??[]);
      canvas.dataset.fastBuiltinDuplicateFixtureIds = JSON.stringify(fastPlan?.duplicateFixtureIds??[]);
      canvas.dataset.fastBuiltinReadyCount = '0';
      canvas.dataset.fastBuiltinFailedCount = '0';
      canvas.dataset.fastBuiltinTriangles = '0';
      canvas.dataset.fastBuiltinSourceTriangles = '0';
      canvas.dataset.fastBuiltinTransparentMeshes = '0';
      canvas.dataset.fastBuiltinDraws = '0';
      canvas.dataset.fastBuiltinBytes = '0';
      canvas.dataset.fastBuiltinDarkFillMaterials = '0';
      delete canvas.dataset.focusNativeLod;delete canvas.dataset.focusNativeFixtureId;
      delete canvas.dataset.fastBuiltinVariant;
      delete canvas.dataset.fastBuiltinProofRenderMs;
      delete canvas.dataset.fastBuiltinProofWebglError;
      delete canvas.dataset.fastBuiltinProofContextLost;
      delete canvas.dataset.fastBuiltinBatchProof;
      delete canvas.dataset.fastBuiltinBatchState;
      delete canvas.dataset.fastBuiltinBatchFailureReason;
    }
    const skippedByBudget = requestedImports.length - importRequests.length;
    setImportBudgetFeedback(skippedByBudget > 0 ? {
      skipped: skippedByBudget,
      byteBudget: allocatedSceneRenderingPolicy.budgets.maxSingleEnhancementBytes,
    } : null);
    pruneGltfCache(
      gltfCacheRef.current,
      importRequests.flatMap(({ asset }) => asset ? [asset] : []),
    );
    if (importRequests.length === 0) return;
    const publishFastNativeRoots=(renderer:THREE.WebGLRenderer)=>{
      renderer.domElement.dataset.fastBuiltinVariant = 'authenticated-native-lambert';
      renderer.domElement.dataset.fastBuiltinReadyCount = String(loadedImportedRoots.length);
      renderer.domElement.dataset.fastBuiltinTriangles = String(loadedImportedRoots.reduce((n, item) => n + Number(item.userData.fastBuiltinRenderTriangles), 0));
      renderer.domElement.dataset.fastBuiltinSourceTriangles = String(loadedImportedRoots.reduce((n, item) => n + Number(item.userData.importedAssetRenderedTriangleCount), 0));
      renderer.domElement.dataset.fastBuiltinTransparentMeshes = String(loadedImportedRoots.reduce((n, item) => n + Number(item.userData.fastBuiltinTransparentMeshes), 0));
      renderer.domElement.dataset.fastBuiltinDraws = String(loadedImportedRoots.reduce((n, item) => n + Number(item.userData.fastBuiltinDraws), 0));
      renderer.domElement.dataset.fastBuiltinBytes = String(loadedImportedRoots.reduce((n, item) => n + Number(item.userData.fastBuiltinBytes), 0));
      renderer.domElement.dataset.fastBuiltinDarkFillMaterials = String(loadedImportedRoots.reduce((n,item)=>n+Number(item.userData.fastBuiltinDarkFillMaterials??0),0));
    };
    const loadImport = async ({ fixture, type, asset }: FixtureImportRequest, stageOnly=false):Promise<THREE.Group|undefined> => {
      if (!asset) throw new Error(`GLB asset is unavailable for fixture type: ${type.id}`);
      const source = await getCachedGltfScene(gltfCacheRef.current, asset);
      if (cancelled) return;
      if (fastBuiltinReady) {
        const verified = verifiedNativeScenes.get(source);
        if (!verified || builtinAssetForPreset(verified.presetId, verified.lod, verified.revision)?.storageKey !== asset.storageKey) throw new Error('Fast built-in authentication mismatch');
      }
      const latestFixture = fixturesRef.current.find((item) => item.id === fixture.id) ?? fixture;
      const currentProject = projectRef.current;
      const importedRoot = createImportedFixtureRoot(
        source,
        latestFixture,
        type,
        asset,
        currentProject,
        levels,
        fixturesRef.current,
        ceilingsRef.current,
        rendererRef.current?.capabilities.getMaxAnisotropy() ?? 1,
        walls,
        openings,
      );
      if (cancelled || modelRootRef.current !== root) {
        disposeObject(importedRoot);
        return;
      }
      if (fastBuiltinReady) {
        const renderer = rendererRef.current, camera = cameraRef.current, scene = sceneRef.current;
        try {
          if (!renderer || !camera || !scene || pendingQualityFrameRef.current || qualityStateKeyRef.current !== qualityStateKey) throw new Error('Fast core not committed');
          prepareFastBuiltinPreview(importedRoot);
          // Compile the isolated lightweight lit preview against the already committed scene before changing
          // any visible proxy. The high-quality pipeline and its milestones are not modified.
          await renderer.compileAsync(importedRoot, camera, scene);
          if (cancelled || modelRootRef.current !== root || pendingQualityFrameRef.current || qualityStateKeyRef.current !== qualityStateKey) {
            disposeObject(importedRoot); return;
          }
          if(stageOnly)return importedRoot;
          attachImportedFixtureRootDeterministically(root, importedRoot);
          applySectionBox(importedRoot, sectionBoxRef.current, currentProject);
          if (!setProceduralFixtureProxyVisibility(root, fixture.id, false)) throw new Error('Measured proxy unavailable');
          refreshLevelPresentation();
          // One successful exact live frame is required. A throw restores the proxy before paint.
          const renderStartedAt = performance.now();
          const context = renderer.getContext();
          if (context.isContextLost()) throw new Error('Fast built-in WebGL context lost');
          renderer.render(scene, camera);
          // WebGL can report an invalid draw without throwing a JavaScript exception. Treat that
          // as a failed optional preview (not a GPU/pixel certification), restoring the proxy.
          const glError = context.getError();
          const lost = context.isContextLost();
          renderer.domElement.dataset.fastBuiltinProofWebglError = String(glError);
          renderer.domElement.dataset.fastBuiltinProofContextLost = String(lost);
          renderer.domElement.dataset.fastBuiltinProofRenderMs = (performance.now() - renderStartedAt).toFixed(1);
          if (lost || glError !== context.NO_ERROR || renderer.info.render.calls <= 0) throw new Error('Fast built-in WebGL proof failed');
          loadedImportedRoots.push(importedRoot);
          publishFastNativeRoots(renderer);
        } catch (error) {
          if (importedRoot.parent === root) {
            unregisterLevelPresentationRoot(levelPresentationRef.current, importedRoot);
            root.remove(importedRoot);
            setProceduralFixtureProxyVisibility(root, fixture.id, true);
            updateRetainedFixtureTransforms(root, fixturesRef.current, projectRef.current, levels, ceilingsRef.current);
            refreshLevelPresentation();
          }
          disposeObject(importedRoot); throw error;
        }
        return;
      }
      attachImportedFixtureRootDeterministically(root, importedRoot);
      loadedImportedRoots.push(importedRoot);
      const liveCanvas = rendererRef.current?.domElement;
      if (liveCanvas) {
        liveCanvas.dataset.importedModelTriangleCount = String(root.children
          .filter((child) => child.name.startsWith('Imported_'))
          .reduce((sum, child) => sum + Number(child.userData.importedAssetRenderedTriangleCount ?? 0), 0));
      }
      applySectionBox(importedRoot, sectionBoxRef.current, currentProject);
      setProceduralFixtureProxyVisibility(root, importedRoot.userData.selectableId as string, false);
      refreshLevelPresentation();
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (camera && controls && cameraPresetRef.current !== 'walk') {
        const bounds = collectRenderableBounds(root, currentProject);
        if (shouldRefitLiveCamera(cameraUserAdjustedRef.current, cameraPresetRef.current, 'content-bounds')) {
          setCamera(camera, controls, currentProject, cameraPresetRef.current, bounds, 'imported-asset-bounds');
        } else {
          configureCameraRangeForBounds(camera, controls, bounds);
          recordLiveCameraFraming(camera, bounds, 'imported-asset-bounds-preserved', true);
        }
      }
    };
    // Strict single-model focus pilot. The baseline plan and decoder cache are untouched.
    let focusEpoch=0;
    let promoted:{far:THREE.Group;near:THREE.Group;source:THREE.Group}|null=null;
    const publishFocus=(visible:THREE.Group,mode:string)=>{
      if(!canvas)return;
      const active=loadedImportedRoots.filter(item=>item!==visible&&item.parent===root&&item.userData.selectableId!==visible.userData.selectableId);
      const all=[visible,...active];
      canvas.dataset.focusNativeLod=mode;
      canvas.dataset.fastBuiltinTriangles=String(all.reduce((n,item)=>n+Number(item.userData.fastBuiltinRenderTriangles),0));
      canvas.dataset.fastBuiltinSourceTriangles=String(all.reduce((n,item)=>n+Number(item.userData.importedAssetRenderedTriangleCount),0));
      canvas.dataset.fastBuiltinDraws=String(all.reduce((n,item)=>n+Number(item.userData.fastBuiltinDraws),0));
      canvas.dataset.fastBuiltinBytes=String(all.reduce((n,item)=>n+Number(item.userData.fastBuiltinBytes),0));
    };
    const clearFocus=()=>{
      focusEpoch++;
      focusViewProbeCancelRef.current?.();
      focusViewProbeCancelRef.current=null;
      focusViewProbeRef.current=null;
      focusViewMonitorRef.current=null;
      setFocusNearStatus('far');
      if(promoted){
        const {far,near,source}=promoted;promoted=null;
        const lateral=far.userData.importedAssetVerifiedPresetId==='storeexpress-lateral-showcase-90-180';
        if(lateral&&canvas)canvas.dataset.focusViewReturnPose=JSON.stringify({before:cameraRef.current&&controlsRef.current?{position:cameraRef.current.position.toArray(),quaternion:cameraRef.current.quaternion.toArray(),target:controlsRef.current.target.toArray(),projection:cameraRef.current.projectionMatrix.toArray(),reason:canvas.dataset.cameraFrameReason}:null});
        unregisterLevelPresentationRoot(levelPresentationRef.current,near);
        root.remove(near);disposeObject(near);disposeObject(source,true);
        if(modelRootRef.current===root&&!cancelled){if(far.parent!==root)attachImportedFixtureRootDeterministically(root,far);refreshLevelPresentation();publishFocus(far,'far');
          if(lateral&&canvas&&cameraRef.current&&controlsRef.current){
            const prev=JSON.parse(canvas.dataset.focusViewReturnPose??'{}');
            canvas.dataset.focusViewReturnPose=JSON.stringify({...prev,after:{position:cameraRef.current.position.toArray(),quaternion:cameraRef.current.quaternion.toArray(),target:controlsRef.current.target.toArray(),projection:cameraRef.current.projectionMatrix.toArray(),reason:canvas.dataset.cameraFrameReason}});
          }
        }
      }
      if(canvas)delete canvas.dataset.focusNativeFixtureId;
    };
    const requestFocus=(id:string)=>{
      if(focusNearBusy.current)return;
      if(cancelled||!fastBuiltinReady||fixturesRef.current.length>2||loadedImportedRoots.length!==importRequests.length){setFocusNearStatus('fallback');return;}
      const far=loadedImportedRoots.find(item=>item.userData.selectableId===id),req=importRequests.find(item=>item.fixture.id===id);
      if(!far||!req){setFocusNearStatus('fallback');return;}
      const specification=FOCUSED_NATIVE_NEAR_SPECS.find(s=>s.presetId===far.userData.importedAssetVerifiedPresetId);
      const asset=specification&&builtinAssetForPreset(specification.presetId,specification.lod,specification.revision);
      const selected=fixturesRef.current.find(f=>f.id===id);
      const basket=specification?.presetId==='yamato-sl20-red-darkgray-folded';
      const twinSink=specification?.presetId==='maruzen-bs2-126n';
      const lateral=specification?.presetId==='storeexpress-lateral-showcase-90-180';
      const support=basket&&selected?loadedImportedRoots.find(item=>item.userData.selectableId===selected.supportFixtureId&&item.userData.importedAssetVerifiedPresetId==='tanico-tre-wt180nb'&&item.userData.importedAssetVerifiedLod==='far'&&item.parent===root):undefined;
      if(!asset||!specification||!selected||far.parent!==root||far.userData.importedAssetVerifiedLod!=='far'
        ||(basket?fixturesRef.current.length!==2||loadedImportedRoots.length!==2||!support||!hasGroundedGeometricSupport(selected,fixturesRef.current):loadedImportedRoots.length!==1)
        ||((specification.presetId==='yamato-pvn901ec100'||twinSink||lateral)&&fixturesRef.current.length!==1)
        ||(twinSink&&(far.userData.importedAssetVerifiedSha256!=='8d417d22f12210b00eff5849e624067d7cd4b2086eb53f04c0799d62398c8f93'||knownMeasuredSanitaryProxy(selected,fixturesRef.current)!=='sink-double-no-backguard'))
        ||(lateral&&(far.userData.importedAssetVerifiedSha256!=='fd29178ca5d6b6cbb49d4363375e89c862f873f4c17e0d0e56bb27d8ae7aaf89'||knownMeasuredSanitaryProxy(selected,fixturesRef.current)!=='lateral-glass-showcase-closed'))
        ||!canStageFocusedScaleNear(loadedImportedRoots.length,loadedImportedRoots.reduce((n,m)=>n+Number(m.userData.fastBuiltinBytes),0),loadedImportedRoots.reduce((n,m)=>n+Number(m.userData.fastBuiltinRenderTriangles),0),loadedImportedRoots.reduce((n,m)=>n+Number(m.userData.fastBuiltinDraws),0),specification.presetId)){setFocusNearStatus('fallback');return;}
      const snapshot=():CameraViewFrame|null=>{
        const camera=cameraRef.current,controls=controlsRef.current,renderer=rendererRef.current;
        const f=fixturesRef.current.find(f=>f.id===id),s=focusViewSelectionRef.current;
        if(!camera||!controls||!renderer||!canvas||!f||s?.type!=='fixture'||s.id!==id||activeLevelIdRef.current!==f.levelId||interactionModeRef.current!=='viewing'||overviewLockRef.current||cameraPresetRef.current==='walk'||modelRootRef.current!==root||pendingQualityFrameRef.current)return null;
        const bounds=measuredFixtureFocusBounds(f,projectRef.current,levels,fixturesRef.current,ceilingsRef.current);
        if(!bounds)return null;
        return selectedCameraViewFrame(camera,controls.target,bounds,{cameraGeneration:root.id,cameraId:camera.uuid,selectionId:id,levelId:f.levelId,qualityKey:qualityStateKeyRef.current,boundsKey:JSON.stringify([far.uuid,...bounds.min.toArray(),...bounds.max.toArray()]),viewportWidth:canvas.clientWidth,viewportHeight:canvas.clientHeight,pixelRatio:renderer.getPixelRatio()},focusViewFrameSerialRef.current,focusViewGestureRef.current);
      };
      const audit=(stage:string,frame:CameraViewFrame|null,reason?:string)=>{
        if(!lateral||!canvas)return;
        const history=JSON.parse(canvas.dataset.focusViewAudit??'[]') as unknown[];
        history.push({stage,epoch:focusEpoch,root:root.uuid,selectedRoot:far.uuid,frame,zoom:cameraRef.current?.zoom,reason:reason??canvas.dataset.cameraFrameReason,programs:rendererRef.current?.info.programs?.length,textures:rendererRef.current?.info.memory.textures});
        canvas.dataset.focusViewAudit=JSON.stringify(history.slice(-48));
        if(reason)canvas.dataset.focusViewReason=reason;
      };
      const rejectView=(reason:string,frame:CameraViewFrame|null)=>{
        audit('reject',frame,reason);setFocusViewReason(reason);setFocusNearStatus('fallback');
      };
      const clickFrame=lateral?snapshot():null;
      if(lateral){
        setFocusViewReason('');
        audit('click',clickFrame);
        if(!clickFrame||clickFrame.gestureActive||!isSafeSelectedNdc(clickFrame.projectedExtents)){
          rejectView(!clickFrame?'missing-frame':clickFrame.gestureActive?'gesture-active':'unsafe-current-view',clickFrame);return;
        }
      }
      const epoch=++focusEpoch;
      let viewToken:CameraViewToken|null=null;
      focusNearBusy.current=true;setFocusNearPending(true);setFocusNearStatus('loading');
      const current=()=>!cancelled&&epoch===focusEpoch&&modelRootRef.current===root&&far.parent===root&&(!basket||(support?.parent===root&&hasGroundedGeometricSupport(selected,fixturesRef.current)))&&(!twinSink||fixturesRef.current.length===1)&&!overviewLockRef.current&&(!lateral?canvas?.dataset.selectionFitFixtureId===id:!!viewToken&&validViewToken())&&!pendingQualityFrameRef.current&&qualityStateKeyRef.current===qualityStateKey;
      const validViewToken=()=>{
        const frame=snapshot(),reason=viewToken&&frame?validateCameraViewToken(viewToken,frame):'missing-frame';
        if(reason){rejectView(reason,frame);return false;}return true;
      };
      const settleView=()=>new Promise<CameraViewToken|null>(resolve=>{
        if(!clickFrame){resolve(null);return;}
        const frames:CameraViewFrame[]=[];
        let done=false;
        const finish=(token:CameraViewToken|null)=>{if(done)return;done=true;if(focusViewProbeRef.current===probe){focusViewProbeRef.current=null;focusViewProbeCancelRef.current=null;}window.clearTimeout(timeout);resolve(token);};
        const probe=()=>{
          const frame=snapshot();
          if(epoch!==focusEpoch||cancelled||!frame){finish(null);return;}
          frames.push(frame);
          if(frames.length<3){invalidateRef.current();return;}
          const decision=decideCameraViewRequest('inspect-near',frames,id);
          if(decision.kind==='preserve'){
            // The click itself must represent the rendered pose; don't silently settle to a new angle.
            const reason=validateCameraViewToken(decision.token,{...clickFrame,renderSerial:decision.token.frameSerial});
            if(!reason){audit('settled',frame);finish(decision.token);return;}
            rejectView(reason,frame);
          }else rejectView(decision.kind==='reject'?decision.reason:'not-settled',frame);
          finish(null);
        };
        const timeout=window.setTimeout(()=>{if(epoch===focusEpoch)rejectView('not-settled',snapshot());finish(null);},5000);
        focusViewProbeRef.current=probe;focusViewProbeCancelRef.current=()=>finish(null);invalidateRef.current();
      });
      void (async()=>{
        let source:THREE.Group|undefined,near:THREE.Group|undefined;
        try{
          if(lateral){viewToken=await settleView();if(!viewToken||!current())return;}
          const blob=await getAssetBlob(asset.storageKey);if(!blob||!current())return;
          source=await parseImportedGltfBuffer(await blob.arrayBuffer());if(!current())return;
          const verified=verifiedNativeScenes.get(source);
          if(verified?.sha256!==specification.sha)throw Error('focus near identity');
          const fixture=fixturesRef.current.find(f=>f.id===id);if(!fixture||knownMeasuredSanitaryProxy(fixture,fixturesRef.current)!==specification.shape)return;
          near=createImportedFixtureRoot(source,fixture,req.type,asset,projectRef.current,levels,fixturesRef.current,ceilingsRef.current,rendererRef.current?.capabilities.getMaxAnisotropy()??1,walls,openings);
          prepareFastBuiltinPreview(near,true,true);
          const renderer=rendererRef.current,camera=cameraRef.current,scene=sceneRef.current;if(!renderer||!camera||!scene)return;
          await renderer.compileAsync(near,camera,scene);if(!current())return;
          if(lateral)audit('pre-swap',snapshot());
          promoted={far,near,source};near=undefined;source=undefined;
          unregisterLevelPresentationRoot(levelPresentationRef.current,far);root.remove(far);
          attachImportedFixtureRootDeterministically(root,promoted.near);applySectionBox(promoted.near,sectionBoxRef.current,projectRef.current);
          refreshLevelPresentation();const gl=renderer.getContext();renderer.render(scene,camera);
          if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR||renderer.info.render.calls<=0)throw Error('focus near WebGL proof');
          if(lateral){
            if(!validViewToken())throw Error('focus view changed during swap');
            audit('post-swap',snapshot());
            focusViewMonitorRef.current=()=>{if(!validViewToken()){clearFocus();setFocusNearStatus('fallback');}};
          }
          publishFocus(promoted.near,specification.lod);setFocusNearStatus('near');if(canvas)canvas.dataset.focusNativeFixtureId=id;
        }catch{if(epoch===focusEpoch&&!cancelled){clearFocus();setFocusNearStatus('fallback');}}finally{if(near)disposeObject(near);if(source)disposeObject(source,true);if(epoch===focusEpoch&&!cancelled&&!promoted)setFocusNearStatus('fallback');focusNearBusy.current=false;setFocusNearPending(false);}
      })();
    };
    const focusController={request:requestFocus,clear:clearFocus};
    focusNearRef.current=focusController;
    // Strict initial pilot: software, overview, one active level, no clipping/isolation, full 12-model budget only.
    // Existing hardware, Near, user-adjusted views, sections and small populations retain their exact path.
    const batchRenderer=rendererRef.current,batchCamera=cameraRef.current,batchScene=sceneRef.current;
    const batchEligible=fastBuiltinReady&&webglRendererClass==='software'&&importRequests.length===FAST_BUILTIN_PREVIEW_BUDGET.models
      &&levels.length===1&&!validationFocus&&!sectionBoxRef.current.enabled&&!viewIsolationRef.current
      &&cameraPresetRef.current==='iso'&&!cameraUserAdjustedRef.current&&canvas?.dataset.cameraFrameSafe==='true'
      &&!!batchRenderer&&!!batchCamera&&!!batchScene&&importRequests.every(({fixture})=>fixture.levelId===activeLevelIdRef.current);
    const runFastBatch=async()=>{
      if(!batchRenderer||!batchCamera||!batchScene||!canvas)throw Error('Native batch context unavailable');
      const position=batchCamera.position.clone(),quaternion=batchCamera.quaternion.clone(),projection=batchCamera.projectionMatrix.elements.slice();
      const batchFixtures=fixturesRef.current,batchLevel=activeLevelIdRef.current;
      const valid=()=>!cancelled&&modelRootRef.current===root&&rendererRef.current===batchRenderer&&cameraRef.current===batchCamera&&sceneRef.current===batchScene
        &&!pendingQualityFrameRef.current&&qualityStateKeyRef.current===qualityStateKey&&!sectionBoxRef.current.enabled&&!viewIsolationRef.current
        &&fixturesRef.current===batchFixtures&&activeLevelIdRef.current===batchLevel&&interactionModeRef.current==='viewing'
        &&cameraPresetRef.current==='iso'&&!cameraUserAdjustedRef.current&&batchCamera.position.distanceToSquared(position)<1e-12
        &&batchCamera.quaternion.angleTo(quaternion)<1e-5&&batchCamera.projectionMatrix.elements.every((v,i)=>Math.abs(v-projection[i])<1e-8);
      const touched=new Set<string>();let drawStarted=false;
      canvas.dataset.fastBuiltinBatchState='staging';
      const results=await stageAtomicNativePreview(importRequests,request=>loadImport(request,true),valid,staged=>{
        const costs=staged.map(item=>({id:String(item.userData.selectableId),draws:Number(item.userData.fastBuiltinDraws),triangles:Number(item.userData.fastBuiltinRenderTriangles),bytes:Number(item.userData.fastBuiltinBytes)}));
        if(!validateNativeBatchPlan(costs,importRequests.map(({fixture})=>fixture.id),FAST_BUILTIN_PREVIEW_BUDGET))throw Error('Native batch identity or budget');
        const expectedDraws=costs.reduce((n,item)=>n+item.draws,0);
        const context=batchRenderer.getContext(),start=performance.now();
        if(context.isContextLost())throw Error('Native batch context lost before proof');
        const pre=context.getError(),preMs=performance.now()-start;
        canvas.dataset.fastBuiltinBatchProof=JSON.stringify({roots:staged.length,expectedNativeDraws:expectedDraws,preGlError:pre,preMs});
        if(pre!==context.NO_ERROR)throw Error('Native batch pre-existing WebGL error');
        if(!valid())throw Error('Native batch stale prior attachment');
        const expected=new Map<string,number>(),observed=new Map<string,number>(),observedDraws=new Map<string,number>();
        const hooks:Array<{mesh:THREE.Mesh;before:THREE.Mesh['onBeforeRender'];after:THREE.Mesh['onAfterRender']}>=[];let post=-1,lost=false,renderMs=0,postMs=0;
        try {
          for(const item of staged){
            touched.add(String(item.userData.selectableId));attachImportedFixtureRootDeterministically(root,item);
            applySectionBox(item,sectionBoxRef.current,projectRef.current);
            if(!setProceduralFixtureProxyVisibility(root,String(item.userData.selectableId),false))throw Error('Native batch proxy unavailable');
            item.traverse(o=>{
              if(!(o instanceof THREE.Mesh))return;
              if(Array.isArray(o.material)||expected.has(o.uuid))throw Error('Native batch nonexclusive mesh');
              const m=o.material,draws=m.transparent&&m.side===THREE.DoubleSide&&!m.forceSinglePass?2:1;
              expected.set(o.uuid,draws);
              const before=o.onBeforeRender,after=o.onAfterRender;hooks.push({mesh:o,before,after});
              let callsBefore:number|undefined;
              o.onBeforeRender=(...args:Parameters<THREE.Mesh['onBeforeRender']>)=>{
                before.apply(o,args);
                if(args[0]===batchRenderer&&args[1]===batchScene&&args[2]===batchCamera)callsBefore=batchRenderer.info.render.calls;
              };
              o.onAfterRender=(...args:Parameters<THREE.Mesh['onAfterRender']>)=>{
                if(args[0]===batchRenderer&&args[1]===batchScene&&args[2]===batchCamera&&callsBefore!==undefined){
                  observed.set(o.uuid,(observed.get(o.uuid)??0)+1);
                  observedDraws.set(o.uuid,(observedDraws.get(o.uuid)??0)+batchRenderer.info.render.calls-callsBefore);
                  callsBefore=undefined;
                }
                after.apply(o,args);
              };
            });
          }
          refreshLevelPresentation();
          if(!valid())throw Error('Native batch stale prior proof');
          const renderStart=performance.now();drawStarted=true;
          batchRenderer.render(batchScene,batchCamera);renderMs=performance.now()-renderStart;
          const postStart=performance.now();post=context.getError();lost=context.isContextLost();postMs=performance.now()-postStart;
          canvas.dataset.fastBuiltinBatchProof=JSON.stringify({roots:staged.length,expectedMeshes:expected.size,observedMeshes:observed.size,expectedNativeDraws:expectedDraws,observedNativeDraws:[...observedDraws.values()].reduce((a,b)=>a+b,0),sceneCalls:batchRenderer.info.render.calls,preGlError:pre,postGlError:post,contextLost:lost,preMs,renderMs,postMs});
          if(!valid()||!verifyNativeBatchEvidence(expected,observed,observedDraws,expectedDraws,batchRenderer.info.render.calls,pre,post,lost))throw Error('Native batch exact WebGL or per-mesh proof failed');
        } finally {for(const {mesh,before,after}of hooks){mesh.onBeforeRender=before;mesh.onAfterRender=after;}}
        loadedImportedRoots.push(...staged);
        canvas.dataset.fastBuiltinProofWebglError=String(post);canvas.dataset.fastBuiltinProofContextLost=String(lost);
        canvas.dataset.fastBuiltinProofRenderMs=(renderMs+postMs).toFixed(1);
        canvas.dataset.fastBuiltinBatchState='committed';publishFastNativeRoots(batchRenderer);
      },staged=>{
        for(const item of staged){
          unregisterLevelPresentationRoot(levelPresentationRef.current,item);
          if(item.parent===root)root.remove(item);
          disposeObject(item);
        }
        if(modelRootRef.current===root&&!cancelled){
          for(const id of touched)setProceduralFixtureProxyVisibility(root,id,true);
          if(touched.size){updateRetainedFixtureTransforms(root,fixturesRef.current,projectRef.current,levels,ceilingsRef.current);refreshLevelPresentation();}
          if(loadedImportedRoots.length){loadedImportedRoots.length=0;publishFastNativeRoots(batchRenderer);}
          delete canvas.dataset.fastBuiltinVariant;delete canvas.dataset.fastBuiltinProofWebglError;
          delete canvas.dataset.fastBuiltinProofContextLost;delete canvas.dataset.fastBuiltinProofRenderMs;
          canvas.dataset.fastBuiltinBatchState='rolled-back';
          if(drawStarted&&!batchRenderer.getContext().isContextLost())batchRenderer.render(batchScene,batchCamera);
        }
      });
      if(!cancelled&&modelRootRef.current===root){const failed=results.find(r=>r.status==='rejected');if(failed?.status==='rejected')canvas.dataset.fastBuiltinBatchFailureReason=String(failed.reason);}
      return results;
    };
    const work = (fastBuiltinReady
      ? (batchEligible?runFastBatch():settleFastBuiltinPreviews(importRequests, async request=>{await loadImport(request)}, () => cancelled))
      : Promise.allSettled(importRequests.map(request=>loadImport(request)))).then((results) => {
      if (cancelled) return;
      const failed = results.filter((result) => result.status === 'rejected').length;
      if (fastBuiltinReady) { if (canvas) canvas.dataset.fastBuiltinFailedCount = String(failed); if(failed>0)setFastBuiltinFailureFeedback({plan:fastPlan,generation:fastBuiltinRefresh,count:failed}); return; }
      if (failed > 0) throw new Error(`${failed} GLB fixture asset(s) could not be decoded.`);
    });
    const cancelReadiness = fastBuiltinReady ? () => undefined : sceneReadiness.track(work, { onCancel: () => { cancelled = true; } });
    return () => {
      clearFocus();if(focusNearRef.current===focusController)focusNearRef.current=null;
      cancelled = true;
      cancelReadiness();
      loadedImportedRoots.forEach((importedRoot) => {
        unregisterLevelPresentationRoot(levelPresentationRef.current, importedRoot);
        if (importedRoot.parent === root) root.remove(importedRoot);
        disposeObject(importedRoot);
      });
      if (modelRootRef.current === root) {
        resetProceduralFixtureProxyVisibility(root);
        if (fastBuiltinReady) updateRetainedFixtureTransforms(root, fixturesRef.current, projectRef.current, levels, ceilingsRef.current);
      }
    };
  }, [assets, fixtureTypes, fixtureGeometrySignature, allocatedSceneViewSettings.layers.fixtures, levels, ceilings, sceneReadiness, allocatedSceneRenderingPolicy, fastBuiltinReady, fastBuiltinRefresh, fastPlan, walls, openings, wallImportHostSignature, xfxImportHostSignature, qt300ImportSupportSignature, qt30hImportSupportSignature]);

  useEffect(() => {
    const root = modelRootRef.current;
    const renderer = rendererRef.current;
    if (!root || !renderer) return;
    if (!shouldCreateRenderingResource(allocatedSceneRenderingPolicy, { kind: 'pbr-map', importance: 'enhancement' })) return;
    let cancelled = false;
    const assignedTextures: THREE.Texture[] = [];
    const loadedSources: THREE.Texture[] = [];
    const materialTargets = collectAuthoredMaterialTargets(root, materials, levelPresentationRef.current);
    const refreshLevelPresentation = () => {
      const helperRoot = helperRootRef.current;
      if (!helperRoot || cancelled) return;
      applyLevelPresentation(root, helperRoot, activeLevelIdRef.current, levelDisplayModeRef.current, levelPresentationRef.current, true);
      invalidateRef.current();
    };
    if (materialTargets.length === 0) return;
    const loader = new THREE.TextureLoader();
    const sourcePromises = new Map<string, Promise<THREE.Texture | null>>();
    let textureFailures = 0;
    const loadSource = (assetId: string, colorSpace: THREE.ColorSpace) => {
      const key = `${assetId}:${colorSpace}`;
      const existing = sourcePromises.get(key);
      if (existing) return existing;
      const promise = (async () => {
        const asset = assets.find((item) => item.id === assetId && item.mimeType.startsWith('image/'));
        if (!asset) throw new Error(`Texture asset is unavailable: ${assetId}`);
        const blob = await getAssetBlob(asset.storageKey);
        if (!blob) throw new Error(`Texture blob is unavailable: ${assetId}`);
        if (cancelled) return null;
        const objectUrl = URL.createObjectURL(blob);
        try {
          const texture = await loader.loadAsync(objectUrl);
          texture.colorSpace = colorSpace;
          texture.wrapS = THREE.RepeatWrapping;
          texture.wrapT = THREE.RepeatWrapping;
          texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          texture.needsUpdate = true;
          loadedSources.push(texture);
          return texture;
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
      })().catch(() => {
        if (!cancelled) textureFailures += 1;
        return null;
      });
      sourcePromises.set(key, promise);
      return promise;
    };
    const work = Promise.all(materialTargets.map(async ({ material, definition, repeat, offset }) => {
      const [colorSource, normalSource] = await Promise.all([
        definition.baseColorAssetId ? loadSource(definition.baseColorAssetId, THREE.SRGBColorSpace) : Promise.resolve(null),
        definition.normalAssetId ? loadSource(definition.normalAssetId, THREE.NoColorSpace) : Promise.resolve(null),
      ]);
      if (cancelled) return;
      if (colorSource) {
        const map = colorSource.clone();
        map.repeat.copy(repeat);
        map.offset.copy(offset);
        map.needsUpdate = true;
        assignedTextures.push(map);
        material.map = map;
      }
      if (normalSource) {
        const normalMap = normalSource.clone();
        normalMap.repeat.copy(repeat);
        normalMap.offset.copy(offset);
        normalMap.needsUpdate = true;
        assignedTextures.push(normalMap);
        material.normalMap = normalMap;
        material.normalScale.set(0.72, 0.72);
      }
      material.needsUpdate = true;
    })).then(() => {
      loadedSources.forEach((texture) => texture.dispose());
      if (cancelled) return;
      invalidateGhostMaterials(levelPresentationRef.current, new Set(materialTargets.map(({ material }) => material)));
      refreshLevelPresentation();
      if (textureFailures > 0) throw new Error(`${textureFailures} texture asset(s) could not be decoded.`);
    });
    const cancelReadiness = sceneReadiness.track(work, { onCancel: () => { cancelled = true; } });
    return () => {
      cancelled = true;
      cancelReadiness();
      loadedSources.forEach((texture) => texture.dispose());
      assignedTextures.forEach((texture) => texture.dispose());
    };
  }, [assets, materials, allocatedStructuralSignature, sceneReadiness, allocatedSceneRenderingPolicy]);

  useEffect(() => {
    if (effectiveViewSettings.template !== 'walkthrough') return;
    cameraUserAdjustedRef.current = false;
    cameraPresetRef.current = 'walk';
    setCameraPresetState('walk');
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (camera && controls) setCamera(camera, controls, activeProject, 'walk');
    invalidateRef.current();
  }, [effectiveViewSettings.template, activeProject]);

  useEffect(() => {
    if (cameraPreset !== 'walk') return;
    const canvas = rendererRef.current?.domElement;
    if (!canvas) return;
    const pressed = new Set<string>();
    let movementFrame: number | null = null;
    let previousTime = performance.now();
    const movementKeys = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);
    const hasMovementInput = () => [...pressed].some((key) => movementKeys.has(key));
    const move = (time: number) => {
      movementFrame = null;
      const deltaSeconds = Math.min(0.05, Math.max(0, (time - previousTime) / 1000));
      previousTime = time;
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (camera && controls && hasMovementInput()) {
        const forward = new THREE.Vector3();
        camera.getWorldDirection(forward);
        forward.y = 0;
        if (forward.lengthSq() > 0.00001) forward.normalize();
        const right = new THREE.Vector3(-forward.z, 0, forward.x);
        const movement = new THREE.Vector3();
        if (pressed.has('w') || pressed.has('arrowup')) movement.add(forward);
        if (pressed.has('s') || pressed.has('arrowdown')) movement.sub(forward);
        if (pressed.has('d') || pressed.has('arrowright')) movement.add(right);
        if (pressed.has('a') || pressed.has('arrowleft')) movement.sub(right);
        if (movement.lengthSq() > 0.00001) {
          movement.normalize().multiplyScalar((pressed.has('shift') ? 3.1 : 1.7) * deltaSeconds);
          const start = projectFromScenePoint(camera.position, activeProject);
          const resolved = resolveWalkMovement(
            start,
            { x: movement.x, y: movement.z },
            0.28,
            activeProject,
            fixtures.filter((fixture) => fixture.levelId === activeLevelId),
            obstacles.filter((obstacle) => obstacle.levelId === activeLevelId),
            walls.filter((wall) => wall.levelId === activeLevelId),
            openings.filter((opening) => walls.some((wall) => wall.levelId === activeLevelId && wall.id === opening.hostWallId)),
          );
          const appliedX = resolved.x - start.x;
          const appliedZ = resolved.y - start.y;
          camera.position.x += appliedX;
          camera.position.z += appliedZ;
          controls.target.x += appliedX;
          controls.target.z += appliedZ;
          cameraUserAdjustedRef.current = true;
          controls.update();
          invalidateRef.current();
        }
      }
      if (hasMovementInput()) movementFrame = requestAnimationFrame(move);
    };
    const keydown = (event: KeyboardEvent) => {
      if (event.target !== canvas || document.activeElement !== canvas) return;
      const key = event.key.toLowerCase();
      if (!movementKeys.has(key) && key !== 'shift') return;
      event.preventDefault();
      event.stopPropagation();
      pressed.add(key);
      if (movementFrame === null) {
        previousTime = performance.now();
        movementFrame = requestAnimationFrame(move);
      }
    };
    const keyup = (event: KeyboardEvent) => pressed.delete(event.key.toLowerCase());
    const clearPressed = () => pressed.clear();
    canvas.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', clearPressed);
    canvas.addEventListener('blur', clearPressed);
    return () => {
      canvas.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', clearPressed);
      canvas.removeEventListener('blur', clearPressed);
      if (movementFrame !== null) cancelAnimationFrame(movementFrame);
    };
  }, [cameraPreset, fixtures, obstacles, walls, openings, activeProject, activeLevelId]);

  useEffect(() => {
    const selectionRoot = selectionRootRef.current;
    if (!selectionRoot) return;
    const selectionIsActive = selection
      && selectionLevelId3D(selection, zones, fixtures, obstacles, walls, openings, ceilings) === activeLevelId
      && keyboardSelections.some((candidate) => candidate.type === selection.type && candidate.id === selection.id);
    const selectedFixtureId = selectionIsActive && selection?.type === 'fixture' ? selection.id : undefined;
    if (modelRootRef.current) updateFixtureSelectionSurfaceCues(modelRootRef.current, selectedFixtureId);
    clearGroup(selectionRoot);
    selectionRoot.userData = {};
    selectionRoot.position.y = activeProject.floorElevation ?? 0;
    invalidateRef.current();
    if (selection && selectionIsActive && selection.type === 'fixture') {
      const fixture = fixtures.find((item) => item.id === selection.id);
      if (fixture) addFixtureSelectionOverlay(selectionRoot, fixture, fixtures, ceilings, activeProject, transformMode, readOnly);
    } else if (selection && selectionIsActive) {
      addArchitecturalSelectionOverlay(selectionRoot, selection, zones, obstacles, walls, openings, ceilings, activeProject, readOnly);
    }
    if (validationFocus?.levelId === activeLevelId) {
      addValidationFocusOverlay3D(
        selectionRoot,
        validationFocus,
        activeLevelId,
        levels,
        verticalConnections,
        zones,
        fixtures,
        obstacles,
        walls,
        openings,
        ceilings,
        activeProject,
      );
    }
    invalidateRef.current();
  }, [selection, validationFocus, zones, fixtures, obstacles, walls, openings, ceilings, activeProject, activeLevelId, levels, verticalConnections, transformMode, readOnly, keyboardSelections]);

  // Presentation only. Keep the selected fixture, camera and picking unchanged.
  useEffect(()=>{setHideViewingSelection(false);},[interactionMode,selection?.type,selection?.id,activeLevelId,validationFocus]);
  useEffect(()=>{
    if(selectionRootRef.current)selectionRootRef.current.visible=!viewingSelectionHidden;
    if(rendererRef.current)rendererRef.current.domElement.dataset.viewingSelectionFrameHidden=String(viewingSelectionHidden);
    invalidateRef.current();
  },[viewingSelectionHidden]);

  useImperativeHandle(ref, () => ({
    exportGlb: () => sceneReadiness.runWhenReady(async () => {
      const viewportRoot = modelRootRef.current;
      if (!viewportRoot) throw new Error('3D model is not ready.');
      let cancelExportAssetWait: () => void = () => undefined;
      const cancelSignal = new Promise<void>((resolve) => { cancelExportAssetWait = resolve; });
      const buildWork = createDetailedExportScene({
        project,
        levels,
        verticalConnections,
        activeLevelId,
        zones,
        fixtures,
        fixtureTypes,
        obstacles,
        walls,
        openings,
        ceilings,
        materials,
        assets,
        viewSettings,
        maxAnisotropy: rendererRef.current?.capabilities.getMaxAnisotropy() ?? 1,
        sourceRoot: viewportRoot,
        sourcePresentationState: levelPresentationRef.current,
        loadGltfScene: (asset) => getCachedGltfScene(gltfCacheRef.current, asset),
        cancelSignal,
      });
      sceneReadiness.track(
        buildWork.then((scene) => {
          if (!scene.cancelled && scene.failedImports > 0) throw new Error(`${scene.failedImports} export GLB asset(s) could not be decoded.`);
        }),
        { onCancel: cancelExportAssetWait },
      );
      let detailed: DetailedExportScene | undefined;
      try {
        detailed = await buildWork;
        const staging = createGlbExportStaging(detailed.root, createLevelPresentationState(), {
          generator: 'floorplan v3.0',
          units: 'meters',
          projectName: project.name,
          storeType: project.storeType,
          exportQuality: 'detailed',
          importedFixtureCount: detailed.importedCount,
        });
        return await exportGlbFromStaging(staging);
      } finally {
        detailed?.dispose();
      }
    }),
    capturePng: () => sceneReadiness.runWhenReady(async () => {
      const renderer = rendererRef.current;
      const scene = sceneRef.current;
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      const modelRoot = modelRootRef.current;
      if (!renderer || !scene || !camera || !modelRoot) throw new Error('3D view is not ready.');
      controls?.update();
      const previousSize = renderer.getSize(new THREE.Vector2());
      const previousPixelRatio = renderer.getPixelRatio();
      const exportWidth = 1600;
      const exportHeight = 900;
      const captureCamera = cameraForSceneCapture(
        camera,
        exportWidth / exportHeight,
        projectRef.current,
        cameraPresetRef.current,
        collectRenderableBounds(modelRootRef.current, projectRef.current),
      );
      const renderState = inspectModelRenderState(modelRoot, captureCamera, projectRef.current);
      renderer.domElement.dataset.visibleRenderables = String(renderState.visibleRenderableCount);
      renderer.domElement.dataset.visibleRenderableProfile = JSON.stringify(renderState.visibleRenderableProfile);
      renderer.domElement.dataset.visibleTriangleProfile = JSON.stringify(renderState.visibleTriangleProfile);
      if (renderState.visibleRenderableCount === 0) throw new Error('3D PNG capture has no visible model geometry.');
      if (cameraPresetRef.current !== 'walk' && !renderState.cameraContainsBounds) throw new Error('3D PNG capture camera does not contain the visible model.');
      const restoreVisualizationStaging = hideVisualizationStagingForArtifact(scene);
      try {
        renderer.setPixelRatio(1);
        renderer.setSize(exportWidth, exportHeight, false);
        updateArchitecturalCutaway(cutawayTargetsRef.current, captureCamera, cameraPresetRef.current, controls?.target);
        renderer.render(scene, captureCamera);
        return await new Promise<Blob>((resolve, reject) => {
          renderer.domElement.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('3D PNG encode failed'))), 'image/png');
        });
      } finally {
        restoreVisualizationStaging();
        if (rendererRef.current === renderer && sceneRef.current === scene) {
          renderer.setPixelRatio(previousPixelRatio);
          renderer.setSize(Math.max(1, previousSize.x), Math.max(1, previousSize.y), false);
          updateArchitecturalCutaway(cutawayTargetsRef.current, camera, cameraPresetRef.current, controls?.target, frontWallCutawayRef.current);
          renderer.render(scene, camera);
          restoreLiveCameraFramingTelemetry(
            renderer.domElement,
            camera,
            collectRenderableBounds(modelRootRef.current ?? modelRoot, projectRef.current),
            cameraUserAdjustedRef.current,
          );
          invalidateRef.current();
        }
      }
    }),
    resetCamera: () => {
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      cameraUserAdjustedRef.current = false;
      cameraPresetRef.current = 'iso';
      setCameraPresetState('iso');
      if (camera && controls) setCamera(camera, controls, projectRef.current, 'iso', collectRenderableBounds(modelRootRef.current, projectRef.current), 'home');
      invalidateRef.current();
    },
    setCameraPreset: (preset) => {
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      cameraUserAdjustedRef.current = false;
      cameraPresetRef.current = preset;
      setCameraPresetState(preset);
      if (camera && controls) setCamera(camera, controls, projectRef.current, preset, collectRenderableBounds(modelRootRef.current, projectRef.current), 'preset');
      invalidateRef.current();
    },
  }), [sceneReadiness, project, levels, verticalConnections, activeLevelId, zones, fixtures, fixtureTypes, obstacles, walls, openings, ceilings, materials, assets, viewSettings]);

  useEffect(() => {
    const memory = initialCameraMemoryRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    const container = containerRef.current;
    if (!memory || !camera || !controls || !container) return;
    if (effectiveViewSettings.template === 'walkthrough') {
      initialCameraMemoryRef.current = null;
      return;
    }
    cameraPresetRef.current = memory.preset;
    cameraUserAdjustedRef.current = memory.userAdjusted;
    setCameraPresetState(memory.preset);
    configureControlsForPreset(controls, memory.preset);
    const bounds = collectRenderableBounds(modelRootRef.current, projectRef.current);
    if (memory.userAdjusted) {
      camera.position.set(memory.position[0], memory.position[1], memory.position[2]);
      camera.quaternion.set(memory.quaternion[0], memory.quaternion[1], memory.quaternion[2], memory.quaternion[3]);
      camera.zoom = Math.max(0.01, memory.zoom);
      if (camera instanceof THREE.PerspectiveCamera) {
        if (memory.viewOffset) camera.setViewOffset(...memory.viewOffset);
        else camera.clearViewOffset();
      }
      configureCameraProjectionPreservingFraming(
        camera,
        projectRef.current,
        memory.preset,
        Math.max(0.1, container.clientWidth / Math.max(1, container.clientHeight)),
      );
      controls.target.set(memory.target[0], memory.target[1], memory.target[2]);
      configureCameraRangeForBounds(camera, controls, bounds);
      controls.update();
      recordLiveCameraFraming(camera, bounds, 'user-memory-preserved', true);
    } else {
      // Automatic camera positions are viewport-dependent. Preserve the preset, not stale pixels.
      setCamera(camera, controls, projectRef.current, memory.preset, bounds, 'automatic-memory-refit');
    }
    initialCameraMemoryRef.current = null;
    const canvas = rendererRef.current?.domElement;
    if (canvas) publishLiveCameraFraming(canvas, camera);
    invalidateRef.current();
  }, []);

  useEffect(() => {
    if (!validationFocus || validationFocus.levelId !== activeLevelId) return;
    if (validationCameraJumpRef.current === validationFocus) return;
    // A walkthrough camera owns eye height and collision-safe placement. Keep the
    // highlighted geometry visible without translating that camera to an entity centre.
    if (cameraPresetRef.current === 'walk' || effectiveViewSettings.template === 'walkthrough') return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const target = validationFocusWorldTarget3D(
      validationFocus,
      activeLevelId,
      levels,
      verticalConnections,
      zones,
      fixtures,
      obstacles,
      walls,
      openings,
      ceilings,
      activeProject,
    );
    if (!target) return;
    validationCameraJumpRef.current = validationFocus;
    const delta = target.clone().sub(controls.target);
    controls.target.copy(target);
    camera.position.add(delta);
    controls.update();
    cameraUserAdjustedRef.current = true;
    recordLiveCameraFraming(camera, collectRenderableBounds(modelRootRef.current, activeProject), 'validation-focus', true);
    invalidateRef.current();
  }, [activeLevelId, activeProject, ceilings, effectiveViewSettings.template, fixtures, levels, obstacles, openings, validationFocus, verticalConnections, walls, zones]);

  useEffect(() => {
    let cancelled = false;
    void sceneReadiness.runWhenReady(() => {
      if (cancelled || !rendererRef.current || !modelRootRef.current) return;
      onSceneReadyRef.current?.();
    });
    return () => { cancelled = true; };
  }, [sceneReadiness]);

  const focusableFixture=interactionMode==='viewing'&&!overviewLock&&cameraPreset!=='walk'&&viewSettings.layers.fixtures&&selection?.type==='fixture'
    ?fixtures.find(f=>f.id===selection.id&&f.levelId===activeLevelId):undefined;
  const focusedTwinSinkEligible=!!focusableFixture&&fixtures.length===1&&knownMeasuredSanitaryProxy(focusableFixture,fixtures)==='sink-double-no-backguard';
  const focusedLateralEligible=!!focusableFixture&&fixtures.length===1&&knownMeasuredSanitaryProxy(focusableFixture,fixtures)==='lateral-glass-showcase-closed';
  useEffect(()=>{
    const canvas=rendererRef.current?.domElement;
    if(canvas&&canvas.dataset.selectionFitFixtureId&&canvas.dataset.selectionFitFixtureId!==focusableFixture?.id){
      delete canvas.dataset.selectionFitFixtureId;delete canvas.dataset.selectionFitContainsBounds;delete canvas.dataset.selectionFitDirection;
    }
    focusNearRef.current?.clear();setFocusViewReason('');
  },[focusableFixture?.id]);
  const focusSelectedFixture=(front=false)=>{
    focusNearRef.current?.clear();
    const camera=cameraRef.current,controls=controlsRef.current;
    if(!camera||!controls||!focusableFixture)return;
    const bounds=measuredFixtureFocusBounds(focusableFixture,project,levels,fixtures,ceilings);
    if(!bounds)return;
    const fit=fitCameraForBounds(camera,activeProject,front?'front':cameraPreset,bounds,undefined,front?fixtureFrontFocusDirection(focusableFixture.rotation):undefined);
    controls.target.copy(fit.target);controls.maxDistance=fit.maxDistance;controls.update();
    cameraUserAdjustedRef.current=true;
    const canvas=rendererRef.current?.domElement;
    if(canvas){canvas.dataset.selectionFitFixtureId=focusableFixture.id;canvas.dataset.selectionFitDirection=front?'authored-front':'global-preset';canvas.dataset.selectionFitContainsBounds=String(inspectCameraBoundsFraming(camera,bounds).safeContainsBounds);}
    recordLiveCameraFraming(camera,collectRenderableBounds(modelRootRef.current,activeProject),'selected-fixture-fit',true);
    if(canvas)publishLiveCameraFraming(canvas,camera);
    invalidateRef.current();
  };

  const fitLateralCurrentAngle=()=>{
    if(!focusedLateralEligible||!focusableFixture)return;
    focusNearRef.current?.clear();setFocusViewReason('');
    const camera=cameraRef.current,controls=controlsRef.current,renderer=rendererRef.current;
    if(!camera||!controls||!renderer)return;
    const bounds=measuredFixtureFocusBounds(focusableFixture,project,levels,fixtures,ceilings);
    if(!bounds)return;
    const frame=selectedCameraViewFrame(camera,controls.target,bounds,{cameraGeneration:modelRootRef.current?.id??0,cameraId:camera.uuid,selectionId:focusableFixture.id,levelId:focusableFixture.levelId,qualityKey:qualityStateKey,boundsKey:bounds.min.toArray().concat(bounds.max.toArray()).join(','),viewportWidth:renderer.domElement.clientWidth,viewportHeight:renderer.domElement.clientHeight,pixelRatio:renderer.getPixelRatio()},focusViewFrameSerialRef.current,focusViewGestureRef.current);
    const decision=decideCameraViewRequest('explicit-fit-current-angle',[frame],focusableFixture.id);
    if(decision.kind!=='explicit-fit-current-angle')return;
    const target=bounds.getCenter(new THREE.Vector3()),direction=new THREE.Vector3(...decision.direction);
    // OrbitControls may retain an unapplied damping delta after a completed drag.
    // Flush only for this explicit operator command, restore the captured pose,
    // then fit from that exact direction. Normal orbit, Home and top are unchanged.
    const captured=camera.clone(),capturedTarget=controls.target.clone(),damping=controls.enableDamping;
    controls.enableDamping=false;
    try{
      controls.update();
      if(camera instanceof THREE.PerspectiveCamera&&captured instanceof THREE.PerspectiveCamera)camera.copy(captured);
      else if(camera instanceof THREE.OrthographicCamera&&captured instanceof THREE.OrthographicCamera)camera.copy(captured);
      controls.target.copy(capturedTarget);
      if(!fitSelectedBoundsCurrentAngle(camera,target,direction,bounds)){controls.update();return;}
      controls.target.copy(target);controls.maxDistance=cameraLimitsForBounds(bounds,camera.position).maxDistance;controls.update();
    }finally{controls.enableDamping=damping;}
    cameraUserAdjustedRef.current=true;recordLiveCameraFraming(camera,collectRenderableBounds(modelRootRef.current,activeProject),'selected-fixture-explicit-angle-fit',true);
    renderer.domElement.dataset.focusViewExplicitFit=JSON.stringify({direction:decision.direction,now:camera.position.clone().sub(controls.target).normalize().toArray(),safe:inspectCameraBoundsFraming(camera,bounds).safeContainsBounds});
    publishLiveCameraFraming(renderer.domElement,camera);invalidateRef.current();
  };
  const setPreset = (preset: CameraPreset) => {
    focusNearRef.current?.clear();
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    cameraUserAdjustedRef.current = false;
    cameraPresetRef.current = preset;
    if (camera && controls) setCamera(camera, controls, activeProject, preset, collectRenderableBounds(modelRootRef.current, activeProject), 'preset');
    setCameraPresetState(preset);
    invalidateRef.current();
  };

  useEffect(() => {
    const canvas = rendererRef.current?.domElement;
    if (!canvas) return undefined;
    const handleKeyboard = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const key = event.key.toLowerCase();
      const selectionDirection = key === 'n' || key === ']' ? 1 : key === 'p' || key === '[' ? -1 : 0;
      if (selectionDirection !== 0) {
        event.preventDefault();
        event.stopPropagation();
        selectRef.current(cycle3DSelection(keyboardSelections, selection, selectionDirection), event.shiftKey);
        return;
      }
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (!camera || !controls || cameraPreset === 'walk') return;
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        // OrbitControls owns focused-canvas panning; do not let App's entity-nudge shortcut also run.
        event.stopPropagation();
        return;
      }
      if (key === 'home') {
        focusNearRef.current?.clear();
        event.preventDefault();
        event.stopPropagation();
        cameraUserAdjustedRef.current = false;
        setCamera(camera, controls, activeProject, cameraPreset, collectRenderableBounds(modelRootRef.current, activeProject), 'home');
        invalidateRef.current();
        return;
      }
      const overviewPose=overviewLockRef.current?captureOverviewCameraPose(camera,controls.target):null;
      if (!apply3DKeyboardCameraCommand(camera, controls.target, event.key, controls.minDistance, controls.maxDistance)) return;
      focusNearRef.current?.clear();
      if(overviewPose)enforceOverviewCameraPose(camera,controls.target,collectRenderableBounds(modelRootRef.current,activeProject),overviewPose);
      event.preventDefault();
      event.stopPropagation();
      cameraUserAdjustedRef.current = true;
      controls.update();
      recordLiveCameraFraming(camera, collectRenderableBounds(modelRootRef.current, activeProject), 'keyboard-camera', true);
      invalidateRef.current();
    };
    canvas.addEventListener('keydown', handleKeyboard);
    return () => canvas.removeEventListener('keydown', handleKeyboard);
  }, [activeProject, cameraPreset, keyboardSelections, selection]);

  const queueRotationPreview = (id: string, rotation: number) => {
    if (readOnlyRef.current) return;
    pendingRotationRef.current = { id, rotation };
    if (rotationFrameRef.current !== null) return;
    rotationFrameRef.current = requestAnimationFrame(() => {
      rotationFrameRef.current = null;
      const pending = pendingRotationRef.current;
      pendingRotationRef.current = null;
      if (pending && !readOnlyRef.current) updateFixtureRef.current(pending.id, { rotation: pending.rotation });
    });
  };

  const releaseActivePointerCapture = () => {
    const activePointer = activePointerRef.current;
    activePointerRef.current = null;
    if (!activePointer) return;
    try {
      if (activePointer.element.hasPointerCapture(activePointer.pointerId)) activePointer.element.releasePointerCapture(activePointer.pointerId);
    } catch {
      // The browser may have already released capture after a cancel or focus loss.
    }
  };

  const finishDragSession = (commit = !readOnlyRef.current) => {
    const drag = dragRef.current;
    dragRef.current = null;
    clickStartRef.current = null;
    if (rotationFrameRef.current !== null) cancelAnimationFrame(rotationFrameRef.current);
    rotationFrameRef.current = null;
    pendingRotationRef.current = null;
    if (controlsRef.current) controlsRef.current.enabled = true;
    setDragging(false);
    releaseActivePointerCapture();
    if (!drag?.active) return false;
    if (!commit || !canContinue3DGesture(readOnlyRef.current, drag.active)) {
      invalidateRef.current();
      return true;
    }
    if (drag.mode === 'rotate') {
      endGestureRef.current({ fixtureId: drag.fixtureId, patch: { rotation: normalizeRotation(drag.currentRotation) } });
    } else {
      endGestureRef.current();
    }
    invalidateRef.current();
    return true;
  };
  finishDragRef.current = finishDragSession;

  useEffect(() => {
    const handleWindowBlur = () => { finishDragRef.current(); };
    window.addEventListener('blur', handleWindowBlur);
    return () => window.removeEventListener('blur', handleWindowBlur);
  }, []);

  useEffect(() => {
    if (readOnly) finishDragRef.current();
  }, [readOnly]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    rendererRef.current?.domElement.focus({ preventScroll: true });
    if (dragRef.current) finishDragSession();
    clickStartRef.current = { x: event.clientX, y: event.clientY };
    const hit = pickSelectionFromEvent(event, cameraRef.current, rendererRef.current, modelRootRef.current, activeLevelId, levelDisplayMode);
    const hitLevelId = selectionLevelId3D(hit, zones, fixtures, obstacles, walls, openings, ceilings);
    if (hit && hitLevelId && hitLevelId !== activeLevelId) {
      clickStartRef.current = null;
      dragRef.current = null;
      selectRef.current(hit);
      return;
    }
    // Shift-clickはpointerupで一度だけmulti-selectをtoggleする。pointerdownで単一選択へ
    // 置換すると同じ対象がpointerupで即解除されるため、drag開始も含めてここでは保留する。
    if (event.shiftKey) {
      dragRef.current = null;
      return;
    }
    if (readOnlyRef.current) {
      dragRef.current = null;
      return;
    }
    const point = floorPointFromEvent(event, cameraRef.current, rendererRef.current, projectRef.current);
    if (!hit || !point) {
      dragRef.current = null;
      return;
    }
    const editable = getEditableOrigin(hit, zonesRef.current, fixturesRef.current, obstaclesRef.current);
    if (!editable || !canStart3DGesture(readOnlyRef.current, editable.locked)) {
      dragRef.current = null;
      return;
    }
    selectRef.current(hit);
    if (transformMode === 'rotate') {
      if (hit.type !== 'fixture') {
        dragRef.current = null;
        return;
      }
      const fixture = fixturesRef.current.find((item) => item.id === hit.id);
      if (!fixture || fixture.locked) {
        dragRef.current = null;
        return;
      }
      dragRef.current = {
        mode: 'rotate',
        fixtureId: fixture.id,
        startClientX: event.clientX,
        startClientY: event.clientY,
        initialRotation: fixture.rotation,
        currentRotation: fixture.rotation,
        active: false,
      };
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture is best-effort; normal pointer events still work without it.
      }
      activePointerRef.current = { element: event.currentTarget, pointerId: event.pointerId };
      return;
    }
    dragRef.current = {
      mode: 'move',
      selection: hit,
      startClientX: event.clientX,
      startClientY: event.clientY,
      offsetX: point.x - editable.x,
      offsetY: point.y - editable.y,
      active: false,
    };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture is best-effort; normal pointer events still work without it.
    }
    activePointerRef.current = { element: event.currentTarget, pointerId: event.pointerId };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (readOnlyRef.current) {
      finishDragSession(false);
      return;
    }
    const moved = Math.hypot(event.clientX - drag.startClientX, event.clientY - drag.startClientY);
    if (!drag.active) {
      if (moved <= 4) return;
      drag.active = true;
      setDragging(true);
      controlsRef.current && (controlsRef.current.enabled = false);
      onBeginGesture();
    }
    if (drag.mode === 'rotate') {
      const delta = (event.clientX - drag.startClientX) - (event.clientY - drag.startClientY) * 0.35;
      const rotation = normalizeAngle(drag.initialRotation + delta * 0.72);
      drag.currentRotation = rotation;
      queueRotationPreview(drag.fixtureId, rotation);
      return;
    }
    const point = floorPointFromEvent(event, cameraRef.current, rendererRef.current, projectRef.current);
    if (!point) return;
    const rawX = point.x - drag.offsetX;
    const rawY = point.y - drag.offsetY;
    let nextX = snapPlanValue(rawX, snapRef.current.enabled, snapRef.current.step);
    let nextY = snapPlanValue(rawY, snapRef.current.enabled, snapRef.current.step);
    const activeZones = zonesRef.current.filter((item) => item.levelId === activeLevelId);
    const activeFixtures = fixturesRef.current.filter((item) => item.levelId === activeLevelId);
    const activeObstacles = obstaclesRef.current.filter((item) => item.levelId === activeLevelId);
    if (drag.selection.type === 'fixture' && snapRef.current.enabled) {
      const fixture = activeFixtures.find((item) => item.id === drag.selection.id);
      if (fixture) {
        const position = snapFixturePosition(
          fixture,
          rawX,
          rawY,
          projectRef.current,
          activeZones,
          activeFixtures,
          activeObstacles,
          snapRef.current.step,
        );
        nextX = position.x;
        nextY = position.y;
      }
    } else if (drag.selection.type === 'zone' && snapRef.current.enabled) {
      const zone = activeZones.find((item) => item.id === drag.selection.id);
      if (zone) {
        const position = snapRectPosition(zone, rawX, rawY, projectRef.current, activeZones, activeFixtures, activeObstacles, snapRef.current.step, { type: 'zone', id: zone.id });
        nextX = position.x;
        nextY = position.y;
      }
    } else if (drag.selection.type === 'obstacle' && snapRef.current.enabled) {
      const obstacle = activeObstacles.find((item) => item.id === drag.selection.id);
      if (obstacle) {
        const position = snapRectPosition(obstacle, rawX, rawY, projectRef.current, activeZones, activeFixtures, activeObstacles, snapRef.current.step, { type: 'obstacle', id: obstacle.id });
        nextX = position.x;
        nextY = position.y;
      }
    }
    if (drag.selection.type === 'zone') {
      onUpdateZone(drag.selection.id, { x: nextX, y: nextY });
    } else if (drag.selection.type === 'fixture') {
      onUpdateFixture(drag.selection.id, { x: nextX, y: nextY });
    } else {
      onUpdateObstacle(drag.selection.id, { x: nextX, y: nextY });
    }
  };

  const handleDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const hit = pickSelectionFromEvent(event, cameraRef.current, rendererRef.current, modelRootRef.current, activeLevelId, levelDisplayMode);
    if (!hit) return;
    event.preventDefault();
    dragRef.current = null;
    clickStartRef.current = null;
    if (controlsRef.current) controlsRef.current.enabled = true;
    setDragging(false);
    selectRef.current(hit);
    if (readOnlyRef.current) return;
    if (hit.type === 'fixture') {
      setTransformMode((mode) => (mode === 'rotate' && selection?.type === 'fixture' && selection.id === hit.id ? 'move' : 'rotate'));
    } else {
      setTransformMode('move');
    }
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const drag = dragRef.current;
    if (drag?.active) {
      finishDragSession();
      return;
    }
    dragRef.current = null;
    releaseActivePointerCapture();
    const start = clickStartRef.current;
    clickStartRef.current = null;
    if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 4) return;

    const hit = pickSelectionFromEvent(event, cameraRef.current, rendererRef.current, modelRootRef.current, activeLevelId, levelDisplayMode);
    selectRef.current(hit ?? null, event.shiftKey);
  };

  const handlePointerCancel = () => { finishDragSession(); };

  const handleLostPointerCapture = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current?.pointerId === event.pointerId && dragRef.current) finishDragSession();
  };

  const sceneReadinessLabel = describeSceneReadiness(sceneReadinessStatus);
  const unconfirmedDirectCeilingCount = useMemo(
    () => unconfirmedDirectCeilingReferenceIds(fixtures, levels, activeLevelId, ceilings).length,
    [fixtures, levels, activeLevelId, ceilings],
  );

  return (
    <div
      className="three-panel"
      aria-label="3D店舗プレビュー"
      aria-busy={qualitySwitchPending || sceneReadinessStatus.pending > 0}
      data-quality-state={qualitySwitchPhase}
    >
      <div
        ref={containerRef}
        className={`three-canvas mode-${transformMode}${dragging ? ' dragging' : ''}${readOnly ? ' read-only' : ''}`}
        aria-readonly={readOnly}
        style={readOnly ? { cursor: 'default' } : undefined}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onLostPointerCapture={handleLostPointerCapture}
        onDoubleClick={handleDoubleClick}
      />
      {visualizationStagingActive && (
        <div
          role="note"
          aria-label="演出レイヤー有効。非実体で、図面、集計、検証、出力には含まれません"
          data-visualization-staging="active"
          style={{
            position: 'absolute',
            zIndex: 3,
            top: 10,
            left: 10,
            maxWidth: 'min(360px, calc(100% - 20px))',
            padding: '7px 10px',
            border: '1px solid #f0bd58',
            borderRadius: 7,
            color: '#fff3cc',
            background: 'rgba(72, 45, 10, 0.94)',
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.34)',
            fontSize: 11,
            fontWeight: 800,
            lineHeight: 1.35,
            pointerEvents: 'none',
          }}
        >
          演出レイヤー ON · 非実体（図面・集計・検証・出力対象外）
        </div>
      )}
      <div className="three-tools" role="toolbar" aria-label="3D表示と編集ツール" data-mobile-tools-expanded={mobileToolsExpanded}>
        {unconfirmedDirectCeilingCount>0 && (
          <span className="model-asset-badge" role="status" aria-live="polite" aria-atomic="true"
            data-direct-ceiling-unconfirmed-count={unconfirmedDirectCeilingCount}
            title="選択階の登録器具の取付面判定です。表示レイヤーやGLB描画結果とは別の集計で、施工・取付適合は未認証です。"
            style={{color:'#ffe6af',background:'rgba(89,56,9,.88)',border:'1px solid #cda453',maxWidth:'min(320px, 70vw, 100%)',whiteSpace:'normal',overflowWrap:'anywhere',lineHeight:1.4}}>
            選択階の天井直付未確認 {unconfirmedDirectCeilingCount}件（FL未確認・仮表示対象）
          </span>
        )}
        {qualityFallbackNotice && (
          <span
            className="model-asset-badge"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            data-quality-fallback-notice={webglRendererClass === 'software' ? 'software-webgl' : 'candidate-validation'}
            style={{ maxWidth: 'min(390px, 70vw)', whiteSpace: 'normal', lineHeight: 1.4 }}
          >
            {qualityFallbackNotice}
          </span>
        )}
        {qualitySwitchPending && (
          <span className="model-asset-badge" role="status" aria-live="polite" aria-atomic="true" data-quality-switch-feedback="pending">
            3D品質を切替中…
          </span>
        )}
        {qualitySwitchPhase === 'retained' && (
          <span className="model-asset-badge" role="status" aria-live="polite" aria-atomic="true" data-quality-retained-notice="true" style={{maxWidth:'min(390px, 70vw)',whiteSpace:'normal'}}>
            新しい描画を確定できず、前回の表示を保持しています。モード切替で再試行できます。
          </span>
        )}
        {sceneReadinessLabel && (
          <span className="model-asset-badge" role="status" aria-live="polite" aria-atomic="true">
            {sceneReadinessLabel}
          </span>
        )}
        {importBudgetFeedback && (
          <span
            className="model-asset-badge"
            role="status"
            aria-live="polite"
            aria-atomic="true"
            data-import-budget-feedback="fallback"
            title={`1資産あたり${Math.round(importBudgetFeedback.byteBudget / 1024 / 1024)}MBの表示予算を超えたモデルは、実寸プロキシで安全に表示します`}
          >
            高負荷GLB {importBudgetFeedback.skipped}件を実寸プロキシ表示
          </span>
        )}
        {fastBuiltinReady && !!fastPlan?.budgetSkippedFixtureIds.length && (
          <span className="model-asset-badge" role="status" aria-live="polite" aria-atomic="true" data-fast-builtin-budget-notice="true" title="軽量表示の合計資源予算を超えたため、モデルの代わりに登録寸法のプロキシを表示しています">
            軽量表示予算により{fastPlan.budgetSkippedFixtureIds.length}件を実寸プロキシ表示
          </span>
        )}
        {fastBuiltinReady && fastFailureCount>0 && (
          <span className="model-asset-badge" role="status" aria-live="polite" aria-atomic="true" data-fast-builtin-failure-notice="true">
            描画確認に失敗した{fastFailureCount}件を実寸プロキシ表示
          </span>
        )}
        {sceneReadinessStatus.pending > 0 && (
          <button
            className="icon-tool"
            type="button"
            aria-label="3D資産の読み込みをキャンセル"
            title="資産読込を中止して簡易表示を続ける"
            onClick={() => sceneReadiness.cancelAll()}
          >
            中止
          </button>
        )}
        <button className={cameraPreset === 'iso' ? 'icon-tool active' : 'icon-tool'} type="button" aria-label="アイソメ表示" aria-pressed={cameraPreset === 'iso'} title="アイソメ（自動カットアウェイ）" onClick={() => setPreset('iso')}><Box size={15} /></button>
        <button className="icon-tool three-tools-phone-only" type="button" aria-label="現在の視点をリセット" title="現在の視点をリセット（Home）" disabled={cameraPreset === 'walk'} onClick={() => {
          const camera = cameraRef.current, controls = controlsRef.current;
          if (!camera || !controls || cameraPreset === 'walk') return;
          focusNearRef.current?.clear();
          cameraUserAdjustedRef.current = false;
          setCamera(camera, controls, activeProject, cameraPreset, collectRenderableBounds(modelRootRef.current, activeProject), 'home');
          invalidateRef.current();
        }}><Rotate3D size={15} /></button>
        <div id={`${mobileToolsId}-camera`} className="three-tools-secondary">
        <button className={cameraPreset === 'top' ? 'icon-tool active' : 'icon-tool'} type="button" aria-label="上面表示" aria-pressed={cameraPreset === 'top'} title="上面" onClick={() => setPreset('top')}><Scan size={15} /></button>
        <button className={cameraPreset === 'front' ? 'icon-tool active' : 'icon-tool'} type="button" aria-label="正面表示" aria-pressed={cameraPreset === 'front'} title="正面（自動カットアウェイ）" onClick={() => setPreset('front')}><View size={15} /></button>
        {interactionMode==='viewing'&&cameraPreset!=='walk'&&<>{(['front','right','left','front-right'] as const).map(side=>{const label=side==='front'?'正面':side==='right'?'右側':side==='left'?'左側':'正面・右側';const active=frontWallCutaway===side;return <button key={side} type="button" className={active?'icon-tool active':'icon-tool'} aria-label={`${label}壁のみ一時非表示`} aria-pressed={active} title={`${label}外壁のみ一時非表示（閲覧専用・図面やGLBは変更しません）`} data-front-wall-cutaway={side==='front'?(active?'active':'inactive'):undefined} data-side-wall-cutaway={side!=='front'?`${side}:${active?'active':'inactive'}`:undefined} onClick={()=>setFrontWallCutaway(value=>value===side?null:side)}><EyeOff size={15}/>{side!=='front'&&<span aria-hidden="true">{side==='right'?'右':side==='left'?'左':'角'}</span>}</button>;})}</>}
        </div>
        {interactionMode==='viewing'&&cameraPreset!=='walk'&&<button type="button" className="icon-tool" aria-label="選択什器にフォーカス" title="選択した什器の実寸範囲にカメラを合わせる（全景保持を解除して使用）" disabled={!focusableFixture} onClick={()=>focusSelectedFixture()}><View size={15}/><span aria-hidden="true">選</span></button>}

        <div id={`${mobileToolsId}-focus`} className="three-tools-secondary">
        {interactionMode==='viewing'&&cameraPreset!=='walk'&&<button type="button" className="icon-tool" aria-label="選択什器の正面にフォーカス" title="選択什器の配置向きの正面を拡大（閲覧専用。遮蔽物は非表示にしません）" disabled={!focusableFixture} onClick={()=>focusSelectedFixture(true)}><View size={15}/><span aria-hidden="true">前</span></button>}
        </div>
        {interactionMode==='viewing'&&cameraPreset!=='walk'&&<button type="button" className={overviewLock?'icon-tool active':'icon-tool'} aria-label="全景保持" title="全景を画面内に保持（解除すると部分拡大できます）" aria-pressed={overviewLock} onClick={()=>setOverviewLock(v=>!v)}><Scan size={15}/><span aria-hidden="true">全</span></button>}
        <button type="button" className="icon-tool three-tools-phone-only three-tools-disclosure"
          aria-label={mobileToolsExpanded ? '視点・編集ツールを閉じる' : '視点・編集ツールを開く'}
          aria-expanded={mobileToolsExpanded}
          aria-controls={`${mobileToolsId}-camera ${mobileToolsId}-focus ${mobileToolsId}-extra`}
          onClick={() => setMobileToolsExpanded(value => !value)}>
          {mobileToolsExpanded ? '閉じる' : 'ツール'}
        </button>
        <div id={`${mobileToolsId}-extra`} className="three-tools-secondary">
        <button className={cameraPreset === 'walk' ? 'icon-tool active' : 'icon-tool'} type="button" aria-label="ウォークスルー表示" aria-pressed={cameraPreset === 'walk'} title="ウォークスルー（WASD/矢印、Shiftで速歩）" onClick={() => setPreset('walk')}><Footprints size={15} /></button>
        {levels.length > 1 && (
          <>
            <span className="tool-separator" aria-hidden="true" />
            <span role="group" aria-label="3D階層表示" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <button
                className={levelDisplayMode === 'active-only' ? 'icon-tool active' : 'icon-tool'}
                type="button"
                aria-label="アクティブ階のみ表示"
                aria-pressed={levelDisplayMode === 'active-only'}
                title="アクティブ階のみ表示"
                onClick={() => { finishDragRef.current(); setLevelDisplayMode('active-only'); }}
              >
                <EyeOff size={15} />
              </button>
              <button
                className={levelDisplayMode === 'ghost' ? 'icon-tool active' : 'icon-tool'}
                type="button"
                aria-label="他の階をゴースト表示"
                aria-pressed={levelDisplayMode === 'ghost'}
                title="他の階を淡く表示（選択対象外）"
                onClick={() => { finishDragRef.current(); setLevelDisplayMode('ghost'); }}
              >
                <Eye size={15} />
              </button>
              <button
                className={levelDisplayMode === 'all' ? 'icon-tool active' : 'icon-tool'}
                type="button"
                aria-label="全階を通常表示"
                aria-pressed={levelDisplayMode === 'all'}
                title="全階を通常表示"
                onClick={() => { finishDragRef.current(); setLevelDisplayMode('all'); }}
              >
                <Layers3 size={15} />
              </button>
            </span>
          </>
        )}
        <span className="tool-separator" aria-hidden="true" />
        <button
          className={snapEnabled ? 'icon-tool active' : 'icon-tool'}
          type="button"
          aria-label="3Dマグネットスナップ"
          aria-pressed={snapEnabled}
          aria-disabled={readOnly}
          disabled={readOnly}
          title={readOnly ? '読取専用中はスナップ編集できません' : `マグネット: 端・中心 / グリッド ${snapStep}m`}
          onClick={onToggleSnap}
        >
          <Magnet size={15} />
        </button>
        <button
          className={transformMode === 'move' ? 'icon-tool active' : 'icon-tool'}
          type="button"
          aria-label="3D移動モード"
          aria-pressed={transformMode === 'move'}
          aria-disabled={readOnly}
          disabled={readOnly}
          title={readOnly ? '読取専用中は移動できません' : '3D移動モード'}
          onClick={() => setTransformMode('move')}
        >
          <Move3D size={15} />
        </button>
        <button
          className={transformMode === 'rotate' ? 'icon-tool active' : 'icon-tool'}
          type="button"
          aria-label="3D軸回転モード"
          aria-pressed={transformMode === 'rotate'}
          aria-disabled={readOnly}
          disabled={readOnly}
          title={readOnly ? '読取専用中は回転できません' : '3D軸回転モード（30°刻み・什器のみ）'}
          onClick={() => setTransformMode('rotate')}
        >
          <RotateCw size={15} />
        </button>
        <span className="tool-separator" aria-hidden="true" />
        <button
          className={effectiveLod === 'detailed' ? 'icon-tool active' : 'icon-tool'}
          type="button"
          aria-label={interactionMode === 'editing' ? '3D描画品質、編集モードは軽量描画固定' : '3D描画品質'}
          aria-pressed={effectiveLod === 'detailed'}
          aria-busy={qualitySwitchPending}
          aria-disabled={interactionMode === 'editing' || webglRendererClass === 'software' || fixtures.length > RENDERING_FIXTURE_THRESHOLDS.detailedLodMaximum}
          disabled={interactionMode === 'editing' || webglRendererClass === 'software' || fixtures.length > RENDERING_FIXTURE_THRESHOLDS.detailedLodMaximum}
          title={interactionMode === 'editing'
            ? '編集モードは操作性能を優先し、軽量3D描画に固定されます'
            : webglRendererClass === 'software'
              ? 'この描画環境では高品質を安全に準備できないため、軽量3D表示を継続します'
            : fixtures.length > RENDERING_FIXTURE_THRESHOLDS.detailedLodMaximum
              ? `什器${fixtures.length}件のため軽量3D表示へ自動切替`
              : effectiveLod === 'detailed' ? '詳細3D表示' : '軽量3D表示'}
          onClick={() => setRenderLod((lod) => (lod === 'detailed' ? 'fast' : 'detailed'))}
        >
          <Layers3 size={15} />
        </button>
        </div>
      </div>
      {viewIsolationEligible&&<button type="button" className={viewIsolationId?'icon-tool active':'icon-tool'} aria-label="選択什器のみ一時表示" aria-pressed={!!viewIsolationId} title="全て実寸ロード済みの単階・床置什器のみ対応。他什器は一時表示せず設計・GLBを変更しません" style={{position:'absolute',right:62,bottom:44,zIndex:3,background:'rgba(22,32,35,.92)',padding:'5px 9px',border:'1px solid var(--border)',borderRadius:8,display:'inline-flex',alignItems:'center'}} onClick={()=>{if(viewIsolationId){setViewIsolationId(null);return;}if(selection&&nativeFixtureIsolationTargets(modelRootRef.current,{id:selection.id,ids:fixtures.map(f=>f.id)}))setViewIsolationId(selection.id);}}><EyeOff size={15}/><span style={{whiteSpace:'nowrap',fontSize:11}}>単</span></button>}
      {interactionMode==='viewing'&&selection?.type==='fixture'&&!validationFocus&&<button type="button" className={viewingSelectionHidden?'icon-tool active':'icon-tool'} aria-label="選択枠を一時非表示" aria-pressed={viewingSelectionHidden} title="閲覧時のみ選択枠を隠す（選択・設計・GLBは変えません）" style={{position:'absolute',right:12,bottom:(focusableFixture?.assetPresetId==='yamato-uds211w10-min168'||focusableFixture?.assetPresetId==='yamato-pvn901ec100'||focusableFixture?.assetPresetId==='yamato-sl20-red-darkgray-folded'||focusedTwinSinkEligible||focusedLateralEligible)?86:44,zIndex:3,background:'rgba(22,32,35,.92)',padding:'5px 9px',border:'1px solid var(--border)',borderRadius:8,display:'inline-flex',gap:5,alignItems:'center'}} onClick={()=>setHideViewingSelection(v=>!v)}><EyeOff size={15}/><span style={{whiteSpace:'nowrap',fontSize:11}}>枠</span></button>}
      {fastBuiltinReady&&((focusableFixture?.assetPresetId==='yamato-uds211w10-min168'&&fixtures.length<=2)||(focusableFixture?.assetPresetId==='yamato-pvn901ec100'&&fixtures.length===1)||(focusableFixture?.assetPresetId==='yamato-sl20-red-darkgray-folded'&&fixtures.length===2)||focusedTwinSinkEligible||focusedLateralEligible)&&focusableFixture&&(
        <div role="group" aria-label={focusableFixture?.assetPresetId==='yamato-sl20-red-darkgray-folded'?'バスケット中景詳細表示':focusableFixture?.assetPresetId==='yamato-pvn901ec100'?'カート単体近景表示':focusedTwinSinkEligible?'二槽シンク単体近景表示':focusedLateralEligible?'ショーケース単体近景表示':'はかり単体近景表示'} style={{position:'absolute',right:12,bottom:44,zIndex:3,display:'flex',alignItems:'center',gap:8,background:'rgba(22,32,35,.92)',padding:'5px 9px',borderRadius:8,border:'1px solid var(--border)'}}>
          <button type="button" className={focusNearStatus==='near'?'icon-tool active':'icon-tool'} aria-label={focusableFixture?.assetPresetId==='yamato-sl20-red-darkgray-folded'?'選択バスケットの中景詳細':focusableFixture?.assetPresetId==='yamato-pvn901ec100'?'選択カートの近景詳細':focusedTwinSinkEligible?'選択シンクの近景詳細':focusedLateralEligible?'選択ショーケースの近景詳細':'選択はかりの近景詳細'} aria-pressed={focusNearStatus==='near'} disabled={focusNearPending} title="単体検証用近景（全景・選択変更で遠景に戻ります）" onClick={()=>{if(focusNearStatus==='near'){focusNearRef.current?.clear();return;}if(!focusedLateralEligible)focusSelectedFixture(!focusedTwinSinkEligible);focusNearRef.current?.request(focusableFixture.id);}}><View size={15}/><span aria-hidden="true">詳</span></button>
          {focusedLateralEligible&&<button type="button" className="icon-tool" aria-label="現在角度で選択什器を収める" title="現在角度を保ち選択什器全体を収める（明示操作）" disabled={focusNearPending} onClick={fitLateralCurrentAngle}><Scan size={15}/><span aria-hidden="true">収</span></button>}
          <span role="status" aria-live="polite" data-focus-near-status={focusNearPending&&focusNearStatus!=='loading'?'waiting':focusNearStatus} style={{fontSize:11,color:'var(--text)',whiteSpace:'nowrap'}}>{focusNearPending&&focusNearStatus!=='loading'?'取消処理中…遠景保持':focusNearStatus==='near'?(focusableFixture?.assetPresetId==='yamato-sl20-red-darkgray-folded'?'中景詳細表示':'近景詳細表示'):focusNearStatus==='loading'?'近景確認中…':focusNearStatus==='fallback'?(focusedLateralEligible&&focusViewReason==='unsafe-current-view'?'遠景保持・収める操作へ':'遠景保持・再試行可'):'軽量遠景表示'}</span>
        </div>
      )}
      <div id="three-keyboard-help" className="three-overlay-note">
        <Rotate3D size={13} aria-hidden="true" />
        <span>{cameraPreset === 'walk'
          ? `${interactionMode === 'editing' ? '編集モード · 軽量固定' : `閲覧モード · ${effectiveLod === 'detailed' ? '詳細' : '軽量'}`} / キャンバスにフォーカスしてWASD/矢印:歩行（Shiftで速歩） / N・P:要素選択`
          : `${interactionMode === 'editing' ? '編集モード · 軽量固定' : `閲覧モード · ${effectiveLod === 'detailed' ? '詳細' : fixtures.length > RENDERING_FIXTURE_THRESHOLDS.detailedLodMaximum ? `軽量（${fixtures.length}件・自動）` : '軽量'}`}${levels.length > 1 ? ` / 階:${levelDisplayMode === 'ghost' ? 'ゴースト' : levelDisplayMode === 'active-only' ? '選択階のみ' : '全表示'}` : ''} / 矢印:パン / Q・E:回転 / +・−:ズーム / Home:リセット / N・P:要素選択 / ${readOnly ? '読取専用' : transformMode === 'move' ? 'ドラッグ:移動' : 'ドラッグ:30°回転'}`}</span>
      </div>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {selectedEntityAnnouncement}
      </div>
    </div>
  );
});

export function buildStackedStoreModel(
  modelRoot: THREE.Group,
  helperRoot: THREE.Group,
  project: StoreProject,
  levels: Level[],
  activeLevelId: string,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  walls: Wall[],
  openings: Opening[],
  ceilings: Ceiling[],
  materials: MaterialDefinition[],
  viewSettings: ViewSettings,
  renderLod: RenderLod,
  maxAnisotropy: number,
  floorMaterialFactory: typeof createProceduralFloorMaterial = createProceduralFloorMaterial,
  renderingPolicy?: RenderingPolicy,
  verticalConnections: VerticalConnection[] = [],
  viewportTexturePool?: ArchitecturalViewportTexturePool,
): void {
  const input: StackedStoreModelBuildInput = {
    modelRoot,
    helperRoot,
    project,
    levels,
    activeLevelId,
    zones,
    fixtures,
    obstacles,
    walls,
    openings,
    ceilings,
    materials,
    viewSettings,
    renderLod,
    maxAnisotropy,
    floorMaterialFactory,
    renderingPolicy,
    verticalConnections,
    viewportTexturePool,
  };
  const session = createArchitecturalSceneBuildSession(
    renderLod,
    maxAnisotropy,
    renderingPolicy,
    viewportTexturePool,
  );
  try {
    for (const job of createStackedStoreModelBuildJobs(input)) {
      withArchitecturalSceneBuildSession(session, job.run);
    }
  } finally {
    disposeArchitecturalSceneBuildSession(session);
  }
}

type StackedStoreModelBuildInput = Readonly<{
  modelRoot: THREE.Group;
  helperRoot: THREE.Group;
  project: StoreProject;
  levels: Level[];
  activeLevelId: string;
  zones: Zone[];
  fixtures: Fixture[];
  obstacles: Obstacle[];
  walls: Wall[];
  openings: Opening[];
  ceilings: Ceiling[];
  materials: MaterialDefinition[];
  viewSettings: ViewSettings;
  renderLod: RenderLod;
  maxAnisotropy: number;
  floorMaterialFactory: typeof createProceduralFloorMaterial;
  renderingPolicy?: RenderingPolicy;
  verticalConnections: VerticalConnection[];
  viewportTexturePool?: ArchitecturalViewportTexturePool;
}>;

type StackedStoreModelBuildState = {
  orderedLevels: Level[];
  renderableVerticalDesigns: readonly VerticalConnectionDesign[];
  floorPenetrations: readonly VerticalFloorPenetration3D[];
  levelModels: Map<string, THREE.Group>;
};

function* createStackedStoreModelBuildJobs(input: StackedStoreModelBuildInput): IterableIterator<CooperativeJob> {
  let state: StackedStoreModelBuildState | undefined;
  yield {
    id: 'stack:plan-vertical-circulation',
    run: () => {
      input.modelRoot.position.y = 0;
      input.helperRoot.position.y = 0;
      const orderedLevels: Level[] = input.levels.length > 0
        ? [...input.levels].sort((a, b) => a.elevation - b.elevation || a.id.localeCompare(b.id))
        : [{ id: input.activeLevelId, name: '階', elevation: input.project.floorElevation ?? 0, height: input.project.ceilingHeight, locked: false }];
      const verticalDesignReport = deriveVerticalCirculationDesign(input.verticalConnections, orderedLevels);
      const verticalSafetyDiagnostics = analyzeVerticalFootprintSafety({
        project: input.project,
        designs: verticalDesignReport.designs,
        fixtures: input.fixtures,
        obstacles: input.obstacles,
        walls: input.walls,
        openings: input.openings,
      });
      const verticalOverlapDiagnostics = findVerticalRequiredFootprintConflicts(verticalDesignReport.designs)
        .filter((diagnostic) => diagnostic.severity === 'error');
      const blockedVerticalConnectionIds = new Set([
        ...verticalSafetyDiagnostics.map((diagnostic) => diagnostic.sourceConnectionId),
        ...verticalOverlapDiagnostics.flatMap((diagnostic) => diagnostic.sourceConnectionIds),
      ]);
      const renderableVerticalDesigns = verticalDesignReport.designs
        .filter((design) => !blockedVerticalConnectionIds.has(design.sourceConnectionId));
      const verticalSceneDiagnostics = [
        ...verticalDesignReport.issues.filter((diagnostic) => diagnostic.fatal).map((diagnostic) => ({
          category: 'design' as const,
          id: `vertical-design:${diagnostic.code}:${diagnostic.connectionId ?? 'global'}:${diagnostic.levelId ?? 'all'}`,
          ...diagnostic,
        })),
        ...verticalSafetyDiagnostics.map((diagnostic) => ({ category: 'safety' as const, ...diagnostic })),
        ...verticalOverlapDiagnostics.map((diagnostic) => ({ category: 'overlap' as const, ...diagnostic })),
      ].sort((first, second) => first.id.localeCompare(second.id));
      input.modelRoot.userData = {
        ...input.modelRoot.userData,
        verticalCirculationSafety: verticalSceneDiagnostics.length === 0 ? 'clear' : 'blocked',
        verticalCirculationDiagnosticCount: verticalSceneDiagnostics.length,
        verticalCirculationDiagnostics: verticalSceneDiagnostics,
        blockedVerticalConnectionIds: [...blockedVerticalConnectionIds].sort(),
      };
      input.helperRoot.userData = {
        ...input.helperRoot.userData,
        verticalCirculationSafety: input.modelRoot.userData.verticalCirculationSafety,
        verticalCirculationDiagnosticCount: verticalSceneDiagnostics.length,
        verticalCirculationDiagnostics: verticalSceneDiagnostics,
      };
      verticalSceneDiagnostics.forEach((diagnostic) => {
        const helper = new THREE.Group();
        helper.name = `Vertical_Diagnostic_${safeObjectName(diagnostic.id)}`;
        helper.userData = {
          verticalCirculationDiagnostic: true,
          diagnostic,
          exportExcluded: true,
          ignoreRaycast: true,
        };
        input.helperRoot.add(helper);
      });
      state = {
        orderedLevels,
        renderableVerticalDesigns,
        floorPenetrations: deriveVerticalFloorPenetrations3D(renderableVerticalDesigns),
        levelModels: new Map<string, THREE.Group>(),
      };
    },
  };

  const buildState = state!;
  for (let index = 0; index < buildState.orderedLevels.length; index += 1) {
    const level = buildState.orderedLevels[index];
    const levelModel = new THREE.Group();
    const levelHelpers = new THREE.Group();
    let levelProject: StoreProject;
    let levelZones: Zone[];
    let levelFixtures: Fixture[];
    let levelObstacles: Obstacle[];
    let levelWalls: Wall[];
    let levelOpenings: Opening[];
    let levelCeilings: Ceiling[];
    yield {
      id: `level:${level.id}:partition-input`,
      run: () => {
        levelModel.name = `Level_Model_${safeObjectName(level.name)}_${safeObjectName(level.id)}`;
        levelModel.userData = { levelId: level.id, levelElevation: level.elevation };
        levelHelpers.name = `Level_Helpers_${safeObjectName(level.name)}_${safeObjectName(level.id)}`;
        levelHelpers.userData = { levelId: level.id, levelElevation: level.elevation };
        input.modelRoot.add(levelModel);
        buildState.levelModels.set(level.id, levelModel);
        input.helperRoot.add(levelHelpers);
        levelProject = {
          ...input.project,
          floorElevation: levelWorldY(buildState.orderedLevels, level.id),
          ceilingHeight: level.height,
        };
        levelZones = input.zones.filter((item) => item.levelId === level.id);
        levelFixtures = input.fixtures.filter((item) => item.levelId === level.id);
        levelObstacles = input.obstacles.filter((item) => item.levelId === level.id);
        levelWalls = input.walls.filter((item) => item.levelId === level.id);
        const levelWallIds = new Set(levelWalls.map((item) => item.id));
        levelOpenings = input.openings.filter((item) => levelWallIds.has(item.hostWallId));
        levelCeilings = input.ceilings.filter((item) => item.levelId === level.id);
      },
    };
    yield* createStoreModelBuildJobs({
      modelRoot: levelModel,
      helperRoot: levelHelpers,
      project: levelProject!,
      levelId: level.id,
      zones: levelZones!,
      fixtures: levelFixtures!,
      obstacles: levelObstacles!,
      walls: levelWalls!,
      openings: levelOpenings!,
      ceilings: levelCeilings!,
      materials: input.materials,
      viewSettings: input.viewSettings,
      selection: null,
      renderLod: input.renderLod,
      maxAnisotropy: input.maxAnisotropy,
      includeContextGround: index === 0,
      floorMaterialFactory: input.floorMaterialFactory,
      renderingPolicy: input.renderingPolicy,
      floorPenetrations: buildState.floorPenetrations.filter((penetration) => penetration.levelId === level.id),
      facadeStoreyRole: facadeStoreyRoleForLevel(buildState.orderedLevels, level.id),
    });
    if (index === 0) {
      yield {
        id: `level:${level.id}:promote-context-ground`,
        run: () => {
          const contextGround = levelHelpers.getObjectByName('Context_Ground');
          if (!contextGround) return;
          contextGround.position.y += levelHelpers.position.y;
          contextGround.userData = { ...contextGround.userData, globalContext: true };
          levelHelpers.remove(contextGround);
          input.helperRoot.add(contextGround);
        },
      };
    }
  }
  yield {
    id: 'stack:vertical-circulation-geometry',
    run: () => addVerticalCirculationModel3D(
      buildState.levelModels,
      input.project,
      buildState.orderedLevels,
      buildState.renderableVerticalDesigns,
      input.renderLod,
      Boolean(input.renderingPolicy),
    ),
  };
  if (input.renderingPolicy) {
    yield {
      id: 'stack:viewport-thin-glass',
      run: () => configureViewportThinGlassMaterials(input.modelRoot),
    };
  }
}

type CooperativeStackedStoreModelBuildHandle = Readonly<{
  cancel: () => void;
}>;

function startCooperativeStackedStoreModelBuild(
  input: StackedStoreModelBuildInput,
  scheduler: ViewportPreparationTaskScheduler,
  callbacks: Readonly<{
    onProgress?: (stats: CooperativeJobGraphStats) => void;
    onComplete: (stats: CooperativeJobGraphStats) => void;
    onError: (error: unknown, stats: CooperativeJobGraphStats) => void;
  }>,
): CooperativeStackedStoreModelBuildHandle {
  const session = createArchitecturalSceneBuildSession(
    input.renderLod,
    input.maxAnisotropy,
    input.renderingPolicy,
    input.viewportTexturePool,
  );
  const source = (function* sessionBoundJobs(): IterableIterator<CooperativeJob> {
    for (const job of createStackedStoreModelBuildJobs(input)) {
      yield {
        id: job.id,
        run: () => withArchitecturalSceneBuildSession(session, job.run),
      };
    }
  })();
  const graph = runCooperativeJobGraph(source, {
    schedule: (callback) => scheduler.schedule(() => callback()),
    cancel: scheduler.cancel,
  }, {
    onProgress: callbacks.onProgress,
    onComplete: (stats) => {
      disposeArchitecturalSceneBuildSession(session);
      callbacks.onComplete(stats);
    },
    onError: (error, stats) => {
      disposeArchitecturalSceneBuildSession(session);
      callbacks.onError(error, stats);
    },
  });
  return Object.freeze({
    cancel: () => {
      graph.cancel();
      disposeArchitecturalSceneBuildSession(session);
    },
  });
}

export interface VerticalFloorPenetration3D {
  id: string;
  levelId: string;
  sourceConnectionId: string;
  kind: VerticalConnection['kind'];
  polygon: readonly Point[];
  /** Stair-only boundary metadata in the shaft's local plan axis. */
  accessEdge?: 'positive-z' | 'negative-z';
  arrivalFlightId?: string;
  accessEdgeLocalMm?: number;
  guardedEdgeLocalMm?: number;
}

type StairArrivalOpeningProfile3D = Readonly<{
  arrivalFlightId: string;
  accessEdge: 'positive-z' | 'negative-z';
  accessEdgeLocalMm: number;
  guardedEdgeLocalMm: number;
  minimumLocalMm: number;
  maximumLocalMm: number;
  centerLocalMm: number;
  depthMm: number;
}>;

function stairArrivalOpeningProfile3D(
  design: Readonly<StairVerticalConnectionDesign>,
  upperLevelId: string,
): StairArrivalOpeningProfile3D | undefined {
  const segment = design.segments.find((candidate) => candidate.upperLevelId === upperLevelId);
  const arrival = segment?.flights.at(-1);
  if (!arrival) return undefined;
  const halfDepthMm = design.shaft.requiredFootprint.depthMm / 2;
  const landingRunEdgeMm = halfDepthMm - design.landingDepthMm;
  const rawArrivalEdgeMm = arrival.direction === 'forward'
    ? -halfDepthMm + arrival.runMm
    : landingRunEdgeMm - arrival.runMm;
  const accessEdgeLocalMm = Math.round(THREE.MathUtils.clamp(rawArrivalEdgeMm, -halfDepthMm, halfDepthMm));
  const guardedEdgeLocalMm = arrival.direction === 'forward' ? -halfDepthMm : halfDepthMm;
  const minimumLocalMm = Math.min(accessEdgeLocalMm, guardedEdgeLocalMm);
  const maximumLocalMm = Math.max(accessEdgeLocalMm, guardedEdgeLocalMm);
  return {
    arrivalFlightId: arrival.id,
    accessEdge: arrival.direction === 'forward' ? 'positive-z' : 'negative-z',
    accessEdgeLocalMm,
    guardedEdgeLocalMm,
    minimumLocalMm,
    maximumLocalMm,
    centerLocalMm: Math.round((minimumLocalMm + maximumLocalMm) / 2),
    depthMm: Math.max(1, Math.round(maximumLocalMm - minimumLocalMm)),
  };
}

function rotatedPlanRectangleMm(
  center: Readonly<{ xMm: number; yMm: number }>,
  widthMm: number,
  minimumLocalMm: number,
  maximumLocalMm: number,
  rotationMilliDegrees: number,
): readonly Point[] {
  const radians = rotationMilliDegrees / 1_000 * Math.PI / 180;
  const cosine = Math.cos(radians);
  const sine = Math.sin(radians);
  const halfWidthMm = widthMm / 2;
  return [
    [-halfWidthMm, minimumLocalMm],
    [halfWidthMm, minimumLocalMm],
    [halfWidthMm, maximumLocalMm],
    [-halfWidthMm, maximumLocalMm],
  ].map(([localX, localY]) => ({
    x: Math.round(center.xMm + localX * cosine - localY * sine) / 1_000,
    y: Math.round(center.yMm + localX * sine + localY * cosine) / 1_000,
  }));
}

/**
 * Converts the shared integer-mm vertical design into deterministic upper-floor slab openings.
 * Elevator shafts penetrate every traversed slab, including the lowest floor above the pit.
 * Stairs keep the lowest served floor intact and clip upper openings to the final flight's real
 * arrival edge so the remaining slab forms the floor landing instead of leaving an unguarded strip.
 */
export function deriveVerticalFloorPenetrations3D(
  designs: readonly VerticalConnectionDesign[],
): VerticalFloorPenetration3D[] {
  return designs.flatMap((design) => {
    const penetrationLevels = design.kind === 'elevator'
      ? (design.traversedLevels ?? design.servedLevels)
      : design.servedLevels;
    const orderedServed = [...penetrationLevels].sort((a, b) => a.elevationMm - b.elevationMm || a.levelId.localeCompare(b.levelId));
    const penetrationTargets = design.kind === 'elevator' ? orderedServed : orderedServed.slice(1);
    return penetrationTargets.map((served) => {
      const offsetX = served.point.xMm - design.shaft.requiredFootprint.center.xMm;
      const offsetY = served.point.yMm - design.shaft.requiredFootprint.center.yMm;
      const stairProfile = design.kind === 'stair' ? stairArrivalOpeningProfile3D(design, served.levelId) : undefined;
      return {
        id: `${design.shaft.id}:floor-penetration:${served.levelId}`,
        levelId: served.levelId,
        sourceConnectionId: design.sourceConnectionId,
        kind: design.kind,
        polygon: stairProfile
          ? rotatedPlanRectangleMm(
            served.point,
            design.shaft.requiredFootprint.widthMm,
            stairProfile.minimumLocalMm,
            stairProfile.maximumLocalMm,
            design.shaft.requiredFootprint.rotationMilliDegrees,
          )
          : design.shaft.requiredFootprint.polygon.map((point) => ({
            x: (point.xMm + offsetX) / 1_000,
            y: (point.yMm + offsetY) / 1_000,
          })),
        accessEdge: stairProfile?.accessEdge,
        arrivalFlightId: stairProfile?.arrivalFlightId,
        accessEdgeLocalMm: stairProfile?.accessEdgeLocalMm,
        guardedEdgeLocalMm: stairProfile?.guardedEdgeLocalMm,
      };
    });
  }).sort((first, second) => first.levelId.localeCompare(second.levelId) || first.id.localeCompare(second.id));
}

function addVerticalCirculationModel3D(
  levelModels: ReadonlyMap<string, THREE.Group>,
  project: StoreProject,
  levels: Level[],
  designs: readonly VerticalConnectionDesign[],
  renderLod: RenderLod,
  batchForViewport = false,
): void {
  if (levels.length < 2 || designs.length === 0) return;
  const stairMaterial = new THREE.MeshPhysicalMaterial({
    color: '#d9d2c2', roughness: 0.62, metalness: 0.02, clearcoat: 0.08, envMapIntensity: 0.45,
  });
  const stairNosingMaterial = new THREE.MeshStandardMaterial({ color: '#554d42', roughness: 0.5, metalness: 0.18 });
  const railMaterial = new THREE.MeshPhysicalMaterial({ color: '#303836', roughness: 0.25, metalness: 0.82, clearcoat: 0.38, envMapIntensity: 0.8 });
  const steelStairMaterial = new THREE.MeshPhysicalMaterial({ color: '#65706d', roughness: 0.31, metalness: 0.74, clearcoat: 0.32, envMapIntensity: 0.75 });
  const shaftMaterial = new THREE.MeshPhysicalMaterial({ color: '#374340', roughness: 0.38, metalness: 0.52, clearcoat: 0.2, envMapIntensity: 0.78 });
  const shaftGlassMaterial = new THREE.MeshPhysicalMaterial({
    color: '#a9c6c5', roughness: 0.12, metalness: 0.01, transmission: renderLod === 'detailed' ? 0.58 : 0.34,
    transparent: true, opacity: renderLod === 'detailed' ? 0.3 : 0.46,
    depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.05, clearcoat: 0.72, clearcoatRoughness: 0.12,
  });
  const carMaterial = new THREE.MeshPhysicalMaterial({ color: '#c9cfcc', roughness: 0.28, metalness: 0.58, clearcoat: 0.42 });
  const doorMaterial = new THREE.MeshPhysicalMaterial({ color: '#87928f', roughness: 0.21, metalness: 0.78, clearcoat: 0.42, envMapIntensity: 1.02 });
  const elevatorJointMaterial = new THREE.MeshStandardMaterial({ color: '#151b1a', roughness: 0.36, metalness: 0.7 });
  const elevatorDeviceMaterial = new THREE.MeshPhysicalMaterial({ color: '#252d2c', roughness: 0.22, metalness: 0.7, clearcoat: 0.45 });
  const elevatorLightMaterial = new THREE.MeshStandardMaterial({
    color: '#ffe7a1',
    roughness: 0.24,
    metalness: 0.08,
    emissive: renderLod === 'detailed' ? '#ffc85a' : '#000000',
    emissiveIntensity: renderLod === 'detailed' ? 2.4 : 0,
  });
  const elevatorLightOffMaterial = new THREE.MeshStandardMaterial({ color: '#48504e', roughness: 0.42, metalness: 0.32 });

  designs.forEach((design) => {
    if (design.kind === 'stair') addStairDesign3D(levelModels, project, levels, design, stairMaterial, steelStairMaterial, stairNosingMaterial, railMaterial);
    else addElevatorDesign3D(levelModels, project, levels, design, shaftMaterial, shaftGlassMaterial, carMaterial, doorMaterial, elevatorJointMaterial, elevatorDeviceMaterial, elevatorLightMaterial, elevatorLightOffMaterial, renderLod);
  });
  if (batchForViewport) {
    levelModels.forEach((levelRoot) => {
      levelRoot.children
        .filter((child): child is THREE.Group => child instanceof THREE.Group && child.userData.verticalCirculation === true)
        .forEach((verticalRoot) => consolidateVerticalGeometryForViewport(verticalRoot));
    });
  }
}

function addStairDesign3D(
  levelModels: ReadonlyMap<string, THREE.Group>,
  project: StoreProject,
  levels: Level[],
  design: StairVerticalConnectionDesign,
  stairMaterial: THREE.Material,
  steelStairMaterial: THREE.Material,
  nosingMaterial: THREE.Material,
  railMaterial: THREE.Material,
): void {
  const footprint = design.shaft.requiredFootprint;
  const rotation = -THREE.MathUtils.degToRad(footprint.rotationMilliDegrees / 1_000);
  const clearWidth = design.clearWidthMm / 1_000;
  const requiredWidth = footprint.widthMm / 1_000;
  const requiredDepth = footprint.depthMm / 1_000;
  const landingDepth = design.landingDepthMm / 1_000;
  const guardHeight = design.guardHeightMm / 1_000;
  const laneOffset = Math.max(clearWidth / 2, (requiredWidth - clearWidth) / 2);
  const floorPenetrationsByLevel = new Map(
    deriveVerticalFloorPenetrations3D([design]).map((penetration) => [penetration.levelId, penetration]),
  );

  design.segments.forEach((segment) => {
    const parent = levelModels.get(segment.lowerLevelId);
    const lowerLevel = levels.find((level) => level.id === segment.lowerLevelId);
    if (!parent || !lowerLevel) return;
    const lowerServed = design.servedLevels.find((served) => served.levelId === segment.lowerLevelId);
    const upperServed = design.servedLevels.find((served) => served.levelId === segment.upperLevelId);
    const segmentCenterXMm = lowerServed && upperServed
      ? Math.round((lowerServed.point.xMm + upperServed.point.xMm) / 2)
      : footprint.center.xMm;
    const segmentCenterYMm = lowerServed && upperServed
      ? Math.round((lowerServed.point.yMm + upperServed.point.yMm) / 2)
      : footprint.center.yMm;
    const root = new THREE.Group();
    root.name = `Vertical_Stair_${safeObjectName(design.sourceConnectionId)}_${safeObjectName(segment.lowerLevelId)}`;
    root.position.set(toSceneX(segmentCenterXMm / 1_000, project), 0, toSceneZ(segmentCenterYMm / 1_000, project));
    root.rotation.y = rotation;
    root.userData = {
      verticalCirculation: true,
      verticalKind: 'stair',
      verticalConnectionId: design.sourceConnectionId,
      verticalDesignId: design.id,
      verticalSegmentId: segment.id,
      lowerLevelId: segment.lowerLevelId,
      upperLevelId: segment.upperLevelId,
      sourceGeometryUnit: 'mm',
      lowerCenterXMm: lowerServed?.point.xMm,
      lowerCenterYMm: lowerServed?.point.yMm,
      upperCenterXMm: upperServed?.point.xMm,
      upperCenterYMm: upperServed?.point.yMm,
      centerXMm: segmentCenterXMm,
      centerYMm: segmentCenterYMm,
      rotationMilliDegrees: footprint.rotationMilliDegrees,
      riserCount: segment.riserCount,
      actualRiserMm: segment.actualRiserMm,
      treadMm: segment.treadMm,
      stairConstructionType: design.constructionType,
      clearWidthMm: design.clearWidthMm,
      landingDepthMm: design.landingDepthMm,
      guardHeightMm: design.guardHeightMm,
    };
    parent.add(root);

    segment.flights.forEach((flight) => {
      const forward = flight.direction === 'forward';
      const laneX = forward ? -laneOffset : laneOffset;
      const direction = forward ? 1 : -1;
      const startZ = forward ? -requiredDepth / 2 : requiredDepth / 2 - landingDepth;
      const localStartElevation = (flight.startElevationMm - Math.round(lowerLevel.elevation * 1_000)) / 1_000;
      let cumulativeRise = 0;
      const treadDepth = segment.treadMm / 1_000;
      const treadThickness = design.constructionType === 'steel-stringer' ? 0.055 : 0.045;
      const riserThickness = design.constructionType === 'steel-stringer' ? 0.028 : 0.045;
      const finishMaterial = design.constructionType === 'steel-stringer' ? steelStairMaterial : stairMaterial;
      const flightEndY = (flight.endElevationMm - Math.round(lowerLevel.elevation * 1_000)) / 1_000;
      const flightRun = Math.max(0, flight.runMm / 1_000);
      const flightEndZ = startZ + direction * flightRun;
      let previousTopElevation = localStartElevation;
      for (let treadIndex = 0; treadIndex < flight.treadCount; treadIndex += 1) {
        const riserMm = flight.riserScheduleMm[treadIndex] ?? segment.actualRiserMm;
        cumulativeRise += riserMm / 1_000;
        const topElevation = localStartElevation + cumulativeRise;
        const stepDepth = Math.max(0.08, treadDepth);
        const step = boxMesh(clearWidth, treadThickness, stepDepth, finishMaterial);
        step.position.set(
          laneX,
          topElevation - treadThickness / 2,
          startZ + direction * (treadIndex * treadDepth + stepDepth / 2),
        );
        step.castShadow = true;
        step.receiveShadow = true;
        step.name = `Stair_Tread_${safeObjectName(flight.id)}_${treadIndex + 1}`;
        step.userData = {
          ...root.userData,
          verticalElementId: `${flight.id}:tread:${treadIndex}`,
          verticalFlightId: flight.id,
          verticalRole: 'stair-tread',
          stairConstructionRole: design.constructionType === 'steel-stringer' ? 'steel-tread-plate' : 'rc-tread-finish',
          treadIndex,
          riserMm,
          topElevationMm: Math.round((lowerLevel.elevation + topElevation) * 1_000),
          widthMm: design.clearWidthMm,
          depthMm: segment.treadMm,
          thicknessMm: Math.round(treadThickness * 1_000),
        };
        root.add(step);

        const riserHeight = Math.max(0.001, topElevation - previousTopElevation);
        const riser = boxMesh(clearWidth, riserHeight, riserThickness, finishMaterial);
        const riserBoundaryZ = startZ + direction * treadIndex * treadDepth;
        riser.position.set(
          laneX,
          previousTopElevation + riserHeight / 2,
          riserBoundaryZ - direction * riserThickness / 2,
        );
        riser.name = `Stair_Riser_${safeObjectName(flight.id)}_${treadIndex + 1}`;
        riser.castShadow = true;
        riser.receiveShadow = true;
        riser.userData = {
          ...root.userData,
          verticalElementId: `${flight.id}:riser:${treadIndex}`,
          verticalFlightId: flight.id,
          verticalRole: 'stair-riser',
          stairConstructionRole: design.constructionType === 'steel-stringer' ? 'steel-riser-plate' : 'rc-riser-face',
          riserIndex: treadIndex,
          riserMm,
          widthMm: design.clearWidthMm,
          thicknessMm: Math.round(riserThickness * 1_000),
        };
        root.add(riser);

        const nosing = boxMesh(clearWidth + 0.015, 0.025, 0.035, nosingMaterial);
        nosing.position.set(laneX, topElevation + 0.012, startZ + direction * ((treadIndex + 1) * treadDepth - 0.018));
        nosing.name = `Stair_Nosing_${safeObjectName(flight.id)}_${treadIndex + 1}`;
        nosing.userData = {
          ...root.userData,
          verticalElementId: `${flight.id}:nosing:${treadIndex}`,
          verticalFlightId: flight.id,
          verticalRole: 'stair-nosing',
          treadIndex,
        };
        root.add(nosing);
        previousTopElevation = topElevation;
      }

      const flightStartY = localStartElevation + (flight.riserScheduleMm[0] ?? segment.actualRiserMm) / 1_000;
      const terminalRiserHeight = Math.max(0, flightEndY - previousTopElevation);
      if (terminalRiserHeight > 0.001) {
        const terminalRiser = boxMesh(clearWidth, terminalRiserHeight, riserThickness, finishMaterial);
        terminalRiser.position.set(
          laneX,
          previousTopElevation + terminalRiserHeight / 2,
          flightEndZ - direction * riserThickness / 2,
        );
        terminalRiser.name = `Stair_Riser_${safeObjectName(flight.id)}_Terminal`;
        terminalRiser.castShadow = true;
        terminalRiser.receiveShadow = true;
        terminalRiser.userData = {
          ...root.userData,
          verticalElementId: `${flight.id}:riser:terminal`,
          verticalFlightId: flight.id,
          verticalRole: 'stair-riser',
          stairConstructionRole: design.constructionType === 'steel-stringer' ? 'steel-riser-plate' : 'rc-riser-face',
          riserIndex: flight.riserCount - 1,
          riserMm: Math.round(terminalRiserHeight * 1_000),
          terminalRiser: true,
          widthMm: design.clearWidthMm,
          thicknessMm: Math.round(riserThickness * 1_000),
        };
        root.add(terminalRiser);
      }

      if (design.constructionType === 'steel-stringer') {
        [-1, 1].forEach((side) => {
          const x = laneX + side * (clearWidth / 2 - 0.085);
          addArchitecturalRectBeam3D(
            root,
            new THREE.Vector3(x, flightStartY - 0.17, startZ + direction * Math.min(treadDepth * 0.35, Math.max(0, flightRun / 2))),
            new THREE.Vector3(x, flightEndY - 0.17, flightEndZ),
            0.1,
            0.22,
            steelStairMaterial,
            `Stair_SteelStringer_${safeObjectName(flight.id)}_${side < 0 ? 'L' : 'R'}`,
            {
              ...root.userData,
              verticalElementId: `${flight.id}:steel-stringer:${side < 0 ? 'left' : 'right'}`,
              verticalFlightId: flight.id,
              verticalRole: 'stair-stringer',
              stairConstructionRole: 'steel-side-stringer',
              stringerSide: side < 0 ? 'left' : 'right',
              widthMm: 100,
              depthMm: 220,
            },
          );
        });
      } else {
        const waistThickness = 0.16;
        addArchitecturalRectBeam3D(
          root,
          new THREE.Vector3(laneX, flightStartY - treadThickness - waistThickness / 2, startZ + direction * Math.min(treadDepth * 0.3, Math.max(0, flightRun / 2))),
          new THREE.Vector3(laneX, flightEndY - treadThickness - waistThickness / 2, flightEndZ),
          Math.max(0.1, clearWidth - 0.04),
          waistThickness,
          stairMaterial,
          `Stair_RCWaistSlab_${safeObjectName(flight.id)}`,
          {
            ...root.userData,
            verticalElementId: `${flight.id}:rc-waist-slab`,
            verticalFlightId: flight.id,
            verticalRole: 'stair-waist-slab',
            stairConstructionRole: 'rc-continuous-waist-slab',
            widthMm: Math.max(100, design.clearWidthMm - 40),
            thicknessMm: Math.round(waistThickness * 1_000),
          },
        );
      }

      const railStartZ = startZ;
      const horizontalRunMm = Math.max(1, Math.round(Math.abs(flightEndZ - railStartZ) * 1_000));
      const postIntervals = Math.max(1, Math.ceil(horizontalRunMm / 900));
      const postSpacingMm = Math.ceil(horizontalRunMm / postIntervals);
      [-clearWidth / 2, clearWidth / 2].forEach((side) => {
        const sideName = side < 0 ? 'left' : 'right';
        const railX = laneX + side;
        const railData = {
          ...root.userData,
          verticalElementId: `${flight.id}:handrail:${sideName}`,
          verticalFlightId: flight.id,
          verticalRole: 'stair-handrail',
          handrailSide: sideName,
          guardHeightMm: design.guardHeightMm,
        };
        addArchitecturalBeam3D(
          root,
          new THREE.Vector3(railX, flightStartY + guardHeight, railStartZ),
          new THREE.Vector3(railX, flightEndY + guardHeight, flightEndZ),
          0.038,
          railMaterial,
          `Stair_GuardRail_${safeObjectName(flight.id)}_${side < 0 ? 'L' : 'R'}`,
          railData,
        );
        addArchitecturalBeam3D(
          root,
          new THREE.Vector3(railX, flightStartY + guardHeight, railStartZ - direction * 0.3),
          new THREE.Vector3(railX, flightStartY + guardHeight, railStartZ),
          0.038,
          railMaterial,
          `Stair_HandrailExtension_Start_${safeObjectName(flight.id)}_${side < 0 ? 'L' : 'R'}`,
          { ...railData, verticalElementId: `${flight.id}:handrail:${sideName}:extension:start`, handrailExtension: 'start', extensionLengthMm: 300 },
        );
        addArchitecturalBeam3D(
          root,
          new THREE.Vector3(railX, flightEndY + guardHeight, flightEndZ),
          new THREE.Vector3(railX, flightEndY + guardHeight, flightEndZ + direction * 0.3),
          0.038,
          railMaterial,
          `Stair_HandrailExtension_End_${safeObjectName(flight.id)}_${side < 0 ? 'L' : 'R'}`,
          { ...railData, verticalElementId: `${flight.id}:handrail:${sideName}:extension:end`, handrailExtension: 'end', extensionLengthMm: 300 },
        );
        for (let postIndex = 0; postIndex <= postIntervals; postIndex += 1) {
          const progress = postIndex / postIntervals;
          const z = THREE.MathUtils.lerp(railStartZ, flightEndZ, progress);
          const y = THREE.MathUtils.lerp(flightStartY, flightEndY, progress);
          const post = boxMesh(0.034, guardHeight, 0.034, railMaterial);
          post.position.set(railX, y + guardHeight / 2, z);
          post.name = `Stair_GuardPost_${safeObjectName(flight.id)}_${side < 0 ? 'L' : 'R'}_${postIndex}`;
          post.userData = {
            ...root.userData,
            verticalElementId: `${flight.id}:guard-post:${sideName}:${postIndex}`,
            verticalFlightId: flight.id,
            verticalRole: 'stair-guard-post',
            handrailSide: sideName,
            guardPostIndex: postIndex,
            postSpacingMm,
            maximumPostSpacingMm: 900,
            guardHeightMm: design.guardHeightMm,
          };
          root.add(post);
        }
      });
    });

    segment.flights.slice(0, -1).forEach((flight, index) => {
      const landingElevation = (flight.endElevationMm - Math.round(lowerLevel.elevation * 1_000)) / 1_000;
      const landingThickness = design.constructionType === 'steel-stringer' ? 0.08 : 0.16;
      const landingMaterial = design.constructionType === 'steel-stringer' ? steelStairMaterial : stairMaterial;
      const landing = boxMesh(requiredWidth, landingThickness, landingDepth, landingMaterial);
      landing.position.set(0, landingElevation - landingThickness / 2, requiredDepth / 2 - landingDepth / 2);
      landing.castShadow = true;
      landing.receiveShadow = true;
      landing.name = `Stair_IntermediateLanding_${safeObjectName(segment.id)}_${index + 1}`;
      const landingId = segment.intermediateLandingIds[index] ?? `${segment.id}:landing:${index}`;
      landing.userData = {
        ...root.userData,
        verticalElementId: `${landingId}:slab`,
        verticalLandingId: landingId,
        verticalRole: 'stair-intermediate-landing',
        stairConstructionRole: design.constructionType === 'steel-stringer' ? 'steel-landing-plate' : 'rc-landing-slab',
        widthMm: footprint.widthMm,
        depthMm: design.landingDepthMm,
        thicknessMm: Math.round(landingThickness * 1_000),
        topElevationMm: flight.endElevationMm,
      };
      root.add(landing);

      const landingNearZ = requiredDepth / 2 - landingDepth;
      const landingFarZ = requiredDepth / 2;
      if (design.constructionType === 'steel-stringer') {
        [-requiredWidth / 2 + 0.08, requiredWidth / 2 - 0.08].forEach((x, supportIndex) => {
          const support = boxMesh(0.1, 0.14, landingDepth, steelStairMaterial);
          support.position.set(x, landingElevation - landingThickness - 0.07, (landingNearZ + landingFarZ) / 2);
          support.name = `Stair_SteelLandingSupport_${safeObjectName(segment.id)}_${index + 1}_${supportIndex === 0 ? 'L' : 'R'}`;
          support.userData = {
            ...root.userData,
            verticalElementId: `${landingId}:steel-support:${supportIndex === 0 ? 'left' : 'right'}`,
            verticalLandingId: landingId,
            verticalRole: 'stair-landing-support',
            stairConstructionRole: 'steel-landing-support-beam',
            widthMm: 100,
            depthMm: design.landingDepthMm,
            heightMm: 140,
          };
          root.add(support);
        });
        [landingNearZ, landingFarZ].forEach((z, supportIndex) => {
          const crossSupport = boxMesh(requiredWidth, 0.14, 0.1, steelStairMaterial);
          crossSupport.position.set(0, landingElevation - landingThickness - 0.07, z);
          crossSupport.name = `Stair_SteelLandingCrossSupport_${safeObjectName(segment.id)}_${index + 1}_${supportIndex}`;
          crossSupport.userData = {
            ...root.userData,
            verticalElementId: `${landingId}:steel-cross-support:${supportIndex}`,
            verticalLandingId: landingId,
            verticalRole: 'stair-landing-support',
            stairConstructionRole: 'steel-landing-cross-beam',
            widthMm: footprint.widthMm,
            depthMm: 100,
            heightMm: 140,
          };
          root.add(crossSupport);
        });
      }

      const addLandingRail = (
        start: THREE.Vector3,
        end: THREE.Vector3,
        role: string,
      ) => addArchitecturalBeam3D(
        root,
        start,
        end,
        0.038,
        railMaterial,
        `Stair_LandingHandrail_${safeObjectName(landingId)}_${safeObjectName(role)}`,
        {
          ...root.userData,
          verticalElementId: `${landingId}:handrail:${role}`,
          verticalLandingId: landingId,
          verticalRole: 'stair-landing-handrail',
          landingHandrailContinuous: true,
          guardHeightMm: design.guardHeightMm,
        },
      );
      const addLandingPosts = (
        start: THREE.Vector3,
        end: THREE.Vector3,
        role: string,
      ) => {
        const spanMm = Math.max(1, Math.round(start.distanceTo(end) * 1_000));
        const intervals = Math.max(1, Math.ceil(spanMm / 900));
        const spacingMm = Math.ceil(spanMm / intervals);
        for (let postIndex = 0; postIndex <= intervals; postIndex += 1) {
          const point = start.clone().lerp(end, postIndex / intervals);
          const post = boxMesh(0.034, guardHeight, 0.034, railMaterial);
          post.position.set(point.x, landingElevation + guardHeight / 2, point.z);
          post.name = `Stair_LandingGuardPost_${safeObjectName(landingId)}_${safeObjectName(role)}_${postIndex}`;
          post.userData = {
            ...root.userData,
            verticalElementId: `${landingId}:guard-post:${role}:${postIndex}`,
            verticalLandingId: landingId,
            verticalRole: 'stair-landing-guard-post',
            landingGuardRole: role,
            guardPostIndex: postIndex,
            postSpacingMm: spacingMm,
            maximumPostSpacingMm: 900,
            guardHeightMm: design.guardHeightMm,
          };
          root.add(post);
        }
      };
      [-requiredWidth / 2, requiredWidth / 2].forEach((x, sideIndex) => {
        const role = sideIndex === 0 ? 'outer-left' : 'outer-right';
        const start = new THREE.Vector3(x, landingElevation + guardHeight, landingNearZ);
        const end = new THREE.Vector3(x, landingElevation + guardHeight, landingFarZ);
        addLandingRail(start, end, role);
        addLandingPosts(start, end, role);
      });
      const farStart = new THREE.Vector3(-requiredWidth / 2, landingElevation + guardHeight, landingFarZ);
      const farEnd = new THREE.Vector3(requiredWidth / 2, landingElevation + guardHeight, landingFarZ);
      addLandingRail(farStart, farEnd, 'turnaround');
      addLandingPosts(farStart, farEnd, 'turnaround');

      const innerLeftX = -laneOffset + clearWidth / 2;
      const innerRightX = laneOffset - clearWidth / 2;
      const innerTurnZ = Math.max(landingNearZ, landingFarZ - 0.12);
      if (innerRightX - innerLeftX > 0.02) {
        [
          { start: new THREE.Vector3(innerLeftX, landingElevation + guardHeight, landingNearZ), end: new THREE.Vector3(innerLeftX, landingElevation + guardHeight, innerTurnZ), role: 'inner-left' },
          { start: new THREE.Vector3(innerLeftX, landingElevation + guardHeight, innerTurnZ), end: new THREE.Vector3(innerRightX, landingElevation + guardHeight, innerTurnZ), role: 'inner-turnaround' },
          { start: new THREE.Vector3(innerRightX, landingElevation + guardHeight, innerTurnZ), end: new THREE.Vector3(innerRightX, landingElevation + guardHeight, landingNearZ), role: 'inner-right' },
        ].forEach(({ start, end, role }) => {
          addLandingRail(start, end, role);
          addLandingPosts(start, end, role);
        });
      }
    });
  });

  design.servedLevels.forEach((served) => {
    const parent = levelModels.get(served.levelId);
    if (!parent) return;
    const servedCenterX = toSceneX(served.point.xMm / 1_000, project);
    const servedCenterZ = toSceneZ(served.point.yMm / 1_000, project);
    const arrivalFlight = design.segments.find((segment) => segment.upperLevelId === served.levelId)?.flights.at(-1);
    const departureFlight = design.segments.find((segment) => segment.lowerLevelId === served.levelId)?.flights[0];
    const arrivalProfile = stairArrivalOpeningProfile3D(design, served.levelId);
    const landingFlight = arrivalFlight ?? departureFlight;
    const landingLaneX = landingFlight?.direction === 'return' ? laneOffset : -laneOffset;
    const landingAccessLocalZ = arrivalProfile?.accessEdgeLocalMm !== undefined
      ? arrivalProfile.accessEdgeLocalMm / 1_000
      : -requiredDepth / 2;
    const landingAccessPositiveZ = arrivalProfile
      ? arrivalProfile.accessEdge === 'positive-z'
      : false;
    const thresholdLocalZ = landingAccessLocalZ + (landingAccessPositiveZ ? landingDepth / 2 : -landingDepth / 2);
    const thresholdOffset = new THREE.Vector3(landingLaneX, 0, thresholdLocalZ)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation);
    const threshold = boxMesh(clearWidth, 0.045, landingDepth, nosingMaterial);
    threshold.position.set(servedCenterX + thresholdOffset.x, 0.024, servedCenterZ + thresholdOffset.z);
    threshold.rotation.y = rotation;
    threshold.name = `Stair_FloorLanding_${safeObjectName(design.sourceConnectionId)}_${safeObjectName(served.levelId)}`;
    const floorLanding = design.landings.find((landing) => landing.kind === 'floor' && landing.levelId === served.levelId);
    threshold.userData = {
      verticalCirculation: true,
      verticalKind: 'stair',
      verticalConnectionId: design.sourceConnectionId,
      verticalDesignId: design.id,
      verticalElementId: `${design.id}:floor-landing:${served.levelId}`,
      verticalLandingId: floorLanding?.id,
      levelId: served.levelId,
      accessEdge: landingAccessPositiveZ ? 'positive-z' : 'negative-z',
      accessEdgeLocalMm: Math.round(landingAccessLocalZ * 1_000),
      landingLaneCenterMm: Math.round(landingLaneX * 1_000),
      landingWidthMm: design.clearWidthMm,
      landingDepthMm: design.landingDepthMm,
    };
    parent.add(threshold);

    if (served.elevationMm <= design.shaft.baseElevationMm) return;
    const accessPositiveZ = arrivalProfile?.accessEdge === 'positive-z';
    const accessEdge = accessPositiveZ ? 'positive-z' : 'negative-z';
    const guardedEdge = accessPositiveZ ? 'negative-z' : 'positive-z';
    const penetration = floorPenetrationsByLevel.get(served.levelId);
    const openingMinimumZ = (arrivalProfile?.minimumLocalMm ?? -footprint.depthMm / 2) / 1_000;
    const openingMaximumZ = (arrivalProfile?.maximumLocalMm ?? footprint.depthMm / 2) / 1_000;
    const openingCenterZ = (openingMinimumZ + openingMaximumZ) / 2;
    const openingDepth = Math.max(0.001, openingMaximumZ - openingMinimumZ);
    const accessZ = (arrivalProfile?.accessEdgeLocalMm ?? (accessPositiveZ ? footprint.depthMm / 2 : -footprint.depthMm / 2)) / 1_000;
    const guardedZ = (arrivalProfile?.guardedEdgeLocalMm ?? (accessPositiveZ ? -footprint.depthMm / 2 : footprint.depthMm / 2)) / 1_000;
    const safety = new THREE.Group();
    safety.name = `Stair_UpperLandingGuard_${safeObjectName(design.sourceConnectionId)}_${safeObjectName(served.levelId)}`;
    safety.position.set(servedCenterX, 0, servedCenterZ);
    safety.rotation.y = rotation;
    safety.userData = {
      ...threshold.userData,
      verticalLandingGuard: true,
      verticalElementId: `${design.id}:upper-landing-guard:${served.levelId}`,
      verticalLandingId: floorLanding?.id,
      verticalFloorPenetrationId: `${design.shaft.id}:floor-penetration:${served.levelId}`,
      openingPolygonMm: penetration?.polygon.map((point) => ({ xMm: Math.round(point.x * 1_000), yMm: Math.round(point.y * 1_000) })),
      guardHeightMm: design.guardHeightMm,
      guardWidthMm: footprint.widthMm,
      guardDepthMm: Math.round(openingDepth * 1_000),
      accessEdge,
      guardedEdge,
      accessEdgeLocalMm: Math.round(accessZ * 1_000),
      guardedEdgeLocalMm: Math.round(guardedZ * 1_000),
      arrivalFlightId: arrivalFlight?.id,
      sourceGeometryUnit: 'mm',
    };
    [-requiredWidth / 2, requiredWidth / 2].forEach((side, sideIndex) => {
      ([
        { level: 'top', y: guardHeight },
        { level: 'mid', y: guardHeight * 0.52 },
      ] as const).forEach(({ level, y }) => {
        const rail = boxMesh(0.038, 0.038, openingDepth, railMaterial);
        rail.position.set(side, y, openingCenterZ);
        rail.name = `Stair_UpperLandingRail_${safeObjectName(design.sourceConnectionId)}_${safeObjectName(served.levelId)}_${sideIndex === 0 ? 'L' : 'R'}_${level}`;
        rail.userData = {
          ...safety.userData,
          verticalElementId: `${design.id}:upper-landing-guard:${served.levelId}:side:${sideIndex === 0 ? 'left' : 'right'}:${level}`,
          guardSide: sideIndex === 0 ? 'left' : 'right',
          guardEdge: 'side',
          guardRailLevel: level,
        };
        safety.add(rail);
      });
      [openingMinimumZ, openingCenterZ, openingMaximumZ].forEach((z, postIndex) => {
        const post = boxMesh(0.034, guardHeight, 0.034, railMaterial);
        post.position.set(side, guardHeight / 2, z);
        post.name = `Stair_UpperLandingPost_${safeObjectName(design.sourceConnectionId)}_${safeObjectName(served.levelId)}_${sideIndex}_${postIndex}`;
        post.userData = {
          ...safety.userData,
          verticalElementId: `${design.id}:upper-landing-guard:${served.levelId}:side:${sideIndex === 0 ? 'left' : 'right'}:post:${postIndex}`,
          guardSide: sideIndex === 0 ? 'left' : 'right',
          guardEdge: 'side',
          guardPostIndex: postIndex,
        };
        safety.add(post);
      });
    });

    // Leave the actual arrival end open. A one/odd-flight segment finishes at +Z while an even
    // U-return segment finishes at -Z, so deriving this from the final flight keeps the guard
    // correct for low-rise and unusually tall storeys as well as the common two-flight case.
    const turnaroundZ = guardedZ;
    ([
      { level: 'top', y: guardHeight },
      { level: 'mid', y: guardHeight * 0.52 },
    ] as const).forEach(({ level, y }) => {
      const rail = boxMesh(requiredWidth, 0.038, 0.038, railMaterial);
      rail.position.set(0, y, turnaroundZ);
      rail.name = `Stair_UpperLandingTurnaroundRail_${safeObjectName(design.sourceConnectionId)}_${safeObjectName(served.levelId)}_${level}`;
      rail.userData = {
        ...safety.userData,
        verticalElementId: `${design.id}:upper-landing-guard:${served.levelId}:turnaround:${level}`,
        guardEdge: 'turnaround',
        guardRailLevel: level,
        guardIsAccessEdge: false,
      };
      safety.add(rail);
    });
    [-requiredWidth / 2, 0, requiredWidth / 2].forEach((x, postIndex) => {
      const post = boxMesh(0.034, guardHeight, 0.034, railMaterial);
      post.position.set(x, guardHeight / 2, turnaroundZ);
      post.name = `Stair_UpperLandingTurnaroundPost_${safeObjectName(design.sourceConnectionId)}_${safeObjectName(served.levelId)}_${postIndex}`;
      post.userData = {
        ...safety.userData,
        verticalElementId: `${design.id}:upper-landing-guard:${served.levelId}:turnaround:post:${postIndex}`,
        guardEdge: 'turnaround',
        guardPostIndex: postIndex,
        guardIsAccessEdge: false,
      };
      safety.add(post);
    });
    const arrivalLaneCenter = arrivalFlight?.direction === 'return' ? laneOffset : -laneOffset;
    const arrivalLaneMinimum = arrivalLaneCenter - clearWidth / 2;
    const arrivalLaneMaximum = arrivalLaneCenter + clearWidth / 2;
    const protectedAccessSegments = [
      { start: -requiredWidth / 2, end: arrivalLaneMinimum, side: 'left' },
      { start: arrivalLaneMaximum, end: requiredWidth / 2, side: 'right' },
    ].filter((segment) => segment.end - segment.start > 0.01);
    protectedAccessSegments.forEach((segment) => {
      const segmentWidth = segment.end - segment.start;
      ([
        { level: 'top', y: guardHeight },
        { level: 'mid', y: guardHeight * 0.52 },
      ] as const).forEach(({ level, y }) => {
        const rail = boxMesh(segmentWidth, 0.038, 0.038, railMaterial);
        rail.position.set((segment.start + segment.end) / 2, y, accessZ);
        rail.name = `Stair_UpperLandingAccessRail_${safeObjectName(design.sourceConnectionId)}_${safeObjectName(served.levelId)}_${segment.side}_${level}`;
        rail.userData = {
          ...safety.userData,
          verticalElementId: `${design.id}:upper-landing-guard:${served.levelId}:access:${segment.side}:${level}`,
          guardEdge: 'access-side',
          guardRailLevel: level,
          guardIsAccessEdge: true,
          accessOpeningWidthMm: design.clearWidthMm,
        };
        safety.add(rail);
      });
      const innerX = segment.side === 'left' ? segment.end : segment.start;
      const post = boxMesh(0.034, guardHeight, 0.034, railMaterial);
      post.position.set(innerX, guardHeight / 2, accessZ);
      post.name = `Stair_UpperLandingAccessPost_${safeObjectName(design.sourceConnectionId)}_${safeObjectName(served.levelId)}_${segment.side}`;
      post.userData = {
        ...safety.userData,
        verticalElementId: `${design.id}:upper-landing-guard:${served.levelId}:access:${segment.side}:post`,
        guardEdge: 'access-side',
        guardIsAccessEdge: true,
        accessOpeningWidthMm: design.clearWidthMm,
      };
      safety.add(post);
    });
    parent.add(safety);
  });
}

function addElevatorDesign3D(
  levelModels: ReadonlyMap<string, THREE.Group>,
  project: StoreProject,
  levels: Level[],
  design: ElevatorVerticalConnectionDesign,
  shaftMaterial: THREE.Material,
  glassMaterial: THREE.Material,
  carMaterial: THREE.Material,
  doorMaterial: THREE.Material,
  jointMaterial: THREE.Material,
  deviceMaterial: THREE.Material,
  lightMaterial: THREE.Material,
  lightOffMaterial: THREE.Material,
  renderLod: RenderLod,
): void {
  const footprint = design.shaft.requiredFootprint;
  const shaftWidth = footprint.widthMm / 1_000;
  const shaftDepth = footprint.depthMm / 1_000;
  const rotation = -THREE.MathUtils.degToRad(footprint.rotationMilliDegrees / 1_000);
  const orderedTraversed = [...(design.traversedLevels ?? design.servedLevels)].sort((a, b) => a.elevationMm - b.elevationMm);
  const orderedServed = [...design.servedLevels].sort((a, b) => a.elevationMm - b.elevationMm);
  for (let index = 0; index < orderedTraversed.length - 1; index += 1) {
    const lower = orderedTraversed[index];
    const upper = orderedTraversed[index + 1];
    const parent = levelModels.get(lower.levelId);
    if (!parent) continue;
    const storyHeight = (upper.elevationMm - lower.elevationMm) / 1_000;
    const storyCenterXMm = Math.round((lower.point.xMm + upper.point.xMm) / 2);
    const storyCenterYMm = Math.round((lower.point.yMm + upper.point.yMm) / 2);
    const storyElementId = `${design.shaft.id}:story:${lower.levelId}:${upper.levelId}`;
    const root = new THREE.Group();
    root.name = `Vertical_ElevatorShaft_${safeObjectName(design.sourceConnectionId)}_${safeObjectName(lower.levelId)}`;
    root.position.set(toSceneX(storyCenterXMm / 1_000, project), 0, toSceneZ(storyCenterYMm / 1_000, project));
    root.rotation.y = rotation;
    root.userData = {
      verticalCirculation: true,
      verticalKind: 'elevator',
      verticalConnectionId: design.sourceConnectionId,
      verticalDesignId: design.id,
      sourceGeometryUnit: 'mm',
      lowerLevelId: lower.levelId,
      upperLevelId: upper.levelId,
      verticalElementId: storyElementId,
      shaftWidthMm: footprint.widthMm,
      shaftDepthMm: footprint.depthMm,
      enclosureHeightMm: Math.round(storyHeight * 1_000),
      lowerElevationMm: lower.elevationMm,
      upperElevationMm: upper.elevationMm,
      lowerCenterXMm: lower.point.xMm,
      lowerCenterYMm: lower.point.yMm,
      upperCenterXMm: upper.point.xMm,
      upperCenterYMm: upper.point.yMm,
      centerXMm: storyCenterXMm,
      centerYMm: storyCenterYMm,
    };
    parent.add(root);
    const columnSize = 0.11;
    for (const x of [-shaftWidth / 2 + columnSize / 2, shaftWidth / 2 - columnSize / 2]) {
      for (const z of [-shaftDepth / 2 + columnSize / 2, shaftDepth / 2 - columnSize / 2]) {
        const column = boxMesh(columnSize, storyHeight, columnSize, shaftMaterial);
        column.position.set(x, storyHeight / 2, z);
        column.castShadow = true;
        column.name = `Elevator_ShaftColumn_${x < 0 ? 'L' : 'R'}_${z < 0 ? 'B' : 'F'}`;
        column.userData = {
          ...root.userData,
          verticalElementId: `${storyElementId}:column:${x < 0 ? 'left' : 'right'}:${z < 0 ? 'back' : 'front'}`,
          verticalRole: 'shaft-column',
        };
        root.add(column);
      }
    }
    const back = boxMesh(shaftWidth - columnSize * 2, storyHeight, 0.055, glassMaterial);
    back.position.set(0, storyHeight / 2, -shaftDepth / 2 + 0.03);
    back.name = `Elevator_ShaftGlass_Back_${safeObjectName(lower.levelId)}`;
    back.userData = {
      ...root.userData,
      verticalElementId: `${storyElementId}:panel:back`,
      verticalRole: 'shaft-back-panel',
      shaftGlazingContinuous: true,
      shaftGlazingSpanMm: Math.round(storyHeight * 1_000),
      shaftGlazingFace: 'back',
    };
    root.add(back);
    [-1, 1].forEach((side) => {
      const panel = boxMesh(0.055, storyHeight, shaftDepth - columnSize * 2, glassMaterial);
      panel.position.set(side * (shaftWidth / 2 - 0.03), storyHeight / 2, 0);
      panel.name = `Elevator_ShaftGlass_${side < 0 ? 'Left' : 'Right'}_${safeObjectName(lower.levelId)}`;
      panel.userData = {
        ...root.userData,
        verticalElementId: `${storyElementId}:panel:${side < 0 ? 'left' : 'right'}`,
        verticalRole: `shaft-${side < 0 ? 'left' : 'right'}-panel`,
        shaftGlazingContinuous: true,
        shaftGlazingSpanMm: Math.round(storyHeight * 1_000),
        shaftGlazingFace: side < 0 ? 'left' : 'right',
      };
      root.add(panel);
    });
    const topBeam = boxMesh(shaftWidth, 0.16, 0.12, shaftMaterial);
    topBeam.position.set(0, storyHeight - 0.08, shaftDepth / 2 - 0.06);
    topBeam.name = `Elevator_ShaftHeader_${safeObjectName(upper.levelId)}`;
    topBeam.userData = { ...root.userData, verticalElementId: `${storyElementId}:front-header`, verticalRole: 'shaft-front-header' };
    root.add(topBeam);
  }

  orderedServed.forEach((served, index) => {
    const parent = levelModels.get(served.levelId);
    const level = levels.find((item) => item.id === served.levelId);
    if (!parent || !level) return;
    const root = new THREE.Group();
    root.name = `Vertical_ElevatorLanding_${safeObjectName(design.sourceConnectionId)}_${safeObjectName(served.levelId)}`;
    root.position.set(toSceneX(served.point.xMm / 1_000, project), 0, toSceneZ(served.point.yMm / 1_000, project));
    root.rotation.y = rotation;
    const landingElementId = `${design.id}:landing-enclosure:${served.levelId}`;
    const landingDesign = design.landings.find((landing) => landing.kind === 'lobby' && landing.levelId === served.levelId);
    const stopDesign = design.stops?.find((stop) => stop.levelId === served.levelId);
    const enclosureHeight = storeyHeightForScene(level.height);
    const doorHeight = (design.door.clearHeightMm ?? Math.round(Math.max(0.8, Math.min(2.25, enclosureHeight - 0.25)) * 1_000)) / 1_000;
    const doorWidth = design.door.clearWidthMm / 1_000;
    const jambWidth = 0.12;
    const headerHeight = Math.min(
      (design.door.headerHeightMm ?? 150) / 1_000,
      Math.max(0.04, enclosureHeight - doorHeight),
    );
    const headerTop = doorHeight + headerHeight;
    root.userData = {
      verticalCirculation: true,
      verticalKind: 'elevator',
      verticalConnectionId: design.sourceConnectionId,
      verticalDesignId: design.id,
      verticalElementId: landingElementId,
      elevatorLandingEnclosure: true,
      levelId: served.levelId,
      verticalLandingId: landingDesign?.id,
      verticalStopId: stopDesign?.id,
      landingElevationMm: served.elevationMm,
      centerXMm: served.point.xMm,
      centerYMm: served.point.yMm,
      shaftWidthMm: footprint.widthMm,
      shaftDepthMm: footprint.depthMm,
      doorClearWidthMm: design.door.clearWidthMm,
      enclosureHeightMm: Math.round(enclosureHeight * 1_000),
      levelName: level.name,
      floorLabel: level.name,
      servedLevelIndex: index,
      servedLevelCount: orderedServed.length,
      sourceGeometryUnit: 'mm',
    };
    parent.add(root);
    const leafWidth = doorWidth / 2;
    [-1, 1].forEach((side) => {
      const leaf = renderLod === 'detailed'
        ? roundedBoxMesh(Math.max(0.12, leafWidth - 0.012), doorHeight, 0.045, 0.012, doorMaterial)
        : boxMesh(Math.max(0.12, leafWidth - 0.012), doorHeight, 0.045, doorMaterial);
      leaf.position.set(side * leafWidth / 2, doorHeight / 2 + 0.025, shaftDepth / 2 + 0.035);
      leaf.name = `Elevator_Door_${safeObjectName(served.levelId)}_${side < 0 ? 'L' : 'R'}`;
      leaf.userData = {
        ...root.userData,
        verticalElementId: `${stopDesign?.doorId ?? `${landingElementId}:door`}:leaf:${side < 0 ? 'left' : 'right'}`,
        elevatorDoorSide: side < 0 ? 'left' : 'right',
        elevatorLandingFaceRole: 'door-leaf',
        doorClearWidthMm: design.door.clearWidthMm,
        doorHeightMm: Math.round(doorHeight * 1_000),
        bevelEnhanced: renderLod === 'detailed',
      };
      root.add(leaf);
    });

    const doorFaceZ = shaftDepth / 2 + 0.061;
    const centerJoint = boxMesh(0.012, doorHeight - 0.025, 0.012, jointMaterial);
    centerJoint.position.set(0, doorHeight / 2 + 0.025, doorFaceZ);
    centerJoint.name = `Elevator_DoorCenterJoint_${safeObjectName(served.levelId)}`;
    centerJoint.userData = {
      ...root.userData,
      verticalElementId: `${landingElementId}:door-joint:center`,
      verticalRole: 'elevator-door-center-joint',
      elevatorLandingFaceRole: 'door-center-joint',
      jointWidthMm: 12,
      doorHeightMm: Math.round(doorHeight * 1_000),
    };
    root.add(centerJoint);
    [-1, 1].forEach((side) => {
      const sideName = side < 0 ? 'left' : 'right';
      const pocketJoint = boxMesh(0.012, doorHeight - 0.025, 0.012, jointMaterial);
      pocketJoint.position.set(side * (doorWidth / 2), doorHeight / 2 + 0.025, doorFaceZ);
      pocketJoint.name = `Elevator_DoorPocketJoint_${safeObjectName(served.levelId)}_${side < 0 ? 'L' : 'R'}`;
      pocketJoint.userData = {
        ...root.userData,
        verticalElementId: `${landingElementId}:door-joint:pocket:${sideName}`,
        verticalRole: 'elevator-door-pocket-joint',
        elevatorLandingFaceRole: 'door-pocket-joint',
        jointSide: sideName,
        jointWidthMm: 12,
        doorHeightMm: Math.round(doorHeight * 1_000),
      };
      root.add(pocketJoint);
    });
    const sleeveWidth = Math.max(0.04, (shaftWidth - doorWidth - jambWidth * 2) / 2);
    [-1, 1].forEach((side) => {
      const sideName = side < 0 ? 'left' : 'right';
      const sleeve = boxMesh(sleeveWidth, enclosureHeight, 0.12, shaftMaterial);
      sleeve.position.set(side * (doorWidth / 2 + jambWidth + sleeveWidth / 2), enclosureHeight / 2, shaftDepth / 2 + 0.01);
      sleeve.name = `Elevator_LandingSleeve_${safeObjectName(served.levelId)}_${sideName === 'left' ? 'L' : 'R'}`;
      sleeve.castShadow = true;
      sleeve.receiveShadow = true;
      sleeve.userData = {
        ...root.userData,
        verticalElementId: `${landingElementId}:front-${sideName}-sleeve`,
        elevatorLandingFaceRole: `front-${sideName}-sleeve`,
        sleeveWidthMm: Math.round(sleeveWidth * 1_000),
        enclosureHeightMm: Math.round(enclosureHeight * 1_000),
      };
      root.add(sleeve);
    });
    const overheadHeight = enclosureHeight - headerTop;
    if (overheadHeight > 0.005) {
      const overhead = boxMesh(doorWidth + jambWidth * 2, overheadHeight, 0.12, shaftMaterial);
      overhead.position.set(0, headerTop + overheadHeight / 2, shaftDepth / 2 + 0.01);
      overhead.name = `Elevator_LandingOverheadWall_${safeObjectName(served.levelId)}`;
      overhead.castShadow = true;
      overhead.receiveShadow = true;
      overhead.userData = {
        ...root.userData,
        verticalElementId: `${landingElementId}:door-overhead-wall`,
        elevatorLandingFaceRole: 'door-overhead-wall',
        overheadWallHeightMm: Math.round(overheadHeight * 1_000),
        enclosureHeightMm: Math.round(enclosureHeight * 1_000),
      };
      root.add(overhead);
    }
    [-1, 1].forEach((side) => {
      const jamb = renderLod === 'detailed'
        ? roundedBoxMesh(jambWidth, headerTop, 0.12, 0.012, shaftMaterial)
        : boxMesh(jambWidth, headerTop, 0.12, shaftMaterial);
      jamb.position.set(side * (doorWidth / 2 + jambWidth / 2), headerTop / 2, shaftDepth / 2 + 0.01);
      jamb.name = `Elevator_DoorJamb_${safeObjectName(served.levelId)}_${side < 0 ? 'L' : 'R'}`;
      jamb.userData = {
        ...root.userData,
        verticalElementId: `${landingElementId}:jamb:${side < 0 ? 'left' : 'right'}`,
        elevatorLandingFaceRole: 'door-jamb',
        threeSidedFrame: true,
        bevelEnhanced: renderLod === 'detailed',
      };
      root.add(jamb);
    });
    const header = renderLod === 'detailed'
      ? roundedBoxMesh(doorWidth + jambWidth * 2, headerHeight, 0.12, 0.012, shaftMaterial)
      : boxMesh(doorWidth + jambWidth * 2, headerHeight, 0.12, shaftMaterial);
    header.position.set(0, doorHeight + headerHeight / 2, shaftDepth / 2 + 0.01);
    header.name = `Elevator_DoorHeader_${safeObjectName(served.levelId)}`;
    header.userData = { ...root.userData, verticalElementId: `${landingElementId}:door-header`, elevatorLandingFaceRole: 'door-header', threeSidedFrame: true, bevelEnhanced: renderLod === 'detailed' };
    root.add(header);

    const frameFaceZ = shaftDepth / 2 + 0.082;
    [-1, 1].forEach((side) => {
      const sideName = side < 0 ? 'left' : 'right';
      const trim = renderLod === 'detailed'
        ? roundedBoxMesh(0.052, headerTop, 0.028, 0.007, doorMaterial)
        : boxMesh(0.052, headerTop, 0.028, doorMaterial);
      trim.position.set(side * (doorWidth / 2 + jambWidth / 2), headerTop / 2, frameFaceZ);
      trim.name = `Elevator_VisibleFrameJamb_${safeObjectName(served.levelId)}_${side < 0 ? 'L' : 'R'}`;
      trim.userData = {
        ...root.userData,
        verticalElementId: `${landingElementId}:visible-frame:${sideName}`,
        verticalRole: 'elevator-three-sided-frame',
        elevatorLandingFaceRole: `visible-frame-${sideName}`,
        threeSidedFrame: true,
        bevelEnhanced: renderLod === 'detailed',
      };
      root.add(trim);
    });
    const headerTrim = renderLod === 'detailed'
      ? roundedBoxMesh(doorWidth + jambWidth * 2, 0.052, 0.028, 0.007, doorMaterial)
      : boxMesh(doorWidth + jambWidth * 2, 0.052, 0.028, doorMaterial);
    headerTrim.position.set(0, doorHeight + headerHeight / 2, frameFaceZ);
    headerTrim.name = `Elevator_VisibleFrameHeader_${safeObjectName(served.levelId)}`;
    headerTrim.userData = {
      ...root.userData,
      verticalElementId: `${landingElementId}:visible-frame:header`,
      verticalRole: 'elevator-three-sided-frame',
      elevatorLandingFaceRole: 'visible-frame-header',
      threeSidedFrame: true,
      bevelEnhanced: renderLod === 'detailed',
    };
    root.add(headerTrim);

    addElevatorLandingDevices3D(
      root,
      root.userData,
      design,
      served.levelId,
      level.name,
      index,
      orderedServed.length,
      doorWidth,
      jambWidth,
      sleeveWidth,
      doorHeight,
      headerHeight,
      shaftDepth,
      deviceMaterial,
      lightMaterial,
      lightOffMaterial,
      renderLod,
    );
    const sillDepth = (design.door.sillDepthMm ?? 160) / 1_000;
    const sillGap = (design.door.sillGapMm ?? 30) / 1_000;
    const threshold = boxMesh(doorWidth + 0.16, 0.035, sillDepth, shaftMaterial);
    threshold.position.set(0, 0.018, shaftDepth / 2 + sillGap / 2 + sillDepth / 2);
    threshold.name = `Elevator_Threshold_${safeObjectName(served.levelId)}`;
    threshold.userData = {
      ...root.userData,
      verticalElementId: stopDesign?.sillId ?? `${landingElementId}:threshold`,
      elevatorLandingFaceRole: 'threshold',
      thresholdWidthMm: Math.round((doorWidth + 0.16) * 1_000),
      thresholdDepthMm: design.door.sillDepthMm ?? 160,
      sillGapMm: design.door.sillGapMm ?? 30,
    };
    root.add(threshold);
    const carSill = boxMesh(doorWidth + 0.12, 0.03, sillDepth, doorMaterial);
    carSill.position.set(0, 0.016, shaftDepth / 2 - sillGap / 2 - sillDepth / 2);
    carSill.name = `Elevator_CarSill_${safeObjectName(served.levelId)}`;
    carSill.userData = {
      ...root.userData,
      verticalElementId: `${stopDesign?.sillId ?? `${landingElementId}:threshold`}:car-side`,
      verticalRole: 'elevator-car-sill',
      elevatorLandingFaceRole: 'car-sill',
      sillDepthMm: design.door.sillDepthMm ?? 160,
      sillGapMm: design.door.sillGapMm ?? 30,
    };
    root.add(carSill);
    const thresholdNosing = renderLod === 'detailed'
      ? roundedBoxMesh(doorWidth + 0.2, 0.016, 0.038, 0.006, doorMaterial)
      : boxMesh(doorWidth + 0.2, 0.016, 0.038, doorMaterial);
    thresholdNosing.position.set(0, 0.036, shaftDepth / 2 + sillGap / 2 + sillDepth + 0.019);
    thresholdNosing.name = `Elevator_ThresholdNosing_${safeObjectName(served.levelId)}`;
    thresholdNosing.userData = {
      ...root.userData,
      verticalElementId: `${stopDesign?.sillId ?? `${landingElementId}:threshold`}:nosing`,
      verticalRole: 'elevator-threshold-nosing',
      elevatorLandingFaceRole: 'threshold-nosing',
      thresholdNosingWidthMm: Math.round((doorWidth + 0.2) * 1_000),
      thresholdNosingHeightMm: 16,
      thresholdNosingDepthMm: 38,
      bevelEnhanced: renderLod === 'detailed',
    };
    root.add(thresholdNosing);

    if (index === 0) {
      const carHeight = (design.car.heightMm ?? Math.round(Math.max(0.8, Math.min(2.35, enclosureHeight - 0.35)) * 1_000)) / 1_000;
      const car = roundedBoxMesh(design.car.widthMm / 1_000, carHeight, design.car.depthMm / 1_000, 0.045, carMaterial);
      car.position.set(0, carHeight / 2 + 0.06, 0);
      car.name = `Elevator_Car_${safeObjectName(design.sourceConnectionId)}`;
      car.castShadow = true;
      car.receiveShadow = true;
      car.userData = {
        ...root.userData,
        verticalElementId: `${design.id}:car:${served.levelId}`,
        verticalRole: 'elevator-car',
        elevatorCar: true,
        carWidthMm: design.car.widthMm,
        carDepthMm: design.car.depthMm,
        carHeightMm: design.car.heightMm ?? Math.round(carHeight * 1_000),
      };
      root.add(car);
    }
  });

  const bottomTraversed = orderedTraversed[0];
  const bottomParent = bottomTraversed ? levelModels.get(bottomTraversed.levelId) : undefined;
  if (bottomTraversed && bottomParent && design.pit?.depthMm > 0) {
    const pitDepth = design.pit.depthMm / 1_000;
    const pit = new THREE.Group();
    pit.name = `Vertical_ElevatorPit_${safeObjectName(design.sourceConnectionId)}_${safeObjectName(bottomTraversed.levelId)}`;
    pit.position.set(toSceneX(bottomTraversed.point.xMm / 1_000, project), 0, toSceneZ(bottomTraversed.point.yMm / 1_000, project));
    pit.rotation.y = rotation;
    pit.userData = {
      verticalCirculation: true,
      verticalKind: 'elevator',
      verticalConnectionId: design.sourceConnectionId,
      verticalDesignId: design.id,
      verticalElementId: design.pit.id,
      elevatorPitEnclosure: true,
      levelId: bottomTraversed.levelId,
      pitDepthMm: design.pit.depthMm,
      baseElevationMm: design.pit.baseElevationMm,
      topElevationMm: design.pit.topElevationMm,
      shaftWidthMm: footprint.widthMm,
      shaftDepthMm: footprint.depthMm,
      sourceGeometryUnit: 'mm',
    };
    const wallThickness = 0.12;
    ([
      { role: 'left', width: wallThickness, depth: shaftDepth, x: -shaftWidth / 2 + wallThickness / 2, z: 0 },
      { role: 'right', width: wallThickness, depth: shaftDepth, x: shaftWidth / 2 - wallThickness / 2, z: 0 },
      { role: 'back', width: shaftWidth - wallThickness * 2, depth: wallThickness, x: 0, z: -shaftDepth / 2 + wallThickness / 2 },
      { role: 'front', width: shaftWidth - wallThickness * 2, depth: wallThickness, x: 0, z: shaftDepth / 2 - wallThickness / 2 },
    ] as const).forEach(({ role, width, depth, x, z }) => {
      const wall = boxMesh(width, pitDepth, depth, shaftMaterial);
      wall.position.set(x, -pitDepth / 2, z);
      wall.name = `Elevator_PitWall_${safeObjectName(bottomTraversed.levelId)}_${role}`;
      wall.castShadow = true;
      wall.receiveShadow = true;
      wall.userData = {
        ...pit.userData,
        verticalElementId: `${design.pit.id}:wall:${role}`,
        verticalRole: `elevator-pit-wall-${role}`,
      };
      pit.add(wall);
    });
    const baseSlab = boxMesh(shaftWidth, 0.18, shaftDepth, shaftMaterial);
    baseSlab.position.set(0, -pitDepth + 0.09, 0);
    baseSlab.name = `Elevator_PitBase_${safeObjectName(bottomTraversed.levelId)}`;
    baseSlab.receiveShadow = true;
    baseSlab.userData = {
      ...pit.userData,
      verticalElementId: `${design.pit.id}:base-slab`,
      verticalRole: 'elevator-pit-base-slab',
      thicknessMm: 180,
    };
    pit.add(baseSlab);
    bottomParent.add(pit);
  }

  // The inter-storey shaft segment belongs to its lower level. Without an independently owned
  // top-stop enclosure, active-only presentation at the highest landing hides every side/back
  // wall and leaves the floor penetration visually exposed. Keep the overrun on the top level so
  // viewport, capture and GLB export all share the same fail-safe enclosure.
  const topServed = orderedServed.at(-1);
  const topLevel = topServed ? levels.find((level) => level.id === topServed.levelId) : undefined;
  const topParent = topServed ? levelModels.get(topServed.levelId) : undefined;
  if (topServed && topLevel && topParent) {
    const enclosureHeight = (design.overrun?.heightMm ?? Math.round(storeyHeightForScene(topLevel.height) * 1_000)) / 1_000;
    const overrunId = design.overrun?.id ?? `${design.shaft.id}:overrun:${topServed.levelId}`;
    const overrun = new THREE.Group();
    overrun.name = `Vertical_ElevatorOverrun_${safeObjectName(design.sourceConnectionId)}_${safeObjectName(topServed.levelId)}`;
    overrun.position.set(toSceneX(topServed.point.xMm / 1_000, project), 0, toSceneZ(topServed.point.yMm / 1_000, project));
    overrun.rotation.y = rotation;
    overrun.userData = {
      verticalCirculation: true,
      verticalKind: 'elevator',
      verticalConnectionId: design.sourceConnectionId,
      verticalDesignId: design.id,
      verticalElementId: overrunId,
      elevatorOverrunEnclosure: true,
      levelId: topServed.levelId,
      centerXMm: topServed.point.xMm,
      centerYMm: topServed.point.yMm,
      shaftWidthMm: footprint.widthMm,
      shaftDepthMm: footprint.depthMm,
      enclosureHeightMm: Math.round(enclosureHeight * 1_000),
      baseElevationMm: design.overrun?.baseElevationMm ?? topServed.elevationMm,
      topElevationMm: design.overrun?.topElevationMm ?? topServed.elevationMm + Math.round(enclosureHeight * 1_000),
      doorClearWidthMm: design.door.clearWidthMm,
      frontEnclosureElementIds: [
        `${design.id}:landing-enclosure:${topServed.levelId}:front-left-sleeve`,
        `${design.id}:landing-enclosure:${topServed.levelId}:front-right-sleeve`,
        `${design.id}:landing-enclosure:${topServed.levelId}:door-overhead-wall`,
      ],
      sourceGeometryUnit: 'mm',
    };
    const addEnclosurePanel = (
      width: number,
      height: number,
      depth: number,
      x: number,
      y: number,
      z: number,
      role: string,
      material: THREE.Material,
      glazing = false,
    ) => {
      const panel = boxMesh(width, height, depth, material);
      panel.position.set(x, y, z);
      panel.name = `Elevator_Overrun_${safeObjectName(topServed.levelId)}_${safeObjectName(role)}`;
      panel.castShadow = !glazing;
      panel.receiveShadow = true;
      if (glazing) panel.renderOrder = 4;
      panel.userData = {
        ...overrun.userData,
        verticalElementId: `${overrunId}:${role}`,
        verticalRole: `overrun-${role}`,
        elevatorEnclosureFace: role,
        widthMm: Math.round(width * 1_000),
        heightMm: Math.round(height * 1_000),
        depthMm: Math.round(depth * 1_000),
        shaftGlazingContinuous: glazing,
        shaftGlazingSpanMm: glazing ? Math.round(height * 1_000) : undefined,
        shaftGlazingFace: glazing ? role : undefined,
      };
      overrun.add(panel);
    };
    const overrunFrame = 0.1;
    addEnclosurePanel(0.045, enclosureHeight - 0.2, shaftDepth - overrunFrame * 2, -shaftWidth / 2 + 0.026, enclosureHeight / 2, 0, 'left', glassMaterial, true);
    addEnclosurePanel(0.045, enclosureHeight - 0.2, shaftDepth - overrunFrame * 2, shaftWidth / 2 - 0.026, enclosureHeight / 2, 0, 'right', glassMaterial, true);
    addEnclosurePanel(shaftWidth - overrunFrame * 2, enclosureHeight - 0.2, 0.045, 0, enclosureHeight / 2, -shaftDepth / 2 + 0.026, 'back', glassMaterial, true);
    addEnclosurePanel(shaftWidth, 0.09, shaftDepth, 0, enclosureHeight - 0.045, 0, 'roof-cap', shaftMaterial);
    ([
      { x: -shaftWidth / 2 + overrunFrame / 2, z: -shaftDepth / 2 + overrunFrame / 2, face: 'left', corner: 'left-back' },
      { x: -shaftWidth / 2 + overrunFrame / 2, z: shaftDepth / 2 - overrunFrame / 2, face: 'left', corner: 'left-front' },
      { x: shaftWidth / 2 - overrunFrame / 2, z: -shaftDepth / 2 + overrunFrame / 2, face: 'right', corner: 'right-back' },
      { x: shaftWidth / 2 - overrunFrame / 2, z: shaftDepth / 2 - overrunFrame / 2, face: 'right', corner: 'right-front' },
    ] as const).forEach(({ x, z, face, corner }) => {
      const column = boxMesh(overrunFrame, enclosureHeight, overrunFrame, shaftMaterial);
      column.position.set(x, enclosureHeight / 2, z);
      column.name = `Elevator_OverrunFrame_${safeObjectName(topServed.levelId)}_${corner}`;
      column.castShadow = true;
      column.userData = {
        ...overrun.userData,
        verticalElementId: `${overrunId}:frame:${corner}`,
        verticalRole: 'overrun-frame-column',
        elevatorEnclosureFace: face,
        frameWidthMm: Math.round(overrunFrame * 1_000),
        enclosureHeightMm: Math.round(enclosureHeight * 1_000),
        shaftGlazingContinuous: true,
      };
      overrun.add(column);
    });
    ([
      { width: shaftWidth, depth: overrunFrame, x: 0, z: -shaftDepth / 2 + overrunFrame / 2, face: 'back', edge: 'back' },
      { width: overrunFrame, depth: shaftDepth, x: -shaftWidth / 2 + overrunFrame / 2, z: 0, face: 'left', edge: 'left' },
      { width: overrunFrame, depth: shaftDepth, x: shaftWidth / 2 - overrunFrame / 2, z: 0, face: 'right', edge: 'right' },
    ] as const).forEach(({ width, depth, x, z, face, edge }) => {
      [0.07, enclosureHeight - 0.14].forEach((y, beltIndex) => {
        const belt = boxMesh(width, 0.09, depth, shaftMaterial);
        belt.position.set(x, y, z);
        belt.name = `Elevator_OverrunBelt_${safeObjectName(topServed.levelId)}_${edge}_${beltIndex}`;
        belt.userData = {
          ...overrun.userData,
          verticalElementId: `${overrunId}:belt:${edge}:${beltIndex === 0 ? 'base' : 'head'}`,
          verticalRole: 'overrun-glazing-belt',
          elevatorEnclosureFace: face,
          beltElevationMm: Math.round(y * 1_000),
          shaftGlazingContinuous: true,
        };
        overrun.add(belt);
      });
    });
    const frontReference = new THREE.Group();
    frontReference.name = `Elevator_Overrun_${safeObjectName(topServed.levelId)}_front-reference`;
    frontReference.userData = {
      ...overrun.userData,
      verticalElementId: `${overrunId}:front-reference`,
      verticalRole: 'overrun-front-reference',
      elevatorEnclosureFace: 'front',
      referencedVerticalElementIds: overrun.userData.frontEnclosureElementIds,
    };
    overrun.add(frontReference);
    topParent.add(overrun);
  }
}

function addElevatorLandingDevices3D(
  root: THREE.Group,
  landingUserData: Record<string, unknown>,
  design: ElevatorVerticalConnectionDesign,
  levelId: string,
  floorLabel: string,
  servedLevelIndex: number,
  servedLevelCount: number,
  doorWidth: number,
  jambWidth: number,
  sleeveWidth: number,
  doorHeight: number,
  headerHeight: number,
  shaftDepth: number,
  deviceMaterial: THREE.Material,
  lightMaterial: THREE.Material,
  lightOffMaterial: THREE.Material,
  renderLod: RenderLod,
): void {
  const deviceBaseId = `${design.id}:landing-device:${levelId}`;
  const frontZ = shaftDepth / 2 + 0.112;
  const makeDeviceBody = (width: number, height: number, depth: number, radius: number) => renderLod === 'detailed'
    ? roundedBoxMesh(width, height, depth, radius, deviceMaterial)
    : boxMesh(width, height, depth, deviceMaterial);

  const indicatorId = `${deviceBaseId}:floor-indicator`;
  const indicatorWidth = 0.46;
  const indicatorHeight = Math.max(0.1, Math.min(0.16, headerHeight * 0.9));
  const indicatorY = doorHeight + headerHeight / 2;
  const indicator = makeDeviceBody(indicatorWidth, indicatorHeight, 0.055, 0.014);
  indicator.position.set(0, indicatorY, frontZ);
  indicator.name = `Elevator_FloorIndicator_${safeObjectName(levelId)}`;
  indicator.userData = {
    ...landingUserData,
    verticalElementId: indicatorId,
    verticalRole: 'elevator-floor-indicator',
    elevatorLandingDevice: 'floor-indicator',
    floorLabel,
    servedLevelIndex,
    servedLevelCount,
    mountingHeightMm: Math.round(indicatorY * 1_000),
    widthMm: Math.round(indicatorWidth * 1_000),
    heightMm: Math.round(indicatorHeight * 1_000),
    semanticStableId: indicatorId,
    bevelEnhanced: renderLod === 'detailed',
    detailEmissionEnabled: renderLod === 'detailed',
  };
  root.add(indicator);

  const sevenSegmentDigits: Readonly<Record<string, readonly string[]>> = {
    '0': ['a', 'b', 'c', 'd', 'e', 'f'],
    '1': ['b', 'c'],
    '2': ['a', 'b', 'g', 'e', 'd'],
    '3': ['a', 'b', 'g', 'c', 'd'],
    '4': ['f', 'g', 'b', 'c'],
    '5': ['a', 'f', 'g', 'c', 'd'],
    '6': ['a', 'f', 'g', 'e', 'c', 'd'],
    '7': ['a', 'b', 'c'],
    '8': ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
    '9': ['a', 'b', 'c', 'd', 'f', 'g'],
  };
  const digit = String(servedLevelIndex + 1).slice(-1);
  const activeSegments = new Set(sevenSegmentDigits[digit] ?? sevenSegmentDigits['0']);
  const digitCenterX = -0.075;
  const digitHeight = indicatorHeight * 0.62;
  const digitWidth = Math.min(0.07, digitHeight * 0.72);
  const segmentThickness = Math.max(0.008, Math.min(0.013, indicatorHeight * 0.1));
  const verticalLength = Math.max(0.012, (digitHeight - segmentThickness * 3) / 2);
  const segmentDefinitions = [
    { role: 'a', x: 0, y: digitHeight / 2, width: digitWidth, height: segmentThickness },
    { role: 'g', x: 0, y: 0, width: digitWidth, height: segmentThickness },
    { role: 'd', x: 0, y: -digitHeight / 2, width: digitWidth, height: segmentThickness },
    { role: 'f', x: -digitWidth / 2, y: digitHeight / 4, width: segmentThickness, height: verticalLength },
    { role: 'b', x: digitWidth / 2, y: digitHeight / 4, width: segmentThickness, height: verticalLength },
    { role: 'e', x: -digitWidth / 2, y: -digitHeight / 4, width: segmentThickness, height: verticalLength },
    { role: 'c', x: digitWidth / 2, y: -digitHeight / 4, width: segmentThickness, height: verticalLength },
  ] as const;
  segmentDefinitions.forEach((segment) => {
    const active = activeSegments.has(segment.role);
    const mesh = boxMesh(segment.width, segment.height, 0.01, active ? lightMaterial : lightOffMaterial);
    mesh.position.set(digitCenterX + segment.x, indicatorY + segment.y, frontZ + 0.033);
    mesh.name = `Elevator_FloorDisplaySegment_${safeObjectName(levelId)}_${segment.role}`;
    mesh.userData = {
      ...indicator.userData,
      verticalElementId: `${indicatorId}:segment:${segment.role}`,
      verticalRole: 'elevator-floor-display-segment',
      displaySegment: segment.role,
      displayDigit: digit,
      displayActive: active,
    };
    root.add(mesh);
  });

  const canTravelUp = servedLevelIndex < servedLevelCount - 1 && design.travel.canTravelUp;
  const canTravelDown = servedLevelIndex > 0 && design.travel.canTravelDown;
  ([
    { direction: 'up', y: indicatorY + indicatorHeight * 0.22, active: canTravelUp, rotation: 0 },
    { direction: 'down', y: indicatorY - indicatorHeight * 0.22, active: canTravelDown, rotation: Math.PI },
  ] as const).forEach((lamp) => {
    const mesh = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(0.014, indicatorHeight * 0.13), Math.max(0.028, indicatorHeight * 0.27), renderLod === 'detailed' ? 12 : 3),
      lamp.active ? lightMaterial : lightOffMaterial,
    );
    mesh.position.set(0.105, lamp.y, frontZ + 0.035);
    mesh.rotation.z = lamp.rotation;
    mesh.name = `Elevator_DirectionLamp_${safeObjectName(levelId)}_${lamp.direction}`;
    mesh.userData = {
      ...indicator.userData,
      verticalElementId: `${indicatorId}:direction:${lamp.direction}`,
      verticalRole: 'elevator-direction-lamp',
      travelDirection: lamp.direction,
      lampActive: lamp.active,
    };
    root.add(mesh);
  });

  const callPanelId = `${deviceBaseId}:call-panel`;
  const callPanelMountingHeight = 1.05;
  const callPanelX = doorWidth / 2 + jambWidth + Math.max(0.055, Math.min(0.16, sleeveWidth * 0.5));
  const callPanelWidth = 0.09;
  const callPanelHeight = 0.22;
  const callPanel = makeDeviceBody(callPanelWidth, callPanelHeight, 0.055, 0.015);
  callPanel.position.set(callPanelX, callPanelMountingHeight, frontZ);
  callPanel.name = `Elevator_CallPanel_${safeObjectName(levelId)}`;
  callPanel.userData = {
    ...landingUserData,
    verticalElementId: callPanelId,
    verticalRole: 'elevator-call-panel',
    elevatorLandingDevice: 'call-panel',
    floorLabel,
    servedLevelIndex,
    servedLevelCount,
    mountingHeightMm: 1_050,
    mountingRangeMinimumMm: 900,
    mountingRangeMaximumMm: 1_200,
    widthMm: Math.round(callPanelWidth * 1_000),
    heightMm: Math.round(callPanelHeight * 1_000),
    semanticStableId: callPanelId,
    bevelEnhanced: renderLod === 'detailed',
    detailEmissionEnabled: renderLod === 'detailed',
  };
  root.add(callPanel);
  ([
    { direction: 'up', y: callPanelMountingHeight + 0.047, active: canTravelUp },
    { direction: 'down', y: callPanelMountingHeight - 0.047, active: canTravelDown },
  ] as const).forEach((button) => {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.019, 0.019, 0.012, renderLod === 'detailed' ? 16 : 8),
      button.active ? lightMaterial : lightOffMaterial,
    );
    mesh.rotation.x = Math.PI / 2;
    mesh.position.set(callPanelX, button.y, frontZ + 0.036);
    mesh.name = `Elevator_CallButton_${safeObjectName(levelId)}_${button.direction}`;
    mesh.userData = {
      ...callPanel.userData,
      verticalElementId: `${callPanelId}:button:${button.direction}`,
      verticalRole: 'elevator-call-button',
      callDirection: button.direction,
      buttonActive: button.active,
    };
    root.add(mesh);
  });
}

function addArchitecturalBeam3D(
  root: THREE.Group,
  start: THREE.Vector3,
  end: THREE.Vector3,
  thickness: number,
  material: THREE.Material,
  name: string,
  userData: Record<string, unknown>,
): THREE.Mesh {
  const direction = end.clone().sub(start);
  const length = Math.max(0.001, direction.length());
  const beam = boxMesh(thickness, length, thickness, material);
  beam.position.copy(start).add(end).multiplyScalar(0.5);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  beam.name = name;
  beam.castShadow = true;
  beam.userData = { ...userData };
  root.add(beam);
  return beam;
}

/** Rectangular beam whose local Y axis follows the structural run. */
function addArchitecturalRectBeam3D(
  root: THREE.Group,
  start: THREE.Vector3,
  end: THREE.Vector3,
  width: number,
  depth: number,
  material: THREE.Material,
  name: string,
  userData: Record<string, unknown>,
): THREE.Mesh {
  const direction = end.clone().sub(start);
  const length = Math.max(0.001, direction.length());
  const beam = boxMesh(width, length, depth, material);
  beam.position.copy(start).add(end).multiplyScalar(0.5);
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  beam.name = name;
  beam.castShadow = true;
  beam.receiveShadow = true;
  beam.userData = { ...userData };
  root.add(beam);
  return beam;
}

interface FacadeActualOpeningInterval3D {
  plan: ExteriorOpeningPlan2D;
  startStation: number;
  endStation: number;
  width: number;
}

interface FacadeShellVerticalCut3D {
  id: string;
  shellEdgeIndex: number;
  facadeEdgeId: string;
  elevationId: string;
  startStationMm: number;
  endStationMm: number;
  bottomMm: number;
  topMm: number;
  kind: 'glazing' | 'actual-opening';
  facadeAssemblyElementId?: string;
  sourceOpeningId?: string;
}

interface FacadeShellOpaqueCell3D {
  startStationMm: number;
  endStationMm: number;
  bottomMm: number;
  topMm: number;
}

function facadeShellVerticalCuts3D(
  design: FacadeDesign,
  assembly: FacadeAssembly,
  actualOpenings: readonly FacadeOpeningIntervalMm[],
  boundaryEdges: readonly ExteriorEdge3D[],
): FacadeShellVerticalCut3D[] {
  const elevationById = new Map(design.facadeElevations.map((elevation) => [elevation.id, elevation]));
  const edgeById = new Map(design.edges.map((edge) => [edge.id, edge]));
  const edgeMatch = new Map<string, { shellEdgeIndex: number; reversed: boolean }>();
  design.edges.forEach((facadeEdge) => {
    const candidates = boundaryEdges.map((boundary) => {
      const direct = Math.hypot(facadeEdge.start.x - boundary.start.x, facadeEdge.start.y - boundary.start.y)
        + Math.hypot(facadeEdge.end.x - boundary.end.x, facadeEdge.end.y - boundary.end.y);
      const reverse = Math.hypot(facadeEdge.start.x - boundary.end.x, facadeEdge.start.y - boundary.end.y)
        + Math.hypot(facadeEdge.end.x - boundary.start.x, facadeEdge.end.y - boundary.start.y);
      return { boundary, distance: Math.min(direct, reverse), reversed: reverse < direct };
    }).sort((first, second) => first.distance - second.distance || first.boundary.index - second.boundary.index);
    const selected = candidates[0];
    if (selected && selected.distance <= 0.004) {
      edgeMatch.set(facadeEdge.id, { shellEdgeIndex: selected.boundary.index, reversed: selected.reversed });
    }
  });
  const convert = (
    elevationId: string,
    id: string,
    startStationMm: number,
    endStationMm: number,
    bottomMm: number,
    topMm: number,
    kind: FacadeShellVerticalCut3D['kind'],
    metadata: Pick<FacadeShellVerticalCut3D, 'facadeAssemblyElementId' | 'sourceOpeningId'> = {},
  ): FacadeShellVerticalCut3D | null => {
    const elevation = elevationById.get(elevationId);
    const facadeEdge = elevation ? edgeById.get(elevation.edgeId) : undefined;
    const match = facadeEdge ? edgeMatch.get(facadeEdge.id) : undefined;
    if (!elevation || !facadeEdge || !match) return null;
    const start = match.reversed ? facadeEdge.lengthMm - endStationMm : startStationMm;
    const end = match.reversed ? facadeEdge.lengthMm - startStationMm : endStationMm;
    const clampedStart = Math.max(0, Math.min(facadeEdge.lengthMm, Math.round(start)));
    const clampedEnd = Math.max(0, Math.min(facadeEdge.lengthMm, Math.round(end)));
    const clampedBottom = Math.max(0, Math.min(elevation.heightMm, Math.round(bottomMm)));
    const clampedTop = Math.max(0, Math.min(elevation.heightMm, Math.round(topMm)));
    if (clampedEnd <= clampedStart || clampedTop <= clampedBottom) return null;
    return {
      id,
      shellEdgeIndex: match.shellEdgeIndex,
      facadeEdgeId: facadeEdge.id,
      elevationId,
      startStationMm: clampedStart,
      endStationMm: clampedEnd,
      bottomMm: clampedBottom,
      topMm: clampedTop,
      kind,
      ...metadata,
    };
  };
  const cuts = assembly.elements
    .filter((element) => element.kind === 'glazing')
    .flatMap((element) => {
      const cut = convert(
        element.elevationId,
        `facade-shell-cut:${element.id}`,
        element.rect.xMm,
        element.rect.xMm + element.rect.widthMm,
        element.rect.yMm,
        element.rect.yMm + element.rect.heightMm,
        'glazing',
        { facadeAssemblyElementId: element.id },
      );
      return cut ? [cut] : [];
    });
  actualOpenings.forEach((opening) => {
    const cut = convert(
      opening.elevationId,
      `facade-shell-cut:opening:${opening.sourceId}`,
      opening.startStationMm,
      opening.endStationMm,
      opening.bottomMm,
      opening.topMm,
      'actual-opening',
      { sourceOpeningId: opening.sourceId },
    );
    if (cut) cuts.push(cut);
  });
  return cuts.sort((first, second) => first.shellEdgeIndex - second.shellEdgeIndex
    || first.startStationMm - second.startStationMm
    || first.bottomMm - second.bottomMm
    || first.id.localeCompare(second.id));
}

function facadeShellOpaqueCells3D(
  startStationMm: number,
  endStationMm: number,
  heightMm: number,
  cuts: readonly FacadeShellVerticalCut3D[],
): FacadeShellOpaqueCell3D[] {
  const relevant = cuts.filter((cut) => cut.endStationMm > startStationMm
    && cut.startStationMm < endStationMm
    && cut.topMm > 0
    && cut.bottomMm < heightMm);
  const xBreaks = [...new Set([
    startStationMm,
    endStationMm,
    ...relevant.flatMap((cut) => [
      Math.max(startStationMm, cut.startStationMm),
      Math.min(endStationMm, cut.endStationMm),
    ]),
  ])].sort((a, b) => a - b);
  const yBreaks = [...new Set([
    0,
    heightMm,
    ...relevant.flatMap((cut) => [
      Math.max(0, cut.bottomMm),
      Math.min(heightMm, cut.topMm),
    ]),
  ])].sort((a, b) => a - b);
  const cells: FacadeShellOpaqueCell3D[] = [];
  for (let xIndex = 0; xIndex < xBreaks.length - 1; xIndex += 1) {
    const start = xBreaks[xIndex];
    const end = xBreaks[xIndex + 1];
    if (end - start < 1) continue;
    for (let yIndex = 0; yIndex < yBreaks.length - 1; yIndex += 1) {
      const bottom = yBreaks[yIndex];
      const top = yBreaks[yIndex + 1];
      if (top - bottom < 1) continue;
      const centerX = (start + end) / 2;
      const centerY = (bottom + top) / 2;
      if (relevant.some((cut) => centerX > cut.startStationMm && centerX < cut.endStationMm
        && centerY > cut.bottomMm && centerY < cut.topMm)) continue;
      cells.push({ startStationMm: start, endStationMm: end, bottomMm: bottom, topMm: top });
    }
  }
  return cells;
}

/** Exact viewing-only horizontal union of opaque cells on one shell edge. Do not bridge
 * gaps/openings, partial vertical adjacency or different shell edges/materials. */
export function mergeFastShellOpaqueRows(cells: readonly FacadeShellOpaqueCell3D[]): FacadeShellOpaqueCell3D[] {
  const merged:FacadeShellOpaqueCell3D[]=[];
  [...cells].sort((a,b)=>a.bottomMm-b.bottomMm||a.topMm-b.topMm||a.startStationMm-b.startStationMm||a.endStationMm-b.endStationMm).forEach(cell=>{
    const previous=merged.at(-1);
    if(previous&&previous.bottomMm===cell.bottomMm&&previous.topMm===cell.topMm&&previous.endStationMm===cell.startStationMm)previous.endStationMm=cell.endStationMm;
    else merged.push({...cell});
  });
  return merged;
}

function isFacadeEntranceOpeningPlan3D(plan: ExteriorOpeningPlan2D): boolean {
  return plan.role === 'entrance'
    && plan.opening.kind === 'door'
    && !plan.zoneId.startsWith('authored-exterior-');
}

type FacadeProfileMaterialSet = Readonly<Record<FacadeMaterialRole, THREE.MeshPhysicalMaterial>>;

type FacadeSignStrokePoint = readonly [x: number, y: number];
type FacadeSignStrokePath = readonly FacadeSignStrokePoint[];

/**
 * Dependency-free geometric sans paths. Coordinates are normalized to the fitted glyph advance;
 * overlapping rounded extrusions turn every path into one continuous channel-letter stroke and
 * remain ordinary indexed geometry in GLB.
 */
const FACADE_SIGN_STROKE_GLYPHS: Readonly<Record<string, readonly FacadeSignStrokePath[]>> = {
  A: [[[0.08, 0], [0.5, 1], [0.92, 0]], [[0.25, 0.42], [0.75, 0.42]]],
  B: [[[0.12, 0], [0.12, 1]], [[0.12, 0.96], [0.65, 0.96], [0.86, 0.82], [0.86, 0.62], [0.68, 0.5], [0.12, 0.5]], [[0.68, 0.5], [0.9, 0.36], [0.9, 0.16], [0.7, 0.04], [0.12, 0.04]]],
  C: [[[0.9, 0.84], [0.73, 0.98], [0.28, 0.98], [0.1, 0.8], [0.1, 0.2], [0.28, 0.02], [0.73, 0.02], [0.9, 0.16]]],
  D: [[[0.12, 0], [0.12, 1]], [[0.12, 0.96], [0.62, 0.96], [0.88, 0.75], [0.88, 0.25], [0.62, 0.04], [0.12, 0.04]]],
  E: [[[0.12, 0], [0.12, 1]], [[0.12, 0.96], [0.9, 0.96]], [[0.12, 0.5], [0.76, 0.5]], [[0.12, 0.04], [0.9, 0.04]]],
  F: [[[0.12, 0], [0.12, 1]], [[0.12, 0.96], [0.9, 0.96]], [[0.12, 0.5], [0.76, 0.5]]],
  G: [[[0.9, 0.82], [0.73, 0.98], [0.28, 0.98], [0.1, 0.8], [0.1, 0.2], [0.28, 0.02], [0.73, 0.02], [0.9, 0.2], [0.9, 0.46], [0.58, 0.46]]],
  H: [[[0.12, 0], [0.12, 1]], [[0.88, 0], [0.88, 1]], [[0.12, 0.5], [0.88, 0.5]]],
  I: [[[0.18, 0.96], [0.82, 0.96]], [[0.5, 0.96], [0.5, 0.04]], [[0.18, 0.04], [0.82, 0.04]]],
  J: [[[0.18, 0.96], [0.88, 0.96]], [[0.72, 0.96], [0.72, 0.22], [0.58, 0.04], [0.28, 0.04], [0.12, 0.2]]],
  K: [[[0.12, 0], [0.12, 1]], [[0.88, 0.98], [0.12, 0.45], [0.9, 0.02]]],
  L: [[[0.12, 1], [0.12, 0.04], [0.9, 0.04]]],
  M: [[[0.08, 0], [0.08, 1], [0.5, 0.42], [0.92, 1], [0.92, 0]]],
  N: [[[0.1, 0], [0.1, 1], [0.9, 0], [0.9, 1]]],
  O: [[[0.3, 0.02], [0.12, 0.2], [0.12, 0.8], [0.3, 0.98], [0.7, 0.98], [0.88, 0.8], [0.88, 0.2], [0.7, 0.02], [0.3, 0.02]]],
  P: [[[0.12, 0], [0.12, 1]], [[0.12, 0.96], [0.68, 0.96], [0.88, 0.78], [0.88, 0.62], [0.68, 0.48], [0.12, 0.48]]],
  Q: [[[0.3, 0.02], [0.12, 0.2], [0.12, 0.8], [0.3, 0.98], [0.7, 0.98], [0.88, 0.8], [0.88, 0.2], [0.7, 0.02], [0.3, 0.02]], [[0.58, 0.22], [0.94, -0.04]]],
  R: [[[0.12, 0], [0.12, 1]], [[0.12, 0.96], [0.66, 0.96], [0.88, 0.8], [0.88, 0.62], [0.66, 0.5], [0.12, 0.5]], [[0.58, 0.5], [0.92, 0.02]]],
  S: [[[0.9, 0.84], [0.72, 0.98], [0.28, 0.98], [0.1, 0.82], [0.1, 0.64], [0.28, 0.52], [0.72, 0.48], [0.9, 0.36], [0.9, 0.18], [0.72, 0.02], [0.28, 0.02], [0.1, 0.16]]],
  T: [[[0.08, 0.96], [0.92, 0.96]], [[0.5, 0.96], [0.5, 0.02]]],
  U: [[[0.1, 1], [0.1, 0.22], [0.28, 0.02], [0.72, 0.02], [0.9, 0.22], [0.9, 1]]],
  V: [[[0.08, 1], [0.5, 0.02], [0.92, 1]]],
  W: [[[0.06, 1], [0.24, 0.02], [0.5, 0.52], [0.76, 0.02], [0.94, 1]]],
  X: [[[0.08, 0.98], [0.92, 0.02]], [[0.92, 0.98], [0.08, 0.02]]],
  Y: [[[0.08, 0.98], [0.5, 0.5], [0.92, 0.98]], [[0.5, 0.5], [0.5, 0.02]]],
  Z: [[[0.08, 0.96], [0.92, 0.96], [0.08, 0.04], [0.92, 0.04]]],
  '0': [[[0.3, 0.02], [0.12, 0.2], [0.12, 0.8], [0.3, 0.98], [0.7, 0.98], [0.88, 0.8], [0.88, 0.2], [0.7, 0.02], [0.3, 0.02]], [[0.2, 0.14], [0.8, 0.86]]],
  '1': [[[0.32, 0.78], [0.5, 0.98], [0.5, 0.04]], [[0.24, 0.04], [0.78, 0.04]]],
  '2': [[[0.12, 0.78], [0.28, 0.96], [0.72, 0.96], [0.88, 0.8], [0.88, 0.64], [0.12, 0.04], [0.9, 0.04]]],
  '3': [[[0.12, 0.88], [0.28, 0.98], [0.72, 0.98], [0.88, 0.82], [0.68, 0.52], [0.88, 0.32], [0.88, 0.18], [0.72, 0.02], [0.24, 0.02], [0.1, 0.14]]],
  '4': [[[0.78, 0], [0.78, 1]], [[0.78, 0.4], [0.08, 0.4], [0.62, 1]]],
  '5': [[[0.88, 0.96], [0.16, 0.96], [0.12, 0.52], [0.68, 0.52], [0.88, 0.34], [0.88, 0.18], [0.72, 0.02], [0.24, 0.02], [0.1, 0.14]]],
  '6': [[[0.82, 0.9], [0.68, 0.98], [0.3, 0.98], [0.12, 0.76], [0.12, 0.2], [0.3, 0.02], [0.7, 0.02], [0.88, 0.2], [0.88, 0.4], [0.7, 0.52], [0.12, 0.52]]],
  '7': [[[0.08, 0.96], [0.92, 0.96], [0.36, 0.02]]],
  '8': [[[0.3, 0.5], [0.12, 0.66], [0.12, 0.82], [0.3, 0.98], [0.7, 0.98], [0.88, 0.82], [0.88, 0.66], [0.7, 0.5], [0.3, 0.5], [0.12, 0.34], [0.12, 0.18], [0.3, 0.02], [0.7, 0.02], [0.88, 0.18], [0.88, 0.34], [0.7, 0.5]]],
  '9': [[[0.88, 0.48], [0.3, 0.48], [0.12, 0.62], [0.12, 0.8], [0.3, 0.98], [0.7, 0.98], [0.88, 0.8], [0.88, 0.2], [0.7, 0.02], [0.3, 0.02], [0.16, 0.1]]],
  '-': [[[0.12, 0.5], [0.88, 0.5]]],
  '.': [[[0.48, 0.04], [0.52, 0.04]]],
  '&': [[[0.84, 0.06], [0.24, 0.76], [0.28, 0.96], [0.62, 0.96], [0.72, 0.82], [0.14, 0.24], [0.24, 0.04], [0.7, 0.04], [0.9, 0.28]]],
};

function facadeMicroSurface(profile: Readonly<FacadeMaterialProfile>): ArchitecturalMicroSurface {
  const name = profile.microstructureProfile;
  if (name.includes('timber')) return 'timber';
  if (name.includes('porcelain')) return 'ceramic';
  if (name.includes('brushed')) return 'brushed-metal';
  if (name.includes('powder') || name.includes('anodized') || name.includes('bronze')) return 'powder-coat';
  return 'eggshell';
}

function facadeMaterialMetadata(material: THREE.Material): Record<string, unknown> {
  const profileId = material.userData.facadeMaterialProfileId;
  if (typeof profileId !== 'string') return {};
  return {
    facadeMaterialProfileId: profileId,
    facadeMaterialRole: material.userData.facadeMaterialRole,
    facadeMaterialPreset: material.userData.facadeMaterialPreset,
    facadeGlassType: material.userData.facadeGlassType,
  };
}

function facadeNoiseUnit(seed: number, x: number, y: number): number {
  let hash = seed ^ Math.imul(x + 0x9e37, 0x85ebca6b) ^ Math.imul(y + 0x7f4a, 0xc2b2ae35);
  hash ^= hash >>> 16;
  hash = Math.imul(hash, 0x7feb352d);
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 0x846ca68b);
  hash ^= hash >>> 16;
  return (hash >>> 0) / 0xffff_ffff;
}

function createFacadeNonPeriodicRoughnessTexture(profile: Readonly<FacadeMaterialProfile>): THREE.DataTexture {
  const width = 128;
  const height = 32;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const fine = facadeNoiseUnit(profile.microstructureSeed, x, y);
      const coarse = facadeNoiseUnit(profile.microstructureSeed ^ 0xa53a9d1b, Math.floor(x / 9), Math.floor(y / 7));
      const broad = facadeNoiseUnit(profile.microstructureSeed ^ 0x63d83595, Math.floor(x / 29), Math.floor(y / 13));
      const value = Math.round(210 + fine * 12 + coarse * 20 + broad * 8);
      const offset = (y * width + x) * 4;
      data[offset] = value;
      data[offset + 1] = value;
      data[offset + 2] = value;
      data[offset + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.name = `FacadeNonPeriodicRoughness_${safeObjectName(profile.id)}`;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.userData = {
    facadeNonPeriodicRoughness: true,
    facadeMaterialProfileId: profile.id,
    facadeMaterialMicrostructureSeed: profile.microstructureSeed,
    deterministic: true,
    tileable: false,
    directionalBanding: false,
    roughnessVariationRange: [0.824, 0.98],
  };
  return installRgba8MipChain(texture, 'linear-data', false);
}

function createFacadeProfileMaterial(
  profile: Readonly<FacadeMaterialProfile>,
  renderLod: RenderLod,
): THREE.MeshPhysicalMaterial {
  const glass = profile.role === 'glass';
  const material = new THREE.MeshPhysicalMaterial({
    color: profile.baseTint,
    roughness: profile.roughness,
    metalness: profile.metalness,
    clearcoat: profile.clearcoat,
    clearcoatRoughness: Math.min(0.72, Math.max(0.04, profile.roughness * 0.42)),
    envMapIntensity: profile.environmentIntensity,
    specularIntensity: glass ? 1 : 0.54,
    ...(glass ? {
      transmission: renderLod === 'detailed' ? 0.84 : 0.56,
      transparent: true,
      opacity: renderLod === 'detailed' ? 0.28 : 0.48,
      depthWrite: false,
      side: THREE.DoubleSide,
      thickness: renderLod === 'detailed' ? 0.012 : 0.006,
      ior: 1.5,
    } : {}),
  });
  if (!glass && renderLod === 'detailed') {
    const surface = facadeMicroSurface(profile);
    // A single broad repeat keeps the brushed response continuous without the former facade-wide
    // periodic stripes. The authored profile scalars remain authoritative after map binding.
    applyArchitecturalMicrostructure(material, surface, surface === 'brushed-metal' ? 1.2 : 2.4, surface === 'brushed-metal' ? 1.1 : 2.4);
    material.color.set(profile.baseTint);
    material.roughness = profile.roughness;
    material.metalness = profile.metalness;
    material.clearcoat = profile.clearcoat;
    material.clearcoatRoughness = Math.min(0.72, Math.max(0.04, profile.roughness * 0.42));
    material.envMapIntensity = profile.environmentIntensity;
    if (profile.role === 'accent' && activeArchitecturalBuildPbrQuality !== 'off' && activeArchitecturalBuildTextureSize > 0) {
      material.roughnessMap = createFacadeNonPeriodicRoughnessTexture(profile);
    }
  }
  material.name = `FacadeMaterial_${safeObjectName(profile.id)}`;
  material.userData = {
    ...material.userData,
    facadeMaterialProfileId: profile.id,
    facadeMaterialPreset: profile.preset,
    facadeMaterialRole: profile.role,
    facadeGlassType: profile.glassType,
    facadeMaterialBaseTint: profile.baseTint,
    facadeMaterialRoughness: profile.roughness,
    facadeMaterialMetalness: profile.metalness,
    facadeMaterialClearcoat: profile.clearcoat,
    facadeMaterialEnvironmentIntensity: profile.environmentIntensity,
    facadeMaterialMicrostructureProfile: profile.microstructureProfile,
    facadeMaterialMicrostructureSeed: profile.microstructureSeed,
    facadeNonPeriodicRoughness: profile.role === 'accent',
    facadeDirectionalBanding: false,
  };
  return material;
}

function facadeSignGlyphWidthPermille(glyph: string): number {
  if (/\s/u.test(glyph)) return 340;
  if (/^[\u0021-\u007e]$/u.test(glyph)) return /[MW@#%&]/u.test(glyph) ? 820 : /[ilI1.,'`:;]/u.test(glyph) ? 340 : 620;
  return 1_000;
}

function facadeSignStrokePaths(glyph: string): Readonly<{ paths: readonly FacadeSignStrokePath[]; fallback: boolean }> {
  const authored = FACADE_SIGN_STROKE_GLYPHS[glyph.toUpperCase()];
  if (authored) return { paths: authored, fallback: false };
  const codePoint = glyph.codePointAt(0) ?? 0;
  const frame: FacadeSignStrokePath[] = [
    [[0.12, 0.08], [0.12, 0.92], [0.88, 0.92], [0.88, 0.08], [0.12, 0.08]],
  ];
  if ((codePoint & 1) !== 0) frame.push([[0.18, 0.18], [0.82, 0.82]]);
  if ((codePoint & 2) !== 0) frame.push([[0.82, 0.18], [0.18, 0.82]]);
  if ((codePoint & 4) !== 0) frame.push([[0.5, 0.16], [0.5, 0.84]]);
  if ((codePoint & 7) === 0) frame.push([[0.2, 0.5], [0.8, 0.5]]);
  return { paths: frame, fallback: true };
}

function facadeSignGlyphGeometry(
  paths: readonly FacadeSignStrokePath[],
  width: number,
  height: number,
  depth: number,
  strokeScale = 1,
): THREE.BufferGeometry {
  const strokeWidth = Math.max(0.012, Math.min(height * 0.105, width * 0.18) * strokeScale);
  const parts: THREE.BufferGeometry[] = [];
  paths.forEach((path) => {
    for (let index = 0; index < path.length - 1; index += 1) {
      const start = path[index];
      const end = path[index + 1];
      const startX = (start[0] - 0.5) * width;
      const startY = (start[1] - 0.5) * height;
      const endX = (end[0] - 0.5) * width;
      const endY = (end[1] - 0.5) * height;
      const runX = endX - startX;
      const runY = endY - startY;
      const length = Math.hypot(runX, runY);
      if (length < 0.0005) continue;
      const geometry = new RoundedBoxGeometry(
        length + strokeWidth * 0.22,
        strokeWidth,
        depth,
        2,
        Math.min(strokeWidth * 0.46, depth * 0.42),
      );
      geometry.rotateZ(Math.atan2(runY, runX));
      geometry.translate((startX + endX) / 2, (startY + endY) / 2, 0);
      parts.push(geometry);
    }
  });
  const merged = mergeGeometries(parts, false)
    ?? new THREE.BoxGeometry(Math.max(0.01, width), Math.max(0.01, height), depth);
  parts.forEach((geometry) => geometry.dispose());
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

function addFacadeSignage3D(
  facadeRoot: THREE.Group,
  elevation: FacadeDesign['facadeElevations'][number],
  edge: FacadeDesign['edges'][number],
  tangent: Readonly<{ x: number; y: number }>,
  angle: number,
  project: StoreProject,
  materials: FacadeProfileMaterialSet,
  obstructionIntervalsMm: readonly Readonly<{ startMm: number; endMm: number }>[],
): void {
  if (!elevation.signBand.enabled || !elevation.signBand.signage.text || elevation.signBand.signage.fittedTextWidthMm <= 0) return;
  const signage = elevation.signBand.signage;
  const glyphs = [...signage.text];
  const gapUnits = 80;
  const glyphUnits = glyphs.map(facadeSignGlyphWidthPermille);
  const totalUnits = glyphUnits.reduce((sum, units) => sum + units, 0) + Math.max(0, glyphs.length - 1) * gapUnits;
  if (totalUnits <= 0) return;
  const fittedWidth = signage.fittedTextWidthMm / 1_000;
  const letterHeight = signage.letterHeightMm / 1_000;
  const metresPerUnit = fittedWidth / totalUnits;
  const safeMarginMm = signage.safeMarginMm;
  const obstructions = [...obstructionIntervalsMm]
    .map((interval) => ({ startMm: Math.max(0, interval.startMm), endMm: Math.min(elevation.widthMm, interval.endMm) }))
    .filter((interval) => interval.endMm > interval.startMm)
    .sort((first, second) => first.startMm - second.startMm || first.endMm - second.endMm);
  const clearIntervalsMm: Array<{ startMm: number; endMm: number }> = [];
  let clearStartMm = 0;
  obstructions.forEach((interval) => {
    if (interval.startMm > clearStartMm) clearIntervalsMm.push({ startMm: clearStartMm, endMm: interval.startMm });
    clearStartMm = Math.max(clearStartMm, interval.endMm);
  });
  if (clearStartMm < elevation.widthMm) clearIntervalsMm.push({ startMm: clearStartMm, endMm: elevation.widthMm });
  const clearPlacement = clearIntervalsMm
    .map((interval) => ({
      ...interval,
      usableStartMm: interval.startMm + safeMarginMm,
      usableEndMm: interval.endMm - safeMarginMm,
      usableWidthMm: interval.endMm - interval.startMm - safeMarginMm * 2,
    }))
    .filter((interval) => interval.usableWidthMm >= signage.fittedTextWidthMm)
    // Prefer the widest clear run; ties use the higher station so the entrance remains visually open.
    .sort((first, second) => second.usableWidthMm - first.usableWidthMm || second.startMm - first.startMm)[0];
  const stationMm = clearPlacement
    ? Math.round((clearPlacement.usableStartMm + clearPlacement.usableEndMm) / 2)
    : Math.round(elevation.widthMm / 2);
  const station = stationMm / 1_000;
  const signPoint = {
    x: edge.start.x + tangent.x * station + edge.outwardNormal.x * 0.392,
    y: edge.start.y + tangent.y * station + edge.outwardNormal.y * 0.392,
  };
  const signRoot = new THREE.Group();
  signRoot.name = `Facade_Signage_${safeObjectName(signage.id)}`;
  signRoot.position.set(
    toSceneX(signPoint.x, project),
    elevation.signBand.bottom + elevation.signBand.height / 2,
    toSceneZ(signPoint.y, project),
  );
  signRoot.rotation.y = angle;
  // Exterior boundary rings keep the building interior on their left, so the outward face is
  // the local -Z face after the edge rotation. Mirror the local X axis once at the signage root;
  // otherwise glyph order is correct in data/GLB extras but reads backwards from the street.
  signRoot.scale.x = -1;
  signRoot.userData = {
    ...facadeRoot.userData,
    facadeElementId: signage.id,
    facadeSignageElementId: signage.id,
    facadeRole: 'signage',
    facadeSignText: signage.text,
    facadeSignIllumination: signage.illumination,
    requestedLetterHeightMm: signage.requestedLetterHeightMm,
    letterHeightMm: signage.letterHeightMm,
    fittedTextWidthMm: signage.fittedTextWidthMm,
    signStationMm: stationMm,
    facadeSignPlacement: clearPlacement ? 'clear-of-canopy' : 'band-centre',
    facadeSignReadingFace: 'exterior',
    facadeSignExteriorScaleX: -1,
    fitPermille: signage.fitPermille,
    sourceGeometryUnit: 'mm',
  };
  facadeRoot.add(signRoot);

  const illuminated = signage.illumination !== 'none';
  const letterMaterial = materials.metal.clone();
  letterMaterial.color.set(illuminated ? '#fff4cf' : '#f7ead1');
  letterMaterial.roughness = illuminated ? 0.24 : Math.max(0.3, materials.metal.roughness);
  letterMaterial.emissive.set(illuminated ? '#ffd98a' : '#000000');
  letterMaterial.emissiveIntensity = signage.illumination === 'projected' ? 0.24 : illuminated ? 0.88 : 0;
  letterMaterial.name = `FacadeSignLetters_${safeObjectName(signage.id)}`;
  letterMaterial.userData = {
    ...letterMaterial.userData,
    facadeSourceMaterialProfileId: materials.metal.userData.facadeMaterialProfileId,
    facadeDerivedMaterialId: `facade-sign-face-v1:${signage.illumination}`,
    facadeSignageMaterial: true,
    facadeSignIllumination: signage.illumination,
    facadeSignGlyphStyle: 'continuous-channel-stroke-v1',
  };
  delete letterMaterial.userData.facadeMaterialProfileId;
  delete letterMaterial.userData.facadeMaterialRole;
  delete letterMaterial.userData.facadeMaterialBaseTint;
  delete letterMaterial.userData.facadeMaterialRoughness;
  delete letterMaterial.userData.facadeMaterialMetalness;
  delete letterMaterial.userData.facadeMaterialClearcoat;
  delete letterMaterial.userData.facadeMaterialEnvironmentIntensity;
  const returnMaterial = materials.frame.clone();
  returnMaterial.color.set('#282a27');
  returnMaterial.roughness = 0.36;
  returnMaterial.metalness = 0.72;
  returnMaterial.name = `FacadeSignReturns_${safeObjectName(signage.id)}`;
  returnMaterial.userData = {
    ...returnMaterial.userData,
    facadeSourceMaterialProfileId: materials.frame.userData.facadeMaterialProfileId,
    facadeDerivedMaterialId: 'facade-sign-channel-return-v1',
    facadeSignageMaterial: true,
    facadeSignChannelReturn: true,
    facadeSignGlyphStyle: 'continuous-channel-stroke-v1',
  };
  delete returnMaterial.userData.facadeMaterialProfileId;
  delete returnMaterial.userData.facadeMaterialRole;
  delete returnMaterial.userData.facadeMaterialBaseTint;
  delete returnMaterial.userData.facadeMaterialRoughness;
  delete returnMaterial.userData.facadeMaterialMetalness;
  delete returnMaterial.userData.facadeMaterialClearcoat;
  delete returnMaterial.userData.facadeMaterialEnvironmentIntensity;

  if (signage.illumination === 'backlit' || signage.illumination === 'halo') {
    const glowMaterial = new THREE.MeshPhysicalMaterial({
      color: signage.illumination === 'backlit' ? '#fff1bd' : '#ffd477',
      roughness: 0.5,
      metalness: 0,
      transparent: true,
      opacity: signage.illumination === 'backlit' ? 0.78 : 0.42,
      depthWrite: false,
      emissive: signage.illumination === 'backlit' ? '#ffe3a0' : '#ffc65c',
      emissiveIntensity: signage.illumination === 'backlit' ? 1.15 : 0.82,
    });
    glowMaterial.name = `FacadeSignGlow_${safeObjectName(signage.id)}`;
    glowMaterial.userData = {
      facadeSignLightingProfileId: `facade-sign-light-v1:${signage.illumination}`,
      facadeSignIllumination: signage.illumination,
    };
    const glow = boxMesh(fittedWidth + 0.12, letterHeight + 0.12, 0.012, glowMaterial);
    glow.position.z = -0.026;
    glow.name = `Facade_SignGlow_${safeObjectName(signage.id)}`;
    glow.renderOrder = 3;
    glow.userData = {
      ...signRoot.userData,
      facadeSignageElementId: `${signage.id}:lighting:${signage.illumination}`,
      facadeRole: 'signage-lighting',
      facadeSignLightingRole: signage.illumination === 'backlit' ? 'backlit-diffuser' : 'halo-field',
    };
    signRoot.add(glow);
  }

  let cursor = -fittedWidth / 2;
  glyphs.forEach((glyph, glyphIndex) => {
    const glyphWidth = glyphUnits[glyphIndex] * metresPerUnit;
    if (!/\s/u.test(glyph)) {
      const strokeGlyph = facadeSignStrokePaths(glyph);
      const glyphId = `${signage.id}:glyph:${glyphIndex}:${glyph.codePointAt(0)?.toString(16) ?? '0'}`;
      const glyphX = cursor + glyphWidth / 2;
      const returnId = `${glyphId}:channel-return`;
      const glyphReturn = new THREE.Mesh(
        facadeSignGlyphGeometry(strokeGlyph.paths, glyphWidth, letterHeight, 0.052, 1.28),
        returnMaterial,
      );
      glyphReturn.position.set(glyphX, 0, -0.014);
      glyphReturn.name = `Facade_SignGlyphReturn_${safeObjectName(glyphId)}`;
      glyphReturn.castShadow = true;
      glyphReturn.userData = {
        ...signRoot.userData,
        ...facadeMaterialMetadata(returnMaterial),
        facadeElementId: returnId,
        facadeSignageElementId: returnId,
        facadeRole: 'signage-glyph-return',
        facadeSignGlyph: glyph,
        facadeSignGlyphIndex: glyphIndex,
        facadeSignGlyphStyle: 'continuous-channel-stroke-v1',
        facadeDerivedMaterialId: returnMaterial.userData.facadeDerivedMaterialId,
        facadeSourceMaterialProfileId: returnMaterial.userData.facadeSourceMaterialProfileId,
        facadeSignGlyphFallback: strokeGlyph.fallback ? 'unicode-codepoint-frame-v1' : 'none',
        facadeSignStrokePathCount: strokeGlyph.paths.length,
        channelReturnDepthMm: 52,
      };
      signRoot.add(glyphReturn);
      const glyphMesh = new THREE.Mesh(
        facadeSignGlyphGeometry(strokeGlyph.paths, glyphWidth, letterHeight, 0.026),
        letterMaterial,
      );
      glyphMesh.position.set(glyphX, 0, 0.018);
      glyphMesh.name = `Facade_SignGlyph_${safeObjectName(glyphId)}`;
      glyphMesh.castShadow = true;
      glyphMesh.userData = {
        ...signRoot.userData,
        ...facadeMaterialMetadata(letterMaterial),
        facadeElementId: glyphId,
        facadeSignageElementId: glyphId,
        facadeRole: 'signage-glyph',
        facadeSignGlyph: glyph,
        facadeSignGlyphIndex: glyphIndex,
        facadeSignGlyphStyle: 'continuous-channel-stroke-v1',
        facadeDerivedMaterialId: letterMaterial.userData.facadeDerivedMaterialId,
        facadeSourceMaterialProfileId: letterMaterial.userData.facadeSourceMaterialProfileId,
        facadeSignGlyphFallback: strokeGlyph.fallback ? 'unicode-codepoint-frame-v1' : 'none',
        facadeSignStrokePathCount: strokeGlyph.paths.length,
        channelFaceDepthMm: 26,
        channelReturnElementId: returnId,
        glyphAdvanceMm: Math.round(glyphWidth * 1_000),
      };
      signRoot.add(glyphMesh);
    }
    cursor += glyphWidth + (glyphIndex < glyphs.length - 1 ? gapUnits * metresPerUnit : 0);
  });

  if (signage.illumination === 'projected') {
    [-0.32, 0.32].forEach((fraction, projectorIndex) => {
      const projectorId = `${signage.id}:lighting:projected:${projectorIndex + 1}`;
      const housing = boxMesh(0.09, 0.07, 0.13, materials.frame);
      housing.position.set(fittedWidth * fraction, letterHeight / 2 + 0.12, 0.12);
      housing.rotation.x = -THREE.MathUtils.degToRad(24);
      housing.name = `Facade_SignProjector_${safeObjectName(projectorId)}`;
      housing.userData = {
        ...signRoot.userData,
        ...facadeMaterialMetadata(materials.frame),
        facadeElementId: projectorId,
        facadeSignageElementId: projectorId,
        facadeRole: 'signage-lighting',
        facadeSignLightingRole: 'projector-housing',
      };
      signRoot.add(housing);
      const target = new THREE.Object3D();
      target.position.set(fittedWidth * fraction, 0, 0);
      target.name = `Facade_SignProjectorTarget_${safeObjectName(projectorId)}`;
      target.userData = { exportExcluded: true, ignoreRaycast: true };
      signRoot.add(target);
      const light = new THREE.SpotLight('#ffe8b0', 9, 1.1, THREE.MathUtils.degToRad(38), 0.72, 1.4);
      light.position.copy(housing.position).add(new THREE.Vector3(0, -0.02, 0.04));
      light.target = target;
      light.name = `Facade_SignProjectedLight_${safeObjectName(projectorId)}`;
      light.userData = {
        ...signRoot.userData,
        facadeSignageElementId: `${projectorId}:light`,
        facadeRole: 'signage-lighting',
        facadeSignLightingRole: 'projected-light',
        facadeSignLightingProfileId: 'facade-sign-light-v1:projected',
      };
      signRoot.add(light);
    });
  }
}

type FacadeDesignModelBuildContext = Readonly<{
  root: THREE.Group,
  design: FacadeDesign,
  assembly: FacadeAssembly,
  project: StoreProject,
  renderLod: RenderLod,
  exteriorOpeningPlans: readonly ExteriorOpeningPlan2D[],
  assemblyOpeningIntervals: readonly FacadeOpeningIntervalMm[],
  renderingPolicy?: RenderingPolicy,
  facadeMaterials: FacadeProfileMaterialSet,
}>;

function createFacadeDesignModelBuildContext(
  root: THREE.Group,
  design: FacadeDesign,
  assembly: FacadeAssembly,
  project: StoreProject,
  renderLod: RenderLod,
  exteriorOpeningPlans: readonly ExteriorOpeningPlan2D[],
  assemblyOpeningIntervals: readonly FacadeOpeningIntervalMm[],
  renderingPolicy?: RenderingPolicy,
): FacadeDesignModelBuildContext {
  const profiles = resolveFacadeMaterialProfiles(design.settings.materialPreset, design.settings.glassType);
  const facadeMaterials: FacadeProfileMaterialSet = Object.freeze(Object.fromEntries(
    Object.entries(profiles).map(([role, profile]) => [role, createFacadeProfileMaterial(profile, renderLod)]),
  ) as Record<FacadeMaterialRole, THREE.MeshPhysicalMaterial>);
  return { root, design, assembly, project, renderLod, exteriorOpeningPlans, assemblyOpeningIntervals, renderingPolicy, facadeMaterials };
}

function addFacadeDesignModel3D(
  root: THREE.Group,
  design: FacadeDesign,
  assembly: FacadeAssembly,
  project: StoreProject,
  renderLod: RenderLod,
  exteriorOpeningPlans: readonly ExteriorOpeningPlan2D[],
  assemblyOpeningIntervals: readonly FacadeOpeningIntervalMm[],
  renderingPolicy?: RenderingPolicy,
): void {
  const context = createFacadeDesignModelBuildContext(
    root,
    design,
    assembly,
    project,
    renderLod,
    exteriorOpeningPlans,
    assemblyOpeningIntervals,
    renderingPolicy,
  );
  design.facadeElevations.forEach((elevation) => {
    const facadeRoot = addFacadeDesignElevationModel3D(context, elevation);
    if (renderingPolicy && facadeRoot) consolidateFacadeGeometryForViewport(facadeRoot);
  });
  addFacadeCornerClosures3D(root, design, project, context.facadeMaterials.panel);
}

/** Outer face offsets of the opaque cladding layers, measured from the footprint edge line. */
const FACADE_PANEL_FACE_OFFSET_M = 0.176;
const FACADE_PLINTH_FACE_OFFSET_M = 0.196;

/**
 * Each elevation's cladding spans only its own edge, but sits 80–196 mm outside the edge line,
 * which left an open storey-high notch at every convex corner. A mitred prism per corner closes
 * it; reflex corners already overlap and need nothing.
 */
export function facadeCornerClosureFootprints(
  design: Pick<FacadeDesign, 'edges' | 'facadeElevations'>,
  faceOffsetM: number,
): { edgeIds: [string, string]; points: { x: number; y: number }[] }[] {
  const elevationEdgeIds = new Set(design.facadeElevations.map((elevation) => elevation.edgeId));
  const edges = design.edges.filter((edge) => elevationEdgeIds.has(edge.id));
  const closures: { edgeIds: [string, string]; points: { x: number; y: number }[] }[] = [];
  edges.forEach((first) => {
    const second = edges.find((candidate) => candidate.id !== first.id
      && candidate.ringId === first.ringId
      && Math.hypot(candidate.start.x - first.end.x, candidate.start.y - first.end.y) < 0.002);
    if (!second) return;
    const secondLength = Math.max(1e-6, Math.hypot(second.end.x - second.start.x, second.end.y - second.start.y));
    const secondTangent = { x: (second.end.x - second.start.x) / secondLength, y: (second.end.y - second.start.y) / secondLength };
    // Convex (outside) corner: the next edge turns away from the first edge's outward side.
    if (secondTangent.x * first.outwardNormal.x + secondTangent.y * first.outwardNormal.y > -0.01) return;
    const vertex = first.end;
    const n1 = first.outwardNormal;
    const n2 = second.outwardNormal;
    const denominator = 1 + n1.x * n2.x + n1.y * n2.y;
    const a = { x: vertex.x + n1.x * faceOffsetM, y: vertex.y + n1.y * faceOffsetM };
    const b = { x: vertex.x + n2.x * faceOffsetM, y: vertex.y + n2.y * faceOffsetM };
    const points = denominator > 0.3
      ? [vertex, a, { x: vertex.x + (n1.x + n2.x) * faceOffsetM / denominator, y: vertex.y + (n1.y + n2.y) * faceOffsetM / denominator }, b]
      : [vertex, a, b];
    closures.push({ edgeIds: [first.id, second.id], points });
  });
  return closures;
}

function addFacadeCornerClosures3D(
  root: THREE.Group,
  design: FacadeDesign,
  project: StoreProject,
  material: THREE.Material,
): void {
  const elevationByEdge = new Map(design.facadeElevations.map((elevation) => [elevation.edgeId, elevation]));
  const group = new THREE.Group();
  group.name = 'Facade_CornerClosures';
  const addPrism = (points: { x: number; y: number }[], bottom: number, height: number, name: string, metadata: Record<string, unknown>) => {
    if (height <= 0.005) return;
    const shape = new THREE.Shape(points.map((point) => new THREE.Vector2(toSceneX(point.x, project), -toSceneZ(point.y, project))));
    const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, bottom, 0);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { facadeCornerClosure: true, facadeRole: 'corner-closure', facadeDesignId: design.id, ...metadata };
    group.add(mesh);
  };
  facadeCornerClosureFootprints(design, FACADE_PANEL_FACE_OFFSET_M).forEach(({ edgeIds, points }, index) => {
    const elevations = edgeIds.map((id) => elevationByEdge.get(id)!);
    const heightM = Math.min(...elevations.map((elevation) => elevation.heightMm)) / 1_000;
    addPrism(points, 0, heightM, `Facade_CornerClosure_${index}`, { facadeCornerEdgeIds: edgeIds });
  });
  facadeCornerClosureFootprints(design, FACADE_PLINTH_FACE_OFFSET_M).forEach(({ edgeIds, points }, index) => {
    const plinthHeightM = Math.max(...edgeIds.map((id) => {
      const plinth = elevationByEdge.get(id)!.plinth;
      return plinth.enabled ? plinth.heightMm : 0;
    })) / 1_000;
    addPrism(points, 0, plinthHeightM, `Facade_CornerClosure_Plinth_${index}`, { facadeCornerEdgeIds: edgeIds, facadeCornerZone: 'plinth' });
  });
  if (group.children.length > 0) root.add(group);
}

function addFacadeDesignElevationModel3D(
  context: FacadeDesignModelBuildContext,
  elevation: FacadeDesign['facadeElevations'][number],
): THREE.Group | undefined {
  const {
    root,
    design,
    assembly,
    project,
    exteriorOpeningPlans,
    assemblyOpeningIntervals,
    renderingPolicy,
    facadeMaterials,
  } = context;
  const storeyRole = design.storeyRole;
  const frameMaterial = facadeMaterials.frame;
  const panelMaterial = facadeMaterials.panel;
  const accentMaterial = facadeMaterials.accent;
  const glassMaterial = facadeMaterials.glass;
  const gasketMaterial = facadeMaterials.gasket;
  const revealMaterial = facadeMaterials.panel;

    const edge = design.edges.find((candidate) => candidate.id === elevation.edgeId);
    if (!edge) return undefined;
    const dx = edge.end.x - edge.start.x;
    const dz = edge.end.y - edge.start.y;
    const edgeLength = Math.max(0.001, Math.hypot(dx, dz));
    const tangent = { x: dx / edgeLength, y: dz / edgeLength };
    const angle = -Math.atan2(dz, dx);
    const actualOpeningIntervals: FacadeActualOpeningInterval3D[] = exteriorOpeningPlans.flatMap((plan) => {
      const relativeStart = { x: plan.gap.start.x - edge.start.x, y: plan.gap.start.y - edge.start.y };
      const relativeEnd = { x: plan.gap.end.x - edge.start.x, y: plan.gap.end.y - edge.start.y };
      const startDistance = Math.abs(relativeStart.x * tangent.y - relativeStart.y * tangent.x);
      const endDistance = Math.abs(relativeEnd.x * tangent.y - relativeEnd.y * tangent.x);
      if (startDistance > 0.16 || endDistance > 0.16) return [];
      const firstStation = relativeStart.x * tangent.x + relativeStart.y * tangent.y;
      const secondStation = relativeEnd.x * tangent.x + relativeEnd.y * tangent.y;
      const startStation = THREE.MathUtils.clamp(Math.min(firstStation, secondStation), 0, edgeLength);
      const endStation = THREE.MathUtils.clamp(Math.max(firstStation, secondStation), 0, edgeLength);
      if (endStation - startStation < 0.02) return [];
      return [{ plan, startStation, endStation, width: endStation - startStation }];
    }).sort((first, second) => first.startStation - second.startStation || first.plan.opening.id.localeCompare(second.plan.opening.id));
    const facadeRoot = new THREE.Group();
    facadeRoot.name = `Facade_${safeObjectName(elevation.id)}`;
    const assemblyElevation = assembly.elevations.find((candidate) => candidate.elevationId === elevation.id);
    facadeRoot.userData = {
      facadeDesign: true,
      facadeDesignId: design.id,
      facadeRevision: design.revisionKey,
      facadeAssemblyId: assembly.id,
      facadeAssemblyElevationId: assemblyElevation?.id,
      facadeEdgeId: edge.id,
      facadeElevationId: elevation.id,
      footprintSetId: edge.footprintSetId,
      footprintRegionId: edge.regionId,
      footprintSourceRegionId: edge.sourceRegionId,
      footprintRingId: edge.ringId,
      footprintRingRole: edge.ringRole,
      footprintRingEdgeIndex: edge.edgeIndex,
      sourceGeometryUnit: 'mm',
      primaryFacade: elevation.isPrimary,
      // Explicit primary front elevation ownership includes the glazing, sign, canopy and frame.
      frontFacadeCutaway: elevation.isPrimary && edge.ringRole==='outer' && Math.abs(edge.outwardNormal.x)<=.001 && edge.outwardNormal.y>.999,
      sideFacadeCutaway: edge.ringRole==='outer'&&Math.abs(edge.outwardNormal.y)<=.001?(edge.outwardNormal.x>.999?'right':edge.outwardNormal.x<-.999?'left':undefined):undefined,
      facadeStoreyRole: storeyRole,
      facadeMaterialScheduleId: design.materials.id,
      facadeMaterialPreset: design.settings.materialPreset,
      facadeGlassType: design.settings.glassType,
      facadeMaterialProfileIds: design.materials.profileIds,
      actualOpeningIds: actualOpeningIntervals.map((interval) => interval.plan.opening.id),
      facadeActualOpeningRectsMm: assemblyOpeningIntervals
        .filter((opening) => opening.elevationId === elevation.id)
        .map((opening) => ({
          sourceId: opening.sourceId,
          kind: opening.kind,
          xMm: opening.startStationMm,
          yMm: opening.bottomMm,
          widthMm: opening.endStationMm - opening.startStationMm,
          heightMm: opening.topMm - opening.bottomMm,
        })),
      facadeAssemblyAreaMm2: assemblyElevation?.assemblyAreaMm2,
      facadePartitionAreaMm2: assemblyElevation?.partitionAreaMm2,
      facadePartitionAreaErrorMm2: assemblyElevation?.partitionAreaErrorMm2,
      facadeTargetGlazingAreaMm2: assemblyElevation?.targetGlazingAreaMm2,
      facadeAchievedGlazingAreaMm2: assemblyElevation?.achievedGlazingAreaMm2,
      facadeTargetGlazingPermille: assemblyElevation?.targetGlazingPermille,
      facadeAchievedGlazingPermille: assemblyElevation?.achievedGlazingPermille,
      facadeGlazingVariancePermille: assemblyElevation?.glazingVariancePermille,
      facadeGlazingConstrained: assemblyElevation?.glazingConstrained,
    };
    root.add(facadeRoot);
    const addFacadeBox = (
      station: number,
      bottom: number,
      width: number,
      height: number,
      depth: number,
      outwardOffset: number,
      material: THREE.Material,
      name: string,
      metadata: Record<string, unknown> = {},
    ) => {
      if (width <= 0.005 || height <= 0.005 || depth <= 0.003) return undefined;
      const point = {
        x: edge.start.x + tangent.x * station + edge.outwardNormal.x * outwardOffset,
        y: edge.start.y + tangent.y * station + edge.outwardNormal.y * outwardOffset,
      };
      const mesh = boxMesh(width, height, depth, material);
      mesh.position.set(toSceneX(point.x, project), bottom + height / 2, toSceneZ(point.y, project));
      mesh.rotation.y = angle;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = name;
      mesh.userData = { ...facadeRoot.userData, ...facadeMaterialMetadata(material), ...metadata };
      facadeRoot.add(mesh);
      return mesh;
    };

    const assemblyElements = assembly.elements.filter((element) => element.elevationId === elevation.id);
    const assemblyFacadeRole = (element: FacadeAssemblyElement): string => {
      if (element.kind === 'glazing') return 'glazing';
      if (element.kind === 'opaque-panel') return 'bay-panel';
      if (element.kind === 'plinth') {
        return elevation.isPrimary ? 'plinth' : 'envelope-plinth';
      }
      if (element.kind === 'canopy-top' && element.sourceOpeningId) return 'entrance-canopy';
      if (element.kind === 'canopy-top') return 'awning';
      return `assembly-${element.kind}`;
    };
    const assemblyMaterial = (element: FacadeAssemblyElement): { material: THREE.Material; layer: string } => {
      if (element.kind === 'glazing') return { material: glassMaterial, layer: 'glass' };
      if (element.kind === 'gasket') return { material: gasketMaterial, layer: 'gasket' };
      if (element.kind === 'opaque-panel' || element.kind === 'plinth' || element.kind === 'spandrel') return { material: panelMaterial, layer: 'panel' };
      if (element.kind === 'reveal') return { material: revealMaterial, layer: 'reveal' };
      if (element.kind.startsWith('frame-')) return { material: frameMaterial, layer: 'frame' };
      if (element.kind === 'canopy-soffit') return { material: facadeMaterials.soffit, layer: 'soffit' };
      if (element.kind === 'flashing' || element.kind === 'drip' || element.kind === 'canopy-support'
        || element.kind === 'canopy-gutter' || element.kind === 'canopy-nose') {
        return { material: facadeMaterials.metal, layer: 'metal' };
      }
      return { material: accentMaterial, layer: 'accent' };
    };
    type FacadeAssemblyBatchEntry = Readonly<{
      station: number;
      bottom: number;
      width: number;
      height: number;
      depth: number;
      outwardOffset: number;
      metadata: Record<string, unknown>;
    }>;
    type FacadeAssemblyBatch = {
      material: THREE.Material;
      materialLayer: string;
      entries: FacadeAssemblyBatchEntry[];
    };
    // The live viewport keeps the exact authored rectangles and material response, but collapses
    // the hundreds of repeated box draw calls into one instanced draw per material/elevation.
    // Artifact builds omit a rendering policy and therefore retain the complete element hierarchy.
    const assemblyBatches = new Map<string, FacadeAssemblyBatch>();
    const queueFacadeAssemblyInstance = (
      material: THREE.Material,
      materialLayer: string,
      entry: FacadeAssemblyBatchEntry,
    ) => {
      const batch = assemblyBatches.get(materialLayer) ?? { material, materialLayer, entries: [] };
      batch.entries.push(entry);
      assemblyBatches.set(materialLayer, batch);
    };
    assemblyElements.forEach((element) => {
      const sourceOpeningPlan = element.sourceOpeningId
        ? actualOpeningIntervals.find((interval) => interval.plan.opening.id === element.sourceOpeningId)?.plan
        : undefined;
      const station = (element.rect.xMm + element.rect.widthMm / 2) / 1_000;
      const bottom = element.rect.yMm / 1_000;
      const width = element.rect.widthMm / 1_000;
      const height = element.rect.heightMm / 1_000;
      const materialInfo = assemblyMaterial(element);
      const metadata = {
        facadeElementId: element.id,
        facadeAssemblyId: assembly.id,
        facadeAssemblyElementId: element.id,
        facadeAssemblyElementKind: element.kind,
        facadeAssemblyElementRole: element.role,
        facadeAssemblyLayer: element.layer,
        facadeMaterialLayer: materialInfo.layer,
        facadeRole: assemblyFacadeRole(element),
        facadeBayId: element.bayId,
        facadeSegmentId: element.segmentId,
        facadeEdgeId: edge.id,
        facadeElevationId: elevation.id,
        facadeAssemblyRectMm: { ...element.rect },
        xMm: element.rect.xMm,
        yMm: element.rect.yMm,
        widthMm: element.rect.widthMm,
        heightMm: element.rect.heightMm,
        startStationMm: element.rect.xMm,
        endStationMm: element.rect.xMm + element.rect.widthMm,
        depthMm: element.depthMm,
        projectionMm: element.projectionMm,
        thicknessMm: element.thicknessMm,
        slopePercent: element.slopePercent,
        sourceOpeningId: element.sourceOpeningId,
        sourceZoneId: sourceOpeningPlan?.zoneId,
        sourceGeometryUnit: 'mm',
      };
      const safeId = safeObjectName(element.id);
      if (element.layer === 'canopy') {
        const projection = Math.max(0.08, (element.projectionMm ?? 700) / 1_000);
        const thickness = Math.max(0.012, (element.thicknessMm ?? element.depthMm) / 1_000);
        if (element.kind === 'canopy-fascia' || element.kind === 'canopy-nose'
          || element.kind === 'canopy-gutter' || (element.kind === 'drip' && element.role === 'canopy-drip')) {
          addFacadeBox(
            station,
            bottom,
            width,
            height,
            thickness,
            0.08 + projection + thickness / 2,
            materialInfo.material,
            `Facade_Assembly_${safeObjectName(element.kind)}_${safeId}`,
            { ...metadata, shadowGapMm: 0 },
          );
          return;
        }
        const canopy = addFacadeBox(
          station,
          bottom,
          width,
          Math.max(thickness, Math.min(height, 0.08)),
          projection,
          0.08 + projection / 2,
          materialInfo.material,
          `Facade_Assembly_${safeObjectName(element.kind)}_${safeId}`,
          { ...metadata, shadowGapMm: 0 },
        );
        if (canopy && element.kind === 'canopy-top' && element.slopePercent) {
          canopy.rotation.x = -Math.atan(element.slopePercent / 100);
          canopy.userData.facadeCanopySlopedTop = true;
        }
        return;
      }
      const physicalDepth = element.kind === 'glazing' ? 0.024 : Math.max(0.008, element.depthMm / 1_000);
      const outwardOffset = element.kind === 'glazing'
        ? 0.124
        : element.kind === 'gasket'
          ? 0.158
          : element.kind === 'flashing' || element.kind === 'drip'
            ? 0.08 + Math.max(0.025, (element.projectionMm ?? 45) / 1_000) + physicalDepth / 2
            : 0.08 + physicalDepth / 2 + (element.layer === 'trim' ? 0.026 : 0.006);
      const shellOuterFaceOffsetMm = 80;
      const layerCenterOffsetMm = Math.round(outwardOffset * 1_000);
      const layerBackFaceOffsetMm = Math.round((outwardOffset - physicalDepth / 2) * 1_000);
      const meshMetadata = {
        ...metadata,
        facadePhysicalDepthMm: Math.round(physicalDepth * 1_000),
        facadeShellOuterFaceOffsetMm: shellOuterFaceOffsetMm,
        facadeLayerCenterOffsetMm: layerCenterOffsetMm,
        facadeLayerBackFaceOffsetMm: layerBackFaceOffsetMm,
        shadowGapMm: Math.max(0, layerBackFaceOffsetMm - shellOuterFaceOffsetMm),
      };
      if (renderingPolicy) {
        queueFacadeAssemblyInstance(materialInfo.material, materialInfo.layer, {
          station,
          bottom,
          width,
          height,
          depth: physicalDepth,
          outwardOffset,
          metadata: meshMetadata,
        });
        return;
      }
      const assemblyMesh = addFacadeBox(
        station,
        bottom,
        width,
        height,
        physicalDepth,
        outwardOffset,
        materialInfo.material,
        `Facade_Assembly_${safeObjectName(element.kind)}_${safeId}`,
        meshMetadata,
      );
      if (assemblyMesh && element.kind === 'glazing') {
        assemblyMesh.castShadow = false;
        assemblyMesh.renderOrder = 4;
        assemblyMesh.userData.transmissionShadowMode = 'clear-aperture';
      }
    });
    assemblyBatches.forEach((batch) => {
      if (batch.entries.length === 0) return;
      const geometry = new THREE.BoxGeometry(1, 1, 1);
      geometry.name = `Facade_AssemblyBatchGeometry_${safeObjectName(elevation.id)}_${safeObjectName(batch.materialLayer)}`;
      const instances = new THREE.InstancedMesh(geometry, batch.material, batch.entries.length);
      instances.name = `Facade_AssemblyBatch_${safeObjectName(elevation.id)}_${safeObjectName(batch.materialLayer)}`;
      const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, angle, 0));
      const matrix = new THREE.Matrix4();
      batch.entries.forEach((entry, instanceId) => {
        const point = {
          x: edge.start.x + tangent.x * entry.station + edge.outwardNormal.x * entry.outwardOffset,
          y: edge.start.y + tangent.y * entry.station + edge.outwardNormal.y * entry.outwardOffset,
        };
        matrix.compose(
          new THREE.Vector3(toSceneX(point.x, project), entry.bottom + entry.height / 2, toSceneZ(point.y, project)),
          rotation,
          new THREE.Vector3(entry.width, entry.height, entry.depth),
        );
        instances.setMatrixAt(instanceId, matrix);
      });
      instances.instanceMatrix.setUsage(THREE.StaticDrawUsage);
      instances.instanceMatrix.needsUpdate = true;
      instances.computeBoundingBox();
      instances.computeBoundingSphere();
      const instanceMetadata = batch.entries.map((entry) => entry.metadata);
      instances.userData = {
        ...facadeRoot.userData,
        ...facadeMaterialMetadata(batch.material),
        facadeAssemblyBatch: true,
        facadeAssemblyBatchVersion: 'material-elevation-instancing-v1',
        facadeAssemblyInstanceCount: batch.entries.length,
        facadeAssemblyInstanceMetadata: instanceMetadata,
        facadeAssemblyElementIds: instanceMetadata.map((metadata) => metadata.facadeAssemblyElementId),
        facadeAssemblyElementKinds: instanceMetadata.map((metadata) => metadata.facadeAssemblyElementKind),
        facadeAssemblyRectsMm: instanceMetadata.map((metadata) => metadata.facadeAssemblyRectMm),
        facadeMaterialLayer: batch.materialLayer,
        facadeRole: 'assembly-batch',
        sourceGeometryUnit: 'mm',
      };
      const glassBatch = batch.materialLayer === 'glass';
      instances.castShadow = !glassBatch;
      instances.receiveShadow = true;
      if (glassBatch) {
        instances.renderOrder = 4;
        instances.userData.transmissionShadowMode = 'clear-aperture';
      }
      facadeRoot.add(instances);
    });

    const baseStorey = storeyRole === 'base';
    const signBottom = baseStorey && elevation.signBand.enabled ? elevation.signBand.bottom : elevation.height;
    if (baseStorey && elevation.plinth.enabled && assemblyElements.length === 0) {
      const plinthSegments = actualOpeningIntervals.reduce(
        (segments, opening) => segments.flatMap((segment) => {
          if (opening.endStation <= segment.start || opening.startStation >= segment.end) return [segment];
          const split: { start: number; end: number }[] = [];
          if (opening.startStation - segment.start > 0.02) split.push({ start: segment.start, end: opening.startStation });
          if (segment.end - opening.endStation > 0.02) split.push({ start: opening.endStation, end: segment.end });
          return split;
        }),
        [{ start: 0, end: edge.length }],
      );
      plinthSegments.forEach((segment, segmentIndex) => {
        const segmentWidth = segment.end - segment.start;
        const elementId = `${elevation.plinth.id}:clear-segment:${segmentIndex}:${Math.round(segment.start * 1_000)}-${Math.round(segment.end * 1_000)}`;
        addFacadeBox(
          (segment.start + segment.end) / 2,
          0,
          segmentWidth,
          elevation.plinth.height,
          0.12,
          0.105,
          panelMaterial,
          `Facade_Plinth_${safeObjectName(elementId)}`,
          {
            facadeElementId: elementId,
            facadeRole: 'plinth',
            startStationMm: Math.round(segment.start * 1_000),
            endStationMm: Math.round(segment.end * 1_000),
          },
        );
      });
    }
    if (baseStorey && elevation.signBand.enabled) {
      addFacadeBox(edge.length / 2, elevation.signBand.bottom, edge.length, elevation.signBand.height, 0.135, 0.305, accentMaterial, `Facade_SignBand_${safeObjectName(elevation.id)}`, {
        facadeElementId: elevation.signBand.id,
        facadeRole: 'sign-band',
        facadeSignageId: elevation.signBand.signage.id,
      });
      const revealHeight = Math.min(0.055, elevation.signBand.height * 0.12);
      addFacadeBox(edge.length / 2, elevation.signBand.bottom + elevation.signBand.height * 0.48, edge.length * 0.88, revealHeight, 0.145, 0.19, frameMaterial, `Facade_SignReveal_${safeObjectName(elevation.id)}`, { facadeRole: 'sign-reveal' });
      addFacadeSignage3D(
        facadeRoot,
        elevation,
        edge,
        tangent,
        angle,
        project,
        facadeMaterials,
        assemblyElements
          .filter((element) => element.kind === 'canopy-top')
          .map((element) => ({
            startMm: element.rect.xMm,
            endMm: element.rect.xMm + element.rect.widthMm,
          })),
      );
    }
    if (!baseStorey) {
      const corniceHeight = storeyRole === 'top' ? 0.15 : 0.085;
      const corniceDepth = storeyRole === 'top' ? 0.32 : 0.2;
      const corniceBottom = storeyRole === 'top'
        ? Math.max(0, elevation.height - corniceHeight)
        : Math.min(Math.max(2.18, elevation.height * 0.72), Math.max(0, elevation.height - corniceHeight - 0.12));
      const corniceRole = storeyRole === 'top' ? 'top-cornice' : 'eyebrow-cornice';
      addFacadeBox(
        edge.length / 2,
        corniceBottom,
        edge.length,
        corniceHeight,
        corniceDepth,
        corniceDepth / 2 + 0.08,
        accentMaterial,
        `Facade_${storeyRole === 'top' ? 'TopCornice' : 'EyebrowCornice'}_${safeObjectName(elevation.id)}`,
        {
          facadeElementId: `${elevation.id}:${corniceRole}`,
          facadeRole: corniceRole,
          facadeStoreyRole: storeyRole,
          projectionMm: Math.round(corniceDepth * 1_000),
        },
      );
    }
    const glazedBottom = baseStorey && elevation.plinth.enabled ? elevation.plinth.height : 0.1;
    const glazedTop = Math.max(glazedBottom + 0.1, signBottom - 0.06);
    if (assemblyElements.length === 0) elevation.bays.forEach((bay) => {
      if (bay.role === 'opening') return;
      const visibleSegments = actualOpeningIntervals.reduce(
        (segments, opening) => segments.flatMap((segment) => {
          if (opening.endStation <= segment.start || opening.startStation >= segment.end) return [segment];
          const split: { start: number; end: number }[] = [];
          if (opening.startStation - segment.start > 0.02) split.push({ start: segment.start, end: opening.startStation });
          if (segment.end - opening.endStation > 0.02) split.push({ start: opening.endStation, end: segment.end });
          return split;
        }),
        [{ start: bay.startStation, end: bay.endStation }],
      );
      visibleSegments.forEach((segment, segmentIndex) => {
        const segmentWidth = segment.end - segment.start;
        const centerStation = (segment.start + segment.end) / 2;
        const segmentId = `${bay.id}:clear-segment:${segmentIndex}:${Math.round(segment.start * 1_000)}-${Math.round(segment.end * 1_000)}`;
        addFacadeBox(centerStation, glazedBottom, segmentWidth * 0.94, glazedTop - glazedBottom, 0.075, 0.095, panelMaterial, `Facade_BayPanel_${safeObjectName(segmentId)}`, {
          facadeElementId: segmentId,
          facadeBayId: bay.id,
          facadeRole: 'bay-panel',
          startStationMm: Math.round(segment.start * 1_000),
          endStationMm: Math.round(segment.end * 1_000),
        });
        const glazingWidth = Math.max(0, segmentWidth * design.settings.targetGlazingRatio - 0.08);
        if (glazingWidth > 0.18) addFacadeBox(centerStation, glazedBottom + 0.08, glazingWidth, Math.max(0.12, glazedTop - glazedBottom - 0.16), 0.028, 0.145, glassMaterial, `Facade_Glazing_${safeObjectName(segmentId)}`, {
          facadeElementId: `${elevation.glazing.id}:${segmentId}`,
          facadeBayId: bay.id,
          facadeRole: 'glazing',
          startStationMm: Math.round(segment.start * 1_000),
          endStationMm: Math.round(segment.end * 1_000),
        });
      });
    });
    // LOD may simplify the mullion material/mesh implementation, but the authored module count,
    // stations and stable ids are semantic facade data and must remain identical in edit/fast,
    // detailed viewport and GLB output.
    elevation.mullions.forEach((mullion) => {
      if (actualOpeningIntervals.some((opening) => mullion.station >= opening.startStation - 0.02 && mullion.station <= opening.endStation + 0.02)) return;
      addFacadeBox(mullion.station, mullion.bottom, 0.055, Math.max(0.08, mullion.top - mullion.bottom), 0.105, 0.31, frameMaterial, `Facade_Mullion_${safeObjectName(mullion.id)}`, {
        facadeElementId: mullion.id,
        facadeRole: 'mullion',
        mullionRole: mullion.role,
        stationMm: mullion.stationMm,
      });
    });
    if (baseStorey) {
      actualOpeningIntervals.filter((opening) => isFacadeEntranceOpeningPlan3D(opening.plan)).forEach((opening) => {
        const portalId = `${design.id}:entrance-portal:${opening.plan.opening.id}`;
        const frameWidth = Math.min(0.11, Math.max(0.065, opening.width * 0.045));
        const openingBottom = Math.max(0, opening.plan.wall.baseOffset + opening.plan.opening.sillHeight);
        const openingTop = Math.min(elevation.height - 0.12, openingBottom + opening.plan.opening.height);
        const frameHeight = Math.max(0.3, openingTop - openingBottom);
        ([
          { station: opening.startStation - frameWidth / 2, role: 'left-vertical-frame' },
          { station: opening.endStation + frameWidth / 2, role: 'right-vertical-frame' },
        ] as const).forEach(({ station, role }) => {
          addFacadeBox(
            THREE.MathUtils.clamp(station, frameWidth / 2, edge.length - frameWidth / 2),
            openingBottom,
            frameWidth,
            frameHeight,
            0.12,
            0.19,
            frameMaterial,
            `Facade_EntrancePortal_${safeObjectName(opening.plan.opening.id)}_${role === 'left-vertical-frame' ? 'L' : 'R'}`,
            {
              facadeElementId: `${portalId}:${role}`,
              facadeRole: 'entrance-vertical-frame',
              facadeEntranceRole: role,
              sourceOpeningId: opening.plan.opening.id,
              sourceZoneId: opening.plan.zoneId,
              openingWidthMm: Math.round(opening.width * 1_000),
              startStationMm: Math.round(opening.startStation * 1_000),
              endStationMm: Math.round(opening.endStation * 1_000),
            },
          );
        });
        addFacadeBox(
          (opening.startStation + opening.endStation) / 2,
          openingTop,
          opening.width + frameWidth * 2,
          0.11,
          0.12,
          0.19,
          frameMaterial,
          `Facade_EntrancePortal_${safeObjectName(opening.plan.opening.id)}_Header`,
          {
            facadeElementId: `${portalId}:header`,
            facadeRole: 'entrance-header',
            sourceOpeningId: opening.plan.opening.id,
            sourceZoneId: opening.plan.zoneId,
            openingWidthMm: Math.round(opening.width * 1_000),
          },
        );
      });
    }
  return facadeRoot;
}

type StoreModelBuildInput = Readonly<{
  modelRoot: THREE.Group;
  helperRoot: THREE.Group;
  project: StoreProject;
  levelId: string;
  zones: Zone[];
  fixtures: Fixture[];
  obstacles: Obstacle[];
  walls: Wall[];
  openings: Opening[];
  ceilings: Ceiling[];
  materials: MaterialDefinition[];
  viewSettings: ViewSettings;
  selection: Selection;
  renderLod: RenderLod;
  maxAnisotropy: number;
  includeContextGround: boolean;
  floorMaterialFactory: typeof createProceduralFloorMaterial;
  renderingPolicy?: RenderingPolicy;
  floorPenetrations: readonly VerticalFloorPenetration3D[];
  facadeStoreyRole: FacadeStoreyRole;
}>;

function deriveStoreModelBuildPlan(input: StoreModelBuildInput) {
  const {
    project,
    levelId,
    zones,
    walls,
    openings,
    viewSettings,
    renderingPolicy,
    facadeStoreyRole,
  } = input;
  const floorElevation = project.floorElevation ?? 0;
  const floorThickness = 0.16;
  const allowEssentialPbr = !renderingPolicy || shouldCreateRenderingResource(renderingPolicy, { kind: 'pbr-map', importance: 'essential' });
  const allowEnhancementPbr = !renderingPolicy || shouldCreateRenderingResource(renderingPolicy, { kind: 'pbr-map', importance: 'enhancement' });
  const allowDecorativeDetails = !renderingPolicy || renderingPolicy.features.decorativeDetails;
  const allowVisualizationStaging = allowDecorativeDetails
    && viewTemplateAllowsVisualizationStaging(viewSettings.template);
  const allowContactShadows = !renderingPolicy || renderingPolicy.features.contactShadows;
  const contactShadowBudget: ContactShadowBudget = {
    remaining: allowContactShadows ? renderingPolicy?.budgets.maxContactShadowInstances ?? Number.POSITIVE_INFINITY : 0,
  };
  const allowShellShadows = !renderingPolicy || renderingPolicy.features.shellShadows;
  const normalizedFootprint = project.footprint ? normalizeProjectFootprintV4(project) : null;
  const footprintSet = normalizedFootprint?.ok
    ? resolveFootprintSetV4(normalizedFootprint.model, levelId)
    : undefined;
  const invalidAuthoritativeFootprint = normalizedFootprint !== null && !normalizedFootprint.ok;
  const resolvedLegacyShell = invalidAuthoritativeFootprint
    ? null
    : resolvedLegacyShellPolygon3D(project, footprintSet);
  const hasLegacyPolygonShell = Array.isArray(resolvedLegacyShell);
  const hasComplexFootprint = resolvedLegacyShell === null;
  const legacyShellProject: StoreProject = hasLegacyPolygonShell
    ? { ...project, shellPolygon: resolvedLegacyShell.map((point) => ({ ...point })) }
    : project;
  const presentationView = viewSettings.template === 'presentation' || viewSettings.template === 'walkthrough';
  const wallHeight = storeyHeightForScene(project.ceilingHeight);
  const wallThickness = 0.16;
  // Complex shells use the same exterior-opening plan as the 2D editor/export. Derive this
  // independently of visibility/LOD so editing-fast and an opening-layer toggle cannot heal the
  // physical wall gap. Authored exterior walls are represented by the shell below, then reused
  // only as opening hosts to avoid coincident wall solids and z-fighting.
  const authoritativeExteriorOpeningPlans = invalidAuthoritativeFootprint
    ? []
    : deriveExteriorOpeningPlans2D({ project, zones, walls, openings, levelId });
  const footprintBoundaryEdges = hasComplexFootprint && footprintSet ? footprintBoundaryEdges3D(footprintSet) : [];
  const exteriorAuthoredArchitecture = invalidAuthoritativeFootprint
    ? { wallIds: new Set<string>(), openingPlans: [] as ExteriorOpeningPlan2D[] }
    : hasLegacyPolygonShell
      ? deriveExteriorAuthoredOpeningPlans3D(legacyShellProject, walls, openings, authoritativeExteriorOpeningPlans)
      : hasComplexFootprint && footprintSet
        ? deriveExteriorAuthoredOpeningPlans3D(project, walls, openings, authoritativeExteriorOpeningPlans, footprintBoundaryEdges)
        : deriveExteriorAuthoredOpeningPlans3D(project, walls, openings, authoritativeExteriorOpeningPlans, exteriorEdges3D(project));
  const exteriorOpeningPlans = authoritativeExteriorOpeningPlans;
  const exteriorOpeningPlans3D = uniqueExteriorOpeningPlans3D([
    ...exteriorOpeningPlans,
    ...exteriorAuthoredArchitecture.openingPlans,
  ]);
  // The default rectangular shell has a dedicated wall-splitting branch, but its zone-derived
  // entrance still needs the same deterministic opening plan as polygon shells so facade cladding
  // cannot cover the clear portal. Complex multi-region footprints use their resolved boundary
  // plans above, keeping shell cuts, facade segmentation, the 2D opening semantics and GLB aligned.
  const facadeOpeningPlans3D = exteriorOpeningPlans3D;
  const facadeDesignResult = deriveFacadeDesign({
    project,
    level: { id: levelId, elevation: floorElevation, height: wallHeight },
    walls,
    openings,
    storeyRole: facadeStoreyRole,
  });
  const facadeActualOpenings = facadeDesignResult.ok
    ? facadeOpeningIntervalsFromPlans(facadeDesignResult.design, facadeOpeningPlans3D)
    : [];
  const facadeAssembly = facadeDesignResult.ok
    ? deriveFacadeAssembly({ design: facadeDesignResult.design, storeyRole: facadeDesignResult.design.storeyRole, actualOpeningIntervals: facadeActualOpenings })
    : undefined;
  const facadeBoundaryEdges = invalidAuthoritativeFootprint
    ? []
    : hasComplexFootprint && footprintSet
      ? footprintBoundaryEdges3D(footprintSet)
      : exteriorEdges3D(hasLegacyPolygonShell ? legacyShellProject : project);
  const facadeShellCuts = facadeDesignResult.ok && facadeAssembly
    ? facadeShellVerticalCuts3D(facadeDesignResult.design, facadeAssembly, facadeActualOpenings, facadeBoundaryEdges)
    : [];
  const exteriorShellSegments: ExteriorShellSegment2D[] = !hasComplexFootprint
    ? [...buildExteriorShellSegments2D(project, exteriorOpeningPlans3D, levelId)]
    : [];
  // Preserve the former unsplit arbitrary-polygon wall behavior only for malformed/degenerate
  // shells that cannot yield station-based edge segments.
  if (hasLegacyPolygonShell && exteriorShellSegments.length === 0) {
    const fallbackShell = shellPolygon(legacyShellProject);
    fallbackShell.forEach((start, index) => {
      const end = fallbackShell[(index + 1) % fallbackShell.length];
      exteriorShellSegments.push({
        role: 'shell-outline-solid',
        boundaryEdgeId: createFacadeEdgeId(levelId, 'legacy-region', 'legacy-outer', start, end),
        footprintSetId: 'legacy-set',
        regionId: 'legacy-region',
        ringId: 'legacy-outer',
        ringRole: 'outer',
        ringEdgeIndex: index,
        shellEdgeIndex: index,
        start,
        end,
      });
    });
  }
  const exteriorAuthoredWallIds = new Set(exteriorAuthoredArchitecture.wallIds);
  if (hasComplexFootprint && footprintSet) {
    footprintBoundaryWallIds3D(footprintSet, walls).forEach((wallId) => exteriorAuthoredWallIds.add(wallId));
  }
  exteriorOpeningPlans
    .filter((plan) => plan.source === 'authored')
    .forEach((plan) => exteriorAuthoredWallIds.add(plan.wall.id));
  return {
    floorElevation,
    floorThickness,
    allowEssentialPbr,
    allowEnhancementPbr,
    allowDecorativeDetails,
    allowVisualizationStaging,
    allowContactShadows,
    contactShadowBudget,
    allowShellShadows,
    normalizedFootprint,
    footprintSet,
    invalidAuthoritativeFootprint,
    resolvedLegacyShell,
    hasLegacyPolygonShell,
    hasComplexFootprint,
    legacyShellProject,
    presentationView,
    wallHeight,
    wallThickness,
    exteriorOpeningPlans3D,
    facadeOpeningPlans3D,
    facadeDesignResult,
    facadeActualOpenings,
    facadeAssembly,
    facadeBoundaryEdges,
    facadeShellCuts,
    exteriorShellSegments,
    exteriorAuthoredWallIds,
  };
}

type StoreModelBuildPlan = ReturnType<typeof deriveStoreModelBuildPlan>;

function* createStoreModelBuildJobs(input: StoreModelBuildInput): IterableIterator<CooperativeJob> {
  const {
    modelRoot,
    helperRoot,
    project,
    levelId,
    zones,
    fixtures,
    obstacles,
    walls,
    openings,
    ceilings,
    materials,
    viewSettings,
    selection,
    renderLod,
    maxAnisotropy,
    includeContextGround,
    floorMaterialFactory,
    renderingPolicy,
    floorPenetrations,
  } = input;
  let plan: StoreModelBuildPlan | undefined;
  yield {
    id: `level:${levelId}:derive-plan`,
    run: () => {
      modelRoot.position.y = project.floorElevation ?? 0;
      helperRoot.position.y = project.floorElevation ?? 0;
      plan = deriveStoreModelBuildPlan(input);
    },
  };
  let floorShellMaterial: THREE.MeshStandardMaterial | undefined;
  yield {
    id: `level:${levelId}:floor-material`,
    run: () => {
      floorShellMaterial = createViewportFloorMaterial(project, maxAnisotropy, floorMaterialFactory, renderingPolicy);
    },
  };
  yield {
    id: `level:${levelId}:floor-shell-geometry`,
    run: () => {
      const current = plan!;
      if (current.invalidAuthoritativeFootprint) {
        const rejectedShell = new THREE.Group();
        rejectedShell.name = 'Shell_Floor_Invalid_Authoritative_Footprint';
        rejectedShell.userData = {
          footprintRejected: true,
          footprintFailureMode: 'fail-closed',
          footprintIssueCodes: current.normalizedFootprint && !current.normalizedFootprint.ok
            ? current.normalizedFootprint.issues.map((issue) => issue.code)
            : [],
        };
        modelRoot.add(rejectedShell);
      } else {
        modelRoot.add(createShellFloor3D(
          project,
          current.footprintSet,
          current.resolvedLegacyShell,
          current.floorThickness,
          floorShellMaterial!,
          current.allowShellShadows,
          current.floorElevation,
          floorPenetrations,
        ));
      }
    },
  };
  yield {
    id: `level:${levelId}:exterior-shell`,
    run: () => {
      const current = plan!;
      const wallMaterialBase = new THREE.MeshPhysicalMaterial({
        color: THREE_VISUAL_PROFILE.shellWall,
        roughness: 0.62,
        metalness: 0,
        clearcoat: 0.11,
        clearcoatRoughness: 0.64,
        specularIntensity: 0.42,
        envMapIntensity: 0.48,
      });
      const wallMaterial = current.allowEssentialPbr
        ? applyArchitecturalMicrostructure(wallMaterialBase, 'eggshell', Math.max(2, project.frontage / 1.4), Math.max(2, project.ceilingHeight / 0.8))
        : wallMaterialBase;
      const {
        invalidAuthoritativeFootprint,
        hasComplexFootprint,
        footprintSet,
        wallHeight,
        wallThickness,
        exteriorOpeningPlans3D,
        facadeShellCuts,
        facadeBoundaryEdges,
        hasLegacyPolygonShell,
        legacyShellProject,
        exteriorShellSegments,
        facadeOpeningPlans3D,
      } = current;
  if (viewSettings.layers.walls && invalidAuthoritativeFootprint) {
    // The rejected marker above is the only shell artefact: no legacy rectangle/polygon is drawn.
  } else if (viewSettings.layers.walls && hasComplexFootprint && footprintSet) {
    addFootprintSetBoundaryWalls3D(modelRoot, footprintSet, project, wallHeight, wallThickness, wallMaterial, exteriorOpeningPlans3D, facadeShellCuts, levelId, Boolean(renderingPolicy), renderingPolicy?.intent==='viewing'&&renderLod==='fast');
    addExteriorOpeningVerticalSolids3D(modelRoot, exteriorOpeningPlans3D, project, wallHeight, wallThickness, wallMaterial, facadeBoundaryEdges);
  } else if (viewSettings.layers.walls && hasLegacyPolygonShell) {
    addShellEdgeWalls(modelRoot, exteriorShellSegments, legacyShellProject, wallHeight, wallThickness, wallMaterial, facadeShellCuts, false, Boolean(renderingPolicy), renderingPolicy?.intent==='viewing'&&renderLod==='fast');
    addExteriorOpeningVerticalSolids3D(modelRoot, exteriorOpeningPlans3D, legacyShellProject, wallHeight, wallThickness, wallMaterial, facadeBoundaryEdges);
  } else if (viewSettings.layers.walls) {
    addShellEdgeWalls(modelRoot, exteriorShellSegments, project, wallHeight, wallThickness, wallMaterial, facadeShellCuts, true, Boolean(renderingPolicy), renderingPolicy?.intent==='viewing'&&renderLod==='fast');
    addExteriorOpeningVerticalSolids3D(modelRoot, exteriorOpeningPlans3D, project, wallHeight, wallThickness, wallMaterial, facadeBoundaryEdges);
    const entrance = zones.find((zone) => zone.kind === 'entrance' && zone.y + zone.depth >= project.depth * 0.85);
    if (entrance) {
      const gapStart = entrance.x - project.frontage / 2;
      const portalMaterial = new THREE.MeshStandardMaterial({ color: '#174a43', metalness: 0.18, roughness: 0.46, envMapIntensity: 0.62 });
      const portal = boxMesh(entrance.width, 0.14, 0.24, portalMaterial);
      portal.position.set(gapStart + entrance.width / 2, Math.min(2.28, wallHeight - 0.1), project.depth / 2 - 0.02);
      portal.name = 'Entrance_Header';
      markShellCutaway(portal, [0, 1]);
      portalMaterial.dispose();
      modelRoot.add(portal);
      addStorefrontEntry(
        modelRoot,
        entrance,
        project,
        wallHeight,
        facadeOpeningPlans3D.find((plan) => plan.role === 'entrance' && plan.zoneId === entrance.id),
        renderLod,
      );
    }
  }
  wallMaterial.dispose();
  if (viewSettings.layers.walls) {
    if (current.allowShellShadows) addShellShadowCasters(modelRoot);
    addCutawaySectionTraces(modelRoot);
  }
    },
  };
  yield {
    id: `level:${levelId}:exterior-openings`,
    run: () => {
      const current = plan!;
      if (viewSettings.layers.openings && current.exteriorOpeningPlans3D.length > 0) {
        const renderableExteriorPlans = !current.hasLegacyPolygonShell && !current.hasComplexFootprint
          ? current.exteriorOpeningPlans3D.filter((openingPlan) => openingPlan.source === 'authored' || openingPlan.role === 'receiving')
          : current.exteriorOpeningPlans3D;
        addExteriorOpeningPlans3D(
          modelRoot,
          renderableExteriorPlans,
          materials,
          current.hasLegacyPolygonShell ? current.legacyShellProject : project,
          viewSettings.showEdges,
          current.allowEnhancementPbr,
        );
      }
    },
  };
  const facadeResult = plan!.facadeDesignResult;
  const plannedFacadeAssembly = plan!.facadeAssembly;
  if (viewSettings.layers.walls && facadeResult.ok && plannedFacadeAssembly) {
    const current = plan!;
    if (!renderingPolicy) {
      yield {
        id: `level:${levelId}:facade:artifact-hierarchy`,
        run: () => {
        addFacadeDesignModel3D(
          modelRoot,
          facadeResult.design,
          plannedFacadeAssembly,
          project,
          renderLod,
          current.facadeOpeningPlans3D,
          current.facadeActualOpenings,
          renderingPolicy,
        );
        },
      };
    } else {
      let facadeContext: FacadeDesignModelBuildContext | undefined;
      yield {
        id: `level:${levelId}:facade:materials`,
        run: () => {
          facadeContext = createFacadeDesignModelBuildContext(
            modelRoot,
            facadeResult.design,
            plannedFacadeAssembly,
            project,
            renderLod,
            current.facadeOpeningPlans3D,
            current.facadeActualOpenings,
            renderingPolicy,
          );
        },
      };
      for (const elevation of facadeResult.design.facadeElevations) {
        let facadeElevationRoot: THREE.Group | undefined;
        yield {
          id: `level:${levelId}:facade:elevation:${elevation.id}`,
          run: () => {
            facadeElevationRoot = addFacadeDesignElevationModel3D(facadeContext!, elevation);
          },
        };
        yield {
          id: `level:${levelId}:facade:batch:${elevation.id}`,
          run: () => {
            if (facadeElevationRoot) consolidateFacadeGeometryForViewport(facadeElevationRoot);
          },
        };
      }
      yield {
        id: `level:${levelId}:facade:corner-closures`,
        run: () => addFacadeCornerClosures3D(modelRoot, facadeResult.design, project, facadeContext!.facadeMaterials.panel),
      };
    }
  }
  yield {
    id: `level:${levelId}:grid`,
    run: () => {
      const current = plan!;
  const grid = new THREE.GridHelper(
    Math.max(project.frontage, project.depth) * 1.35,
    Math.max(10, Math.round(Math.max(project.frontage, project.depth) * 1.35)),
    '#41675f',
    '#52625e',
  );
  grid.position.y = 0.008;
  grid.userData = { activeLevelOnly: true, exportExcluded: true, ignoreRaycast: true };
  const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material];
  gridMaterials.forEach((material) => {
    material.transparent = true;
    material.needsUpdate = true;
    material.opacity = 0.18;
  });
  if (viewSettings.layers.annotations && viewSettings.showGrid && !current.presentationView) helperRoot.add(grid);
  else grid.geometry.dispose();
    },
  };
  yield {
    id: `level:${levelId}:authored-walls`,
    run: () => {
      const current = plan!;
      const interiorAuthoredWalls = current.exteriorAuthoredWallIds.size > 0
        ? walls.filter((wall) => !current.exteriorAuthoredWallIds.has(wall.id))
        : walls;
      const interiorAuthoredOpenings = current.exteriorAuthoredWallIds.size > 0
        ? openings.filter((opening) => !current.exteriorAuthoredWallIds.has(opening.hostWallId))
        : openings;
      if ((viewSettings.layers.walls && interiorAuthoredWalls.length > 0) || (viewSettings.layers.openings && interiorAuthoredOpenings.length > 0)) {
        addAuthoredWalls(
          modelRoot,
          interiorAuthoredWalls,
          interiorAuthoredOpenings,
          materials,
          project,
          viewSettings.showEdges,
          viewSettings.layers.walls,
          viewSettings.layers.openings,
          current.allowEnhancementPbr,
        );
      }
    },
  };

  if (viewSettings.layers.ceilings) for (const ceiling of ceilings) yield {
    id: `level:${levelId}:ceiling:${ceiling.id}`,
    run: () => {
    const current = plan!;
    const definition = materials.find((item) => item.id === ceiling.materialId);
    const material = pbrMaterial(definition, '#f5f3ed', current.allowEnhancementPbr);
    material.side = THREE.DoubleSide;
    // The walkthrough sees the ceiling back-face from inside the room. A small calibrated
    // self-fill stands in for bounced indirect light so the soffit keeps readable form instead
    // of collapsing to charcoal while practical fixtures remain the dominant highlights.
    material.emissive.set('#d4cbbb');
    material.emissiveIntensity = Math.max(material.emissiveIntensity, 0.1);
    const mesh = new THREE.Mesh(createCeilingSlabGeometry(ceiling, project), material);
    if (ceiling.polygon && ceiling.polygon.length >= 3) {
      mesh.position.y = ceilingCenterElevation(ceiling);
    } else {
      mesh.position.set(toSceneX(ceiling.x + ceiling.width / 2, project), ceilingCenterElevation(ceiling), toSceneZ(ceiling.y + ceiling.depth / 2, project));
    }
    mesh.name = `Ceiling_${safeObjectName(ceiling.name)}`;
    mesh.userData = { selectableType: 'ceiling', selectableId: ceiling.id };
    markCeilingCutaway(mesh);
    material.dispose();
    modelRoot.add(mesh);
    },
  };

  if (viewSettings.layers.spaces) for (const zone of zones) yield {
    id: `level:${levelId}:zone:${zone.id}`,
    run: () => {
    const current = plan!;
    const selected = selection?.type === 'zone' && selection.id === zone.id;
    const color = new THREE.Color(zone.color);
    const surface = renderLod === 'detailed' ? presentationZoneSurface(zone.kind) : null;
    if (surface) {
      const surfaceMaterial = new THREE.MeshStandardMaterial({
        color: surface.color,
        roughness: surface.roughness,
        metalness: surface.metalness,
        transparent: surface.opacity < 1,
        opacity: surface.opacity,
        depthWrite: surface.opacity >= 0.72,
        envMapIntensity: surface.envMapIntensity,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const zoneSurface = flatPolygonMesh(zonePolygon(zone), 0.006, project, surfaceMaterial);
      zoneSurface.receiveShadow = true;
      zoneSurface.name = `Zone_Surface_${safeObjectName(zone.name)}`;
      zoneSurface.userData = { zoneId: zone.id, selectableType: 'zone', selectableId: zone.id, kind: zone.kind, presentationSurface: true };
      modelRoot.add(zoneSurface);
      surfaceMaterial.dispose();
    }
    const zoneOpacity = current.presentationView ? (selected ? 0.1 : 0) : (selected ? 0.2 : 0.045);
    const zoneMaterial = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.86,
      metalness: 0,
      emissive: selected ? color.clone().multiplyScalar(0.06) : new THREE.Color('#000000'),
      emissiveIntensity: selected ? 0.45 : 0,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: zoneOpacity,
      depthWrite: false,
    });
    const zoneFloor = flatPolygonMesh(zonePolygon(zone), selected ? 0.055 : 0.032, project, zoneMaterial);
    zoneFloor.receiveShadow = false;
    zoneFloor.renderOrder = 2;
    zoneFloor.name = `Zone_${safeObjectName(zone.name)}`;
    zoneFloor.userData = { zoneId: zone.id, selectableType: 'zone', selectableId: zone.id, kind: zone.kind, areaSqm: zoneArea(zone) };
    if (zoneOpacity > 0.001) modelRoot.add(zoneFloor);
    else disposeObject(zoneFloor);

    const outline = polygonLine(zonePolygon(zone), selected ? 0.043 : 0.025, project, selected ? '#35a48f' : '#354f49', selected ? 0.8 : (current.presentationView ? 0 : 0.16));
    if (selected || !current.presentationView) helperRoot.add(outline);
    else disposeObject(outline);

    // Full-height legacy partitions belong to the wall layer, not the spaces layer.
    // Keep the zone floor/outline above, but do not fall through to a low boundary for an enclosed room.
    if (ZONE_KINDS[zone.kind]?.enclosed && !viewSettings.layers.walls) return;
    if (zone.polygon && zone.polygon.length >= 3) {
      if (!ZONE_KINDS[zone.kind]?.enclosed || !zoneUsesGeneratedWallArchitecture(zone, walls, project)) {
        addZoneEdgeWalls(modelRoot, zone, project, ZONE_KINDS[zone.kind]?.enclosed ? current.wallHeight : 0.1, ZONE_KINDS[zone.kind]?.enclosed ? selected ? '#2c625b' : partitionVisualColor(zone.kind) : '#51766f');
      }
    } else if (ZONE_KINDS[zone.kind]?.enclosed && !zoneUsesGeneratedWallArchitecture(zone, walls, project)) {
      addZonePartitions(modelRoot, zone, project, current.wallHeight, selected ? '#2c625b' : partitionVisualColor(zone.kind));
    } else if (zone.kind !== 'entrance' && !current.presentationView) {
      addLowBoundary(modelRoot, zone, project);
    }
    },
  };

  if (renderLod === 'detailed') {
    yield {
      id: `level:${levelId}:ambient-occlusion-details`,
      run: () => {
        if (plan!.allowDecorativeDetails) addWallFloorAmbientOcclusion(modelRoot);
      },
    };
    if (plan!.allowVisualizationStaging) {
      if (!renderingPolicy) {
        yield {
          id: `level:${levelId}:visualization-staging:artifact`,
          run: () => addArchitecturalVisualDetails(modelRoot, project, zones),
        };
      } else {
        let visualDetailsContext: ArchitecturalVisualDetailsBuildContext | undefined;
        yield {
          id: `level:${levelId}:visualization-staging:init`,
          run: () => { visualDetailsContext = createArchitecturalVisualDetailsBuildContext(project); },
        };
        for (const materialKey of ['dark-metal', 'warm-glow', 'neutral-metal', 'foliage', 'pottery'] as const) yield {
          id: `level:${levelId}:visualization-staging:material:${materialKey}`,
          run: () => prepareArchitecturalVisualDetailsMaterial(visualDetailsContext!, materialKey),
        };
        for (const visualPhase of ['dining', 'kitchen', 'service', 'back-of-house'] as const) yield {
          id: `level:${levelId}:visualization-staging:${visualPhase}`,
          run: () => addArchitecturalVisualDetailsPhase(visualDetailsContext!, project, zones, visualPhase),
        };
        yield {
          id: `level:${levelId}:visualization-staging:commit`,
          run: () => commitArchitecturalVisualDetails(modelRoot, visualDetailsContext!),
        };
      }
    }
  }

  if (viewSettings.layers.fixtures && renderLod === 'fast') {
    yield {
      id: `level:${levelId}:fixtures:fast-batch`,
      run: () => { modelRoot.add(createFastFixtureBatch(fixtures, project, ceilings, renderingPolicy?.intent !== 'viewing')); },
    };
  } else if (viewSettings.layers.fixtures) for (const fixture of fixtures) yield {
    id: `level:${levelId}:fixture:${fixture.id}`,
    run: () => {
    const current = plan!;
    const selected = selection?.type === 'fixture' && selection.id === fixture.id;
    const mesh = buildFixtureMesh(
      fixture,
      selected,
      renderLod,
      current.allowContactShadows,
      current.contactShadowBudget,
      current.allowVisualizationStaging,
      (!isVisualOnlyQt300(fixture)||hasValidQt300Support(fixture,fixtures))&&(!isVisualOnlyQt30h(fixture)||hasValidQt30hSupport(fixture,fixtures)),
    );
    if (renderingPolicy?.intent === 'viewing') {
      consolidateFixtureGeometryForViewport(mesh);
      consolidateFixtureContactShadowsForViewport(mesh);
    }
    mesh.position.set(
      toSceneX(fixture.x + fixture.width / 2, project),
      fixturePlacementBaseElevation(fixture, fixtures, project.ceilingHeight, ceilings),
      toSceneZ(fixture.y + fixture.depth / 2, project),
    );
    mesh.rotation.y = (-fixture.rotation * Math.PI) / 180;
    mesh.userData = { ...mesh.userData, selectableType: 'fixture', selectableId: fixture.id };
    modelRoot.add(mesh);
    if (selected) addFixtureSelectionOverlay(helperRoot, fixture, fixtures, ceilings, project);
    },
  };
  if (viewSettings.layers.fixtures && renderLod === 'detailed') yield {
    id: `level:${levelId}:fixture-contact-shadows`,
    run: () => {
      const current = plan!;
      if (current.allowContactShadows) addInstancedFixtureContactShadows(modelRoot, fixtures, project, current.contactShadowBudget);
    },
  };

  if (viewSettings.layers.obstacles) for (const obstacle of obstacles) yield {
    id: `level:${levelId}:obstacle:${obstacle.id}`,
    run: () => {
    const wallHeightForObstacles = plan!.wallHeight;
    const meta = OBSTACLE_KINDS[obstacle.kind];
    const selected = selection?.type === 'obstacle' && selection.id === obstacle.id;
    const isOpening = obstacle.kind === 'door' || obstacle.kind === 'window';
    const height = meta.fullHeight ? wallHeightForObstacles : obstacle.kind === 'blocked' ? 0.04 : obstacle.kind === 'door' ? 2.1 : obstacle.kind === 'window' ? 1.1 : 1.1;
    const color = new THREE.Color(meta.color);
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.9,
      metalness: 0.05,
      transparent: obstacle.kind === 'blocked' || isOpening,
      opacity: obstacle.kind === 'blocked' ? 0.5 : isOpening ? 0.42 : 1,
      emissive: selected ? color.clone().multiplyScalar(0.3) : new THREE.Color('#000000'),
    });
    const mesh = obstacle.kind === 'column' && renderLod === 'detailed'
      ? roundedBoxMesh(obstacle.width, height, obstacle.depth, Math.min(0.025, obstacle.width * 0.08, obstacle.depth * 0.08), material)
      : boxMesh(obstacle.width, height, obstacle.depth, material);
    mesh.position.set(
      toSceneX(obstacle.x + obstacle.width / 2, project),
      obstacle.kind === 'blocked' ? 0.02 : obstacle.kind === 'window' ? 1.25 : height / 2,
      toSceneZ(obstacle.y + obstacle.depth / 2, project),
    );
    mesh.castShadow = obstacle.kind !== 'blocked' && !isOpening;
    mesh.receiveShadow = true;
    mesh.name = `Obstacle_${safeObjectName(obstacle.name)}`;
    mesh.userData = { obstacleId: obstacle.id, selectableType: 'obstacle', selectableId: obstacle.id, kind: obstacle.kind };
    modelRoot.add(mesh);
    if (isOpening) {
      const frame = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(obstacle.width, height, obstacle.depth)),
        new THREE.LineBasicMaterial({ color: selected ? '#e8b64c' : meta.color, transparent: true, opacity: 0.95 }),
      );
      frame.position.copy(mesh.position);
      frame.userData = { obstacleId: obstacle.id, selectableType: 'obstacle', selectableId: obstacle.id, kind: obstacle.kind };
      helperRoot.add(frame);
    }
    },
  };

  yield {
    id: `level:${levelId}:context-ground`,
    run: () => {
  const floorElevation = plan!.floorElevation;
  const contextGround = createArchitecturalSiteContext(
    project,
    renderLod === 'detailed' && plan!.presentationView,
  );
  contextGround.position.y = -floorElevation;
  if (includeContextGround) helperRoot.add(contextGround);
  else disposeObject(contextGround);
    },
  };
}

export type PresentationZoneSurface = {
  color: string;
  roughness: number;
  metalness: number;
  opacity: number;
  envMapIntensity: number;
};

/**
 * The edit policy returns a scalar material without invoking the canvas/PBR factory at all.
 * Viewing mode opts terrazzo and oak into the independently disposable hero map pipeline.
 */
const fastOakAlbedoCache = new WeakMap<THREE.DataTexture['source'], { source: THREE.DataTexture['source']; mipmaps: THREE.CompressedTextureMipmap[] }>();

/** Fast viewing only: dampen repeating timber albedo contrast, retaining physical repeat,
 * alpha, normal and surface maps. Three uploads explicit mipmaps, including level zero. */
export function quietFastOakAlbedo(texture: THREE.DataTexture): void {
  const original = texture.source;
  const image = texture.image as { data: Uint8Array; width: number; height: number };
  if (!(image.data instanceof Uint8Array) || image.data.length !== image.width * image.height * 4) return;
  let cached = fastOakAlbedoCache.get(original);
  if (!cached) {
    const data = image.data;
    const means = [0, 0, 0];
    for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) means[c] += data[i+c];
    for (let c = 0; c < 3; c++) means[c] /= data.length / 4;
    const copy = data.slice();
    for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) copy[i+c] = Math.round(means[c]+.52*(data[i+c]-means[c]));
    texture.source = new THREE.Source({ data: copy, width: image.width, height: image.height });
    installRgba8MipChain(texture, 'srgb-color', true);
    cached = { source: texture.source, mipmaps: texture.mipmaps as THREE.CompressedTextureMipmap[] };
    fastOakAlbedoCache.set(original, cached);
  } else {
    texture.source = cached.source;
    texture.mipmaps = [...cached.mipmaps];
    texture.needsUpdate = true;
  }
  texture.userData = { ...texture.userData, fastOakAlbedoContrast: .52 };
}

export function createViewportFloorMaterial(
  project: Pick<StoreProject, 'floorFinish' | 'frontage' | 'depth'>,
  maxAnisotropy: number,
  floorMaterialFactory: typeof createProceduralFloorMaterial = createProceduralFloorMaterial,
  renderingPolicy?: RenderingPolicy,
): THREE.MeshStandardMaterial {
  const allowPbr = !renderingPolicy || shouldCreateRenderingResource(renderingPolicy, { kind: 'pbr-map', importance: 'essential' });
  if (!allowPbr) {
    const scalar = calibrateArchitecturalFloorMaterial(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), project.floorFinish, false);
    scalar.userData = { ...scalar.userData, renderingPolicyPbr: 'off', pbrFactorySkipped: true };
    return scalar;
  }
  const heroProfile: ProceduralPbrProfile | null = renderingPolicy && project.floorFinish === 'terrazzo'
    ? 'terrazzo'
    : renderingPolicy && project.floorFinish === 'oak'
      ? 'timber'
      : null;
  if (heroProfile && renderingPolicy) {
    const material = new THREE.MeshPhysicalMaterial({ color: '#ffffff', side: THREE.DoubleSide });
    bindProceduralMaterialMaps(material, heroProfile, project.frontage, project.depth, {
      size: renderingPolicy.budgets.floorPbrTextureSize,
      maxAnisotropy,
    });
    if (heroProfile === 'timber' && renderingPolicy.intent === 'viewing' && renderingPolicy.renderLod === 'fast' && material.map instanceof THREE.DataTexture) quietFastOakAlbedo(material.map);
    // FAST OAK TOP-ONLY WORLD BOARD TRIAL: physical illustrative plank dimensions and derivative-aware
    // subpixel fade; no texture, geometry, RT, or export change.
    if(heroProfile==='timber'&&renderingPolicy.intent==='viewing'&&renderingPolicy.renderLod==='fast'){
      material.onBeforeCompile=shader=>{
        shader.vertexShader='varying vec2 vFastOakXZ; varying float vFastOakUp;\n'+shader.vertexShader;
        shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvFastOakXZ=(modelMatrix*vec4(transformed,1.0)).xz; vFastOakUp=inverseTransformDirection(normalize(transformedNormal),viewMatrix).y;');
        shader.fragmentShader='varying vec2 vFastOakXZ; varying float vFastOakUp;\n'+shader.fragmentShader;
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          float rowCoord=vFastOakXZ.y/0.22;
          float row=floor(rowCoord);
          float colCoord=vFastOakXZ.x/1.2+0.5*mod(row,2.0);
          float col=floor(colCoord);
          float rowAA=max(fwidth(rowCoord),0.001);
          float colAA=max(fwidth(vFastOakXZ.x/1.2),0.001);
          float fade=step(0.98,vFastOakUp)*(1.0-smoothstep(0.09,0.45,max(rowAA,colAA)));
          vec2 edge=min(fract(vec2(colCoord,rowCoord)),1.0-fract(vec2(colCoord,rowCoord)));
          float seam=max(1.0-smoothstep(0.003,0.003+colAA,edge.x),1.0-smoothstep(0.009,0.009+rowAA,edge.y));
          float board=fract(sin(dot(vec2(col,row),vec2(12.9898,78.233)))*43758.5453)-0.5;
          diffuseColor.rgb*=1.0+fade*(0.17*board-0.14*seam);
        `);
      };
      material.customProgramCacheKey=()=> 'fast-oak-world-top-boards-v2';
    }
    calibrateArchitecturalFloorMaterial(material, project.floorFinish, false);
    const preset = PROCEDURAL_PBR_PRESETS[heroProfile];
    material.normalScale.set(preset.normalScale[0], preset.normalScale[1]);
    material.envMapIntensity = preset.envMapIntensity;
    material.userData = {
      ...material.userData,
      renderingPolicyPbr: renderingPolicy.features.pbr,
      heroFloorProfile: heroProfile,
      pbrFactorySkipped: true,
    };
    if (renderingPolicy.features.pbr === 'full') applyArchitecturalMacroResponse(material, 'floor-mineral');
    return material;
  }
  const material = floorMaterialFactory(project.floorFinish, project.frontage, project.depth, maxAnisotropy);
  const calibrated = calibrateArchitecturalFloorMaterial(material, project.floorFinish);
  return !renderingPolicy || renderingPolicy.features.pbr === 'full'
    ? applyArchitecturalMacroResponse(calibrated, 'floor-mineral')
    : calibrated;
}

export function calibrateArchitecturalFloorMaterial(
  material: THREE.MeshStandardMaterial,
  finish: StoreProject['floorFinish'],
  replaceTerrazzoAlbedo = true,
): THREE.MeshStandardMaterial {
  const profile = finish === 'oak'
    ? { color: '#ead5b5', envMapIntensity: 0.54, normalScale: 0.14 }
    : finish === 'terrazzo'
      ? { color: '#ded8cd', envMapIntensity: 0.5, normalScale: 0.09 }
      : finish === 'dark-tile'
        ? { color: '#bdc9c5', envMapIntensity: 0.56, normalScale: 0.14 }
        : { color: '#dacdb9', envMapIntensity: 0.46, normalScale: 0.1 };
  material.color.set(profile.color);
  // The authored floor set already contains real-world albedo, roughness and normals.
  // Preserve it instead of replacing the albedo with the former 64px presentation proxy.
  material.roughness = 1;
  material.envMapIntensity = profile.envMapIntensity;
  material.bumpMap?.dispose();
  material.bumpMap = null;
  material.bumpScale = 0;
  material.normalScale.setScalar(profile.normalScale);
  if (replaceTerrazzoAlbedo && finish === 'terrazzo' && material.map) {
    const authoredAlbedo = material.map;
    const authoredWidth = Number((authoredAlbedo.image as { width?: unknown } | undefined)?.width);
    const replacementSize = Number.isFinite(authoredWidth) && authoredWidth > 0 ? Math.round(authoredWidth) : 512;
    material.map = createQuietTerrazzoAlbedoTexture(authoredAlbedo, replacementSize);
    authoredAlbedo.dispose();
  }
  const mappedWidth = Number((material.map?.image as { width?: unknown } | undefined)?.width);
  const roughnessWidth = Number((material.roughnessMap?.image as { width?: unknown } | undefined)?.width);
  const actualTextureResolution = Number.isFinite(mappedWidth) && mappedWidth > 0
    ? mappedWidth
    : Number.isFinite(roughnessWidth) && roughnessWidth > 0
      ? roughnessWidth
      : 0;
  material.userData = {
    ...material.userData,
    architecturalFloorPbrPreserved: true,
    architecturalTextureResolution: actualTextureResolution,
    normalOnlyMicroRelief: true,
    ...(finish === 'terrazzo' ? {
      architecturalFloorRoughnessRange: [0.74, 0.82],
      architecturalFloorNormalScale: profile.normalScale,
      architecturalFloorChipCoverage: material.map?.userData.chipCoverage,
    } : {}),
  };
  material.needsUpdate = true;
  return material;
}

/** Subtle, trade-appropriate floor response; it preserves the authored shell finish underneath. */
export function presentationZoneSurface(kind: Zone['kind']): PresentationZoneSurface | null {
  if (kind === 'kitchen') return { color: '#35443f', roughness: 0.6, metalness: 0.025, opacity: 0.94, envMapIntensity: 0.3 };
  if (kind === 'service') return { color: '#705a44', roughness: 0.68, metalness: 0.012, opacity: 0.56, envMapIntensity: 0.24 };
  if (kind === 'restroom') return { color: '#66847c', roughness: 0.56, metalness: 0.018, opacity: 0.78, envMapIntensity: 0.36 };
  if (kind === 'receiving' || kind === 'storage') return { color: '#4e5b56', roughness: 0.76, metalness: 0.018, opacity: 0.52, envMapIntensity: 0.22 };
  if (kind === 'dining') return { color: '#936846', roughness: 0.65, metalness: 0.006, opacity: 0.28, envMapIntensity: 0.28 };
  return null;
}

function partitionVisualColor(kind: Zone['kind']): string {
  if (kind === 'kitchen' || kind === 'receiving') return '#82938c';
  if (kind === 'restroom') return '#91aba4';
  if (kind === 'storage' || kind === 'staff') return '#a49d8e';
  return '#b9af9e';
}

type ArchitecturalVisualDetailsMaterialKey = 'dark-metal' | 'warm-glow' | 'neutral-metal' | 'foliage' | 'pottery';
type ArchitecturalVisualDetailsPhase = 'dining' | 'kitchen' | 'service' | 'back-of-house';
type ArchitecturalVisualDetailsBuildContext = {
  details: THREE.Group;
  ceilingY: number;
  darkMetal?: THREE.MeshStandardMaterial;
  warmGlow?: THREE.MeshPhysicalMaterial;
  neutralMetal?: THREE.MeshPhysicalMaterial;
  foliage?: THREE.MeshPhysicalMaterial;
  pottery?: THREE.MeshPhysicalMaterial;
};

function createArchitecturalVisualDetailsBuildContext(project: StoreProject): ArchitecturalVisualDetailsBuildContext {
  const details = new THREE.Group();
  details.name = 'Architectural_VisualDetails';
  details.userData = {
    exportExcluded: true,
    ignoreRaycast: true,
    decorativeVisual: true,
    visualizationOnly: true,
    authored: false,
    scheduleExcluded: true,
    validationExcluded: true,
    sourceTruth: 'non-authored-presentation-staging',
  };
  return { details, ceilingY: Math.max(2.35, storeyHeightForScene(project.ceilingHeight)) };
}

function prepareArchitecturalVisualDetailsMaterial(
  context: ArchitecturalVisualDetailsBuildContext,
  key: ArchitecturalVisualDetailsMaterialKey,
): void {
  if (key === 'dark-metal') context.darkMetal = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#34433f', roughness: 0.25, metalness: 0.74, envMapIntensity: 1.08 }), 'brushed-metal', 3, 10);
  else if (key === 'warm-glow') context.warmGlow = applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial({
    color: '#ffe5bc', emissive: '#ffad5d', emissiveIntensity: 2.35, roughness: 0.2, metalness: 0.01,
    clearcoat: 0.38, clearcoatRoughness: 0.18, specularIntensity: 1, envMapIntensity: 1.08,
  }), 'ceramic', 2, 2);
  else if (key === 'neutral-metal') context.neutralMetal = applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial({
    color: '#687075', roughness: 0.34, metalness: 0.82, anisotropy: 0.82, envMapIntensity: 1.28,
  }), 'brushed-metal', 5, 12);
  else if (key === 'foliage') context.foliage = new THREE.MeshPhysicalMaterial({
    color: '#3f7056', roughness: 0.68, metalness: 0, sheen: 0.16, sheenRoughness: 0.72, side: THREE.DoubleSide, envMapIntensity: 0.48,
  });
  else context.pottery = applyArchitecturalMicrostructurePhysical(new THREE.MeshPhysicalMaterial({
    color: '#9d7355', roughness: 0.24, metalness: 0, clearcoat: 0.42, clearcoatRoughness: 0.22, envMapIntensity: 1.08,
  }), 'ceramic', 0.42, 0.42);
}

function addArchitecturalVisualDetailsPhase(
  context: ArchitecturalVisualDetailsBuildContext,
  project: StoreProject,
  zones: Zone[],
  phase: ArchitecturalVisualDetailsPhase,
): void {
  const { details, ceilingY } = context;
  const darkMetal = context.darkMetal!;
  const warmGlow = context.warmGlow!;
  const neutralMetal = context.neutralMetal!;
  const foliage = context.foliage!;
  const pottery = context.pottery!;
  const dining = zones.find((zone) => zone.kind === 'dining');
  if (phase === 'dining' && dining) {
    const count = Math.max(2, Math.min(4, Math.floor(dining.width / 2.3)));
    for (let index = 0; index < count; index += 1) {
      const x = toSceneX(dining.x + ((index + 0.5) / count) * dining.width, project);
      const z = toSceneZ(dining.y + dining.depth * 0.46, project);
      const cordLength = Math.max(0.2, ceilingY - 2.12);
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, cordLength, 8), darkMetal);
      cord.position.set(x, ceilingY - cordLength / 2, z);
      details.add(cord);
      const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.025, 24), darkMetal);
      canopy.position.set(x, ceilingY - 0.013, z);
      canopy.castShadow = true;
      details.add(canopy);
      const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.19, 0.17, 24, 1, true), darkMetal);
      shade.position.set(x, 2.07, z);
      shade.castShadow = true;
      details.add(shade);
      const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.018, 24), warmGlow);
      diffuser.position.set(x, 1.985, z);
      diffuser.castShadow = false;
      details.add(diffuser);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 8, 28), darkMetal);
      rim.position.set(x, 1.982, z);
      rim.rotation.x = Math.PI / 2;
      details.add(rim);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 10), warmGlow);
      bulb.position.set(x, 1.955, z);
      bulb.castShadow = false;
      details.add(bulb);
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 16, 10),
        new THREE.MeshBasicMaterial({ color: '#ffbf78', transparent: true, opacity: 0.075, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }),
      );
      glow.name = `Lighting_PracticalGlow_Dining_${index}`;
      glow.position.set(x, 1.96, z);
      glow.renderOrder = 8;
      details.add(glow);
      // A short-range fill keeps the shade readable while the long-range point key has continuous
      // inverse-square falloff and no cone boundary. Neighbouring pendants overlap into one warm
      // room-scale gradient instead of exposing circular SpotLight cutoffs on the floor.
      const practicalFill = new THREE.PointLight(
        PENDANT_POOL_VISUAL_PROFILE.fillColor,
        PENDANT_POOL_VISUAL_PROFILE.fillIntensity,
        PENDANT_POOL_VISUAL_PROFILE.fillDistance,
        PENDANT_POOL_VISUAL_PROFILE.decay,
      );
      practicalFill.name = `Lighting_PracticalFill_Dining_${index}`;
      practicalFill.position.set(x, 1.9, z);
      practicalFill.castShadow = false;
      practicalFill.userData = {
        localPoolFill: true,
        keyFillRatio: PENDANT_POOL_VISUAL_PROFILE.keyIntensity / PENDANT_POOL_VISUAL_PROFILE.fillIntensity,
      };
      details.add(practicalFill);
      const practical = new THREE.PointLight(
        PENDANT_POOL_VISUAL_PROFILE.keyColor,
        PENDANT_POOL_VISUAL_PROFILE.keyIntensity,
        PENDANT_POOL_VISUAL_PROFILE.keyDistance,
        PENDANT_POOL_VISUAL_PROFILE.decay,
      );
      practical.name = `Lighting_Practical_Dining_${index}`;
      practical.position.set(x, 1.91, z);
      practical.castShadow = false;
      const pendantToFloor = practical.position.y - 0.012;
      practical.userData = {
        localGradientKey: true,
        keyFillRatio: PENDANT_POOL_VISUAL_PROFILE.keyIntensity / PENDANT_POOL_VISUAL_PROFILE.fillIntensity,
        floorGradientDiameterMeters: 2 * Math.sqrt(Math.max(0, PENDANT_POOL_VISUAL_PROFILE.keyDistance ** 2 - pendantToFloor ** 2)),
        centerIlluminance: PENDANT_POOL_VISUAL_PROFILE.keyIntensity / (pendantToFloor ** 2),
        continuousRadialFalloff: true,
        coneCutoffRemoved: true,
      };
      details.add(practical);
    }
    const artFrame = applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial({
      color: '#6d4a31', roughness: 0.43, metalness: 0.01, clearcoat: 0.24, clearcoatRoughness: 0.34, envMapIntensity: 0.68,
    }), 'timber', 3, 7);
    const artColors = ['#b96f57', '#8da79b', '#d2b875'];
    const artX = -project.frontage / 2 + 0.096;
    for (let index = 0; index < 3; index += 1) {
      const z = toSceneZ(dining.y + dining.depth * ((index + 1) / 4), project);
      const frame = roundedBoxMesh(0.045, 0.7, 0.58, 0.018, artFrame);
      frame.position.set(artX, 1.44, z);
      frame.castShadow = true;
      frame.name = `Dining_WallArtFrame_${index}`;
      details.add(frame);
      const canvas = roundedBoxMesh(0.018, 0.59, 0.47, 0.012, applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial({
        color: artColors[index], roughness: 0.74, metalness: 0, clearcoat: 0.05, clearcoatRoughness: 0.82, envMapIntensity: 0.36,
      }), 'fabric', 8, 8));
      canvas.position.set(artX + 0.032, 1.44, z);
      canvas.castShadow = true;
      canvas.name = `Dining_WallArtCanvas_${index}`;
      details.add(canvas);
    }

    // Lounge-scale plant and floor lamp occupy the previously empty wall corner while
    // remaining outside the primary circulation lane. They are visual staging only.
    const loungeX = toSceneX(dining.x + Math.min(0.48, dining.width * 0.1), project);
    const loungeZ = toSceneZ(dining.y + dining.depth * 0.22, project);
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.145, 0.34, 24), pottery);
    pot.position.set(loungeX, 0.17, loungeZ);
    pot.castShadow = true;
    pot.name = 'Dining_VisualPlant_Pot';
    details.add(pot);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.018, 20), new THREE.MeshStandardMaterial({ color: '#2c231e', roughness: 0.94 }));
    soil.position.set(loungeX, 0.345, loungeZ);
    details.add(soil);
    for (let index = 0; index < 9; index += 1) {
      const angle = (index / 9) * Math.PI * 2 + (index % 2) * 0.23;
      const height = 0.52 + (index % 3) * 0.12;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, height, 8), new THREE.MeshStandardMaterial({ color: '#315642', roughness: 0.8 }));
      stem.position.set(loungeX + Math.cos(angle) * 0.045, 0.35 + height / 2, loungeZ + Math.sin(angle) * 0.045);
      stem.rotation.z = Math.cos(angle) * 0.14;
      stem.rotation.x = Math.sin(angle) * 0.14;
      details.add(stem);
      const leaf = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.15, 5, 12), foliage);
      leaf.scale.set(0.72, 1, 0.18);
      leaf.position.set(loungeX + Math.cos(angle) * 0.17, 0.72 + (index % 3) * 0.11, loungeZ + Math.sin(angle) * 0.17);
      leaf.rotation.set(Math.sin(angle) * 0.36, -angle, Math.cos(angle) * 0.52);
      leaf.castShadow = true;
      leaf.name = `Dining_VisualPlant_Leaf_${index}`;
      details.add(leaf);
    }
    const lampX = loungeX + 0.48;
    const lampZ = loungeZ + 0.38;
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.035, 24), neutralMetal);
    lampBase.position.set(lampX, 0.018, lampZ);
    details.add(lampBase);
    const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 1.35, 12), neutralMetal);
    lampStem.position.set(lampX, 0.69, lampZ);
    details.add(lampStem);
    const lampShade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.25, 0.26, 24, 1, true), darkMetal);
    lampShade.position.set(lampX, 1.42, lampZ);
    lampShade.castShadow = true;
    details.add(lampShade);
    const lampDiffuser = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.014, 24), warmGlow);
    lampDiffuser.position.set(lampX, 1.29, lampZ);
    details.add(lampDiffuser);
    const loungePractical = new THREE.PointLight('#ffb66f', 9, 1.75, 2);
    loungePractical.name = 'Lighting_Practical_Lounge';
    loungePractical.position.set(lampX, 1.27, lampZ);
    details.add(loungePractical);
  }
  const kitchen = zones.find((zone) => zone.kind === 'kitchen');
  if (phase === 'kitchen' && kitchen) {
    const count = kitchen.width > 4.8 ? 2 : 1;
    for (let index = 0; index < count; index += 1) {
      const x = toSceneX(kitchen.x + ((index + 0.5) / count) * kitchen.width, project);
      const z = toSceneZ(kitchen.y + kitchen.depth * 0.5, project);
      const housing = roundedBoxMesh(Math.min(2.1, kitchen.width / count * 0.72), 0.065, 0.11, 0.025, darkMetal);
      housing.position.set(x, ceilingY - 0.16, z);
      housing.castShadow = true;
      details.add(housing);
      const lens = roundedBoxMesh(Math.min(1.88, kitchen.width / count * 0.65), 0.018, 0.075, 0.009, warmGlow);
      lens.position.set(x, ceilingY - 0.2, z);
      details.add(lens);
    }
    const stainless = applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial({
      color: '#b7c3c1', roughness: 0.23, metalness: 0.78, anisotropy: 0.92, anisotropyRotation: 0, envMapIntensity: 1.12,
    }), 'brushed-metal', 5, 12);
    const hoodWidth = Math.min(1.75, kitchen.width * 0.46);
    const hoodX = toSceneX(kitchen.x + kitchen.width * 0.52, project);
    const hoodZ = toSceneZ(kitchen.y + kitchen.depth * 0.24, project);
    const backsplash = roundedBoxMesh(hoodWidth * 1.08, 0.72, 0.025, 0.008, stainless);
    backsplash.position.set(hoodX, 1.17, hoodZ + 0.24);
    backsplash.receiveShadow = true;
    backsplash.name = 'Kitchen_BrushedBacksplash';
    details.add(backsplash);
    const canopy = roundedBoxMesh(hoodWidth, 0.16, 0.54, 0.035, stainless);
    canopy.position.set(hoodX, 1.96, hoodZ);
    canopy.castShadow = true;
    canopy.name = 'Kitchen_ExtractorCanopy';
    details.add(canopy);
    const chimney = roundedBoxMesh(Math.min(0.46, hoodWidth * 0.36), 0.58, 0.31, 0.025, stainless);
    chimney.position.set(hoodX, 2.29, hoodZ + 0.06);
    chimney.castShadow = true;
    chimney.name = 'Kitchen_ExtractorChimney';
    details.add(chimney);
    [-0.28, -0.09, 0.09, 0.28].forEach((ratio, index) => {
      const filter = roundedBoxMesh(hoodWidth * 0.14, 0.012, 0.37, 0.004, darkMetal);
      filter.position.set(hoodX + hoodWidth * ratio, 1.873, hoodZ);
      filter.name = `Kitchen_HoodFilter_${index}`;
      details.add(filter);
    });
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, hoodWidth * 0.78, 12), darkMetal);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(hoodX, 1.35, hoodZ + 0.27);
    rail.castShadow = true;
    details.add(rail);
    [-0.24, 0, 0.24].forEach((ratio, index) => {
      const utensil = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.26 + index * 0.025, 9), stainless);
      utensil.position.set(hoodX + hoodWidth * ratio, 1.2, hoodZ + 0.29);
      utensil.castShadow = true;
      details.add(utensil);
      const head = new THREE.Mesh(index === 1 ? new THREE.SphereGeometry(0.045, 12, 8) : new THREE.TorusGeometry(0.04, 0.009, 8, 16), stainless);
      head.position.set(hoodX + hoodWidth * ratio, 1.055, hoodZ + 0.29);
      head.rotation.x = Math.PI / 2;
      head.castShadow = true;
      details.add(head);
    });
    const utilityShelf = roundedBoxMesh(hoodWidth * 0.76, 0.028, 0.16, 0.008, stainless);
    utilityShelf.position.set(hoodX, 0.98, hoodZ + 0.25);
    utilityShelf.name = 'Kitchen_UtilityShelf';
    details.add(utilityShelf);
    const canisterMaterials = ['#c89965', '#8da59d', '#d9d1bf'].map((color) => applyArchitecturalMicrostructurePhysical(new THREE.MeshPhysicalMaterial({
      color, roughness: 0.22, metalness: 0, clearcoat: 0.36, clearcoatRoughness: 0.24, envMapIntensity: 1.02,
    }), 'ceramic', 0.11, 0.18));
    [-0.24, 0, 0.24].forEach((ratio, index) => {
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.14 + index * 0.018, 18), canisterMaterials[index]);
      jar.position.set(hoodX + hoodWidth * ratio, 1.065 + index * 0.009, hoodZ + 0.24);
      jar.castShadow = true;
      jar.name = `Kitchen_Canister_${index}`;
      details.add(jar);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.014, 18), neutralMetal);
      lid.position.set(jar.position.x, jar.position.y + (0.14 + index * 0.018) / 2 + 0.008, jar.position.z);
      details.add(lid);
    });
    const knifeRail = roundedBoxMesh(hoodWidth * 0.42, 0.045, 0.026, 0.008, neutralMetal);
    knifeRail.position.set(hoodX, 1.56, hoodZ + 0.292);
    details.add(knifeRail);
    [-0.14, 0, 0.14].forEach((ratio, index) => {
      const blade = roundedBoxMesh(0.032 + index * 0.008, 0.18 - index * 0.016, 0.008, 0.003, stainless);
      blade.position.set(hoodX + hoodWidth * ratio, 1.445, hoodZ + 0.31);
      blade.rotation.z = ratio * 0.18;
      blade.name = `Kitchen_Knife_${index}`;
      details.add(blade);
      const handle = roundedBoxMesh(0.045, 0.08, 0.022, 0.008, darkMetal);
      handle.position.set(blade.position.x, 1.59, blade.position.z);
      details.add(handle);
    });
  }
  const service = zones.find((zone) => zone.kind === 'service');
  if (phase === 'service' && service) {
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#b7e0df', roughness: 0.035, metalness: 0, transparent: true, opacity: 0.24, transmission: 0.84,
      thickness: 0.022, ior: 1.5, specularIntensity: 1, envMapIntensity: 1.25, attenuationColor: new THREE.Color('#78aaa5'), attenuationDistance: 2.4,
      depthWrite: false, side: THREE.DoubleSide,
    });
    const guardWidth = Math.min(1.6, service.width * 0.72);
    const guardX = toSceneX(service.x + service.width * 0.5, project);
    const guardZ = toSceneZ(service.y + service.depth * 0.5, project);
    const panel = roundedBoxMesh(guardWidth, 0.38, 0.018, 0.008, glass);
    panel.position.set(guardX, 1.23, guardZ);
    panel.renderOrder = 4;
    panel.name = 'Service_GlassGuard';
    details.add(panel);
    [-1, 1].forEach((side, index) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.58, 12), darkMetal);
      post.position.set(guardX + side * guardWidth * 0.47, 1.09, guardZ);
      post.castShadow = true;
      post.name = `Service_GlassPost_${index}`;
      details.add(post);
      const clamp = roundedBoxMesh(0.06, 0.045, 0.05, 0.008, darkMetal);
      clamp.position.set(post.position.x, 1.21, guardZ);
      details.add(clamp);
    });
    const topRail = roundedBoxMesh(guardWidth, 0.024, 0.035, 0.008, darkMetal);
    topRail.position.set(guardX, 1.43, guardZ);
    details.add(topRail);
    const signPanel = roundedBoxMesh(Math.min(1.05, service.width * 0.56), 0.28, 0.035, 0.018, new THREE.MeshPhysicalMaterial({
      color: '#27343a', roughness: 0.38, metalness: 0.12, clearcoat: 0.25, clearcoatRoughness: 0.32, envMapIntensity: 0.78,
    }));
    signPanel.position.set(guardX, 1.93, guardZ - Math.min(0.46, service.depth * 0.36));
    signPanel.name = 'Service_WayfindingSign';
    details.add(signPanel);
    [0.17, 0.05, -0.07].forEach((offset, index) => {
      const glyph = roundedBoxMesh(index === 0 ? 0.62 : 0.42, 0.025, 0.012, 0.006, new THREE.MeshBasicMaterial({ color: index === 0 ? '#ffd6a0' : '#d6eee9', toneMapped: false }));
      glyph.position.set(signPanel.position.x, signPanel.position.y + offset - 0.08, signPanel.position.z + 0.024);
      details.add(glyph);
    });
  }
  const backOfHouse = zones.find((zone) => zone.kind === 'receiving' || zone.kind === 'storage' || zone.kind === 'staff');
  if (phase === 'back-of-house' && backOfHouse) {
    const centerX = toSceneX(backOfHouse.x + backOfHouse.width * 0.5, project);
    const backZ = toSceneZ(backOfHouse.y + Math.min(0.3, backOfHouse.depth * 0.14), project);
    const rack = roundedBoxMesh(Math.min(1.35, backOfHouse.width * 0.68), 0.065, 0.34, 0.012, neutralMetal);
    rack.position.set(centerX, 0.62, backZ);
    rack.name = 'BackOfHouse_VisualRack';
    details.add(rack);
    [-0.32, 0, 0.32].forEach((ratio, index) => {
      const bin = roundedBoxMesh(0.32, 0.28, 0.3, 0.018, new THREE.MeshPhysicalMaterial({
        color: index === 1 ? '#718d88' : '#a98262', roughness: 0.62, metalness: 0.02, clearcoat: 0.08, clearcoatRoughness: 0.7,
      }));
      bin.position.set(centerX + ratio * Math.min(1.35, backOfHouse.width * 0.68), 0.78, backZ);
      bin.castShadow = true;
      bin.name = `BackOfHouse_VisualBin_${index}`;
      details.add(bin);
      const label = roundedBoxMesh(0.14, 0.06, 0.012, 0.006, new THREE.MeshBasicMaterial({ color: '#ebe6da', toneMapped: false }));
      label.position.set(bin.position.x, 0.8, backZ + 0.158);
      details.add(label);
    });
  }
}

function commitArchitecturalVisualDetails(root: THREE.Group, context: ArchitecturalVisualDetailsBuildContext): void {
  context.details.traverse((object) => {
    object.userData = {
      ...object.userData,
      exportExcluded: true,
      ignoreRaycast: true,
      visualizationOnly: true,
      authored: false,
      scheduleExcluded: true,
      validationExcluded: true,
      sourceTruth: 'non-authored-presentation-staging',
    };
    if (!(object instanceof THREE.Mesh)) return;
    object.receiveShadow = true;
  });
  if (context.details.children.length > 0) root.add(context.details);
  else disposeObject(context.details);
}

function addArchitecturalVisualDetails(root: THREE.Group, project: StoreProject, zones: Zone[]): void {
  const context = createArchitecturalVisualDetailsBuildContext(project);
  (['dark-metal', 'warm-glow', 'neutral-metal', 'foliage', 'pottery'] as const)
    .forEach((key) => prepareArchitecturalVisualDetailsMaterial(context, key));
  (['dining', 'kitchen', 'service', 'back-of-house'] as const)
    .forEach((phase) => addArchitecturalVisualDetailsPhase(context, project, zones, phase));
  commitArchitecturalVisualDetails(root, context);
}

function addWallFloorAmbientOcclusion(root: THREE.Group): void {
  const sources = root.children.filter((object): object is THREE.Mesh => {
    if (!(object instanceof THREE.Mesh) || object.userData.exportExcluded) return false;
    return object.name.startsWith('Wall_')
      || object.name.startsWith('Shell_Wall_')
      || object.name.includes('Partition')
      || object.name.includes('PolygonEdge_');
  });
  sources.forEach((wall, index) => {
    if (!wall.geometry.boundingBox) wall.geometry.computeBoundingBox();
    const size = wall.geometry.boundingBox?.getSize(new THREE.Vector3());
    if (!size || size.y < 0.8 || Math.max(size.x, size.z) < 0.2) return;
    const alongX = size.x >= size.z;
    const ao = new THREE.Mesh(
      new THREE.PlaneGeometry(size.x + 0.34, size.z + 0.34),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: true,
        toneMapped: false,
        side: THREE.DoubleSide,
        uniforms: {
          uOpacity: { value: 0.145 },
          uAlongX: { value: alongX ? 1 : 0 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          varying vec2 vUv;
          uniform float uOpacity;
          uniform int uAlongX;
          void main() {
            float crossAxis = uAlongX == 1 ? vUv.y : vUv.x;
            float alongAxis = uAlongX == 1 ? vUv.x : vUv.y;
            float edgeDistance = abs(crossAxis - 0.5) * 2.0;
            float crossFade = 1.0 - smoothstep(0.08, 1.0, edgeDistance);
            float endFade = smoothstep(0.0, 0.035, alongAxis) * smoothstep(0.0, 0.035, 1.0 - alongAxis);
            gl_FragColor = vec4(0.022, 0.023, 0.025, uOpacity * crossFade * endFade);
          }
        `,
      }),
    );
    ao.name = `WallFloor_AO_${index}`;
    ao.position.set(wall.position.x, 0.013, wall.position.z);
    const yaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), wall.rotation.y);
    const horizontal = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
    ao.quaternion.copy(yaw).multiply(horizontal);
    ao.scale.set(wall.scale.x, wall.scale.z, 1);
    ao.renderOrder = 2;
    ao.userData = { exportExcluded: true, ignoreRaycast: true, ambientOcclusion: true, shadowOnly: true };
    root.add(ao);
  });
}

export function createSelectionBoxTubeOverlay(width: number, height: number, depth: number, color: string): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Selection_SilhouetteTubes';
  group.userData = { selectionSilhouetteTubes: true, exportExcluded: true, ignoreRaycast: true };
  const halfX = width / 2;
  const halfY = height / 2;
  const halfZ = depth / 2;
  const points = [
    new THREE.Vector3(-halfX, -halfY, -halfZ), new THREE.Vector3(halfX, -halfY, -halfZ),
    new THREE.Vector3(-halfX, -halfY, halfZ), new THREE.Vector3(halfX, -halfY, halfZ),
    new THREE.Vector3(-halfX, halfY, -halfZ), new THREE.Vector3(halfX, halfY, -halfZ),
    new THREE.Vector3(-halfX, halfY, halfZ), new THREE.Vector3(halfX, halfY, halfZ),
  ];
  const pairs: Array<[number, number]> = [
    [0, 1], [2, 3], [4, 5], [6, 7],
    [0, 2], [1, 3], [4, 6], [5, 7],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  const radius = THREE.MathUtils.clamp(Math.min(width, height, depth) * 0.018, 0.012, 0.028);
  const geometry = new THREE.CylinderGeometry(1, 1, 1, 10);
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.96, depthTest: false, depthWrite: false, toneMapped: false });
  pairs.forEach(([fromIndex, toIndex], index) => {
    const from = points[fromIndex];
    const to = points[toIndex];
    const direction = to.clone().sub(from);
    const length = Math.max(0.001, direction.length());
    const tube = new THREE.Mesh(geometry, material);
    tube.name = `Selection_SilhouetteEdge_${index}`;
    tube.position.copy(from).add(to).multiplyScalar(0.5);
    tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    tube.scale.set(radius, length, radius);
    tube.renderOrder = 94;
    group.add(tube);
  });
  return group;
}

export function createSelectionFootprintTubeOverlay(width: number, depth: number, color: string): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Selection_FootprintSilhouette';
  group.userData = {
    selectionFootprintSilhouette: true,
    selectionPixelSized: true,
    selectionPixelRadius: 1.05,
    exportExcluded: true,
    ignoreRaycast: true,
  };
  const halfX = width / 2;
  const halfZ = depth / 2;
  const corners = [
    new THREE.Vector3(-halfX, 0, -halfZ),
    new THREE.Vector3(halfX, 0, -halfZ),
    new THREE.Vector3(halfX, 0, halfZ),
    new THREE.Vector3(-halfX, 0, halfZ),
  ];
  const radius = 0.012;
  const geometry = new THREE.CylinderGeometry(1, 1, 1, 10);
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthTest: true, depthWrite: false, toneMapped: false });
  corners.forEach((from, index) => {
    const to = corners[(index + 1) % corners.length];
    const direction = to.clone().sub(from);
    const edge = new THREE.Mesh(geometry, material);
    edge.name = `Selection_FootprintEdge_${index}`;
    edge.position.copy(from).add(to).multiplyScalar(0.5);
    edge.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
    edge.scale.set(radius, direction.length(), radius);
    edge.renderOrder = 94;
    group.add(edge);
  });
  return group;
}

export function createSelectionOcclusionCue(color: string): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Selection_OcclusionCue';
  group.visible = false;
  group.userData = {
    selectionOcclusionCue: true,
    selectionCueMarkerRadius: 0.13,
    selectionCueTargetPixelRadius: 8,
    exportExcluded: true,
    ignoreRaycast: true,
  };
  const bright = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.94, depthTest: false, depthWrite: false, toneMapped: false });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 10), bright);
  stem.position.y = -0.11;
  stem.renderOrder = 95;
  group.add(stem);
  const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.095), bright);
  marker.renderOrder = 97;
  group.add(marker);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 8, 28), bright);
  ring.rotation.x = Math.PI / 2;
  ring.renderOrder = 97;
  group.add(ring);
  return group;
}

export function applyFixtureSelectionSurfaceCue(root: THREE.Object3D, selected: boolean): number {
  const materials = new Set<THREE.MeshStandardMaterial>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || object.userData.softContactShadow) return;
    const assigned = Array.isArray(object.material) ? object.material : [object.material];
    assigned.forEach((material) => {
      if (material instanceof THREE.MeshStandardMaterial) materials.add(material);
    });
    object.userData = { ...object.userData, selectionSurfaceCue: selected };
  });
  materials.forEach((material) => {
    if (material.userData.selectionBaseEmissive === undefined) {
      material.userData = {
        ...material.userData,
        selectionBaseEmissive: material.emissive.getHex(),
        selectionBaseEmissiveIntensity: material.emissiveIntensity,
      };
    }
    const baseEmissive = new THREE.Color(Number(material.userData.selectionBaseEmissive ?? 0));
    const baseIntensity = Number(material.userData.selectionBaseEmissiveIntensity ?? 0);
    // Surface colour is deliberately invariant. Selection is communicated by the two-pixel
    // silhouette and floor footprint; changing emissive channels made timber, stone and metal
    // converge toward mint and destroyed the very material judgment this view is meant to enable.
    material.emissive.copy(baseEmissive);
    material.emissiveIntensity = baseIntensity;
    material.userData = { ...material.userData, selectionSurfaceCue: selected };
    material.needsUpdate = true;
  });
  return selected ? materials.size : 0;
}

export function updateFixtureSelectionSurfaceCues(root: THREE.Object3D, selectedFixtureId?: string): number {
  let selectedMaterialCount = 0;
  const visited = new Set<string>();
  root.traverse((object) => {
    const fixtureId = object.userData.selectableType === 'fixture' ? object.userData.selectableId : undefined;
    if (typeof fixtureId !== 'string' || visited.has(fixtureId)) return;
    visited.add(fixtureId);
    selectedMaterialCount += applyFixtureSelectionSurfaceCue(object, fixtureId === selectedFixtureId);
  });
  return selectedMaterialCount;
}

export function selectionWorldUnitsPerPixel(
  camera: THREE.Camera,
  worldPoint: THREE.Vector3,
  viewportHeight: number,
): number {
  const safeHeight = Math.max(1, viewportHeight);
  if (camera instanceof THREE.OrthographicCamera) {
    return Math.abs(camera.top - camera.bottom) / Math.max(0.001, camera.zoom) / safeHeight;
  }
  if (camera instanceof THREE.PerspectiveCamera) {
    const distance = Math.max(0.05, camera.position.distanceTo(worldPoint));
    return (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * distance) / safeHeight;
  }
  return 1 / safeHeight;
}

function fixtureIdForSelectionHit(object: THREE.Object3D): string | undefined {
  let current: THREE.Object3D | null = object;
  while (current) {
    if (current.userData.selectableType === 'fixture' && typeof current.userData.selectableId === 'string') return current.userData.selectableId;
    current = current.parent;
  }
  return undefined;
}

export function updateFixtureSelectionOverlayForCamera(
  selectionRoot: THREE.Group,
  camera: THREE.Camera,
  modelRoot: THREE.Group,
  viewportHeight: number,
): boolean {
  const fixtureId = selectionRoot.userData.selectionTargetFixtureId as string | undefined;
  const anchor = selectionRoot.userData.selectionTargetAnchor as THREE.Vector3 | undefined;
  if (!fixtureId || !(anchor instanceof THREE.Vector3)) return false;
  const worldAnchor = selectionRoot.localToWorld(anchor.clone());
  selectionRoot.traverse((object) => {
    if (!(object instanceof THREE.Group) || object.userData.selectionPixelSized !== true) return;
    const point = object.getWorldPosition(new THREE.Vector3());
    const edgeRadius = selectionWorldUnitsPerPixel(camera, point, viewportHeight) * Number(object.userData.selectionPixelRadius ?? 1.05);
    object.children.forEach((child) => {
      if (!(child instanceof THREE.Mesh) || !child.name.includes('Selection_')) return;
      child.scale.x = edgeRadius;
      child.scale.z = edgeRadius;
    });
  });

  const direction = worldAnchor.clone().sub(camera.position);
  const anchorDistance = direction.length();
  const raycaster = new THREE.Raycaster(camera.position, direction.normalize(), 0.04, Math.max(0.04, anchorDistance + 0.04));
  const intersections = raycaster.intersectObject(modelRoot, true).filter((intersection) => {
    const material = (intersection.object as THREE.Mesh).material;
    const materials = Array.isArray(material) ? material : material ? [material] : [];
    return !materials.some((item) => item.transparent && item.opacity < 0.22);
  });
  const first = intersections[0];
  const occluded = Boolean(first && fixtureIdForSelectionHit(first.object) !== fixtureId && first.distance < anchorDistance - 0.035);
  const cue = selectionRoot.children.find((object) => object.userData.selectionOcclusionCue) as THREE.Group | undefined;
  if (cue) {
    cue.visible = occluded;
    if (occluded) {
      const cuePoint = cue.getWorldPosition(new THREE.Vector3());
      const unitsPerPixel = selectionWorldUnitsPerPixel(camera, cuePoint, viewportHeight);
      const scale = (unitsPerPixel * Number(cue.userData.selectionCueTargetPixelRadius ?? 8))
        / Number(cue.userData.selectionCueMarkerRadius ?? 0.13);
      cue.scale.setScalar(scale);
    }
  }
  return occluded;
}

function addWorldSpaceSelectionArrow(root: THREE.Group, direction: THREE.Vector3, length: number, color: string, name: string): void {
  const unit = direction.clone().normalize();
  const shaftLength = Math.max(0.08, length - 0.11);
  const material = new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, toneMapped: false });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, shaftLength, 10), material);
  shaft.name = `${name}_Shaft`;
  shaft.position.copy(unit).multiplyScalar(shaftLength / 2);
  shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
  shaft.renderOrder = 95;
  root.add(shaft);
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.13, 12), material);
  head.name = `${name}_Head`;
  head.position.copy(unit).multiplyScalar(shaftLength + 0.065);
  head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), unit);
  head.renderOrder = 95;
  root.add(head);
}

export function addFixtureSelectionOverlay(root: THREE.Group, fixture: Fixture, fixtures: Fixture[], ceilings: Ceiling[], project: StoreProject, mode: TransformMode = 'move', readOnly = false): void {
  const height = fixture.height ?? FIXTURE_KINDS[fixture.kind].height;
  const baseElevation = fixturePlacementBaseElevation(fixture, fixtures, project.ceilingHeight, ceilings);
  const x = toSceneX(fixture.x + fixture.width / 2, project);
  const z = toSceneZ(fixture.y + fixture.depth / 2, project);
  const rotation = (-fixture.rotation * Math.PI) / 180;
  const guideColor = readOnly ? '#9fb5af' : mode === 'rotate' ? '#f0bd68' : '#46d5b7';
  root.userData = {
    ...root.userData,
    selectionTargetFixtureId: fixture.id,
    selectionTargetAnchor: new THREE.Vector3(x, baseElevation + height * 0.52, z),
  };
  const footprintSilhouette = createSelectionFootprintTubeOverlay(fixture.width * 1.08, fixture.depth * 1.08, guideColor);
  footprintSilhouette.position.set(x, baseElevation + 0.032, z);
  footprintSilhouette.rotation.y = rotation;
  root.add(footprintSilhouette);
  // A second, unconnected perimeter hugs the usable top surface. It reads as a
  // target contour under occlusion, while deliberately avoiding a cyan volume box.
  const surfaceSilhouette = createSelectionFootprintTubeOverlay(fixture.width * 1.035, fixture.depth * 1.035, guideColor);
  surfaceSilhouette.name = 'Selection_SurfaceSilhouette';
  surfaceSilhouette.userData = {
    ...surfaceSilhouette.userData,
    selectionFootprintSilhouette: false,
    selectionSurfaceSilhouette: true,
  };
  surfaceSilhouette.position.set(x, baseElevation + height + 0.028, z);
  surfaceSilhouette.rotation.y = rotation;
  root.add(surfaceSilhouette);
  const cueOffset = new THREE.Vector3(fixture.width * 0.6 + 0.1, 0, fixture.depth * 0.6 + 0.1).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation);
  const occlusionCue = createSelectionOcclusionCue(guideColor);
  occlusionCue.position.set(x + cueOffset.x, baseElevation + height + 0.24, z + cueOffset.z);
  root.add(occlusionCue);
  if (readOnly) return;
  const footprintGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(fixture.width * 1.12, fixture.depth * 1.12),
    new THREE.MeshBasicMaterial({
      color: guideColor,
      transparent: true,
      opacity: 0.055,
      depthTest: true,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    }),
  );
  footprintGlow.position.set(x, baseElevation + 0.019, z);
  footprintGlow.rotation.set(-Math.PI / 2, 0, rotation);
  footprintGlow.renderOrder = 87;
  footprintGlow.userData = { selectionFootprintGlow: true, exportExcluded: true, ignoreRaycast: true };
  root.add(footprintGlow);
  const radius = Math.max(fixture.width, fixture.depth) * (mode === 'rotate' ? 0.72 : 0.6);
  if (mode === 'rotate') {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(radius, radius + Math.max(0.012, radius * 0.018), 64),
      new THREE.MeshBasicMaterial({ color: guideColor, side: THREE.DoubleSide, transparent: true, opacity: 0.58, depthTest: true, depthWrite: false, toneMapped: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, baseElevation + 0.018, z);
    ring.renderOrder = 11;
    root.add(ring);
    const spokeGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(x, baseElevation + 0.024, z),
      new THREE.Vector3(x - Math.sin(rotation) * radius, baseElevation + 0.024, z - Math.cos(rotation) * radius),
    ]);
    const spoke = new THREE.Line(spokeGeometry, new THREE.LineBasicMaterial({ color: guideColor, transparent: true, opacity: 0.52, depthTest: true, depthWrite: false, toneMapped: false }));
    spoke.renderOrder = 12;
    root.add(spoke);
  } else {
    const halfWidth = fixture.width * 0.54;
    const halfDepth = fixture.depth * 0.54;
    const tick = Math.max(0.055, Math.min(0.18, radius * 0.22));
    const points: THREE.Vector3[] = [];
    ([-1, 1] as const).forEach((sx) => ([-1, 1] as const).forEach((sz) => {
      const cornerX = sx * halfWidth;
      const cornerZ = sz * halfDepth;
      points.push(
        new THREE.Vector3(cornerX, 0, cornerZ), new THREE.Vector3(cornerX - sx * tick, 0, cornerZ),
        new THREE.Vector3(cornerX, 0, cornerZ), new THREE.Vector3(cornerX, 0, cornerZ - sz * tick),
      );
    }));
    const brackets = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: guideColor, transparent: true, opacity: 0.78, depthTest: true, depthWrite: false, toneMapped: false }),
    );
    brackets.position.set(x, baseElevation + 0.022, z);
    brackets.rotation.y = rotation;
    brackets.renderOrder = 11;
    root.add(brackets);

    const footprintPoints = [
      new THREE.Vector3(-halfWidth, 0, -halfDepth),
      new THREE.Vector3(halfWidth, 0, -halfDepth),
      new THREE.Vector3(halfWidth, 0, halfDepth),
      new THREE.Vector3(-halfWidth, 0, halfDepth),
      new THREE.Vector3(-halfWidth, 0, -halfDepth),
    ];
    const footprint = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(footprintPoints),
      new THREE.LineBasicMaterial({ color: guideColor, transparent: true, opacity: 0.64, depthTest: false, depthWrite: false, toneMapped: false }),
    );
    footprint.position.set(x, baseElevation + 0.026, z);
    footprint.rotation.y = rotation;
    footprint.renderOrder = 89;
    footprint.userData = { selectionFootprint: true, exportExcluded: true, ignoreRaycast: true };
    root.add(footprint);

    const markerRadius = THREE.MathUtils.clamp(Math.min(fixture.width, fixture.depth) * 0.035, 0.025, 0.055);
    ([-1, 1] as const).forEach((sideX) => ([-1, 1] as const).forEach((sideZ) => {
      const marker = new THREE.Mesh(
        new THREE.SphereGeometry(markerRadius, 12, 8),
        new THREE.MeshBasicMaterial({ color: guideColor, depthTest: false, depthWrite: false, toneMapped: false }),
      );
      marker.position.set(
        x + (sideX * halfWidth * Math.cos(rotation) + sideZ * halfDepth * Math.sin(rotation)),
        baseElevation + 0.045,
        z + (-sideX * halfWidth * Math.sin(rotation) + sideZ * halfDepth * Math.cos(rotation)),
      );
      marker.renderOrder = 91;
      marker.userData = { selectionCornerHandle: true, exportExcluded: true, ignoreRaycast: true };
      root.add(marker);
    }));

    const axisLength = Math.max(0.34, Math.min(0.72, Math.max(fixture.width, fixture.depth) * 0.46));
    const axisGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(axisLength, 0, 0),
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -axisLength),
      new THREE.Vector3(0, 0, -axisLength), new THREE.Vector3(-0.06, 0, -axisLength + 0.09),
      new THREE.Vector3(0, 0, -axisLength), new THREE.Vector3(0.06, 0, -axisLength + 0.09),
    ]);
    axisGeometry.setAttribute('color', new THREE.Float32BufferAttribute([
      0.95, 0.34, 0.25, 0.95, 0.34, 0.25,
      0.25, 0.72, 1, 0.25, 0.72, 1,
      0.25, 0.72, 1, 0.25, 0.72, 1,
      0.25, 0.72, 1, 0.25, 0.72, 1,
    ], 3));
    const axes = new THREE.LineSegments(axisGeometry, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false, toneMapped: false }));
    axes.position.set(x, baseElevation + 0.035, z);
    axes.rotation.y = rotation;
    axes.renderOrder = 90;
    axes.userData = { selectionAxes: true, exportExcluded: true, ignoreRaycast: true };
    root.add(axes);
    const solidAxes = new THREE.Group();
    solidAxes.name = 'Selection_WorldAxes';
    const axisOffset = new THREE.Vector3(halfWidth + 0.09, 0, halfDepth + 0.09).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation);
    solidAxes.position.set(x + axisOffset.x, baseElevation + 0.052, z + axisOffset.z);
    solidAxes.rotation.y = rotation;
    solidAxes.userData = { selectionWorldAxes: true, exportExcluded: true, ignoreRaycast: true };
    addWorldSpaceSelectionArrow(solidAxes, new THREE.Vector3(1, 0, 0), axisLength, '#f26b55', 'Selection_AxisX');
    addWorldSpaceSelectionArrow(solidAxes, new THREE.Vector3(0, 0, -1), axisLength, '#51b8ff', 'Selection_AxisZ');
    root.add(solidAxes);
  }
}

export function addValidationFocusOverlay3D(
  root: THREE.Group,
  focus: Readonly<ValidationFocus>,
  activeLevelId: string,
  levels: readonly Level[],
  verticalConnections: readonly VerticalConnection[],
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  walls: Wall[],
  openings: Opening[],
  ceilings: Ceiling[],
  project: StoreProject,
): number {
  if (focus.levelId !== activeLevelId) return 0;
  const overlay = new THREE.Group();
  overlay.name = `ValidationFocus_${safeObjectName(focus.issueId)}`;
  overlay.userData = {
    validationFocus: true,
    validationFocusIssueId: focus.issueId,
    validationFocusType: focus.sourceSelection.type,
    validationFocusLevelId: focus.levelId,
    exportExcluded: true,
    visualizationOnly: true,
    ignoreRaycast: true,
  };
  const ids = [...new Set([focus.sourceSelection.id, ...(focus.sourceSelection.relatedIds ?? [])])];
  const color = '#ff9e4a';
  let count = 0;
  ids.forEach((id) => {
    if (focus.sourceSelection.type === 'vertical-connection') {
      const connection = verticalConnections.find((item) => item.id === id);
      const result = connection ? deriveVerticalConnectionDesign(connection, levels) : undefined;
      if (!result?.ok) return;
      const served = result.design.servedLevels.find((item) => item.levelId === activeLevelId);
      const level = levels.find((item) => item.id === activeLevelId);
      if (!served || !level) return;
      const footprint = result.design.shaft.requiredFootprint;
      addSelectionBoxOverlay(
        overlay,
        footprint.widthMm / 1_000,
        Math.max(0.2, storeyHeightForScene(level.height)),
        footprint.depthMm / 1_000,
        toSceneX(served.point.xMm / 1_000, project),
        storeyHeightForScene(level.height) / 2,
        toSceneZ(served.point.yMm / 1_000, project),
        -THREE.MathUtils.degToRad(footprint.rotationMilliDegrees / 1_000),
        color,
        false,
      );
      count += 1;
      return;
    }
    const selection: Exclude<Selection, null> = { type: focus.sourceSelection.type, id };
    if (selection.type === 'fixture') {
      const fixture = fixtures.find((item) => item.id === id);
      if (!fixture) return;
      const height = fixture.height ?? FIXTURE_KINDS[fixture.kind].height;
      const base = fixturePlacementBaseElevation(fixture, fixtures, project.ceilingHeight, ceilings);
      addSelectionBoxOverlay(
        overlay,
        fixture.width,
        height,
        fixture.depth,
        toSceneX(fixture.x + fixture.width / 2, project),
        base + height / 2,
        toSceneZ(fixture.y + fixture.depth / 2, project),
        -THREE.MathUtils.degToRad(fixture.rotation),
        color,
        false,
      );
      count += 1;
      return;
    }
    const before = overlay.children.length;
    addArchitecturalSelectionOverlay(overlay, selection, zones, obstacles, walls, openings, ceilings, project, true, color);
    if (overlay.children.length > before) count += 1;
  });
  if (count > 0) {
    overlay.userData.validationFocusTargetIds = ids;
    root.add(overlay);
  }
  return count;
}

export function validationFocusWorldTarget3D(
  focus: Readonly<ValidationFocus>,
  activeLevelId: string,
  levels: readonly Level[],
  verticalConnections: readonly VerticalConnection[],
  zones: readonly Zone[],
  fixtures: readonly Fixture[],
  obstacles: readonly Obstacle[],
  walls: readonly Wall[],
  openings: readonly Opening[],
  ceilings: readonly Ceiling[],
  project: StoreProject,
): THREE.Vector3 | null {
  if (focus.levelId !== activeLevelId) return null;
  const id = focus.sourceSelection.id;
  const floor = project.floorElevation ?? 0;
  if (focus.sourceSelection.type === 'vertical-connection') {
    const connection = verticalConnections.find((item) => item.id === id);
    const result = connection ? deriveVerticalConnectionDesign(connection, levels) : undefined;
    const served = result?.ok ? result.design.servedLevels.find((item) => item.levelId === activeLevelId) : undefined;
    const level = levels.find((item) => item.id === activeLevelId);
    return served && level ? new THREE.Vector3(
      toSceneX(served.point.xMm / 1_000, project),
      floor + storeyHeightForScene(level.height) / 2,
      toSceneZ(served.point.yMm / 1_000, project),
    ) : null;
  }
  if (focus.sourceSelection.type === 'zone') {
    const zone = zones.find((item) => item.id === id);
    const center = zone ? zoneCentroid(zone) : undefined;
    return center ? new THREE.Vector3(toSceneX(center.x, project), floor + 0.35, toSceneZ(center.y, project)) : null;
  }
  if (focus.sourceSelection.type === 'fixture') {
    const fixture = fixtures.find((item) => item.id === id);
    if (!fixture) return null;
    const height = fixture.height ?? FIXTURE_KINDS[fixture.kind].height;
    const base = fixturePlacementBaseElevation(fixture, [...fixtures], project.ceilingHeight, [...ceilings]);
    return new THREE.Vector3(toSceneX(fixture.x + fixture.width / 2, project), floor + base + height / 2, toSceneZ(fixture.y + fixture.depth / 2, project));
  }
  if (focus.sourceSelection.type === 'obstacle') {
    const obstacle = obstacles.find((item) => item.id === id);
    if (!obstacle) return null;
    const meta = OBSTACLE_KINDS[obstacle.kind];
    const height = meta.fullHeight ? storeyHeightForScene(project.ceilingHeight) : obstacle.kind === 'blocked' ? 0.04 : obstacle.kind === 'door' ? 2.1 : 1.1;
    return new THREE.Vector3(toSceneX(obstacle.x + obstacle.width / 2, project), floor + height / 2, toSceneZ(obstacle.y + obstacle.depth / 2, project));
  }
  if (focus.sourceSelection.type === 'wall') {
    const wall = walls.find((item) => item.id === id);
    return wall ? new THREE.Vector3(toSceneX((wall.start.x + wall.end.x) / 2, project), floor + wall.baseOffset + wall.height / 2, toSceneZ((wall.start.y + wall.end.y) / 2, project)) : null;
  }
  if (focus.sourceSelection.type === 'opening') {
    const opening = openings.find((item) => item.id === id);
    const wall = opening ? walls.find((item) => item.id === opening.hostWallId) : undefined;
    if (!opening || !wall) return null;
    const dx = wall.end.x - wall.start.x;
    const dy = wall.end.y - wall.start.y;
    const length = Math.hypot(dx, dy);
    if (length < 0.001) return null;
    return new THREE.Vector3(
      toSceneX(wall.start.x + dx / length * opening.offset, project),
      floor + wall.baseOffset + opening.sillHeight + opening.height / 2,
      toSceneZ(wall.start.y + dy / length * opening.offset, project),
    );
  }
  const ceiling = ceilings.find((item) => item.id === id);
  if (!ceiling) return null;
  const points = ceilingFootprint(ceiling);
  const center = points.reduce((sum, point) => ({ x: sum.x + point.x, y: sum.y + point.y }), { x: 0, y: 0 });
  return points.length > 0 ? new THREE.Vector3(
    toSceneX(center.x / points.length, project),
    floor + ceilingCenterElevation(ceiling),
    toSceneZ(center.y / points.length, project),
  ) : null;
}

function addArchitecturalSelectionOverlay(
  root: THREE.Group,
  selection: Exclude<Selection, null>,
  zones: Zone[],
  obstacles: Obstacle[],
  walls: Wall[],
  openings: Opening[],
  ceilings: Ceiling[],
  project: StoreProject,
  readOnly = false,
  color = '#ffd56a',
): void {
  if (selection.type === 'zone') {
    const zone = zones.find((item) => item.id === selection.id);
    if (!zone) return;
    const points = zonePolygon(zone).map((point) => new THREE.Vector3(toSceneX(point.x, project), 0.055, toSceneZ(point.y, project)));
    if (points.length < 3) return;
    const closed = [...points, points[0].clone()];
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(closed),
      new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1, depthTest: false, depthWrite: false, toneMapped: false }),
    );
    line.renderOrder = 90;
    root.add(line);
    if (readOnly) return;
    const posts: THREE.Vector3[] = [];
    points.forEach((point) => posts.push(point.clone().setY(0.025), point.clone().setY(0.22)));
    const corners = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints(posts),
      new THREE.LineBasicMaterial({ color: '#fff3bd', transparent: true, opacity: 0.98, depthTest: false, depthWrite: false, toneMapped: false }),
    );
    corners.renderOrder = 91;
    root.add(corners);
    return;
  }
  if (selection.type === 'obstacle') {
    const obstacle = obstacles.find((item) => item.id === selection.id);
    if (!obstacle) return;
    const meta = OBSTACLE_KINDS[obstacle.kind];
    const height = meta.fullHeight ? storeyHeightForScene(project.ceilingHeight) : obstacle.kind === 'blocked' ? 0.04 : obstacle.kind === 'door' ? 2.1 : 1.1;
    const centerY = obstacle.kind === 'blocked' ? 0.02 : obstacle.kind === 'window' ? 1.25 : height / 2;
    addSelectionBoxOverlay(root, obstacle.width, height, obstacle.depth, toSceneX(obstacle.x + obstacle.width / 2, project), centerY, toSceneZ(obstacle.y + obstacle.depth / 2, project), 0, color, !readOnly);
    return;
  }
  if (selection.type === 'ceiling') {
    const ceiling = ceilings.find((item) => item.id === selection.id);
    if (!ceiling) return;
    if (ceiling.polygon && ceiling.polygon.length >= 3) {
      addSelectionPolygonPrismOverlay(root, ceilingFootprint(ceiling), ceilingCenterElevation(ceiling), Math.max(ceiling.thickness, 0.05), project, color);
    } else {
      addSelectionBoxOverlay(root, ceiling.width, Math.max(ceiling.thickness, 0.05), ceiling.depth, toSceneX(ceiling.x + ceiling.width / 2, project), ceilingCenterElevation(ceiling), toSceneZ(ceiling.y + ceiling.depth / 2, project), 0, color, !readOnly);
    }
    return;
  }
  if (selection.type === 'wall') {
    const wall = walls.find((item) => item.id === selection.id);
    if (!wall) return;
    const dx = wall.end.x - wall.start.x;
    const dy = wall.end.y - wall.start.y;
    const length = Math.hypot(dx, dy);
    if (length < 0.01) return;
    addSelectionBoxOverlay(
      root,
      length,
      wall.height,
      Math.max(wall.thickness, 0.06),
      toSceneX((wall.start.x + wall.end.x) / 2, project),
      wall.baseOffset + wall.height / 2,
      toSceneZ((wall.start.y + wall.end.y) / 2, project),
      -Math.atan2(dy, dx),
      color,
      !readOnly,
    );
    return;
  }
  if (selection.type === 'opening') {
    const opening = openings.find((item) => item.id === selection.id);
    const wall = opening ? walls.find((item) => item.id === opening.hostWallId) : undefined;
    if (!opening || !wall) return;
    const dx = wall.end.x - wall.start.x;
    const dy = wall.end.y - wall.start.y;
    const length = Math.hypot(dx, dy);
    if (length < 0.01) return;
    const from = Math.max(0, opening.offset - opening.width / 2);
    const to = Math.min(length, opening.offset + opening.width / 2);
    if (to - from < 0.015) return;
    const centerOffset = (from + to) / 2;
    const centerX = wall.start.x + (dx / length) * centerOffset;
    const centerY = wall.start.y + (dy / length) * centerOffset;
    addSelectionBoxOverlay(
      root,
      to - from,
      opening.height,
      Math.max(wall.thickness * 1.18, 0.075),
      toSceneX(centerX, project),
      wall.baseOffset + opening.sillHeight + opening.height / 2,
      toSceneZ(centerY, project),
      -Math.atan2(dy, dx),
      color,
      !readOnly,
    );
  }
}

function addSelectionBoxOverlay(
  root: THREE.Group,
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
  rotationY: number,
  color: string,
  showBrackets = true,
): void {
  const source = new THREE.BoxGeometry(width * 1.025, height + 0.025, depth * 1.08);
  const outlineGeometry = new THREE.EdgesGeometry(source, 12);
  source.dispose();
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotationY;
  const outline = new THREE.LineSegments(
    outlineGeometry,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1, depthTest: false, depthWrite: false, toneMapped: false }),
  );
  outline.renderOrder = 90;
  group.add(outline);
  if (!showBrackets) {
    root.add(group);
    return;
  }

  const halfX = width * 0.54;
  const halfY = height * 0.53 + 0.015;
  const halfZ = depth * 0.59;
  const tick = Math.min(0.24, Math.max(0.07, Math.min(width, Math.max(depth, 0.1)) * 0.22));
  const bracketPoints: THREE.Vector3[] = [];
  ([-1, 1] as const).forEach((sx) => ([-1, 1] as const).forEach((sy) => ([-1, 1] as const).forEach((sz) => {
    const corner = new THREE.Vector3(sx * halfX, sy * halfY, sz * halfZ);
    bracketPoints.push(
      corner, new THREE.Vector3(corner.x - sx * tick, corner.y, corner.z),
      corner, new THREE.Vector3(corner.x, corner.y - sy * tick, corner.z),
      corner, new THREE.Vector3(corner.x, corner.y, corner.z - sz * Math.min(tick, Math.max(depth * 0.35, 0.035))),
    );
  })));
  const brackets = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(bracketPoints),
    new THREE.LineBasicMaterial({ color: '#fff3bd', transparent: true, opacity: 1, depthTest: false, depthWrite: false, toneMapped: false }),
  );
  brackets.renderOrder = 91;
  group.add(brackets);
  root.add(group);
}

function addSelectionPolygonPrismOverlay(
  root: THREE.Group,
  footprint: Array<{ x: number; y: number }>,
  centerY: number,
  thickness: number,
  project: StoreProject,
  color: string,
): void {
  if (footprint.length < 3) return;
  const halfHeight = thickness / 2 + 0.012;
  const lower = footprint.map((point) => new THREE.Vector3(toSceneX(point.x, project), centerY - halfHeight, toSceneZ(point.y, project)));
  const upper = footprint.map((point) => new THREE.Vector3(toSceneX(point.x, project), centerY + halfHeight, toSceneZ(point.y, project)));
  const points: THREE.Vector3[] = [];
  footprint.forEach((_, index) => {
    const next = (index + 1) % footprint.length;
    points.push(lower[index], lower[next], upper[index], upper[next], lower[index], upper[index]);
  });
  const outline = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1, depthTest: false, depthWrite: false, toneMapped: false }),
  );
  outline.renderOrder = 91;
  root.add(outline);
}

type ContactShadowBudget = { remaining: number };

function takeSoftContactPatch(
  budget: ContactShadowBudget,
  width: number,
  depth: number,
  opacity: number,
  x: number,
  z: number,
): THREE.Mesh | null {
  if (budget.remaining < 1) return null;
  if (Number.isFinite(budget.remaining)) budget.remaining -= 1;
  return createSoftContactPatch(width, depth, opacity, x, z);
}

function addInstancedFixtureContactShadows(
  root: THREE.Group,
  fixtures: Fixture[],
  project: StoreProject,
  budget: ContactShadowBudget = { remaining: Number.POSITIVE_INFINITY },
): void {
  const candidates = fixtures.filter((fixture) => fixturePlacementMode(fixture) === 'floor' && !fixtureUsesDistributedContactShadows(fixture.kind));
  const maximum = Number.isFinite(budget.remaining) ? Math.max(0, Math.floor(budget.remaining)) : candidates.length;
  const eligible = candidates.slice(0, maximum);
  if (eligible.length === 0) return;
  if (Number.isFinite(budget.remaining)) budget.remaining -= eligible.length;
  const prototype = createFixtureContactShadow(1, 1);
  const prototypeMaterials = Array.isArray(prototype.material) ? prototype.material : [prototype.material];
  prototypeMaterials.forEach(applyFixtureContactShadowProfile);
  const shadows = new THREE.InstancedMesh(prototype.geometry, prototype.material, eligible.length);
  shadows.name = 'Fixture_ContactShadows';
  shadows.renderOrder = 1;
  shadows.frustumCulled = false;
  shadows.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  shadows.userData = { exportExcluded: true, ignoreRaycast: true, fixtureIds: eligible.map((fixture) => fixture.id) };
  root.add(shadows);
  updateInstancedFixtureContactShadows(root, fixtures, project);
}

export function applyFixtureContactShadowProfile(material: THREE.Material): boolean {
  if (!(material instanceof THREE.MeshBasicMaterial)) return false;
  material.opacity = THREE_VISUAL_PROFILE.contactShadowOpacity;
  material.color.set('#1b1d20');
  material.transparent = true;
  material.depthWrite = false;
  material.toneMapped = false;
  material.needsUpdate = true;
  return true;
}

export function fixtureUsesDistributedContactShadows(kind: Fixture['kind']): boolean {
  return kind === 'table2'
    || kind === 'table4'
    || kind === 'sofa'
    || kind === 'counter'
    || kind === 'sink'
    || kind === 'stove';
}

function updateInstancedFixtureContactShadows(root: THREE.Group, fixtures: Fixture[], project: StoreProject): void {
  const shadows = root.getObjectByName('Fixture_ContactShadows') as THREE.InstancedMesh | undefined;
  if (!shadows) return;
  const fixtureIds = (shadows.userData.fixtureIds as string[] | undefined) ?? [];
  const byId = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
  const eligible = fixtureIds.map((id) => byId.get(id)).filter((fixture): fixture is Fixture => Boolean(fixture));
  if (eligible.length !== shadows.count) return;
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const planeRotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  const yawRotation = new THREE.Quaternion();
  const rotation = new THREE.Quaternion();
  eligible.forEach((fixture, index) => {
    const height = fixture.height ?? FIXTURE_KINDS[fixture.kind].height;
    const footprint = Math.sqrt(Math.max(0.01, fixture.width * fixture.depth));
    const spread = THREE.MathUtils.clamp(1.1 + Math.min(2.4, height) * 0.018 + Math.min(2, footprint) * 0.016, 1.1, 1.18);
    position.set(toSceneX(fixture.x + fixture.width / 2, project), 0.011, toSceneZ(fixture.y + fixture.depth / 2, project));
    yawRotation.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (-fixture.rotation * Math.PI) / 180);
    rotation.copy(yawRotation).multiply(planeRotation);
    scale.set(fixture.width * spread + 0.065, fixture.depth * spread + 0.065, 1);
    matrix.compose(position, rotation, scale);
    shadows.setMatrixAt(index, matrix);
  });
  shadows.instanceMatrix.needsUpdate = true;
}

const FAST_FIXTURE_BODY_NAME = 'Fixture_FastBatch_Bodies';
const FAST_FIXTURE_OUTLINE_NAME = 'Fixture_FastBatch_Outlines';
const FAST_FIXTURE_FRONT_NAME = 'Fixture_FastBatch_FrontIndicators';

/**
 * Editing LOD must remain semantic, not become a field of near-black boxes when authored colours
 * are viewed under the allocation-minimal light rig. Preserve hue while bounding HSL lightness and
 * saturation so every instance stays identifiable against the dark studio background.
 */
export function fastFixtureDisplayColor(value: THREE.ColorRepresentation): THREE.Color {
  const color = new THREE.Color(value);
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl, THREE.SRGBColorSpace);
  color.setHSL(
    hsl.h,
    THREE.MathUtils.clamp(hsl.s, 0.12, 0.62),
    THREE.MathUtils.clamp(hsl.l, 0.42, 0.72),
    THREE.SRGBColorSpace,
  );
  return color;
}

const FAST_DINING_TABLE_LIMIT_PER_LEVEL = 24;

/** One unit tabletop preserves the fixture's W/D/H exactly. Tucked chairs are visual context,
 * not additional authored fixtures, clearances or seat records. A single colored static mesh
 * per table kind gives independent readable components without a draw per chair or leg. */
export function createFastDiningTableGeometry(kind: 'table2' | 'table4' | 'counter' | 'chair' | 'chair-counter-high' | 'ice-maker-undercounter' | 'dishwasher-undercounter' | 'water-dispenser-counter' | 'digital-scale-counter' | 'fryer-counter' | 'rice-cart-low' | 'dish-cupboard-closed' | 'combi-oven-closed' | 'cold-worktable-closed' | 'handwash-dispenser-stand' | 'dual-inlet-wastebin' | 'tea-dispenser-counter' | 'knife-board-cabinet-closed' | 'open-lift-dish-dispenser' | 'x-frame-dust-cart-open' | 'umbrella-stand-octo-open' | 'guide-pole-belt-stowed' | 'sign-brilliant-c-blank' | 'bakery-rack-cart-empty' | 'stand-support-chair-min600' | 'three-seat-plywood-bench' | 'shopping-cart-two-tier-empty' | 'shopping-basket-perforated-folded' | 'garment-rack-h-base-min1160' | 'fitting-room-curtainless-open-top' | 'shoe-mirror-stool-dual-ended' | 'signage-digital-a-frame-open' | 'sink-double-no-backguard' | 'electric-griddle-countertop' | 'lateral-glass-showcase-closed' | 'aircon-wall-dual-side-pods' | 'pos-checkout-lane-tower' | 'cart-in-disinfection-cabinet-ramp-reference' | 'pos-compact-15-integrated-printer' | 'pos-flat-12-fixed18' | 'bookcase-six-bay-anchoring-reference' | 'cold-freezer-worktable-closed' | 'showcase-island-open-glass' | 'gas-table-four-ring-backguard-nominal'): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const box = (width: number, height: number, depth: number, x: number, y: number, z: number, shade: number, yaw = 0, offsetX = 0, offsetZ = 0) => {
    const part = new THREE.BoxGeometry(width,height,depth);
    const normals = part.getAttribute('normal');
    const colors = new Float32Array(normals.count * 3);
    for (let i=0;i<normals.count;i++) {
      // Cheap, fixed local face shading makes the legs and side faces readable under the same
      // unlit semantic material as ordinary fast proxies; no normal maps or lighting variant.
      const value=shade*(normals.getY(i)>0.5?1:normals.getY(i)<-0.5?0.65:Math.abs(normals.getX(i))>0.5?0.82:0.92);
      colors.set([value,value,value],i*3);
    }
    part.setAttribute('color',new THREE.BufferAttribute(colors,3));
    part.translate(x,y,z); part.rotateY(yaw); part.translate(offsetX,0,offsetZ);
    parts.push(part);
  };
  if(kind==='ice-maker-undercounter'){
    // Measured closed appliance envelope only, with an illustrative upper door/lower vent.
    // All front pieces face local -Z and remain within the declared W/D/H, no ice or plumbing.
    box(1,1,.94,0,0,.03,.68);
    box(.91,.57,.035,0,.175,-.4825,.9);
    box(.88,.27,.023,0,-.305,-.4815,.28);
    for(let i=0;i<4;i++)box(.78,.025,.008,0,-.405+i*.064,-.496,.58);
  } else if(kind==='dishwasher-undercounter'){
    // Closed-door measured proxy, only illustrative controls and recessed front panel.
    // No racks, plumbing or operational clearance represented.
    box(1,1,.94,0,0,.03,.68);
    box(.90,.66,.035,0,-.005,-.4825,.88);
    box(.88,.10,.021,0,.385,-.482,.38);
    box(.72,.032,.008,0,.27,-.496,.30);
    box(.88,.10,.023,0,-.405,-.4815,.35);
  } else if(kind==='water-dispenser-counter'){
    // Slim measured dispenser envelope: dark shallow alcove and a drip tray, no water,
    // displayed cup volume or supply fittings. All proxy details face local -Z.
    box(1,1,.83,0,0,.085,.72);
    box(.95,.22,.03,0,.36,-.345,.46);
    box(.90,.52,.04,0,-.015,-.35,.22);
    box(.96,.075,.30,0,-.4625,-.35,.43);
    box(.17,.06,.08,0,.22,-.39,.36);
  } else if(kind==='digital-scale-counter'){
    // Closed measured scale envelope at lowest setting. Dark inactive display, platform and
    // base only; no indicated weight, metrological claim, or adjustable foot operation.
    box(.88,.11,.88,0,-.445,0,.30);
    box(1,.61,1,0,-.10,0,.80);
    box(.92,.11,.86,0,.445,.018,.96);
    box(.72,.12,.018,0,.05,-.491,.26);
    box(.54,.055,.007,0,.06,-.4965,.51);
    box(.78,.16,.74,0,.31,.05,.65);
  } else if(kind==='fryer-counter'){
    // Empty illustrative trough, measured body; no oil, food or operating state.
    box(1,.60,1,0,-.20,0,.70);
    for(const x of [-.455,.455])box(.09,.40,1,x,.30,0,.93);
    box(.82,.40,.10,0,.30,.45,.93);
    box(.82,.40,.10,0,.30,-.45,.90);
    box(.76,.05,.72,0,.125,0,.35);
  } else if(kind==='rice-cart-low'){
    // Visual-only deck at 100/150 height ratio; casters and low handle illustrative.
    // This is not a certified or admissible support surface for another fixture.
    box(1,.23,1,0,.0516666666667,0,.88);
    for(const x of [-.37,.37])for(const z of [-.37,.37])box(.12,.34,.12,x,-.33,z,.24);
    for(const x of [-.30,.30])box(.035,.3333333333333,.035,x,.3333333333333,-.44,.70);
    box(.64,.035,.035,0,.4825,-.44,.76);
  } else if(kind==='dish-cupboard-closed'){
    // Measured 1800mm envelope, 150mm clear leg gap, illustrative closed door panel rhythm.
    // No open shelves, dish contents, installed utilities or support load claims.
    box(1,11/12,.95,0,1/24,.025,.70);
    for(const x of [-.45,.45])for(const z of [-.41,.41])box(.055,1/12,.10,x,-11/24,z,.42);
    for(const x of [-.234,.234])for(const y of [-.181,.256])box(.455,.417,.035,x,y,-.4825,.87);
    for(const x of [-.07,.07])for(const y of [-.075,.145])box(.032,.11,.008,x,y,-.496,.28);
  } else if(kind==='combi-oven-closed'){
    // Minimum height closed exterior: 500/553 case depth with protruding front handle.
    // Dark opaque blank door only; no hot-cavity content, thermal or utility clearance claims.
    box(1,.96,500/553,0,.02,(1-500/553)/2,.72);
    for(const x of [-.41,.41])for(const z of [-.31,.40])box(.075,.04,.075,x,-.48,z,.35);
    box(.80,.63,.036,-.055,.04,-.414,.35);
    box(.13,.70,.036,.417,.04,-.414,.48);
    box(.055,.44,.071,-.40,.01,-.4645,.80);
  } else if(kind==='gas-table-four-ring-backguard-nominal'){
    // Static nominal outer model only (1200×600 work height800 + BG200).
    // Actual front protrusion and appliance functionality/installation unverified.
    // Four dark decorative ring silhouettes; no internal gas parts, emission or flame.
    const shell=[.32,.34,.35],cast=[.014,.012,.012],dark=[.010,.011,.012],trim=[.29,.32,.33];
    const physical=(g:THREE.BufferGeometry,rgb:readonly number[])=>{
      g.scale(1/1200,1/1000,1/600).translate(0,-.5,0);
      const n=g.getAttribute('normal'),c=new Float32Array(n.count*3);
      for(let i=0;i<n.count;i++){const shade=n.getY(i)>.5?1:n.getY(i)<-.5?.70:Math.abs(n.getX(i))>.5?.88:.95;c.set(rgb.map(v=>v*shade),i*3);}
      g.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(g);
    };
    const b=(w:number,h:number,d:number,x:number,y:number,z:number,c:readonly number[])=>physical(new THREE.BoxGeometry(w,h,d).translate(-x,y,z),c);
    b(1200,167,582,0,698.5,9,shell);b(1200,18,14,0,791,-293,shell);b(1200,18,20,0,791,290,shell);
    for(const x of [-593,593])b(14,18,566,x,791,-3,shell);
    b(1172,6,566,0,785,-3,dark);b(1200,200,20,0,900,290,shell);
    b(1180,45,4,0,720,-283.5,dark);
    for(const x of [-350,-100,150,400])b(15,38,12,x,724,-294,dark);
    for(const x of [-551,551])for(const z of [-222,243])b(38,615,38,x,307.5,z,trim);
    for(const x of [-365,0,365])b(346,20,442,x,190,10.5,shell);
    for(const [x,z,r] of [[-350,-80,82.5],[150,-80,82.5],[-100,155,40],[400,155,40]]){
      physical(new THREE.TorusGeometry(r-4,4,4,12).rotateX(Math.PI/2).translate(-x,801,z),cast);
      for(const a of [-1,1]){b(10,10,r*.7,x+a*r*.62,815,z,cast);b(r*.7,10,10,x,815,z+a*r*.62,cast);}
    }
  } else if(kind==='showcase-island-open-glass'){
    // Static empty open-top display, 1170×870×830. The lightweight unlit proxy
    // represents the tub and rail geometry only; never opaque substitutes for glass.
    // Transparent physical panes appear only in authenticated native GLB.
    const shell=[.72,.74,.73],frame=[.014,.017,.020],dark=[.004,.005,.007];
    const physical=(g:THREE.BufferGeometry,rgb:readonly number[])=>{
      g.scale(1/1170,1/830,1/870).translate(0,-.5,0);
      const n=g.getAttribute('normal'),c=new Float32Array(n.count*3);
      for(let i=0;i<n.count;i++){const shade=n.getY(i)>.5?1:n.getY(i)<-.5?.70:Math.abs(n.getX(i))>.5?.88:.95;c.set(rgb.map(v=>v*shade),i*3);}
      g.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(g);
    };
    const b=(w:number,h:number,d:number,x:number,y:number,z:number,c:readonly number[])=>physical(new THREE.BoxGeometry(w,h,d).translate(-x,y,z),c);
    b(1000,268,700,0,174,0,shell);
    b(1160,174,860,0,395,0,shell);
    b(1090,2,697,0,483,0,shell);
    for(const z of [-422.5,422.5]){b(1160,79,25,0,523.5,z,shell);b(1170,10,25,0,563,z,frame);}
    for(const x of [-572.5,572.5]){b(25,79,820,x,523.5,0,shell);b(25,10,820,x,563,0,frame);}
    for(const x of [-563,563]){b(30,200,32,x,663,-415,frame);b(20,267,20,x,696.5,415,frame);}
    b(1125,10,14,0,825,416,frame);
    for(const x of [-446,446])for(const z of [-247,259])b(24,55,44,x,27.5,z,frame);
    b(44,56,3,260,201,-349.5,dark);
  } else if(kind==='cold-freezer-worktable-closed'){
    // RFT-120MTCJ: exact closed handle envelope D476, separate top D450, rear
    // offset +13mm. GLB authored +Z front is rotated 180° to local -Z, X flipped.
    // Static closed doors and blank OFF display; no cooling, swing or load claims.
    const shell=[.35,.37,.38],panel=[.033,.039,.044],dark=[.008,.009,.010],trim=[.16,.175,.181];
    const physical=(g:THREE.BufferGeometry,rgb:readonly number[])=>{
      g.scale(1/1200,1/800,1/476).translate(0,-.5,0);
      const n=g.getAttribute('normal'),c=new Float32Array(n.count*3);
      for(let i=0;i<n.count;i++){const shade=n.getY(i)>.5?1:n.getY(i)<-.5?.70:Math.abs(n.getX(i))>.5?.88:.95;c.set(rgb.map(v=>v*shade),i*3);}
      g.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(g);
    };
    const b=(w:number,h:number,d:number,x:number,y:number,z:number,c:readonly number[])=>physical(new THREE.BoxGeometry(w,h,d).translate(-x,y,z),c);
    b(1200,40,450,0,780,13,shell);
    b(1198,660,427,0,430,24.5,shell);
    for(const x of [-281,539])for(const z of [-99,175])b(36,100,36,x,50,z,dark);
    for(const x of [-78,370]){
      b(424,629,7,x,448.5,-191,dark);
      b(420,623,17,x,448.5,-203.5,shell);
      for(const offset of [-84,84])b(30,43,20,x+offset,704,-221,trim);
      b(153,28,8,x,707,-234,trim);
    }
    b(291,366,22,-451.5,577,-201,panel);
    b(291,35,20,-451.5,121,-202,panel);
    for(const x of [-584,-319])b(26,255.5,20,x,266.25,-202,panel);
    b(239,257,3,-451.5,267,-196,dark);
    for(let i=0;i<5;i++)b(239,13,8,-451.5,145+245/5*(i+.5),-208,panel);
    b(240,82,8,-451.5,690,-215,dark);
    b(92,27,2,-470,689,-219.5,panel);
  } else if(kind==='cold-worktable-closed'){
    // Closed cold-worktable, 100mm leg gap, 600mm body depth and 26mm front handle.
    // The proxy does not assert installation/service clearances or support load.
    box(1,.875,600/626,0,.0625,(1-600/626)/2,.72);
    for(const x of [-.44,.44])for(const z of [-.38,.41])box(.065,.125,.10,x,-.4375,z,.35);
    box(.32,.70,.012,-.323,.04,-.452,.36);
    for(const x of [.02,.32])box(.29,.76,.012,x,.04,-.460,.87);
    for(const x of [.02,.32])box(.20,.035,.032,x,.27,-.484,.66);
  } else if(kind==='handwash-dispenser-stand'){
    // Dry well rim 850mm, back panel to 1250mm; no water, faucet operation or plumbing claim.
    // Floor feet, open basin and illustrative dispenser block share one measured envelope.
    box(1,.12,.12,0,.12,.44,.72);
    box(.12,.12,.88,-.44,.12,-.06,.92);box(.12,.12,.88,.44,.12,-.06,.92);
    box(.76,.12,.12,0,.12,-.44,.92);
    box(.76,.035,.64,0,.045,-.035,.45);
    box(1,.32,.10,0,.34,.45,.72);
    for(const x of [-.43,.43])for(const z of [-.40,.40])box(.08,.56,.10,x,-.22,z,.52);
    box(.45,.14,.16,0,.365,.31,.88);
  } else if(kind==='dual-inlet-wastebin'){
    // Approximate gable and two opposite circular cut-outs, dark recessed liner only.
    // Closed body/roof cavity illustration, not waste collection, capacity or support function.
    const eave=.832/.99-.5,rise=.5-eave,slant=Math.hypot(.5,rise),theta=Math.atan2(.5,rise);
    box(.90,.02/.99,.90,0,-.5+.01/.99,0,.35);
    const lower=-.5+.02/.99;
    box(1,eave-lower-.035,1,0,(eave+lower-.035)/2,0,.85);
    box(.96,.012,.96,0,eave-.024,0,.20);
    for(const z of [-.485,.485])box(1,.035,.03,0,eave-.0175,z,.72);
    const makeColoured=(g:THREE.BufferGeometry,shade:number)=>{
      const colors=new Float32Array(g.getAttribute('position').count*3).fill(shade);
      g.setAttribute('color',new THREE.BufferAttribute(colors,3));parts.push(g);
    };
    for(const side of [-1,1]){
      const shape=new THREE.Shape();shape.moveTo(-.5,0);shape.lineTo(.5,0);shape.lineTo(.5,slant);shape.lineTo(-.5,slant);shape.closePath();
      const hole=new THREE.Path();
      const radiusSlope=.05/Math.hypot((rise/slant)*.99,(.5/slant)*.5);
      for(let i=0;i<16;i++){const a=-i*Math.PI/8;const x=.1*Math.cos(a),y=slant*.50+radiusSlope*Math.sin(a);if(i===0)hole.moveTo(x,y);else hole.lineTo(x,y);}
      hole.closePath();shape.holes.push(hole);
      const roof=new THREE.ShapeGeometry(shape,16);roof.rotateX(-side*theta);roof.translate(0,eave,side*.5);
      if(side===-1){const ix=roof.index!,normal=roof.getAttribute('normal');for(let i=0;i<ix.count;i+=3){const b=ix.getX(i+1);ix.setX(i+1,ix.getX(i+2));ix.setX(i+2,b);}for(let i=0;i<normal.count;i++)normal.setXYZ(i,-normal.getX(i),-normal.getY(i),-normal.getZ(i));}
      makeColoured(roof,.80);
      const endShape=new THREE.Shape();endShape.moveTo(-.5,eave-.035);endShape.lineTo(.5,eave-.035);endShape.lineTo(0,.5);endShape.closePath();
      const end=new THREE.ShapeGeometry(endShape);end.rotateY(side*Math.PI/2);end.translate(side*.5,0,0);makeColoured(end,.72);
    }
  } else if(kind==='tea-dispenser-counter'){
    // Measured minimum-height closed case and static cup recess/three nozzle proxies.
    // No liquid, operating controls, temperatures, or plumbing represented.
    box(1,1,.72,0,0,.14,.90);
    box(.94,.27,.28,0,.365,-.36,.86);
    for(const x of [-.44,.44])box(.12,.65,.28,x,-.09,-.36,.80);
    box(.94,.11,.28,0,-.445,-.36,.40);
    box(.78,.56,.035,0,-.08,-.226,.23);
    for(const x of [-.24,0,.24])box(.075,.09,.09,x,.166,-.38,.56);
  } else if(kind==='knife-board-cabinet-closed'){
    // 1530mm closed external envelope, 150mm feet; four doors, opaque inspection inserts.
    // Illustrative controls only, no UV, operation, hygiene or open-door clearances.
    const leg=150/1530, body=1-leg;
    box(1,body,.94,0,leg/2,.03,.72);
    for(const x of [-.43,.43])for(const z of [-.39,.39])box(.09,leg,.11,x,-.5+leg/2,z,.35);
    box(.89,.10,.035,0,.435,-.4675,.45);
    for(const x of [-.224,.224])for(const y of [-.18,.205]){
      box(.44,.355,.045,x,y,-.4625,.86);
      box(.16,.105,.009,x,y+.06,-.485,.31);
      box(.034,.095,.018,x+(x<0?.17:-.17),y,-.491,.47);
    }
  } else if(kind==='open-lift-dish-dispenser'){
    // Fixed empty receiving surface 510x510 at nominal 900mm; approximate open frame/rear column.
    // Four visually cylindrical 100mm casters. No dynamic lift, brake, load or support function.
    const wheel=100/900;
    for(const x of [-.38,.38])for(const z of [-.36,.36]){
      const g=new THREE.CylinderGeometry(.5,.5,1,12).rotateZ(Math.PI/2).scale(.075,wheel,100/640).translate(x,-.5+wheel/2,z);
      g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count*3).fill(.25),3));parts.push(g);
      box(.11,.07,.09,x,-.5+wheel+.035,z,.47);
    }
    box(1,.11,1,0,-.5+wheel+.11/2,0,.74);
    box(.19,.73,.16,0,.075,.42,.73);
    box(510/530,.04,510/640,0,.48,-.04,.86);
    box(.19,.0377777778,.16,0,.4788888889,.42,.70);
  } else if(kind==='x-frame-dust-cart-open'){
    // Empty orange nominal 460x530x700 open bag, fixed blue X frame, four static dark wheels.
    // No folded state, load, capacity, hygiene, brake, swivel, or other mechanism.
    const bagW=460/710,bagD=530/660,bagH=700/950,bagTop=.46,bagBottom=bagTop-bagH;
    const colourLast=(r:number,g:number,b:number)=>{const c=parts[parts.length-1].getAttribute('color');for(let i=0;i<c.count;i++)c.setXYZ(i,c.getX(i)*r,c.getY(i)*g,c.getZ(i)*b);};
    const orange=[1,.31,.025] as const,blue=[.07,.32,.72] as const,dark=[.10,.12,.13] as const;
    box(bagW,.016,bagD,0,bagBottom+.008,0,.68);colourLast(...orange);
    for(const x of [-1,1]){box(.014,bagH,bagD,x*(bagW-.014)/2,(bagTop+bagBottom)/2,0,.92);colourLast(...orange);}
    for(const z of [-1,1]){box(bagW-.028,bagH,.014,0,(bagTop+bagBottom)/2,z*(bagD-.014)/2,.92);colourLast(...orange);}
    for(const z of [-.455,.455])for(const sign of [-1,1]){
      const a=new THREE.Vector2(sign*.435,-.36),b=new THREE.Vector2(-sign*.435,.455),delta=b.clone().sub(a);
      const g=new THREE.BoxGeometry(.045,delta.length(),.055).rotateZ(-Math.atan2(delta.x,delta.y)).translate((a.x+b.x)/2,(a.y+b.y)/2,z);
      const c=new Float32Array(g.getAttribute('position').count*3);for(let i=0;i<c.length;i+=3)c.set(blue,i);g.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(g);
    }
    for(const z of [-.474,.474]){box(1,.045,.052,0,.4775,z,.90);colourLast(...blue);}
    for(const x of [-.445,.445])for(const z of [-.375,.375]){
      const g=new THREE.CylinderGeometry(.5,.5,1,12).rotateZ(Math.PI/2).scale(.11,100/950,100/660).translate(x,-.5+50/950,z);
      const c=new Float32Array(g.getAttribute('position').count*3);for(let i=0;i<c.length;i+=3)c.set(dark,i);g.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(g);
    }
  } else if(kind==='umbrella-stand-octo-open'){
    // Empty illustrative 12x2 true octagonal apertures and sloped blue top.
    // Hole dimension, stance and tray section approximate; no umbrellas, water or stability claim.
    const dark=[.13,.15,.17] as const,blue=[.12,.41,.70] as const;
    const tint=(g:THREE.BufferGeometry,rgb:readonly number[])=>{const c=new Float32Array(g.getAttribute('position').count*3);for(let i=0;i<c.length;i+=3)c.set(rgb,i);g.setAttribute('color',new THREE.BufferAttribute(c,3));};
    box(1,.06,1,0,-.47,0,.85);tint(parts[parts.length-1],dark);
    for(const x of [-.47,.47])for(const z of [-.43,.43]){box(.035,.89,.08,x,-.025,z,.68);tint(parts[parts.length-1],dark);}
    box(.94,.45,.04,0,-.12,-.48,.65);tint(parts[parts.length-1],dark);
    const top=new THREE.Shape();top.moveTo(-.5,-.5);top.lineTo(.5,-.5);top.lineTo(.5,.5);top.lineTo(-.5,.5);top.closePath();
    for(let col=0;col<12;col++)for(const row of [-.23,.23]){
      const hole=new THREE.Path(),cx=(col-5.5)/12;
      for(let i=0;i<8;i++){const t=-i*Math.PI/4;const u=cx+.029*Math.cos(t),v=row+.17*Math.sin(t);if(i===0)hole.moveTo(u,v);else hole.lineTo(u,v);}
      hole.closePath();top.holes.push(hole);
    }
    const plate=new THREE.ShapeGeometry(top,8).rotateX(-Math.PI/2);
    const pos=plate.getAttribute('position');for(let i=0;i<pos.count;i++)pos.setY(i,.47+.06*pos.getZ(i));plate.computeVertexNormals();tint(plate,blue);parts.push(plate);
  } else if(kind==='guide-pole-belt-stowed'){
    // Fixed single stored-belt pole, maximum base diameter 406mm and total H972mm.
    // Recess/cap and yellow leader illustrative, no extension/link/fill, no crowd-control claim.
    const dark=[.09,.11,.12] as const,head=[.13,.15,.16] as const,yellow=[1,.72,.025] as const;
    const tint=(g:THREE.BufferGeometry,rgb:readonly number[])=>{const c=new Float32Array(g.getAttribute('position').count*3);for(let i=0;i<c.length;i+=3)c.set(rgb,i);g.setAttribute('color',new THREE.BufferAttribute(c,3));};
    const lathe=(profile:number[][],rgb:readonly number[])=>{const g=new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),24);tint(g,rgb);parts.push(g);};
    lathe([[0,-.5],[.5,-.5],[.5,-.48],[.485,-.45],[.38,-.405],[.13,-.385],[0,-.385]],dark);
    lathe([[0,-.39],[.098,-.39],[.098,.395],[0,.395]],head);
    lathe([[0,.395],[.135,.395],[.142,.42],[.142,.48],[.128,.5],[0,.5]],dark);
    box(.055,.025,.012,0,.455,-.176,.90);tint(parts[parts.length-1],yellow);
    box(.075,.042,.025,0,.453,-.158,.72);tint(parts[parts.length-1],head);
    box(.14,.013,.08,0,-.422,-.255,.80);tint(parts[parts.length-1],head);
  } else if(kind==='sign-brilliant-c-blank'){
    // Faceted blank molded body, a real shallow inset mounting face, no optional face sheet/text.
    // Nominal W460 D300 H680 and aluminum top W450 D55; closed filler cap illustrative only.
    const gray=[.64,.67,.70] as const,inner=[.49,.52,.55] as const,al=[.80,.82,.84] as const,dark=[.16,.18,.19] as const;
    const tint=(g:THREE.BufferGeometry,rgb:readonly number[])=>{const c=new Float32Array(g.getAttribute('position').count*3);for(let i=0;i<c.length;i+=3)c.set(rgb,i);g.setAttribute('color',new THREE.BufferAttribute(c,3));};
    const rings=[[0,230,150,59],[18,230,150,59],[105,228,135,62.5],[645,223,29,200],[666,223,27,204]] as const;
    const verts=rings.map(([h,w,d,c])=>[[-c,-d],[c,-d],[w,-d*.42],[w,d*.42],[c,d],[-c,d],[-w,d*.42],[-w,-d*.42]].map(([x,z])=>new THREE.Vector3(x/460,h/680-.5,z/300)));
    const points:number[]=[],colors:number[]=[];
    const tri=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,col:readonly number[])=>{for(const p of [a,b,c]){points.push(p.x,p.y,p.z);colors.push(...col);}};
    const quad=(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,d:THREE.Vector3,col:readonly number[])=>{tri(a,c,b,col);tri(a,d,c,col);};
    for(let i=0;i<verts.length-1;i++)for(let k=0;k<8;k++){
      const n=(k+1)%8,f=[verts[i][k],verts[i][n],verts[i+1][n],verts[i+1][k]];
      if(i===2&&(k===0||k===4)){
        const center=f.reduce((sum,v)=>sum.add(v),new THREE.Vector3()).multiplyScalar(.25);
        const inset=f.map(v=>v.clone().lerp(center,.018).add(new THREE.Vector3(0,0,(k===0?1:-1)*.0035/.3)));
        for(let j=0;j<4;j++)quad(f[j],f[(j+1)%4],inset[(j+1)%4],inset[j],gray);
        quad(inset[0],inset[1],inset[2],inset[3],inner);
      }else quad(f[0],f[1],f[2],f[3],gray);
    }
    // Caps (bottom and top) and indexed form compatible with merged geometric proxy.
    for(let k=1;k<7;k++){tri(verts[0][0],verts[0][k],verts[0][k+1],gray);tri(verts[4][0],verts[4][k+1],verts[4][k],gray);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(points.length/3*2),2));g.setIndex(Array.from({length:points.length/3},(_,i)=>i));g.computeVertexNormals();parts.push(g);
    box(450/460,14/680,55/300,0,.5-7/680,0,.90);tint(parts[parts.length-1],al);
    const cap=new THREE.CylinderGeometry(18/460,18/460,.026,12).rotateX(Math.PI/2).scale(1,460/680,1).translate(0,420/680-.5,-.245);
    tint(cap,dark);parts.push(cap);
  } else if(kind==='bakery-rack-cart-empty'){
    // Empty 20 nominal levels: 40 static L-shaped side rails with no tray surfaces.
    // 73mm illustrative pitch, four fixed caster silhouettes; no load, brake, fit, mechanism.
    const wheel=100/1705;
    for(const x of [-.385,.385])for(const z of [-.39,.39]){
      const g=new THREE.CylinderGeometry(.5,.5,1,12).rotateZ(Math.PI/2).scale(.10,wheel,100/620).translate(x,-.5+wheel/2,z);
      g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count*3).fill(.20),3));parts.push(g);
      box(.09,.045,.09,x,-.5+wheel+.0225,z,.46);
    }
    for(const x of [-.47,.47])for(const z of [-.476,.476])box(.060,1-wheel-.04,.048,x,wheel/2+.020,z,.70);
    for(const z of [-.476,.476])box(1,.027,.048,0,.4865,z,.83);
    for(const x of [-.47,.47])box(.06,.027,1,x,.4865,0,.83);
    // Lower crossbars remain below the first illustrative loading rail, keeping all twenty open.
    for(const z of [-.476,.476])box(1,.026,.048,0,-.5+wheel+.04,z,.73);
    for(let level=0;level<20;level++){
      const y=-.5+220/1705+level*73/1705;
      for(const sign of [-1,1]){
        box(.102,.004,.90,sign*.426,y,0,.86);
        box(.008,.012,.90,sign*.474,y+.006,0,.66);
      }
    }
  } else if(kind==='stand-support-chair-min600'){
    // Fixed minimum-height standing support; nominal overall W430 D375 H600.
    // Cushion, two supports and foot plate illustrative only; no adjustment, load or ergonomics.
    const dark=[.09,.10,.11] as const,steel=[.18,.20,.22] as const;
    const tint=(g:THREE.BufferGeometry,rgb:readonly number[])=>{const c=new Float32Array(g.getAttribute('position').count*3);for(let i=0;i<c.length;i+=3)c.set(rgb,i);g.setAttribute('color',new THREE.BufferAttribute(c,3));};
    box(1,.055,1,0,-.4725,0,.86);tint(parts[parts.length-1],steel);
    for(const x of [-.28,.28]){box(.075,.79,.10,x,-.04,.25,.80);tint(parts[parts.length-1],steel);}
    box(.67,.065,.40,0,-.13,-.19,.74);tint(parts[parts.length-1],steel);
    box(.90,.15,.67,0,.425,.02,.90);tint(parts[parts.length-1],dark);
  } else if(kind==='three-seat-plywood-bench'){
    // Three independently curved molded plywood seats, open 20mm illustrative gaps.
    // Fixed nominal envelope 1480×395×430; no load, ergonomic or support certification.
    const steel=[.13,.15,.16] as const,wood=[.61,.31,.14] as const;
    const tint=(g:THREE.BufferGeometry,rgb:readonly number[])=>{const c=new Float32Array(g.getAttribute('position').count*3);for(let i=0;i<c.length;i+=3)c.set(rgb,i);g.setAttribute('color',new THREE.BufferAttribute(c,3));};
    box(.94,.055,.16,0,.32,0,.70);tint(parts[parts.length-1],steel);
    for(const x of [-.38,.38])for(const z of [-.38,.38]){
      const a=new THREE.Vector3(x,-.48,z),b=new THREE.Vector3(x,.32,z*.45);
      const g=new THREE.BoxGeometry(.028,a.distanceTo(b),.07);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize()));g.translate(...a.clone().add(b).multiplyScalar(.5).toArray());tint(g,steel);parts.push(g);
      box(.045,.04,.09,x,-.48,z,.55);tint(parts[parts.length-1],steel);
    }
    for(const cx of [-500/1480,0,500/1480]){
      // 2×4 patch per face; actual curved surface rather than flat painted block.
      const geom=new THREE.BoxGeometry(480/1480,.035,1,4,1,4);
      const pos=geom.getAttribute('position');
      for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),c=Math.max(0,1-(x/(240/1480))**2)*(1-.64*(z/.5)**2);pos.setXYZ(i,x+cx,.4825+pos.getY(i)-30/430*c,z);}
      geom.computeVertexNormals();tint(geom,wood);parts.push(geom);
    }
  } else if(kind==='shopping-cart-two-tier-empty'){
    // Empty fixed two-tier shopping-cart frame. No baskets, contents, rolling or load functions.
    const wheel=.105;
    for(const x of [-.37,.37])for(const z of [-.36,.36]){
      const g=new THREE.CylinderGeometry(.5,.5,1,12).rotateZ(Math.PI/2).scale(.12,wheel,.17).translate(x,-.5+wheel/2,z);
      g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count*3).fill(.25),3));parts.push(g);
      box(.10,.08,.11,x,-.5+wheel+.04,z,.45);
    }
    for(const y of [-.22,.13]){
      for(const z of [-.476,.476])box(1,.035,.048,0,y,z,.80);
      for(const x of [-.476,.476])box(.048,.035,1,x,y,0,.80);
      for(const x of [-.30,-.15,0,.15,.30])box(.025,.02,.90,x,y,0,.66);
    }
    for(const x of [-.44,.44]){box(.08,.82,.08,x,.07,-.46,.70);box(.08,.5,.08,x,-.03,.40,.70);}
    box(1,.045,.08,0,.4775,-.46,.46);
  } else if(kind==='shopping-basket-perforated-folded'){
    // Fixed empty open basket, simplified actual wall slots, two folded dark handle outlines.
    // No motion, measured volume, nesting, load, or cart-fit claim.
    const red=[.75,.06,.045] as const,dark=[.16,.18,.20] as const;
    const tint=(g:THREE.BufferGeometry,rgb:readonly number[])=>{const c=new Float32Array(g.getAttribute('position').count*3);for(let i=0;i<c.length;i+=3)c.set(rgb,i);g.setAttribute('color',new THREE.BufferAttribute(c,3));};
    const part=(w:number,h:number,d:number,x:number,y:number,z:number,col:readonly number[])=>{box(w,h,d,x,y,z,.86);tint(parts[parts.length-1],col);};
    part(.83,.04,.83,0,-.48,0,red);
    for(const z of [-.48,.48])part(1,.065,.04,0,.4675,z,red);
    for(const x of [-.48,.48])part(.04,.065,1,x,.4675,0,red);
    const bar=(a:THREE.Vector3,b:THREE.Vector3,w:number,d:number)=>{const g=new THREE.BoxGeometry(w,a.distanceTo(b),d);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize()));g.translate(...a.clone().add(b).multiplyScalar(.5).toArray());tint(g,red);parts.push(g);};
    for(const z of [-1,1])for(const x of [-.43,-.29,-.145,0,.145,.29,.43])bar(new THREE.Vector3(x*.84,-.46,z*.40),new THREE.Vector3(x,.435,z*.475),.035,.035);
    for(const x of [-1,1])for(const z of [-.40,-.20,0,.20,.40])bar(new THREE.Vector3(x*.40,-.46,z*.84),new THREE.Vector3(x*.475,.435,z),.035,.045);
    for(const z of [-.30,.30]){
      part(.70,.022,.025,0,.475,z,dark);
      for(const x of [-.35,.35])part(.025,.022,.17,x,.475,z+(z<0?-.065:.065),dark);
    }
  } else if(kind==='garment-rack-h-base-min1160'){
    // Fixed minimum 1160mm open H-base pipe rack with no shelf or garments.
    // Approximate elbows/locators, no height adjustment, actual load, assembly or stability.
    for(const x of [-.481,.481]){
      box(.038,.045,1,x,-.44,0,.52);
      for(const z of [-.46,.46])box(.038,.038,.08,x,-.481,z,.32);
      box(.018,.925,22.2/470,x,-.44+.925/2,0,.66);
      box(.035,.037,.035,x,.30,-.038,.42);
    }
    box(.962,.025,.055,0,-.425,0,.58);
    box(1,18/1160,18/470,0,.5-9/1160,0,.71);
  } else if(kind==='fitting-room-curtainless-open-top'){
    // Curtainless 3-sided open-front/open-ceiling fitting room, 80mm named stage.
    // Static gray mirror proxy and narrow rail, no mirror reflection/light, curtain or certification.
    const white=[.94,.94,.91] as const,carpet=[.47,.45,.43] as const,mirror=[.61,.66,.68] as const;
    const tint=(g:THREE.BufferGeometry,rgb:readonly number[])=>{const c=new Float32Array(g.getAttribute('position').count*3);for(let i=0;i<c.length;i+=3)c.set(rgb,i);g.setAttribute('color',new THREE.BufferAttribute(c,3));};
    const wall=60/870;
    for(const x of [-.5+wall/2,.5-wall/2]){box(wall,1,1,x,0,0,.90);tint(parts[parts.length-1],white);}
    box(1-2*wall,1,.06,0,0,.47,.93);tint(parts[parts.length-1],white);
    box(820/870,80/2100,825/900,0,-.5+40/2100,-.018,.74);tint(parts[parts.length-1],carpet);
    box(500/870,1200/2100,5/900,0,.05,.437,.94);tint(parts[parts.length-1],mirror);
    // Thin static front curtain rail only, not a roof/curtain.
    box(750/870,.008,.026,0,.452,-.465,.65);tint(parts[parts.length-1],mirror);
  } else if(kind==='shoe-mirror-stool-dual-ended'){
    // Exact low seat envelope, open chrome frame, two inclined opaque mirror proxies at ±X.
    // No optical reflection, structural load, user ergonomics, or safety certification.
    const chrome=[.55,.59,.62] as const,leather=[.085,.09,.10] as const,glass=[.76,.79,.81] as const,pad=[.12,.13,.14] as const;
    const addPhysical=(g:THREE.BufferGeometry,rgb:readonly number[])=>{
      g.scale(1/.76,1/.4,1/.355).translate(0,-.5,0);
      if(!g.index)g.setIndex(Array.from({length:g.getAttribute('position').count},(_,i)=>i));
      const c=new Float32Array(g.getAttribute('position').count*3);for(let i=0;i<c.length;i+=3)c.set(rgb,i);g.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(g);
    };
    const bar=(a:THREE.Vector3,b:THREE.Vector3,r=.012)=>{const g=new THREE.CylinderGeometry(r,r,a.distanceTo(b),8);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),b.clone().sub(a).normalize()));g.translate(...a.clone().add(b).multiplyScalar(.5).toArray());addPhysical(g,chrome);};
    for(const z of [-.1625,.1625]){
      const pipe=[[-.365,.018],[-.35,.04],[-.205,.308],[-.175,.343],[.175,.343],[.205,.308],[.35,.04],[.365,.018]].map(([x,y])=>new THREE.Vector3(x,y,z));
      for(let i=1;i<pipe.length;i++)bar(pipe[i-1],pipe[i]);
      bar(new THREE.Vector3(-.345,.025,z),new THREE.Vector3(.345,.025,z),.010);
      for(const x of [-.365,.365])addPhysical(new THREE.CylinderGeometry(.015,.015,.012,12).translate(x,.006,z),pad);
    }
    for(const x of [-.15,.15])bar(new THREE.Vector3(x,.342,-.1625),new THREE.Vector3(x,.342,.1625));
    addPhysical(new RoundedBoxGeometry(.36,.052,.33,1,.015).translate(0,.374,0),leather);
    for(const sign of [-1,1]){
      const angle=sign*35*Math.PI/180;
      addPhysical(new THREE.BoxGeometry(.007,.31,.28).rotateZ(angle).translate(sign*.255,.179,0),glass);
    }
  } else if(kind==='bookcase-six-bay-anchoring-reference'){
    // Static six empty bays, nominal dimensions 800×280×2020 mm. Rear panel
    // +Z; open front -Z; five shelf tops FL420/740/1060/1380/1700.
    // Required wall anchoring is explicitly unconfirmed; no bracket/load proof.
    const board=[.83,.835,.805],back=[.76,.775,.75];
    const physical=(g:THREE.BufferGeometry,rgb:readonly number[])=>{
      g.scale(1/800,1/2020,1/280).translate(0,-.5,0);
      const n=g.getAttribute('normal'),c=new Float32Array(n.count*3);
      for(let i=0;i<n.count;i++){const shade=n.getY(i)>.5?1:n.getY(i)<-.5?.70:Math.abs(n.getX(i))>.5?.88:.95;c.set(rgb.map(v=>v*shade),i*3);}
      g.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(g);
    };
    const b=(w:number,h:number,d:number,x:number,y:number,z:number,c:readonly number[])=>physical(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c);
    for(const x of [-390,390])b(20,2020,280,x,1010,0,board);
    b(760,20,280,0,2010,0,board);b(760,20,260,0,90,0,board);
    b(760,80,20,0,40,-100,board);
    b(760,1900,4,0,1050,132,back);
    for(const top of [420,740,1060,1380,1700])b(760,20,260,0,top-10,0,board);
  } else if(kind==='pos-flat-12-fixed18'){
    // Fixed 18-degree 295×265×142 nominal terminal, local front -Z, closed OFF.
    // Cheap metrical silhouette only; approximate inset screen, no reader/hinge.
    const shell=[.004,.005,.006],dark=[.007,.008,.009],screen=[.023,.027,.032],rim=[.25,.27,.29];
    const slope=Math.tan(18*Math.PI/180),top=(z:number)=>142+(z-132.5)*slope;
    const physical=(g:THREE.BufferGeometry,rgb:readonly number[])=>{
      g.computeVertexNormals();g.scale(1/295,1/142,1/265).translate(0,-.5,0);
      const n=g.getAttribute('normal'),c=new Float32Array(n.count*3);
      for(let i=0;i<n.count;i++){const shade=n.getY(i)>.5?1:n.getY(i)<-.5?.70:Math.abs(n.getX(i))>.5?.88:.95;c.set(rgb.map(v=>v*shade),i*3);}
      g.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(g);
    };
    const slab=(w:number,d:number,x:number,z:number,thick:number,inset:number,rgb:readonly number[],base?:number)=>{
      const g=new THREE.BoxGeometry(w,thick,d),a=g.getAttribute('position');
      for(let i=0;i<a.count;i++){const zz=a.getZ(i)+z,high=top(zz)-inset;a.setXYZ(i,a.getX(i)+x,a.getY(i)>0?high:(base??high-thick),zz);}
      physical(g,rgb);
    };
    slab(278,238,0,0,10,13,shell,8);
    slab(295,265,0,0,10,2,shell);
    // Silver perimeter frames the black face; graphite display is an inset plane,
    // not a glowing rectangle, and never protrudes beyond the nominal envelope.
    for(const x of [-146.5,146.5])slab(2,265,x,0,2,0,rim);
    for(const z of [-131.5,131.5])slab(291,2,0,z,2,0,rim);
    for(const x of [-134,134])slab(22,261,x,0,2,.4,shell);
    slab(246,42,0,-109.5,2,.4,shell);slab(246,36,0,112.5,2,.4,shell);
    slab(246,175.4,0,3,1,.6,screen);
    for(const x of [-112,112])for(const z of [-93,93])physical(new THREE.BoxGeometry(18,8,18).translate(x,4,z),dark);
  } else if(kind==='pos-compact-15-integrated-printer'){
    // Static 359×280×419 maximum-height reference. The cheap OFF proxy uses a
    // 265×271 base and tilted dark 15-inch screen, not a working terminal.
    const shell=[.74,.76,.75],dark=[.004,.006,.009],screen=[.027,.033,.037],trim=[.43,.46,.47];
    const physical=(g:THREE.BufferGeometry,rgb:readonly number[])=>{
      g.scale(1/359,1/419,1/280).translate(0,-.5,0);
      const n=g.getAttribute('normal'),c=new Float32Array(n.count*3);
      for(let i=0;i<n.count;i++){const shade=n.getY(i)>.5?1:n.getY(i)<-.5?.70:Math.abs(n.getX(i))>.5?.88:.95;c.set(rgb.map(v=>v*shade),i*3);}
      g.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(g);
    };
    const b=(w:number,h:number,d:number,x:number,y:number,z:number,c:readonly number[])=>physical(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c);
    b(265,100,271,0,50,4.5,shell);
    b(265,30,209,0,115,35.5,shell);
    b(68,9,2,0,96,-132,dark);
    b(120,117,110,0,184,51,shell);
    // 70° side-view nominal pose: use one oriented group for consistent screen plane.
    const a=20*Math.PI/180,H=275;
    const panel=(w:number,h:number,d:number,y:number,z:number,c:readonly number[])=>physical(new THREE.BoxGeometry(w,h,d).translate(0,y,z).rotateX(a).translate(0,419-H*Math.cos(a)/2,-140+H*Math.sin(a)/2),c);
    // Height and depth-normalized front corners match the static folded envelope.
    panel(359,H,26,0,13,shell);
    panel(330,H-18,1,0,-.5,dark);
    panel(304.8,228.6,1,0,-1.5,screen);
    b(18,18,2,0,120,-101,trim);
  } else if(kind==='cart-in-disinfection-cabinet-ramp-reference'){
    // Drawn ramp-installed reference, not the nominal D1000 cabinet. Local front -Z:
    // cabinet rear +650 / front -350, 300 mm low ramp extends to -650. Riser
    // estimated at 25 mm; closed doors, no installed trolley or operating display.
    const shell=[.29,.31,.32],door=[.42,.44,.45],dark=[.009,.011,.013],trim=[.23,.25,.26];
    const physical=(g:THREE.BufferGeometry,rgb:readonly number[])=>{
      g.scale(1/1350,1/2000,1/1300).translate(0,-.5,0);
      const n=g.getAttribute('normal'),c=new Float32Array(n.count*3);
      for(let i=0;i<n.count;i++){const shade=n.getY(i)>.5?1:n.getY(i)<-.5?.70:Math.abs(n.getX(i))>.5?.88:.95;c.set(rgb.map(v=>v*shade),i*3);}
      g.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(g);
    };
    const b=(w:number,h:number,d:number,x:number,y:number,z:number,c:readonly number[])=>physical(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c);
    b(1350,1920,975,0,960,162.5,shell);
    b(1350,70,1000,0,35,150,trim);
    b(1350,110,25,0,1860,-337.5,shell);
    for(const x of [-322,322]){
      b(620,1720,24,x,930,-337,door);
      b(30,140,1,x>0?64:-64,1020,-349.5,dark);
    }
    b(125,42,1,430,1860,-349.5,dark);
    for(const x of [-470,470])b(180,80,180,x,1960,200,trim);
    const ramp=new THREE.BoxGeometry(1350,25,300),a=ramp.getAttribute('position');
    for(let i=0;i<a.count;i++){
      const z=a.getZ(i);
      a.setY(i,a.getY(i)>0?1+(z+150)/300*24:0);
    }
    ramp.computeVertexNormals();ramp.translate(0,0,-500);physical(ramp,trim);
  } else if(kind==='pos-checkout-lane-tower'){
    // Exact 1700×450×1380 mm body envelope, static FL630 top / center tower.
    // GLB native +Z front becomes local -Z after the existing 180-degree wrapper.
    // Open bays are real spaces, not painted signs on a solid cabinet.
    const shell=[.74,.76,.76],white=[.89,.90,.89],dark=[.025,.031,.035],trim=[.39,.42,.43];
    const physical=(g:THREE.BufferGeometry,rgb:readonly number[])=>{
      g.scale(1/1700,1/1380,1/450).translate(0,-.5,0);
      const n=g.getAttribute('normal'),c=new Float32Array(n.count*3);
      for(let i=0;i<n.count;i++){const shade=n.getY(i)>.5?1:n.getY(i)<-.5?.70:Math.abs(n.getX(i))>.5?.88:.95;c.set(rgb.map(v=>v*shade),i*3);}
      g.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(g);
    };
    // x is original reference width, z is local depth (-Z front).
    const b=(w:number,h:number,d:number,x:number,y:number,z:number,c:readonly number[])=>physical(new THREE.BoxGeometry(w,h,d).translate(-x,y,z),c);
    b(1700,18,450,0,617,0,dark);b(1686,4,436,0,628,0,white);
    b(1646,30,428,0,71,3,shell);b(1646,520,26,0,335,202,shell);
    for(const x of [-814,-294,196,814])b(24,520,428,x,346,3,shell);
    for(const [x,w] of [[-554,496],[505,594]])b(w,22,393,x,306,7,shell);
    b(594,100,44,505,550,-191,white);b(124,27,2,505,550,-214,dark);
    b(466,408,175,-49,297,99,trim);
    for(const x of [-795,795])for(const z of [-181,181])b(54,52,52,x,26,z,dark);
    b(276,28,160,0,644,0,trim);b(167,215,110,0,755,25,white);
    b(206,355,107,0,950,31.5,white);
    for(const x of [-83.5,83.5])b(39,355,43,x,950,-43.5,white);
    b(128,34.5,43,0,1110.25,-43.5,white);b(128,186.5,43,0,865.75,-43.5,white);
    b(126,134,4,0,1026,-24,dark);b(137,125,4,0,867,-69,shell);
    const panel=(w:number,h:number,t:number,x:number,y:number,z0:number,z1:number,c:readonly number[])=>{
      const g=new THREE.BoxGeometry(w,h,t),a=g.getAttribute('position');
      for(let i=0;i<a.count;i++)a.setZ(i,a.getZ(i)+(a.getY(i)/h+.5)*(z1-z0)+z0+t/2);
      g.computeVertexNormals();g.translate(-x,y,0);physical(g,c);
    };
    const faceZ=(y:number)=>-85+(y-1108)*50/272;
    panel(480,272,40,0,1244,-85,-35,white);
    panel(352,246,2,-48,1244,faceZ(1121)-2,faceZ(1367)-2,dark);
    panel(84,245,2,182,1243.5,faceZ(1121)-2,faceZ(1366)-2,trim);
    b(53,140,98,132,980,10,trim);b(76,44,103,149,1055,-8,dark);b(40,80,44,139,1005,8,white);
  } else if(kind==='aircon-wall-dual-side-pods'){
    // Static closed 798×396×293 mm envelope. Front is local -Z; no open vane,
    // operation, status light, cable, outdoor unit or extra installation allowance.
    const pale=[.84,.86,.84],fascia=[.94,.95,.94],dark=[.11,.13,.14],gray=[.44,.48,.48];
    const physical=(g:THREE.BufferGeometry,rgb:readonly number[])=>{
      g.scale(1/798,1/293,1/396).translate(0,-.5,0);
      if(!g.index)g.setIndex(Array.from({length:g.getAttribute('position').count},(_,i)=>i));
      const n=g.getAttribute('normal'),c=new Float32Array(n.count*3);for(let i=0;i<n.count;i++){const v=n.getY(i)>.5?1:n.getY(i)<-.5?.70:Math.abs(n.getX(i))>.5?.88:.95;c.set(rgb.map(q=>q*v),i*3);}
      g.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(g);
    };
    const block=(w:number,h:number,d:number,x:number,y:number,z:number,c:readonly number[])=>physical(new THREE.BoxGeometry(w,h,d).translate(x,y,z),c);
    physical(new RoundedBoxGeometry(700,283,388,1,34).translate(0,151.5,0),pale);
    physical(new RoundedBoxGeometry(688,200,4,1,2).translate(0,172,-196),fascia);
    block(674,2,3,0,68,-181,gray);
    physical(new RoundedBoxGeometry(676,45,5,1,2).translate(0,43,-170),fascia);
    for(const sx of [-1,1]){
      physical(new RoundedBoxGeometry(43,293,388,1,20).translate(sx*371.5,146.5,0),pale);
      const cap=new THREE.Shape();cap.moveTo(-198,-100);cap.lineTo(-198,100);cap.quadraticCurveTo(-198,146.5,-150,146.5);cap.lineTo(150,146.5);cap.quadraticCurveTo(198,146.5,198,100);cap.lineTo(198,-100);cap.quadraticCurveTo(198,-146.5,150,-146.5);cap.lineTo(-150,-146.5);cap.quadraticCurveTo(-198,-146.5,-198,-100);
      const hole=new THREE.Path();hole.absellipse(0,4.5,112,105,0,Math.PI*2,true);cap.holes.push(hole);
      physical(new THREE.ShapeGeometry(cap,12).rotateY(sx*Math.PI/2).translate(sx*399,146.5,0),pale);
      physical(new THREE.CircleGeometry(1,18).scale(112,105,1).rotateY(sx*Math.PI/2).translate(sx*394,151,0),dark);
      for(const y of [-76,-46,-16,16,46,76]){const half=112*Math.sqrt(1-(y/105)**2);block(2,5,2*half,sx*397,151+y,0,pale);}
    }
    for(const z of [-86,-44,-2,40,82])block(580,1,5,0,292.5,z,dark);
    for(const y of [75,160,240])block(488,40,4,0,y,196,gray);
  } else if(kind==='lateral-glass-showcase-closed'){
    // 954×419×1800 mm editing envelope; closed glass is represented by thin edge
    // outlines only in this inexpensive opaque proxy, never a false opaque panel.
    const block=(w:number,h:number,d:number,x:number,y:number,z:number,rgb:readonly number[])=>{
      box(w/954,h/1800,d/419,x/954,y/1800-.5,z/419,1);
      const c=parts[parts.length-1].getAttribute('color');
      for(let i=0;i<c.count;i++){const shade=c.getX(i);c.setXYZ(i,rgb[0]*shade,rgb[1]*shade,rgb[2]*shade);}
    };
    const frame=[.085,.095,.11],back=[.022,.027,.033],edge=[.42,.62,.65];
    for(const x of [-464.5,464.5])for(const z of [-197,197])block(25,1800,25,x,900,z,frame);
    for(const z of [-197,197])block(954,25,25,0,1787.5,z,frame);
    for(const x of [-464.5,464.5])block(25,25,419,x,1787.5,0,frame);
    block(910,12,369,0,347,0,frame);
    block(910,1427,5,0,1066.5,187,back);
    for(const y of [637.4,921.8,1206.2,1490.6]){
      for(const z of [-182,182])block(910,5,5,0,y,z,edge);
      for(const x of [-452.5,452.5])block(5,5,369,x,y,0,edge);
    }
    // Closed overlapping sliding-door edge indication, without solid glass surfaces.
    for(const [x,z] of [[10,-197],[-10,-187]])block(3,1418,5,x,1064,z,edge);
    for(const z of [-197,-187])for(const y of [355,1773])block(904,5,4,0,y,z,frame);
  } else if(kind==='electric-griddle-countertop'){
    // 600×630×400 mm fixed display envelope, including 30 mm front protection and
    // 100 mm rear guard; nominal body 600×600×300. Static surface appliance only.
    // Cooking plate and collection depression are distinct, no cable/heat/operation.
    const physical=(g:THREE.BufferGeometry,rgb:readonly number[])=>{
      g.scale(1/600,1/400,1/630).translate(0,-.5,0);
      if(!g.index)g.setIndex(Array.from({length:g.getAttribute('position').count},(_,i)=>i));
      const n=g.getAttribute('normal'),c=new Float32Array(n.count*3);
      for(let i=0;i<n.count;i++){const k=n.getY(i)>.5?1:n.getY(i)<-.5?.62:Math.abs(n.getX(i))>.5?.82:.92;c.set(rgb.map(v=>v*k),i*3);}
      g.setAttribute('color',new THREE.BufferAttribute(c,3));parts.push(g);
    };
    const block=(w:number,h:number,d:number,x:number,y:number,z:number,rgb:readonly number[])=>physical(new THREE.BoxGeometry(w,h,d).translate(x,y,z),rgb);
    const steel=[.63,.66,.68],plate=[.22,.24,.25],dark=[.045,.052,.06],orange=[.88,.28,.025],red=[.55,.025,.025];
    block(600,210,600,0,165,15,steel);
    block(550,20,470,0,290,55,plate);
    // The front collector is visibly below the cooking plate; the overall top is not a single slab.
    for(const x of [-287.5,287.5])block(25,30,600,x,285,15,steel);
    block(550,30,25,0,285,302.5,steel);
    block(550,20,25,0,290,-272.5,steel);
    block(100,5,80,0,272.5,-225,dark);
    block(550,100,3,0,350,290,steel);
    for(const x of [-275,275]){
      const guard=new THREE.BoxGeometry(3,100,470);const pos=guard.getAttribute('position');
      for(let i=0;i<pos.count;i++)if(pos.getY(i)>0)pos.setY(i,-30+(pos.getZ(i)+235)/470*80);
      guard.computeVertexNormals();physical(guard.translate(x,350,55),steel);
    }
    for(const x of [-248,248])for(const z of [-233.5,263.5])physical(new THREE.CylinderGeometry(18,18,60,12).translate(x,30,z),steel);
    block(150,100,6,0,155,-288,steel);
    block(155,9,10,0,210,-290,steel);
    for(const x of [-170,170]){
      block(120,90,4,x,131,-287,dark);
      physical(new THREE.CylinderGeometry(24,24,15,16).rotateX(Math.PI/2).translate(x,137,-298),dark);
      physical(new THREE.TorusGeometry(26,3,5,20).translate(x,137,-306),orange);
      physical(new THREE.CylinderGeometry(5,5,2,10).rotateX(Math.PI/2).translate(x-45,166,-291),red);
      // Static protective bars at the maximum front protrusion, not functional controls.
      block(100,7,7,x,90,-311.5,steel);
      for(const dx of [-46.5,46.5])block(7,7,26,x+dx,90,-298.5,steel);
    }
  } else if(kind==='sink-double-no-backguard'){
    // Nominal 1200×600×800 mm envelope; two open 545×460×250 mm wells,
    // no faucet, backguard or pipework. Static display proxy, not installation design.
    const bx=(w:number,h:number,d:number,x:number,y:number,z:number,shade:number)=>box(w/1200,h/800,d/600,x/1200,y/800-.5,z/600,shade);
    const rim=20;
    for(const z of [-265,265])bx(1200,rim,70,0,790,z,.96);
    for(const x of [-585,585])bx(30,rim,460,x,790,0,.95);
    bx(50,rim,460,0,790,0,.95);
    for(const x of [-297.5,297.5]){
      bx(545,230,15,x,665,-222.5,.74);bx(545,230,15,x,665,222.5,.74);
      bx(15,230,430,x-265,665,0,.76);bx(15,230,430,x+265,665,0,.76);
      bx(545,10,460,x,545,0,.60);
    }
    for(const x of [-550,550])for(const z of [-250,250])bx(38,550,38,x,275,z,.76);
    for(const z of [-250,250])bx(1100,28,24,0,155,z,.72);
    for(const x of [-550,550])bx(24,28,500,x,155,0,.72);
  } else if(kind==='signage-digital-a-frame-open'){
    // Fixed open A-frame: yellow shells with through carry slots and blank dark screen.
    // No image, playback, emissive display, cable, adjustment, or stability certification.
    const yellow=[.91,.61,.045] as const,dark=[.09,.11,.13] as const;
    const tint=(g:THREE.BufferGeometry,rgb:readonly number[])=>{const c=new Float32Array(g.getAttribute('position').count*3);for(let i=0;i<c.length;i+=3)c.set(rgb,i);g.setAttribute('color',new THREE.BufferAttribute(c,3));};
    const rectangle=(path:THREE.Path,x0:number,y0:number,x1:number,y1:number,clockwise=false)=>{path.moveTo(x0,y0);if(clockwise){path.lineTo(x0,y1);path.lineTo(x1,y1);path.lineTo(x1,y0);}else{path.lineTo(x1,y0);path.lineTo(x1,y1);path.lineTo(x0,y1);}path.closePath();};
    const makePanel=(shape:THREE.Shape,side:number,offset:number,colour:readonly number[])=>{
      const g=new THREE.ShapeGeometry(shape,4);const pos=g.getAttribute('position');
      for(let i=0;i<pos.count;i++)pos.setZ(i,side*(.5-.46*(pos.getY(i)+.5)-offset));
      if(side<0){const ix=g.index!;for(let i=0;i<ix.count;i+=3){const b=ix.getX(i+1);ix.setX(i+1,ix.getX(i+2));ix.setX(i+2,b);}}
      g.computeVertexNormals();tint(g,colour);parts.push(g);
    };
    for(const side of [-1,1]){
      const shell=new THREE.Shape();rectangle(shell,-.5,-.5,.5,.5);
      const carry=new THREE.Path();rectangle(carry,-.25,.365,.25,.452,true);shell.holes.push(carry);
      if(side===-1){const opening=new THREE.Path();rectangle(opening,-114/330,-.11,114/330,-.11+408/887,true);shell.holes.push(opening);}
      makePanel(shell,side,0,yellow);
    }
    const lcd=new THREE.Shape();rectangle(lcd,-114/330,-.11,114/330,-.11+408/887);makePanel(lcd,-1,.008,dark);
    box(.73,.018,.79,0,-.45,0,.58);tint(parts[parts.length-1],dark);
  } else if(kind==='counter'){
    box(1,.09,1,0,.455,0,1);
    box(.90,.72,.72,0,.05,0,.60);
    box(.82,.19,.70,0,-.405,0,.28);
    for(const x of [-.225,.225])box(.42,.64,.025,x,.025,-.365,.78);
  } else if(kind==='chair-counter-high'){
    // Measured STIG envelope and seat ratio 630/900; proxy frame/footrest illustrative only.
    // Four feet and upper back reach exact unit bounds, with no attached counter.
    box(.9,.045,340/420,0,.1775,0,.86);
    box(.88,.30,.08,0,.35,.46,.62);
    for(const x of [-.465,.465])for(const z of [-.465,.465])box(.07,.6775,.07,x,-.16125,z,.38);
    box(.86,.04,.06,0,-.19,-.42,.48);
  } else if(kind==='chair'){
    box(1,.075,.92,0,.03,-.04,.82);
    box(.88,.43,.09,0,.285,.455,.65);
    for(const x of [-.39,.39])for(const z of [-.36,.36])box(.065,.4925,.065,x,-.25375,z,.28);
  } else {
  box(1,.085,1,0,.4575,0,1);
  for(const x of [-.38,.38])for(const z of [-.35,.35])box(.075,.915,.075,x,-.0425,z,.27);
  const seats = kind==='table4' ? [[0,-.57,Math.PI],[0,.57,0],[-.57,0,-Math.PI/2],[.57,0,Math.PI/2]] : [[-.57,0,-Math.PI/2],[.57,0,Math.PI/2]];
  const seatWidth=kind==='table2'?.45:.32;
  for(const [x,z,yaw] of seats) {
    box(seatWidth,.07,.30,0,.055,0,.72,yaw,x,z);
    box(seatWidth,.32,.055,0,.24,.125,.53,yaw,x,z);
    for(const dx of [-seatWidth*.32,seatWidth*.32])box(.055,.52,.075,dx,-.24,.02,.25,yaw,x,z);
  }
  }
  const merged=mergeGeometries(parts,false);
  parts.forEach(part=>part.dispose());
  if(!merged)throw new Error('Fast semantic furniture geometry merge failed');
  merged.computeBoundingBox();merged.computeBoundingSphere();
  return merged;
}

/** Recognizable generic proxy for a single reviewed chair envelope, not a native GLB or
 * appearance credential. The fixture's measured dimensions and floor support must agree. */
export function isKnownMeasuredChairProxy(fixture: Fixture): boolean {
  const presetId='ikea-sandsberg-chair-80605430-black';
  const manifest=builtinManifestForPreset(presetId,'far','0.1.2');
  if(fixture.kind!=='chair'||fixture.assetPresetId!==presetId||!manifest
    ||manifest.fidelity.dimensions!=='manufacturer-listing-verified'||manifest.coordinateSystem.anchor!=='support-plane-centered'
    ||manifest.placementMode!=='floor'||fixturePlacementMode(fixture)!=='floor')return false;
  const {width,depth,height}=manifest.dimensionsMm;
  const near=(value:number,mm:number)=>Number.isFinite(value)&&Math.abs(value*1000-mm)<=1+1e-9;
  return near(fixture.width,width)&&near(fixture.depth,depth)&&near(fixture.height??FIXTURE_KINDS.chair.height,height);
}

/** STIG 63 cm only; do not substitute another stool height, model or mounting mode. */
export function isKnownMeasuredHighChairProxy(fixture:Fixture):boolean{
  const presetId='ikea-stig-10498419-black-63';
  const manifest=builtinManifestForPreset(presetId,'far','0.1.1');
  if(fixture.kind!=='chair'||fixture.assetPresetId!==presetId||!manifest
    ||manifest.fidelity.dimensions!=='manufacturer-listing-verified'||manifest.coordinateSystem.anchor!=='support-plane-centered'
    ||manifest.placementMode!=='floor'||fixturePlacementMode(fixture)!=='floor')return false;
  const {width,depth,height}=manifest.dimensionsMm;
  return [[fixture.width,width],[fixture.depth,depth],[fixture.height??FIXTURE_KINDS.chair.height,height]].every(([v,mm])=>Number.isFinite(v)&&Math.abs(v*1000-mm)<=1+1e-9);
}
/** One exact closed undercounter ice-maker envelope; not a refrigeration or installation claim. */
export function isKnownMeasuredIceMakerProxy(fixture:Fixture):boolean{
  const presetId='hoshizaki-im25m2',manifest=builtinManifestForPreset(presetId,'far','0.1.3');
  if(fixture.kind!=='custom'||fixture.assetPresetId!==presetId||!manifest
    ||manifest.fidelity.dimensions!=='manufacturer-listing-verified'||manifest.coordinateSystem.anchor!=='support-plane-centered'
    ||manifest.placementMode!=='floor'||fixturePlacementMode(fixture)!=='floor')return false;
  const {width,depth,height}=manifest.dimensionsMm;
  return [[fixture.width,width],[fixture.depth,depth],[fixture.height??FIXTURE_KINDS.custom.height,height]].every(([v,mm])=>Number.isFinite(v)&&Math.abs(v*1000-mm)<=1+1e-9);
}
/** Exact minimum-height closed dishwasher; adjusted legs are not verified by this model. */
export function isKnownMeasuredDishwasherProxy(fixture:Fixture):boolean{
  const presetId='hoshizaki-jwe400tuc',manifest=builtinManifestForPreset(presetId,'far','0.1.2');
  if(fixture.kind!=='custom'||fixture.assetPresetId!==presetId||!manifest
    ||manifest.fidelity.dimensions!=='manufacturer-listing-verified'||manifest.coordinateSystem.anchor!=='support-plane-centered'
    ||manifest.placementMode!=='floor'||fixturePlacementMode(fixture)!=='floor')return false;
  const {width,depth,height}=manifest.dimensionsMm;
  return [[fixture.width,width],[fixture.depth,depth],[fixture.height??FIXTURE_KINDS.custom.height,height]].every(([v,mm])=>Number.isFinite(v)&&Math.abs(v*1000-mm)<=1+1e-9);
}
type SanitaryEnvelopeShape='washbasin-vessel'|'toilet-tankless-closed'|'rice-cooker-closed'|'water-dispenser-counter'|'digital-scale-counter'|'fryer-counter'|'rice-cart-low'|'dish-cupboard-closed'|'combi-oven-closed'|'cold-worktable-closed'|'handwash-dispenser-stand'|'dual-inlet-wastebin'|'tea-dispenser-counter'|'knife-board-cabinet-closed'|'open-lift-dish-dispenser'|'x-frame-dust-cart-open'|'umbrella-stand-octo-open'|'guide-pole-belt-stowed'|'sign-brilliant-c-blank'|'bakery-rack-cart-empty'|'stand-support-chair-min600'|'three-seat-plywood-bench'|'shopping-cart-two-tier-empty'|'shopping-basket-perforated-folded'|'garment-rack-h-base-min1160'|'fitting-room-curtainless-open-top'|'shoe-mirror-stool-dual-ended'|'signage-digital-a-frame-open'|'sink-double-no-backguard'|'electric-griddle-countertop'|'lateral-glass-showcase-closed'|'aircon-wall-dual-side-pods'|'pos-checkout-lane-tower'|'cart-in-disinfection-cabinet-ramp-reference'|'pos-compact-15-integrated-printer'|'pos-flat-12-fixed18'|'bookcase-six-bay-anchoring-reference'|'cold-freezer-worktable-closed'|'showcase-island-open-glass'|'gas-table-four-ring-backguard-nominal';
/** Unit envelope proxy, not manufacturer appearance or plumbing. Closed toilet has no
 * separate cistern or open bowl; basin has a simple open well and no fittings. */
export function createSanitaryEnvelopeGeometry(shape:SanitaryEnvelopeShape,centered=false,segments=32):THREE.BufferGeometry{
  if(shape==='water-dispenser-counter'||shape==='digital-scale-counter'||shape==='fryer-counter'||shape==='rice-cart-low'||shape==='dish-cupboard-closed'||shape==='combi-oven-closed'||shape==='cold-worktable-closed'||shape==='handwash-dispenser-stand'||shape==='dual-inlet-wastebin'||shape==='tea-dispenser-counter'||shape==='knife-board-cabinet-closed'||shape==='open-lift-dish-dispenser'||shape==='x-frame-dust-cart-open'||shape==='umbrella-stand-octo-open'||shape==='guide-pole-belt-stowed'||shape==='sign-brilliant-c-blank'||shape==='bakery-rack-cart-empty'||shape==='stand-support-chair-min600'||shape==='three-seat-plywood-bench'||shape==='shopping-cart-two-tier-empty'||shape==='shopping-basket-perforated-folded'||shape==='garment-rack-h-base-min1160'||shape==='fitting-room-curtainless-open-top'||shape==='shoe-mirror-stool-dual-ended'||shape==='signage-digital-a-frame-open'||shape==='sink-double-no-backguard'||shape==='electric-griddle-countertop'||shape==='lateral-glass-showcase-closed'||shape==='aircon-wall-dual-side-pods'||shape==='pos-checkout-lane-tower'||shape==='cart-in-disinfection-cabinet-ramp-reference'||shape==='pos-compact-15-integrated-printer'||shape==='pos-flat-12-fixed18'||shape==='bookcase-six-bay-anchoring-reference'||shape==='cold-freezer-worktable-closed'||shape==='showcase-island-open-glass'||shape==='gas-table-four-ring-backguard-nominal'){const geometry=createFastDiningTableGeometry(shape);if(!centered)geometry.translate(0,.5,0);geometry.computeBoundingBox();return geometry;}
  const points=shape==='washbasin-vessel'
    ?[[0,0],[.33,0],[.43,.25],[.5,.85],[.5,1],[.42,1],[.39,.82],[.29,.22],[0,.22]]
    :shape==='rice-cooker-closed'
      ?[[0,0],[.42,0],[.48,.1],[.48,.80],[.5,.81],[.5,.89],[.42,.96],[.18,.96],[.18,1],[0,1]]
      :[[0,0],[.31,0],[.40,.16],[.45,.48],[.5,.72],[.48,.90],[.43,.98],[.34,1],[0,1]];
  const geometry=new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),segments);
  if(centered)geometry.translate(0,-.5,0);
  const normal=geometry.getAttribute('normal'),colors=new Float32Array(normal.count*3);
  for(let i=0;i<normal.count;i++){const shade=.76+.24*Math.max(0,normal.getY(i));colors.set([shade,shade,shade],i*3);}
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));geometry.computeBoundingBox();return geometry;
}
function knownMeasuredSanitaryProxy(fixture:Fixture,fixtures:Fixture[]):SanitaryEnvelopeShape|null{
  if(isVisualOnlyQt300(fixture)&&!hasValidQt300Support(fixture,fixtures))return null;
  if(isVisualOnlyQt30h(fixture)&&!hasValidQt30hSupport(fixture,fixtures))return null;
  if(isBillyAnchoringReference(fixture)&&!billyNominal(fixture))return null;
  if(isRftColdFreezerReference(fixture)&&!rftColdFreezerNominal(fixture))return null;
  if(isSarOpenGlassReference(fixture)&&!sarOpenGlassNominal(fixture))return null;
  if(isMgtxNominalReference(fixture)&&!mgtxNominal(fixture))return null;
  const vessel=fixture.assetPresetId==='toto-ls705-nw1'&&fixture.kind==='washbasin';
  const toilet=fixture.assetPresetId==='lixil-ybc-s40s-dv-s826-bw1'&&fixture.kind==='toilet';
  const rice=fixture.assetPresetId==='tiger-jno-a361xs'&&fixture.kind==='custom';
  const water=fixture.assetPresetId==='hoshizaki-diw30ap'&&fixture.kind==='custom';
  const scale=fixture.assetPresetId==='yamato-uds211w10-min168'&&fixture.kind==='custom';
  const fryer=fixture.assetPresetId==='maruzen-mef5tae'&&fixture.kind==='custom';
  const cart=fixture.assetPresetId==='maruzen-cr44'&&fixture.kind==='custom';
  const cupboard=fixture.assetPresetId==='maruzen-bds156'&&fixture.kind==='custom';
  const oven=fixture.assetPresetId==='hoshizaki-mic3a-min403'&&fixture.kind==='custom';
  const cold=fixture.assetPresetId==='hoshizaki-rt120mncgml'&&fixture.kind==='custom';
  const washstand=fixture.assetPresetId==='maruzen-bshd064h'&&fixture.kind==='custom';
  const waste=fixture.assetPresetId==='yamazaki-yw20lid'&&fixture.kind==='custom';
  const tea=fixture.assetPresetId==='hoshizaki-pte100h3wb-wh-min840'&&fixture.kind==='custom';
  const mcf=fixture.assetPresetId==='maruzen-mcf085b'&&fixture.kind==='custom';
  const msd=fixture.assetPresetId==='maruzen-msdl5151'&&fixture.kind==='custom';
  const xcart=fixture.assetPresetId==='yamazaki-ca387000xmb'&&fixture.kind==='custom';
  const umbrella=fixture.assetPresetId==='yamazaki-ya97lidbl'&&fixture.kind==='custom';
  const guide=fixture.assetPresetId==='yamazaki-yg41lpc'&&fixture.kind==='custom';
  const brilliant=fixture.assetPresetId==='yamazaki-yo52lpc'&&fixture.kind==='custom';
  const bakery=fixture.assetPresetId==='maruzen-mbrc620'&&fixture.kind==='custom';
  const perch=fixture.assetPresetId==='yamazaki-yb173lle-min600'&&fixture.kind==='custom';
  const bench=fixture.assetPresetId==='yamazaki-yb168lwn'&&fixture.kind==='custom';
  const shopcart=fixture.assetPresetId==='yamato-pvn901ec100'&&fixture.kind==='custom';
  const basket=fixture.assetPresetId==='yamato-sl20-red-darkgray-folded'&&fixture.kind==='custom';
  const garment=fixture.assetPresetId==='storeexpress-61-818-91-2-black-min1160'&&fixture.kind==='custom';
  const fitting=fixture.assetPresetId==='storeexpress-61-427-34-1-white-curtainless'&&fixture.kind==='custom';
  const shoestool=fixture.assetPresetId==='storeexpress-61-139-7-1-shoe-mirror-stool'&&fixture.kind==='custom';
  const qt300=hasValidQt300Support(fixture,fixtures);
  const qt30h=hasValidQt30hSupport(fixture,fixtures);
  const billy=billyNominal(fixture);
  const rft=!!rftColdFreezerNominal(fixture);
  const sar=sarOpenGlassNominal(fixture);
  const mgtx=mgtxNominal(fixture);
  const mshc=mshcRampNominal(fixture)!==null;
  const webSpeeza=fixture.assetPresetId==='teraoka-webspeeza-sl-s'&&fixture.kind==='register'&&fixture.shapeKey==='pos-checkout-lane-tower'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId;
  const nocria=fixture.assetPresetId==='fujitsu-as-x404r2'&&fixture.kind==='aircon'&&fixture.shapeKey==='aircon-wall-dual-side-pods'&&fixture.phase!=='demolish'&&!!fixture.hostWallId&&!fixture.supportFixtureId;
  const lateral=fixture.assetPresetId==='storeexpress-lateral-showcase-90-180'&&fixture.kind==='shelf'&&fixture.shapeKey==='lateral-glass-showcase-closed'&&fixture.phase!=='demolish'&&!fixture.supportFixtureId&&!fixture.hostWallId;
  const griddle=fixture.assetPresetId==='maruzen-meg066'&&fixture.kind==='custom'&&fixture.shapeKey==='electric-griddle-countertop';
  const twinSink=fixture.assetPresetId==='maruzen-bs2-126n'&&fixture.kind==='custom'&&fixture.shapeKey==='sink-double-no-backguard';
  const signboard=fixture.assetPresetId==='first-comabo-cm691-yellow-open'&&fixture.kind==='custom';
  if(!vessel&&!toilet&&!rice&&!water&&!scale&&!fryer&&!cart&&!cupboard&&!oven&&!cold&&!washstand&&!waste&&!tea&&!mcf&&!msd&&!xcart&&!umbrella&&!guide&&!brilliant&&!bakery&&!perch&&!bench&&!shopcart&&!basket&&!garment&&!fitting&&!shoestool&&!signboard&&!twinSink&&!griddle&&!lateral&&!nocria&&!webSpeeza&&!mshc&&!qt300&&!qt30h&&!billy&&!rft&&!sar&&!mgtx)return null;
  const manifest=builtinManifestForPreset(fixture.assetPresetId!,'far',cart||xcart||umbrella||guide||basket||fitting||mgtx?'0.1.3':water||scale||fryer||oven||cold||washstand||mcf||msd||brilliant||bakery||shopcart||garment||signboard||griddle||lateral||nocria||webSpeeza||mshc||rft||sar||qt30h?'0.1.2':vessel||rice||cupboard||waste||tea||perch||bench||shoestool||twinSink||qt300||billy?'0.1.1':'0.1.0');
  if(!manifest||manifest.fidelity.dimensions!=='manufacturer-listing-verified'||manifest.coordinateSystem.anchor!=='support-plane-centered'||fixturePlacementMode(fixture)!==manifest.placementMode)return null;
  const near=(v:number,mm:number)=>Number.isFinite(v)&&Math.abs(v*1000-mm)<=1+1e-9;
  const size=manifest.dimensionsMm;
  if(!near(fixture.width,size.width)||!near(fixture.depth,size.depth)||!near(fixture.height??FIXTURE_KINDS[fixture.kind].height,size.height))return null;
  if((vessel||rice||water||scale||fryer||oven||tea||basket||griddle)&&!hasGroundedGeometricSupport(fixture,fixtures))return null;
  return vessel?'washbasin-vessel':rice?'rice-cooker-closed':water?'water-dispenser-counter':scale?'digital-scale-counter':fryer?'fryer-counter':cart?'rice-cart-low':cupboard?'dish-cupboard-closed':oven?'combi-oven-closed':cold?'cold-worktable-closed':washstand?'handwash-dispenser-stand':waste?'dual-inlet-wastebin':tea?'tea-dispenser-counter':mcf?'knife-board-cabinet-closed':msd?'open-lift-dish-dispenser':xcart?'x-frame-dust-cart-open':umbrella?'umbrella-stand-octo-open':guide?'guide-pole-belt-stowed':brilliant?'sign-brilliant-c-blank':bakery?'bakery-rack-cart-empty':perch?'stand-support-chair-min600':bench?'three-seat-plywood-bench':shopcart?'shopping-cart-two-tier-empty':basket?'shopping-basket-perforated-folded':garment?'garment-rack-h-base-min1160':fitting?'fitting-room-curtainless-open-top':shoestool?'shoe-mirror-stool-dual-ended':signboard?'signage-digital-a-frame-open':twinSink?'sink-double-no-backguard':griddle?'electric-griddle-countertop':lateral?'lateral-glass-showcase-closed':nocria?'aircon-wall-dual-side-pods':webSpeeza?'pos-checkout-lane-tower':mshc?'cart-in-disinfection-cabinet-ramp-reference':qt300?'pos-compact-15-integrated-printer':qt30h?'pos-flat-12-fixed18':billy?'bookcase-six-bay-anchoring-reference':rft?'cold-freezer-worktable-closed':sar?'showcase-island-open-glass':mgtx?'gas-table-four-ring-backguard-nominal':'toilet-tankless-closed';
}
/** Up to eleven draw units per level: ordinary body/outline, six shared furniture/appliance and
 * two explicit measured sanitary batches, plus editing front cue. All share 24 enriched cap. */
export function createFastFixtureBatch(
  fixtures: Fixture[],
  project: StoreProject,
  ceilings: Ceiling[] = [],
  showFrontIndicators = true,
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Fixture_FastBatch';
  root.userData = { fastFixtureBatchRoot: true };
  if (fixtures.length === 0) return root;

  const measuredChairIds=new Set(fixtures.filter(f=>!isVisualOnlyQt300(f)&&!isVisualOnlyQt30h(f)&&!isBillyAnchoringReference(f)&&!isRftColdFreezerReference(f)&&!isSarOpenGlassReference(f)&&!isMgtxNominalReference(f)&&isKnownMeasuredChairProxy(f)).map(f=>f.id));
  const measuredHighChairIds=new Set(fixtures.filter(f=>!isVisualOnlyQt300(f)&&!isVisualOnlyQt30h(f)&&!isBillyAnchoringReference(f)&&!isRftColdFreezerReference(f)&&!isSarOpenGlassReference(f)&&!isMgtxNominalReference(f)&&isKnownMeasuredHighChairProxy(f)).map(f=>f.id));
  const measuredIceMakerIds=new Set(fixtures.filter(f=>!isVisualOnlyQt300(f)&&!isVisualOnlyQt30h(f)&&!isBillyAnchoringReference(f)&&!isRftColdFreezerReference(f)&&!isSarOpenGlassReference(f)&&!isMgtxNominalReference(f)&&isKnownMeasuredIceMakerProxy(f)).map(f=>f.id));
  const measuredDishwasherIds=new Set(fixtures.filter(f=>!isVisualOnlyQt300(f)&&!isVisualOnlyQt30h(f)&&!isBillyAnchoringReference(f)&&!isRftColdFreezerReference(f)&&!isSarOpenGlassReference(f)&&!isMgtxNominalReference(f)&&isKnownMeasuredDishwasherProxy(f)).map(f=>f.id));
  const sanitary=new Map(fixtures.flatMap(f=>{const shape=knownMeasuredSanitaryProxy(f,fixtures);return shape?[[f.id,shape] as const]:[];}));
  const measured=(id:string)=>measuredChairIds.has(id)||measuredHighChairIds.has(id)||measuredIceMakerIds.has(id)||measuredDishwasherIds.has(id)||sanitary.has(id);
  const enriched = new Set(fixtures.filter(f => measured(f.id)||((f.kind==='table2'||f.kind==='table4'||f.kind==='counter'||f.kind==='chair') && !f.assetPresetId && !f.shapeKey))
    .sort((a,b)=>Number(measured(b.id))-Number(measured(a.id))||a.id.localeCompare(b.id)).slice(0,FAST_DINING_TABLE_LIMIT_PER_LEVEL).map(f=>f.id));
  const boxFixtures = fixtures.filter(f=>!enriched.has(f.id));
  const allFixtureIds = fixtures.map(fixture=>fixture.id);
  if(boxFixtures.length) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const fixtureIds = boxFixtures.map((fixture) => fixture.id);
  const bodies = new THREE.InstancedMesh(
    geometry,
    // Editing proxies communicate authored type/colour, not a physically shaded finish. Keeping
    // them unlit avoids black crush when the fast light rig, exposure or environment changes.
    // Do not enable material.vertexColors: BoxGeometry has no vertex color attribute and Three.js
    // already enables the independent USE_INSTANCING_COLOR path after setColorAt().
    new THREE.MeshBasicMaterial({
      color: '#ffffff',
      toneMapped: false,
    }),
    boxFixtures.length,
  );
  bodies.name = FAST_FIXTURE_BODY_NAME;
  bodies.castShadow = true;
  bodies.receiveShadow = true;
  bodies.frustumCulled = false;
  bodies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bodies.userData = {
    selectableType: 'fixture',
    fastFixtureBatch: true,
    fixtureIds,
    hiddenFixtureIds: [],
    semanticColorFloor: 0.42,
    semanticColorCeiling: 0.72,
  };

  const outlines = new THREE.InstancedMesh(
    geometry,
    new THREE.MeshBasicMaterial({
      color: '#263330',
      side: THREE.BackSide,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      toneMapped: false,
    }),
    boxFixtures.length,
  );
  outlines.name = FAST_FIXTURE_OUTLINE_NAME;
  outlines.renderOrder = 3;
  outlines.frustumCulled = false;
  outlines.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  outlines.userData = {
    fastFixtureBatch: true,
    fastFixtureOutline: true,
    fixtureIds,
    hiddenFixtureIds: [],
    ignoreRaycast: true,
    exportExcluded: true,
  };
  root.add(bodies,outlines);
  updateFastFixtureBatchMesh(bodies,fixtures,project,ceilings);
  updateFastFixtureBatchMesh(outlines,fixtures,project,ceilings);
  }
  for(const kind of ['table2','table4','counter','chair','chair-counter-high','ice-maker-undercounter','dishwasher-undercounter'] as const) {
    const dining=fixtures.filter(f=>enriched.has(f.id)&&(kind==='chair-counter-high'?measuredHighChairIds.has(f.id):kind==='ice-maker-undercounter'?measuredIceMakerIds.has(f.id):kind==='dishwasher-undercounter'?measuredDishwasherIds.has(f.id):f.kind===kind&&!measuredHighChairIds.has(f.id)));
    if(!dining.length)continue;
    const body=new THREE.InstancedMesh(createFastDiningTableGeometry(kind),new THREE.MeshBasicMaterial({color:'#ffffff',vertexColors:true,toneMapped:false}),dining.length);
    body.name=`${FAST_FIXTURE_BODY_NAME}_${kind}`;body.castShadow=true;body.receiveShadow=true;body.frustumCulled=false;
    body.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    body.userData={selectableType:'fixture',fastFixtureBatch:true,fixtureIds:dining.map(f=>f.id),hiddenFixtureIds:[],fastFurnitureKind:kind,fastMeasuredProxyFixtureIds:dining.filter(f=>measuredChairIds.has(f.id)||measuredHighChairIds.has(f.id)||measuredIceMakerIds.has(f.id)||measuredDishwasherIds.has(f.id)).map(f=>f.id),fastDiningTableKind:kind==='table2'||kind==='table4'?kind:undefined,fastDiningSeatCount:kind==='table4'?4:kind==='table2'?2:kind==='chair'||kind==='chair-counter-high'?1:0,semanticColorFloor:.42,semanticColorCeiling:.72};
    root.add(body);updateFastFixtureBatchMesh(body,fixtures,project,ceilings);
  }
  for(const shape of ['washbasin-vessel','toilet-tankless-closed','rice-cooker-closed','water-dispenser-counter','digital-scale-counter','fryer-counter','rice-cart-low','dish-cupboard-closed','combi-oven-closed','cold-worktable-closed','handwash-dispenser-stand','dual-inlet-wastebin','tea-dispenser-counter','knife-board-cabinet-closed','open-lift-dish-dispenser','x-frame-dust-cart-open','umbrella-stand-octo-open','guide-pole-belt-stowed','sign-brilliant-c-blank','bakery-rack-cart-empty','stand-support-chair-min600','three-seat-plywood-bench','shopping-cart-two-tier-empty','shopping-basket-perforated-folded','garment-rack-h-base-min1160','fitting-room-curtainless-open-top','shoe-mirror-stool-dual-ended','signage-digital-a-frame-open','sink-double-no-backguard','electric-griddle-countertop','lateral-glass-showcase-closed','aircon-wall-dual-side-pods','pos-checkout-lane-tower','cart-in-disinfection-cabinet-ramp-reference','pos-compact-15-integrated-printer','pos-flat-12-fixed18','bookcase-six-bay-anchoring-reference','cold-freezer-worktable-closed','showcase-island-open-glass','gas-table-four-ring-backguard-nominal'] as const){
    const members=fixtures.filter(f=>sanitary.get(f.id)===shape&&enriched.has(f.id));
    if(!members.length)continue;
    const body=new THREE.InstancedMesh(createSanitaryEnvelopeGeometry(shape,true,16),new THREE.MeshBasicMaterial({color:'#ffffff',vertexColors:true,toneMapped:false}),members.length);
    body.name=`${FAST_FIXTURE_BODY_NAME}_${shape}`;body.castShadow=true;body.receiveShadow=true;body.frustumCulled=false;body.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    body.userData={selectableType:'fixture',fastFixtureBatch:true,fixtureIds:members.map(f=>f.id),hiddenFixtureIds:[],fastSanitaryEnvelopeShape:shape,fastMeasuredProxyFixtureIds:members.map(f=>f.id)};
    root.add(body);updateFastFixtureBatchMesh(body,fixtures,project,ceilings);
  }
  const frontGeometry = new THREE.BufferGeometry();
  frontGeometry.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.5, 0, 0.42,
    0.5, 0, 0.42,
    0, 0, -0.58,
  ], 3));
  frontGeometry.setIndex([0, 1, 2]);
  frontGeometry.computeVertexNormals();
  const frontIndicators = new THREE.InstancedMesh(
    frontGeometry,
    new THREE.MeshBasicMaterial({
      color: '#d7eee8',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      toneMapped: false,
    }),
    fixtures.length,
  );
  frontIndicators.name = FAST_FIXTURE_FRONT_NAME;
  frontIndicators.visible = showFrontIndicators;
  frontIndicators.renderOrder = 4;
  frontIndicators.frustumCulled = false;
  frontIndicators.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  frontIndicators.userData = {
    fastFixtureBatch: true,
    fastFixtureFrontIndicator: true,
    fixtureIds: allFixtureIds,
    hiddenFixtureIds: [],
    ignoreRaycast: true,
    exportExcluded: true,
    semanticRole: 'fixture-front-direction',
  };
  root.add(frontIndicators);
  updateFastFixtureBatchMesh(frontIndicators, fixtures, project, ceilings);
  return root;
}

export function setFastFixtureFrontIndicatorsVisible(root: THREE.Object3D, visible:boolean): boolean {
  let changed=false;root.traverse(object=>{if(object.userData.fastFixtureFrontIndicator===true&&object.visible!==visible){object.visible=visible;changed=true;}});return changed;
}

function updateFastFixtureBatchMesh(
  batch: THREE.InstancedMesh,
  fixtures: Fixture[],
  project: StoreProject,
  ceilings: Ceiling[],
): boolean {
  const fixtureIds = batch.userData.fixtureIds as string[] | undefined;
  if (!fixtureIds || fixtureIds.length !== batch.count) return false;
  const byId = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
  if (fixtureIds.some((id) => !byId.has(id))) return false;
  const hidden = new Set((batch.userData.hiddenFixtureIds as string[] | undefined) ?? []);
  const outline = batch.userData.fastFixtureOutline === true;
  const frontIndicator = batch.userData.fastFixtureFrontIndicator === true;
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const localOffset = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  fixtureIds.forEach((id, index) => {
    const fixture = byId.get(id)!;
    if (hidden.has(id)) {
      batch.setMatrixAt(index, matrix.makeScale(0, 0, 0));
      return;
    }
    const height = fixture.height ?? FIXTURE_KINDS[fixture.kind].height;
    const outlinePadding = outline ? Math.max(0.012, Math.min(0.026, Math.min(fixture.width, fixture.depth, height) * 0.035)) : 0;
    const baseElevation = fixturePlacementBaseElevation(fixture, fixtures, project.ceilingHeight, ceilings);
    position.set(
      toSceneX(fixture.x + fixture.width / 2, project),
      baseElevation + height / 2,
      toSceneZ(fixture.y + fixture.depth / 2, project),
    );
    quaternion.setFromAxisAngle(up, (-fixture.rotation * Math.PI) / 180);
    if (frontIndicator) {
      const markerWidth = THREE.MathUtils.clamp(fixture.width * 0.3, 0.12, 0.42);
      const markerDepth = THREE.MathUtils.clamp(fixture.depth * 0.18, 0.08, 0.22);
      // 2D defines the local top edge as the fixture front. Since plan Y maps directly to scene Z,
      // that edge is local -Z in Three.js (and must rotate with the same authored yaw as the body).
      localOffset.set(0, height / 2 + 0.014, -fixture.depth / 2 + markerDepth * 0.44).applyQuaternion(quaternion);
      position.add(localOffset);
      scale.set(markerWidth, 1, markerDepth);
    } else {
      scale.set(fixture.width + outlinePadding, height + outlinePadding, fixture.depth + outlinePadding);
    }
    batch.setMatrixAt(index, matrix.compose(position, quaternion, scale));
    if (!outline && !frontIndicator) batch.setColorAt(index, (batch.userData.fastSanitaryEnvelopeShape==='x-frame-dust-cart-open'||batch.userData.fastSanitaryEnvelopeShape==='umbrella-stand-octo-open'||batch.userData.fastSanitaryEnvelopeShape==='guide-pole-belt-stowed'||batch.userData.fastSanitaryEnvelopeShape==='sign-brilliant-c-blank'||batch.userData.fastSanitaryEnvelopeShape==='stand-support-chair-min600'||batch.userData.fastSanitaryEnvelopeShape==='three-seat-plywood-bench'||batch.userData.fastSanitaryEnvelopeShape==='shopping-basket-perforated-folded'||batch.userData.fastSanitaryEnvelopeShape==='fitting-room-curtainless-open-top'||batch.userData.fastSanitaryEnvelopeShape==='shoe-mirror-stool-dual-ended'||batch.userData.fastSanitaryEnvelopeShape==='signage-digital-a-frame-open'||batch.userData.fastSanitaryEnvelopeShape==='electric-griddle-countertop'||batch.userData.fastSanitaryEnvelopeShape==='lateral-glass-showcase-closed'||batch.userData.fastSanitaryEnvelopeShape==='aircon-wall-dual-side-pods'||batch.userData.fastSanitaryEnvelopeShape==='pos-checkout-lane-tower'||batch.userData.fastSanitaryEnvelopeShape==='cart-in-disinfection-cabinet-ramp-reference'||batch.userData.fastSanitaryEnvelopeShape==='pos-compact-15-integrated-printer'||batch.userData.fastSanitaryEnvelopeShape==='pos-flat-12-fixed18'||batch.userData.fastSanitaryEnvelopeShape==='bookcase-six-bay-anchoring-reference'||batch.userData.fastSanitaryEnvelopeShape==='cold-freezer-worktable-closed'||batch.userData.fastSanitaryEnvelopeShape==='showcase-island-open-glass'||batch.userData.fastSanitaryEnvelopeShape==='gas-table-four-ring-backguard-nominal')?new THREE.Color(1,1,1):fastFixtureDisplayColor(fixture.color));
  });
  batch.instanceMatrix.needsUpdate = true;
  if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
  batch.computeBoundingBox();
  batch.computeBoundingSphere();
  return true;
}

export function setProceduralFixtureProxyVisibility(root: THREE.Object3D, fixtureId: string, visible: boolean): boolean {
  let matched = false;
  const hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
  root.traverse((object) => {
    if (object instanceof THREE.InstancedMesh && object.userData.fastFixtureBatch === true) {
      const fixtureIds = object.userData.fixtureIds as string[] | undefined;
      const index = fixtureIds?.indexOf(fixtureId) ?? -1;
      if (index < 0) return;
      matched = true;
      const hidden = new Set((object.userData.hiddenFixtureIds as string[] | undefined) ?? []);
      if (visible) hidden.delete(fixtureId);
      else {
        hidden.add(fixtureId);
        object.setMatrixAt(index, hiddenMatrix);
        object.instanceMatrix.needsUpdate = true;
        object.computeBoundingBox();
        object.computeBoundingSphere();
      }
      object.userData.hiddenFixtureIds = [...hidden];
      return;
    }
    if (object.userData.selectableId === fixtureId && object.name.startsWith('Fixture_') && !object.name.startsWith('Fixture_ContactShadow')) {
      object.visible = visible;
      matched = true;
    }
  });
  return matched;
}

function resetProceduralFixtureProxyVisibility(root: THREE.Object3D): void {
  root.traverse((object) => {
    if (object instanceof THREE.InstancedMesh && object.userData.fastFixtureBatch === true) object.userData.hiddenFixtureIds = [];
    else if (object.userData.selectableType === 'fixture' && object.name.startsWith('Fixture_') && !object.name.startsWith('Fixture_ContactShadow')) object.visible = true;
  });
}

type ViewportStaticGeometryBatchKind = 'fixture' | 'vertical' | 'facade';

function consolidateStaticGeometryForViewport(group: THREE.Group, kind: ViewportStaticGeometryBatchKind): number {
  group.updateWorldMatrix(true, true);
  const inverseGroup = group.matrixWorld.clone().invert();
  const candidates = new Map<string, Array<{ mesh: THREE.Mesh; geometry: THREE.BufferGeometry }>>();
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh) return;
    if (!object.visible || object.userData.softContactShadow || object.userData.exportExcluded) return;
    let cursor: THREE.Object3D | null = object;
    while (cursor && cursor !== group) {
      if (cursor.userData.visualizationOnly || cursor.userData.presentationSurface) return;
      cursor = cursor.parent;
    }
    if (Array.isArray(object.material) || !object.material || !object.geometry?.attributes.position) return;
    if (Object.keys(object.geometry.morphAttributes).length > 0) return;
    const attributeSignature = (Object.entries(object.geometry.attributes) as Array<[
      string,
      THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
    ]>)
      .map(([name, attribute]) => `${name}:${attribute.itemSize}:${attribute.normalized ? 1 : 0}`)
      .sort()
      .join(',');
    const key = [
      object.material.uuid,
      attributeSignature,
      object.geometry.index ? 'indexed' : 'non-indexed',
      object.castShadow ? 'cast' : 'no-cast',
      object.receiveShadow ? 'receive' : 'no-receive',
      object.renderOrder,
    ].join('|');
    const relativeMatrix = new THREE.Matrix4().multiplyMatrices(inverseGroup, object.matrixWorld);
    const geometry = object.geometry.clone().applyMatrix4(relativeMatrix);
    const entries = candidates.get(key) ?? [];
    entries.push({ mesh: object, geometry });
    candidates.set(key, entries);
  });

  let batchCount = 0;
  candidates.forEach((entries) => {
    if (entries.length < 2) {
      entries.forEach((entry) => entry.geometry.dispose());
      return;
    }
    const merged = mergeGeometries(entries.map((entry) => entry.geometry), false);
    entries.forEach((entry) => entry.geometry.dispose());
    if (!merged) return;
    const first = entries[0].mesh;
    const batch = new THREE.Mesh(merged, first.material);
    const batchLabel = kind === 'fixture' ? 'Fixture' : kind === 'vertical' ? 'Vertical' : 'Facade';
    batch.name = `${batchLabel}_ViewportGeometryBatch_${batchCount + 1}`;
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    batch.renderOrder = first.renderOrder;
    batch.userData = {
      viewportGeometryBatch: true,
      viewportGeometryBatchKind: kind,
      [`${kind}GeometryBatch`]: true,
      [`${kind}GeometryBatchVersion`]: 'material-local-merge-v1',
      [`${kind}GeometrySourcePartCount`]: entries.length,
      [`${kind}GeometrySourcePartNames`]: entries.map((entry) => entry.mesh.name),
      [`${kind}GeometrySourcePartMetadata`]: entries.map((entry) => ({ ...entry.mesh.userData })),
    };
    entries.forEach(({ mesh }) => {
      mesh.parent?.remove(mesh);
      mesh.geometry.dispose();
    });
    group.add(batch);
    batchCount += 1;
  });
  group.userData[`${kind}ViewportGeometryBatchCount`] = batchCount;
  group.updateWorldMatrix(true, true);
  return batchCount;
}

function consolidateFixtureGeometryForViewport(group: THREE.Group): number {
  return consolidateStaticGeometryForViewport(group, 'fixture');
}

/**
 * Distributed chair/sofa feet use identical radial uniforms but previously paid one draw per
 * patch. Merge only exact-uniform siblings inside the owning fixture so selection visibility and
 * physical core/penumbra dimensions remain unchanged.
 */
export function consolidateFixtureContactShadowsForViewport(group: THREE.Group): number {
  group.updateWorldMatrix(true, true);
  const inverseGroup = group.matrixWorld.clone().invert();
  const candidates = new Map<string, Array<{
    mesh: THREE.Mesh;
    geometry: THREE.BufferGeometry;
    material: THREE.ShaderMaterial;
  }>>();
  group.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh || !object.userData.softContactShadow) return;
    if (!(object.material instanceof THREE.ShaderMaterial) || !object.geometry?.attributes.position) return;
    const material = object.material;
    const uniformNumber = (name: string) => Number(material.uniforms[name]?.value ?? Number.NaN);
    const key = [
      uniformNumber('uOpacity').toFixed(6),
      uniformNumber('uCoreRadius').toFixed(6),
      uniformNumber('uPenumbraRadius').toFixed(6),
      material.vertexShader,
      material.fragmentShader,
      material.side,
      material.depthTest ? 1 : 0,
      material.depthWrite ? 1 : 0,
      object.renderOrder,
    ].join('|');
    const relativeMatrix = new THREE.Matrix4().multiplyMatrices(inverseGroup, object.matrixWorld);
    const geometry = object.geometry.clone().applyMatrix4(relativeMatrix);
    const entries = candidates.get(key) ?? [];
    entries.push({ mesh: object, geometry, material });
    candidates.set(key, entries);
  });
  let batchCount = 0;
  candidates.forEach((entries) => {
    if (entries.length < 2) {
      entries.forEach((entry) => entry.geometry.dispose());
      return;
    }
    const merged = mergeGeometries(entries.map((entry) => entry.geometry), false);
    entries.forEach((entry) => entry.geometry.dispose());
    if (!merged) return;
    const first = entries[0];
    const batch = new THREE.Mesh(merged, first.material);
    batch.name = `Fixture_ContactShadow_Batch_${batchCount + 1}`;
    batch.renderOrder = first.mesh.renderOrder;
    batch.castShadow = false;
    batch.receiveShadow = false;
    batch.userData = {
      ...first.mesh.userData,
      fixtureContactShadowBatch: true,
      fixtureContactShadowBatchVersion: 'exact-uniform-merge-v1',
      fixtureContactShadowSourceCount: entries.length,
      fixtureContactShadowSourceProfiles: entries.map((entry) => ({ ...entry.mesh.userData })),
    };
    entries.forEach((entry, index) => {
      entry.mesh.parent?.remove(entry.mesh);
      entry.mesh.geometry.dispose();
      if (index > 0 && entry.material !== first.material) entry.material.dispose();
    });
    group.add(batch);
    batchCount += 1;
  });
  group.userData.fixtureContactShadowBatchCount = batchCount;
  group.updateWorldMatrix(true, true);
  return batchCount;
}

export type ViewportShadowCasterBudgetStats = Readonly<{
  before: number;
  after: number;
  suppressedFixtureCasters: number;
  suppressedStagingCasters: number;
}>;

/**
 * Contact patches own furniture grounding, so the sun pass needs only the two largest silhouette
 * casters per fixture. Micro tableware and presentation dressing stay visible and lit but no
 * longer multiply the first VSM render; architectural shell/facade/stair casters are untouched.
 */
export function applyDetailedViewportShadowCasterBudget(root: THREE.Object3D): ViewportShadowCasterBudgetStats {
  root.updateWorldMatrix(true, true);
  let before = 0;
  let suppressedFixtureCasters = 0;
  let suppressedStagingCasters = 0;
  root.traverse((object) => {
    if (object instanceof THREE.Mesh && object.castShadow) before += 1;
  });
  const fixtureRoots: THREE.Object3D[] = [];
  root.traverse((object) => {
    if (object.userData.selectableType === 'fixture' && typeof object.userData.selectableId === 'string') fixtureRoots.push(object);
  });
  fixtureRoots.forEach((fixtureRoot) => {
    const casters: Array<{ mesh: THREE.Mesh; score: number }> = [];
    fixtureRoot.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || !object.castShadow || object.userData.softContactShadow) return;
      if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
      const size = object.geometry.boundingBox?.getSize(new THREE.Vector3()) ?? new THREE.Vector3();
      const scale = object.getWorldScale(new THREE.Vector3());
      const extent = Math.max(size.x * Math.abs(scale.x), size.y * Math.abs(scale.y), size.z * Math.abs(scale.z));
      const positionCount = object.geometry.getAttribute('position')?.count ?? 0;
      casters.push({ mesh: object, score: extent * 1_000_000 + positionCount });
    });
    casters.sort((first, second) => second.score - first.score || first.mesh.name.localeCompare(second.mesh.name));
    casters.slice(2).forEach(({ mesh }) => {
      mesh.castShadow = false;
      mesh.userData = { ...mesh.userData, viewportShadowCasterSuppressed: 'contact-backed-micro-geometry' };
      suppressedFixtureCasters += 1;
    });
  });
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !object.castShadow || !object.userData.visualizationOnly) return;
    object.castShadow = false;
    object.userData = { ...object.userData, viewportShadowCasterSuppressed: 'presentation-staging' };
    suppressedStagingCasters += 1;
  });
  let after = 0;
  root.traverse((object) => {
    if (object instanceof THREE.Mesh && object.castShadow) after += 1;
  });
  root.userData.viewportShadowCasterBudget = {
    version: 'contact-backed-silhouette-v1',
    before,
    after,
    suppressedFixtureCasters,
    suppressedStagingCasters,
  };
  return Object.freeze({ before, after, suppressedFixtureCasters, suppressedStagingCasters });
}

function consolidateVerticalGeometryForViewport(group: THREE.Group): number {
  return consolidateStaticGeometryForViewport(group, 'vertical');
}

function consolidateFacadeGeometryForViewport(group: THREE.Group): number {
  return consolidateStaticGeometryForViewport(group, 'facade');
}

/** 種別ごとの簡易パラメトリック什器。原点=底面中心。 */
function buildFixtureMesh(
  fixture: Fixture,
  selected: boolean,
  renderLod: RenderLod,
  allowContactShadows = true,
  contactShadowBudget: ContactShadowBudget = { remaining: Number.POSITIVE_INFINITY },
  allowVisualizationStaging = false,
  qtReferenceSupportValid = false,
): THREE.Group {
  const meta = FIXTURE_KINDS[fixture.kind];
  const group = new THREE.Group();
  group.name = `Fixture_${safeObjectName(fixture.name)}`;
  group.userData = { fixtureId: fixture.id, kind: fixture.kind };
  const color = new THREE.Color(fixture.color);
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.68,
    metalness: 0.045,
    envMapIntensity: 0.72,
    emissive: new THREE.Color('#000000'),
    emissiveIntensity: 0,
  });
  const w = fixture.width;
  const d = fixture.depth;
  const h = fixture.height ?? meta.height;
  const floorContacts = allowContactShadows && fixturePlacementMode(fixture) === 'floor';
  const finish = () => {
    applyFixtureSelectionSurfaceCue(group, selected);
    return group;
  };

  const add = (mesh: THREE.Mesh) => {
    const contact = mesh.userData.softContactShadow === true;
    mesh.castShadow = !contact;
    mesh.receiveShadow = !contact;
    group.add(mesh);
  };

  if (renderLod === 'fast') {
    const body = boxMesh(w, h, d, material);
    body.position.y = h / 2;
    add(body);
    const outline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)),
      new THREE.LineBasicMaterial({ color: selected ? '#3b8f80' : '#273331', transparent: true, opacity: selected ? 0.76 : 0.45 }),
    );
    outline.position.copy(body.position);
    group.add(outline);
    return finish();
  }
  if(isBillyAnchoringReference(fixture)&&!billyNominal(fixture)){
    const body=boxMesh(w,h,d,material);body.position.y=h/2;add(body);return finish();
  }
  if(isMgtxNominalReference(fixture)&&!mgtxNominal(fixture)){
    const body=boxMesh(w,h,d,material);body.position.y=h/2;add(body);return finish();
  }
  if(isSarOpenGlassReference(fixture)&&!sarOpenGlassNominal(fixture)){
    const body=boxMesh(w,h,d,material);body.position.y=h/2;add(body);return finish();
  }
  if(isRftColdFreezerReference(fixture)&&!rftColdFreezerNominal(fixture)){
    const body=boxMesh(w,h,d,material);body.position.y=h/2;add(body);return finish();
  }
  if((isVisualOnlyQt300(fixture)||isVisualOnlyQt30h(fixture))&&!qtReferenceSupportValid){
    // Unconfirmed QT-300: authored envelope only, not a generic glowing POS or
    // visually claimed exact reference. The historical generic ID is untouched.
    const body=boxMesh(w,h,d,material);body.position.y=h/2;add(body);return finish();
  }
  applyArchitecturalMicrostructure(material, 'powder-coat', Math.max(2, w * 3), Math.max(2, h * 3));

  const shapeKey = fixture.shapeKey ?? (fixture.assetPresetId===BILLY_PRESET_ID?'shelf-open':resolveAssetRenderProfile(fixture.assetPresetId)?.shapeKey);
  if (shapeKey && buildProfiledFixture(shapeKey, fixture, add, material, color, w, d, h, floorContacts, contactShadowBudget)) return finish();

  switch (fixture.kind) {
    case 'table2':
    case 'table4': {
      const timber = applyArchitecturalMicrostructurePhysical(new THREE.MeshPhysicalMaterial({
        color: color.clone().lerp(new THREE.Color('#d7ad79'), 0.34),
        roughness: 0.4,
        metalness: 0.01,
        clearcoat: 0.32,
        clearcoatRoughness: 0.3,
        anisotropy: 0.5,
        anisotropyRotation: 0,
        envMapIntensity: 0.96,
      }), 'timber', w, d);
      const edge = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#67462f', roughness: 0.54, metalness: 0.02, envMapIntensity: 0.54 }), 'timber', 4, 2);
      const pedestal = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#303936', roughness: 0.28, metalness: 0.68, envMapIntensity: 1.08 }), 'brushed-metal', 2, 7);
      const upholstery = applyArchitecturalMicrostructurePhysical(new THREE.MeshPhysicalMaterial({
        color: '#315247', roughness: 0.92, metalness: 0, sheen: 0.5, sheenRoughness: 0.76, sheenColor: new THREE.Color('#86a99b'),
      }), 'fabric', 0.4, 0.8);
      const top = roundedBoxMesh(w, 0.065, d, Math.min(0.035, Math.min(w, d) * 0.045), timber);
      top.position.y = h - 0.0325;
      add(top);
      const apron = roundedBoxMesh(w * 0.88, 0.07, d * 0.88, 0.018, edge);
      apron.position.y = h - 0.085;
      add(apron);
      const column = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.072, h * 0.82, 16), pedestal);
      column.position.y = h * 0.43;
      add(column);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * 0.24, Math.min(w, d) * 0.29, 0.042, 24), pedestal);
      foot.position.y = 0.021;
      add(foot);
      const chairs: Array<[number, number, number]> = fixture.kind === 'table4'
        ? [[0, -d / 2 - 0.27, Math.PI], [0, d / 2 + 0.27, 0], [-w / 2 - 0.27, 0, -Math.PI / 2], [w / 2 + 0.27, 0, Math.PI / 2]]
        : [[-w / 2 - 0.27, 0, -Math.PI / 2], [w / 2 + 0.27, 0, Math.PI / 2]];
      if(!isTableOnlyFixture(fixture)) chairs.forEach(([x, z, yaw], index) => addDiningChair(group, x, z, yaw, upholstery, pedestal, index, floorContacts, contactShadowBudget));
      if (floorContacts) {
        const pedestalContact = Math.min(w, d) * 0.62;
        const contact = takeSoftContactPatch(contactShadowBudget, pedestalContact, pedestalContact * 0.88, 0.28, 0, 0);
        if (contact) add(contact);
      }
      if (allowVisualizationStaging && !isTableOnlyFixture(fixture)) {
        addTabletopPlaceSettings(group, fixture.kind === 'table4' ? 4 : 2, w, d, h);
      }
      break;
    }
    case 'chair': {
      // Standalone generic chair, original illustrative geometry. All pieces stay inside the
      // authored support-centered W/D/H envelope and the feet meet the supporting plane.
      const seatMaterial=new THREE.MeshStandardMaterial({color:color.clone(),roughness:.64,metalness:0});
      const frameMaterial=new THREE.MeshStandardMaterial({color:'#39423f',roughness:.54,metalness:.16});
      const piece=(ww:number,hh:number,dd:number,x:number,y:number,z:number,mat:THREE.Material)=>{const mesh=boxMesh(ww,hh,dd,mat);mesh.position.set(x,y,z);add(mesh);};
      piece(w,h*.075,d*.92,0,h*.53,-d*.04,seatMaterial);
      piece(w*.88,h*.43,d*.09,0,h*.785,d*.455,seatMaterial);
      for(const x of [-w*.39,w*.39])for(const z of [-d*.36,d*.36])piece(w*.065,h*.4925,d*.065,x,h*.24625,z,frameMaterial);
      break;
    }
    case 'sofa': {
      const upholstery = applyArchitecturalMicrostructurePhysical(new THREE.MeshPhysicalMaterial({
        color: color.clone().lerp(new THREE.Color('#98594c'), 0.56),
        roughness: 0.94,
        metalness: 0,
        sheen: 0.58,
        sheenRoughness: 0.76,
        sheenColor: new THREE.Color('#d79a86'),
      }), 'fabric', w, d);
      const seam = new THREE.MeshStandardMaterial({ color: '#713b32', roughness: 0.76, metalness: 0 });
      const timber = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#514237', roughness: 0.58, metalness: 0.02, envMapIntensity: 0.62 }), 'timber', 4, 3);
      const pillowMaterial = applyArchitecturalMicrostructurePhysical(new THREE.MeshPhysicalMaterial({
        color: '#d4b47e', roughness: 0.88, metalness: 0, sheen: 0.62, sheenRoughness: 0.78, sheenColor: new THREE.Color('#f3d8aa'), envMapIntensity: 0.42,
      }), 'fabric', Math.min(0.34, w * 0.22), Math.min(0.31, h * 0.34));
      const plinth = roundedBoxMesh(w * 0.86, 0.075, d * 0.64, 0.022, timber);
      plinth.position.set(0, 0.153, 0.035);
      add(plinth);
      const deck = roundedBoxMesh(w, 0.28, d * 0.82, 0.085, upholstery);
      deck.position.set(0, 0.31, 0.03);
      add(deck);
      const cushionCount = w > 1.35 ? 3 : 2;
      const cushionWidth = w * 0.84 / cushionCount;
      for (let index = 0; index < cushionCount; index += 1) {
        const x = -w * 0.42 + cushionWidth * (index + 0.5);
        const seat = roundedBoxMesh(cushionWidth - 0.025, 0.12, d * 0.62, 0.045, upholstery);
        seat.position.set(x, 0.49, d * 0.055);
        seat.rotation.x = -0.025;
        add(seat);
        const back = roundedBoxMesh(cushionWidth - 0.03, Math.max(0.3, h * 0.43), 0.13, 0.045, upholstery);
        back.position.set(x, h * 0.7, -d * 0.34);
        back.rotation.x = -0.08;
        add(back);
        const welt = roundedBoxMesh(cushionWidth - 0.07, 0.012, 0.014, 0.005, seam);
        welt.position.set(x, 0.545, d * 0.37);
        add(welt);
        const backButton = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), seam);
        backButton.scale.z = 0.42;
        backButton.position.set(x, h * 0.7, -d * 0.34 + 0.071);
        add(backButton);
        [-1, 1].forEach((side) => {
          const seatPiping = roundedBoxMesh(0.012, 0.014, d * 0.5, 0.004, seam);
          seatPiping.position.set(x + side * (cushionWidth * 0.5 - 0.024), 0.538, d * 0.055);
          add(seatPiping);
        });
      }
      const backShell = roundedBoxMesh(w * 0.96, Math.max(0.35, h * 0.58), 0.16, 0.045, upholstery);
      backShell.position.set(0, h * 0.63, -d * 0.4);
      add(backShell);
      [-w / 2 + 0.08, w / 2 - 0.08].forEach((x) => {
        const arm = roundedBoxMesh(0.16, 0.48, d * 0.8, 0.055, upholstery);
        arm.position.set(x, 0.38, 0.015);
        add(arm);
        const armWelt = roundedBoxMesh(0.012, 0.014, d * 0.66, 0.004, seam);
        armWelt.position.set(x, 0.622, 0.012);
        add(armWelt);
      });
      const throwPillow = roundedBoxMesh(Math.min(0.34, w * 0.22), Math.min(0.31, h * 0.34), 0.12, 0.055, pillowMaterial);
      throwPillow.position.set(-w * 0.31, h * 0.68, -d * 0.22);
      throwPillow.rotation.set(-0.16, 0.08, -0.12);
      add(throwPillow);
      const pillowButton = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), seam);
      pillowButton.scale.z = 0.4;
      pillowButton.position.set(-w * 0.31, h * 0.68, -d * 0.151);
      add(pillowButton);
      ([-1, 1] as const).forEach((sideX) => ([-1, 1] as const).forEach((sideZ) => {
        const legX = sideX * w * 0.4;
        const legZ = sideZ * d * 0.29;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.14, 12), timber);
        leg.position.set(legX, 0.07, legZ);
        add(leg);
        const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.016, 14), new THREE.MeshStandardMaterial({ color: '#6f7778', roughness: 0.32, metalness: 0.78, envMapIntensity: 1.1 }));
        ferrule.position.set(legX, 0.008, legZ);
        add(ferrule);
        if (floorContacts) {
          const contact = takeSoftContactPatch(contactShadowBudget, 0.15, 0.15, 0.28, legX, legZ);
          if (contact) add(contact);
        }
      }));
      break;
    }
    case 'register': {
      const bodyMaterial = applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial({
        color: color.clone().lerp(new THREE.Color('#344d5d'), 0.68), roughness: 0.38, metalness: 0.08, clearcoat: 0.38, clearcoatRoughness: 0.3, envMapIntensity: 0.9,
      }), 'powder-coat', Math.max(3, w * 3), Math.max(3, h * 3));
      const topMaterial = applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial({ color: '#cfc0ab', roughness: 0.24, metalness: 0.02, clearcoat: 0.48, clearcoatRoughness: 0.2, specularIntensity: 0.92, envMapIntensity: 0.96 }), 'ceramic', 4, 3);
      const toeMaterial = new THREE.MeshStandardMaterial({ color: '#202a2d', roughness: 0.42, metalness: 0.28 });
      const accentMaterial = new THREE.MeshStandardMaterial({ color: '#946d43', roughness: 0.62, metalness: 0.035 });
      const counterHeight = Math.min(h, 0.9);
      const counter = roundedBoxMesh(w, counterHeight - 0.07, d * 0.94, 0.055, bodyMaterial);
      counter.position.y = (counterHeight - 0.07) / 2 + 0.07;
      add(counter);
      const toe = roundedBoxMesh(w * 0.9, 0.1, d * 0.82, 0.018, toeMaterial);
      toe.position.y = 0.05;
      add(toe);
      const top = roundedBoxMesh(w * 1.035, 0.07, d, 0.025, topMaterial);
      top.position.y = counterHeight + 0.02;
      add(top);
      const slatCount = Math.max(5, Math.min(10, Math.round(w / 0.13)));
      for (let index = 0; index < slatCount; index += 1) {
        const slat = roundedBoxMesh(w * 0.025, counterHeight * 0.56, 0.025, 0.006, accentMaterial);
        slat.position.set(-w * 0.39 + (w * 0.78 / Math.max(1, slatCount - 1)) * index, counterHeight * 0.46, -d * 0.485);
        add(slat);
      }
      const screenMat = new THREE.MeshPhysicalMaterial({ color: '#14232c', roughness: 0.22, metalness: 0.18, clearcoat: 0.68, clearcoatRoughness: 0.18 });
      const screen = roundedBoxMesh(Math.min(w * 0.42, 0.44), Math.min(h * 0.42, 0.48), 0.055, 0.025, screenMat);
      screen.position.set(0, Math.min(h + 0.18, Math.max(1.0, h * 0.95)), -d * 0.18);
      screen.rotation.x = -0.18;
      add(screen);
      const stem = roundedBoxMesh(0.055, 0.24, 0.055, 0.015, toeMaterial);
      stem.position.set(0, counterHeight + 0.13, -d * 0.08);
      add(stem);
      const display = roundedBoxMesh(Math.min(w * 0.32, 0.34), Math.min(h * 0.25, 0.24), 0.012, 0.014, new THREE.MeshStandardMaterial({ color: '#74c7d4', emissive: '#1c6f7f', emissiveIntensity: 0.42, roughness: 0.18 }));
      display.position.set(0, screen.position.y, -d * 0.212);
      display.rotation.x = screen.rotation.x;
      add(display);
      const uiWhite = new THREE.MeshBasicMaterial({ color: '#d7fbf6', transparent: true, opacity: 0.88, depthTest: true, toneMapped: false });
      [0.035, 0, -0.035].forEach((offset, index) => {
        const uiLine = roundedBoxMesh(Math.min(w * (index === 0 ? 0.2 : 0.14), 0.2), 0.009, 0.006, 0.003, uiWhite);
        uiLine.position.set(-0.025, display.position.y + offset, -d * 0.222);
        uiLine.rotation.x = screen.rotation.x;
        add(uiLine);
      });
      const terminal = roundedBoxMesh(Math.min(w * 0.22, 0.24), 0.045, d * 0.2, 0.012, toeMaterial);
      terminal.position.set(w * 0.27, counterHeight + 0.075, -d * 0.05);
      terminal.rotation.x = -0.16;
      add(terminal);
      const printer = roundedBoxMesh(Math.min(w * 0.25, 0.28), 0.11, d * 0.2, 0.018, toeMaterial);
      printer.position.set(-w * 0.27, counterHeight + 0.09, -d * 0.04);
      add(printer);
      const printerSlot = roundedBoxMesh(Math.min(w * 0.18, 0.2), 0.012, 0.016, 0.004, screenMat);
      printerSlot.position.set(-w * 0.27, counterHeight + 0.146, d * 0.035);
      add(printerSlot);
      const receipt = roundedBoxMesh(Math.min(w * 0.15, 0.17), 0.004, d * 0.16, 0.003, new THREE.MeshStandardMaterial({ color: '#f4f1e8', roughness: 0.92 }));
      receipt.position.set(-w * 0.27, counterHeight + 0.165, -d * 0.015);
      receipt.rotation.x = -0.16;
      add(receipt);
      const scanner = new THREE.Mesh(new THREE.TorusGeometry(Math.min(0.055, w * 0.05), 0.008, 8, 20, Math.PI), toeMaterial);
      scanner.position.set(w * 0.12, counterHeight + 0.115, d * 0.08);
      scanner.rotation.set(Math.PI / 2, 0, Math.PI / 2);
      add(scanner);
      const drawerReveal = roundedBoxMesh(w * 0.48, counterHeight * 0.28, 0.012, 0.006, toeMaterial);
      drawerReveal.name = 'Fixture_Register_CashDrawer';
      drawerReveal.position.set(0, counterHeight * 0.58, d * 0.478);
      add(drawerReveal);
      const drawerPull = roundedBoxMesh(w * 0.18, 0.022, 0.032, 0.007, accentMaterial);
      drawerPull.name = 'Fixture_Register_CashDrawerPull';
      drawerPull.position.set(0, counterHeight * 0.64, d * 0.505);
      add(drawerPull);
      const cableMaterial = new THREE.MeshStandardMaterial({ color: '#394447', roughness: 0.46, metalness: 0.16, envMapIntensity: 0.82 });
      const cableCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(w * 0.27, counterHeight + 0.055, -d * 0.02),
        new THREE.Vector3(w * 0.2, counterHeight + 0.025, d * 0.12),
        new THREE.Vector3(w * 0.07, counterHeight + 0.028, d * 0.16),
        new THREE.Vector3(0, counterHeight + 0.055, d * 0.1),
      ]);
      const terminalCable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 24, 0.012, 8, false), cableMaterial);
      terminalCable.name = 'Fixture_Register_POSCable';
      add(terminalCable);
      if (floorContacts) {
        const contact = takeSoftContactPatch(contactShadowBudget, w * 0.88, d * 0.8, 0.27, 0, 0);
        if (contact) add(contact);
      }
      break;
    }
    case 'counter': {
      const stainless = applyArchitecturalMicrostructurePhysical(new THREE.MeshPhysicalMaterial({ color: '#bdc8c5', roughness: 0.32, metalness: 0.82, anisotropy: 0.86, envMapIntensity: 1.3 }), 'brushed-metal', w, d);
      const apronMat = applyArchitecturalMicrostructurePhysical(new THREE.MeshPhysicalMaterial({ color: '#66584a', roughness: 0.46, metalness: 0.02, anisotropy: 0.42, envMapIntensity: 0.82 }), 'timber', w, Math.max(0.18, h * 0.28));
      const legMat = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#65706d', roughness: 0.3, metalness: 0.64, envMapIntensity: 0.96 }), 'brushed-metal', 2, 8);
      const top = roundedBoxMesh(w, 0.075, d, 0.018, stainless);
      top.position.y = h;
      add(top);
      const apron = roundedBoxMesh(w * 0.94, Math.max(0.18, h * 0.28), d * 0.9, 0.025, apronMat);
      apron.position.y = Math.max(0.18, h * 0.28) / 2 + h * 0.48;
      add(apron);
      addFourLegs(add, w, d, Math.max(0.52, h * 0.72), legMat, 0.035, floorContacts, contactShadowBudget);
      const lowerShelf = roundedBoxMesh(w * 0.84, 0.032, d * 0.72, 0.008, stainless);
      lowerShelf.position.y = h * 0.28;
      add(lowerShelf);
      const accent = roundedBoxMesh(w * 0.68, 0.035, 0.024, 0.008, legMat);
      accent.position.set(0, h * 0.62, d * 0.46);
      add(accent);
      const revealMat = new THREE.MeshStandardMaterial({ color: '#282b2c', roughness: 0.42, metalness: 0.34, envMapIntensity: 0.78 });
      [-0.23, 0.23].forEach((ratio) => {
        const reveal = roundedBoxMesh(0.008, Math.max(0.12, h * 0.2), 0.008, 0.003, revealMat);
        reveal.position.set(w * ratio, h * 0.62, d * 0.456);
        add(reveal);
        const handle = roundedBoxMesh(w * 0.17, 0.022, 0.035, 0.008, legMat);
        handle.position.set(w * ratio, h * 0.67, d * 0.49);
        add(handle);
      });
      break;
    }
    case 'shelf': {
      const frameMat = new THREE.MeshStandardMaterial({ color: '#56616a', roughness: 0.52, metalness: 0.25 });
      const shelfMat = new THREE.MeshStandardMaterial({ color: '#e5e0d4', roughness: 0.78 });
      const backingMat = new THREE.MeshStandardMaterial({ color: color.clone().lerp(new THREE.Color('#f6f3ea'), 0.72), roughness: 0.82 });
      const productMats = [
        new THREE.MeshStandardMaterial({ color: '#d96c4f', roughness: 0.66 }),
        new THREE.MeshStandardMaterial({ color: '#e0b84f', roughness: 0.66 }),
        new THREE.MeshStandardMaterial({ color: '#5e9f83', roughness: 0.66 }),
        new THREE.MeshStandardMaterial({ color: '#587ca8', roughness: 0.66 }),
      ];
      const backing = roundedBoxMesh(w * 0.98, h * 0.96, 0.035, 0.01, backingMat);
      backing.position.set(0, h * 0.5, -d * 0.48);
      add(backing);
      const sideW = Math.min(0.045, Math.max(0.025, w * 0.025));
      [-w / 2 + sideW / 2, w / 2 - sideW / 2].forEach((x) => {
        const side = roundedBoxMesh(sideW, h, d, 0.008, frameMat);
        side.position.set(x, h / 2, 0);
        add(side);
      });
      const toe = roundedBoxMesh(w * 0.92, 0.08, d * 0.82, 0.012, frameMat);
      toe.position.y = 0.04;
      add(toe);
      const topCap = roundedBoxMesh(w, 0.055, d, 0.012, frameMat);
      topCap.position.y = h - 0.028;
      add(topCap);
      const levels = Math.max(2, Math.min(6, Math.round(h / 0.38)));
      for (let i = 1; i < levels; i += 1) {
        const shelf = roundedBoxMesh(w * 0.96, 0.025, d * 0.92, 0.006, shelfMat);
        shelf.position.y = (i / levels) * h;
        add(shelf);
        const priceRail = roundedBoxMesh(w * 0.9, 0.045, 0.018, 0.006, new THREE.MeshPhysicalMaterial({ color: '#d7e0df', roughness: 0.2, metalness: 0.04, clearcoat: 0.52, clearcoatRoughness: 0.18, envMapIntensity: 1 }));
        priceRail.position.set(0, shelf.position.y + 0.038, d * 0.47);
        add(priceRail);
      }
      for (let level = 0; level < levels - 1; level += 1) {
        const y = ((level + 0.42) / levels) * h;
        const columns = Math.max(3, Math.min(8, Math.floor(w / 0.26)));
        for (let col = 0; col < columns; col += 1) {
          const itemW = Math.min(0.16, (w * 0.78) / columns);
          const itemH = Math.min(0.22, h / levels * 0.52);
          const product = boxMesh(itemW, itemH, Math.min(0.16, d * 0.24), productMats[(level + col) % productMats.length]);
          product.position.set(-w * 0.38 + (columns === 1 ? 0 : (col / (columns - 1)) * w * 0.76), y, d * 0.15);
          add(product);
        }
      }
      break;
    }
    case 'rack': {
      const railMat = new THREE.MeshStandardMaterial({ color: '#5c6266', roughness: 0.5, metalness: 0.45 });
      const base = boxMesh(w, 0.05, d, material);
      base.position.y = 0.025;
      add(base);
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, w * 0.9, 12), railMat);
      rail.rotation.z = Math.PI / 2;
      rail.position.y = h * 0.86;
      add(rail);
      [-w * 0.42, w * 0.42].forEach((x) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, h * 0.82, 10), railMat);
        post.position.set(x, h * 0.43, 0);
        add(post);
      });
      break;
    }
    case 'fridge': {
      const body = boxMesh(w, h, d, new THREE.MeshStandardMaterial({ color: color.clone().lerp(new THREE.Color('#edf2f1'), 0.35), roughness: 0.55, metalness: 0.15 }));
      body.position.y = h / 2;
      add(body);
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: '#d9f4ff',
        roughness: 0.05,
        metalness: 0.05,
        transparent: true,
        opacity: 0.45,
        transmission: 0.35,
      });
      const glass = boxMesh(w * 0.88, h * 0.68, 0.028, glassMat);
      glass.position.set(0, h * 0.55, d / 2 + 0.018);
      add(glass);
      const frameMat = new THREE.MeshStandardMaterial({ color: '#40505a', roughness: 0.4, metalness: 0.45 });
      [-w * 0.46, 0, w * 0.46].forEach((x) => {
        const mullion = boxMesh(0.026, h * 0.7, 0.035, frameMat);
        mullion.position.set(x, h * 0.55, d / 2 + 0.038);
        add(mullion);
      });
      const shelfMat = new THREE.MeshStandardMaterial({ color: '#dbe3e4', roughness: 0.35, metalness: 0.25 });
      [0.36, 0.52, 0.68].forEach((ratio) => {
        const shelf = boxMesh(w * 0.8, 0.018, d * 0.58, shelfMat);
        shelf.position.set(0, h * ratio, 0.02);
        add(shelf);
      });
      const kick = boxMesh(w, Math.min(0.18, h * 0.11), d, frameMat);
      kick.position.y = Math.min(0.18, h * 0.11) / 2;
      add(kick);
      break;
    }
    case 'freezer': {
      const body = boxMesh(w, h, d, new THREE.MeshStandardMaterial({ color: color.clone().lerp(new THREE.Color('#eef5f7'), 0.3), roughness: 0.58, metalness: 0.12 }));
      body.position.y = h / 2;
      add(body);
      const glassMat = new THREE.MeshPhysicalMaterial({ color: '#d6edf8', roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.58, transmission: 0.25 });
      const lid = boxMesh(w * 0.9, 0.035, d * 0.82, glassMat);
      lid.position.y = h + 0.018;
      add(lid);
      const frameMat = new THREE.MeshStandardMaterial({ color: '#4d5b63', roughness: 0.4, metalness: 0.45 });
      const rimFront = boxMesh(w * 0.94, 0.055, 0.045, frameMat);
      rimFront.position.set(0, h + 0.025, d * 0.45);
      add(rimFront);
      const rimBack = boxMesh(w * 0.94, 0.055, 0.045, frameMat);
      rimBack.position.set(0, h + 0.025, -d * 0.45);
      add(rimBack);
      [-w * 0.28, w * 0.28].forEach((x) => {
        const divider = boxMesh(0.035, 0.05, d * 0.78, frameMat);
        divider.position.set(x, h + 0.035, 0);
        add(divider);
      });
      break;
    }
    case 'sink': {
      const stainless = applyArchitecturalMicrostructurePhysical(new THREE.MeshPhysicalMaterial({ color: '#aeb9b8', roughness: 0.32, metalness: 0.82, anisotropy: 0.86, envMapIntensity: 1.3 }), 'brushed-metal', w, d);
      const darkWell = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#526060', roughness: 0.38, metalness: 0.42, envMapIntensity: 0.78 }), 'brushed-metal', 3, 6);
      const legMat = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#596260', roughness: 0.34, metalness: 0.58, envMapIntensity: 0.88 }), 'brushed-metal', 2, 8);
      const top = roundedBoxMesh(w, 0.075, d, 0.012, stainless);
      top.position.y = h;
      add(top);
      const basin = boxMesh(w * 0.48, 0.11, d * 0.48, darkWell);
      basin.position.set(-w * 0.12, h + 0.012, 0);
      add(basin);
      const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.009, 20), stainless);
      drain.position.set(-w * 0.12, h + 0.073, 0);
      add(drain);
      const lowerShelf = boxMesh(w * 0.88, 0.035, d * 0.78, stainless);
      lowerShelf.position.y = h * 0.34;
      add(lowerShelf);
      const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.012, 8, 18, Math.PI), stainless);
      faucet.position.set(w * 0.18, h + 0.13, -d * 0.12);
      faucet.rotation.z = Math.PI / 2;
      add(faucet);
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 10), stainless);
      spout.position.set(w * 0.18, h + 0.08, -d * 0.03);
      spout.rotation.x = Math.PI / 2;
      add(spout);
      const mixer = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.075, 10), stainless);
      mixer.position.set(w * 0.12, h + 0.08, -d * 0.16);
      mixer.rotation.z = -0.52;
      add(mixer);
      const wastePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, h * 0.34, 12), darkWell);
      wastePipe.position.set(-w * 0.12, h * 0.43, 0);
      add(wastePipe);
      const trap = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.022, 10, 20, Math.PI), darkWell);
      trap.position.set(-w * 0.12, h * 0.28, 0.04);
      trap.rotation.z = Math.PI / 2;
      add(trap);
      addFourLegs(add, w, d, Math.max(0.52, h * 0.74), legMat, 0.032, floorContacts, contactShadowBudget);
      break;
    }
    case 'toilet': {
      const ceramic = applyArchitecturalMicrostructurePhysical(new THREE.MeshPhysicalMaterial({
        color: '#e8efed', roughness: 0.22, metalness: 0, clearcoat: 0.58, clearcoatRoughness: 0.16, envMapIntensity: 0.9,
      }), 'ceramic', w, d);
      const tank = roundedBoxMesh(w * 0.78, h * 0.55, d * 0.24, Math.min(0.06, w * 0.08), ceramic);
      tank.position.set(0, h * 0.56, -d * 0.36);
      add(tank);
      const bowl = new THREE.Mesh(new THREE.CapsuleGeometry(Math.min(w * 0.34, d * 0.18), Math.max(0.08, d * 0.34), 10, 24), ceramic);
      bowl.scale.set(1, 0.65, 1.22);
      bowl.rotation.x = Math.PI / 2;
      bowl.position.set(0, h * 0.33, d * 0.1);
      add(bowl);
      const seat = new THREE.Mesh(new THREE.TorusGeometry(Math.min(w, d) * 0.27, 0.026, 10, 28), ceramic);
      seat.scale.z = 1.25;
      seat.rotation.x = Math.PI / 2;
      seat.position.set(0, h * 0.58, d * 0.11);
      add(seat);
      const base = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.24, w * 0.31, h * 0.42, 20), ceramic);
      base.position.set(0, h * 0.21, d * 0.02);
      add(base);
      break;
    }
    case 'washbasin': {
      const ceramic = applyArchitecturalMicrostructurePhysical(new THREE.MeshPhysicalMaterial({
        color: '#e8efed', roughness: 0.2, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.15, envMapIntensity: 0.92,
      }), 'ceramic', w, d);
      const chrome = applyArchitecturalMicrostructurePhysical(new THREE.MeshPhysicalMaterial({
        color: '#c3ccca', roughness: 0.2, metalness: 0.9, envMapIntensity: 1.35,
      }), 'brushed-metal', 2, 4);
      const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.16, w * 0.23, h * 0.76, 20), ceramic);
      pedestal.position.y = h * 0.38;
      add(pedestal);
      const basin = roundedBoxMesh(w, 0.15, d, Math.min(0.08, w * 0.12), ceramic);
      basin.position.y = h;
      add(basin);
      const well = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.28, w * 0.2, 0.06, 24), new THREE.MeshStandardMaterial({ color: '#aebdbc', roughness: 0.4 }));
      well.position.y = h + 0.082;
      add(well);
      const faucet = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 8, 18, Math.PI), chrome);
      faucet.rotation.z = Math.PI / 2;
      faucet.position.set(0, h + 0.15, -d * 0.25);
      add(faucet);
      break;
    }
    case 'stove': {
      const stainless = applyArchitecturalMicrostructurePhysical(new THREE.MeshPhysicalMaterial({ color: '#9fa6a5', roughness: 0.33, metalness: 0.82, anisotropy: 0.84, envMapIntensity: 1.28 }), 'brushed-metal', w, d);
      const bodyMat = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#535756', roughness: 0.46, metalness: 0.3 }), 'powder-coat', 4, 5);
      const body = roundedBoxMesh(w * 0.96, h * 0.66, d * 0.92, 0.015, bodyMat);
      body.position.y = h * 0.4;
      add(body);
      const top = roundedBoxMesh(w, 0.075, d, 0.012, stainless);
      top.position.y = h;
      add(top);
      const burnerMat = new THREE.MeshStandardMaterial({ color: '#1f2224', roughness: 0.55, metalness: 0.25 });
      const count = w > 1.05 ? 4 : w > 0.7 ? 2 : 1;
      for (let i = 0; i < count; i += 1) {
        const col = count === 4 ? i % 2 : i;
        const row = count === 4 ? Math.floor(i / 2) : 0;
        const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.018, 24), burnerMat);
        burner.position.set(count === 1 ? 0 : (col === 0 ? -w * 0.23 : w * 0.23), h + 0.052, count === 4 ? (row === 0 ? -d * 0.18 : d * 0.18) : 0);
        add(burner);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.01, 8, 24), burnerMat);
        ring.position.copy(burner.position);
        ring.rotation.x = Math.PI / 2;
        add(ring);
        [-1, 1].forEach((axis) => {
          const grate = roundedBoxMesh(axis === 1 ? 0.29 : 0.035, 0.024, axis === 1 ? 0.035 : 0.29, 0.006, burnerMat);
          grate.position.copy(burner.position);
          grate.position.y += 0.016;
          add(grate);
        });
      }
      const knobMat = new THREE.MeshStandardMaterial({ color: '#222629', roughness: 0.45, metalness: 0.35 });
      [-0.3, -0.1, 0.1, 0.3].slice(0, Math.max(2, count)).forEach((ratio) => {
        const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.018, 12), knobMat);
        knob.position.set(w * ratio, h * 0.72, d * 0.48);
        knob.rotation.x = Math.PI / 2;
        add(knob);
      });
      const ovenGlass = roundedBoxMesh(w * 0.66, h * 0.31, 0.026, 0.018, new THREE.MeshPhysicalMaterial({
        color: '#182329', roughness: 0.12, metalness: 0.08, clearcoat: 0.62, clearcoatRoughness: 0.12, specularIntensity: 1, envMapIntensity: 1.05,
      }));
      ovenGlass.position.set(0, h * 0.39, d * 0.472);
      add(ovenGlass);
      const ovenHandle = roundedBoxMesh(w * 0.58, 0.035, 0.055, 0.012, stainless);
      ovenHandle.position.set(0, h * 0.59, d * 0.51);
      add(ovenHandle);
      addFourLegs(add, w, d, Math.max(0.45, h * 0.58), burnerMat, 0.028, floorContacts, contactShadowBudget);
      break;
    }
    case 'aircon': {
      const casingMat = new THREE.MeshStandardMaterial({ color: '#edf1ef', roughness: 0.64, metalness: 0.04 });
      const panel = boxMesh(w, h, d, casingMat);
      panel.position.y = h / 2;
      add(panel);
      const face = boxMesh(w * 0.82, 0.018, d * 0.82, new THREE.MeshStandardMaterial({ color: '#f8faf8', roughness: 0.55 }));
      face.position.y = -0.004;
      add(face);
      const ventMat = new THREE.MeshStandardMaterial({ color: '#aeb9b6', roughness: 0.62, metalness: 0.08 });
      [-0.28, 0, 0.28].forEach((offset) => {
        const vent = boxMesh(w * 0.62, 0.014, 0.026, ventMat);
        vent.position.set(0, 0.012, offset * d);
        add(vent);
      });
      [-0.28, 0, 0.28].forEach((offset) => {
        const vent = boxMesh(0.026, 0.014, d * 0.62, ventMat);
        vent.position.set(offset * w, 0.014, 0);
        add(vent);
      });
      const servicePanel = boxMesh(w * 0.34, 0.012, d * 0.34, ventMat);
      servicePanel.position.y = h + 0.008;
      add(servicePanel);
      break;
    }
    case 'plant': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(w * 0.4, w * 0.32, 0.4, 12), new THREE.MeshStandardMaterial({ color: '#8a6b4f', roughness: 0.8 }));
      pot.position.y = 0.2;
      add(pot);
      const foliage = new THREE.Mesh(new THREE.SphereGeometry(w * 0.62, 12, 10), material);
      foliage.position.y = h * 0.7;
      add(foliage);
      break;
    }
    default: {
      const body = boxMesh(w, h, d, material);
      body.position.y = h / 2;
      add(body);
      break;
    }
  }
  return finish();
}

function addDiningChair(
  root: THREE.Group,
  x: number,
  z: number,
  yaw: number,
  upholstery: THREE.Material,
  frame: THREE.Material,
  index: number,
  floorContacts: boolean,
  contactShadowBudget: ContactShadowBudget,
): void {
  const chair = new THREE.Group();
  chair.name = `Fixture_DiningChair_${index}`;
  chair.position.set(x, 0, z);
  chair.rotation.y = yaw;
  const seat = roundedBoxMesh(0.39, 0.085, 0.4, 0.04, upholstery);
  seat.position.set(0, 0.46, 0);
  seat.rotation.x = -0.02;
  chair.add(seat);
  const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.045, 8, 18), upholstery);
  back.scale.set(1, 0.82, 0.21);
  back.position.set(0, 0.7, 0.17);
  back.rotation.x = -0.09;
  chair.add(back);
  const backPiping = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.012, 8, 24, Math.PI), frame);
  backPiping.position.set(0, 0.735, 0.194);
  backPiping.scale.y = 0.82;
  chair.add(backPiping);
  const lumbarButton = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), frame);
  lumbarButton.scale.z = 0.45;
  lumbarButton.position.set(0, 0.7, 0.205);
  chair.add(lumbarButton);
  const lowerRail = roundedBoxMesh(0.31, 0.035, 0.035, 0.012, frame);
  lowerRail.position.set(0, 0.25, 0.13);
  chair.add(lowerRail);
  ([-1, 1] as const).forEach((sideX) => ([-1, 1] as const).forEach((sideZ) => {
    const legX = sideX * 0.145;
    const legZ = sideZ * 0.13;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.43, 10), frame);
    leg.position.set(legX, 0.225, legZ);
    leg.rotation.z = sideX * -0.035;
    leg.rotation.x = sideZ * 0.035;
    chair.add(leg);
    if (floorContacts) {
      const contact = takeSoftContactPatch(contactShadowBudget, 0.145, 0.145, 0.27, legX, legZ);
      if (contact) chair.add(contact);
    }
  }));
  chair.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const contact = object.userData.softContactShadow === true;
    object.castShadow = !contact;
    object.receiveShadow = !contact;
  });
  root.add(chair);
}

export function createSoftContactPatch(width: number, depth: number, opacity: number, x: number, z: number): THREE.Mesh {
  const safeWidth = Math.max(0.12, Math.abs(Number.isFinite(width) ? width : 0));
  const safeDepth = Math.max(0.12, Math.abs(Number.isFinite(depth) ? depth : 0));
  const minimumDimension = Math.min(safeWidth, safeDepth);
  const profile = FIXTURE_CONTACT_SHADOW_VISUAL_PROFILE;
  const patchWidth = safeWidth * profile.patchScale;
  const patchDepth = safeDepth * profile.patchScale;
  const patchMinimumDimension = Math.min(patchWidth, patchDepth);
  // A small dense nucleus establishes contact; the low-energy outer lobe ends well inside the
  // patch so adjacent chair and sofa feet cannot merge into one black stain at hero distance.
  const coreDiameterMeters = THREE.MathUtils.clamp(
    minimumDimension * profile.coreDiameterScale,
    profile.minimumCoreDiameterMeters,
    profile.maximumCoreDiameterMeters,
  );
  const penumbraDiameterMeters = THREE.MathUtils.clamp(
    coreDiameterMeters + Math.max(profile.minimumPenumbraExtraMeters, minimumDimension * profile.penumbraExtraScale),
    coreDiameterMeters + profile.minimumPenumbraExtraMeters * 0.9,
    minimumDimension * profile.maximumPenumbraDiameterScale,
  );
  const coreRadiusUv = coreDiameterMeters / patchMinimumDimension;
  const penumbraRadiusUv = penumbraDiameterMeters / patchMinimumDimension;
  const coreOpacity = THREE.MathUtils.clamp(
    (Number.isFinite(opacity) ? opacity : 0.27) * profile.opacityScale,
    profile.minimumCoreOpacity,
    profile.maximumCoreOpacity,
  );
  const geometry = new THREE.CircleGeometry(0.5, profile.circleSegments);
  geometry.scale(patchWidth, patchDepth, 1);
  const patch = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: true,
      toneMapped: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      uniforms: {
        uOpacity: { value: coreOpacity },
        uCoreRadius: { value: coreRadiusUv },
        uPenumbraRadius: { value: penumbraRadiusUv },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uOpacity;
        uniform float uCoreRadius;
        uniform float uPenumbraRadius;
        void main() {
          float radius = length((vUv - 0.5) * 2.0);
          float aa = max(fwidth(radius), 0.006);
          float core = 1.0 - smoothstep(uCoreRadius * 0.58 - aa, uCoreRadius + aa, radius);
          float penumbra = 1.0 - smoothstep(uCoreRadius * 0.72 - aa, uPenumbraRadius + aa, radius);
          float alpha = uOpacity * (core * ${profile.coreWeight.toFixed(2)} + penumbra * ${profile.penumbraWeight.toFixed(2)});
          if (alpha < 0.002) discard;
          gl_FragColor = vec4(0.010, 0.011, 0.012, alpha);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  patch.name = 'Fixture_ContactShadow_Local';
  patch.position.set(x, 0.0095, z);
  patch.rotation.x = -Math.PI / 2;
  patch.renderOrder = 3;
  patch.userData = {
    exportExcluded: true,
    ignoreRaycast: true,
    softContactShadow: true,
    contactCoreDiameterMeters: coreDiameterMeters,
    contactPenumbraDiameterMeters: penumbraDiameterMeters,
    contactCoreOpacity: coreOpacity,
    contactCoreWeight: profile.coreWeight,
    contactPenumbraWeight: profile.penumbraWeight,
    contactLobesShareDrawCall: true,
    contactPatchShape: 'circle',
    contactPatchWidthMeters: patchWidth,
    contactPatchDepthMeters: patchDepth,
  };
  return patch;
}

function addTabletopPlaceSettings(root: THREE.Group, count: 2 | 4, width: number, depth: number, tableHeight: number): void {
  const staging = new THREE.Group();
  staging.name = 'Fixture_VisualizationStaging_Tableware';
  const ceramic = applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial({ color: '#eee5d5', roughness: 0.18, metalness: 0, clearcoat: 0.58, clearcoatRoughness: 0.16, specularIntensity: 1, ior: 1.52, envMapIntensity: 1.06 }), 'ceramic', 2, 2);
  const linen = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#52675f', roughness: 0.96, metalness: 0 }), 'fabric', 7, 7);
  const glass = new THREE.MeshPhysicalMaterial({ color: '#c6e1dd', roughness: 0.07, metalness: 0, transparent: true, opacity: 0.46, transmission: 0.56, thickness: 0.012, ior: 1.5, specularIntensity: 1, envMapIntensity: 1.1 });
  const positions: Array<[number, number]> = count === 4
    ? [[-width * 0.24, -depth * 0.23], [width * 0.24, -depth * 0.23], [-width * 0.24, depth * 0.23], [width * 0.24, depth * 0.23]]
    : [[-width * 0.23, 0], [width * 0.23, 0]];
  positions.forEach(([x, z], index) => {
    const mat = roundedBoxMesh(Math.min(0.24, width * 0.23), 0.008, Math.min(0.18, depth * 0.24), 0.008, linen);
    mat.position.set(x, tableHeight + 0.008, z);
    mat.castShadow = false;
    mat.receiveShadow = true;
    staging.add(mat);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(0.09, width * 0.075), Math.min(0.09, width * 0.075), 0.012, 24), ceramic);
    plate.position.set(x, tableHeight + 0.021, z);
    plate.castShadow = true;
    plate.receiveShadow = true;
    staging.add(plate);
    if (index % 2 === 0) {
      const tumbler = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.019, 0.085, 16, 1, true), glass);
      tumbler.position.set(x + 0.1, tableHeight + 0.064, z - 0.055);
      tumbler.castShadow = true;
      staging.add(tumbler);
    }
  });
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.034, 0.12, 16), ceramic);
  vase.position.set(0, tableHeight + 0.066, 0);
  vase.castShadow = true;
  staging.add(vase);
  const foliage = new THREE.Mesh(new THREE.IcosahedronGeometry(0.085, 1), new THREE.MeshStandardMaterial({ color: '#50725c', roughness: 0.82 }));
  foliage.position.set(0, tableHeight + 0.16, 0);
  foliage.castShadow = true;
  staging.add(foliage);
  markVisualizationStagingTree(staging);
  root.add(staging);
}

function markVisualizationStagingTree(root: THREE.Object3D): void {
  root.traverse((object) => {
    object.userData = {
      ...object.userData,
      exportExcluded: true,
      ignoreRaycast: true,
      visualizationOnly: true,
      authored: false,
      scheduleExcluded: true,
      validationExcluded: true,
      sourceTruth: 'non-authored-presentation-staging',
    };
  });
}

function buildProfiledFixture(
  shapeKey: NonNullable<Fixture['shapeKey']>,
  fixture: Fixture,
  add: (mesh: THREE.Mesh) => void,
  primary: THREE.MeshStandardMaterial,
  color: THREE.Color,
  w: number,
  d: number,
  h: number,
  floorContacts: boolean,
  contactShadowBudget: ContactShadowBudget,
): boolean {
  if(shapeKey==='linear-led-base-light-surface'){
    // Unverified fallback: static envelope only, never an emitted light.
    const housing=boxMesh(w,h,d,new THREE.MeshStandardMaterial({color:'#e8e7e2',roughness:.72,metalness:0,emissive:0x000000}));
    housing.position.y=h/2;add(housing);return true;
  }
  if(shapeKey==='gas-table-four-ring-backguard-nominal'){
    if(!mgtxNominal(fixture))return false;
    const unit=new THREE.Mesh(createFastDiningTableGeometry(shapeKey),new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.72,metalness:0,emissive:0x000000}));
    unit.scale.set(w,h,d);unit.position.y=h/2;add(unit);return true;
  }
  if(shapeKey==='showcase-island-open-glass'){
    if(!sarOpenGlassNominal(fixture))return false;
    const tub=new THREE.Mesh(createFastDiningTableGeometry(shapeKey),new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.72,metalness:0,emissive:0x000000}));
    tub.scale.set(w,h,d);tub.position.y=h/2;add(tub);return true;
  }
  if(shapeKey==='cold-freezer-worktable-closed'){
    if(!rftColdFreezerNominal(fixture))return false;
    const cabinet=new THREE.Mesh(createFastDiningTableGeometry(shapeKey),new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.72,metalness:0,emissive:0x000000}));
    cabinet.scale.set(w,h,d);cabinet.position.y=h/2;add(cabinet);return true;
  }
  if(shapeKey==='bookcase-six-bay-anchoring-reference'){
    if(!billyNominal(fixture))return false;
    const cabinet=new THREE.Mesh(createFastDiningTableGeometry(shapeKey),new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.72,metalness:0,emissive:0x000000}));
    cabinet.scale.set(w,h,d);cabinet.position.y=h/2;add(cabinet);return true;
  }
  if(shapeKey==='pos-flat-12-fixed18'){
    if(!qt30hNominal(fixture))return false;
    const terminal=new THREE.Mesh(createFastDiningTableGeometry(shapeKey),new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.72,metalness:0,emissive:0x000000}));
    terminal.scale.set(w,h,d);terminal.position.y=h/2;add(terminal);return true;
  }
  if(shapeKey==='pos-compact-15-integrated-printer'){
    if(!qt300Nominal(fixture))return false;
    const terminal=new THREE.Mesh(createFastDiningTableGeometry(shapeKey),new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.72,metalness:0,emissive:0x000000}));
    terminal.scale.set(w,h,d);terminal.position.y=h/2;add(terminal);return true;
  }
  if(shapeKey==='cart-in-disinfection-cabinet-ramp-reference'){
    if(knownMeasuredSanitaryProxy(fixture,[fixture])!==shapeKey)return false;
    const cabinet=new THREE.Mesh(createFastDiningTableGeometry(shapeKey),new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.72,metalness:0}));
    cabinet.scale.set(w,h,d);cabinet.position.y=h/2;add(cabinet);return true;
  }
  if(shapeKey==='x-frame-dust-cart-open'||shapeKey==='umbrella-stand-octo-open'||shapeKey==='guide-pole-belt-stowed'||shapeKey==='sign-brilliant-c-blank'||shapeKey==='stand-support-chair-min600'||shapeKey==='three-seat-plywood-bench'||shapeKey==='shopping-basket-perforated-folded'||shapeKey==='fitting-room-curtainless-open-top'||shapeKey==='shoe-mirror-stool-dual-ended'||shapeKey==='signage-digital-a-frame-open'||shapeKey==='electric-griddle-countertop'||shapeKey==='lateral-glass-showcase-closed'||shapeKey==='aircon-wall-dual-side-pods'||shapeKey==='pos-checkout-lane-tower'){
    const cart=new THREE.Mesh(createFastDiningTableGeometry(shapeKey),new THREE.MeshStandardMaterial({color:'#ffffff',vertexColors:true,roughness:.72,metalness:0}));
    cart.scale.set(w,h,d);cart.position.y=h/2;add(cart);return true;
  }
  if(shapeKey==='garment-rack-h-base-min1160'||shapeKey==='shopping-cart-two-tier-empty'||shapeKey==='bakery-rack-cart-empty'||shapeKey==='ice-maker-undercounter'||shapeKey==='dishwasher-undercounter'||shapeKey==='water-dispenser-counter'||shapeKey==='digital-scale-counter'||shapeKey==='fryer-counter'||shapeKey==='rice-cart-low'||shapeKey==='dish-cupboard-closed'||shapeKey==='combi-oven-closed'||shapeKey==='cold-worktable-closed'||shapeKey==='handwash-dispenser-stand'||shapeKey==='dual-inlet-wastebin'||shapeKey==='tea-dispenser-counter'||shapeKey==='knife-board-cabinet-closed'||shapeKey==='open-lift-dish-dispenser'||shapeKey==='sink-double-no-backguard'){
    const appliance=new THREE.Mesh(createFastDiningTableGeometry(shapeKey),new THREE.MeshStandardMaterial({color:'#c8cccb',vertexColors:true,roughness:.68,metalness:.22}));
    appliance.scale.set(w,h,d);appliance.position.y=h/2;add(appliance);return true;
  }
  if(shapeKey==='aircon-cassette-panel'){
    // Measured decorative panel only; do not imply any concealed indoor unit or services.
    const panel=boxMesh(w,h,d,new THREE.MeshStandardMaterial({color:'#f0f1eb',roughness:.72,metalness:0}));
    panel.position.y=h/2;add(panel);return true;
  }
  if(shapeKey==='chair-counter-high'){
    const stool=new THREE.Mesh(createFastDiningTableGeometry('chair-counter-high'),new THREE.MeshStandardMaterial({color:'#222426',vertexColors:true,roughness:.8,metalness:0}));
    stool.scale.set(w,h,d);stool.position.y=h/2;add(stool);return true;
  }
  if(shapeKey==='washbasin-vessel'||shapeKey==='toilet-tankless-closed'||shapeKey==='rice-cooker-closed'){
    const bowl=new THREE.Mesh(createSanitaryEnvelopeGeometry(shapeKey),new THREE.MeshStandardMaterial({color:shapeKey==='rice-cooker-closed'?'#c5c7c5':'#f5f5ef',roughness:.28,metalness:shapeKey==='rice-cooker-closed'?.22:0}));
    bowl.scale.set(w,h,d);add(bowl);return true;
  }
  const dark = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#242c30', roughness: 0.42, metalness: 0.22, envMapIntensity: 0.76 }), 'powder-coat', 4, 5);
  const black = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#11181d', roughness: 0.3, metalness: 0.28, envMapIntensity: 0.88 }), 'powder-coat', 4, 5);
  const steel = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#b8c2c1', roughness: 0.24, metalness: 0.74, envMapIntensity: 1.08 }), 'brushed-metal', Math.max(3, w * 3), 8);
  const frame = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#4f5b60', roughness: 0.36, metalness: 0.58, envMapIntensity: 0.94 }), 'brushed-metal', 3, 8);
  const pale = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: color.clone().lerp(new THREE.Color('#f2f4f1'), 0.68), roughness: 0.62, metalness: 0.04, envMapIntensity: 0.52 }), 'eggshell', Math.max(3, w * 3), Math.max(3, h * 3));
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#ccecf4', roughness: 0.055, metalness: 0, transparent: true, opacity: 0.34, transmission: 0.68,
    thickness: 0.022, ior: 1.5, specularIntensity: 1, envMapIntensity: 1.18, attenuationColor: new THREE.Color('#a8d1d5'), attenuationDistance: 1.8,
  });
  const screen = new THREE.MeshPhysicalMaterial({ color: '#173845', roughness: 0.16, metalness: 0.12, clearcoat: 0.7, clearcoatRoughness: 0.18 });
  const addSoft = (width: number, height: number, depth: number, radius: number, material: THREE.Material, x = 0, y = height / 2, z = 0) => {
    const mesh = roundedBoxMesh(width, height, depth, radius, material);
    mesh.position.set(x, y, z);
    add(mesh);
    return mesh;
  };

  if (shapeKey === 'pos-compact' || shapeKey === 'pos-flat') {
    const casing = new THREE.MeshStandardMaterial({ color: '#eef0ed', roughness: 0.42, metalness: 0.05 });
    const keyMat = new THREE.MeshStandardMaterial({ color: '#c9d0cf', roughness: 0.58, metalness: 0.04 });
    const baseH = Math.max(0.025, h * 0.12);
    addSoft(w * 0.96, baseH, d * 0.88, 0.02, casing, 0, baseH / 2, d * 0.04);
    const stemH = shapeKey === 'pos-flat' ? h * 0.16 : h * 0.34;
    const stem = addSoft(Math.max(0.04, w * 0.14), stemH, Math.max(0.032, d * 0.14), 0.012, keyMat, 0, baseH + stemH / 2, -d * 0.08);
    stem.rotation.x = shapeKey === 'pos-flat' ? -0.32 : 0;
    const displayH = shapeKey === 'pos-flat' ? h * 0.5 : h * 0.62;
    const displayShell = addSoft(w * 0.96, displayH * 1.04, Math.max(0.045, d * 0.19), 0.03, casing, 0, h - displayH / 2, -d * 0.07);
    displayShell.rotation.x = shapeKey === 'pos-flat' ? -0.48 : -0.14;
    const display = addSoft(w * 0.9, displayH, Math.max(0.035, d * 0.15), 0.025, black, 0, h - displayH / 2, -d * 0.06);
    display.rotation.x = shapeKey === 'pos-flat' ? -0.48 : -0.14;
    const face = addSoft(w * 0.78, displayH * 0.78, 0.012, 0.018, screen, 0, h - displayH / 2, d * 0.025);
    face.rotation.x = display.rotation.x;
    addSoft(w * 0.72, baseH * 0.72, d * 0.34, 0.014, casing, w * 0.08, baseH * 1.12, d * 0.24);
    const keyboard = addSoft(w * 0.54, 0.014, d * 0.25, 0.008, keyMat, w * 0.12, baseH * 1.55, d * 0.24);
    keyboard.rotation.x = -0.08;
    const keyRows = shapeKey === 'pos-flat' ? 2 : 3;
    for (let row = 0; row < keyRows; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        const key = addSoft(w * 0.065, 0.008, d * 0.038, 0.003, casing, -w * 0.02 + col * w * 0.072, baseH * 1.9, d * (0.17 + row * 0.045));
        key.rotation.x = -0.08;
      }
    }
    const status = addSoft(w * 0.15, 0.012, 0.012, 0.004, new THREE.MeshStandardMaterial({ color: '#71d6ba', emissive: '#2e9f84', emissiveIntensity: 0.55 }), w * 0.28, h * 0.23, d * 0.12);
    status.rotation.x = -0.1;
    return true;
  }

  if (shapeKey === 'pos-self-checkout') {
    const counterH = Math.min(0.88, h * 0.64);
    addSoft(w * 0.46, counterH, d * 0.9, 0.055, pale, -w * 0.22, counterH / 2, 0);
    addSoft(w * 0.42, counterH * 0.72, d * 0.82, 0.045, primary, w * 0.27, counterH * 0.36, 0);
    addSoft(w * 0.94, 0.045, d, 0.016, steel, 0, counterH + 0.022, 0);
    const mastH = Math.max(0.3, h - counterH);
    addSoft(0.065, mastH, 0.07, 0.018, frame, -w * 0.18, counterH + mastH / 2, -d * 0.12);
    const monitor = addSoft(w * 0.28, mastH * 0.62, 0.065, 0.025, black, -w * 0.18, counterH + mastH * 0.68, -d * 0.06);
    monitor.rotation.x = -0.12;
    addSoft(w * 0.235, mastH * 0.48, 0.012, 0.018, screen, -w * 0.18, counterH + mastH * 0.68, -d * 0.015).rotation.x = -0.12;
    addSoft(w * 0.18, 0.035, d * 0.26, 0.01, black, w * 0.22, counterH + 0.055, 0);
    return true;
  }

  if (shapeKey === 'worktable-open' || shapeKey === 'table-light') {
    const topMat = shapeKey === 'worktable-open' ? steel : primary;
    addSoft(w, Math.max(0.04, h * 0.065), d, 0.018, topMat, 0, h - Math.max(0.04, h * 0.065) / 2, 0);
    addFourLegs(add, w, d, h * 0.92, shapeKey === 'worktable-open' ? frame : dark, shapeKey === 'worktable-open' ? 0.026 : 0.035, floorContacts, contactShadowBudget);
    if (shapeKey === 'worktable-open') {
      addSoft(w * 0.88, 0.028, d * 0.76, 0.008, steel, 0, h * 0.3, 0);
      if (fixture.assetPresetId === 'maruzen-bw126') addSoft(w, 0.12, 0.035, 0.01, steel, 0, h + 0.06, -d * 0.48);
    } else {
      const brace = addSoft(w * 0.72, 0.04, 0.04, 0.012, dark, 0, h * 0.45, 0);
      brace.rotation.y = Math.PI / 2;
    }
    return true;
  }

  if (shapeKey === 'cabinet-solid') {
    addSoft(w, h, d, 0.025, pale);
    const doors = w > 1.05 ? 2 : 1;
    for (let i = 0; i < doors; i += 1) {
      const doorW = (w * 0.9) / doors;
      addSoft(doorW - 0.015, h * 0.75, 0.018, 0.01, steel, -w * 0.45 + doorW * (i + 0.5), h * 0.48, d / 2 + 0.01);
      addSoft(0.018, h * 0.18, 0.025, 0.006, dark, -w * 0.45 + doorW * (i + 0.88), h * 0.52, d / 2 + 0.032);
    }
    addSoft(w, 0.045, d, 0.015, steel, 0, h + 0.022, 0);
    return true;
  }

  if (shapeKey === 'sink-single' || shapeKey === 'sink-multi') {
    const basinSteel = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#899493', roughness: 0.25, metalness: 0.76, envMapIntensity: 1.08 }), 'brushed-metal', 4, 8);
    addSoft(w, 0.055, d, 0.015, steel, 0, h - 0.028, 0);
    addFourLegs(add, w, d, h * 0.9, frame, 0.025, floorContacts, contactShadowBudget);
    const bowls = shapeKey === 'sink-multi' ? 3 : 1;
    const usableW = w * (shapeKey === 'sink-single' ? 0.48 : 0.86);
    const bowlW = usableW / bowls;
    for (let i = 0; i < bowls; i += 1) {
      const bowlX = -usableW / 2 + bowlW * (i + 0.5);
      addSoft(bowlW * 0.82, 0.12, d * 0.58, 0.035, basinSteel, bowlX, h - 0.045, 0);
      addSoft(bowlW * 0.68, 0.018, d * 0.44, 0.025, basinSteel, bowlX, h + 0.018, 0);
      const drain = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.009, 18), dark);
      drain.position.set(bowlX, h + 0.031, 0);
      add(drain);
    }
    addSoft(w, 0.14, 0.035, 0.008, steel, 0, h + 0.07, -d * 0.48);
    const faucet = new THREE.Mesh(new THREE.TorusGeometry(Math.min(0.1, w * 0.09), 0.012, 10, 24, Math.PI), steel);
    faucet.position.set(w * 0.32, h + 0.14, -d * 0.32);
    faucet.rotation.z = Math.PI / 2;
    add(faucet);
    const faucetNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 12), steel);
    faucetNeck.position.set(w * 0.32, h + 0.08, -d * 0.32);
    add(faucetNeck);
    const mixerLever = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.009, 0.075, 10), steel);
    mixerLever.position.set(w * 0.25, h + 0.095, -d * 0.37);
    mixerLever.rotation.z = -0.58;
    add(mixerLever);
    return true;
  }

  if (shapeKey === 'stove-tabletop' || shapeKey === 'stove-range') {
    if (shapeKey === 'stove-range') addSoft(w * 0.98, h * 0.78, d * 0.94, 0.025, dark, 0, h * 0.39, 0);
    else addSoft(w, Math.max(0.045, h * 0.42), d, 0.02, frame, 0, Math.max(0.045, h * 0.42) / 2, 0);
    addSoft(w, 0.035, d, 0.012, steel, 0, h - 0.018, 0);
    const burnerCount = w >= 1.0 ? 4 : 2;
    for (let i = 0; i < burnerCount; i += 1) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const burner = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(0.11, w * 0.17), Math.min(0.11, w * 0.17), 0.018, 32), black);
      burner.position.set((col ? 1 : -1) * w * 0.23, h + 0.008, burnerCount > 2 ? (row ? 1 : -1) * d * 0.2 : 0);
      add(burner);
      const grate = new THREE.Mesh(new THREE.TorusGeometry(Math.min(0.14, w * 0.2), 0.008, 8, 28), dark);
      grate.rotation.x = Math.PI / 2;
      grate.position.copy(burner.position);
      add(grate);
    }
    for (let i = 0; i < Math.min(4, burnerCount); i += 1) {
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.022, 16), black);
      knob.rotation.x = Math.PI / 2;
      knob.position.set((i - (Math.min(4, burnerCount) - 1) / 2) * Math.min(0.1, w * 0.18), shapeKey === 'stove-range' ? h * 0.68 : h * 0.28, d / 2 + 0.012);
      add(knob);
    }
    if (shapeKey === 'stove-range') {
      const ovenGlass = addSoft(w * 0.67, h * 0.34, 0.025, 0.016, screen, 0, h * 0.37, d / 2 + 0.018);
      ovenGlass.rotation.x = 0.015;
      addSoft(w * 0.59, 0.035, 0.055, 0.01, steel, 0, h * 0.58, d / 2 + 0.052);
      addSoft(w * 0.26, 0.045, 0.018, 0.008, screen, w * 0.27, h * 0.72, d / 2 + 0.035);
      addFourLegs(add, w, d, 0.12, frame, 0.024, floorContacts, contactShadowBudget);
    }
    return true;
  }

  if (shapeKey === 'fridge-vertical') {
    const brushed = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#c7d0d0', roughness: 0.27, metalness: 0.72, envMapIntensity: 1.06 }), 'brushed-metal', 4, 9);
    const doorFace = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#d7dddd', roughness: 0.3, metalness: 0.66, envMapIntensity: 1.02 }), 'brushed-metal', 4, 9);
    addSoft(w, h * 0.96, d, 0.025, brushed, 0, h * 0.5, 0);
    const fasciaH = h * 0.13;
    addSoft(w * 0.94, fasciaH, 0.03, 0.01, doorFace, 0, h - fasciaH * 0.58, d / 2 + 0.018);
    addSoft(w * 0.24, fasciaH * 0.28, 0.018, 0.005, screen, w * 0.18, h - fasciaH * 0.58, d / 2 + 0.04);
    const doorH = (h - fasciaH - 0.12) / 2;
    [0, 1].forEach((index) => {
      const y = 0.08 + doorH * (index + 0.5);
      addSoft(w * 0.94, doorH - 0.014, 0.032, 0.01, doorFace, 0, y, d / 2 + 0.02);
      addSoft(0.035, doorH * 0.5, 0.06, 0.012, frame, -w * 0.39, y, d / 2 + 0.065);
    });
    [-w * 0.38, w * 0.38].forEach((x) => {
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.017, 0.08, 12), dark);
      foot.position.set(x, 0.04, d * 0.34);
      add(foot);
    });
    return true;
  }

  if (shapeKey === 'fridge-counter') {
    const brushed = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#c4cdcd', roughness: 0.27, metalness: 0.72, envMapIntensity: 1.06 }), 'brushed-metal', 4, 9);
    const doorFace = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#d7dddd', roughness: 0.31, metalness: 0.64, envMapIntensity: 1.02 }), 'brushed-metal', 4, 9);
    addSoft(w, h, d, 0.022, brushed);
    addSoft(w, 0.045, d, 0.012, steel, 0, h + 0.022, 0);
    const doors = w > 1.05 ? 2 : 1;
    const doorW = (w * 0.94) / doors;
    for (let i = 0; i < doors; i += 1) {
      const x = -w * 0.47 + doorW * (i + 0.5);
      addSoft(doorW - 0.014, h * 0.76, 0.028, 0.009, doorFace, x, h * 0.48, d / 2 + 0.018);
      addSoft(doorW * 0.42, 0.026, 0.045, 0.008, frame, x, h * 0.79, d / 2 + 0.055);
    }
    addSoft(w * 0.34, h * 0.11, 0.025, 0.008, frame, w * 0.27, h * 0.91, d / 2 + 0.02);
    return true;
  }

  if (shapeKey === 'showcase-glass' || shapeKey === 'showcase-island') {
    const kickH = Math.min(0.16, h * 0.13);
    addSoft(w, h, d, Math.min(0.045, Math.min(w, d) * 0.08), pale);
    addSoft(w, kickH, d, 0.012, frame, 0, kickH / 2, 0);
    if (shapeKey === 'showcase-island') {
      const canopyH = h * 0.48;
      addSoft(w * 0.94, canopyH, d * 0.9, 0.045, glass, 0, h - canopyH / 2, 0);
      addSoft(w, 0.045, d, 0.015, frame, 0, h + 0.022, 0);
      [-w * 0.28, w * 0.28].forEach((x) => addSoft(0.026, canopyH, d * 0.88, 0.008, frame, x, h - canopyH / 2, 0));
      return true;
    }
    const glassH = h * 0.7;
    const glassY = h * 0.57;
    addSoft(w * 0.9, glassH, 0.026, 0.012, glass, 0, glassY, d / 2 + 0.016);
    const doors = w > 1.05 ? 2 : 1;
    for (let i = 1; i < doors; i += 1) addSoft(0.025, glassH, 0.035, 0.007, frame, -w / 2 + (w / doors) * i, glassY, d / 2 + 0.035);
    for (let i = 0; i < doors; i += 1) addSoft(0.018, glassH * 0.32, 0.025, 0.006, dark, -w * 0.45 + (w * 0.9 / doors) * (i + 0.9), glassY, d / 2 + 0.045);
    const shelfCount = 4;
    for (let i = 1; i <= shelfCount; i += 1) addSoft(w * 0.82, 0.014, d * 0.58, 0.004, steel, 0, kickH + (glassH / (shelfCount + 1)) * i, 0);
    addSoft(w * 0.86, Math.max(0.06, h * 0.08), 0.035, 0.01, frame, 0, h * 0.92, d / 2 + 0.025);
    return true;
  }

  if (shapeKey === 'shelf-open' || shapeKey === 'shelf-gondola' || shapeKey === 'shelf-glass') {
    const shelfMat = shapeKey === 'shelf-glass' ? glass : new THREE.MeshStandardMaterial({ color: '#e4e0d7', roughness: 0.68, metalness: 0.06 });
    const levels = Math.max(3, Math.min(6, Math.round(h / 0.38)));
    addSoft(w * 0.96, 0.065, d, 0.012, frame, 0, 0.032, 0);
    [-w * 0.47, w * 0.47].forEach((x) => addSoft(0.035, h, d * 0.92, 0.01, frame, x, h / 2, 0));
    if (shapeKey !== 'shelf-open') addSoft(w * 0.94, h * 0.94, 0.025, 0.007, pale, 0, h * 0.5, -d * 0.47);
    for (let i = 1; i < levels; i += 1) {
      const shelf = addSoft(w * 0.92, 0.025, d * (shapeKey === 'shelf-gondola' ? 0.84 - i * 0.05 : 0.86), 0.007, shelfMat, 0, (i / levels) * h, shapeKey === 'shelf-gondola' ? d * 0.08 : 0);
      if (shapeKey === 'shelf-gondola') shelf.rotation.x = -0.025;
    }
    addSoft(w, 0.045, d * 0.95, 0.01, frame, 0, h - 0.022, 0);
    if (shapeKey === 'shelf-glass') {
      addSoft(w * 0.86, h * 0.84, 0.018, 0.008, glass, 0, h * 0.52, d * 0.48);
    }
    return true;
  }

  if (shapeKey === 'aircon-cassette' || shapeKey === 'aircon-wall') {
    if (shapeKey === 'aircon-wall') {
      addSoft(w, h, d, Math.min(0.055, h * 0.24), pale);
      addSoft(w * 0.88, h * 0.16, 0.025, 0.008, dark, 0, h * 0.22, d / 2 + 0.015);
      for (let i = -3; i <= 3; i += 1) addSoft(w * 0.09, 0.012, 0.018, 0.004, frame, i * w * 0.12, h * 0.22, d / 2 + 0.035);
      addSoft(w * 0.16, 0.012, 0.012, 0.004, new THREE.MeshStandardMaterial({ color: '#5cb7a2', emissive: '#247a68', emissiveIntensity: 0.35 }), w * 0.34, h * 0.72, d / 2 + 0.02);
    } else {
      addSoft(w, h, d, 0.035, pale);
      addSoft(w * 0.84, 0.025, d * 0.84, 0.016, new THREE.MeshStandardMaterial({ color: '#f8faf8', roughness: 0.5 }), 0, 0.012, 0);
      [-0.31, 0, 0.31].forEach((offset) => {
        addSoft(w * 0.68, 0.016, d * 0.055, 0.005, frame, 0, -0.006, offset * d);
        addSoft(w * 0.055, 0.016, d * 0.68, 0.005, frame, offset * w, -0.004, 0);
      });
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(Math.min(w, d) * 0.17, Math.min(w, d) * 0.17, 0.018, 32), dark);
      fan.position.y = -0.01;
      add(fan);
    }
    return true;
  }

  return false;
}

function addFourLegs(
  add: (mesh: THREE.Mesh) => void,
  width: number,
  depth: number,
  height: number,
  material: THREE.Material,
  radius: number,
  contactShadows = false,
  contactShadowBudget: ContactShadowBudget = { remaining: Number.POSITIVE_INFINITY },
): void {
  const insetX = Math.max(radius * 2, Math.min(0.16, width * 0.16));
  const insetZ = Math.max(radius * 2, Math.min(0.14, depth * 0.18));
  [
    [-width / 2 + insetX, -depth / 2 + insetZ],
    [width / 2 - insetX, -depth / 2 + insetZ],
    [-width / 2 + insetX, depth / 2 - insetZ],
    [width / 2 - insetX, depth / 2 - insetZ],
  ].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 10), material);
    leg.position.set(x, height / 2, z);
    add(leg);
    const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.22, radius * 1.22, 0.014, 12), material);
    ferrule.position.set(x, 0.007, z);
    add(ferrule);
    if (contactShadows) {
      const contactDiameter = THREE.MathUtils.clamp(radius * 5.2, 0.135, 0.17);
      const contact = takeSoftContactPatch(contactShadowBudget, contactDiameter, contactDiameter, 0.28, x, z);
      if (contact) add(contact);
    }
  });
}

type PlanSegment2D = Readonly<{
  start: Readonly<{ x: number; y: number }>;
  end: Readonly<{ x: number; y: number }>;
  length: number;
}>;

/**
 * Generated `za-wall-*` architecture and the building shell already own room boundaries and
 * openings. Require complete collinear coverage of every zone edge so a partially authored room
 * retains its fallback wall. Projection onto each target edge makes this work for orthogonal,
 * concave, and oblique polygons without treating nearby parallel walls as coverage.
 */
export function zoneUsesGeneratedWallArchitecture(
  zone: Zone,
  walls: Wall[],
  project: StoreProject,
): boolean {
  const generated = walls
    .filter((wall) => wall.levelId === zone.levelId && wall.id.startsWith('za-wall-'))
    .map((wall) => planSegment2D(wall.start, wall.end))
    .filter((segment): segment is PlanSegment2D => Boolean(segment));
  if (generated.length === 0) return false;
  const zonePoints = zonePolygon(zone);
  const sides = zonePoints
    .map((point, index) => planSegment2D(point, zonePoints[(index + 1) % zonePoints.length]))
    .filter((segment): segment is PlanSegment2D => Boolean(segment));
  if (sides.length < 3) return false;
  const shell = shellPolygon(project);
  const shellSegments = shell
    .map((point, index) => planSegment2D(point, shell[(index + 1) % shell.length]))
    .filter((segment): segment is PlanSegment2D => Boolean(segment));
  const tolerance = 0.004;
  const authoredBoundaries = [...shellSegments, ...generated];
  return sides.every((side) => planSegmentCoverage(side, authoredBoundaries, tolerance) >= side.length - tolerance);
}

function planSegment2D(
  start: Readonly<{ x: number; y: number }>,
  end: Readonly<{ x: number; y: number }>,
): PlanSegment2D | null {
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  if (length <= 0.0005) return null;
  return { start, end, length };
}

function planSegmentCoverage(
  target: PlanSegment2D,
  candidates: PlanSegment2D[],
  tolerance: number,
): number {
  const ux = (target.end.x - target.start.x) / target.length;
  const uy = (target.end.y - target.start.y) / target.length;
  const distanceFromTargetLine = (point: Readonly<{ x: number; y: number }>) =>
    Math.abs((point.x - target.start.x) * uy - (point.y - target.start.y) * ux);
  const projection = (point: Readonly<{ x: number; y: number }>) =>
    (point.x - target.start.x) * ux + (point.y - target.start.y) * uy;
  const ranges = candidates
    .filter((candidate) =>
      distanceFromTargetLine(candidate.start) <= tolerance
      && distanceFromTargetLine(candidate.end) <= tolerance)
    .map((candidate) => {
      const first = projection(candidate.start);
      const second = projection(candidate.end);
      return [Math.max(0, Math.min(first, second)), Math.min(target.length, Math.max(first, second))] as const;
    })
    .filter(([from, to]) => to > from + tolerance)
    .sort((a, b) => a[0] - b[0]);
  let cursor = 0;
  let covered = 0;
  ranges.forEach(([from, to]) => {
    const start = Math.max(cursor, from);
    if (to <= start) return;
    covered += to - start;
    cursor = Math.max(cursor, to);
  });
  return covered;
}

function addZonePartitions(root: THREE.Group, zone: Zone, project: StoreProject, height: number, color: string): void {
  const material = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.7,
    metalness: 0,
    clearcoat: 0.055,
    clearcoatRoughness: 0.78,
    specularIntensity: 0.3,
    envMapIntensity: 0.3,
  });
  const h = storeyHeightForScene(height);
  const t = 0.09;
  const cx = toSceneX(zone.x + zone.width / 2, project);
  const cz = toSceneZ(zone.y + zone.depth / 2, project);
  addWall(root, zone.width, h, t, cx, h / 2, cz - zone.depth / 2, material, `${zone.name}_BackPartition`);
  addWall(root, t, h, zone.depth, cx - zone.width / 2, h / 2, cz, material, `${zone.name}_LeftPartition`);
  addWall(root, t, h, zone.depth, cx + zone.width / 2, h / 2, cz, material, `${zone.name}_RightPartition`);
  const frontSegment = Math.max(0.3, zone.width * 0.32);
  addWall(root, frontSegment, h, t, cx - zone.width / 2 + frontSegment / 2, h / 2, cz + zone.depth / 2, material, `${zone.name}_FrontLeftPartition`);
  addWall(root, frontSegment, h, t, cx + zone.width / 2 - frontSegment / 2, h / 2, cz + zone.depth / 2, material, `${zone.name}_FrontRightPartition`);
  const openingWidth = Math.max(0.55, zone.width - frontSegment * 2);
  const portalHeight = Math.min(2.12, h - 0.12);
  const trim = Math.min(0.055, Math.max(0.035, openingWidth * 0.045));
  const trimMaterial = new THREE.MeshStandardMaterial({ color: '#40504c', roughness: 0.4, metalness: 0.24, envMapIntensity: 0.58 });
  [-openingWidth / 2 + trim / 2, openingWidth / 2 - trim / 2].forEach((x) => {
    const jamb = roundedBoxMesh(trim, portalHeight, t * 1.35, 0.008, trimMaterial);
    jamb.position.set(cx + x, portalHeight / 2, cz + zone.depth / 2);
    jamb.castShadow = true;
    jamb.receiveShadow = true;
    jamb.name = `${safeObjectName(zone.name)}_PortalJamb`;
    root.add(jamb);
  });
  const head = roundedBoxMesh(openingWidth, trim, t * 1.35, 0.008, trimMaterial);
  head.position.set(cx, portalHeight - trim / 2, cz + zone.depth / 2);
  head.castShadow = true;
  head.receiveShadow = true;
  head.name = `${safeObjectName(zone.name)}_PortalHead`;
  root.add(head);
  if (['fitting', 'storage', 'staff', 'office', 'restroom'].includes(zone.kind)) {
    const doorGroup = new THREE.Group();
    const hingeX = cx + openingWidth / 2 - trim;
    const leafWidth = Math.max(0.48, openingWidth - trim * 2.3);
    const leafHeight = portalHeight - trim * 1.35;
    doorGroup.name = `${safeObjectName(zone.name)}_DoorAssembly`;
    doorGroup.position.set(hingeX, 0, cz + zone.depth / 2 - t * 0.16);
    doorGroup.rotation.y = THREE.MathUtils.degToRad(-58);
    const doorMaterial = applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(color).lerp(new THREE.Color('#d7c9b5'), 0.56),
      roughness: 0.58,
      metalness: 0,
      clearcoat: 0.08,
      clearcoatRoughness: 0.62,
      envMapIntensity: 0.42,
    }), 'timber', Math.max(2, leafWidth * 2.4), Math.max(4, leafHeight * 2.1));
    const leaf = roundedBoxMesh(leafWidth, leafHeight, 0.046, 0.012, doorMaterial);
    leaf.name = `${safeObjectName(zone.name)}_DoorLeaf`;
    leaf.position.set(-leafWidth / 2, leafHeight / 2, 0);
    leaf.castShadow = true;
    leaf.receiveShadow = true;
    doorGroup.add(leaf);
    const hardware = applyArchitecturalMicrostructure(new THREE.MeshStandardMaterial({ color: '#58615f', roughness: 0.28, metalness: 0.76, envMapIntensity: 1.12 }), 'brushed-metal', 2, 7);
    [0.42, leafHeight * 0.5, leafHeight - 0.36].forEach((y, index) => {
      const hingeBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.11, 14), hardware);
      hingeBarrel.name = `${safeObjectName(zone.name)}_DoorHinge_${index}`;
      hingeBarrel.position.set(-0.018, y, 0.044);
      hingeBarrel.castShadow = true;
      doorGroup.add(hingeBarrel);
    });
    const pullBackplate = roundedBoxMesh(0.06, 0.18, 0.016, 0.009, hardware);
    pullBackplate.position.set(-leafWidth * 0.83, Math.min(1.02, leafHeight * 0.5), 0.03);
    pullBackplate.name = `${safeObjectName(zone.name)}_DoorHandleBackplate`;
    doorGroup.add(pullBackplate);
    const pull = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 14), hardware);
    pull.rotation.z = Math.PI / 2;
    pull.position.set(-leafWidth * 0.78, pullBackplate.position.y, 0.055);
    pull.name = `${safeObjectName(zone.name)}_DoorHandle`;
    pull.castShadow = true;
    doorGroup.add(pull);
    root.add(doorGroup);
  }
}

function addLowBoundary(root: THREE.Group, zone: Zone, project: StoreProject): void {
  const material = new THREE.MeshBasicMaterial({
    color: '#5f8379',
    transparent: true,
    opacity: 0.1,
    depthWrite: false,
    toneMapped: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const h = 0.001;
  const t = 0.02;
  const cx = toSceneX(zone.x + zone.width / 2, project);
  const cz = toSceneZ(zone.y + zone.depth / 2, project);
  const addDecalStrip = (width: number, depth: number, x: number, z: number, name: string) => {
    const strip = boxMesh(width, h, depth, material);
    strip.position.set(x, 0.008, z);
    strip.castShadow = false;
    strip.receiveShadow = false;
    strip.renderOrder = 4;
    strip.name = safeObjectName(name);
    strip.userData = { floorBoundaryDecal: true, exportExcluded: true, ignoreRaycast: true };
    root.add(strip);
  };
  addDecalStrip(zone.width, t, cx, cz - zone.depth / 2, `${zone.name}_BoundaryBack`);
  addDecalStrip(zone.width, t, cx, cz + zone.depth / 2, `${zone.name}_BoundaryFront`);
  addDecalStrip(t, zone.depth, cx - zone.width / 2, cz, `${zone.name}_BoundaryLeft`);
  addDecalStrip(t, zone.depth, cx + zone.width / 2, cz, `${zone.name}_BoundaryRight`);
}

function addZoneEdgeWalls(root: THREE.Group, zone: Zone, project: StoreProject, height: number, color: string): void {
  const points = zonePolygon(zone);
  const material = new THREE.MeshPhysicalMaterial({
    color,
    roughness: height < 0.5 ? 0.74 : 0.69,
    metalness: 0,
    clearcoat: height < 0.5 ? 0 : 0.05,
    clearcoatRoughness: 0.8,
    specularIntensity: 0.3,
    transparent: height < 0.5,
    opacity: height < 0.5 ? 0.34 : 1,
    envMapIntensity: height < 0.5 ? 0.22 : 0.3,
  });
  points.forEach((point, index) => {
    const next = points[(index + 1) % points.length];
    const x1 = toSceneX(point.x, project);
    const z1 = toSceneZ(point.y, project);
    const x2 = toSceneX(next.x, project);
    const z2 = toSceneZ(next.y, project);
    const length = Math.hypot(x2 - x1, z2 - z1);
    if (length < 0.05) return;
    const wall = boxMesh(length, height, height > 0.5 ? 0.09 : 0.04, material);
    wall.position.set((x1 + x2) / 2, height / 2 + 0.08, (z1 + z2) / 2);
    wall.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    wall.castShadow = true;
    wall.receiveShadow = true;
    wall.name = `${safeObjectName(zone.name)}_PolygonEdge_${index}`;
    root.add(wall);
  });
}

function addStorefrontEntry(
  root: THREE.Group,
  entrance: Zone,
  project: StoreProject,
  wallHeight: number,
  openingPlan?: ExteriorOpeningPlan2D,
  renderLod: RenderLod = 'detailed',
): void {
  const entryWidth = Math.max(0.8, openingPlan?.gap.width ?? entrance.width);
  const entryHeight = Math.min(2.3, wallHeight - 0.12);
  const planCenterX = openingPlan ? (openingPlan.gap.start.x + openingPlan.gap.end.x) / 2 : entrance.x + entrance.width / 2;
  const centerX = toSceneX(planCenterX, project);
  const centerZ = project.depth / 2 - 0.055;
  const group = new THREE.Group();
  group.name = 'Storefront_GlazedEntry';
  group.position.set(centerX, 0, centerZ);
  const sourceOpeningId = openingPlan?.opening.id ?? `zone-entrance:${entrance.id}`;
  const entryElementId = `storefront-entry:${sourceOpeningId}`;
  group.userData = {
    facadeActualEntrance: true,
    exteriorOpeningPlan: Boolean(openingPlan),
    exteriorOpeningRole: 'entrance',
    facadeElementId: entryElementId,
    facadeRole: 'entrance-door-set',
    sourceOpeningId,
    sourceZoneId: entrance.id,
    exteriorOpeningMark: openingPlan?.mark,
    exteriorOpeningSource: openingPlan?.source ?? 'zone',
    shellEdgeIndex: openingPlan?.gap.shellEdgeIndex,
    gapStart: openingPlan ? { ...openingPlan.gap.start } : undefined,
    gapEnd: openingPlan ? { ...openingPlan.gap.end } : undefined,
    openingOperation: openingPlan?.opening.operation ?? 'sliding',
    openingLeafCount: openingPlan?.opening.leafCount ?? (entryWidth >= 1.55 ? 2 : 1),
    openingWidthMm: Math.round(entryWidth * 1_000),
    openingHeightMm: Math.round(entryHeight * 1_000),
    sourceGeometryUnit: 'mm',
  };

  const frameMaterial = new THREE.MeshStandardMaterial({
    color: '#214c47',
    roughness: 0.38,
    metalness: 0.62,
    envMapIntensity: 0.8,
  });
  const glassMaterial = new THREE.MeshPhysicalMaterial({
    color: '#b8d8d4',
    roughness: 0.055,
    metalness: 0,
    transparent: true,
    opacity: renderLod === 'detailed' ? 0.22 : 0.5,
    transmission: renderLod === 'detailed' ? 0.86 : 0.18,
    thickness: 0.032,
    ior: 1.5,
    specularIntensity: 1,
    attenuationColor: new THREE.Color('#7fa8a2'),
    attenuationDistance: 2.6,
    envMapIntensity: 1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const stileWidth = Math.min(0.055, entryWidth * 0.045);
  [-entryWidth / 2 + stileWidth / 2, entryWidth / 2 - stileWidth / 2].forEach((x, index) => {
    const stile = roundedBoxMesh(stileWidth, entryHeight, 0.055, 0.006, frameMaterial);
    stile.position.set(x, entryHeight / 2, 0);
    stile.castShadow = true;
    stile.name = `Storefront_EntryStile_${index === 0 ? 'L' : 'R'}`;
    stile.userData = { ...group.userData, facadeElementId: `${entryElementId}:stile:${index === 0 ? 'left' : 'right'}`, facadeRole: 'entrance-stile' };
    group.add(stile);
  });
  const rail = roundedBoxMesh(entryWidth, 0.06, 0.055, 0.008, frameMaterial);
  rail.position.set(0, entryHeight - 0.03, 0);
  rail.castShadow = true;
  rail.name = 'Storefront_EntryHeadRail';
  rail.userData = { ...group.userData, facadeElementId: `${entryElementId}:head-rail`, facadeRole: 'entrance-head-rail' };
  group.add(rail);

  const panelCount = Math.max(1, Math.min(2, openingPlan?.opening.leafCount ?? (entryWidth >= 1.55 ? 2 : 1)));
  const panelWidth = (entryWidth - stileWidth * (panelCount + 1)) / panelCount;
  for (let index = 0; index < panelCount; index += 1) {
    const x = -entryWidth / 2 + stileWidth + panelWidth / 2 + index * (panelWidth + stileWidth);
    const glass = boxMesh(panelWidth, entryHeight - 0.1, 0.018, glassMaterial);
    glass.position.set(x, entryHeight / 2 - 0.015, 0);
    glass.renderOrder = 4;
    glass.name = `Storefront_DoorLeaf_${index + 1}`;
    glass.userData = {
      ...group.userData,
      facadeElementId: `${entryElementId}:door-leaf:${index + 1}`,
      facadeRole: 'entrance-door-leaf',
      doorLeafIndex: index,
      doorLeafCount: panelCount,
      doorLeafWidthMm: Math.round(panelWidth * 1_000),
    };
    group.add(glass);
    if (index < panelCount - 1) {
      const mullion = roundedBoxMesh(stileWidth, entryHeight, 0.052, 0.006, frameMaterial);
      mullion.position.set(x + panelWidth / 2 + stileWidth / 2, entryHeight / 2, 0);
      mullion.name = `Storefront_DoorMeetingStile_${index + 1}`;
      mullion.userData = { ...group.userData, facadeElementId: `${entryElementId}:meeting-stile:${index + 1}`, facadeRole: 'entrance-meeting-stile' };
      group.add(mullion);
    }
    if (renderLod === 'detailed') {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 12), frameMaterial);
      handle.position.set(x + (index % 2 === 0 ? panelWidth * 0.32 : -panelWidth * 0.32), 1.02, -0.045);
      handle.castShadow = true;
      handle.name = `Storefront_DoorHandle_${index + 1}`;
      handle.userData = { ...group.userData, facadeElementId: `${entryElementId}:handle:${index + 1}`, facadeRole: 'entrance-door-handle' };
      group.add(handle);
    }
  }
  group.traverse((object) => {
    if (object instanceof THREE.Mesh) markShellCutaway(object, [0, 1]);
  });
  frameMaterial.dispose();
  glassMaterial.dispose();
  root.add(group);
}

type ViewportBoxBatchEntry = Readonly<{
  position: THREE.Vector3;
  rotationY: number;
  width: number;
  height: number;
  depth: number;
  metadata: Record<string, unknown>;
}>;

function addViewportBoxBatch(
  root: THREE.Group,
  entries: readonly ViewportBoxBatchEntry[],
  material: THREE.Material,
  name: string,
  metadata: Record<string, unknown>,
): THREE.InstancedMesh | undefined {
  if (entries.length === 0) return undefined;
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  geometry.name = `${safeObjectName(name)}_Geometry`;
  const batch = new THREE.InstancedMesh(geometry, material, entries.length);
  batch.name = name;
  const matrix = new THREE.Matrix4();
  entries.forEach((entry, instanceId) => {
    matrix.compose(
      entry.position,
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, entry.rotationY, 0)),
      new THREE.Vector3(entry.width, entry.height, entry.depth),
    );
    batch.setMatrixAt(instanceId, matrix);
  });
  batch.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  batch.instanceMatrix.needsUpdate = true;
  batch.computeBoundingBox();
  batch.computeBoundingSphere();
  batch.castShadow = true;
  batch.receiveShadow = true;
  batch.userData = {
    ...metadata,
    viewportBoxBatch: true,
    viewportBoxBatchVersion: 'static-box-instancing-v1',
    viewportBoxInstanceCount: entries.length,
    viewportBoxInstanceMetadata: entries.map((entry) => entry.metadata),
  };
  root.add(batch);
  return batch;
}

function addShellShadowCasters(root: THREE.Group): void {
  const walls = root.children.filter(
    (object): object is THREE.Mesh => object instanceof THREE.Mesh
      && object.userData.shellCutaway === true
      && (object.name.startsWith('Wall_') || object.name.startsWith('Shell_Wall_')),
  );
  walls.forEach((wall) => {
    // Couple the shadow to the actual cutaway mesh. A permanently visible duplicate caster made
    // camera-facing walls disappear while their several-metre exterior shadow remained, producing
    // a large diagonal wedge across the context ground. `setCutawayOpacity` now controls both the
    // visible wall and its physically corresponding shadow through Object3D.visible.
    wall.castShadow = true;
    wall.userData = { ...wall.userData, cutawayShadowCoupled: true };
  });
}

function addCutawaySectionTraces(root: THREE.Group): void {
  const walls = root.children.filter(
    (object): object is THREE.Mesh => object instanceof THREE.Mesh
      && object.userData.shellCutaway === true
      && (object.name.startsWith('Wall_') || object.name.startsWith('Shell_Wall_')),
  );
  if (walls.length === 0) return;
  const material = new THREE.MeshBasicMaterial({
    color: '#594539',
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
    toneMapped: false,
  });
  walls.forEach((wall, index) => {
    if (wall instanceof THREE.InstancedMesh) {
      const sourceMatrix = new THREE.Matrix4();
      const sourcePosition = new THREE.Vector3();
      const sourceRotation = new THREE.Quaternion();
      const sourceScale = new THREE.Vector3();
      const sourceEuler = new THREE.Euler();
      const entries: ViewportBoxBatchEntry[] = [];
      for (let instanceId = 0; instanceId < wall.count; instanceId += 1) {
        wall.getMatrixAt(instanceId, sourceMatrix);
        sourceMatrix.decompose(sourcePosition, sourceRotation, sourceScale);
        sourceEuler.setFromQuaternion(sourceRotation, 'XYZ');
        entries.push({
          position: new THREE.Vector3(sourcePosition.x, 0.014, sourcePosition.z),
          rotationY: sourceEuler.y,
          width: sourceScale.x + 0.025,
          height: 0.022,
          depth: sourceScale.z + 0.025,
          metadata: { sourceInstanceId: instanceId },
        });
      }
      const trace = addViewportBoxBatch(
        root,
        entries,
        material,
        `Cutaway_SectionTraceBatch_${index}`,
        {
          cutawaySectionTrace: true,
          cutawaySourceUuid: wall.uuid,
          exportExcluded: true,
          ignoreRaycast: true,
        },
      );
      if (trace) {
        trace.castShadow = false;
        trace.receiveShadow = false;
        trace.renderOrder = 8;
        trace.visible = false;
      }
      return;
    }
    if (!wall.geometry.boundingBox) wall.geometry.computeBoundingBox();
    const size = wall.geometry.boundingBox?.getSize(new THREE.Vector3());
    if (!size || size.y < 1) return;
    const trace = new THREE.Mesh(
      new THREE.BoxGeometry(size.x + 0.025, 0.022, size.z + 0.025),
      material,
    );
    trace.name = `Cutaway_SectionTrace_${index}`;
    trace.position.set(wall.position.x, 0.014, wall.position.z);
    trace.quaternion.copy(wall.quaternion);
    trace.scale.set(wall.scale.x, 1, wall.scale.z);
    trace.renderOrder = 8;
    trace.visible = false;
    trace.userData = {
      cutawaySectionTrace: true,
      cutawaySourceUuid: wall.uuid,
      exportExcluded: true,
      ignoreRaycast: true,
    };
    root.add(trace);
  });
}

type ExteriorEdge3D = Readonly<{
  index: number;
  length: number;
  tangent: Readonly<{ x: number; y: number }>;
  start: Readonly<{ x: number; y: number }>;
  end: Readonly<{ x: number; y: number }>;
}>;

function exteriorEdges3D(project: StoreProject): ExteriorEdge3D[] {
  const raw = shellPolygon(project);
  const points = raw.filter((point, index) => {
    const previous = raw[(index - 1 + raw.length) % raw.length];
    return Math.hypot(point.x - previous.x, point.y - previous.y) > 0.02;
  });
  const edges: ExteriorEdge3D[] = [];
  for (let index = 0; index < points.length; index += 1) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy);
    if (length <= 0.02) continue;
    edges.push({
      index,
      length,
      tangent: { x: dx / length, y: dy / length },
      start,
      end,
    });
  }
  return edges;
}

function footprintBoundaryEdges3D(footprintSet: FootprintSetV4): ExteriorEdge3D[] {
  const edges: ExteriorEdge3D[] = [];
  let edgeIndex = 0;
  footprintSet.regions.forEach((region) => {
    [region.outer, ...region.holes].forEach((ring) => {
      const points = ring.points.filter((point, index) => {
        const previous = ring.points[(index - 1 + ring.points.length) % ring.points.length];
        return Math.hypot(point.x - previous.x, point.y - previous.y) > 0.02;
      });
      points.forEach((start, index) => {
        const end = points[(index + 1) % points.length];
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const length = Math.hypot(dx, dy);
        if (length <= 0.02) return;
        edges.push({
          index: edgeIndex,
          length,
          tangent: { x: dx / length, y: dy / length },
          start,
          end,
        });
        edgeIndex += 1;
      });
    });
  });
  return edges;
}

function footprintBoundaryWallIds3D(
  footprintSet: FootprintSetV4,
  walls: readonly Wall[],
): Set<string> {
  const edges = footprintBoundaryEdges3D(footprintSet);
  return new Set(walls
    .filter((wall) => edges.some((edge) => wallIntervalOnExteriorEdge3D(wall, edge)))
    .map((wall) => wall.id));
}

function intervalOverlap3D(firstStart: number, firstEnd: number, secondStart: number, secondEnd: number): number {
  return Math.max(0, Math.min(firstEnd, secondEnd) - Math.max(firstStart, secondStart));
}

function wallIntervalOnExteriorEdge3D(
  wall: Wall,
  edge: ExteriorEdge3D,
): Readonly<{ start: number; end: number }> | null {
  const tolerance = Math.max(0.12, wall.thickness / 2 + 0.02);
  const distanceFromLine = (point: Readonly<{ x: number; y: number }>) => (
    Math.abs((point.x - edge.start.x) * edge.tangent.y - (point.y - edge.start.y) * edge.tangent.x)
  );
  if (distanceFromLine(wall.start) > tolerance || distanceFromLine(wall.end) > tolerance) return null;
  const station = (point: Readonly<{ x: number; y: number }>) => (
    (point.x - edge.start.x) * edge.tangent.x + (point.y - edge.start.y) * edge.tangent.y
  );
  const start = Math.min(station(wall.start), station(wall.end));
  const end = Math.max(station(wall.start), station(wall.end));
  return intervalOverlap3D(start, end, 0, edge.length) > 0.02 ? { start, end } : null;
}

function pointOnExteriorEdge3D(edge: ExteriorEdge3D, station: number): { x: number; y: number } {
  return {
    x: edge.start.x + edge.tangent.x * station,
    y: edge.start.y + edge.tangent.y * station,
  };
}

/**
 * Treat every authored wall collinear with a shell edge as one physical shell owner. All of
 * its openings become supplemental cuts/portals, so suppressing the coincident authored solid
 * never drops a W/D opening that happens to share an E/R host.
 */
function deriveExteriorAuthoredOpeningPlans3D(
  project: StoreProject,
  walls: readonly Wall[],
  openings: readonly Opening[],
  semanticPlans: readonly ExteriorOpeningPlan2D[],
  boundaryEdges: readonly ExteriorEdge3D[] = exteriorEdges3D(project),
): Readonly<{ wallIds: Set<string>; openingPlans: ExteriorOpeningPlan2D[] }> {
  const edges = boundaryEdges;
  const wallIds = new Set<string>();
  const openingPlans: ExteriorOpeningPlan2D[] = [];
  if (edges.length === 0) return { wallIds, openingPlans };
  const semanticByOpeningId = new Map(semanticPlans.map((plan) => [plan.opening.id, plan]));
  walls.forEach((wall) => {
    const edge = edges.find((candidate) => wallIntervalOnExteriorEdge3D(wall, candidate));
    if (!edge) return;
    wallIds.add(wall.id);
    openings.filter((opening) => opening.hostWallId === wall.id).forEach((opening) => {
      const semanticPlan = semanticByOpeningId.get(opening.id);
      if (semanticPlan) {
        openingPlans.push(semanticPlan);
        return;
      }
      const geometry = buildOpeningPlanGeometry(wall, opening);
      if (!geometry) return;
      const station = (point: Readonly<{ x: number; y: number }>) => (
        (point.x - edge.start.x) * edge.tangent.x + (point.y - edge.start.y) * edge.tangent.y
      );
      const first = station(geometry.placement.start);
      const second = station(geometry.placement.end);
      const startStation = Math.max(0, Math.min(edge.length, Math.min(first, second)));
      const endStation = Math.max(0, Math.min(edge.length, Math.max(first, second)));
      if (endStation - startStation <= 0.02) return;
      const firstPoint = pointOnExteriorEdge3D(edge, startStation);
      const secondPoint = pointOnExteriorEdge3D(edge, endStation);
      const horizontal = Math.abs(edge.tangent.y) <= 0.02;
      const vertical = Math.abs(edge.tangent.x) <= 0.02;
      const firstCoordinate = horizontal ? firstPoint.x : vertical ? firstPoint.y : startStation;
      const secondCoordinate = horizontal ? secondPoint.x : vertical ? secondPoint.y : endStation;
      const startCoordinate = Math.min(firstCoordinate, secondCoordinate);
      const endCoordinate = Math.max(firstCoordinate, secondCoordinate);
      const compatibilityStart = firstCoordinate <= secondCoordinate ? firstPoint : secondPoint;
      const compatibilityEnd = firstCoordinate <= secondCoordinate ? secondPoint : firstPoint;
      openingPlans.push({
        source: 'authored',
        role: 'entrance',
        mark: `E-${opening.id}`,
        zoneId: `authored-exterior-${opening.id}`,
        wall,
        opening,
        geometry,
        gap: {
          shellEdgeIndex: edge.index,
          startStation,
          endStation,
          startCoordinate,
          endCoordinate,
          width: endStation - startStation,
          start: compatibilityStart,
          end: compatibilityEnd,
        },
      });
    });
  });
  return { wallIds, openingPlans };
}

function uniqueExteriorOpeningPlans3D(plans: readonly ExteriorOpeningPlan2D[]): ExteriorOpeningPlan2D[] {
  const unique = new Map<string, ExteriorOpeningPlan2D>();
  plans.forEach((plan) => {
    if (!unique.has(plan.opening.id)) unique.set(plan.opening.id, plan);
  });
  return [...unique.values()];
}

function addFootprintSetBoundaryWalls3D(
  root: THREE.Group,
  footprintSet: FootprintSetV4,
  project: StoreProject,
  height: number,
  thickness: number,
  material: THREE.Material,
  openingPlans: readonly ExteriorOpeningPlan2D[] = [],
  facadeCuts: readonly FacadeShellVerticalCut3D[] = [],
  levelId = 'base',
  batchForViewport = false,
  mergeOpaqueRows = false,
): void {
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: THREE_VISUAL_PROFILE.shellBaseboard,
    roughness: 0.48,
    metalness: 0.08,
    envMapIntensity: 0.45,
  });
  let boundaryEdgeIndex = 0;
  footprintSet.regions.forEach((region, regionIndex) => {
    const rings: Array<{
      ring: FootprintRingV4;
      role: 'outer' | 'hole';
      holeIndex?: number;
    }> = [
      { ring: region.outer, role: 'outer' },
      ...region.holes.map((ring, holeIndex) => ({ ring, role: 'hole' as const, holeIndex })),
    ];
    rings.forEach(({ ring, role, holeIndex }) => {
      const signedArea = ring.points.reduce((sum, point, index) => {
        const next = ring.points[(index + 1) % ring.points.length];
        return sum + point.x * next.y - next.x * point.y;
      }, 0) / 2;
      ring.points.forEach((start, edgeIndex) => {
        const end = ring.points[(edgeIndex + 1) % ring.points.length];
        const x1 = toSceneX(start.x, project);
        const z1 = toSceneZ(start.y, project);
        const x2 = toSceneX(end.x, project);
        const z2 = toSceneZ(end.y, project);
        const dx = x2 - x1;
        const dz = z2 - z1;
        const length = Math.hypot(dx, dz);
        if (length < 0.05) return;
        const shellEdgeIndex = boundaryEdgeIndex;
        boundaryEdgeIndex += 1;
        const boundaryEdgeId = createFacadeEdgeId(levelId, region.id, ring.id, start, end);
        // Outer CCW rings face away from the building; normalized hole CW rings face into the
        // courtyard. The winding-aware branch also remains correct for defensive non-normalized input.
        const useRightNormal = role === 'outer' ? signedArea >= 0 : signedArea <= 0;
        const normal = new THREE.Vector2(dz, -dx).normalize();
        if (!useRightNormal) normal.multiplyScalar(-1);
        const ringToken = role === 'outer' ? 'Outer' : `Hole_${holeIndex}`;
        const cuts = openingPlans
          .filter((plan) => plan.gap.boundaryEdgeId
            ? plan.gap.boundaryEdgeId === boundaryEdgeId
            : plan.gap.shellEdgeIndex === shellEdgeIndex)
          .map((plan) => ({
            start: THREE.MathUtils.clamp(plan.gap.startStation, 0, length),
            end: THREE.MathUtils.clamp(plan.gap.endStation, 0, length),
            openingId: plan.opening.id,
          }))
          .filter((cut) => cut.end - cut.start > 0.02)
          .sort((first, second) => first.start - second.start || first.end - second.end);
        const mergedCuts: Array<{ start: number; end: number; openingIds: string[] }> = [];
        cuts.forEach((cut) => {
          const previous = mergedCuts.at(-1);
          if (previous && cut.start <= previous.end + 0.02) {
            previous.end = Math.max(previous.end, cut.end);
            previous.openingIds.push(cut.openingId);
          } else {
            mergedCuts.push({ start: cut.start, end: cut.end, openingIds: [cut.openingId] });
          }
        });
        const solidIntervals: Array<{ start: number; end: number }> = [];
        if (mergedCuts.length === 0) {
          solidIntervals.push({ start: 0, end: length });
        } else {
          let cursor = 0;
          mergedCuts.forEach((cut) => {
            if (cut.start - cursor > 0.02) solidIntervals.push({ start: cursor, end: cut.start });
            cursor = Math.max(cursor, cut.end);
          });
          if (length - cursor > 0.02) solidIntervals.push({ start: cursor, end: length });
        }
        const edgeFacadeCuts = facadeCuts.filter((cut) => cut.shellEdgeIndex === shellEdgeIndex);
        solidIntervals.forEach((interval, segmentIndex) => {
          const intervalStartMm = Math.round(interval.start * 1_000);
          const intervalEndMm = Math.round(interval.end * 1_000);
          const authoredCells = facadeShellOpaqueCells3D(
            intervalStartMm,
            intervalEndMm,
            Math.round(height * 1_000),
            edgeFacadeCuts,
          );
          const cells=mergeOpaqueRows&&batchForViewport?mergeFastShellOpaqueRows(authoredCells):authoredCells;
          const segmentSuffix = mergedCuts.length > 0 ? `_Segment_${segmentIndex}` : '';
          const wallBatchEntries: ViewportBoxBatchEntry[] = [];
          cells.forEach((cell, cellIndex) => {
            const cellStart = cell.startStationMm / 1_000;
            const cellEnd = cell.endStationMm / 1_000;
            const cellLength = cellEnd - cellStart;
            const cellHeight = (cell.topMm - cell.bottomMm) / 1_000;
            if (cellLength < 0.001 || cellHeight < 0.001) return;
            const startRatio = cellStart / length;
            const endRatio = cellEnd / length;
            const segmentStart = {
              x: THREE.MathUtils.lerp(start.x, end.x, startRatio),
              y: THREE.MathUtils.lerp(start.y, end.y, startRatio),
            };
            const segmentEnd = {
              x: THREE.MathUtils.lerp(start.x, end.x, endRatio),
              y: THREE.MathUtils.lerp(start.y, end.y, endRatio),
            };
            const segmentX1 = toSceneX(segmentStart.x, project);
            const segmentZ1 = toSceneZ(segmentStart.y, project);
            const segmentX2 = toSceneX(segmentEnd.x, project);
            const segmentZ2 = toSceneZ(segmentEnd.y, project);
            const commonUserData = {
              exteriorShellSolid: true,
              footprintBoundary: true,
              footprintSetId: footprintSet.id,
              footprintRegionId: region.id,
              footprintSourceRegionId: region.sourceRegionId,
              footprintRegionIndex: regionIndex,
              footprintRingId: ring.id,
              footprintRingRole: role,
              footprintBoundaryEdgeId: boundaryEdgeId,
              footprintHoleIndex: holeIndex,
              footprintLocalEdgeIndex: edgeIndex,
              footprintEdgeStart: { ...start },
              footprintEdgeEnd: { ...end },
              shellEdgeIndex,
              shellSegmentRole: mergedCuts.length > 0 ? 'storefront-shell-solid' : 'shell-outline-solid',
              shellSegmentStart: segmentStart,
              shellSegmentEnd: segmentEnd,
              sourceOpeningIds: cuts.map((cut) => cut.openingId),
              sourceGeometryUnit: 'mm',
              facadeShellCutIds: edgeFacadeCuts.map((cut) => cut.id),
              facadeShellCell: true,
              facadeShellCellRectMm: {
                xMm: cell.startStationMm,
                yMm: cell.bottomMm,
                widthMm: cell.endStationMm - cell.startStationMm,
                heightMm: cell.topMm - cell.bottomMm,
              },
            };
            const position = new THREE.Vector3(
              (segmentX1 + segmentX2) / 2,
              (cell.bottomMm + cell.topMm) / 2_000,
              (segmentZ1 + segmentZ2) / 2,
            );
            const cellSuffix = cellIndex === 0 ? '' : `_Cell_${cellIndex}`;
            const rotationY = -Math.atan2(dz, dx);
            if (batchForViewport) {
              wallBatchEntries.push({
                position,
                rotationY,
                width: cellLength,
                height: cellHeight,
                depth: thickness,
                metadata: commonUserData,
              });
            } else {
              const wall = boxMesh(cellLength, cellHeight, thickness, material);
              wall.position.copy(position);
              wall.rotation.y = rotationY;
              wall.castShadow = true;
              wall.receiveShadow = true;
              wall.name = `Shell_Wall_Region_${regionIndex}_${safeObjectName(region.id)}_${ringToken}_${edgeIndex}${segmentSuffix}${cellSuffix}`;
              wall.userData = commonUserData;
              markShellCutaway(wall, [normal.x, normal.y]);
              root.add(wall);
            }
          });
          if (batchForViewport) {
            const wallBatch = addViewportBoxBatch(
              root,
              wallBatchEntries,
              material,
              `Shell_Wall_Batch_Region_${regionIndex}_${safeObjectName(region.id)}_${ringToken}_${edgeIndex}${segmentSuffix}`,
              {
                ...(wallBatchEntries[0]?.metadata ?? {}),
                facadeShellCellBatch: true,
                fastShellOpaqueOriginalCellCount: authoredCells.length,
                fastShellOpaqueRenderedCellCount: cells.length,
                facadeShellCellMetadata: wallBatchEntries.map((entry) => entry.metadata),
              },
            );
            if (wallBatch) markShellCutaway(wallBatch, [normal.x, normal.y]);
          }

          const trimCells = facadeShellOpaqueCells3D(intervalStartMm, intervalEndMm, 85, edgeFacadeCuts);
          const trimBatchEntries: ViewportBoxBatchEntry[] = [];
          trimCells.forEach((cell, cellIndex) => {
            const cellStart = cell.startStationMm / 1_000;
            const cellEnd = cell.endStationMm / 1_000;
            const cellLength = cellEnd - cellStart;
            const cellHeight = (cell.topMm - cell.bottomMm) / 1_000;
            if (cellLength < 0.001 || cellHeight < 0.001) return;
            const startRatio = cellStart / length;
            const endRatio = cellEnd / length;
            const segmentStart = {
              x: THREE.MathUtils.lerp(start.x, end.x, startRatio),
              y: THREE.MathUtils.lerp(start.y, end.y, startRatio),
            };
            const segmentEnd = {
              x: THREE.MathUtils.lerp(start.x, end.x, endRatio),
              y: THREE.MathUtils.lerp(start.y, end.y, endRatio),
            };
            const segmentX1 = toSceneX(segmentStart.x, project);
            const segmentZ1 = toSceneZ(segmentStart.y, project);
            const segmentX2 = toSceneX(segmentEnd.x, project);
            const segmentZ2 = toSceneZ(segmentEnd.y, project);
            const commonUserData = {
              footprintBoundary: true,
              footprintSetId: footprintSet.id,
              footprintRegionId: region.id,
              footprintSourceRegionId: region.sourceRegionId,
              footprintRegionIndex: regionIndex,
              footprintRingId: ring.id,
              footprintRingRole: role,
              footprintBoundaryEdgeId: boundaryEdgeId,
              footprintHoleIndex: holeIndex,
              footprintLocalEdgeIndex: edgeIndex,
              footprintEdgeStart: { ...start },
              footprintEdgeEnd: { ...end },
              shellEdgeIndex,
              shellSegmentRole: mergedCuts.length > 0 ? 'storefront-shell-solid' : 'shell-outline-solid',
              shellSegmentStart: segmentStart,
              shellSegmentEnd: segmentEnd,
              sourceOpeningIds: cuts.map((cut) => cut.openingId),
              sourceGeometryUnit: 'mm',
              facadeShellCutIds: edgeFacadeCuts.map((cut) => cut.id),
              facadeShellCell: true,
              facadeShellCellRectMm: {
                xMm: cell.startStationMm,
                yMm: cell.bottomMm,
                widthMm: cell.endStationMm - cell.startStationMm,
                heightMm: cell.topMm - cell.bottomMm,
              },
            };
            const position = new THREE.Vector3(
              (segmentX1 + segmentX2) / 2,
              (cell.bottomMm + cell.topMm) / 2_000,
              (segmentZ1 + segmentZ2) / 2,
            );
            const cellSuffix = cellIndex === 0 ? '' : `_Cell_${cellIndex}`;
            const trimUserData = { ...commonUserData, exteriorShellSolid: false, exteriorShellBaseboard: true };
            const rotationY = -Math.atan2(dz, dx);
            if (batchForViewport) {
              trimBatchEntries.push({
                position,
                rotationY,
                width: cellLength,
                height: cellHeight,
                depth: thickness + 0.014,
                metadata: trimUserData,
              });
            } else {
              const trim = boxMesh(cellLength, cellHeight, thickness + 0.014, trimMaterial);
              trim.position.copy(position);
              trim.rotation.y = rotationY;
              trim.castShadow = true;
              trim.receiveShadow = true;
              trim.name = `Shell_Baseboard_Region_${regionIndex}_${safeObjectName(region.id)}_${ringToken}_${edgeIndex}${segmentSuffix}${cellSuffix}`;
              trim.userData = trimUserData;
              markShellCutaway(trim, [normal.x, normal.y]);
              root.add(trim);
            }
          });
          if (batchForViewport) {
            const trimBatch = addViewportBoxBatch(
              root,
              trimBatchEntries,
              trimMaterial,
              `Shell_Baseboard_Batch_Region_${regionIndex}_${safeObjectName(region.id)}_${ringToken}_${edgeIndex}${segmentSuffix}`,
              {
                ...(trimBatchEntries[0]?.metadata ?? {}),
                facadeShellCellBatch: true,
                facadeShellCellMetadata: trimBatchEntries.map((entry) => entry.metadata),
              },
            );
            if (trimBatch) markShellCutaway(trimBatch, [normal.x, normal.y]);
          }
        });
      });
    });
  });
  trimMaterial.dispose();
}

function addShellEdgeWalls(
  root: THREE.Group,
  segments: readonly ExteriorShellSegment2D[],
  project: StoreProject,
  height: number,
  thickness: number,
  material: THREE.Material,
  facadeCuts: readonly FacadeShellVerticalCut3D[] = [],
  preserveDefaultRectangleNames = false,
  batchForViewport = false,
  mergeOpaqueRows = false,
): void {
  const trimMaterial = new THREE.MeshStandardMaterial({ color: THREE_VISUAL_PROFILE.shellBaseboard, roughness: 0.48, metalness: 0.08, envMapIntensity: 0.45 });
  const boundaryEdges = exteriorEdges3D(project);
  segments.forEach((segment, index) => {
    const edge = boundaryEdges.find((candidate) => candidate.index === segment.shellEdgeIndex);
    if (!edge) return;
    const station = (point: Point) => (
      (point.x - edge.start.x) * edge.tangent.x + (point.y - edge.start.y) * edge.tangent.y
    );
    const firstStationMm = Math.round(THREE.MathUtils.clamp(station(segment.start), 0, edge.length) * 1_000);
    const secondStationMm = Math.round(THREE.MathUtils.clamp(station(segment.end), 0, edge.length) * 1_000);
    const intervalStartMm = Math.min(firstStationMm, secondStationMm);
    const intervalEndMm = Math.max(firstStationMm, secondStationMm);
    if (intervalEndMm - intervalStartMm < 20) return;
    const edgeCuts = facadeCuts.filter((cut) => cut.shellEdgeIndex === segment.shellEdgeIndex);
    const authoredCells = facadeShellOpaqueCells3D(intervalStartMm, intervalEndMm, Math.round(height * 1_000), edgeCuts);
    const cells=mergeOpaqueRows&&batchForViewport?mergeFastShellOpaqueRows(authoredCells):authoredCells;
    const dx = edge.end.x - edge.start.x;
    const dz = edge.end.y - edge.start.y;
    const angle = -Math.atan2(dz, dx);
    const outwardNormal = new THREE.Vector2(-dz, dx).normalize();
    const midpointDirection = new THREE.Vector2(
      toSceneX((edge.start.x + edge.end.x) / 2, project),
      toSceneZ((edge.start.y + edge.end.y) / 2, project),
    );
    if (outwardNormal.dot(midpointDirection) < 0) outwardNormal.multiplyScalar(-1);
    const commonUserData = {
      exteriorShellSolid: true,
      shellEdgeIndex: segment.shellEdgeIndex,
      shellSegmentRole: segment.role,
      sourceGeometryUnit: 'mm',
      facadeShellCutIds: edgeCuts.map((cut) => cut.id),
    };
    const defaultName = (() => {
      if (!preserveDefaultRectangleNames) return `Shell_Wall_${segment.shellEdgeIndex}_${index}`;
      if (segment.shellEdgeIndex === 0) return 'Wall_Back';
      if (segment.shellEdgeIndex === 1) return 'Wall_Right';
      if (segment.shellEdgeIndex === 3) return 'Wall_Left';
      if (segment.role === 'storefront-shell-solid') {
        const midpointX = (segment.start.x + segment.end.x) / 2;
        return midpointX < project.frontage / 2 ? 'Wall_Front_Left' : 'Wall_Front_Right';
      }
      return 'Wall_Front';
    })();
    const wallBatchEntries: ViewportBoxBatchEntry[] = [];
    cells.forEach((cell, cellIndex) => {
      const startMetres = cell.startStationMm / 1_000;
      const endMetres = cell.endStationMm / 1_000;
      const cellStart = {
        x: edge.start.x + edge.tangent.x * startMetres,
        y: edge.start.y + edge.tangent.y * startMetres,
      };
      const cellEnd = {
        x: edge.start.x + edge.tangent.x * endMetres,
        y: edge.start.y + edge.tangent.y * endMetres,
      };
      const cellWidth = endMetres - startMetres;
      const cellHeight = (cell.topMm - cell.bottomMm) / 1_000;
      const position = new THREE.Vector3(
        toSceneX((cellStart.x + cellEnd.x) / 2, project),
        cell.bottomMm / 1_000 + cellHeight / 2,
        toSceneZ((cellStart.y + cellEnd.y) / 2, project),
      );
      const cellUserData = {
        ...commonUserData,
        shellSegmentStart: cellStart,
        shellSegmentEnd: cellEnd,
        facadeShellCell: edgeCuts.length > 0,
        facadeShellCellRectMm: {
          xMm: cell.startStationMm,
          yMm: cell.bottomMm,
          widthMm: cell.endStationMm - cell.startStationMm,
          heightMm: cell.topMm - cell.bottomMm,
        },
      };
      if (batchForViewport) {
        wallBatchEntries.push({
          position,
          rotationY: angle,
          width: cellWidth,
          height: cellHeight,
          depth: thickness,
          metadata: cellUserData,
        });
      } else {
        const wall = boxMesh(cellWidth, cellHeight, thickness, material);
        wall.position.copy(position);
        wall.rotation.y = angle;
        wall.castShadow = true;
        wall.receiveShadow = true;
        wall.name = cellIndex === 0 ? defaultName : `${defaultName}_Cell_${cellIndex}`;
        wall.userData = cellUserData;
        markShellCutaway(wall, [outwardNormal.x, outwardNormal.y]);
        root.add(wall);
      }
    });
    if (batchForViewport) {
      const wallBatch = addViewportBoxBatch(
        root,
        wallBatchEntries,
        material,
        preserveDefaultRectangleNames ? defaultName : `Shell_Wall_Batch_${segment.shellEdgeIndex}_${index}`,
        {
          ...(wallBatchEntries[0]?.metadata ?? {}),
          facadeShellCellBatch: true,
          fastShellOpaqueOriginalCellCount: authoredCells.length,
          fastShellOpaqueRenderedCellCount: cells.length,
          facadeShellCellMetadata: wallBatchEntries.map((entry) => entry.metadata),
        },
      );
      if (wallBatch) markShellCutaway(wallBatch, [outwardNormal.x, outwardNormal.y]);
    }
    const trimCells = facadeShellOpaqueCells3D(intervalStartMm, intervalEndMm, 85, edgeCuts);
    const trimBatchEntries: ViewportBoxBatchEntry[] = [];
    trimCells.forEach((cell, trimIndex) => {
      const startMetres = cell.startStationMm / 1_000;
      const endMetres = cell.endStationMm / 1_000;
      const cellStart = { x: edge.start.x + edge.tangent.x * startMetres, y: edge.start.y + edge.tangent.y * startMetres };
      const cellEnd = { x: edge.start.x + edge.tangent.x * endMetres, y: edge.start.y + edge.tangent.y * endMetres };
      const position = new THREE.Vector3(
        toSceneX((cellStart.x + cellEnd.x) / 2, project),
        (cell.bottomMm + cell.topMm) / 2_000,
        toSceneZ((cellStart.y + cellEnd.y) / 2, project),
      );
      const trimUserData = {
        ...commonUserData,
        exteriorShellSolid: false,
        exteriorShellBaseboard: true,
        shellSegmentStart: cellStart,
        shellSegmentEnd: cellEnd,
        facadeShellCell: edgeCuts.length > 0,
        facadeShellCellRectMm: {
          xMm: cell.startStationMm,
          yMm: cell.bottomMm,
          widthMm: cell.endStationMm - cell.startStationMm,
          heightMm: cell.topMm - cell.bottomMm,
        },
      };
      if (batchForViewport) {
        trimBatchEntries.push({
          position,
          rotationY: angle,
          width: endMetres - startMetres,
          height: (cell.topMm - cell.bottomMm) / 1_000,
          depth: thickness + 0.014,
          metadata: trimUserData,
        });
      } else {
        const trim = boxMesh(endMetres - startMetres, (cell.topMm - cell.bottomMm) / 1_000, thickness + 0.014, trimMaterial);
        trim.position.copy(position);
        trim.rotation.y = angle;
        trim.castShadow = true;
        trim.receiveShadow = true;
        trim.name = `Shell_Baseboard_${segment.shellEdgeIndex}_${index}_${trimIndex}`;
        trim.userData = trimUserData;
        markShellCutaway(trim, [outwardNormal.x, outwardNormal.y]);
        root.add(trim);
      }
    });
    if (batchForViewport) {
      const trimBatch = addViewportBoxBatch(
        root,
        trimBatchEntries,
        trimMaterial,
        `Shell_Baseboard_Batch_${segment.shellEdgeIndex}_${index}`,
        {
          ...(trimBatchEntries[0]?.metadata ?? {}),
          facadeShellCellBatch: true,
          facadeShellCellMetadata: trimBatchEntries.map((entry) => entry.metadata),
        },
      );
      if (trimBatch) markShellCutaway(trimBatch, [outwardNormal.x, outwardNormal.y]);
    }
  });
  trimMaterial.dispose();
}

function addExteriorOpeningVerticalSolids3D(
  root: THREE.Group,
  plans: readonly ExteriorOpeningPlan2D[],
  project: StoreProject,
  shellHeight: number,
  shellThickness: number,
  material: THREE.Material,
  boundaryEdges: readonly ExteriorEdge3D[] = exteriorEdges3D(project),
): void {
  const heightMm = Math.round(shellHeight * 1_000);
  const trimMaterial = new THREE.MeshStandardMaterial({
    color: THREE_VISUAL_PROFILE.shellBaseboard,
    roughness: 0.48,
    metalness: 0.08,
    envMapIntensity: 0.45,
  });
  const plansByEdge = new Map<number, ExteriorOpeningPlan2D[]>();
  plans.forEach((plan) => {
    const edgePlans = plansByEdge.get(plan.gap.shellEdgeIndex) ?? [];
    edgePlans.push(plan);
    plansByEdge.set(plan.gap.shellEdgeIndex, edgePlans);
  });
  [...plansByEdge.entries()]
    .sort(([first], [second]) => first - second)
    .forEach(([shellEdgeIndex, edgePlans]) => {
      const edge = boundaryEdges.find((candidate) => candidate.index === shellEdgeIndex);
      if (!edge) return;
      const planCuts = edgePlans.flatMap((plan) => {
        const startStationMm = Math.round(THREE.MathUtils.clamp(
          Math.min(plan.gap.startStation, plan.gap.endStation),
          0,
          edge.length,
        ) * 1_000);
        const endStationMm = Math.round(THREE.MathUtils.clamp(
          Math.max(plan.gap.startStation, plan.gap.endStation),
          0,
          edge.length,
        ) * 1_000);
        const bottomMm = Math.round(THREE.MathUtils.clamp(
          plan.wall.baseOffset + plan.opening.sillHeight,
          0,
          shellHeight,
        ) * 1_000);
        const topMm = Math.round(THREE.MathUtils.clamp(
          plan.wall.baseOffset + plan.opening.sillHeight + plan.opening.height,
          0,
          shellHeight,
        ) * 1_000);
        if (endStationMm - startStationMm < 20 || topMm <= bottomMm) return [];
        return [{
          plan,
          cut: {
            id: `facade-shell-cut:opening:${plan.opening.id}`,
            shellEdgeIndex,
            facadeEdgeId: `shell-edge:${shellEdgeIndex}`,
            elevationId: `shell-elevation:${shellEdgeIndex}`,
            startStationMm,
            endStationMm,
            bottomMm,
            topMm,
            kind: 'actual-opening' as const,
            sourceOpeningId: plan.opening.id,
          },
        }];
      });
      if (planCuts.length === 0) return;
      const mergedIntervals: Array<{ startStationMm: number; endStationMm: number }> = [];
      planCuts
        .map(({ cut }) => ({ startStationMm: cut.startStationMm, endStationMm: cut.endStationMm }))
        .sort((first, second) => first.startStationMm - second.startStationMm || first.endStationMm - second.endStationMm)
        .forEach((interval) => {
          const previous = mergedIntervals.at(-1);
          if (previous && interval.startStationMm <= previous.endStationMm + 20) {
            previous.endStationMm = Math.max(previous.endStationMm, interval.endStationMm);
          } else {
            mergedIntervals.push({ ...interval });
          }
        });
      const dx = edge.end.x - edge.start.x;
      const dz = edge.end.y - edge.start.y;
      const angle = -Math.atan2(dz, dx);
      const outwardNormal = new THREE.Vector2(-dz, dx).normalize();
      const midpointDirection = new THREE.Vector2(
        toSceneX((edge.start.x + edge.end.x) / 2, project),
        toSceneZ((edge.start.y + edge.end.y) / 2, project),
      );
      if (outwardNormal.dot(midpointDirection) < 0) outwardNormal.multiplyScalar(-1);
      let cellIndex = 0;
      mergedIntervals.forEach((interval) => {
        const cells = facadeShellOpaqueCells3D(
          interval.startStationMm,
          interval.endStationMm,
          heightMm,
          planCuts.map(({ cut }) => cut),
        );
        const mergedCells: FacadeShellOpaqueCell3D[] = [];
        [...cells]
          .sort((first, second) => first.bottomMm - second.bottomMm
            || first.topMm - second.topMm
            || first.startStationMm - second.startStationMm
            || first.endStationMm - second.endStationMm)
          .forEach((cell) => {
            const previous = mergedCells.at(-1);
            if (previous
              && previous.bottomMm === cell.bottomMm
              && previous.topMm === cell.topMm
              && previous.endStationMm === cell.startStationMm) {
              previous.endStationMm = cell.endStationMm;
            } else {
              mergedCells.push({ ...cell });
            }
          });
        mergedCells.forEach((cell) => {
          const width = (cell.endStationMm - cell.startStationMm) / 1_000;
          const cellHeight = (cell.topMm - cell.bottomMm) / 1_000;
          if (width < 0.001 || cellHeight < 0.001) return;
          const startStation = cell.startStationMm / 1_000;
          const endStation = cell.endStationMm / 1_000;
          const cellStart = {
            x: edge.start.x + edge.tangent.x * startStation,
            y: edge.start.y + edge.tangent.y * startStation,
          };
          const cellEnd = {
            x: edge.start.x + edge.tangent.x * endStation,
            y: edge.start.y + edge.tangent.y * endStation,
          };
          const sourcePlans = planCuts
            .filter(({ cut }) => cut.endStationMm > cell.startStationMm && cut.startStationMm < cell.endStationMm)
            .map(({ plan }) => plan)
            .filter((plan, index, candidates) => candidates.findIndex((candidate) => candidate.opening.id === plan.opening.id) === index)
            .sort((first, second) => first.opening.id.localeCompare(second.opening.id));
          const sourceOpeningIds = sourcePlans.map((plan) => plan.opening.id);
          const role: 'sill' | 'lintel' | 'infill' = cell.bottomMm === 0
            ? 'sill'
            : cell.topMm === heightMm ? 'lintel' : 'infill';
          const singleSource = sourcePlans.length === 1 ? sourcePlans[0] : undefined;
          const openingBottom = singleSource
            ? THREE.MathUtils.clamp(singleSource.wall.baseOffset + singleSource.opening.sillHeight, 0, shellHeight)
            : undefined;
          const openingTop = singleSource && openingBottom !== undefined
            ? THREE.MathUtils.clamp(openingBottom + singleSource.opening.height, openingBottom, shellHeight)
            : undefined;
          const solid = boxMesh(width, cellHeight, shellThickness, material);
          solid.position.set(
            toSceneX((cellStart.x + cellEnd.x) / 2, project),
            (cell.bottomMm + cell.topMm) / 2_000,
            toSceneZ((cellStart.y + cellEnd.y) / 2, project),
          );
          solid.rotation.y = angle;
          solid.castShadow = true;
          solid.receiveShadow = true;
          solid.name = singleSource && role !== 'infill'
            ? `Shell_Opening_${role}_${safeObjectName(singleSource.opening.id)}`
            : `Shell_Opening_${role}_Union_${shellEdgeIndex}_${cellIndex}`;
          solid.userData = {
            exteriorOpeningVerticalSolid: true,
            exteriorOpeningVerticalRole: role,
            openingId: singleSource?.opening.id,
            sourceOpeningIds,
            openingBottom,
            openingTop,
            shellEdgeIndex,
            sourceGeometryUnit: 'mm',
            facadeShellCutIds: planCuts.map(({ cut }) => cut.id),
            facadeShellCell: true,
            facadeShellCellRectMm: {
              xMm: cell.startStationMm,
              yMm: cell.bottomMm,
              widthMm: cell.endStationMm - cell.startStationMm,
              heightMm: cell.topMm - cell.bottomMm,
            },
          };
          markShellCutaway(solid, [outwardNormal.x, outwardNormal.y]);
          root.add(solid);
          if (cell.bottomMm === 0 && cell.topMm > 0) {
            const trimTopMm = Math.min(85, cell.topMm);
            const trim = boxMesh(width, trimTopMm / 1_000, shellThickness + 0.014, trimMaterial);
            trim.position.set(solid.position.x, trimTopMm / 2_000, solid.position.z);
            trim.rotation.y = angle;
            trim.castShadow = true;
            trim.receiveShadow = true;
            trim.name = `Shell_Opening_Baseboard_${shellEdgeIndex}_${cellIndex}`;
            trim.userData = {
              ...solid.userData,
              exteriorOpeningVerticalSolid: false,
              exteriorOpeningVerticalRole: undefined,
              exteriorShellBaseboard: true,
              facadeShellCellRectMm: {
                xMm: cell.startStationMm,
                yMm: 0,
                widthMm: cell.endStationMm - cell.startStationMm,
                heightMm: trimTopMm,
              },
            };
            markShellCutaway(trim, [outwardNormal.x, outwardNormal.y]);
            root.add(trim);
          }
          cellIndex += 1;
        });
      });
    });
  trimMaterial.dispose();
}

/**
 * Exterior E/R plans share the authored opening renderer, but never its host-wall solids: the
 * segmented shell is the single owner of those solids. This keeps frame/leaf semantics identical
 * to internal openings while preventing coincident exterior walls and keeping the gap visible
 * when the opening presentation layer is hidden.
 */
function addExteriorOpeningPlans3D(
  root: THREE.Group,
  plans: readonly ExteriorOpeningPlan2D[],
  materials: MaterialDefinition[],
  project: StoreProject,
  showEdges: boolean,
  allowPbrMaps: boolean,
): void {
  plans.forEach((plan) => {
    const portalRoot = new THREE.Group();
    portalRoot.name = `Exterior_Opening_${safeObjectName(plan.mark)}_${safeObjectName(plan.opening.id)}`;
    portalRoot.userData = {
      exteriorOpeningPlan: true,
      exteriorOpeningElementId: `exterior-opening:${plan.opening.id}`,
      exteriorOpeningRole: plan.role,
      exteriorOpeningMark: plan.mark,
      exteriorOpeningSource: plan.source,
      sourceOpeningId: plan.opening.id,
      sourceWallId: plan.wall.id,
      sourceZoneId: plan.zoneId,
      openingKind: plan.opening.kind,
      openingOperation: plan.opening.operation,
      openingLeafCount: plan.opening.leafCount,
      openingWidthMm: Math.round(plan.gap.width * 1_000),
      openingHeightMm: Math.round(plan.opening.height * 1_000),
      sourceGeometryUnit: 'mm',
      shellEdgeIndex: plan.gap.shellEdgeIndex,
      gapStart: { ...plan.gap.start },
      gapEnd: { ...plan.gap.end },
    };
    addAuthoredWalls(
      portalRoot,
      [plan.wall],
      [plan.opening],
      materials,
      project,
      showEdges,
      false,
      true,
      allowPbrMaps,
    );
    if (plan.source === 'derived') {
      // Transient E/R openings are not document entities. Let their geometry remain visible but
      // never return an id that the inspector/history/selectable-entity model cannot resolve.
      portalRoot.traverse((object) => {
        const userData: Record<string, unknown> = { ...object.userData, ignoreRaycast: true, derivedExteriorOpening: true };
        delete userData.selectableType;
        delete userData.selectableId;
        object.userData = userData;
      });
    }
    if (portalRoot.children.length > 0) root.add(portalRoot);
  });
}

function flatPolygonMesh(points: { x: number; y: number }[], y: number, project: StoreProject, material: THREE.Material): THREE.Mesh {
  const shapePoints = points.map((point) => new THREE.Vector2(toSceneX(point.x, project), toSceneZ(point.y, project)));
  const triangles = THREE.ShapeUtils.triangulateShape(shapePoints, []);
  const vertices: number[] = [];
  triangles.forEach((triangle) => {
    triangle.forEach((index) => {
      const point = shapePoints[index];
      vertices.push(point.x, y, point.y);
    });
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, material);
}

function extrudedFloorMesh(
  points: readonly { x: number; y: number }[],
  thickness: number,
  project: StoreProject,
  material: THREE.Material,
  holes: readonly (readonly { x: number; y: number }[])[] = [],
): THREE.Mesh {
  return new THREE.Mesh(createPolygonSlabGeometry(points, thickness, project, holes), material);
}

type ResolvedLegacyShell3D = Point[] | null | undefined;

/**
 * `undefined` keeps the historical frontage/depth rectangle branch, an array keeps the historical
 * single-ring opening branch, and `null` means the resolved level contains regions/holes that
 * cannot be represented by one legacy shell.
 */
function resolvedLegacyShellPolygon3D(
  project: StoreProject,
  footprintSet: FootprintSetV4 | undefined,
): ResolvedLegacyShell3D {
  if (!footprintSet) return project.shellPolygon;
  if (footprintSet.regions.length !== 1 || footprintSet.regions[0].holes.length !== 0) return null;
  const points = footprintSet.regions[0].outer.points;
  if (!project.shellPolygon && ringMatchesDefaultRectangle3D(points, project)) return undefined;
  return points.map((point) => ({ ...point }));
}

function ringMatchesDefaultRectangle3D(
  points: readonly Point[],
  project: Pick<StoreProject, 'frontage' | 'depth'>,
): boolean {
  if (points.length !== 4) return false;
  const token = (point: Point) => `${Math.round(point.x * 1_000)},${Math.round(point.y * 1_000)}`;
  const actual = new Set(points.map(token));
  const expected = [
    { x: 0, y: 0 },
    { x: project.frontage, y: 0 },
    { x: project.frontage, y: project.depth },
    { x: 0, y: project.depth },
  ].map(token);
  const followsPerimeter = points.every((point, index) => {
    const next = points[(index + 1) % points.length];
    return Math.round(point.x * 1_000) === Math.round(next.x * 1_000)
      || Math.round(point.y * 1_000) === Math.round(next.y * 1_000);
  });
  return followsPerimeter && actual.size === 4 && expected.every((point) => actual.has(point));
}

function createShellFloor3D(
  project: StoreProject,
  footprintSet: FootprintSetV4 | undefined,
  resolvedLegacyShell: ResolvedLegacyShell3D,
  thickness: number,
  material: THREE.Material,
  allowShellShadows: boolean,
  floorElevation: number,
  penetrations: readonly VerticalFloorPenetration3D[] = [],
): THREE.Object3D {
  const configure = (
    mesh: THREE.Mesh,
    regionId?: string,
    setId?: string,
    appliedPenetrations: readonly VerticalFloorPenetration3D[] = [],
  ) => {
    mesh.receiveShadow = allowShellShadows;
    mesh.castShadow = allowShellShadows && floorElevation > 0.01;
    if (regionId || setId || appliedPenetrations.length > 0) {
      mesh.userData = {
        ...mesh.userData,
        footprintSetId: setId,
        footprintRegionId: regionId,
        footprintSlab: true,
        verticalFloorPenetrationIds: appliedPenetrations.map((penetration) => penetration.id),
        verticalFloorPenetrationConnectionIds: appliedPenetrations.map((penetration) => penetration.sourceConnectionId),
      };
    }
    return mesh;
  };

  const inside = (
    penetration: VerticalFloorPenetration3D,
    outer: readonly Point[],
    existingHoles: readonly (readonly Point[])[] = [],
  ) => {
    const outerPoints = [...outer];
    const holePoints = existingHoles.map((hole) => [...hole]);
    return penetration.polygon.length >= 3
      && penetration.polygon.every((point) => pointInPolygon(point, outerPoints)
        && !holePoints.some((hole) => pointInPolygon(point, hole)));
  };

  if (!footprintSet || footprintSet.regions.length === 0) {
    const outer = shellPolygon(project);
    const applied = penetrations.filter((penetration) => inside(penetration, outer));
    const floor = project.shellPolygon || applied.length > 0
      ? extrudedFloorMesh(outer, thickness, project, material, applied.map((penetration) => penetration.polygon))
      : boxMesh(project.frontage, thickness, project.depth, material);
    if (!project.shellPolygon && applied.length === 0) floor.position.y = -thickness / 2;
    floor.name = 'Shell_Floor';
    return configure(floor, undefined, undefined, applied);
  }

  if (footprintSet.regions.length === 1) {
    const region = footprintSet.regions[0];
    const applied = penetrations.filter((penetration) => inside(
      penetration,
      region.outer.points,
      region.holes.map((hole) => hole.points),
    ));
    const floor = resolvedLegacyShell === undefined && applied.length === 0
      ? boxMesh(project.frontage, thickness, project.depth, material)
      : extrudedFloorMesh(
        region.outer.points,
        thickness,
        project,
        material,
        [...region.holes.map((hole) => hole.points), ...applied.map((penetration) => penetration.polygon)],
      );
    if (resolvedLegacyShell === undefined && applied.length === 0) floor.position.y = -thickness / 2;
    floor.name = 'Shell_Floor';
    return configure(floor, region.id, footprintSet.id, applied);
  }

  const group = new THREE.Group();
  group.name = 'Shell_Floor';
  group.userData = { footprintSetId: footprintSet.id, footprintSlabGroup: true };
  footprintSet.regions.forEach((region, index) => {
    const applied = penetrations.filter((penetration) => inside(
      penetration,
      region.outer.points,
      region.holes.map((hole) => hole.points),
    ));
    const floor = extrudedFloorMesh(
      region.outer.points,
      thickness,
      project,
      material,
      [...region.holes.map((hole) => hole.points), ...applied.map((penetration) => penetration.polygon)],
    );
    floor.name = `Shell_Floor_Region_${index}_${safeObjectName(region.id)}`;
    configure(floor, region.id, footprintSet.id, applied);
    group.add(floor);
  });
  return group;
}

export function createPolygonSlabGeometry(
  points: readonly { x: number; y: number }[],
  thickness: number,
  project: Pick<StoreProject, 'frontage' | 'depth'>,
  holes: readonly (readonly { x: number; y: number }[])[] = [],
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  points.forEach((point, index) => {
    const x = point.x - project.frontage / 2;
    const z = point.y - project.depth / 2;
    if (index === 0) shape.moveTo(x, z);
    else shape.lineTo(x, z);
  });
  shape.closePath();
  holes.filter((hole) => hole.length >= 3).forEach((hole) => {
    const path = new THREE.Path();
    hole.forEach((point, index) => {
      const x = point.x - project.frontage / 2;
      const z = point.y - project.depth / 2;
      if (index === 0) path.moveTo(x, z);
      else path.lineTo(x, z);
    });
    path.closePath();
    shape.holes.push(path);
  });
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
  geometry.rotateX(Math.PI / 2);
  const positions = geometry.getAttribute('position');
  geometry.computeBoundingBox();
  const bounds = geometry.boundingBox;
  const spanX = Math.max(0.001, (bounds?.max.x ?? project.frontage / 2) - (bounds?.min.x ?? -project.frontage / 2));
  const spanZ = Math.max(0.001, (bounds?.max.z ?? project.depth / 2) - (bounds?.min.z ?? -project.depth / 2));
  const minX = bounds?.min.x ?? -project.frontage / 2;
  const minZ = bounds?.min.z ?? -project.depth / 2;
  const uvs = new Float32Array(positions.count * 2);
  for (let index = 0; index < positions.count; index += 1) {
    // Normalize to this slab footprint. Material repeat then maps bbox meters / textureScale exactly once.
    uvs[index * 2] = (positions.getX(index) - minX) / spanX;
    uvs[index * 2 + 1] = (positions.getZ(index) - minZ) / spanZ;
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return geometry;
}

export function ceilingFootprint(ceiling: Ceiling): Array<{ x: number; y: number }> {
  if (ceiling.polygon && ceiling.polygon.length >= 3) {
    return ceiling.polygon.map((point) => ({ x: ceiling.x + point.x, y: ceiling.y + point.y }));
  }
  return [
    { x: ceiling.x, y: ceiling.y },
    { x: ceiling.x + ceiling.width, y: ceiling.y },
    { x: ceiling.x + ceiling.width, y: ceiling.y + ceiling.depth },
    { x: ceiling.x, y: ceiling.y + ceiling.depth },
  ];
}

export function ceilingCenterElevation(ceiling: Pick<Ceiling, 'elevation' | 'thickness'>): number {
  return ceiling.elevation + ceiling.thickness / 2;
}

export function createCeilingSlabGeometry(
  ceiling: Ceiling,
  project: Pick<StoreProject, 'frontage' | 'depth'>,
): THREE.BufferGeometry {
  if (!ceiling.polygon || ceiling.polygon.length < 3) {
    return new THREE.BoxGeometry(ceiling.width, ceiling.thickness, ceiling.depth);
  }
  const geometry = createPolygonSlabGeometry(ceilingFootprint(ceiling), ceiling.thickness, project);
  geometry.translate(0, ceiling.thickness / 2, 0);
  return geometry;
}

function polygonLine(points: { x: number; y: number }[], y: number, project: StoreProject, color: string, opacity: number): THREE.Line {
  const vertices = points.map((point) => new THREE.Vector3(toSceneX(point.x, project), y, toSceneZ(point.y, project)));
  vertices.push(vertices[0].clone());
  const geometry = new THREE.BufferGeometry().setFromPoints(vertices);
  return new THREE.Line(geometry, new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
}

/** BoxGeometry reverses U on its -Z face; wall-local U keeps both wall faces seam-free after opening splits. */
export function createWallSegmentGeometry(width: number, height: number, depth: number): THREE.BoxGeometry {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const uvs = geometry.getAttribute('uv');
  const safeWidth = Math.max(0.001, width);
  const safeHeight = Math.max(0.001, height);
  for (let index = 0; index < positions.count; index += 1) {
    if (Math.abs(normals.getZ(index)) < 0.9) continue;
    uvs.setXY(
      index,
      THREE.MathUtils.clamp((positions.getX(index) + width / 2) / safeWidth, 0, 1),
      THREE.MathUtils.clamp((positions.getY(index) + height / 2) / safeHeight, 0, 1),
    );
  }
  uvs.needsUpdate = true;
  return geometry;
}

export function addAuthoredWalls(
  root: THREE.Group,
  walls: Wall[],
  openings: Opening[],
  materials: MaterialDefinition[],
  project: StoreProject,
  showEdges: boolean,
  showWallSolids: boolean,
  showOpenings: boolean,
  allowPbrMaps = true,
): void {
  // Butt-join L-corners and T-junctions so rectangular bodies close without corner notches.
  const { trims: wallTrims } = resolveWallJoints(walls);
  walls.forEach((wall) => {
    const dx = wall.end.x - wall.start.x;
    const dy = wall.end.y - wall.start.y;
    const length = Math.hypot(dx, dy);
    if (length < 0.02) return;
    const angle = -Math.atan2(dy, dx);
    const host = new THREE.Group();
    host.position.set(toSceneX(wall.start.x, project), wall.baseOffset, toSceneZ(wall.start.y, project));
    host.rotation.y = angle;
    host.name = `Wall_${safeObjectName(wall.name)}`;
    host.userData = { selectableType: 'wall', selectableId: wall.id, phase: wall.phase };
    const definition = materials.find((item) => item.id === wall.materialId);
    const wallMaterial = pbrMaterial(definition, wall.phase === 'demolish' ? '#c7665f' : '#eee9dd', allowPbrMaps);
    const hostedOpenings = openings
      .filter((opening) => opening.hostWallId === wall.id)
      .map((opening) => ({ opening, from: Math.max(0, opening.offset - opening.width / 2), to: Math.min(length, opening.offset + opening.width / 2) }))
      .filter((item) => item.to - item.from > 0.02)
      .sort((a, b) => a.from - b.from);
    let cursor = 0;
    const wallTrim = wallTrims.get(wall.id);
    const addSolid = (authoredFrom: number, authoredTo: number, bottom: number, top: number) => {
      const { startOffsetM: from, endOffsetM: to } = trimSolidInterval(authoredFrom, authoredTo, length, wallTrim);
      if (!showWallSolids || to - from < 0.015 || top - bottom < 0.015) return;
      // Segmentごとに材質を分け、実寸に応じたtexture repeatを共有材質の最大bboxで上書きしない。
      const segmentMaterial = wallMaterial.clone();
      segmentMaterial.userData = { ...segmentMaterial.userData, textureOffsetMeters: [from, bottom] };
      const mesh = new THREE.Mesh(createWallSegmentGeometry(to - from, top - bottom, wall.thickness), segmentMaterial);
      mesh.position.set((from + to) / 2, (bottom + top) / 2, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData = { selectableType: 'wall', selectableId: wall.id };
      host.add(mesh);
      if (showEdges) {
        const edge = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: '#43504b', transparent: true, opacity: 0.36 }));
        edge.position.copy(mesh.position);
        host.add(edge);
      }
    };
    hostedOpenings.forEach(({ opening, from, to }) => {
      addSolid(cursor, from, 0, wall.height);
      addSolid(from, to, 0, Math.max(0, opening.sillHeight));
      addSolid(from, to, Math.min(wall.height, opening.sillHeight + opening.height), wall.height);
      if (showOpenings) {
        const openingGroup = new THREE.Group();
        openingGroup.position.set((from + to) / 2, 0, 0);
        openingGroup.userData = { selectableType: 'opening', selectableId: opening.id };
        const openingWidth = to - from;
        const trimMaterial = new THREE.MeshStandardMaterial({ color: '#4c5b57', roughness: 0.48, metalness: 0.32, envMapIntensity: 0.74 });
        if (opening.kind === 'passage') {
        const passageSill = Math.max(0, Math.min(wall.height, opening.sillHeight));
        const passageHeight = Math.max(0.02, Math.min(opening.height, wall.height - passageSill));
        const hitArea = createPassagePickProxy(openingWidth, passageHeight, wall.thickness, opening.id);
        hitArea.position.y = passageSill + passageHeight / 2;
        openingGroup.add(hitArea);
        // passageは可視frameを持たないため、このopening用に確保した材質を即時解放する。
        trimMaterial.dispose();
      } else if (opening.kind === 'window') {
        const windowHeight = Math.min(opening.height, wall.height - opening.sillHeight);
        const glass = boxMesh(openingWidth, windowHeight, Math.max(0.015, wall.thickness * 0.18), pbrMaterial(materials.find((item) => item.category === 'glass'), '#bfe8ee', allowPbrMaps));
        glass.position.y = opening.sillHeight + windowHeight / 2;
        glass.renderOrder = 4;
        openingGroup.add(glass);
        const trim = Math.min(0.045, openingWidth * 0.04, windowHeight * 0.06);
        [-openingWidth / 2 + trim / 2, openingWidth / 2 - trim / 2].forEach((x) => {
          const jamb = boxMesh(trim, windowHeight, wall.thickness * 0.44, trimMaterial);
          jamb.position.set(x, opening.sillHeight + windowHeight / 2, 0);
          openingGroup.add(jamb);
        });
        [opening.sillHeight + trim / 2, opening.sillHeight + windowHeight - trim / 2].forEach((y) => {
          const rail = boxMesh(openingWidth, trim, wall.thickness * 0.44, trimMaterial);
          rail.position.set(0, y, 0);
          openingGroup.add(rail);
        });
      } else if (opening.kind === 'door') {
        const doorHeight = Math.min(opening.height, wall.height);
        const frameWidth = Math.min(0.055, openingWidth * 0.055);
        [-openingWidth / 2 + frameWidth / 2, openingWidth / 2 - frameWidth / 2].forEach((x) => {
          const jamb = boxMesh(frameWidth, doorHeight, wall.thickness * 0.72, trimMaterial);
          jamb.position.set(x, doorHeight / 2, 0);
          openingGroup.add(jamb);
        });
        const head = boxMesh(openingWidth, frameWidth, wall.thickness * 0.72, trimMaterial);
        head.position.set(0, doorHeight - frameWidth / 2, 0);
        openingGroup.add(head);
        if (opening.operation !== 'none') {
          const leafWidth = Math.max(0.24, openingWidth - frameWidth * 2.4);
          const leafMaterial = new THREE.MeshStandardMaterial({ color: '#9a724d', roughness: 0.62, metalness: 0.02, envMapIntensity: 0.58 });
          const semantics = resolveOpeningPlanSemantics(opening);
          if (semantics.variant === 'sliding') {
            const panelCount = semantics.leafCount === 1 ? 1 : 2;
            const panelWidth = panelCount === 1 ? leafWidth : leafWidth * 0.54;
            Array.from({ length: panelCount }, (_, index) => {
              const panel = roundedBoxMesh(panelWidth, doorHeight - frameWidth * 1.5, 0.038, 0.008, leafMaterial);
              const signedIndex = panelCount === 1 ? (semantics.handing === 'left' ? -0.08 : 0.08) : index === 0 ? -0.23 : 0.23;
              panel.position.set(leafWidth * signedIndex, doorHeight / 2, wall.thickness * (panelCount === 1 ? 0.22 : index === 0 ? 0.22 : -0.22));
              panel.castShadow = true;
              panel.name = `Opening_DoorSlidingLeaf_${index}`;
              panel.userData = { openingDoorLeaf: true, leafIndex: index, sliding: true };
              openingGroup.add(panel);
            });
          } else {
            const normalSign = semantics.normalSign;
            const swinging = semantics.operation === 'swing-in' || semantics.operation === 'swing-out';
            const leafHeight = doorHeight - frameWidth * 1.5;
            const addHingedLeaf = (side: 'left' | 'right', role: 'primary' | 'secondary', width: number, index: number) => {
              const hinge = new THREE.Group();
              const closedDirection = side === 'left' ? 1 : -1;
              hinge.name = `Opening_DoorHinge_${role}`;
              hinge.position.x = side === 'left' ? -openingWidth / 2 + frameWidth : openingWidth / 2 - frameWidth;
              hinge.rotation.y = swinging ? -normalSign * closedDirection * Math.PI / 2 : 0;
              hinge.userData = {
                openingDoorHinge: true,
                leafIndex: index,
                role,
                handingSide: side,
                opensToward: semantics.opensToward,
                normalSign,
              };
              const leaf = roundedBoxMesh(width, leafHeight, 0.038, 0.008, leafMaterial);
              leaf.name = `Opening_DoorLeaf_${role}`;
              leaf.position.set(closedDirection * width / 2, doorHeight / 2, 0);
              leaf.castShadow = true;
              leaf.userData = { openingDoorLeaf: true, leafIndex: index, role };
              hinge.add(leaf);
              const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.055, 12), trimMaterial);
              handle.rotation.x = Math.PI / 2;
              handle.position.set(closedDirection * width * 0.86, doorHeight * 0.48, -normalSign * 0.048);
              hinge.add(handle);
              openingGroup.add(hinge);
            };
            if (semantics.leafCount === 2) {
              const sides: Array<'left' | 'right'> = semantics.handing === 'left' ? ['left', 'right'] : ['right', 'left'];
              addHingedLeaf(sides[0], 'primary', leafWidth / 2, 0);
              addHingedLeaf(sides[1], 'secondary', leafWidth / 2, 1);
            } else {
              addHingedLeaf(semantics.handing, 'primary', leafWidth, 0);
            }
          }
        }
        }
        host.add(openingGroup);
      }
      cursor = Math.max(cursor, to);
    });
    addSolid(cursor, length, 0, wall.height);
    if (host.children.length > 0) root.add(host);
    wallMaterial.dispose();
  });
}

/** Invisible geometry used only to make a clear passage selectable in 3D. */
export function createPassagePickProxy(width: number, height: number, depth: number, openingId: string): THREE.Mesh {
  const material = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false,
    side: THREE.DoubleSide,
  });
  const proxy = boxMesh(Math.max(0.02, width), Math.max(0.02, height), Math.max(0.02, depth * 0.72), material);
  proxy.name = `Opening_PassagePick_${safeObjectName(openingId)}`;
  proxy.userData = {
    selectableType: 'opening',
    selectableId: openingId,
    pickProxy: true,
    exportExcluded: true,
  };
  return proxy;
}

function pbrMaterial(definition: MaterialDefinition | undefined, fallback: string, allowPbrMaps = true): THREE.MeshStandardMaterial | THREE.MeshPhysicalMaterial {
  const opacity = definition?.opacity ?? 1;
  if (definition?.category === 'glass' && allowPbrMaps) {
    const glass = new THREE.MeshPhysicalMaterial({
      color: definition.baseColor,
      roughness: Math.min(0.18, definition.roughness),
      metalness: 0,
      transparent: true,
      opacity: Math.min(0.38, opacity),
      transmission: Math.max(0.62, 1 - opacity * 0.34),
      thickness: 0.025,
      ior: 1.5,
      specularIntensity: 1,
      attenuationColor: new THREE.Color('#b9ded9'),
      attenuationDistance: 3.2,
      envMapIntensity: 1.2,
      depthWrite: false,
    });
    glass.name = definition.name;
    glass.userData = { materialDefinitionId: definition.id };
    return glass;
  }
  const material = new THREE.MeshStandardMaterial({
    color: definition?.baseColor ?? fallback,
    roughness: definition?.roughness ?? 0.82,
    metalness: definition?.metalness ?? 0,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 0.6,
    envMapIntensity: definition?.category === 'metal' ? 1 : 0.62,
  });
  if (definition) {
    material.name = definition.name;
    material.userData = { materialDefinitionId: definition.id };
  }
  if (allowPbrMaps && !definition?.baseColorAssetId && !definition?.normalAssetId) {
    if (definition?.category === 'metal') applyArchitecturalMicrostructure(material, 'brushed-metal', 4, 9);
    else if (definition?.category === 'wall' || definition?.category === 'ceiling') applyArchitecturalMicrostructure(material, 'eggshell', 6, 4);
    else if (definition?.category === 'fixture') applyArchitecturalMicrostructure(material, 'powder-coat', 4, 4);
  }
  return material;
}

export function texturePhaseFromMeters(distance: number, textureScale: number): number {
  const safeScale = Math.max(0.05, Number.isFinite(textureScale) ? textureScale : 1);
  const cycles = (Number.isFinite(distance) ? distance : 0) / safeScale;
  return ((cycles % 1) + 1) % 1;
}

export function collectAuthoredMaterialTargets(
  root: THREE.Object3D,
  definitions: MaterialDefinition[],
  presentationState?: LevelPresentationState,
): Array<{ material: THREE.MeshStandardMaterial; definition: MaterialDefinition; repeat: THREE.Vector2; offset: THREE.Vector2 }> {
  const definitionsById = new Map(definitions.map((definition) => [definition.id, definition]));
  const targets = new Map<THREE.MeshStandardMaterial, { definition: MaterialDefinition; repeat: THREE.Vector2; offset: THREE.Vector2 }>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !object.geometry) return;
    object.geometry.computeBoundingBox();
    const size = object.geometry.boundingBox?.getSize(new THREE.Vector3()) ?? new THREE.Vector3(1, 1, 1);
    const baseMaterial = presentationState?.objects.get(object)?.baseMaterial ?? object.material;
    const objectMaterials = Array.isArray(baseMaterial) ? baseMaterial : [baseMaterial];
    objectMaterials.forEach((candidate) => {
      if (!(candidate instanceof THREE.MeshStandardMaterial)) return;
      const materialId = candidate.userData.materialDefinitionId as string | undefined;
      const definition = materialId ? definitionsById.get(materialId) : undefined;
      if (!definition || (!definition.baseColorAssetId && !definition.normalAssetId)) return;
      const textureScale = Math.max(0.05, definition.textureScale || 1);
      const offsetMeters = candidate.userData.textureOffsetMeters as [number, number] | undefined;
      const horizontal = offsetMeters
        ? Math.max(size.x, 0.01)
        : definition.category === 'ceiling' || definition.category === 'floor'
        ? Math.max(size.x, 0.1)
        : Math.max(size.x, size.z, 0.1);
      const vertical = definition.category === 'ceiling' || definition.category === 'floor'
        ? Math.max(size.z, 0.1)
        : Math.max(size.y, 0.1);
      const repeat = new THREE.Vector2(horizontal / textureScale, vertical / textureScale);
      const offset = new THREE.Vector2(
        texturePhaseFromMeters(offsetMeters?.[0] ?? 0, textureScale),
        texturePhaseFromMeters(offsetMeters?.[1] ?? 0, textureScale),
      );
      const existing = targets.get(candidate);
      if (existing) {
        existing.repeat.set(Math.max(existing.repeat.x, repeat.x), Math.max(existing.repeat.y, repeat.y));
      } else {
        targets.set(candidate, { definition, repeat, offset });
      }
    });
  });
  return [...targets.entries()].map(([material, target]) => ({ material, ...target }));
}

/** Reuses decoded viewport texture images while applying export-scene-specific repeat and phase. */
export function copyAuthoredTexturesForExport(
  sourceRoot: THREE.Object3D,
  targetRoot: THREE.Object3D,
  definitions: MaterialDefinition[],
  sourcePresentationState?: LevelPresentationState,
): THREE.Texture[] {
  const decoded = new Map<string, { map?: THREE.Texture; normalMap?: THREE.Texture; normalScale?: THREE.Vector2 }>();
  collectAuthoredMaterialTargets(sourceRoot, definitions, sourcePresentationState).forEach(({ material, definition }) => {
    const existing = decoded.get(definition.id) ?? {};
    if (!existing.map && material.map) existing.map = material.map;
    if (!existing.normalMap && material.normalMap) {
      existing.normalMap = material.normalMap;
      existing.normalScale = material.normalScale.clone();
    }
    decoded.set(definition.id, existing);
  });
  const assigned: THREE.Texture[] = [];
  collectAuthoredMaterialTargets(targetRoot, definitions).forEach(({ material, definition, repeat, offset }) => {
    const source = decoded.get(definition.id);
    if (source?.map) {
      const map = source.map.clone();
      map.repeat.copy(repeat);
      map.offset.copy(offset);
      map.needsUpdate = true;
      material.map = map;
      assigned.push(map);
    }
    if (source?.normalMap) {
      const normalMap = source.normalMap.clone();
      normalMap.repeat.copy(repeat);
      normalMap.offset.copy(offset);
      normalMap.needsUpdate = true;
      material.normalMap = normalMap;
      if (source.normalScale) material.normalScale.copy(source.normalScale);
      assigned.push(normalMap);
    }
    if (source?.map || source?.normalMap) material.needsUpdate = true;
  });
  return assigned;
}

function applySectionBox(root: THREE.Object3D, section: ViewSettings['sectionBox'], project: StoreProject, presentationState?: LevelPresentationState): void {
  const planes = section.enabled ? [
    new THREE.Plane(new THREE.Vector3(1, 0, 0), -(section.minX - project.frontage / 2)),
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), section.maxX - project.frontage / 2),
    new THREE.Plane(new THREE.Vector3(0, 1, 0), -section.minY),
    new THREE.Plane(new THREE.Vector3(0, -1, 0), section.maxY),
    new THREE.Plane(new THREE.Vector3(0, 0, 1), -(section.minZ - project.depth / 2)),
    new THREE.Plane(new THREE.Vector3(0, 0, -1), section.maxZ - project.depth / 2),
  ] : [];
  root.traverse((child) => {
    const mesh = child as THREE.Mesh;
    const live = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    const baseMaterial = presentationState?.objects.get(child)?.baseMaterial;
    const base = Array.isArray(baseMaterial) ? baseMaterial : baseMaterial ? [baseMaterial] : [];
    const list = [...new Set([...live, ...base])];
    list.forEach((material) => {
      material.clippingPlanes = planes;
      material.clipShadows = section.enabled;
      material.needsUpdate = true;
    });
  });
}

function addWall(
  root: THREE.Group,
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
  material: THREE.Material,
  name: string,
): THREE.Mesh {
  const wall = boxMesh(Math.max(width, 0.02), Math.max(height, 0.02), Math.max(depth, 0.02), material);
  wall.position.set(x, y, z);
  wall.castShadow = true;
  wall.receiveShadow = true;
  wall.name = safeObjectName(name);
  root.add(wall);
  return wall;
}

function boxMesh(width: number, height: number, depth: number, material: THREE.Material): THREE.Mesh {
  return new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
}

function configureViewportThinGlassMaterials(root: THREE.Object3D): void {
  const processed = new Set<THREE.MeshPhysicalMaterial>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material) => {
      if (!(material instanceof THREE.MeshPhysicalMaterial) || processed.has(material) || material.transmission <= 0) return;
      processed.add(material);
      const authoredTransmission = material.transmission;
      material.userData = {
        ...material.userData,
        viewportGlassModel: 'single-pass-thin-surface-v1',
        viewportAuthoredTransmission: authoredTransmission,
        artifactTransmissionPreserved: true,
      };
      // WebGL transmission renders an additional opaque-scene buffer. Architectural panes are
      // thin surfaces, so alpha + environment/specular response is the correct bounded viewport
      // approximation; the independently built GLB keeps the authored physical transmission.
      material.transmission = 0;
      material.thickness = 0;
      material.transparent = true;
      material.depthWrite = false;
      material.forceSinglePass = true;
      material.needsUpdate = true;
    });
  });
}

/**
 * RoundedBoxGeometry spends most of its time generating per-vertex UVs, and scenes rebuild hundreds
 * of identical fixture parts on every quality switch. Templates are computed once per shape and
 * each mesh receives its own copied buffers, so disposal stays per-mesh exactly as before.
 */
const ROUNDED_BOX_TEMPLATE_LIMIT = 512;
const roundedBoxTemplates = new Map<string, RoundedBoxGeometry>();

export function roundedBoxGeometry(width: number, height: number, depth: number, segments: number, radius: number): THREE.BufferGeometry {
  const key = [width, height, depth, radius].map((value) => Math.round(value * 1e5)).join(':') + `:${segments}`;
  let template = roundedBoxTemplates.get(key);
  if (template) {
    roundedBoxTemplates.delete(key);
    roundedBoxTemplates.set(key, template);
  } else {
    template = new RoundedBoxGeometry(width, height, depth, segments, radius);
    roundedBoxTemplates.set(key, template);
    if (roundedBoxTemplates.size > ROUNDED_BOX_TEMPLATE_LIMIT) {
      const oldest = roundedBoxTemplates.keys().next().value as string;
      roundedBoxTemplates.get(oldest)?.dispose();
      roundedBoxTemplates.delete(oldest);
    }
  }
  const geometry = new THREE.BufferGeometry().copy(template);
  Object.assign(geometry, { parameters: { ...template.parameters } });
  return geometry;
}

function roundedBoxMesh(width: number, height: number, depth: number, radius: number, material: THREE.Material): THREE.Mesh {
  const safeRadius = Math.max(0.002, Math.min(radius, width * 0.24, height * 0.24, depth * 0.24));
  const geometry = roundedBoxGeometry(width, height, depth, activeArchitecturalBuildShapeSegments, safeRadius);
  geometry.userData = { ...geometry.userData, architecturalShapeSegments: activeArchitecturalBuildShapeSegments };
  return new THREE.Mesh(geometry, material);
}

function toSceneX(x: number, project: StoreProject): number {
  return x - project.frontage / 2;
}

function toSceneZ(y: number, project: StoreProject): number {
  return y - project.depth / 2;
}

function setCamera(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  controls: OrbitControls,
  project: StoreProject,
  preset: CameraPreset,
  contentBounds?: THREE.Box3,
  reason = 'automatic-fit',
): CameraFramingAudit {
  const aspect = camera instanceof THREE.PerspectiveCamera
    ? Math.max(0.1, camera.aspect)
    : Math.max(0.1, (camera.right - camera.left) / Math.max(0.001, camera.top - camera.bottom));
  if (camera instanceof THREE.PerspectiveCamera) camera.clearViewOffset();
  configureControlsForPreset(controls, preset);
  const fit = fitCameraForBounds(camera, project, preset, contentBounds, aspect);
  if (preset === 'iso' && contentBounds && !contentBounds.isEmpty()) {
    applyLiveIsoComposition(camera, fit.target, contentBounds);
  }
  controls.target.copy(fit.target);
  controls.maxDistance = fit.maxDistance;
  controls.update();
  const bounds = contentBounds && !contentBounds.isEmpty() ? contentBounds : projectPresentationBounds(project);
  return recordLiveCameraFraming(camera, bounds, reason, false);
}

/**
 * Gives the live isometric viewport the editorial framing used by the floorplan workspace.
 * Capture/export cameras deliberately keep the conservative bounds fit so generated files
 * always contain every corner, while the interactive hero view can sit higher and read larger.
 */
export function applyLiveIsoComposition(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  target: THREE.Vector3,
  bounds: THREE.Box3,
): void {
  const presentationScale = ISO_LIVE_PRESENTATION_SCALE;
  if (camera instanceof THREE.PerspectiveCamera) {
    camera.clearViewOffset();
    const offset = camera.position.clone().sub(target);
    camera.position.copy(target).addScaledVector(offset, 1 / presentationScale);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    // A lens shift keeps perspective, proportions and depth relationships intact. Its authored
    // lift is clamped to the measured headroom so tall/all-level scenes can never crop at the top.
    const maxProjectedY = Math.max(...boundsCorners(bounds).map((corner) => corner.project(camera).y));
    const safeShiftNdc = Math.max(0, CAMERA_FRAME_SAFE_NDC - maxProjectedY - 0.002);
    const lensShiftFraction = Math.min(0.125, safeShiftNdc / 2);
    const virtualHeight = 1000;
    const virtualWidth = Math.max(1, camera.aspect * virtualHeight);
    if (lensShiftFraction > 0.0001) {
      camera.setViewOffset(virtualWidth, virtualHeight, 0, virtualHeight * lensShiftFraction, virtualWidth, virtualHeight);
    }
  } else {
    camera.left /= presentationScale;
    camera.right /= presentationScale;
    camera.top /= presentationScale;
    camera.bottom /= presentationScale;
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    const screenUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion).normalize();
    const maxProjectedY = Math.max(...boundsCorners(bounds).map((corner) => corner.project(camera).y));
    const safeShiftNdc = Math.max(0, CAMERA_FRAME_SAFE_NDC - maxProjectedY - 0.002);
    const halfFrustumHeight = Math.max(0.001, (camera.top - camera.bottom) / (2 * Math.max(0.01, camera.zoom)));
    const editorialLift = Math.min(bounds.getSize(new THREE.Vector3()).length() * 0.15, safeShiftNdc * halfFrustumHeight);
    camera.position.addScaledVector(screenUp, -editorialLift);
    target.addScaledVector(screenUp, -editorialLift);
    camera.updateProjectionMatrix();
  }
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}

export type CameraBoundsFit = { target: THREE.Vector3; maxDistance: number };
export type CameraFramingAudit = Readonly<{
  containsBounds: boolean;
  safeContainsBounds: boolean;
  horizontalMarginNdc: number;
  verticalMarginNdc: number;
  projectedExtents: readonly [number, number, number, number];
}>;

type LiveCameraFramingRecord = Readonly<{
  audit: CameraFramingAudit;
  reason: string;
  userAdjusted: boolean;
}>;

/** Frustum audit for the actual live projection, including any lens shift or orthographic offset. */
export function inspectCameraBoundsFraming(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  bounds: THREE.Box3,
): CameraFramingAudit {
  if (bounds.isEmpty()) {
    return Object.freeze({
      containsBounds: false,
      safeContainsBounds: false,
      horizontalMarginNdc: Number.NEGATIVE_INFINITY,
      verticalMarginNdc: Number.NEGATIVE_INFINITY,
      projectedExtents: [-Infinity, Infinity, -Infinity, Infinity] as const,
    });
  }
  camera.updateMatrixWorld(true);
  const projected = boundsCorners(bounds).map((corner) => corner.project(camera));
  const finite = projected.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y) && Number.isFinite(point.z));
  const minX = Math.min(...projected.map((point) => point.x));
  const maxX = Math.max(...projected.map((point) => point.x));
  const minY = Math.min(...projected.map((point) => point.y));
  const maxY = Math.max(...projected.map((point) => point.y));
  const containsDepth = projected.every((point) => point.z >= -1.001 && point.z <= 1.001);
  const horizontalMarginNdc = Math.min(1 + minX, 1 - maxX);
  const verticalMarginNdc = Math.min(1 + minY, 1 - maxY);
  return Object.freeze({
    containsBounds: finite && containsDepth && horizontalMarginNdc >= -0.001 && verticalMarginNdc >= -0.001,
    safeContainsBounds: finite
      && containsDepth
      && minX >= -CAMERA_FRAME_SAFE_NDC
      && maxX <= CAMERA_FRAME_SAFE_NDC
      && minY >= -CAMERA_FRAME_SAFE_NDC
      && maxY <= CAMERA_FRAME_SAFE_NDC,
    horizontalMarginNdc,
    verticalMarginNdc,
    projectedExtents: [minX, maxX, minY, maxY] as const,
  });
}

/** Camera framing only: exact rotated authored fixture envelope, including support/FL base. */
export function measuredFixtureFocusBounds(fixture:Fixture,project:StoreProject,levels:Level[],fixtures:Fixture[],ceilings:Ceiling[]):THREE.Box3|null{
  const w=fixture.width,d=fixture.depth,h=fixture.height??FIXTURE_KINDS[fixture.kind].height;
  if(![w,d,h,fixture.x,fixture.y,fixture.rotation].every(Number.isFinite)||Math.min(w,d,h)<=0)return null;
  const base=levelWorldY(levels,fixture.levelId,fixturePlacementBaseElevation(fixture,fixtures,levelHeight(levels,fixture.levelId,project.ceilingHeight),ceilings));
  const center=new THREE.Vector3(toSceneX(fixture.x+w/2,project),base,toSceneZ(fixture.y+d/2,project));
  const matrix=new THREE.Matrix4().compose(center,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-fixture.rotation*Math.PI/180),new THREE.Vector3(1,1,1));
  const bounds=new THREE.Box3(new THREE.Vector3(-w/2,0,-d/2),new THREE.Vector3(w/2,h,d/2)).applyMatrix4(matrix);
  return bounds.expandByScalar(Math.max(.12,Math.max(w,d,h)*.15));
}

/** Snapshot the actual projection and pose without controls update or camera fit. */
export function selectedCameraViewFrame(camera:THREE.PerspectiveCamera|THREE.OrthographicCamera,target:THREE.Vector3,bounds:THREE.Box3,context:CameraViewFrame['context'],renderSerial:number,gestureActive:boolean):CameraViewFrame{
  camera.updateMatrixWorld(true);
  const xyz=boundsCorners(bounds).map(p=>p.project(camera));
  const extent=(axis:'x'|'y'|'z')=>[Math.min(...xyz.map(p=>p[axis])),Math.max(...xyz.map(p=>p[axis]))] as const;
  return {renderSerial,context,gestureActive,pose:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),target:target.toArray(),up:camera.up.toArray(),projectionMatrix:camera.projectionMatrix.toArray()},projectedExtents:[...extent('x'),...extent('y'),...extent('z')]};
}
/** Explicit operator action only. Recenter along the current optical axis, keeping up/projection type. */
export function fitSelectedBoundsCurrentAngle(camera:THREE.PerspectiveCamera|THREE.OrthographicCamera,target:THREE.Vector3,direction:THREE.Vector3,bounds:THREE.Box3):boolean{
  if(bounds.isEmpty()||!direction.lengthSq())return false;
  const candidate=camera.clone();
  const size=bounds.getSize(new THREE.Vector3());
  const distance= camera instanceof THREE.PerspectiveCamera?fitProjectedBoundsDistance(bounds,target,direction,camera,camera.aspect):Math.max(3,size.length()*2);
  candidate.position.copy(target).addScaledVector(direction,distance);
  if(candidate instanceof THREE.OrthographicCamera){
    const aspect=(candidate.right-candidate.left)/Math.max(.001,candidate.top-candidate.bottom);
    candidate.zoom=1;fitOrthographicBounds(candidate,bounds,target,direction,aspect);
  }
  candidate.lookAt(target);
  candidate.far=cameraLimitsForBounds(bounds,candidate.position).far;
  candidate.updateProjectionMatrix();
  for(let i=0;i<12&&!inspectCameraBoundsFraming(candidate,bounds).safeContainsBounds;i++){
    if(candidate instanceof THREE.PerspectiveCamera)candidate.position.copy(target).addScaledVector(direction,candidate.position.distanceTo(target)*1.2);
    else candidate.zoom/=1.2;
    candidate.far=cameraLimitsForBounds(bounds,candidate.position).far;candidate.updateProjectionMatrix();
  }
  if(!inspectCameraBoundsFraming(candidate,bounds).safeContainsBounds)return false;
  if(camera instanceof THREE.PerspectiveCamera&&candidate instanceof THREE.PerspectiveCamera)camera.copy(candidate);
  else if(camera instanceof THREE.OrthographicCamera&&candidate instanceof THREE.OrthographicCamera)camera.copy(candidate);
  else return false;
  return true;
}
type OverviewCameraPose=Readonly<{position:THREE.Vector3;quaternion:THREE.Quaternion;target:THREE.Vector3;zoom:number}>;
export function captureOverviewCameraPose(camera:THREE.PerspectiveCamera|THREE.OrthographicCamera,target:THREE.Vector3):OverviewCameraPose{
  return {position:camera.position.clone(),quaternion:camera.quaternion.clone(),target:target.clone(),zoom:camera.zoom};
}
/** Return true for admitted gesture; restore exact previous safe camera/target if clipping. */
export function enforceOverviewCameraPose(camera:THREE.PerspectiveCamera|THREE.OrthographicCamera,target:THREE.Vector3,bounds:THREE.Box3,previous:OverviewCameraPose):boolean{
  camera.lookAt(target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  if(inspectCameraBoundsFraming(camera,bounds).safeContainsBounds)return true;
  camera.position.copy(previous.position);camera.quaternion.copy(previous.quaternion);camera.zoom=previous.zoom;target.copy(previous.target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  return false;
}

function recordLiveCameraFraming(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  bounds: THREE.Box3,
  reason: string,
  userAdjusted: boolean,
): CameraFramingAudit {
  const audit = inspectCameraBoundsFraming(camera, bounds);
  camera.userData.floorplanCameraFraming = Object.freeze({ audit, reason, userAdjusted } satisfies LiveCameraFramingRecord);
  return audit;
}

function publishLiveCameraFraming(canvas: HTMLCanvasElement, camera: THREE.PerspectiveCamera | THREE.OrthographicCamera): void {
  const record = camera.userData.floorplanCameraFraming as LiveCameraFramingRecord | undefined;
  if (!record) return;
  canvas.dataset.cameraFramed = String(record.audit.containsBounds);
  canvas.dataset.cameraFrameSafe = String(record.audit.safeContainsBounds);
  canvas.dataset.cameraFrameHorizontalMarginNdc = record.audit.horizontalMarginNdc.toFixed(4);
  canvas.dataset.cameraFrameVerticalMarginNdc = record.audit.verticalMarginNdc.toFixed(4);
  canvas.dataset.cameraFrameReason = record.reason;
  if(record.reason!=='selected-fixture-fit'){delete canvas.dataset.selectionFitFixtureId;delete canvas.dataset.selectionFitContainsBounds;delete canvas.dataset.selectionFitDirection;}
  canvas.dataset.cameraUserAdjusted = String(record.userAdjusted);
}

/** Reassert live viewport telemetry after a temporary export camera has rendered into the shared canvas. */
export function restoreLiveCameraFramingTelemetry(
  canvas: HTMLCanvasElement,
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  bounds: THREE.Box3,
  userAdjusted: boolean,
): CameraFramingAudit {
  const audit = recordLiveCameraFraming(camera, bounds, 'capture-restored', userAdjusted);
  publishLiveCameraFraming(canvas, camera);
  return audit;
}

/** Authored 2D rotation maps local −Z to the visible fixture front. Camera-only. */
export function fixtureFrontFocusDirection(rotation:number):THREE.Vector3{
  return new THREE.Vector3(0,.035,-1).applyAxisAngle(new THREE.Vector3(0,1,0),-rotation*Math.PI/180).normalize();
}

export function fitCameraForBounds(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  project: StoreProject,
  preset: CameraPreset,
  contentBounds?: THREE.Box3,
  aspectOverride?: number,
  directionOverride?: THREE.Vector3,
): CameraBoundsFit {
  const extent = Math.max(project.frontage, project.depth);
  const floorElevation = project.floorElevation ?? 0;
  const aspect = aspectOverride ?? (camera instanceof THREE.PerspectiveCamera
    ? Math.max(0.1, camera.aspect)
    : Math.max(0.1, (camera.right - camera.left) / Math.max(0.001, camera.top - camera.bottom)));
  // `fitCameraForBounds` is also used outside `setCamera` (projection transitions/captures).
  // Never let the previous preset's editorial lens shift leak into a new bounds calculation.
  if (camera instanceof THREE.PerspectiveCamera) camera.clearViewOffset();
  configureCameraProjection(camera, project, preset, aspect);
  camera.up.set(0, 1, 0);
  const target = new THREE.Vector3();
  const bounds = contentBounds && !contentBounds.isEmpty() ? contentBounds.clone() : projectPresentationBounds(project);
  if (preset === 'walk') {
    const eyeHeight = floorElevation + Math.min(1.68, Math.max(1.52, project.ceilingHeight * 0.55));
    // Back a real camera away from the nearest furniture instead of masking edge clipping with an
    // ultra-wide lens. The front shell is handled by the same directional cutaway used by the hero
    // view, so this remains an interior walkthrough rather than an exterior storefront shot.
    const setback = THREE.MathUtils.clamp(project.depth * 0.035, 0.38, 0.52);
    const startZ = project.depth / 2 + setback;
    const startX = -Math.min(0.3, project.frontage * 0.03);
    const lookDistance = THREE.MathUtils.clamp(project.depth * 0.29, 3.4, 4.1);
    const lookDown = THREE.MathUtils.clamp(project.ceilingHeight * 0.3, 0.76, 0.9);
    camera.position.set(startX, eyeHeight, startZ);
    target.set(startX, eyeHeight - lookDown, startZ - lookDistance);
  } else {
    const size = bounds.getSize(new THREE.Vector3());
    const center = bounds.getCenter(new THREE.Vector3());
    const direction = directionOverride?.clone() ?? (preset === 'top'
      ? new THREE.Vector3(0, 1, 0.00001)
      : preset === 'front'
        ? new THREE.Vector3(0, 0.035, 1)
        : new THREE.Vector3(1.18, 0.68, 0.96));
    direction.normalize();
    if (preset === 'top') camera.up.set(0, 0, -1);
    if (preset === 'iso') center.y -= size.y * 0.07;
    if (preset === 'front') center.y += size.y * 0.025;
    target.copy(center);
    const distance = camera instanceof THREE.PerspectiveCamera
      ? fitProjectedBoundsDistance(bounds, center, direction, camera, aspect)
      : Math.max(extent * 1.25, size.length() * 1.1 + 2);
    if (camera instanceof THREE.OrthographicCamera) fitOrthographicBounds(camera, bounds, center, direction, aspect);
    camera.position.copy(center).addScaledVector(direction, distance);
  }
  camera.lookAt(target);
  const limits = cameraLimitsForBounds(bounds, camera.position);
  camera.far = limits.far;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return { target, maxDistance: limits.maxDistance };
}

export function createProjectionCameraForBounds(
  current: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  projection: ViewSettings['projection'],
  aspect: number,
  project: StoreProject,
  preset: CameraPreset,
  bounds: THREE.Box3,
): { camera: THREE.PerspectiveCamera | THREE.OrthographicCamera; fit: CameraBoundsFit } {
  const safeAspect = Math.max(0.1, aspect);
  const wantsOrtho = projection === 'orthographic';
  const sameProjection = wantsOrtho === (current instanceof THREE.OrthographicCamera);
  const camera = sameProjection
    ? current
    : wantsOrtho
      ? new THREE.OrthographicCamera(-1 * safeAspect, 1 * safeAspect, 1, -1, current.near, current.far)
      : new THREE.PerspectiveCamera(42, safeAspect, current.near, current.far);
  if (!sameProjection) {
    camera.position.copy(current.position);
    camera.quaternion.copy(current.quaternion);
    camera.up.copy(current.up);
  }
  const fit = fitCameraForBounds(camera, project, preset, bounds, safeAspect);
  return { camera, fit };
}

export function cameraLimitsForBounds(bounds: THREE.Box3, cameraPosition: THREE.Vector3): { far: number; maxDistance: number } {
  if (bounds.isEmpty()) return { far: 520, maxDistance: 60 };
  const size = bounds.getSize(new THREE.Vector3());
  const diagonal = Math.max(1, size.length());
  const center = bounds.getCenter(new THREE.Vector3());
  const furthestCorner = Math.max(...boundsCorners(bounds).map((corner) => corner.distanceTo(cameraPosition)));
  const orbitDistance = cameraPosition.distanceTo(center);
  return {
    far: Math.max(520, furthestCorner * 1.32 + diagonal * 0.08 + 8),
    maxDistance: Math.max(60, diagonal * 3, orbitDistance * 2.2),
  };
}

function configureCameraRangeForBounds(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  controls: OrbitControls,
  bounds: THREE.Box3,
): void {
  const limits = cameraLimitsForBounds(bounds, camera.position);
  camera.far = limits.far;
  controls.maxDistance = limits.maxDistance;
  camera.updateProjectionMatrix();
}

function configureControlsForPreset(controls: OrbitControls, preset: CameraPreset): void {
  controls.enableDamping = true;
  controls.enableZoom = true;
  controls.enableRotate = preset !== 'top';
  controls.enablePan = preset !== 'walk';
  controls.minDistance = preset === 'walk' ? 0.35 : 1.2;
  controls.minPolarAngle = preset === 'walk' ? 0.24 : 0.04;
  controls.maxPolarAngle = preset === 'walk' ? Math.PI * 0.72 : Math.PI / 2.02;
}

function configureCameraProjection(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  project: StoreProject,
  preset: CameraPreset,
  aspect: number,
): void {
  const extent = Math.max(project.frontage, project.depth, project.ceilingHeight);
  camera.near = preset === 'walk' ? 0.035 : 0.08;
  camera.far = Math.max(camera.far, 520, extent * 24);
  if (camera instanceof THREE.PerspectiveCamera) {
    camera.aspect = Math.max(0.1, aspect);
    camera.fov = preset === 'walk' ? WALK_CAMERA_VERTICAL_FOV : preset === 'front' ? 38 : 42;
  } else {
    configureOrthographicFrustum(camera, project, preset, aspect);
  }
  camera.updateProjectionMatrix();
}

function configureCameraProjectionPreservingFraming(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  project: StoreProject,
  preset: CameraPreset,
  aspect: number,
): void {
  const safeAspect = Math.max(0.1, aspect);
  const extent = Math.max(project.frontage, project.depth, project.ceilingHeight);
  camera.near = preset === 'walk' ? 0.035 : 0.08;
  camera.far = Math.max(camera.far, 520, extent * 24);
  if (camera instanceof THREE.PerspectiveCamera) {
    camera.aspect = safeAspect;
    camera.fov = preset === 'walk' ? WALK_CAMERA_VERTICAL_FOV : preset === 'front' ? 38 : 42;
  } else {
    const centerX = (camera.left + camera.right) / 2;
    const centerY = (camera.top + camera.bottom) / 2;
    const halfHeight = Math.max(0.001, Math.abs(camera.top - camera.bottom) / 2);
    camera.left = centerX - halfHeight * safeAspect;
    camera.right = centerX + halfHeight * safeAspect;
    camera.top = centerY + halfHeight;
    camera.bottom = centerY - halfHeight;
  }
  camera.updateProjectionMatrix();
}

function configureOrthographicFrustum(
  camera: THREE.OrthographicCamera,
  project: StoreProject,
  preset: CameraPreset,
  aspect: number,
): void {
  const safeAspect = Math.max(0.1, aspect);
  let contentWidth = project.frontage;
  let contentHeight = project.depth;
  if (preset === 'front') {
    contentHeight = Math.max(project.ceilingHeight, 2.4);
  } else if (preset === 'iso') {
    const diagonal = Math.hypot(project.frontage, project.depth);
    contentWidth = diagonal;
    contentHeight = Math.max(project.ceilingHeight + diagonal * 0.46, diagonal * 0.72);
  }
  const halfHeight = Math.max(contentHeight / 2, contentWidth / (2 * safeAspect)) * 1.14;
  camera.left = -halfHeight * safeAspect;
  camera.right = halfHeight * safeAspect;
  camera.top = halfHeight;
  camera.bottom = -halfHeight;
}

function projectPresentationBounds(project: StoreProject): THREE.Box3 {
  const floorElevation = project.floorElevation ?? 0;
  const padding = Math.max(0.18, Math.min(0.7, Math.max(project.frontage, project.depth) * 0.018));
  return new THREE.Box3(
    new THREE.Vector3(-project.frontage / 2 - padding, floorElevation - 0.08, -project.depth / 2 - padding),
    new THREE.Vector3(project.frontage / 2 + padding, floorElevation + Math.max(2.4, project.ceilingHeight) + 0.12, project.depth / 2 + padding),
  );
}

export function collectRenderableBounds(root: THREE.Object3D | null, project: StoreProject): THREE.Box3 {
  if (!root) return projectPresentationBounds(project);
  root.updateWorldMatrix(true, true);
  const bounds = new THREE.Box3();
  const visit = (object: THREE.Object3D, ancestorsVisible: boolean) => {
    const visible = ancestorsVisible && object.visible;
    if (!visible || object.userData.exportExcluded || object.userData.shadowOnly) return;
    if (object instanceof THREE.InstancedMesh) {
      const geometry = object.geometry;
      if (geometry?.attributes.position) {
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        if (geometry.boundingBox) {
          const instanceMatrix = new THREE.Matrix4();
          const worldMatrix = new THREE.Matrix4();
          for (let index = 0; index < object.count; index += 1) {
            object.getMatrixAt(index, instanceMatrix);
            if (Math.abs(instanceMatrix.determinant()) < 1e-12) continue;
            worldMatrix.multiplyMatrices(object.matrixWorld, instanceMatrix);
            bounds.union(geometry.boundingBox.clone().applyMatrix4(worldMatrix));
          }
        }
      }
    } else if (object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.LineSegments) {
      const geometry = object.geometry;
      if (geometry?.attributes.position) {
        if (!geometry.boundingBox) geometry.computeBoundingBox();
        if (geometry.boundingBox) bounds.union(geometry.boundingBox.clone().applyMatrix4(object.matrixWorld));
      }
    }
    object.children.forEach((child) => visit(child, visible));
  };
  visit(root, true);
  if (bounds.isEmpty()) return projectPresentationBounds(project);
  const padding = Math.max(0.14, Math.min(0.55, Math.max(project.frontage, project.depth) * 0.014));
  bounds.expandByVector(new THREE.Vector3(padding, 0.1, padding));
  return bounds;
}

export type ModelRenderState = {
  visibleRenderableCount: number;
  visibleRenderableProfile: Readonly<Record<string, number>>;
  visibleTriangleProfile: Readonly<Record<string, number>>;
  bounds: THREE.Box3;
  cameraContainsBounds: boolean;
};

type RenderableProfileCategory = 'facade' | 'fixtures' | 'vertical' | 'shell' | 'openings' | 'spaces'
  | 'obstacles' | 'visualization' | 'other';

function renderableProfileCategory(
  object: THREE.Object3D,
  inherited: RenderableProfileCategory,
): RenderableProfileCategory {
  const name = object.name;
  if (object.userData.facadeDesign || object.userData.facadeAssemblyBatch || name.startsWith('Facade_')) return 'facade';
  if (object.userData.verticalCirculation || name.startsWith('Vertical_') || name.startsWith('Stair_') || name.startsWith('Elevator_')) return 'vertical';
  if (object.userData.fastFixtureBatch || object.userData.fixtureId || object.userData.selectableType === 'fixture' || name.startsWith('Fixture_')) return 'fixtures';
  if (object.userData.visualizationOnly || object.userData.presentationSurface || name.startsWith('Architectural_Visual')) return 'visualization';
  if (object.userData.exteriorShellSolid || object.userData.footprintBoundary || name.startsWith('Shell_') || name.startsWith('Wall_')) return 'shell';
  if (object.userData.exteriorOpeningPlan || object.userData.openingId || name.startsWith('Opening_') || name.startsWith('Door_') || name.startsWith('Window_')) return 'openings';
  if (object.userData.zoneId || object.userData.spaceVolume || name.startsWith('Zone_') || name.startsWith('Floor_')) return 'spaces';
  if (object.userData.obstacleId || name.startsWith('Obstacle_')) return 'obstacles';
  return inherited;
}

/** Renderer-independent preflight used by both the live viewport and deterministic capture. */
export function inspectModelRenderState(
  root: THREE.Object3D | null,
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  project: StoreProject,
): ModelRenderState {
  let visibleRenderableCount = 0;
  const visibleRenderableProfile: Record<RenderableProfileCategory, number> = {
    facade: 0,
    fixtures: 0,
    vertical: 0,
    shell: 0,
    openings: 0,
    spaces: 0,
    obstacles: 0,
    visualization: 0,
    other: 0,
  };
  const visibleTriangleProfile: Record<RenderableProfileCategory, number> = {
    facade: 0,
    fixtures: 0,
    vertical: 0,
    shell: 0,
    openings: 0,
    spaces: 0,
    obstacles: 0,
    visualization: 0,
    other: 0,
  };
  if (root) {
    root.updateWorldMatrix(true, true);
    const visit = (object: THREE.Object3D, ancestorsVisible: boolean, inheritedCategory: RenderableProfileCategory) => {
      const visible = ancestorsVisible && object.visible;
      if (!visible || object.userData.exportExcluded || object.userData.shadowOnly) return;
      const category = renderableProfileCategory(object, inheritedCategory);
      const renderable = object as THREE.Object3D & {
        geometry?: THREE.BufferGeometry;
        material?: THREE.Material | THREE.Material[];
      };
      const materials = renderable.material
        ? Array.isArray(renderable.material) ? renderable.material : [renderable.material]
        : [];
      const hasVisibleMaterial = materials.some((material) => material.visible && material.opacity > 0 && material.colorWrite);
      const hasGeometry = Boolean(renderable.geometry?.attributes.position?.count);
      let hasVisibleInstance = true;
      if (object instanceof THREE.InstancedMesh) {
        hasVisibleInstance = false;
        const matrix = new THREE.Matrix4();
        for (let index = 0; index < object.count && !hasVisibleInstance; index += 1) {
          object.getMatrixAt(index, matrix);
          hasVisibleInstance = Math.abs(matrix.determinant()) >= 1e-12;
        }
      }
      if (object.layers.test(camera.layers) && hasGeometry && hasVisibleMaterial && hasVisibleInstance) {
        visibleRenderableCount += 1;
        visibleRenderableProfile[category] += 1;
        const geometry = renderable.geometry!;
        const triangleCount = Math.floor((geometry.index?.count ?? geometry.attributes.position.count) / 3);
        const instanceCount = object instanceof THREE.InstancedMesh ? object.count : 1;
        visibleTriangleProfile[category] += triangleCount * instanceCount;
      }
      object.children.forEach((child) => visit(child, visible, category));
    };
    visit(root, true, 'other');
  }
  const bounds = collectRenderableBounds(root, project);
  camera.updateMatrixWorld(true);
  const cameraContainsBounds = visibleRenderableCount > 0 && boundsCorners(bounds).every((corner) => {
    const projected = corner.clone().project(camera);
    return projected.x >= -1.001 && projected.x <= 1.001
      && projected.y >= -1.001 && projected.y <= 1.001
      && projected.z >= -1.001 && projected.z <= 1.001;
  });
  return {
    visibleRenderableCount,
    visibleRenderableProfile: Object.freeze({ ...visibleRenderableProfile }),
    visibleTriangleProfile: Object.freeze({ ...visibleTriangleProfile }),
    bounds,
    cameraContainsBounds,
  };
}

function boundsCorners(bounds: THREE.Box3): THREE.Vector3[] {
  const { min, max } = bounds;
  return [
    new THREE.Vector3(min.x, min.y, min.z), new THREE.Vector3(max.x, min.y, min.z),
    new THREE.Vector3(min.x, max.y, min.z), new THREE.Vector3(max.x, max.y, min.z),
    new THREE.Vector3(min.x, min.y, max.z), new THREE.Vector3(max.x, min.y, max.z),
    new THREE.Vector3(min.x, max.y, max.z), new THREE.Vector3(max.x, max.y, max.z),
  ];
}

function cameraBasis(direction: THREE.Vector3, cameraUp: THREE.Vector3): { right: THREE.Vector3; up: THREE.Vector3 } {
  const forward = direction.clone().negate();
  const right = new THREE.Vector3().crossVectors(forward, cameraUp).normalize();
  const up = new THREE.Vector3().crossVectors(right, forward).normalize();
  return { right, up };
}

function fitProjectedBoundsDistance(
  bounds: THREE.Box3,
  target: THREE.Vector3,
  direction: THREE.Vector3,
  camera: THREE.PerspectiveCamera,
  aspect: number,
): number {
  const verticalFov = THREE.MathUtils.degToRad(camera.fov);
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * Math.max(0.1, aspect));
  const verticalTangent = Math.tan(verticalFov / 2) * CAMERA_FRAME_FIT_SCALE;
  const horizontalTangent = Math.tan(horizontalFov / 2) * CAMERA_FRAME_FIT_SCALE;
  const { right, up } = cameraBasis(direction, camera.up);
  let requiredDistance = 0.5;
  boundsCorners(bounds).forEach((point) => {
    const relative = point.sub(target);
    const forwardOffset = relative.dot(direction);
    requiredDistance = Math.max(
      requiredDistance,
      forwardOffset + Math.abs(relative.dot(right)) / Math.max(0.01, horizontalTangent),
      forwardOffset + Math.abs(relative.dot(up)) / Math.max(0.01, verticalTangent),
    );
  });
  return requiredDistance + Math.max(0.1, bounds.getSize(new THREE.Vector3()).length() * 0.006);
}

function fitOrthographicBounds(
  camera: THREE.OrthographicCamera,
  bounds: THREE.Box3,
  target: THREE.Vector3,
  direction: THREE.Vector3,
  aspect: number,
): void {
  const { right, up } = cameraBasis(direction, camera.up);
  let halfWidth = 0.5;
  let halfHeight = 0.5;
  boundsCorners(bounds).forEach((point) => {
    const relative = point.sub(target);
    halfWidth = Math.max(halfWidth, Math.abs(relative.dot(right)) / CAMERA_FRAME_FIT_SCALE);
    halfHeight = Math.max(halfHeight, Math.abs(relative.dot(up)) / CAMERA_FRAME_FIT_SCALE);
  });
  halfHeight = Math.max(halfHeight, halfWidth / Math.max(0.1, aspect));
  camera.left = -halfHeight * aspect;
  camera.right = halfHeight * aspect;
  camera.top = halfHeight;
  camera.bottom = -halfHeight;
  camera.updateProjectionMatrix();
}

export function createLightingRig(project: StoreProject, maxTextureSize: number, policy?: RenderingPolicy): THREE.Group {
  const root = new THREE.Group();
  root.name = 'Architectural_LightingRig';
  const hemisphere = new THREE.HemisphereLight('#b9c8d2', '#3b3936', THREE_VISUAL_PROFILE.hemisphereIntensity);
  hemisphere.name = 'Lighting_Hemisphere';
  root.add(hemisphere);

  const sunTarget = new THREE.Object3D();
  sunTarget.name = 'Lighting_SunTarget';
  root.add(sunTarget);
  const sun = new THREE.DirectionalLight('#fff4e8', THREE_VISUAL_PROFILE.sunIntensity);
  sun.name = 'Lighting_Sun';
  sun.castShadow = true;
  sun.target = sunTarget;
  sun.shadow.bias = -0.0001;
  sun.shadow.normalBias = 0.012;
  sun.shadow.radius = 4.4;
  sun.shadow.intensity = 0.64;
  sun.shadow.blurSamples = 12;
  root.add(sun);

  const fillTarget = new THREE.Object3D();
  fillTarget.name = 'Lighting_FillTarget';
  root.add(fillTarget);
  const fill = new THREE.DirectionalLight('#b9cfda', THREE_VISUAL_PROFILE.fillIntensity);
  fill.name = 'Lighting_Fill';
  fill.target = fillTarget;
  root.add(fill);

  // No RectAreaLights: their LTC evaluation is compiled into every lit shader and doubled the cold
  // presentation compile (~4.7 s -> ~2.1 s on an Intel UHD 620-class GPU). Interior warmth comes
  // from the environment's warm lobe, emissive practicals and the hemisphere term instead.
  updateLightingRig(
    root,
    project,
    policy?.features.shellShadows ?? true,
    policy ? Math.min(maxTextureSize, Math.max(1, policy.budgets.shadowMapSize)) : maxTextureSize,
    policy?.effectiveViewSettings.template ?? 'presentation',
  );
  return root;
}

export function disposeLightingRigResources(root: THREE.Object3D): void {
  root.traverse((object) => {
    if (!(object instanceof THREE.DirectionalLight || object instanceof THREE.SpotLight || object instanceof THREE.PointLight)) return;
    if (object.shadow.map) {
      object.shadow.map.dispose();
      object.shadow.map = null;
    }
  });
}

export function updateLightingRig(
  root: THREE.Group,
  project: StoreProject,
  showShadows: boolean,
  maxTextureSize = 4096,
  template: ViewSettings['template'] = 'presentation',
  visibleBounds?: THREE.Box3,
): void {
  const bounds = visibleBounds && !visibleBounds.isEmpty() ? visibleBounds.clone() : projectPresentationBounds(project);
  const boundsCenter = bounds.getCenter(new THREE.Vector3());
  const boundsSize = bounds.getSize(new THREE.Vector3());
  const extent = Math.max(project.frontage, project.depth, boundsSize.x, boundsSize.z);
  const floorElevation = project.floorElevation ?? 0;
  const activeTarget = new THREE.Vector3(
    boundsCenter.x,
    floorElevation + Math.min(Math.max(0.4, project.ceilingHeight * 0.18), Math.max(0.4, project.ceilingHeight - 0.2)),
    boundsCenter.z,
  );
  const visibleRadius = Math.max(1, ...boundsCorners(bounds).map((corner) => corner.distanceTo(activeTarget)));
  const beautyView = template === 'presentation' || template === 'walkthrough';
  const hemisphere = root.getObjectByName('Lighting_Hemisphere') as THREE.HemisphereLight | undefined;
  // Retain the directional key; give work-mode shaded surfaces a bounded fill floor.
  if (hemisphere) hemisphere.intensity = beautyView ? THREE_VISUAL_PROFILE.hemisphereIntensity : 0.44;
  const sun = root.getObjectByName('Lighting_Sun') as THREE.DirectionalLight | undefined;
  const sunTarget = root.getObjectByName('Lighting_SunTarget');
  if (sun && sunTarget) {
    sun.intensity = beautyView ? THREE_VISUAL_PROFILE.sunIntensity : 1.68;
    const lightDistance = Math.max(14, visibleRadius * 1.5 + extent * 0.45);
    // Front-left key at ~38°: lights the street facade (+z), shades the +x flank and throws the
    // building shadow across ground the default +x/+z hero camera actually sees.
    const lightDirection = ARCHITECTURAL_SUN_DIRECTION.clone();
    sun.position.copy(activeTarget).addScaledVector(lightDirection, lightDistance);
    sunTarget.position.copy(activeTarget);
    sunTarget.updateMatrixWorld(true);
    sun.castShadow = showShadows;
    if (!showShadows) {
      if (sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
      // A 1x1 descriptor keeps edit mode from reserving a presentation-size target.
      sun.shadow.mapSize.set(1, 1);
    } else {
      const shadowExtent = visibleRadius * 1.08 + 2.5;
      const shadowCamera = sun.shadow.camera;
      shadowCamera.left = -shadowExtent;
      shadowCamera.right = shadowExtent;
      shadowCamera.top = shadowExtent;
      shadowCamera.bottom = -shadowExtent;
      shadowCamera.near = 0.5;
      shadowCamera.far = Math.max(40, lightDistance + visibleRadius * 1.25 + 5);
      shadowCamera.updateProjectionMatrix();
      const shadowDiameter = shadowExtent * 2;
      const requestedResolution = THREE.MathUtils.ceilPowerOfTwo(shadowDiameter / 0.02);
      const shadowResolution = Math.min(Math.max(1024, requestedResolution), Math.min(4096, Math.max(1024, maxTextureSize)));
      const texelSize = shadowDiameter / shadowResolution;
      sun.shadow.normalBias = THREE.MathUtils.clamp(texelSize * 0.28, 0.003, 0.012);
      sun.shadow.radius = THREE.MathUtils.clamp(4.2 + texelSize * 12, 4.2, 5.2);
      sun.shadow.intensity = beautyView ? THREE_VISUAL_PROFILE.presentationShadowIntensity : 0.64;
      sun.shadow.blurSamples = 12;
      if ((sun.shadow.mapSize.x !== shadowResolution || sun.shadow.mapSize.y !== shadowResolution) && sun.shadow.map) {
        sun.shadow.map.dispose();
        sun.shadow.map = null;
      }
      sun.shadow.mapSize.set(shadowResolution, shadowResolution);
    }
  }
  const fill = root.getObjectByName('Lighting_Fill') as THREE.DirectionalLight | undefined;
  const fillTarget = root.getObjectByName('Lighting_FillTarget');
  if (fill) {
    fill.intensity = beautyView ? THREE_VISUAL_PROFILE.fillIntensity : 0.34;
    fill.position.set(activeTarget.x - extent * 0.72 - 4, activeTarget.y + extent * 0.46 + 6, activeTarget.z - extent * 0.58 - 4);
    if (fillTarget) {
      fillTarget.position.copy(activeTarget);
      fillTarget.updateMatrixWorld(true);
    }
  }
}

export function createAtmosphereDome(): THREE.Mesh {
  const lower = architecturalAtmosphereLowerColor();
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vDirection = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDirection;
      void main() {
        vec3 ground = vec3(${lower.r.toFixed(6)}, ${lower.g.toFixed(6)}, ${lower.b.toFixed(6)});
        // Dusk studio sky: a lifted horizon band separates the site plate from the sky.
        vec3 horizon = mix(ground, vec3(0.30, 0.31, 0.32), 0.55);
        vec3 zenith = vec3(0.045, 0.066, 0.094);
        float upper = smoothstep(0.02, 0.62, vDirection.y);
        // Below the horizon the dome equals the fog colour so fogged ground meets it seamlessly.
        float lowerBlend = smoothstep(-0.01, 0.09, vDirection.y);
        vec3 lowerColor = mix(ground, horizon, lowerBlend);
        vec3 atmosphere = mix(lowerColor, zenith, upper);
        float warmth = pow(max(0.0, 1.0 - abs(vDirection.y - 0.12) * 4.5), 4.0) * smoothstep(0.0, 0.18, vDirection.y);
        atmosphere += vec3(0.06, 0.032, 0.012) * warmth;
        gl_FragColor = vec4(atmosphere, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(220, 32, 18), material);
  dome.name = 'Atmosphere_Dome';
  dome.renderOrder = -1000;
  dome.frustumCulled = false;
  return dome;
}

function markShellCutaway<T extends THREE.Object3D>(object: T, normal?: [number, number]): T {
  object.userData = {
    ...object.userData,
    shellCutaway: true,
    cutawayNormal: normal,
    cutawayBaseCastShadow: object.castShadow,
  };
  prepareCutawayMaterials(object);
  return object;
}

function markCeilingCutaway<T extends THREE.Object3D>(object: T): T {
  object.userData = { ...object.userData, ceilingCutaway: true, cutawayBaseCastShadow: object.castShadow };
  prepareCutawayMaterials(object);
  return object;
}

function prepareCutawayMaterials(object: THREE.Object3D): void {
  if (!(object instanceof THREE.Mesh)) return;
  const sourceMaterials = Array.isArray(object.material) ? object.material : [object.material];
  const clonedMaterials = sourceMaterials.map((source) => {
    const material = source.clone();
    material.userData = {
      ...material.userData,
      cutawayBaseOpacity: source.opacity,
      cutawayBaseDepthWrite: source.depthWrite,
      cutawayBaseTransparent: source.transparent,
      cutawayBaseAlphaHash: source.alphaHash,
    };
    return material;
  });
  object.material = Array.isArray(object.material) ? clonedMaterials : clonedMaterials[0];
}

const frontFacadeCutawayBaseVisibility=new WeakMap<THREE.Object3D,boolean>();

function collectCutawayTargets(root: THREE.Object3D): CutawayTarget[] {
  const objects: THREE.Object3D[] = [];
  const sectionTraces = new Map<string, THREE.Object3D>();
  root.traverse((object) => {
    if (object.userData.shellCutaway || object.userData.ceilingCutaway || object.userData.frontFacadeCutaway || object.userData.sideFacadeCutaway) objects.push(object);
    const sourceUuid = object.userData.cutawaySourceUuid;
    if (typeof sourceUuid === 'string') sectionTraces.set(sourceUuid, object);
  });
  return objects.map((object) => ({ object, sectionTrace: sectionTraces.get(object.uuid) }));
}

export function updateArchitecturalCutaway(
  targets: CutawayTarget[],
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  preset: CameraPreset,
  target = new THREE.Vector3(),
  frontWallOnly: boolean|'front'|'right'|'left'|'front-right'|null = false,
): void {
  const explicitSide=preset==='walk'?null:frontWallOnly===true?'front':frontWallOnly||null;
  const selectedFace=(face:unknown)=>explicitSide===face||(explicitSide==='front-right'&&(face==='front'||face==='right'));
  const showAll = preset === 'top';
  const cameraDirection = new THREE.Vector2(camera.position.x - target.x, camera.position.z - target.z);
  if (cameraDirection.lengthSq() > 0.0001) cameraDirection.normalize();
  const worldPosition = new THREE.Vector3();
  targets.forEach(({ object, sectionTrace }) => {
    const facadeSide=object.userData.frontFacadeCutaway?'front':object.userData.sideFacadeCutaway;
    if(facadeSide){
      if(selectedFace(facadeSide)){if(!frontFacadeCutawayBaseVisibility.has(object))frontFacadeCutawayBaseVisibility.set(object,object.visible);object.visible=false;}
      else if(frontFacadeCutawayBaseVisibility.has(object)){object.visible=frontFacadeCutawayBaseVisibility.get(object)!;frontFacadeCutawayBaseVisibility.delete(object);}
      return;
    }
    if (object.userData.ceilingCutaway) {
      const ceilingVisible = preset === 'walk' || preset === 'front';
      setCutawayOpacity(object, ceilingVisible ? 1 : 0, sectionTrace);
      return;
    }
    if(explicitSide){
      // Explicit cardinal face only. Never guess an unmarked or oblique wall from its centroid.
      const normal=object.userData.cutawayNormal as [number,number]|undefined;
      const face=normal&&(Math.abs(normal[0])<=.001&&normal[1]>.999?'front':Math.abs(normal[1])<=.001&&normal[0]>.999?'right':Math.abs(normal[1])<=.001&&normal[0]<-.999?'left':null);
      setCutawayOpacity(object,selectedFace(face)?0:1,sectionTrace);return;
    }
    if (showAll || cameraDirection.lengthSq() < 0.0001) {
      setCutawayOpacity(object, 1, sectionTrace);
      return;
    }
    const storedNormal = object.userData.cutawayNormal as [number, number] | undefined;
    object.getWorldPosition(worldPosition);
    const wallDirection = storedNormal
      ? new THREE.Vector2(storedNormal[0], storedNormal[1])
      : new THREE.Vector2(worldPosition.x, worldPosition.z);
    if (wallDirection.lengthSq() < 0.0001) {
      setCutawayOpacity(object, 1, sectionTrace);
      return;
    }
    wallDirection.normalize();
    const facing = wallDirection.dot(cameraDirection);
    const fade = 1 - THREE.MathUtils.smoothstep(facing, 0.04, 0.52);
    setCutawayOpacity(object, fade, sectionTrace);
  });
}

function setCutawayOpacity(object: THREE.Object3D, fade: number, sectionTrace?: THREE.Object3D): void {
  const clamped = THREE.MathUtils.clamp(fade, 0, 1);
  object.visible = clamped > 0.015;
  const baseCastShadow = Boolean(object.userData.cutawayBaseCastShadow ?? object.castShadow);
  object.castShadow = cutawayCastShadowForFade(baseCastShadow, clamped);
  if (sectionTrace) sectionTrace.visible = clamped < 0.22;
  if (!(object instanceof THREE.Mesh)) return;
  const materials = Array.isArray(object.material) ? object.material : [object.material];
  materials.forEach((material) => {
    const baseOpacity = Number(material.userData.cutawayBaseOpacity ?? 1);
    const baseDepthWrite = Boolean(material.userData.cutawayBaseDepthWrite ?? true);
    const baseTransparent = Boolean(material.userData.cutawayBaseTransparent ?? false);
    const baseAlphaHash = Boolean(material.userData.cutawayBaseAlphaHash ?? false);
    const hashedFade = !baseTransparent && clamped > 0.015 && clamped < 0.985;
    const nextAlphaHash = baseAlphaHash || hashedFade;
    if (material.transparent !== baseTransparent || material.alphaHash !== nextAlphaHash) {
      material.transparent = baseTransparent;
      material.alphaHash = nextAlphaHash;
      material.needsUpdate = true;
    }
    material.opacity = baseOpacity * clamped;
    material.depthWrite = baseDepthWrite && (!baseTransparent || clamped > 0.985);
  });
}

/** A fading cutaway wall must not keep casting a visually opaque exterior shadow. */
export function cutawayCastShadowForFade(baseCastShadow: boolean, fade: number): boolean {
  const clamped = THREE.MathUtils.clamp(Number.isFinite(fade) ? fade : 0, 0, 1);
  return baseCastShadow && clamped >= 0.985;
}

function setContactShadowVisibility(root: THREE.Object3D, visible: boolean): void {
  root.traverse((object) => {
    if (object.name.startsWith('Fixture_ContactShadow')) object.visible = visible;
  });
}

function setShellShadowCasterVisibility(root: THREE.Object3D, visible: boolean): void {
  root.traverse((object) => {
    if (object.userData.shadowOnly) object.visible = visible;
  });
}

export function applyLevelPresentation(
  modelRoot: THREE.Group,
  helperRoot: THREE.Group,
  activeLevelId: string,
  mode: LevelDisplayMode,
  state: LevelPresentationState,
  force = false,
): void {
  const rootsChanged = synchronizeLevelPresentationRoots(modelRoot, helperRoot, state);
  if (!force && !rootsChanged && state.activeLevelId === activeLevelId && state.mode === mode) return;
  const elevations = new Map<string, number>();
  state.roots.forEach((record) => {
    if (!elevations.has(record.levelId)) elevations.set(record.levelId, record.elevation);
  });
  const activeElevation = elevations.get(activeLevelId) ?? 0;
  state.roots.forEach((rootRecord) => {
    const isActive = rootRecord.levelId === activeLevelId;
    rootRecord.root.visible = rootRecord.baseVisible && isLevelVisible(mode, isActive);
    const ghosted = mode === 'ghost' && !isActive;
    const delta = rootRecord.elevation - activeElevation;
    const distanceBucket = Math.min(4, Math.max(1, Math.round(Math.abs(delta) / 2.8)));
    rootRecord.objects.forEach((record) => {
      const renderable = record.object as THREE.Object3D & { material?: THREE.Material | THREE.Material[] };
      if (record.baseVisible !== undefined && ghosted) {
        if (record.baseMaterial) renderable.material = record.baseMaterial;
        record.object.visible = false;
        record.object.castShadow = false;
        record.object.receiveShadow = false;
        record.object.renderOrder = record.baseRenderOrder;
        return;
      }
      // Ghost floors are spatial context, not miniature beauty renders. Keep their slabs,
      // partitions, openings and vertical circulation, while omitting high-draw-call facade
      // assemblies, fixture micro-geometry and non-authored dressing. The complete authored tree
      // remains resident and is restored for `all`, active-floor changes and artifact staging.
      if (record.suppressInGhost) {
        if (ghosted) {
          if (record.baseMaterial) renderable.material = record.baseMaterial;
          record.object.visible = false;
          record.object.castShadow = false;
          record.object.receiveShadow = false;
          record.object.renderOrder = record.baseRenderOrder;
          return;
        }
        record.object.visible = record.registeredVisible;
      }
      if (record.baseMaterial) {
        if (ghosted) {
          const isLineLike = record.object instanceof THREE.Line || record.object instanceof THREE.LineSegments || record.object instanceof THREE.Points;
          const isCeiling = Boolean(record.object.userData.ceilingCutaway) || ancestorHasSelectableType(record.object, 'ceiling');
          const style = ghostStyle(delta, distanceBucket, isLineLike, isCeiling);
          const materials = Array.isArray(record.baseMaterial) ? record.baseMaterial : [record.baseMaterial];
          const ghosts = materials.map((material) => ghostMaterialFor(material, style, state));
          renderable.material = Array.isArray(record.baseMaterial) ? ghosts : ghosts[0];
          record.object.castShadow = false;
          record.object.receiveShadow = false;
          record.object.renderOrder = style.renderOrder;
        } else {
          renderable.material = record.baseMaterial;
          record.object.castShadow = record.baseCastShadow;
          record.object.receiveShadow = record.baseReceiveShadow;
          record.object.renderOrder = record.baseRenderOrder;
        }
      }
      if (record.baseVisible !== undefined) record.object.visible = record.baseVisible;
    });
  });
  state.activeLevelId = activeLevelId;
  state.mode = mode;
}

type GhostStyle = { key: string; opacityScale: number; minimumOpacity: number; maximumOpacity: number; renderOrder: number };

function ghostStyle(delta: number, distanceBucket: number, isLineLike: boolean, isCeiling: boolean): GhostStyle {
  const above = delta > 0.05;
  const distanceFade = 1 / (1 + (distanceBucket - 1) * 0.32);
  const baseScale = isLineLike ? (above ? 0.16 : 0.21) : isCeiling ? (above ? 0.022 : 0.05) : (above ? 0.052 : 0.088);
  const maximumOpacity = isLineLike ? (above ? 0.18 : 0.23) : isCeiling ? (above ? 0.026 : 0.06) : (above ? 0.06 : 0.1);
  return {
    key: `${above ? 'above' : 'below'}:${distanceBucket}:${isLineLike ? 'line' : isCeiling ? 'ceiling' : 'solid'}`,
    opacityScale: baseScale * distanceFade,
    minimumOpacity: isLineLike ? 0.035 : isCeiling ? 0.012 : 0.024,
    maximumOpacity,
    renderOrder: -1000 - distanceBucket * 10 - (above ? 100 : 0),
  };
}

function ghostMaterialFor(material: THREE.Material, style: GhostStyle, state: LevelPresentationState): THREE.Material {
  let styles = state.ghostMaterialCache.get(material);
  if (!styles) {
    styles = new Map();
    state.ghostMaterialCache.set(material, styles);
  }
  const cached = styles.get(style.key);
  if (cached) return cached;
  const ghost = createGhostMaterial(material, style);
  styles.set(style.key, ghost);
  state.ghostMaterials.add(ghost);
  return ghost;
}

function createGhostMaterial(material: THREE.Material, style: GhostStyle): THREE.Material {
  const ghost = material.clone();
  ghost.transparent = true;
  const baseOpacity = Number(material.userData.cutawayBaseOpacity ?? material.opacity);
  ghost.opacity = Math.min(style.maximumOpacity, Math.max(style.minimumOpacity, baseOpacity * style.opacityScale));
  ghost.depthWrite = false;
  ghost.depthTest = true;
  ghost.depthFunc = THREE.LessEqualDepth;
  ghost.alphaHash = false;
  ghost.polygonOffset = false;
  ghost.toneMapped = false;
  ghost.colorWrite = true;
  const colored = ghost as THREE.Material & { color?: THREE.Color; emissive?: THREE.Color; roughness?: number; metalness?: number; transmission?: number };
  if (colored.color) {
    if (style.key.endsWith(':line')) colored.color.set('#b7d0cc');
    else colored.color.lerp(new THREE.Color('#91a09c'), 0.76);
  }
  if (colored.emissive) colored.emissive.multiplyScalar(0.15);
  if (typeof colored.roughness === 'number') colored.roughness = Math.max(0.82, colored.roughness);
  if (typeof colored.metalness === 'number') colored.metalness *= 0.18;
  if (typeof colored.transmission === 'number') colored.transmission = 0;
  ghost.userData = {
    ...ghost.userData,
    cutawayBaseOpacity: ghost.opacity,
    cutawayBaseDepthWrite: false,
    cutawayBaseTransparent: true,
    cutawayBaseAlphaHash: false,
  };
  ghost.needsUpdate = true;
  return ghost;
}

function synchronizeLevelPresentationRoots(modelRoot: THREE.Group, helperRoot: THREE.Group, state: LevelPresentationState): boolean {
  const candidates = [...modelRoot.children, ...helperRoot.children].filter((child) => typeof child.userData.levelId === 'string');
  const candidateSet = new Set(candidates);
  let changed = false;
  [...state.roots.keys()].forEach((root) => {
    if (candidateSet.has(root)) return;
    unregisterLevelPresentationRoot(state, root);
    changed = true;
  });
  const elevations = new Map<string, number>();
  candidates.forEach((root) => {
    const levelId = root.userData.levelId as string;
    const elevation = Number(root.userData.levelElevation);
    if (Number.isFinite(elevation)) elevations.set(levelId, elevation);
  });
  candidates.forEach((root) => {
    const existing = state.roots.get(root);
    if (existing) {
      const currentObjects = collectLevelPresentationObjects(root);
      const existingObjects = new Set(existing.objects.map((record) => record.object));
      const structureChanged = currentObjects.length !== existing.objects.length
        || currentObjects.some((object) => !existingObjects.has(object));
      if (!structureChanged) return;
      unregisterLevelPresentationRoot(state, root);
      changed = true;
    }
    registerLevelPresentationRoot(state, root, elevations.get(root.userData.levelId as string) ?? 0);
    changed = true;
  });
  return changed;
}

function registerLevelPresentationRoot(state: LevelPresentationState, root: THREE.Object3D, elevation: number): void {
  const levelId = root.userData.levelId as string;
  const objects: LevelPresentationRecord[] = [];
  collectLevelPresentationObjects(root).forEach((object) => {
    const renderable = object as THREE.Object3D & { material?: THREE.Material | THREE.Material[] };
    const specialVisibility = object.userData.shadowOnly || object.name.startsWith('Fixture_ContactShadow');
    const record: LevelPresentationRecord = {
      object,
      levelId,
      registeredVisible: object.visible,
      suppressInGhost: suppressRenderableInGhostContext(object),
      baseVisible: specialVisibility ? object.visible : undefined,
      baseCastShadow: object.castShadow,
      baseReceiveShadow: object.receiveShadow,
      baseRenderOrder: object.renderOrder,
      baseMaterial: renderable.material,
    };
    objects.push(record);
    state.objects.set(object, record);
  });
  state.roots.set(root, { root, levelId, elevation, baseVisible: root.visible, objects });
}

function collectLevelPresentationObjects(root: THREE.Object3D): THREE.Object3D[] {
  const objects: THREE.Object3D[] = [];
  root.traverse((object) => {
    const renderable = object as THREE.Object3D & { material?: THREE.Material | THREE.Material[] };
    if (renderable.material || object.userData.shadowOnly || object.name.startsWith('Fixture_ContactShadow')) objects.push(object);
  });
  return objects;
}

/**
 * Inactive ghost floors communicate massing and circulation. Detailed fixtures, facade layer
 * stacks and presentation-only dressing remain authored in memory/export but add hundreds of
 * transparent draw calls without improving that reading.
 */
export function suppressRenderableInGhostContext(object: THREE.Object3D): boolean {
  let cursor: THREE.Object3D | null = object;
  while (cursor) {
    const data = cursor.userData;
    if (
      data.visualizationOnly === true
      || data.presentationSurface === true
      || data.facadeDesign === true
      || data.selectableType === 'fixture'
    ) return true;
    cursor = cursor.parent;
  }
  return false;
}

function unregisterLevelPresentationRoot(state: LevelPresentationState, root: THREE.Object3D): void {
  const rootRecord = state.roots.get(root);
  if (!rootRecord) return;
  restoreLevelRoot(rootRecord);
  rootRecord.objects.forEach((record) => state.objects.delete(record.object));
  state.roots.delete(root);
  state.mode = null;
  state.activeLevelId = null;
}

function restoreLevelRoot(rootRecord: LevelRootPresentationRecord): void {
  rootRecord.root.visible = rootRecord.baseVisible;
  rootRecord.objects.forEach((record) => {
    const renderable = record.object as THREE.Object3D & { material?: THREE.Material | THREE.Material[] };
    if (record.baseMaterial) renderable.material = record.baseMaterial;
    record.object.castShadow = record.baseCastShadow;
    record.object.receiveShadow = record.baseReceiveShadow;
    record.object.renderOrder = record.baseRenderOrder;
    record.object.visible = record.baseVisible ?? record.registeredVisible;
  });
}

export function restoreLevelPresentation(state: LevelPresentationState, disposeGhostMaterials = true): void {
  state.roots.forEach(restoreLevelRoot);
  state.roots.clear();
  state.objects.clear();
  state.mode = null;
  state.activeLevelId = null;
  if (!disposeGhostMaterials) return;
  state.ghostMaterials.forEach((material) => material.dispose());
  state.ghostMaterials.clear();
  state.ghostMaterialCache.clear();
}

function invalidateGhostMaterials(state: LevelPresentationState, materials: Set<THREE.Material>): void {
  materials.forEach((material) => {
    const cached = state.ghostMaterialCache.get(material);
    if (!cached) return;
    cached.forEach((ghost) => {
      state.ghostMaterials.delete(ghost);
      ghost.dispose();
    });
    state.ghostMaterialCache.delete(material);
  });
  state.mode = null;
}

function setPresentationBaseVisibility(
  state: LevelPresentationState,
  predicate: (object: THREE.Object3D) => boolean,
  visible: boolean,
): void {
  state.objects.forEach((record) => {
    if (!predicate(record.object)) return;
    record.baseVisible = visible;
  });
  state.mode = null;
}

function updateActiveLevelHelperVisibility(
  helperRoot: THREE.Group,
  activeLevelId: string,
  state: LevelPresentationState,
): void {
  helperRoot.children.forEach((levelRoot) => {
    const levelId = levelRoot.userData.levelId as string | undefined;
    if (!levelId) return;
    levelRoot.traverse((object) => {
      if (object.userData.activeLevelOnly !== true) return;
      const visible = levelId === activeLevelId;
      object.visible = visible;
      const record = state.objects.get(object);
      if (record) record.baseVisible = visible;
    });
  });
  state.mode = null;
}

function ancestorHasSelectableType(object: THREE.Object3D, selectableType: string): boolean {
  let cursor: THREE.Object3D | null = object;
  while (cursor) {
    if (cursor.userData.selectableType === selectableType) return true;
    cursor = cursor.parent;
  }
  return false;
}

function clearGroup(group: THREE.Group): void {
  group.children.slice().forEach((child) => {
    group.remove(child);
    disposeObject(child);
  });
}

function updateRetainedLevelMetadata(modelRoot: THREE.Group, helperRoot: THREE.Group, levels: Level[]): void {
  const byId = new Map(levels.map((level) => [level.id, level]));
  modelRoot.children.forEach((root) => {
    const level = byId.get(root.userData.levelId as string);
    if (level) root.name = `Level_Model_${safeObjectName(level.name)}_${safeObjectName(level.id)}`;
  });
  helperRoot.children.forEach((root) => {
    const level = byId.get(root.userData.levelId as string);
    if (level) root.name = `Level_Helpers_${safeObjectName(level.name)}_${safeObjectName(level.id)}`;
  });
}

/** Guards the metadata-only update path against a fresh/cleared root (notably StrictMode remounts). */
export function hasRetainableStoreModel(root: THREE.Group, levels: Level[]): boolean {
  if (!root.visible) return false;
  const levelRoots = root.children.filter((child) =>
    typeof child.userData.levelId === 'string' && !child.name.startsWith('Imported_'));
  if (levelRoots.length === 0) return false;
  if (levels.length > 0) {
    const levelIds = new Set(levelRoots.map((child) => child.userData.levelId as string));
    if (levels.some((level) => !levelIds.has(level.id))) return false;
  }
  const hasStructuralGeometry = levelRoots.some((levelRoot) => {
    let hasGeometry = false;
    levelRoot.traverse((object) => {
      const geometry = (object as THREE.Object3D & { geometry?: THREE.BufferGeometry }).geometry;
      if (geometry?.attributes.position?.count) hasGeometry = true;
    });
    return hasGeometry;
  });
  if (!hasStructuralGeometry) return false;
  root.updateWorldMatrix(true, true);
  return !new THREE.Box3().setFromObject(root).isEmpty();
}

export function updateRetainedFixtureTransforms(root: THREE.Group, fixtures: Fixture[], project: StoreProject, levels: Level[], ceilings: Ceiling[]): boolean {
  if (!hasRetainableStoreModel(root, levels)) return false;
  const procedural: THREE.Object3D[] = [];
  const batches: THREE.InstancedMesh[] = [];
  const batchedFixtureIds: string[] = [];
  root.traverse((object) => {
    if (object instanceof THREE.InstancedMesh && object.userData.fastFixtureBatch === true) {
      batches.push(object);
      if (object.userData.fastFixtureOutline !== true && object.userData.fastFixtureFrontIndicator !== true) {
        batchedFixtureIds.push(...((object.userData.fixtureIds as string[] | undefined) ?? []));
      }
    } else if (object.userData.selectableType === 'fixture' && object.name.startsWith('Fixture_') && !object.name.startsWith('Fixture_ContactShadow')) {
      procedural.push(object);
    }
  });
  const proxyIds = [...procedural.map((object) => object.userData.selectableId as string), ...batchedFixtureIds];
  if (proxyIds.length !== fixtures.length || new Set(proxyIds).size !== fixtures.length) return false;
  const byId = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
  if(root.children.some(child=>child.userData.importedAssetVerifiedPresetId==='mitsubishi-pl-zrp80ea-plp-p160ewf-panel'&&(()=>{
    const fixture=byId.get(child.userData.selectableId as string);
    return !fixture||!levels.some(level=>level.id===fixture.levelId)||!hasValidCeilingPanelHost(fixture,levelHeight(levels,fixture.levelId,project.ceilingHeight),ceilings);
  })()))return false;
  if(root.children.some(child=>child.userData.importedAssetVerifiedPresetId===XFX_LIGHT_PRESET_ID&&(()=>{
    const fixture=byId.get(child.userData.selectableId as string);
    return !fixture||!xfxLightNominal(fixture)||!levels.some(level=>level.id===fixture.levelId)||!hasValidDirectCeilingReferenceHost(fixture,levelHeight(levels,fixture.levelId,project.ceilingHeight),ceilings);
  })()))return false;
  if(root.children.some(child=>child.userData.importedAssetVerifiedPresetId===BILLY_PRESET_ID&&(()=>{
    const fixture=byId.get(child.userData.selectableId as string);
    return !fixture||!levels.some(level=>level.id===fixture.levelId)||!billyNominal(fixture);
  })()))return false;
  if(root.children.some(child=>child.userData.importedAssetVerifiedPresetId==='toshibatec-qt30h-12-black-18deg'&&(()=>{
    const fixture=byId.get(child.userData.selectableId as string);
    return !fixture||!levels.some(level=>level.id===fixture.levelId)||!hasValidQt30hSupport(fixture,fixtures);
  })()))return false;
  if(root.children.some(child=>child.userData.importedAssetVerifiedPresetId==='toshibatec-qt300-15-white-max419'&&(()=>{
    const fixture=byId.get(child.userData.selectableId as string);
    return !fixture||!levels.some(level=>level.id===fixture.levelId)||!hasValidQt300Support(fixture,fixtures);
  })()))return false;
  if(root.children.some(child=>child.userData.importedAssetVerifiedPresetId==='hoshizaki-rft120mtcj-handle476'&&(()=>{
    const fixture=byId.get(child.userData.selectableId as string);
    return !fixture||!levels.some(level=>level.id===fixture.levelId)||!rftColdFreezerNominal(fixture);
  })()))return false;
  if(root.children.some(child=>child.userData.importedAssetVerifiedPresetId==='panasonic-sar-es120fu-open-glass'&&(()=>{
    const fixture=byId.get(child.userData.selectableId as string);
    return !fixture||!levels.some(level=>level.id===fixture.levelId)||!sarOpenGlassNominal(fixture);
  })()))return false;
  if(root.children.some(child=>child.userData.importedAssetVerifiedPresetId==='maruzen-mgtx126f-backguard1000'&&(()=>{
    const fixture=byId.get(child.userData.selectableId as string);
    return !fixture||!levels.some(level=>level.id===fixture.levelId)||!mgtxNominal(fixture);
  })()))return false;
  if(batches.some(batch=>batch.userData.fastSanitaryEnvelopeShape&&((batch.userData.fixtureIds as string[])??[]).some(id=>{
    const fixture=byId.get(id);return !fixture||knownMeasuredSanitaryProxy(fixture,fixtures)!==batch.userData.fastSanitaryEnvelopeShape;
  })))return false;
  [...procedural, ...root.children.filter((child) => child.name.startsWith('Imported_'))].forEach((object) => {
    const fixture = byId.get(object.userData.selectableId as string);
    if (!fixture) return;
    const elevation = levelElevation(levels, fixture.levelId);
    const fixtureProject = { ...project, floorElevation: elevation, ceilingHeight: levelHeight(levels, fixture.levelId, project.ceilingHeight) };
    const imported = object.name.startsWith('Imported_');
    const placedBaseElevation = fixturePlacementBaseElevation(fixture, fixtures, fixtureProject.ceilingHeight, ceilings);
    object.position.set(
      toSceneX(fixture.x + fixture.width / 2, project),
      placedBaseElevation + (imported ? elevation : 0),
      toSceneZ(fixture.y + fixture.depth / 2, project),
    );
    object.rotation.y = (-fixture.rotation * Math.PI) / 180;
    if (imported) {
      object.userData = {
        ...object.userData,
        levelId: fixture.levelId,
        levelElevation: elevation,
        importedAssetPlacementBaseElevationMm: Math.round(placedBaseElevation * 1_000),
        importedAssetWorldBaseElevationMm: Math.round((elevation + placedBaseElevation) * 1_000),
        importedAssetRotationMilliDegrees: Math.round(fixture.rotation * 1_000),
        ...((object.userData.importedAssetVerifiedPresetId==='toshibatec-qt300-15-white-max419'||object.userData.importedAssetVerifiedPresetId==='toshibatec-qt30h-12-black-18deg')?{importedAssetSurfaceSupportId:fixture.supportFixtureId}:{}),
        ...(object.userData.importedAssetVerifiedPresetId===XFX_LIGHT_PRESET_ID?{importedAssetDirectCeilingTopElevationMm:Math.round((placedBaseElevation+(fixture.height??.05))*1000)}:{}),
      };
    }
  });
  for (const batch of batches) {
    const levelId = objectLevelId(batch);
    // Body batches may be split by generic furniture kind, but a surface-mounted fixture's
    // support can be in another batch. Resolve transforms against the complete level inventory.
    const batchFixtures = fixtures.filter(fixture => !levelId || fixture.levelId === levelId);
    const batchProject = {
      ...project,
      ceilingHeight: levelHeight(levels, levelId, project.ceilingHeight),
    };
    if (!updateFastFixtureBatchMesh(batch, batchFixtures, batchProject, ceilings.filter((ceiling) => !levelId || ceiling.levelId === levelId))) return false;
  }
  root.children.forEach((child) => {
    const levelId = child.userData.levelId;
    if (typeof levelId === 'string' && child instanceof THREE.Group) {
      updateInstancedFixtureContactShadows(child, fixtures.filter((fixture) => fixture.levelId === levelId), project);
    }
  });
  return true;
}

/**
 * Imported transparent meshes and raycast tie-breaks are order-sensitive. Keep every completed
 * viewport hierarchy deterministic even when IndexedDB reads and GLTF decoding finish out of
 * order; authored/non-imported children retain their existing relative order.
 */
export function attachImportedFixtureRootDeterministically(root: THREE.Group, importedRoot: THREE.Group): void {
  root.add(importedRoot);
  const authored = root.children.filter((child) => !child.name.startsWith('Imported_'));
  const imported = root.children
    .filter((child) => child.name.startsWith('Imported_'))
    .sort((first, second) => String(first.userData.selectableId ?? '').localeCompare(String(second.userData.selectableId ?? ''))
      || String(first.userData.importedAssetId ?? '').localeCompare(String(second.userData.importedAssetId ?? ''))
      || first.name.localeCompare(second.name));
  root.children.splice(0, root.children.length, ...authored, ...imported);
}

// Separate from GLB userData: an author-supplied extras field cannot grant admission.
const verifiedNativeScenes = new WeakMap<THREE.Group, VerifiedNativeAsset>();

function assertSarVerifiedGlass(mesh:THREE.Mesh, material:THREE.Material):void {
  const color=mesh.geometry.getAttribute('color');
  const triangles=(mesh.geometry.index?.count??mesh.geometry.getAttribute('position').count)/3;
  if(mesh.name!=='Material_batch_Illustrative_clear_physical-thickness_glass'||mesh.userData.assetRole!=='Clear front or rear upright glass pane'||triangles!==48
    ||!(material instanceof THREE.MeshStandardMaterial)||material.name!=='Illustrative clear physical-thickness glass'||!material.transparent||material.opacity!==1||material.side!==THREE.FrontSide
    ||!material.vertexColors||!(color instanceof THREE.BufferAttribute)||!(color.array instanceof Uint16Array)||!color.normalized||color.itemSize!==4||color.count!==96||color.count!==mesh.geometry.getAttribute('position').count
    ||material.depthWrite||!material.depthTest||material.blending!==THREE.NormalBlending||material.forceSinglePass||material.alphaTest!==0||material.alphaHash||!material.colorWrite
    ||material.color.r!==1||material.color.g!==1||material.color.b!==1||Math.abs(material.roughness-.14)>1e-6||material.metalness!==0||material.emissive.getHex()!==0||Object.values(material).some(value=>value instanceof THREE.Texture))throw Error('SAR exact RGBA glass batch');
  let face=0,edge=0;
  for(let i=0;i<color.array.length;i+=4){
    const [r,g,b,a]=color.array.subarray(i,i+4);
    if(r===32768&&g===43253&&b===45875&&a===2294)face++;
    else if(r===24903&&g===43908&&b===45875&&a===34734)edge++;
    else throw Error('SAR exact RGBA face/edge color');
  }
  if(face!==32||edge!==64)throw Error('SAR exact RGBA face/edge counts');
}

export function createImportedFixtureRoot(
  source: THREE.Group,
  fixture: Fixture,
  type: FixtureTypeDefinition,
  asset: AssetModel,
  project: StoreProject,
  levels: Level[],
  fixtures: Fixture[],
  ceilings: Ceiling[],
  maxAnisotropy = 1,
  walls: Wall[] = [],
  openings: Opening[] = [],
): THREE.Group {
  const fixtureLevelElevation = levelElevation(levels, fixture.levelId);
  const fixtureProject = {
    ...project,
    floorElevation: fixtureLevelElevation,
    ceilingHeight: levelHeight(levels, fixture.levelId, project.ceilingHeight),
  };
  const object = cloneSkinnedObject(source) as THREE.Group;
  const audit = inspectImportedAssetRenderability(object);
  if (!audit.valid) throw new Error(`GLB asset has no reproducible visible fixture geometry: ${audit.reason}`);
  const box = audit.bounds;
  const size = box.getSize(new THREE.Vector3());
  const targetHeight = fixture.height ?? type.height ?? 1;
  const verified = verifiedNativeScenes.get(source);
  if((isVisualOnlyXfxLight(fixture)||verified?.presetId===XFX_LIGHT_PRESET_ID)&&(verified?.presetId!==XFX_LIGHT_PRESET_ID||!xfxLightNominal(fixture)||!levels.some(level=>level.id===fixture.levelId)||!hasValidDirectCeilingReferenceHost(fixture,fixtureProject.ceilingHeight,ceilings))){
    throw new Error('天井直付照明の原寸・有効な同階天井面を確認できません。計測用プロキシを維持します。施工・配光条件は未認証です。');
  }
  if((isMgtxNominalReference(fixture)||verified?.presetId==='maruzen-mgtx126f-backguard1000')&&(verified?.presetId!=='maruzen-mgtx126f-backguard1000'||!levels.some(level=>level.id===fixture.levelId)||!mgtxNominal(fixture))){
    throw new Error('MGTX-126Fの専用公称本体・固定バックガード構成と床置条件を確認できません。計測用プロキシを維持します。実前方突出・ガス動作・施工は未認証です。');
  }
  if((isSarOpenGlassReference(fixture)||verified?.presetId==='panasonic-sar-es120fu-open-glass')&&(verified?.presetId!=='panasonic-sar-es120fu-open-glass'||!levels.some(level=>level.id===fixture.levelId)||!sarOpenGlassNominal(fixture))){
    throw new Error('SAR-ES120FUの専用開放原寸構成と床置条件を確認できません。計測用プロキシを維持します。光学・冷却・耐荷重・施工は未認証です。');
  }
  if((isRftColdFreezerReference(fixture)||verified?.presetId==='hoshizaki-rft120mtcj-handle476')&&(verified?.presetId!=='hoshizaki-rft120mtcj-handle476'||!levels.some(level=>level.id===fixture.levelId)||!rftColdFreezerNominal(fixture))){
    throw new Error('RFT-120MTCJの専用閉扉原寸構成と床置条件を確認できません。計測用プロキシを維持します。冷却動作・施工・耐荷重は未認証です。');
  }
  if((isBillyAnchoringReference(fixture)||verified?.presetId===BILLY_PRESET_ID)&&(verified?.presetId!==BILLY_PRESET_ID||!levels.some(level=>level.id===fixture.levelId)||!billyNominal(fixture))){
    throw new Error('BILLYの専用原寸構成と床置条件を確認できません。計測用プロキシを維持します。壁固定必須・固定未確認です。');
  }
  if(verified?.presetId===BILLY_PRESET_ID)assertBillyVerifiedMaterialRoles(object,verified.lod);
  if((isVisualOnlyQt30h(fixture)||verified?.presetId==='toshibatec-qt30h-12-black-18deg')&&(verified?.presetId!=='toshibatec-qt30h-12-black-18deg'||!levels.some(level=>level.id===fixture.levelId)||!hasValidQt30hSupport(fixture,fixtures))){
    throw new Error('QT-30Hの専用原寸構成と有効な同階支持面を確認できません。計測用プロキシを維持します。決済・動作・施工は未認証です。');
  }
  if(verified?.presetId==='toshibatec-qt30h-12-black-18deg')assertQt30hVerifiedMaterialRoles(object,verified.lod);
  if((isVisualOnlyQt300(fixture)||verified?.presetId==='toshibatec-qt300-15-white-max419')&&(verified?.presetId!=='toshibatec-qt300-15-white-max419'||!levels.some(level=>level.id===fixture.levelId)||!hasValidQt300Support(fixture,fixtures))){
    throw new Error('QT-300の専用原寸構成と有効な同階支持面を確認できません。計測用プロキシを維持します。機器動作・設置施工は未認証です。');
  }
  if(verified?.presetId==='maruzen-mshc30se-ramp-reference'&&(!mshcRampNominal(fixture)||!levels.some(level=>level.id===fixture.levelId))){
    throw new Error('指定のスロープ設置例実寸モデルには配置寸法の一致した専用の床置什器が必要です。旧公称本体形状は維持します。');
  }
  if(verified?.presetId==='teraoka-webspeeza-sl-s'&&(fixture.assetPresetId!==verified.presetId||fixture.kind!=='register'||fixture.shapeKey!=='pos-checkout-lane-tower'||fixture.phase==='demolish'||fixture.supportFixtureId||fixture.hostWallId||!levels.some(level=>level.id===fixture.levelId))){
    throw new Error('指定型番のチェックアウト台実寸モデルには専用の床置什器が必要です。旧汎用形状は維持します。');
  }
  if(verified?.presetId==='fujitsu-as-x404r2'&&(fixture.assetPresetId!==verified.presetId||fixture.kind!=='aircon'||fixture.shapeKey!=='aircon-wall-dual-side-pods'||fixture.phase==='demolish'||fixture.supportFixtureId)){
    throw new Error('指定型番の壁掛け専用閉状態実寸モデルが必要です。旧汎用形状は維持します。');
  }
  if(verified?.presetId==='storeexpress-lateral-showcase-90-180'&&(fixture.assetPresetId!==verified.presetId||fixture.kind!=='shelf'||fixture.shapeKey!=='lateral-glass-showcase-closed'||fixture.phase==='demolish'||fixture.supportFixtureId||fixture.hostWallId)){
    throw new Error('指定型番の閉扉・ガラス棚実寸モデルには専用の床置什器が必要です。旧汎用形状は維持します。');
  }
  const nativeScale = verified
    ? verifiedImportedFixtureScale(verified, box, { width: fixture.width, height: targetHeight, depth: fixture.depth })
    : null;
  if (verified && (nativeScale === null || fixturePlacementMode(fixture) !== verified.placementMode)) {
    // Retain measured proxy instead of silently shrinking a recognized model or using a different mounting mode.
    throw new Error('実寸GLBと配置寸法・設置方式が一致しません。原寸モデルの代わりに計測用プロキシを維持します。');
  }
  if (verified?.placementMode === 'surface' && !hasGroundedGeometricSupport(fixture, fixtures)) {
    throw new Error('卓上実寸GLBの有効な支持面がありません。計測用プロキシを維持します。施工条件は未認証です。');
  }
  if(verified?.placementMode==='wall'&&(!levels.some(level=>level.id===fixture.levelId)||!hasValidWallFixtureHost(fixture,walls,fixtureProject.ceilingHeight,ceilings,openings))){
    throw new Error('壁掛け実寸GLBの有効な同階壁・背面接触・取付高さが確認できません。計測用プロキシを維持します。施工条件は未認証です。');
  }
  if(verified?.placementMode==='ceiling'&&verified.presetId!==XFX_LIGHT_PRESET_ID&&(!levels.some(level=>level.id===fixture.levelId)||!hasValidCeilingPanelHost(fixture,fixtureProject.ceilingHeight,ceilings))){
    throw new Error('天井パネル実寸GLBの有効な同階・同一面の天井支持範囲が確認できません。計測用プロキシを維持します。施工条件は未認証です。');
  }
  const scale = verified ? 1 : Math.min(
    fixture.width / Math.max(size.x, 0.001),
    targetHeight / Math.max(size.y, 0.001),
    fixture.depth / Math.max(size.z, 0.001),
  );
  if (!verified) {
    // Preserve arbitrary custom imports' existing free-fit contract.
    object.scale.setScalar(scale);
    object.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(object);
    const center = scaledBox.getCenter(new THREE.Vector3());
    object.position.x -= center.x;
    object.position.y -= scaledBox.min.y;
    object.position.z -= center.z;
  }
  let sarGlassCount=0;
  object.traverse((child) => {
    child.userData = { ...child.userData, selectableType: 'fixture', selectableId: fixture.id };
    if (!(child instanceof THREE.Mesh)) return;
    child.castShadow = true;
    child.receiveShadow = true;
    if(verified?.presetId==='panasonic-sar-es120fu-open-glass'&&!Array.isArray(child.material)&&child.material.transparent){
      assertSarVerifiedGlass(child,child.material);sarGlassCount++;
      // No opaque shadow silhouette for this verified thin-volume BLEND batch alone.
      child.castShadow=false;child.receiveShadow=false;
    }
  });
  if(verified?.presetId==='panasonic-sar-es120fu-open-glass'&&sarGlassCount!==1)throw Error('SAR exact one four-pane glass batch');
  configureImportedAssetTextureSampling(object, maxAnisotropy);
  const importedRoot = new THREE.Group();
  importedRoot.name = `Imported_${safeObjectName(asset.name)}_${safeObjectName(fixture.id)}`;
  const placedBaseElevation = fixturePlacementBaseElevation(fixture, fixtures, fixtureProject.ceilingHeight, ceilings);
  importedRoot.position.set(
    toSceneX(fixture.x + fixture.width / 2, project),
    levelWorldY(levels, fixture.levelId, placedBaseElevation),
    toSceneZ(fixture.y + fixture.depth / 2, project),
  );
  importedRoot.rotation.y = (-fixture.rotation * Math.PI) / 180;
  importedRoot.userData = {
    selectableType: 'fixture',
    selectableId: fixture.id,
    importedAssetId: asset.id,
    levelId: fixture.levelId,
    levelElevation: fixtureLevelElevation,
    importedAssetTransformAuditVersion: 'imported-fixture-transform-v1',
    importedAssetSourceUnit: 'm',
    importedAssetTargetUnit: 'mm',
    importedAssetRenderableMeshCount: audit.renderableMeshCount,
    importedAssetSourceVertexCount: audit.vertexCount,
    importedAssetRenderedTriangleCount: audit.renderedTriangleCount,
    importedAssetSourceBoundsMm: {
      minX: Math.round(box.min.x * 1_000),
      minY: Math.round(box.min.y * 1_000),
      minZ: Math.round(box.min.z * 1_000),
      maxX: Math.round(box.max.x * 1_000),
      maxY: Math.round(box.max.y * 1_000),
      maxZ: Math.round(box.max.z * 1_000),
    },
    importedAssetSourceSizeMm: {
      width: Math.round(size.x * 1_000),
      height: Math.round(size.y * 1_000),
      depth: Math.round(size.z * 1_000),
    },
    importedAssetFittedSizeMm: {
      width: Math.round(size.x * scale * 1_000),
      height: Math.round(size.y * scale * 1_000),
      depth: Math.round(size.z * scale * 1_000),
    },
    importedAssetTargetEnvelopeMm: {
      width: Math.round(fixture.width * 1_000),
      height: Math.round(targetHeight * 1_000),
      depth: Math.round(fixture.depth * 1_000),
    },
    importedAssetUniformScaleMicrounits: Math.round(scale * 1_000_000),
    ...(verified ? {
      importedAssetScalePolicy: 'manufacturer-envelope-native',
      importedAssetVerifiedPresetId: verified.presetId,
      importedAssetVerifiedSha256: verified.sha256,
      importedAssetVerifiedLod: verified.lod,
      importedAssetFrontCorrectionMilliDegrees: 180000,
      importedAssetInstallationStatus: 'unverified',
      importedAssetAppearanceStatus: 'illustrative-unverified',
      ...(verified.placementMode==='wall'?{importedAssetWallHostId:fixture.hostWallId,importedAssetWallHostSide:fixture.hostWallSide}:{}),
      ...(verified.placementMode==='ceiling'&&verified.presetId!==XFX_LIGHT_PRESET_ID?{importedAssetCeilingPanelHostVerified:true,importedAssetCeilingPanelTopElevationMm:Math.round((placedBaseElevation+targetHeight)*1000)}:{}),
      ...(verified.presetId==='maruzen-mgtx126f-backguard1000'?{importedAssetDimensionScope:'nominal-body-with-fixed-backguard-front-projection-unverified',importedAssetActualFrontProjectionStatus:'unverified',importedAssetDeviceState:'off',importedAssetSupportLoadStatus:'unverified'}:{}),
      ...(verified.presetId==='panasonic-sar-es120fu-open-glass'?{importedAssetDeviceState:'off',importedAssetDisplayState:'empty-open-top',importedAssetOpticalStatus:'illustrative-unverified',importedAssetSupportLoadStatus:'unverified'}:{}),
      ...(verified.presetId==='hoshizaki-rft120mtcj-handle476'?{importedAssetReferenceDeckMm:{width:1200,depth:450,height:800,rearOffset:13},importedAssetDeviceState:'off',importedAssetDoorState:'closed',importedAssetSupportLoadStatus:'unverified'}:{}),
      ...(verified.presetId==='toshibatec-qt300-15-white-max419'?{importedAssetSurfaceSupportVerified:true,importedAssetSurfaceSupportId:fixture.supportFixtureId,importedAssetDeviceState:'off'}:{}),
      ...(verified.presetId==='toshibatec-qt30h-12-black-18deg'?{importedAssetSurfaceSupportVerified:true,importedAssetSurfaceSupportId:fixture.supportFixtureId,importedAssetDeviceState:'off',importedAssetFixedDisplayTiltMilliDegrees:18000,importedAssetDimensionScope:'nominal-fixed-18-degree-without-reader-peripherals',importedAssetSupportLoadStatus:'unverified'}:{}),
      ...(verified.presetId===BILLY_PRESET_ID?{importedAssetWallAnchoringRequired:true,importedAssetWallAnchoringStatus:'unverified',importedAssetSupportLoadStatus:'unverified',importedAssetDisplayState:'empty-six-bay'}:{}),
      ...(verified.presetId===XFX_LIGHT_PRESET_ID?{importedAssetDirectCeilingHostVerified:true,importedAssetDirectCeilingTopElevationMm:Math.round((placedBaseElevation+targetHeight)*1000),importedAssetLightState:'off'}:{}),
    } : {}),
    importedAssetPlacementBaseElevationMm: Math.round(placedBaseElevation * 1_000),
    importedAssetWorldBaseElevationMm: Math.round((fixtureLevelElevation + placedBaseElevation) * 1_000),
    importedAssetRotationMilliDegrees: Math.round(fixture.rotation * 1_000),
  };
  if (verified) {
    // Our authenticated original assets use glTF +Z as front; the 2D
    // authored fixture front is -Z. Preserve the source scene's own TRS
    // and apply the alignment in a separate centered wrapper.
    const frontAlignment=new THREE.Group();
    frontAlignment.name='VerifiedNativeFrontAlignment';
    frontAlignment.rotation.y=Math.PI;
    frontAlignment.add(object);
    importedRoot.add(frontAlignment);
  } else importedRoot.add(object);
  return importedRoot;
}

/** A fast preview owns only its replacement lightweight lit materials. Shared parsed source geometry and
 * materials remain immutable so the detail/GLB paths retain their exact original appearance. */
/** Local viewing-only compensation for the two verified black furniture finishes. It is not
 * a PBR/material certification; no change to source albedo, lights, textures or other materials. */
export function fastBuiltinPreviewEmissive(color:THREE.Color,presetId:string,enableDarkFill=true):THREE.Color {
  const emissive=color.clone().multiplyScalar(.08);
  const luminance=.2126*color.r+.7152*color.g+.0722*color.b;
  if(enableDarkFill&&(presetId==='ikea-sandsberg-09420394-black'||presetId==='ikea-sandsberg-chair-80605430-black'||presetId==='ikea-stig-10498419-black-63')&&luminance<=.035)emissive.addScalar(.006);
  return emissive;
}

const FOCUSED_NATIVE_NEAR_SPECS=[
  {presetId:'storeexpress-lateral-showcase-90-180',lod:'near' as const,revision:'0.1.2',triangles:4072,draws:4,bytes:299048,sha:'4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2',shape:'lateral-glass-showcase-closed'},
  // Exact static twin-basin asset; keep global far budget and explicit one-fixture inspection.
  {presetId:'maruzen-bs2-126n',lod:'near' as const,revision:'0.1.1',triangles:3376,draws:4,bytes:173480,sha:'53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a',shape:'sink-double-no-backguard'},
  {presetId:'yamato-uds211w10-min168',lod:'near' as const,revision:'0.1.2',triangles:1260,draws:4,bytes:64440,sha:'7327b6714950bd1367b15df35515a2dd875ae757ec32f4a800c2344d7fc8e924',shape:'digital-scale-counter'},
  {presetId:'yamato-pvn901ec100',lod:'near' as const,revision:'0.1.2',triangles:3128,draws:4,bytes:115448,sha:'38cbd1f19218ce412274eb245c7e993ed629ca6a42bcec6b081e87e143178ebe',shape:'shopping-cart-two-tier-empty'},
  {presetId:'yamato-sl20-red-darkgray-folded',lod:'mid' as const,revision:'0.1.3',triangles:2382,draws:3,bytes:150516,sha:'993a7780bd1c9a3a76b3edcf6b8d09ecb63c1ff9701beb9461c92983af329779',shape:'shopping-basket-perforated-folded'},
] as const;
export function canStageFocusedScaleNear(models:number,bytes:number,triangles:number,draws:number,presetId='yamato-uds211w10-min168'):boolean{
  const spec=FOCUSED_NATIVE_NEAR_SPECS.find(s=>s.presetId===presetId);
  if(spec?.presetId==='storeexpress-lateral-showcase-90-180'&&(bytes!==47672||triangles!==488||draws!==4))return false;
  if(spec?.presetId==='maruzen-bs2-126n'&&(bytes!==28912||triangles!==496||draws!==4))return false;
  return !!spec&&models===(spec.presetId==='yamato-sl20-red-darkgray-folded'?2:1)&&[bytes,triangles,draws].every(v=>Number.isFinite(v)&&v>=0)&&bytes+spec.bytes<=FAST_BUILTIN_PREVIEW_BUDGET.bytes&&triangles+spec.triangles<=FAST_BUILTIN_PREVIEW_BUDGET.triangles&&draws+spec.draws<=FAST_BUILTIN_PREVIEW_BUDGET.draws;
}
function assertBillyVerifiedMaterialRoles(root:THREE.Group,lod:string):void{
  const near=lod==='near',mid=lod==='mid';
  if(!near&&!mid&&lod!=='far')throw Error('BILLY exact LOD');
  const roles=new Map<string,{triangles:number;rgb:number[];rough:number}>([
    ['White fiberboard backing',{triangles:12,rgb:[.76,.775,.75],rough:.70}],
    ['White paper foil on board and visually eased edges',{triangles:near?1080:mid?440:120,rgb:[.83,.835,.805],rough:.52}],
  ]);
  if(near||mid)roles.set('Subtle illustrative side shelf peg aperture cues',{triangles:near?1008:288,rgb:[.20,.21,.19],rough:.76});
  root.traverse(object=>{
    if(object instanceof THREE.Light)throw Error('BILLY exact opaque nonemissive roles');
    if(!(object instanceof THREE.Mesh))return;
    const material=object.material;
    if(Array.isArray(material)||!(material instanceof THREE.MeshStandardMaterial)||material instanceof THREE.MeshPhysicalMaterial||object instanceof THREE.SkinnedMesh||object instanceof THREE.InstancedMesh)throw Error('BILLY exact static role');
    const role=roles.get(material.name),tri=(object.geometry.index?.count??object.geometry.getAttribute('position').count)/3;
    if(!role||tri!==role.triangles||!role.rgb.every((v,i)=>Math.abs(v-material.color.toArray()[i])<1e-6)
      ||Math.abs(material.roughness-role.rough)>1e-6||material.metalness!==0||material.vertexColors||object.geometry.getAttribute('color')||material.emissive.getHex()!==0
      ||material.transparent||material.opacity!==1||material.side!==THREE.DoubleSide||!material.depthWrite||!material.depthTest||!material.colorWrite||material.alphaTest!==0||material.blending!==THREE.NormalBlending||Object.values(material).some(v=>v instanceof THREE.Texture))throw Error('BILLY exact opaque nonemissive material');
    roles.delete(material.name);
  });
  if(roles.size!==0)throw Error('BILLY exact complete material roles');
}

function assertQt30hVerifiedMaterialRoles(root:THREE.Group,lod:string):void{
  const near=lod==='near',mid=lod==='mid';
  if(!near&&!mid&&lod!=='far')throw Error('QT-30H exact runtime LOD');
  const roles=new Map<string,{triangles:number;rgb:number[];metal:number;rough:number;spec?:number}>([
    ['Black ABS housing and display bezel',{triangles:near?402:mid?198:130,rgb:[.004,.005,.006],metal:0,rough:.58,spec:.26}],
    ['Dark grounded reference feet',{triangles:near?240:mid?112:48,rgb:[.007,.008,.009],metal:0,rough:.80}],
    ['Narrow silver perimeter trim',{triangles:near?96:mid?48:32,rgb:[.25,.27,.29],metal:.72,rough:.30}],
    ['Static display OFF graphite glass',{triangles:near?22:mid?10:6,rgb:[.023,.027,.032],metal:.10,rough:.25}],
  ]);
  root.traverse(object=>{
    if(object instanceof THREE.Light)throw Error('QT-30H exact OFF nonemissive roles');
    if(!(object instanceof THREE.Mesh))return;
    const material=object.material;
    if(Array.isArray(material)||!(material instanceof THREE.MeshStandardMaterial)||object instanceof THREE.SkinnedMesh||object instanceof THREE.InstancedMesh)throw Error('QT-30H exact four static material roles');
    const role=roles.get(material.name),tri=(object.geometry.index?.count??object.geometry.getAttribute('position').count)/3;
    if(!role||tri!==role.triangles||!role.rgb.every((v,i)=>Math.abs(v-material.color.toArray()[i])<1e-6)
      ||Math.abs(material.roughness-role.rough)>1e-6||Math.abs(material.metalness-role.metal)>1e-6
      ||material.vertexColors||object.geometry.getAttribute('color')||material.emissive.getHex()!==0
      ||material.transparent||material.opacity!==1||material.side!==THREE.DoubleSide||!material.depthWrite||!material.depthTest||!material.colorWrite||material.alphaTest!==0||material.blending!==THREE.NormalBlending
      ||Object.values(material).some(v=>v instanceof THREE.Texture))throw Error('QT-30H exact nonemissive material');
    if(role.spec!==undefined){
      if(!(material instanceof THREE.MeshPhysicalMaterial)||Math.abs(material.specularIntensity-role.spec)>1e-6||material.specularColor.getHex()!==0xffffff||material.clearcoat!==0||material.transmission!==0||material.sheen!==0||material.iridescence!==0||material.anisotropy!==0)throw Error('QT-30H exact optional ABS specular role');
    }else if(material instanceof THREE.MeshPhysicalMaterial)throw Error('QT-30H only ABS optional physical role');
    roles.delete(material.name);
  });
  if(roles.size!==0)throw Error('QT-30H exact four static material roles');
}

export function prepareFastBuiltinPreview(root: THREE.Group, enableDarkFill=true,focusedScaleNear=false): void {
  const specs=focusedScaleNear?FOCUSED_NATIVE_NEAR_SPECS:FAST_BUILTIN_PREVIEW_SPECS;
  const spec = specs.find(item => root.userData.importedAssetVerifiedPresetId === item.presetId && root.userData.importedAssetVerifiedLod === item.lod
    && root.userData.importedAssetVerifiedSha256===builtinManifestForPreset(item.presetId,item.lod,item.revision)?.sha256);
  const asset = spec && builtinAssetForPreset(spec.presetId, spec.lod, spec.revision);
  const manifest = spec && builtinManifestForPreset(spec.presetId, spec.lod, spec.revision);
  if (!spec || !asset || !manifest || manifest.revision !== spec.revision || root.userData.importedAssetVerifiedSha256 !== manifest.sha256 || root.userData.importedAssetScalePolicy !== 'manufacturer-envelope-native' || root.userData.importedAssetRenderedTriangleCount > spec.triangles) throw new Error('Fast built-in triangle or identity budget');
  const meshes: THREE.Mesh[] = [];
  const glassMeshes = new Set<THREE.Mesh>();
  const rtsGlass = spec.presetId === 'hoshizaki-rts120std' && spec.lod === 'far';
  const megColor = spec.presetId==='maruzen-meg066'&&spec.lod==='far';
  const xfx=spec.presetId===XFX_LIGHT_PRESET_ID&&spec.lod==='far';
  const xfxRoles=new Map<string,{triangles:number;rgb:number[];metal:number;rough:number}>([
    ['Milky polycarbonate inactive diffuser',{triangles:40,rgb:[.89,.90,.88],metal:0,rough:.45}],
    ['Neutral gray end seam and mounting detail',{triangles:12,rgb:[.56,.58,.58],metal:.12,rough:.55}],
    ['White powder-coated steel housing',{triangles:448,rgb:[.79,.80,.79],metal:.10,rough:.48}],
  ]);
  if(xfx&&manifest.sha256!=='511f5db82dc68101dfbaa260c5af926756f63278817f0c997686ef683bdbe4c9')throw Error('Fast built-in XFX exact identity');
  const mshc=spec.presetId==='maruzen-mshc30se-ramp-reference'&&spec.lod==='far';
  const mshcRoles=new Map<string,{triangles:number;rgb:number[];metal:number;rough:number}>([
    ['Brushed steel cabinet shell',{triangles:200,rgb:[.29,.31,.32],metal:.52,rough:.43}],
    ['Charcoal recessed handles and inactive screen',{triangles:84,rgb:[.009,.011,.013],metal:0,rough:.60}],
    ['Neutral metallic hardware and ramp',{triangles:108,rgb:[.23,.25,.26],metal:.48,rough:.45}],
    ['Satin stainless door skin',{triangles:52,rgb:[.42,.44,.45],metal:.48,rough:.40}],
  ]);
  if(mshc&&manifest.sha256!=='5ca7e582a10c8381dcfee76ebea960cd3ce3b2ea6c5656cbdf69aaa42f1c08c3')throw Error('Fast built-in MSHC ramp exact identity');
  const mgtx=spec.presetId==='maruzen-mgtx126f-backguard1000'&&spec.lod==='far';
  const mgtxRoles=new Map<string,{triangles:number;rgb:number[];metal:number;rough:number}>([
    ['Black inactive fascia knobs and recessed wells',{triangles:96,rgb:[.010,.011,.012],metal:0,rough:.58}],
    ['Dark cast iron visual grate and rings',{triangles:208,rgb:[.014,.012,.012],metal:.06,rough:.68}],
    ['Neutral steel feet and small trim',{triangles:12,rgb:[.29,.32,.33],metal:.35,rough:.45}],
    ['Satin stainless external casing and lower shelf',{triangles:182,rgb:[.32,.34,.35],metal:.64,rough:.36}],
  ]);
  if(mgtx&&manifest.sha256!=='36ad4215154f645f06111c90f958daf0876c26aff7716b193aef14a58314c4db')throw Error('Fast built-in MGTX exact identity');
  const sar=spec.presetId==='panasonic-sar-es120fu-open-glass'&&spec.lod==='far';
  const sarOpaqueRoles=new Map<string,{triangles:number;rgb:number[];metal:number;rough:number}>([
    ['Black perimeter frame and caster components',{triangles:204,rgb:[.014,.017,.020],metal:.10,rough:.42}],
    ['Dark recessed grilles and inactive indicator',{triangles:22,rgb:[.004,.005,.007],metal:0,rough:.56}],
    ['White coated cabinet and tray',{triangles:212,rgb:[.72,.74,.73],metal:.12,rough:.48}],
  ]);
  if(sar&&manifest.sha256!=='4d312af33786c10d0d331954e7665bbc3f8a3ae2097dfd6e57a9e03e33de1608')throw Error('Fast built-in SAR exact identity');
  const rft=spec.presetId==='hoshizaki-rft120mtcj-handle476'&&spec.lod==='far';
  const rftRoles=new Map<string,{triangles:number;rgb:number[];metal:number;rough:number}>([
    ['Charcoal gray molded compressor fascia',{triangles:120,rgb:[.033,.039,.044],metal:0,rough:.65}],
    ['Neutral gray handle and trim',{triangles:136,rgb:[.16,.175,.181],metal:.12,rough:.50}],
    ['Recesses, grille shadows and rubber support',{triangles:100,rgb:[.008,.009,.010],metal:0,rough:.54}],
    ['Satin stainless cabinet and tabletop',{triangles:122,rgb:[.35,.37,.38],metal:.65,rough:.43}],
  ]);
  if(rft&&manifest.sha256!=='f69e3c079805034074834134f3b9fda86e3224c82811ba14bc5365337508aab8')throw Error('Fast built-in RFT exact identity');
  const billy=spec.presetId===BILLY_PRESET_ID&&spec.lod==='far';
  if(billy){
    if(manifest.sha256!=='5fe2d149ce854fa0962494366b3725007ff5005a4e4f09e5a0e7fccf2e8ff1c1')throw Error('Fast built-in BILLY exact identity');
    assertBillyVerifiedMaterialRoles(root,'far');
  }
  const qt30h=spec.presetId==='toshibatec-qt30h-12-black-18deg'&&spec.lod==='far';
  if(qt30h){
    if(manifest.sha256!=='86ecf46558245b91dde41f3d4ed221a054a5431c27635dd46b4364a72dde7fe0')throw Error('Fast built-in QT-30H exact identity');
    assertQt30hVerifiedMaterialRoles(root,'far');
  }
  const qt300=spec.presetId==='toshibatec-qt300-15-white-max419'&&spec.lod==='far';
  const qt300Roles=new Map<string,{triangles:number;rgb:number[];metal:number;rough:number}>([
    ['Charcoal bezel, printer and aperture recess',{triangles:100,rgb:[.004,.006,.009],metal:0,rough:.38}],
    ['Inactive touch screen surface',{triangles:6,rgb:[.027,.033,.037],metal:0,rough:.42}],
    ['Neutral gray metallic edge and fastener detail',{triangles:12,rgb:[.43,.46,.47],metal:.15,rough:.45}],
    ['Pure white molded base and screen shell',{triangles:338,rgb:[.74,.76,.75],metal:0,rough:.45}],
  ]);
  if(qt300&&manifest.sha256!=='8bdbf0857682fd38f38e18c7ad7011a3e42d12cf5d1c21ba2e27f72127fe584e')throw Error('Fast built-in QT-300 exact identity');
  const webSpeeza=spec.presetId==='teraoka-webspeeza-sl-s'&&spec.lod==='far';
  const webSpeezaRoles=new Map<string,{triangles:number;rgb:number[];metal:number;rough:number}>([
    ['Dark charcoal perimeter, inactive display and apertures',{triangles:108,rgb:[.025,.031,.035],metal:.05,rough:.42}],
    ['Light gray painted checkout cabinet',{triangles:108,rgb:[.74,.76,.76],metal:.10,rough:.52}],
    ['Metallic gray hardware and intermediate details',{triangles:48,rgb:[.39,.42,.43],metal:.28,rough:.48}],
    ['Off-white counter and molded tower',{triangles:120,rgb:[.89,.90,.89],metal:0,rough:.46}],
  ]);
  if(webSpeeza&&manifest.sha256!=='17442c57de4f0b778f32e76d624f5626384803b06eb433a8e8ea14601ec17b9e')throw Error('Fast built-in WebSpeeza exact identity');
  const nocria=spec.presetId==='fujitsu-as-x404r2'&&spec.lod==='far';
  const nocriaRoles=new Map([['Dark gray recessed intake and seam',32],['Neutral gray outlet and mounting detail',88],['Satin ceramic-like closed face',32],['Warm white molded indoor housing',316]]);
  if(nocria&&manifest.sha256!=='646de38ea3e5d62a7d05b66cd817256342b54194f4b2db47e9dfc30a4cdd0122')throw Error('Fast built-in nocria exact identity');
  const lateralGlass=spec.presetId==='storeexpress-lateral-showcase-90-180'&&(spec.lod==='far'||spec.lod==='near');
  const lateralNear=lateralGlass&&spec.lod==='near';
  if(lateralGlass&&manifest.sha256!==(lateralNear?'4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2':'fd29178ca5d6b6cbb49d4363375e89c862f873f4c17e0d0e56bb27d8ae7aaf89'))throw Error('Fast built-in showcase exact identity');
  const lateralPanes=new Map([
    ['Material_batch_interiorAndSideGlass',{role:'interiorAndSideGlass',triangles:84,vertices:168,face:56,edge:112}],
    ['Material_batch_leftDoorGlass',{role:'leftDoorGlass',triangles:12,vertices:24,face:8,edge:16}],
    ['Material_batch_rightDoorGlass',{role:'rightDoorGlass',triangles:12,vertices:24,face:8,edge:16}],
  ]);
  let lateralOpaqueMeshes=0;
  const allowGlass = (spec.presetId === 'hoshizaki-ssb48dt' && spec.lod === 'far') || rtsGlass;
  const glassNames = new Set(rtsGlass ? [
    'Material_batch_Illustrative_transparent_glazing_Closed_glaz',
    'Material_batch_Illustrative_transparent_glazing_Closed_glazing_',
  ] : ['Panel_0_glazing','Panel_1_glazing']);
  let rtsVertexColorMeshes = 0, megVertexColorMeshes = 0;
  let draws = 0, renderTriangles = 0;
  const sources = new Set<THREE.Material>();
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    if (object instanceof THREE.SkinnedMesh || object instanceof THREE.InstancedMesh) throw new Error('Fast built-in requires static mesh');
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    if (Array.isArray(object.material)) throw new Error('Fast built-in requires single-material primitives');
    for (const material of materials) {
      if (!(material instanceof THREE.MeshStandardMaterial) || Object.values(material).some(value => value instanceof THREE.Texture)) throw new Error('Fast built-in requires texture-free standard materials');
      const triangles = (object.geometry.index?.count ?? object.geometry.getAttribute('position').count) / 3;
      if (!Number.isInteger(triangles) || triangles <= 0) throw new Error('Fast built-in requires complete triangles');
      if (material.transparent) {
        if(sar){
          assertSarVerifiedGlass(object,material);
          glassMeshes.add(object);draws++;renderTriangles+=triangles;sources.add(material);continue;
        }
        if(lateralGlass){
          // Genuine closed thin-volume glazing. COLOR_0 alpha already encodes face/edge;
          // do not turn it into the legacy two-pass DoubleSide flat-pane contract.
          const pane=lateralPanes.get(object.name),color=object.geometry.getAttribute('color');
          if(!pane||object.userData.batchRole!==pane.role||triangles!==pane.triangles
            ||material.name!=='Illustrative clear physical-thickness glass'||material.opacity!==1||material.side!==THREE.FrontSide
            ||!material.vertexColors||!(color instanceof THREE.BufferAttribute)||!(color.array instanceof Uint16Array)||!color.normalized
            ||color.itemSize!==4||color.count!==pane.vertices||color.count!==object.geometry.getAttribute('position').count
            ||material.depthWrite||!material.depthTest||material.blending!==THREE.NormalBlending||material.forceSinglePass||material.alphaTest!==0||material.alphaHash||!material.colorWrite
            ||material.color.r!==1||material.color.g!==1||material.color.b!==1||Math.abs(material.roughness-.14)>1e-6||material.metalness!==0)throw Error('Fast built-in showcase exact RGBA pane');
          let face=0,edge=0;
          for(let i=0;i<color.array.length;i+=4){
            const [r,g,b,a]=color.array.subarray(i,i+4);
            if(r===32768&&g===43253&&b===45875&&a===2294)face++;
            else if(r===24903&&g===43908&&b===45875&&a===34734)edge++;
            else throw Error('Fast built-in showcase invalid authored RGBA');
          }
          if(face!==pane.face||edge!==pane.edge)throw Error('Fast built-in showcase face/edge color counts');
          lateralPanes.delete(object.name);glassMeshes.add(object);draws++;renderTriangles+=triangles;
          sources.add(material);continue;
        }
        // Only the authenticated far assets' exact original 2-triangle sheets are allowed.
        // Preserve alpha, both faces, depth/blending behavior and independent object sorting.
        if (!allowGlass || !glassNames.delete(object.name) || triangles !== 2
          || (rtsGlass && (object.userData.assetRole !== 'glassPane' || material.vertexColors))
          || Math.abs(material.opacity - (rtsGlass ? 0.15 : 0.16)) > 0.000001 || material.side !== THREE.DoubleSide
          || material.depthWrite || !material.depthTest || material.blending !== THREE.NormalBlending
          || material.forceSinglePass || material.alphaTest !== 0 || material.alphaHash || !material.colorWrite) throw new Error('Fast built-in unsupported transparency');
        glassMeshes.add(object); draws += 2; renderTriangles += triangles * 2;
      } else {
        if (material.opacity !== 1) throw new Error('Fast built-in requires opaque solid material');
        if(xfx){
          const role=xfxRoles.get(material.name);
          if(!role||role.triangles!==triangles||!role.rgb.every((v,i)=>Math.abs(v-material.color.toArray()[i])<1e-6)
            ||Math.abs(material.roughness-role.rough)>1e-6||Math.abs(material.metalness-role.metal)>1e-6||material.vertexColors||object.geometry.getAttribute('color')||material.emissive.getHex()!==0
            ||material.side!==THREE.DoubleSide||!material.depthWrite||!material.depthTest||material.colorWrite!==true||material.alphaTest!==0||material.blending!==THREE.NormalBlending)throw Error('Fast built-in XFX exact nonemissive material');
          xfxRoles.delete(material.name);
        }
        if(mshc){
          const role=mshcRoles.get(material.name);
          if(!role||role.triangles!==triangles||!role.rgb.every((v,i)=>Math.abs(v-material.color.toArray()[i])<1e-6)
            ||Math.abs(material.roughness-role.rough)>1e-6||Math.abs(material.metalness-role.metal)>1e-6||material.vertexColors||object.geometry.getAttribute('color')||material.emissive.getHex()!==0
            ||material.side!==THREE.DoubleSide||!material.depthWrite||!material.depthTest||material.colorWrite!==true||material.alphaTest!==0||material.blending!==THREE.NormalBlending)throw Error('Fast built-in MSHC ramp exact nonemissive material');
          mshcRoles.delete(material.name);
        }
        if(mgtx){
          const role=mgtxRoles.get(material.name);
          if(!role||role.triangles!==triangles||!role.rgb.every((v,i)=>Math.abs(v-material.color.toArray()[i])<1e-6)
            ||Math.abs(material.roughness-role.rough)>1e-6||Math.abs(material.metalness-role.metal)>1e-6||material.vertexColors||object.geometry.getAttribute('color')||material.emissive.getHex()!==0
            ||material.side!==THREE.DoubleSide||!material.depthWrite||!material.depthTest||material.colorWrite!==true||material.alphaTest!==0||material.blending!==THREE.NormalBlending)throw Error('Fast built-in MGTX exact nonemissive material');
          mgtxRoles.delete(material.name);
        }
        if(sar){
          const role=sarOpaqueRoles.get(material.name);
          if(!role||role.triangles!==triangles||!role.rgb.every((v,i)=>Math.abs(v-material.color.toArray()[i])<1e-6)
            ||Math.abs(material.roughness-role.rough)>1e-6||Math.abs(material.metalness-role.metal)>1e-6||material.vertexColors||object.geometry.getAttribute('color')||material.emissive.getHex()!==0
            ||material.side!==THREE.DoubleSide||!material.depthWrite||!material.depthTest||material.colorWrite!==true||material.alphaTest!==0||material.blending!==THREE.NormalBlending)throw Error('Fast built-in SAR exact opaque material');
          sarOpaqueRoles.delete(material.name);
        }
        if(rft){
          const role=rftRoles.get(material.name);
          if(!role||role.triangles!==triangles||!role.rgb.every((v,i)=>Math.abs(v-material.color.toArray()[i])<1e-6)
            ||Math.abs(material.roughness-role.rough)>1e-6||Math.abs(material.metalness-role.metal)>1e-6||material.vertexColors||object.geometry.getAttribute('color')||material.emissive.getHex()!==0
            ||material.side!==THREE.DoubleSide||!material.depthWrite||!material.depthTest||material.colorWrite!==true||material.alphaTest!==0||material.blending!==THREE.NormalBlending)throw Error('Fast built-in RFT exact nonemissive material');
          rftRoles.delete(material.name);
        }
        if(qt300){
          const role=qt300Roles.get(material.name);
          if(!role||role.triangles!==triangles||!role.rgb.every((v,i)=>Math.abs(v-material.color.toArray()[i])<1e-6)
            ||Math.abs(material.roughness-role.rough)>1e-6||Math.abs(material.metalness-role.metal)>1e-6||material.vertexColors||object.geometry.getAttribute('color')||material.emissive.getHex()!==0
            ||material.side!==THREE.DoubleSide||!material.depthWrite||!material.depthTest||material.colorWrite!==true||material.alphaTest!==0||material.blending!==THREE.NormalBlending)throw Error('Fast built-in QT-300 exact nonemissive material');
          qt300Roles.delete(material.name);
        }
        if(webSpeeza){
          const role=webSpeezaRoles.get(material.name);
          if(!role||role.triangles!==triangles||!role.rgb.every((v,i)=>Math.abs(v-material.color.toArray()[i])<1e-6)
            ||Math.abs(material.roughness-role.rough)>1e-6||Math.abs(material.metalness-role.metal)>1e-6||material.vertexColors||object.geometry.getAttribute('color')||material.emissive.getHex()!==0
            ||material.side!==THREE.DoubleSide||!material.depthWrite||!material.depthTest||material.colorWrite!==true||material.alphaTest!==0||material.blending!==THREE.NormalBlending)throw Error('Fast built-in WebSpeeza exact nonemissive material');
          webSpeezaRoles.delete(material.name);
        }
        if(nocria){
          if(nocriaRoles.get(material.name)!==triangles||material.vertexColors||object.geometry.getAttribute('color')||material.emissive.getHex()!==0
            ||material.side!==THREE.DoubleSide||!material.depthWrite||!material.depthTest)throw Error('Fast built-in nocria exact static material');
          nocriaRoles.delete(material.name);
        }
        if(lateralGlass){
          const color=object.geometry.getAttribute('color');
          if(object.name!=='Material_batch_opaque'||object.userData.batchRole!=='opaque'||triangles!==(lateralNear?3964:380)
            ||material.name!=='Opaque black powder-coated frame and laminate'||!material.vertexColors||material.side!==THREE.DoubleSide
            ||!(color instanceof THREE.BufferAttribute)||!(color.array instanceof Float32Array)||color.normalized||color.itemSize!==3||color.count!==(lateralNear?5928:704)
            ||color.count!==object.geometry.getAttribute('position').count||!material.depthWrite||!material.depthTest||material.blending!==THREE.NormalBlending
            ||material.alphaTest!==0||material.alphaHash||!material.colorWrite||material.color.r!==1||material.color.g!==1||material.color.b!==1
            ||Math.abs(material.metalness-.1)>1e-6||Math.abs(material.roughness-.43)>1e-6)throw Error('Fast built-in showcase exact opaque RGB batch');
          const rows=(lateralNear?[[.008,.010,.013,419],[.010,.012,.015,1963],[.014,.016,.020,48],[.40,.43,.47,3498]]:[[.008,.010,.013,48],[.010,.012,.015,288],[.014,.016,.020,48],[.40,.43,.47,320]]).map(([r,g,b,n])=>({rgb:[r,g,b].map(Math.fround),remaining:n}));
          for(let i=0;i<color.array.length;i+=3){
            const row=rows.find(row=>row.rgb.every((v,k)=>lateralNear?Math.abs(color.array[i+k]-v)<=1e-7:color.array[i+k]===v));
            if(!row||--row.remaining<0)throw Error('Fast built-in showcase invalid authored opaque RGB');
          }
          if(rows.some(row=>row.remaining!==0))throw Error('Fast built-in showcase opaque color counts');
          lateralOpaqueMeshes++;
        }
        if (rtsGlass) {
          const color=object.geometry.getAttribute('color');
          if (object.userData.assetRole==='base') {
            if (object.name!=='Material_batch_Opaque_white-dark_vertex_color' || !material.vertexColors || !color
              || color.itemSize!==3 || color.count!==object.geometry.getAttribute('position').count) throw new Error('Fast built-in RTS color attribute');
            rtsVertexColorMeshes++;
          } else if (material.vertexColors || color) throw new Error('Fast built-in unexpected RTS color attribute');
        }
        if (megColor) {
          const color=object.geometry.getAttribute('color');
          if (material.name==='Unlit red status and orange dial markings') {
            if (object.name!=='Material_batch_Unlit_red_status_and_orange_dial_markings'||!material.vertexColors||!color
              ||color.itemSize!==3||color.count!==object.geometry.getAttribute('position').count)throw new Error('Fast built-in MEG control color attribute');
            for(let i=0;i<color.count;i++)if([color.getX(i),color.getY(i),color.getZ(i)].some(v=>!Number.isFinite(v)||v<0||v>1))throw new Error('Fast built-in MEG invalid control RGB');
            megVertexColorMeshes++;
          } else if(material.vertexColors||color)throw new Error('Fast built-in unexpected MEG color attribute');
        }
        draws++; renderTriangles += triangles;
      }
      sources.add(material);
    }
    meshes.push(object);
  });
  if(xfx&&(xfxRoles.size!==0||draws!==3||renderTriangles!==500||sources.size!==3))throw Error('Fast built-in XFX three opaque batches');
  if(mshc&&(mshcRoles.size!==0||draws!==4||renderTriangles!==444||sources.size!==4))throw Error('Fast built-in MSHC four opaque batches');
  if(mgtx&&(mgtxRoles.size!==0||draws!==4||renderTriangles!==498||sources.size!==4))throw Error('Fast built-in MGTX four opaque batches');
  if(sar&&(sarOpaqueRoles.size!==0||glassMeshes.size!==1||draws!==4||renderTriangles!==486||sources.size!==4))throw Error('Fast built-in SAR exact four-batch contract');
  if(rft&&(rftRoles.size!==0||draws!==4||renderTriangles!==478||sources.size!==4))throw Error('Fast built-in RFT four opaque batches');
  if(billy&&(draws!==2||renderTriangles!==132||sources.size!==2))throw Error('Fast built-in BILLY two opaque batches');
  if(qt30h&&(draws!==4||renderTriangles!==216||sources.size!==4))throw Error('Fast built-in QT-30H four opaque batches');
  if(qt300&&(qt300Roles.size!==0||draws!==4||renderTriangles!==456||sources.size!==4))throw Error('Fast built-in QT-300 four opaque batches');
  if(webSpeeza&&(webSpeezaRoles.size!==0||draws!==4||renderTriangles!==384||sources.size!==4))throw Error('Fast built-in WebSpeeza four opaque batches');
  if(nocria&&(nocriaRoles.size!==0||draws!==4||renderTriangles!==468||sources.size!==4))throw Error('Fast built-in nocria four opaque batches');
  if(lateralGlass&&(lateralPanes.size!==0||glassMeshes.size!==3||lateralOpaqueMeshes!==1||draws!==4||renderTriangles!==(lateralNear?4072:488)||sources.size!==2))throw Error('Fast built-in showcase complete four-batch contract');
  if (allowGlass && (glassNames.size !== 0 || glassMeshes.size !== 2)) throw new Error('Fast built-in requires both original glass panes');
  if (rtsGlass && rtsVertexColorMeshes !== 1) throw new Error('Fast built-in RTS requires original vertex colors');
  if (megColor && megVertexColorMeshes !== 1) throw new Error('Fast built-in MEG requires original control vertex colors');
  if (draws === 0 || draws > spec.draws || renderTriangles > spec.triangles || sources.size > (allowGlass ? 5 : 4)) throw new Error('Fast built-in draw, triangle or material budget');
  const lit = new Map<THREE.Material, THREE.MeshLambertMaterial>();
  let darkFillMaterials=0;
  const glass = new Map<THREE.Material, THREE.MeshStandardMaterial>();
  for (const mesh of meshes) {
    const source = mesh.material as THREE.MeshStandardMaterial;
    if (glassMeshes.has(mesh)) {
      let material = glass.get(source);
      if (!material) {
        material = source.clone();
        delete material.userData.sharedResource;
        glass.set(source, material);
      }
      // Deliberately no geometry merge, renderOrder override, single-pass override or opacity change.
      mesh.material = material; mesh.castShadow = false; mesh.receiveShadow = false;
      continue;
    }
    let material = lit.get(source);
    if (!material) {
      // Preserve authored color separation and normals. A restrained diffuse response for the
      // metallic panels avoids a flat white silhouette without introducing specular shaders/maps.
      const metallic = THREE.MathUtils.clamp(source.metalness, 0, 1);
      const emissive=fastBuiltinPreviewEmissive(source.color,spec.presetId,enableDarkFill);
      // MIC-only ambient compensation trial: keep hue and dark/window order, no extra pass.
      if(spec.presetId==='hoshizaki-mic3a-min403'){
        if(source.name==='Control black polymer and recess proxy'||source.name==='Opaque smoked door window visual proxy')emissive.copy(source.color).multiplyScalar(.40);
        else if(source.name==='Satin stainless steel proxy')emissive.copy(source.color).multiplyScalar(.15);
      }
      // RT shell readability and BDS valid-floor trial; no effect on doors, fittings, or other assets.
      if((spec.presetId==='hoshizaki-rt120mncgml'||spec.presetId==='maruzen-bds156')&&source.name==='Satin stainless steel proxy')emissive.copy(source.color).multiplyScalar(.16);
      // FITTING WHITE COATING TRIAL: compensate underfilled matte coating only. The shared
      // diffuser remains an inert visual surface; no light source, optical mirror, or export change.
      if(spec.presetId==='storeexpress-61-427-34-1-white-curtainless'&&source.name==='Warm white coated wood panels and diffuser')emissive.copy(source.color).multiplyScalar(.16);
      if(emissive.r-source.color.r*.08>.001)darkFillMaterials++;
      material = new THREE.MeshLambertMaterial({
        color: source.color.clone().multiplyScalar(1 - 0.18 * metallic),
        emissive,
        vertexColors: (rtsGlass||megColor||lateralGlass) && source.vertexColors,
        side: source.side, toneMapped: true,
      });
      // A constant white emissive would wash out the black vertex-painted trim. The RGB
      // attribute participates in Lambert diffuse lighting, not emission.
      if ((rtsGlass||megColor||lateralGlass) && source.vertexColors||nocria||webSpeeza||mshc||xfx||qt300||qt30h||billy||rft||sar||mgtx) material.emissive.setRGB(0,0,0);
      lit.set(source, material);
    }
    mesh.material = material; mesh.castShadow = false; mesh.receiveShadow = false;
  }
  root.userData.fastBuiltinDraws = draws;
  root.userData.fastBuiltinRenderTriangles = renderTriangles;
  root.userData.fastBuiltinTransparentMeshes = glassMeshes.size;
  root.userData.fastBuiltinBytes = asset.byteLength;
  root.userData.fastBuiltinDarkFillMaterials=darkFillMaterials;
}

export type ImportedAssetRenderAudit = Readonly<{
  valid: boolean;
  reason: 'ok' | 'no-visible-mesh' | 'non-finite-bounds' | 'degenerate-bounds';
  renderableMeshCount: number;
  vertexCount: number;
  renderedTriangleCount: number;
  bounds: THREE.Box3;
}>;

/**
 * A syntactically valid GLB may contain only cameras, hidden meshes or zero-area placeholders.
 * Such assets must not hide the measured procedural proxy. Audit only visible, color-writing mesh
 * primitives and derive bounds from their own geometry so hidden authoring helpers cannot distort
 * normalization scale or pivot placement.
 */
export function inspectImportedAssetRenderability(root: THREE.Object3D): ImportedAssetRenderAudit {
  root.updateWorldMatrix(true, true);
  const bounds = new THREE.Box3();
  let renderableMeshCount = 0;
  let vertexCount = 0;
  let renderedTriangleCount = 0;
  let encounteredNonFiniteBounds = false;
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !objectAndAncestorsVisible(object, root)) return;
    const position = object.geometry.getAttribute('position');
    if (!position || position.count < 3) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    const visibleMaterial = materials.some((material) => material.visible && material.opacity > 0 && material.colorWrite);
    if (!visibleMaterial) return;
    let localBounds: THREE.Box3 | null = null;
    if (object instanceof THREE.SkinnedMesh || object instanceof THREE.InstancedMesh) {
      object.computeBoundingBox();
      localBounds = object.boundingBox;
    } else {
      if (object.geometry.boundingBox === null) object.geometry.computeBoundingBox();
      localBounds = object.geometry.boundingBox;
    }
    if (!localBounds || localBounds.isEmpty()) return;
    const worldBounds = localBounds.clone().applyMatrix4(object.matrixWorld);
    if (!boxIsFinite(worldBounds)) {
      encounteredNonFiniteBounds = true;
      bounds.min.set(Number.NaN, Number.NaN, Number.NaN);
      bounds.max.set(Number.NaN, Number.NaN, Number.NaN);
      return;
    }
    bounds.union(worldBounds);
    renderableMeshCount += 1;
    vertexCount += position.count;
    const instanceCount = object instanceof THREE.InstancedMesh ? Math.max(0, object.count) : 1;
    const primitiveIndexCount = object.geometry.index?.count ?? position.count;
    renderedTriangleCount += Math.floor(primitiveIndexCount / 3) * instanceCount;
  });
  if (renderableMeshCount === 0) {
    return Object.freeze({
      valid: false,
      reason: encounteredNonFiniteBounds ? 'non-finite-bounds' : 'no-visible-mesh',
      renderableMeshCount,
      vertexCount,
      renderedTriangleCount,
      bounds,
    });
  }
  if (!boxIsFinite(bounds)) return Object.freeze({ valid: false, reason: 'non-finite-bounds', renderableMeshCount, vertexCount, renderedTriangleCount, bounds });
  const size = bounds.getSize(new THREE.Vector3());
  if (Math.max(size.x, size.y, size.z) <= 1e-6) {
    return Object.freeze({ valid: false, reason: 'degenerate-bounds', renderableMeshCount, vertexCount, renderedTriangleCount, bounds });
  }
  return Object.freeze({ valid: true, reason: 'ok', renderableMeshCount, vertexCount, renderedTriangleCount, bounds });
}

function objectAndAncestorsVisible(object: THREE.Object3D, root: THREE.Object3D): boolean {
  let cursor: THREE.Object3D | null = object;
  while (cursor) {
    if (!cursor.visible) return false;
    if (cursor === root) return true;
    cursor = cursor.parent;
  }
  return false;
}

function boxIsFinite(box: THREE.Box3): boolean {
  return [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z].every(Number.isFinite);
}

/** Applies the same bounded oblique-view sampling quality as authored and procedural textures. */
export function configureImportedAssetTextureSampling(root: THREE.Object3D, maxAnisotropy: number): number {
  const anisotropy = THREE.MathUtils.clamp(
    Number.isFinite(maxAnisotropy) ? Math.round(maxAnisotropy) : 1,
    1,
    8,
  );
  const textures = new Set<THREE.Texture>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach((material) => Object.values(material as unknown as Record<string, unknown>).forEach((value) => {
      if (value instanceof THREE.Texture) textures.add(value);
    }));
  });
  textures.forEach((texture) => {
    texture.anisotropy = anisotropy;
    texture.userData = {
      ...texture.userData,
      importedAssetSampling: true,
      importedAssetAnisotropy: anisotropy,
    };
    texture.needsUpdate = true;
  });
  return textures.size;
}

/** Parses the exact authenticated byte buffer and records the result out-of-band.
 * Used by viewport and export; arbitrary GLB metadata cannot impersonate a verified record.
 */
export async function parseImportedGltfBuffer(buffer: ArrayBuffer): Promise<THREE.Group> {
  const verified = await authenticateVerifiedNativeAsset(buffer);
  const loader = new GLTFLoader();
  const gltf = await new Promise<Awaited<ReturnType<GLTFLoader['loadAsync']>>>((resolve, reject) => loader.parse(buffer, '', resolve, reject));
  prepareSharedGltfResources(gltf.scene);
  if (verified) verifiedNativeScenes.set(gltf.scene, verified);
  return gltf.scene;
}

function getCachedGltfScene(cache: Map<string, GltfCacheEntry>, asset: AssetModel): Promise<THREE.Group> {
  const signature = gltfAssetSignature(asset);
  const existing = cache.get(asset.id);
  if (existing?.signature === signature) return existing.promise;
  if (existing) existing.promise.then((scene) => disposeObject(scene, true)).catch(() => undefined);
  const loading = (async () => {
    const blob = await getAssetBlob(asset.storageKey);
    if (!blob) throw new Error(`GLB asset is unavailable: ${asset.id}`);
    return parseImportedGltfBuffer(await blob.arrayBuffer());
  })();
  const guarded = loading.catch((error: unknown) => {
    if (cache.get(asset.id)?.promise === guarded) cache.delete(asset.id);
    throw error;
  });
  cache.set(asset.id, { signature, promise: guarded });
  return guarded;
}

function prepareSharedGltfResources(root: THREE.Group): void {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.userData = { ...object.geometry.userData, sharedResource: true };
    const objectMaterials = Array.isArray(object.material) ? object.material : [object.material];
    objectMaterials.forEach((material) => {
      material.userData = { ...material.userData, sharedResource: true };
      Object.values(material as unknown as Record<string, unknown>).forEach((value) => {
        if (value instanceof THREE.Texture) value.userData = { ...value.userData, sharedResource: true };
      });
      if (material instanceof THREE.MeshStandardMaterial || material instanceof THREE.MeshPhysicalMaterial) {
        material.envMapIntensity = 0.82;
        material.needsUpdate = true;
      }
    });
  });
}

function pruneGltfCache(cache: Map<string, GltfCacheEntry>, assets: AssetModel[]): void {
  const signatures = new Map(
    assets
      .filter((asset) => asset.mimeType === 'model/gltf-binary')
      .map((asset) => [asset.id, gltfAssetSignature(asset)]),
  );
  cache.forEach((entry, assetId) => {
    if (signatures.get(assetId) === entry.signature) return;
    cache.delete(assetId);
    entry.promise.then((scene) => disposeObject(scene, true)).catch(() => undefined);
  });
}

function disposeGltfCache(cache: Map<string, GltfCacheEntry>): void {
  cache.forEach((entry) => entry.promise.then((scene) => disposeObject(scene, true)).catch(() => undefined));
  cache.clear();
}

function gltfAssetSignature(asset: AssetModel): string {
  return `${asset.id}:${asset.storageKey}:${asset.byteLength}:${asset.updatedAt}`;
}

function disposeObject(object: THREE.Object3D, disposeSharedResources = false, retainedMaterialOwners?:ReadonlySet<THREE.Material>): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  object.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry && (disposeSharedResources || !mesh.geometry.userData.sharedResource)) geometries.add(mesh.geometry);
    const material = mesh.material;
    if (Array.isArray(material)) material.forEach((item) => {
      if (disposeSharedResources || !item.userData.sharedResource) materials.add(item);
    });
    else if (material && (disposeSharedResources || !material.userData.sharedResource)) materials.add(material);
  });
  materials.forEach((material) => {
    Object.values(material as unknown as Record<string, unknown>).forEach((value) => {
      if (value instanceof THREE.Texture && (disposeSharedResources || !value.userData.sharedResource)) textures.add(value);
    });
  });
  textures.forEach((texture) => texture.dispose());
  materials.forEach((material) => {if(!retainedMaterialOwners?.has(material))material.dispose();});
  geometries.forEach((geometry) => geometry.dispose());
}

export interface DetailedExportSceneOptions {
  project: StoreProject;
  levels: Level[];
  verticalConnections?: VerticalConnection[];
  activeLevelId: string;
  zones: Zone[];
  fixtures: Fixture[];
  fixtureTypes: FixtureTypeDefinition[];
  obstacles: Obstacle[];
  walls: Wall[];
  openings: Opening[];
  ceilings: Ceiling[];
  materials: MaterialDefinition[];
  assets: AssetModel[];
  viewSettings: ViewSettings;
  maxAnisotropy?: number;
  sourceRoot?: THREE.Object3D;
  sourcePresentationState?: LevelPresentationState;
  loadGltfScene: (asset: AssetModel) => Promise<THREE.Group>;
  cancelSignal?: Promise<void>;
  floorMaterialFactory?: typeof createProceduralFloorMaterial;
}

export interface DetailedExportScene {
  root: THREE.Group;
  importedCount: number;
  failedImports: number;
  cancelled: boolean;
  dispose: () => void;
}

/** Builds an artifact-quality model independently from the viewport LOD. */
export async function createDetailedExportScene(options: DetailedExportSceneOptions): Promise<DetailedExportScene> {
  const root = new THREE.Group();
  root.name = 'Floorplan_DetailedExportModel';
  root.userData = { exportQuality: 'detailed', viewportIndependent: true };
  const helpers = new THREE.Group();
  buildStackedStoreModel(
    root,
    helpers,
    options.project,
    options.levels,
    options.activeLevelId,
    options.zones,
    options.fixtures,
    options.obstacles,
    options.walls,
    options.openings,
    options.ceilings,
    options.materials,
    options.viewSettings,
    'detailed',
    options.maxAnisotropy ?? 1,
    options.floorMaterialFactory,
    undefined,
    options.verticalConnections ?? [],
  );
  disposeObject(helpers);
  if (options.sourceRoot) {
    copyAuthoredTexturesForExport(options.sourceRoot, root, options.materials, options.sourcePresentationState);
  }

  // Capture the procedural proxies before imported objects are attached. A vendor GLB is
  // allowed to use names such as `Fixture_*`; hiding by name after import would otherwise
  // make legitimate authored meshes disappear from the artifact.
  const proceduralFixtures = new Map<string, THREE.Object3D[]>();
  root.traverse((object) => {
    const fixtureId = object.userData.selectableId as string | undefined;
    if (!fixtureId || object.userData.selectableType !== 'fixture' || !object.name.startsWith('Fixture_') || object.name.startsWith('Fixture_ContactShadow')) return;
    const objects = proceduralFixtures.get(fixtureId) ?? [];
    objects.push(object);
    proceduralFixtures.set(fixtureId, objects);
  });

  const requests = options.viewSettings.layers.fixtures
    ? fixtureImportRequestsForLod('detailed', options.fixtures, options.fixtureTypes, options.assets)
    : [];
  const sourcePromises = new Map<string, Promise<THREE.Group>>();
  const importedIds = new Set<string>();
  const completedImports: Array<{
    fixtureId: string;
    fixtureTypeId: string;
    assetId: string;
    requestIndex: number;
    root: THREE.Group;
  }> = [];
  let acceptingImports = true;
  const importWork = Promise.allSettled(requests.map(async ({ fixture, type, asset }, requestIndex) => {
    if (!asset) throw new Error(`GLB asset is unavailable for fixture type: ${type.id}`);
    let source = sourcePromises.get(asset.id);
    if (!source) {
      source = options.loadGltfScene(asset);
      sourcePromises.set(asset.id, source);
    }
    const loaded = await source;
    if (!acceptingImports) return;
    const importedRoot = createImportedFixtureRoot(
      loaded,
      fixture,
      type,
      asset,
      options.project,
      options.levels,
      options.fixtures,
      options.ceilings,
      options.maxAnisotropy ?? 1,
      options.walls,
      options.openings,
    );
    if (!acceptingImports) {
      disposeObject(importedRoot);
      return;
    }
    completedImports.push({ fixtureId: fixture.id, fixtureTypeId: type.id, assetId: asset.id, requestIndex, root: importedRoot });
  }));
  const outcome = options.cancelSignal
    ? await Promise.race([
      importWork.then((results) => ({ cancelled: false as const, results })),
      options.cancelSignal.then(() => ({ cancelled: true as const, results: [] as PromiseSettledResult<void>[] })),
    ])
    : { cancelled: false as const, results: await importWork };
  if (outcome.cancelled) {
    acceptingImports = false;
    completedImports.forEach((completed) => disposeObject(completed.root));
    completedImports.length = 0;
  } else {
    completedImports
      .sort((first, second) => first.fixtureId.localeCompare(second.fixtureId)
        || first.fixtureTypeId.localeCompare(second.fixtureTypeId)
        || first.assetId.localeCompare(second.assetId)
        || first.requestIndex - second.requestIndex)
      .forEach((completed) => {
        root.add(completed.root);
        importedIds.add(completed.fixtureId);
      });
  }
  importedIds.forEach((fixtureId) => proceduralFixtures.get(fixtureId)?.forEach((object) => { object.visible = false; }));
  const failedImports = outcome.cancelled
    ? Math.max(0, requests.length - importedIds.size)
    : outcome.results.filter((result) => result.status === 'rejected').length;
  let disposed = false;
  return {
    root,
    importedCount: importedIds.size,
    failedImports,
    cancelled: outcome.cancelled,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      disposeObject(root);
      root.clear();
    },
  };
}

export interface GlbExportStaging {
  root: THREE.Group;
  materials: Set<THREE.Material>;
  dispose: () => void;
}

export function createGlbExportStaging(
  modelRoot: THREE.Group,
  presentationState: LevelPresentationState,
  metadata: Record<string, unknown> = {},
): GlbExportStaging {
  const stagingRoot = cloneSkinnedObject(modelRoot) as THREE.Group;
  stagingRoot.userData = { ...stagingRoot.userData, ...metadata };
  const sourceObjects: THREE.Object3D[] = [];
  const stagingObjects: THREE.Object3D[] = [];
  modelRoot.traverse((object) => sourceObjects.push(object));
  stagingRoot.traverse((object) => stagingObjects.push(object));
  if (sourceObjects.length !== stagingObjects.length) throw new Error('3D export staging hierarchy mismatch.');
  const materialCache = new Map<THREE.Material, THREE.Material>();
  const materials = new Set<THREE.Material>();
  const textureCopies = new Map<THREE.Texture, THREE.Texture>();
  const drawable = (texture: THREE.Texture | null): THREE.Texture | null => {
    if (!texture || !(texture instanceof THREE.DataTexture) || typeof document === 'undefined') return texture;
    const existing = textureCopies.get(texture);
    if (existing) return existing;
    const copy = exportDrawableDataTexture(texture, () => document.createElement('canvas'));
    textureCopies.set(texture, copy);
    return copy;
  };
  const exportMaterial = (base: THREE.Material) => {
    const existing = materialCache.get(base);
    if (existing) return existing;
    const cloned = createGltfCompatibleMaterial(base);
    if (cloned instanceof THREE.MeshStandardMaterial) {
      if (cloned.metalnessMap !== cloned.roughnessMap) {
        cloned.metalnessMap = drawable(cloned.metalnessMap);
        cloned.roughnessMap = drawable(cloned.roughnessMap);
      }
      // The r185 exporter may invert normal-map channels for meshes without tangents,
      // using the same drawImage path. A canvas source preserves its pixel inputs.
      cloned.normalMap = drawable(cloned.normalMap);
    }
    cloned.opacity = Number(base.userData.cutawayBaseOpacity ?? base.opacity);
    cloned.depthWrite = Boolean(base.userData.cutawayBaseDepthWrite ?? base.depthWrite);
    cloned.transparent = Boolean(base.userData.cutawayBaseTransparent ?? base.transparent);
    cloned.alphaHash = Boolean(base.userData.cutawayBaseAlphaHash ?? base.alphaHash);
    cloned.clippingPlanes = [];
    cloned.clipShadows = false;
    cloned.needsUpdate = true;
    materialCache.set(base, cloned);
    materials.add(cloned);
    return cloned;
  };
  sourceObjects.forEach((source, index) => {
    const staged = stagingObjects[index];
    const rootRecord = presentationState.roots.get(source);
    if (rootRecord) staged.visible = rootRecord.baseVisible;
    const objectRecord = presentationState.objects.get(source);
    if (objectRecord?.baseVisible !== undefined) staged.visible = objectRecord.baseVisible;
    else if (objectRecord?.suppressInGhost) staged.visible = objectRecord.registeredVisible;
    if (source.userData.shellCutaway || source.userData.ceilingCutaway) staged.visible = true;
    if ((source.userData.frontFacadeCutaway || source.userData.sideFacadeCutaway) && frontFacadeCutawayBaseVisibility.has(source)) staged.visible=frontFacadeCutawayBaseVisibility.get(source)!;
    if (source.userData.exportExcluded) staged.visible = false;
    const sourceRenderable = source as THREE.Object3D & { material?: THREE.Material | THREE.Material[] };
    const stagedRenderable = staged as THREE.Object3D & { material?: THREE.Material | THREE.Material[] };
    const baseMaterial = objectRecord?.baseMaterial ?? sourceRenderable.material;
    if (!baseMaterial || !stagedRenderable.material) return;
    stagedRenderable.material = Array.isArray(baseMaterial)
      ? baseMaterial.map(exportMaterial)
      : exportMaterial(baseMaterial);
  });
  let disposed = false;
  return {
    root: stagingRoot,
    materials,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      materials.forEach((material) => material.dispose());
      materials.clear();
      textureCopies.forEach((texture) => texture.dispose());
      textureCopies.clear();
      stagingRoot.clear();
    },
  };
}

/** Temporarily removes non-authored presentation dressing from PNG/report rendering. */
export function hideVisualizationStagingForArtifact(root: THREE.Object3D): () => void {
  const previousVisibility = new Map<THREE.Object3D, boolean>();
  root.traverse((object) => {
    if (object.userData.visualizationOnly !== true) return;
    previousVisibility.set(object, object.visible);
    object.visible = false;
  });
  let restored = false;
  return () => {
    if (restored) return;
    restored = true;
    previousVisibility.forEach((visible, object) => { object.visible = visible; });
    previousVisibility.clear();
  };
}

export function exportGlbFromStaging(staging: GlbExportStaging, exporter = new GLTFExporter()): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    try {
      exporter.parse(
        staging.root,
        (result) => {
          staging.dispose();
          if (result instanceof ArrayBuffer) resolve(new Blob([deduplicateEmbeddedGlbImages(result)], { type: 'model/gltf-binary' }));
          else resolve(new Blob([JSON.stringify(result, null, 2)], { type: 'model/gltf+json' }));
        },
        (error) => {
          staging.dispose();
          reject(error);
        },
        { binary: true, onlyVisible: true, truncateDrawRange: true },
      );
    } catch (error) {
      staging.dispose();
      reject(error);
    }
  });
}

function pickSelectionFromEvent(
  event: { clientX: number; clientY: number },
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera | null,
  renderer: THREE.WebGLRenderer | null,
  modelRoot: THREE.Group | null,
  activeLevelId: string,
  levelDisplayMode: LevelDisplayMode,
): Selection {
  if (!camera || !renderer || !modelRoot) return null;
  const isolatedId=renderer.domElement.dataset.viewingIsolatedFixtureId;
  const roots = raycastRootsForLevel(modelRoot, activeLevelId).filter(root=>!isolatedId||!root.name.startsWith('Imported_')||root.userData.selectableId===isolatedId);

  const activeBounds = new THREE.Box3();
  roots.forEach((root) => activeBounds.expandByObject(root));
  const referenceDistance = activeBounds.isEmpty()
    ? undefined
    : camera.position.distanceTo(activeBounds.getCenter(new THREE.Vector3()));
  const raycaster = raycasterFromEvent(event, camera, renderer, referenceDistance);
  return raycaster
    .intersectObjects(roots, true)
    .filter((item) => isObjectRaycastable(item.object))
    .filter((item) => isLevelInteractive(levelDisplayMode, activeLevelId, objectLevelId(item.object)))
    .map((item) => resolveSelectionFromIntersection(item))
    .find((item): item is Selection => item !== null) ?? null;
}

/** Bounded view-only isolation, all members authenticated and currently visible. */
export function nativeFixtureIsolationTargets(root:THREE.Group|null,request:{id:string;ids:readonly string[]}):THREE.Object3D[]|null{
  if(!root||request.ids.length<2||request.ids.length>12||!request.ids.includes(request.id)||new Set(request.ids).size!==request.ids.length)return null;
  const imports=root.children.filter(c=>c.name.startsWith('Imported_'));
  if(imports.length!==request.ids.length||!imports.every(c=>c.visible&&c.userData.importedAssetScalePolicy==='manufacturer-envelope-native'&&typeof c.userData.fastBuiltinDraws==='number'&&request.ids.includes(c.userData.selectableId)))return null;
  if(new Set(imports.map(c=>c.userData.selectableId)).size!==imports.length)return null;
  return imports.filter(c=>c.userData.selectableId!==request.id);
}

export function raycastRootsForLevel(modelRoot: THREE.Group, activeLevelId: string): THREE.Object3D[] {
  return modelRoot.children.filter((child) => objectLevelId(child) === activeLevelId);
}

/** Three.js raycasting does not honor Object3D.visible; reject hidden/opt-out hits explicitly. */
export function isObjectRaycastable(object: THREE.Object3D): boolean {
  let cursor: THREE.Object3D | null = object;
  while (cursor) {
    if (!cursor.visible || cursor.userData.ignoreRaycast === true) return false;
    cursor = cursor.parent;
  }
  return true;
}

function objectLevelId(object: THREE.Object3D): string | undefined {
  let cursor: THREE.Object3D | null = object;
  while (cursor) {
    if (typeof cursor.userData.levelId === 'string') return cursor.userData.levelId;
    cursor = cursor.parent;
  }
  return undefined;
}

function floorPointFromEvent(
  event: { clientX: number; clientY: number },
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera | null,
  renderer: THREE.WebGLRenderer | null,
  project: StoreProject,
): { x: number; y: number } | null {
  if (!camera || !renderer) return null;
  const raycaster = raycasterFromEvent(event, camera, renderer);
  const point = new THREE.Vector3();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(project.floorElevation ?? 0));
  if (!raycaster.ray.intersectPlane(floor, point)) return null;
  return projectFromScenePoint(point, project);
}

function resolveWalkMovement(
  start: { x: number; y: number },
  delta: { x: number; y: number },
  radius: number,
  project: StoreProject,
  fixtures: Fixture[],
  obstacles: Obstacle[],
  walls: Wall[],
  openings: Opening[],
): { x: number; y: number } {
  const distance = Math.hypot(delta.x, delta.y);
  const steps = Math.max(1, Math.ceil(distance / 0.045));
  const step = { x: delta.x / steps, y: delta.y / steps };
  const current = { ...start };
  for (let index = 0; index < steps; index += 1) {
    const combined = { x: current.x + step.x, y: current.y + step.y };
    if (isWalkPositionValid(combined, radius, project, fixtures, obstacles, walls, openings)) {
      current.x = combined.x;
      current.y = combined.y;
      continue;
    }
    const axes = Math.abs(step.x) >= Math.abs(step.y)
      ? [{ x: step.x, y: 0 }, { x: 0, y: step.y }]
      : [{ x: 0, y: step.y }, { x: step.x, y: 0 }];
    axes.forEach((axis) => {
      const candidate = { x: current.x + axis.x, y: current.y + axis.y };
      if (isWalkPositionValid(candidate, radius, project, fixtures, obstacles, walls, openings)) {
        current.x = candidate.x;
        current.y = candidate.y;
      }
    });
  }
  return current;
}

function isWalkPositionValid(
  point: { x: number; y: number },
  radius: number,
  project: StoreProject,
  fixtures: Fixture[],
  obstacles: Obstacle[],
  walls: Wall[],
  openings: Opening[],
): boolean {
  const shell = shellPolygon(project);
  if (!pointInPolygon(point, shell, 0.0001)) return false;
  if (shell.some((start, index) => pointSegmentDistance(point, start, shell[(index + 1) % shell.length]).distance < radius)) return false;
  if (fixtures.some((fixture) => fixturePlacementMode(fixture) === 'floor' && circleIntersectsFixture(point, radius, fixture))) return false;
  if (obstacles.some((obstacle) => !['door', 'window'].includes(obstacle.kind) && circleIntersectsRect(point, radius, obstacle))) return false;
  return !walls.some((wall) => {
    if (wall.baseOffset > 0.35 || wall.height < 0.35) return false;
    const hit = pointSegmentDistance(point, wall.start, wall.end);
    if (hit.distance >= radius + wall.thickness / 2) return false;
    const wallLength = Math.hypot(wall.end.x - wall.start.x, wall.end.y - wall.start.y);
    const offset = hit.t * wallLength;
    const passable = openings.some((opening) => {
      if (opening.hostWallId !== wall.id || opening.sillHeight > 0.08 || opening.height < 1.75 || opening.kind === 'window') return false;
      const clearHalfWidth = Math.max(0, opening.width / 2 - radius);
      return Math.abs(offset - opening.offset) <= clearHalfWidth;
    });
    return !passable;
  });
}

function circleIntersectsFixture(point: { x: number; y: number }, radius: number, fixture: Fixture): boolean {
  const centerX = fixture.x + fixture.width / 2;
  const centerY = fixture.y + fixture.depth / 2;
  const angle = (-fixture.rotation * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = point.x - centerX;
  const dy = point.y - centerY;
  const localX = dx * cos - dy * sin;
  const localY = dx * sin + dy * cos;
  const closestX = THREE.MathUtils.clamp(localX, -fixture.width / 2, fixture.width / 2);
  const closestY = THREE.MathUtils.clamp(localY, -fixture.depth / 2, fixture.depth / 2);
  return Math.hypot(localX - closestX, localY - closestY) < radius;
}

function circleIntersectsRect(
  point: { x: number; y: number },
  radius: number,
  rect: { x: number; y: number; width: number; depth: number },
): boolean {
  const closestX = THREE.MathUtils.clamp(point.x, rect.x, rect.x + rect.width);
  const closestY = THREE.MathUtils.clamp(point.y, rect.y, rect.y + rect.depth);
  return Math.hypot(point.x - closestX, point.y - closestY) < radius;
}

function pointSegmentDistance(
  point: { x: number; y: number },
  start: { x: number; y: number },
  end: { x: number; y: number },
): { distance: number; t: number } {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared <= 0.000001
    ? 0
    : THREE.MathUtils.clamp(((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared, 0, 1);
  return { distance: Math.hypot(point.x - (start.x + dx * t), point.y - (start.y + dy * t)), t };
}

function raycasterFromEvent(
  event: { clientX: number; clientY: number },
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  renderer: THREE.WebGLRenderer,
  referenceDistance?: number,
): THREE.Raycaster {
  const rect = renderer.domElement.getBoundingClientRect();
  const pointer = new THREE.Vector2(
    ((event.clientX - rect.left) / rect.width) * 2 - 1,
    -((event.clientY - rect.top) / rect.height) * 2 + 1,
  );
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(pointer, camera);
  raycaster.params.Line.threshold = lineRaycastThreshold(camera, Math.max(1, rect.height), referenceDistance);
  return raycaster;
}

export function lineRaycastThreshold(
  camera: THREE.PerspectiveCamera | THREE.OrthographicCamera,
  viewportHeight: number,
  referenceDistance = 10,
): number {
  const safeHeight = Math.max(1, viewportHeight);
  const worldPerPixel = camera instanceof THREE.OrthographicCamera
    ? Math.abs(camera.top - camera.bottom) / Math.max(0.001, camera.zoom) / safeHeight
    : 2 * Math.max(camera.near, referenceDistance) * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) / safeHeight;
  return THREE.MathUtils.clamp(worldPerPixel * 4, 0.02, 0.08);
}

function projectFromScenePoint(point: THREE.Vector3, project: StoreProject): { x: number; y: number } {
  return { x: point.x + project.frontage / 2, y: point.z + project.depth / 2 };
}

function resolveSelection(object: THREE.Object3D): Selection {
  let cursor: THREE.Object3D | null = object;
  while (cursor) {
    const { selectableType, selectableId } = cursor.userData as { selectableType?: string; selectableId?: string };
    if (selectableId && selectableType === 'zone') return { type: 'zone', id: selectableId };
    if (selectableId && selectableType === 'fixture') return { type: 'fixture', id: selectableId };
    if (selectableId && selectableType === 'obstacle') return { type: 'obstacle', id: selectableId };
    if (selectableId && selectableType === 'wall') return { type: 'wall', id: selectableId };
    if (selectableId && selectableType === 'opening') return { type: 'opening', id: selectableId };
    if (selectableId && selectableType === 'ceiling') return { type: 'ceiling', id: selectableId };
    cursor = cursor.parent;
  }
  return null;
}

export function resolveSelectionFromIntersection(
  intersection: Pick<THREE.Intersection, 'object' | 'instanceId'>,
): Selection {
  if (intersection.object instanceof THREE.InstancedMesh && intersection.object.userData.fastFixtureBatch === true) {
    const fixtureIds = intersection.object.userData.fixtureIds as string[] | undefined;
    const fixtureId = intersection.instanceId === undefined ? undefined : fixtureIds?.[intersection.instanceId];
    if (fixtureId) return { type: 'fixture', id: fixtureId };
  }
  return resolveSelection(intersection.object);
}

function selectionLevelId3D(
  selection: Selection,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
  walls: Wall[],
  openings: Opening[],
  ceilings: Ceiling[],
): string | undefined {
  if (!selection) return undefined;
  if (selection.type === 'zone') return zones.find((item) => item.id === selection.id)?.levelId;
  if (selection.type === 'fixture') return fixtures.find((item) => item.id === selection.id)?.levelId;
  if (selection.type === 'obstacle') return obstacles.find((item) => item.id === selection.id)?.levelId;
  if (selection.type === 'wall') return walls.find((item) => item.id === selection.id)?.levelId;
  if (selection.type === 'ceiling') return ceilings.find((item) => item.id === selection.id)?.levelId;
  const opening = openings.find((item) => item.id === selection.id);
  return opening ? walls.find((item) => item.id === opening.hostWallId)?.levelId : undefined;
}

function getEditableOrigin(
  selection: Exclude<Selection, null>,
  zones: Zone[],
  fixtures: Fixture[],
  obstacles: Obstacle[],
): { x: number; y: number; locked: boolean } | null {
  if (selection.type === 'zone') {
    const zone = zones.find((item) => item.id === selection.id);
    return zone ? { x: zone.x, y: zone.y, locked: zone.locked } : null;
  }
  if (selection.type === 'fixture') {
    const fixture = fixtures.find((item) => item.id === selection.id);
    return fixture ? { x: fixture.x, y: fixture.y, locked: fixture.locked } : null;
  }
  const obstacle = obstacles.find((item) => item.id === selection.id);
  return obstacle ? { x: obstacle.x, y: obstacle.y, locked: obstacle.locked } : null;
}

function snapPlanValue(value: number, enabled: boolean, step: number): number {
  const snapped = enabled ? snapValue(value, step) : value;
  return Math.round(snapped * 1000) / 1000;
}

function normalizeRotation(value: number): number {
  return ((Math.round(value / 30) * 30) % 360 + 360) % 360;
}

function normalizeAngle(value: number): number {
  return Math.round((((value % 360) + 360) % 360) * 10) / 10;
}

function safeObjectName(value: string): string {
  return value.replace(/[^\p{L}\p{N}_-]+/gu, '_');
}

const LEVEL_DISPLAY_MODE_SESSION_KEY = 'floorplan:three-level-display-mode';

export function parseLevelDisplayMode(value: string | null | undefined): LevelDisplayMode {
  return value === 'active-only' || value === 'all' || value === 'ghost' ? value : 'ghost';
}

function readSessionLevelDisplayMode(): LevelDisplayMode {
  try {
    return parseLevelDisplayMode(typeof sessionStorage === 'undefined' ? null : sessionStorage.getItem(LEVEL_DISPLAY_MODE_SESSION_KEY));
  } catch {
    return 'ghost';
  }
}

function writeSessionLevelDisplayMode(mode: LevelDisplayMode): void {
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(LEVEL_DISPLAY_MODE_SESSION_KEY, mode);
  } catch {
    // Session storage is optional in privacy-restricted and sandboxed contexts.
  }
}
