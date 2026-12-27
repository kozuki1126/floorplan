import { describe, expect, it, vi } from 'vitest';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import JSZip from 'jszip';
import { authenticateVerifiedNativeAsset } from '../lib/verifiedImportRegistry';
import { builtinAssetForPreset, builtinManifestForPreset, getBuiltinAssetBlob } from '../lib/builtinAssets';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import {
  addAuthoredWalls,
  roundedBoxGeometry,
  facadeCornerClosureFootprints,
  createArchitecturalSiteContext,
  addFixtureSelectionOverlay,
  addValidationFocusOverlay3D,
  activateCandidateLevelPresentationState,
  applyLiveIsoComposition,
  applyArchitecturalMicrostructure,
  applyFixtureSelectionSurfaceCue,
  architecturalShapeSegmentsForPolicy,
  architecturalEnvironmentIntensityForTemplate,
  architecturalAtmosphereLowerColor,
  architecturalFogTransmittanceAtDistance,
  architecturalShadowMapType,
  architecturalContextGroundSize,
  architecturalSurfaceRepeatForDimensions,
  architecturalTextureDataCacheSize,
  applyLevelPresentation,
  applyFixtureContactShadowProfile,
  applyDetailedViewportShadowCasterBudget,
  apply3DKeyboardCameraCommand,
  attachImportedFixtureRootDeterministically,
  buildStackedStoreModel,
  calibrateArchitecturalFloorMaterial,
  calibratedToneMappingExposure,
  cameraLimitsForBounds,
  cameraForCapture,
  cameraForSceneCapture,
  CAMERA_FRAME_SAFE_NDC,
  candidateProgramPreparationAudit,
  candidateProgramStabilizationDecision,
  candidateRollbackFallbackLod,
  canReleaseDetailedEnhancements,
  canContinue3DGesture,
  canStart3DGesture,
  cycle3DSelection,
  ceilingCenterElevation,
  ceilingFootprint,
  collectAuthoredMaterialTargets,
  collectShaderCompileRepresentatives,
  collectUniqueTextureUploads,
  consolidateFixtureContactShadowsForViewport,
  commitCandidateLevelPresentationState,
  commitRetainedQualityScene,
  compileExactCandidateScene,
  collectRenderableBounds,
  copyAuthoredTexturesForExport,
  createCeilingSlabGeometry,
  createCandidateCompilationScene,
  createFastFixtureBatch,
  createSanitaryEnvelopeGeometry,
  createFastDiningTableGeometry,
  isKnownMeasuredChairProxy,
  isKnownMeasuredHighChairProxy,
  isKnownMeasuredIceMakerProxy,
  isKnownMeasuredDishwasherProxy,
  setFastFixtureFrontIndicatorsVisible,
  createDetailedExportScene,
  createArchitecturalAlbedoTexture,
  createArchitecturalFloorPresentationMap,
  createArchitecturalMicroTexture,
  createArchitecturalNormalTexture,
  createArchitecturalRoughnessTexture,
  createAtmosphereDome,
  createQuietTerrazzoAlbedoTexture,
  createSoftContactPatch,
  createGlbExportStaging,
  createImportedFixtureRoot,
  parseImportedGltfBuffer,
  nativeFixtureIsolationTargets,
  createLevelPresentationState,
  createLightingRig,
  createPassagePickProxy,
  createPolygonSlabGeometry,
  createProjectionCameraForBounds,
  createSelectionFootprintTubeOverlay,
  createSelectionOcclusionCue,
  createViewportEnvironmentResources,
  createArchitecturalEnvironmentTexture,
  createViewportFloorMaterial,
  quietFastOakAlbedo,
  classifyWebglRendererName,
  configureImportedAssetTextureSampling,
  cutawayCastShadowForFade,
  describeSceneReadiness,
  describe3DSelection,
  deriveVerticalFloorPenetrations3D,
  disposeLightingRigResources,
  effectiveRenderLod,
  exportGlbFromStaging,
  fastFixtureDisplayColor,
  fixtureImportRequestsForLod,
  fastBuiltinFixtureImportRequests,
  planFastBuiltinFixtureImports,
  settleFastBuiltinPreviews,
  prepareFastBuiltinPreview,
  canStageFocusedScaleNear,
  mergeFastShellOpaqueRows,
  fastBuiltinPreviewEmissive,
  fixtureUsesDistributedContactShadows,
  fitCameraForBounds,
  fitSelectedBoundsCurrentAngle,
  selectedCameraViewFrame,
  fixtureFrontFocusDirection,
  hasRetainableStoreModel,
  hasRenderableModelContent,
  hideVisualizationStagingForArtifact,
  isObjectRaycastable,
  pickSelectionFromEvent,
  raycastInteractiveHits,
  collectRayFixtureCandidatesFromHits,
  isLevelInteractive,
  isLevelVisible,
  inspectModelRenderState,
  inspectWebglRenderer,
  inspectCameraBoundsFraming,
  captureOverviewCameraPose,
  measuredFixtureFocusBounds,
  chooseInteriorFixtureFocus,
  enforceOverviewCameraPose,
  inspectImportedAssetRenderability,
  lineRaycastThreshold,
  normalizeDetailedViewportMaterials,
  parseLevelDisplayMode,
  PENDANT_POOL_VISUAL_PROFILE,
  prewarmArchitecturalTextureData,
  presentationEnhancementPrewarmTasks,
  presentationZoneSurface,
  filterCgPlanningZoneMeshes,
  raycastRootsForLevel,
  releaseViewportPresentationCpuCaches,
  renderedQualityStageForPolicy,
  renderCandidateRollbackFrame,
  rollbackCandidateLevelPresentationState,
  restoreLiveCameraFramingTelemetry,
  schedulePresentationPrewarmTasks,
  scheduleShaderCompileBatches,
  restoreLevelPresentation,
  resolveSelectionFromIntersection,
  sceneGeometrySignature,
  scheduleTextureUploads,
  selectionWorldUnitsPerPixel,
  SceneReadinessBarrier,
  selectable3DEntities,
  shouldRetainViewportEnvironmentResources,
  shouldRefitLiveCamera,
  shouldBuildDetailedSceneInSinglePass,
  setProceduralFixtureProxyVisibility,
  storeyHeightForScene,
  swapViewportSceneResourceRoots,
  suppressRenderableInGhostContext,
  texturePhaseFromMeters,
  textureUploadIdentity,
  ThreePreview,
  THREE_ARIA_KEY_SHORTCUTS,
  THREE_VISUAL_PROFILE,
  threeRendererParameters,
  threeQualitySwitchPhase,
  updateArchitecturalCutaway,
  updateLightingRig,
  updateFixtureSelectionSurfaceCues,
  updateFixtureSelectionOverlayForCamera,
  updateRetainedFixtureTransforms,
  validationFocusWorldTarget3D,
  WALK_CAMERA_VERTICAL_FOV,
  zoneUsesGeneratedWallArchitecture,
} from './ThreePreview';
import { createOpening, createWall, DEFAULT_MATERIALS, DEFAULT_VIEW_SETTINGS } from '../data/architecture';
import { createFixture } from '../data/fixtures';
import { createDefaultProject } from '../data/templates';
import { buildOpeningPlanGeometry } from '../lib/openingGeometry2D';
import { createRound12GoldenInitialLayoutSource } from '../lib/initialLayout';
import { deriveProgressiveDetailedCorePolicy, deriveRenderingPolicy } from '../lib/renderingPolicy';
import { deriveVerticalCirculationDesign } from '../lib/verticalCirculationDesign';
import { normalizeFootprintModelV4 } from '../lib/projectFootprintV4';
import {
  prewarmProceduralMaterialMapData,
  PROCEDURAL_PBR_MACRO_RESPONSE_GATES,
  PROCEDURAL_PBR_PRESETS,
  proceduralMaterialMapCacheSize,
} from '../lib/proceduralMaterialMaps';
import {
  FIXTURE_CONTACT_SHADOW_VISUAL_PROFILE,
} from '../lib/threeMaterials';
import { deriveExteriorOpeningPlans2D, type ExteriorOpeningPlan2D } from '../lib/storefrontPlan2D';
import { deriveFacadeDesign } from '../lib/facadeDesign';
import { resolveFacadeMaterialProfiles } from '../lib/facadeMaterialProfiles';
import { normalizeFacadeSpecification } from '../lib/facadeSettings';
import { FACADE_ACCENT_TINT_AUTHORITY_V1 } from '../lib/facadeAccentTintV1';
import type { AssetModel, Ceiling, CgGlbExportOptions, Fixture, FixtureTypeDefinition, Level, MaterialDefinition, Obstacle, Opening, Point, StoreProject, ValidationFocus, VerticalConnection, ViewSettings, Wall, Zone } from '../types';

function levelRoot(id: string, elevation: number): THREE.Group {
  const root = new THREE.Group();
  root.name = `Level_${id}`;
  root.userData = { levelId: id, levelElevation: elevation };
  return root;
}

function box(name: string, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
  mesh.name = name;
  return mesh;
}

function disposeTree(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh || object instanceof THREE.Line || object instanceof THREE.LineSegments)) return;
    geometries.add(object.geometry);
    const assigned = Array.isArray(object.material) ? object.material : [object.material];
    assigned.forEach((material) => materials.add(material));
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => material.dispose());
}

function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function boxCorners(bounds: THREE.Box3): THREE.Vector3[] {
  return [bounds.min.x, bounds.max.x].flatMap((x) =>
    [bounds.min.y, bounds.max.y].flatMap((y) =>
      [bounds.min.z, bounds.max.z].map((z) => new THREE.Vector3(x, y, z))));
}

function textureEdgeMismatchCount(texture: THREE.DataTexture): number {
  const image = texture.image as { data: Uint8Array; width: number; height: number };
  let mismatches = 0;
  const differs = (first: number, second: number) => {
    for (let channel = 0; channel < 4; channel += 1) {
      if (image.data[first + channel] !== image.data[second + channel]) mismatches += 1;
    }
  };
  for (let y = 0; y < image.height; y += 1) {
    differs((y * image.width) * 4, (y * image.width + image.width - 1) * 4);
  }
  for (let x = 0; x < image.width; x += 1) {
    differs(x * 4, ((image.height - 1) * image.width + x) * 4);
  }
  return mismatches;
}

function normalizedFootprintV4(value: unknown): NonNullable<StoreProject['footprint']> {
  const result = normalizeFootprintModelV4(value);
  if (!result.ok) throw new Error(result.issues.map((issue) => `${issue.path}:${issue.code}`).join(', '));
  return result.model;
}

describe('ThreePreview read-only interaction guards', () => {
  it('allows gesture start only for editable, unlocked content', () => {
    expect(canStart3DGesture(false, false)).toBe(true);
    expect(canStart3DGesture(false, true)).toBe(false);
    expect(canStart3DGesture(true, false)).toBe(false);
    expect(canStart3DGesture(true, true)).toBe(false);
  });

  it('blocks transient updates and commit as soon as read-only becomes active', () => {
    expect(canContinue3DGesture(false, true)).toBe(true);
    expect(canContinue3DGesture(false, false)).toBe(false);
    expect(canContinue3DGesture(true, true)).toBe(false);
    expect(canContinue3DGesture(true, false)).toBe(false);
  });
});

describe('ThreePreview keyboard access', () => {
  const layers: ViewSettings['layers'] = {
    spaces: true,
    walls: true,
    openings: true,
    ceilings: true,
    fixtures: true,
    obstacles: true,
    annotations: true,
    underlays: true,
  };

  it('cycles only visible selectable entities on the active level', () => {
    const candidates = selectable3DEntities(
      'active',
      [{ id: 'zone-active', levelId: 'active' }, { id: 'zone-other', levelId: 'other' }] as Zone[],
      [{ id: 'fixture-active', levelId: 'active' }] as Fixture[],
      [{ id: 'obstacle-active', levelId: 'active' }] as Obstacle[],
      [{ id: 'wall-active', levelId: 'active' }, { id: 'wall-other', levelId: 'other' }] as Wall[],
      [{ id: 'opening-active', hostWallId: 'wall-active' }, { id: 'opening-other', hostWallId: 'wall-other' }] as Opening[],
      [{ id: 'ceiling-active', levelId: 'active' }] as Ceiling[],
      { ...layers, ceilings: false },
    );

    expect(candidates).toEqual([
      { type: 'zone', id: 'zone-active' },
      { type: 'wall', id: 'wall-active' },
      { type: 'opening', id: 'opening-active' },
      { type: 'fixture', id: 'fixture-active' },
      { type: 'obstacle', id: 'obstacle-active' },
    ]);
    expect(cycle3DSelection(candidates, null, 1)).toEqual(candidates[0]);
    expect(cycle3DSelection(candidates, candidates[0], -1)).toEqual(candidates.at(-1));
    expect(cycle3DSelection([], null, 1)).toBeNull();
  });

  it('keeps opening selection aligned with its independent visible layer', () => {
    const candidates = selectable3DEntities(
      'active',
      [],
      [],
      [],
      [{ id: 'wall-active', levelId: 'active' }] as Wall[],
      [{ id: 'opening-active', hostWallId: 'wall-active' }] as Opening[],
      [],
      { ...layers, walls: false, openings: true },
    );
    expect(candidates).toEqual([{ type: 'opening', id: 'opening-active' }]);
  });

  it('zooms and orbits a focused camera without moving its target', () => {
    const target = new THREE.Vector3(0, 0, 0);
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 4, 10);
    const initialDistance = camera.position.distanceTo(target);

    expect(apply3DKeyboardCameraCommand(camera, target, '+', 1.2, 160)).toBe(true);
    expect(camera.position.distanceTo(target)).toBeLessThan(initialDistance);
    const afterZoom = camera.position.clone();
    expect(apply3DKeyboardCameraCommand(camera, target, 'e')).toBe(true);
    expect(camera.position.x).not.toBeCloseTo(afterZoom.x);
    expect(target).toEqual(new THREE.Vector3(0, 0, 0));
    expect(apply3DKeyboardCameraCommand(camera, target, 'n')).toBe(false);
  });

  it('advertises every implemented focused-canvas shortcut and announces selection state', () => {
    ['W', 'A', 'S', 'D', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Q', 'E', '+', '-', 'N', 'P', '[', ']', 'Home']
      .forEach((key) => expect(THREE_ARIA_KEY_SHORTCUTS.split(' ')).toContain(key));
    const lockedFixture = { ...createFixture('table4', 1, 1, 'active'), id: 'fixture-locked', name: '中央テーブル', locked: true };
    const entities = { zones: [], fixtures: [lockedFixture], obstacles: [], walls: [], openings: [], ceilings: [] };
    expect(describe3DSelection({ type: 'fixture', id: lockedFixture.id }, false, entities)).toBe('3D選択: 什器「中央テーブル」、ロック中');
    expect(describe3DSelection({ type: 'fixture', id: lockedFixture.id }, true, entities)).toBe('3D選択: 什器「中央テーブル」、読取専用（階ロック中）');
    expect(describe3DSelection({ type: 'fixture', id: lockedFixture.id }, true, entities, 'viewing')).toBe('3D選択: 什器「中央テーブル」、閲覧モード（編集保護）');
  });
});

describe('ThreePreview deterministic capture camera', () => {
  it('adapts a perspective clone without mutating the live camera', () => {
    const live = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    live.position.set(4, 5, 6);
    const capture = cameraForCapture(live, 16 / 9) as THREE.PerspectiveCamera;

    expect(capture).not.toBe(live);
    expect(capture.aspect).toBeCloseTo(16 / 9);
    expect(capture.position).toEqual(live.position);
    expect(live.aspect).toBe(1);
  });

  it('preserves orthographic vertical framing while adapting width', () => {
    const live = new THREE.OrthographicCamera(-2, 2, 3, -3, 0.1, 100);
    const capture = cameraForCapture(live, 16 / 9) as THREE.OrthographicCamera;

    expect(capture.top - capture.bottom).toBe(6);
    expect(capture.right - capture.left).toBeCloseTo(6 * 16 / 9);
    expect(live.left).toBe(-2);
    expect(live.right).toBe(2);
  });

  it('refits every 16:9 capture to the current visible bounds without mutating or drifting the live camera', () => {
    const project = createDefaultProject('retail');
    const bounds = new THREE.Box3(
      new THREE.Vector3(-18, 0, -11),
      new THREE.Vector3(22, 507, 14),
    );
    const live = new THREE.PerspectiveCamera(42, 1, 0.1, 90);
    live.position.set(3, 7, 9);
    live.lookAt(0, 0, 0);
    live.updateMatrixWorld(true);
    const livePosition = live.position.clone();
    const liveQuaternion = live.quaternion.clone();

    const first = cameraForSceneCapture(live, 16 / 9, project, 'iso', bounds) as THREE.PerspectiveCamera;
    const second = cameraForSceneCapture(live, 16 / 9, project, 'iso', bounds) as THREE.PerspectiveCamera;

    for (const corner of boxCorners(bounds)) {
      const projected = corner.clone().project(first);
      expect(Math.abs(projected.x)).toBeLessThanOrEqual(1.0001);
      expect(Math.abs(projected.y)).toBeLessThanOrEqual(1.0001);
      expect(projected.z).toBeGreaterThanOrEqual(-1.0001);
      expect(projected.z).toBeLessThanOrEqual(1.0001);
    }
    expect(first.aspect).toBeCloseTo(16 / 9);
    expect(first.far).toBeGreaterThan(500);
    expect(second.position).toEqual(first.position);
    expect(second.quaternion.angleTo(first.quaternion)).toBeLessThan(1e-10);
    expect(live.position).toEqual(livePosition);
    expect(live.quaternion.angleTo(liveQuaternion)).toBeLessThan(1e-7);
    expect(live.aspect).toBe(1);
    expect(live.far).toBe(90);
  });

  it('restores live framing telemetry after an artifact camera audit without mutating the live camera', () => {
    const project = createDefaultProject('retail');
    const bounds = new THREE.Box3(
      new THREE.Vector3(-project.frontage / 2, -0.16, -project.depth / 2),
      new THREE.Vector3(project.frontage / 2, project.ceilingHeight * 2, project.depth / 2),
    );
    const live = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 500);
    fitCameraForBounds(live, project, 'front', bounds, 16 / 9);
    const livePosition = live.position.clone();
    const liveQuaternion = live.quaternion.clone();
    const canvas = {
      dataset: {
        cameraFramed: 'false',
        cameraFrameSafe: 'false',
        cameraFrameReason: 'capture-camera-audit',
        cameraUserAdjusted: 'false',
      },
    } as unknown as HTMLCanvasElement;

    const audit = restoreLiveCameraFramingTelemetry(canvas, live, bounds, true);

    expect(audit.containsBounds).toBe(true);
    expect(audit.safeContainsBounds).toBe(true);
    expect(canvas.dataset.cameraFramed).toBe('true');
    expect(canvas.dataset.cameraFrameSafe).toBe('true');
    expect(canvas.dataset.cameraFrameReason).toBe('capture-restored');
    expect(canvas.dataset.cameraUserAdjusted).toBe('true');
    expect(Number(canvas.dataset.cameraFrameHorizontalMarginNdc)).toBeGreaterThan(0.08);
    expect(Number(canvas.dataset.cameraFrameVerticalMarginNdc)).toBeGreaterThan(0.08);
    expect(live.position).toEqual(livePosition);
    expect(live.quaternion.angleTo(liveQuaternion)).toBeLessThan(1e-10);
  });

  it('uses a restrained walkthrough lens, physical setback and downward composition', () => {
    const project = createDefaultProject('restaurant');
    const camera = new THREE.PerspectiveCamera(42, 945 / 630, 0.1, 500);
    const bounds = new THREE.Box3(
      new THREE.Vector3(-project.frontage / 2, -0.16, -project.depth / 2),
      new THREE.Vector3(project.frontage / 2, project.ceilingHeight, project.depth / 2),
    );
    const fit = fitCameraForBounds(camera, project, 'walk', bounds, 945 / 630);

    expect(camera.fov).toBe(WALK_CAMERA_VERTICAL_FOV);
    expect(camera.fov).toBeGreaterThanOrEqual(64);
    expect(camera.fov).toBeLessThanOrEqual(68);
    expect(camera.position.z - project.depth / 2).toBeGreaterThanOrEqual(0.38);
    expect(camera.position.z - project.depth / 2).toBeLessThanOrEqual(0.52);
    expect(fit.target.x).toBeCloseTo(camera.position.x);
    const rearWallTop = new THREE.Vector3(camera.position.x, project.ceilingHeight, -project.depth / 2).project(camera);
    const rearWallTopFromViewportTop = (1 - rearWallTop.y) / 2;
    expect(rearWallTopFromViewportTop).toBeGreaterThanOrEqual(0.28);
    expect(rearWallTopFromViewportTop).toBeLessThanOrEqual(0.36);
  });

  it('keeps the live isometric hero inside a 945px frame after editorial composition', () => {
    const project = createDefaultProject('restaurant');
    const bounds = new THREE.Box3(
      new THREE.Vector3(-project.frontage / 2, -0.16, -project.depth / 2),
      new THREE.Vector3(project.frontage / 2, project.ceilingHeight, project.depth / 2),
    );
    const camera = new THREE.PerspectiveCamera(42, 945 / 630, 0.1, 500);
    const fit = fitCameraForBounds(camera, project, 'iso', bounds, 945 / 630);
    applyLiveIsoComposition(camera, fit.target, bounds);
    const projectedX = boxCorners(bounds).map((corner) => corner.project(camera).x);
    const horizontalMarginPixels = (1 - Math.max(...projectedX.map(Math.abs))) * 945 / 2;

    expect(horizontalMarginPixels).toBeGreaterThanOrEqual(48);
  });

  it('fits the rotated, elevated measured fixture envelope without changing authored placement',()=>{
    const project=createDefaultProject('restaurant');
    const levels:Level[]=[{id:'active',name:'Ground',elevation:0,height:3.2,locked:false}];
    const support={...createFixture('counter',1,1,'active'),id:'support',x:1,y:1,width:2,depth:2,height:.85,rotation:0,placementMode:'floor' as const};
    const fixture={...createFixture('custom',1.5,1.5,'active'),id:'focus',x:1.5,y:1.5,width:.8,depth:.4,height:.2,rotation:90,placementMode:'surface' as const,supportFixtureId:support.id};
    const before=JSON.stringify(fixture);const bounds=measuredFixtureFocusBounds(fixture,project,levels,[support,fixture],[])!;
    expect(bounds.getSize(new THREE.Vector3()).toArray()).toEqual(expect.arrayContaining([expect.closeTo(.64,6),expect.closeTo(.44,6),expect.closeTo(1.04,6)]));
    expect(bounds.min.y).toBeCloseTo(.73,6);expect(bounds.max.y).toBeCloseTo(1.17,6);
    for(const camera of [new THREE.PerspectiveCamera(42,1.5,.1,500),new THREE.OrthographicCamera(-6,6,4,-4,.1,500)]){
      fitCameraForBounds(camera,project,'iso',bounds,1.5);expect(inspectCameraBoundsFraming(camera,bounds).safeContainsBounds).toBe(true);
    }
    expect(JSON.stringify(fixture)).toBe(before);
  });

  it('rejects only overview-lock clipping, restoring exact perspective and orthographic camera pose and target',()=>{
    const bounds=new THREE.Box3(new THREE.Vector3(-4,0,-3),new THREE.Vector3(4,3,3));
    const project=createDefaultProject('restaurant');
    for(const camera of [new THREE.PerspectiveCamera(42,1.5,.1,500),new THREE.OrthographicCamera(-6,6,4,-4,.1,500)]){
      const fit=fitCameraForBounds(camera,project,'iso',bounds,1.5),target=fit.target;
      expect(inspectCameraBoundsFraming(camera,bounds).safeContainsBounds).toBe(true);
      const saved=captureOverviewCameraPose(camera,target);
      if(camera instanceof THREE.PerspectiveCamera)camera.position.lerp(target,.94);else camera.zoom*=20;
      expect(enforceOverviewCameraPose(camera,target,bounds,saved)).toBe(false);
      expect(camera.position.toArray()).toEqual(saved.position.toArray());expect(camera.quaternion.toArray()).toEqual(saved.quaternion.toArray());
      expect(camera.zoom).toBe(saved.zoom);expect(target.toArray()).toEqual(saved.target.toArray());
      expect(inspectCameraBoundsFraming(camera,bounds).safeContainsBounds).toBe(true);
      expect(enforceOverviewCameraPose(camera,target,bounds,saved)).toBe(true);
    }
  });

  it('coalesces only exactly adjacent same-row shell cells; preserves integer area and aperture coverage',()=>{
    const cells=[{startStationMm:0,endStationMm:4,bottomMm:0,topMm:3},{startStationMm:4,endStationMm:10,bottomMm:0,topMm:3},
      {startStationMm:0,endStationMm:4,bottomMm:3,topMm:7},{startStationMm:6,endStationMm:10,bottomMm:3,topMm:7},
      {startStationMm:0,endStationMm:4,bottomMm:7,topMm:10},{startStationMm:4,endStationMm:6,bottomMm:7,topMm:10},{startStationMm:6,endStationMm:10,bottomMm:7,topMm:10}];
    const before=JSON.stringify(cells),merged=mergeFastShellOpaqueRows(cells);
    expect(merged).toHaveLength(4);expect(JSON.stringify(cells)).toBe(before);
    for(let x=0;x<10;x++)for(let y=0;y<10;y++){
      const count=(list:typeof cells)=>list.filter(c=>x+.5>c.startStationMm&&x+.5<c.endStationMm&&y+.5>c.bottomMm&&y+.5<c.topMm).length;
      expect(count(merged)).toBe(count(cells));
    }
    const gap=mergeFastShellOpaqueRows([{startStationMm:0,endStationMm:4,bottomMm:0,topMm:5},{startStationMm:5,endStationMm:10,bottomMm:0,topMm:5}]);
    expect(gap).toHaveLength(2);
  });

  it('opens only an explicitly identified front wall while retaining side, rear, unknown and oblique faces, then restores regular camera behavior',()=>{
    const normals=[[0,1],[1,0],[0,-1],[.6,.8],undefined];
    const walls=normals.map((normal,i)=>{const mesh=box('w'+i,new THREE.MeshStandardMaterial({color:'#ffffff'}));mesh.userData={shellCutaway:true,cutawayNormal:normal,cutawayBaseCastShadow:true};mesh.castShadow=true;return mesh;});
    const camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(5,5,5);camera.lookAt(0,0,0);
    const targets=walls.map(object=>({object}));updateArchitecturalCutaway(targets,camera,'iso',new THREE.Vector3(),true);
    expect(walls.map(w=>w.visible)).toEqual([false,true,true,true,true]);expect(walls.map(w=>w.castShadow)).toEqual([false,true,true,true,true]);
    updateArchitecturalCutaway(targets,camera,'iso',new THREE.Vector3(),'right');expect(walls.map(w=>w.visible)).toEqual([true,false,true,true,true]);
    updateArchitecturalCutaway(targets,camera,'iso',new THREE.Vector3(),'front-right');expect(walls.map(w=>w.visible)).toEqual([false,false,true,true,true]);expect(walls.map(w=>w.castShadow)).toEqual([false,false,true,true,true]);
    const left=box('left',new THREE.MeshStandardMaterial());left.userData={shellCutaway:true,cutawayNormal:[-1,0]};updateArchitecturalCutaway([...targets,{object:left}],camera,'iso',new THREE.Vector3(),'left');expect(left.visible).toBe(false);expect(walls.every(w=>w.visible)).toBe(true);disposeTree(left);
    updateArchitecturalCutaway(targets,camera,'top',new THREE.Vector3(),false);expect(walls.every(w=>w.visible)).toBe(true);walls.forEach(disposeTree);
  });

  it('temporarily hides only an owned front facade group and restores its own visibility including GLB staging',()=>{
    const root=new THREE.Group(),front=new THREE.Group(),hidden=new THREE.Group(),side=new THREE.Group();
    front.name='FrontFacade';hidden.name='AlreadyHidden';side.name='SideFacade';front.userData.frontFacadeCutaway=true;hidden.userData.frontFacadeCutaway=true;hidden.visible=false;side.userData.sideFacadeCutaway='right';
    front.add(box('glass',new THREE.MeshStandardMaterial()));side.add(box('side-panel',new THREE.MeshStandardMaterial()));root.add(front,hidden,side);
    const camera=new THREE.PerspectiveCamera(42,1,.1,100);camera.position.set(3,3,3);
    const targets=[{object:front},{object:hidden},{object:side}];updateArchitecturalCutaway(targets,camera,'iso',new THREE.Vector3(),true);
    expect(front.visible).toBe(false);expect(hidden.visible).toBe(false);expect(side.visible).toBe(true);
    const staging=createGlbExportStaging(root,createLevelPresentationState());expect(staging.root.getObjectByName('FrontFacade')?.visible).toBe(true);expect(staging.root.getObjectByName('AlreadyHidden')?.visible).toBe(false);staging.dispose();
    updateArchitecturalCutaway(targets,camera,'iso',new THREE.Vector3(),'right');expect(front.visible).toBe(true);expect(hidden.visible).toBe(false);expect(side.visible).toBe(false);
    const rear=new THREE.Group(),left=new THREE.Group();rear.name='RearFacade';left.name='LeftFacade';left.userData.sideFacadeCutaway='left';root.add(rear,left);
    const bothTargets=[...targets,{object:left}];
    updateArchitecturalCutaway(bothTargets,camera,'iso',new THREE.Vector3(),'front-right');
    expect([front.visible,side.visible,left.visible,rear.visible,hidden.visible]).toEqual([false,false,true,true,false]);
    const bothStaging=createGlbExportStaging(root,createLevelPresentationState());expect(['FrontFacade','SideFacade','LeftFacade','RearFacade'].every(name=>bothStaging.root.getObjectByName(name)?.visible)).toBe(true);expect(bothStaging.root.getObjectByName('AlreadyHidden')?.visible).toBe(false);bothStaging.dispose();
    updateArchitecturalCutaway(bothTargets,camera,'iso',new THREE.Vector3(),'left');expect([front.visible,side.visible,left.visible,rear.visible]).toEqual([true,true,false,true]);
    updateArchitecturalCutaway(bothTargets,camera,'iso',new THREE.Vector3(),false);expect(left.visible).toBe(true);
    updateArchitecturalCutaway(targets,camera,'iso',new THREE.Vector3(),false);expect(front.visible).toBe(true);expect(hidden.visible).toBe(false);expect(side.visible).toBe(true);disposeTree(root);
  });

  it('cuts the camera-facing storefront in walk mode while retaining side walls', () => {
    const front = box('front', new THREE.MeshStandardMaterial({ color: '#ffffff' }));
    const side = box('side', new THREE.MeshStandardMaterial({ color: '#ffffff' }));
    front.userData = { shellCutaway: true, cutawayNormal: [0, 1] };
    side.userData = { shellCutaway: true, cutawayNormal: [-1, 0] };
    const camera = new THREE.PerspectiveCamera(67, 1.5, 0.1, 100);
    camera.position.set(0, 1.52, 7.5);
    const target = new THREE.Vector3(0, 0.72, 3.5);
    camera.lookAt(target);
    camera.updateMatrixWorld(true);

    updateArchitecturalCutaway([{ object: front }, { object: side }], camera, 'walk', target);
    expect(front.visible).toBe(false);
    expect(side.visible).toBe(true);
    updateArchitecturalCutaway([{ object: front }, { object: side }], camera, 'top', target);
    expect(front.visible).toBe(true);
    expect(side.visible).toBe(true);
    disposeTree(front);
    disposeTree(side);
  });

  it('keeps depth-tested geometry enabled and preflights a built model inside the capture frustum', () => {
    expect(threeRendererParameters()).toMatchObject({ depth: true, reversedDepthBuffer: false });

    const project = createDefaultProject('retail');
    const levels: Level[] = [{ id: 'active', name: 'Ground', elevation: 0, height: project.ceilingHeight, locked: false }];
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    const viewSettings: ViewSettings = {
      ...DEFAULT_VIEW_SETTINGS,
      showGrid: false,
      showEdges: false,
      showShadows: false,
      sectionBox: { ...DEFAULT_VIEW_SETTINGS.sectionBox },
      layers: { ...DEFAULT_VIEW_SETTINGS.layers },
    };
    buildStackedStoreModel(
      modelRoot, helperRoot, project, levels, 'active', [], [], [], [], [], [],
      DEFAULT_MATERIALS, viewSettings, 'detailed', 1,
      () => new THREE.MeshStandardMaterial({ color: '#999999' }),
    );
    const live = new THREE.PerspectiveCamera(42, 1, 0.1, 500);
    const capture = cameraForSceneCapture(
      live,
      16 / 9,
      project,
      'iso',
      collectRenderableBounds(modelRoot, project),
    ) as THREE.PerspectiveCamera;
    const state = inspectModelRenderState(modelRoot, capture, project);

    expect(modelRoot.visible).toBe(true);
    expect(modelRoot.children.filter((child) => child.visible)).not.toHaveLength(0);
    expect(state.visibleRenderableCount).toBeGreaterThan(0);
    expect(state.bounds.isEmpty()).toBe(false);
    expect(state.bounds.getSize(new THREE.Vector3()).length()).toBeGreaterThan(1);
    expect(state.cameraContainsBounds).toBe(true);
    expect(hasRetainableStoreModel(modelRoot, levels)).toBe(true);
    expect(updateRetainedFixtureTransforms(modelRoot, [], project, levels, [])).toBe(true);
    modelRoot.visible = false;
    expect(hasRetainableStoreModel(modelRoot, levels)).toBe(false);
    modelRoot.visible = true;

    const remountedEmptyRoot = new THREE.Group();
    expect(hasRetainableStoreModel(remountedEmptyRoot, levels)).toBe(false);
    expect(updateRetainedFixtureTransforms(remountedEmptyRoot, [], project, levels, [])).toBe(false);

    const clearedRoot = modelRoot.clone();
    clearedRoot.clear();
    expect(hasRetainableStoreModel(clearedRoot, levels)).toBe(false);
    expect(updateRetainedFixtureTransforms(clearedRoot, [], project, levels, [])).toBe(false);
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });
});

describe('ThreePreview multi-level presentation', () => {
  it('materializes authored stairs, elevator shafts/doors and facade components into the shared viewport/GLB scene graph', async () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [
      { id: 'ground', name: '1階', elevation: 0, height: 3.2, locked: false },
      { id: 'upper', name: '2階', elevation: 3.2, height: 3.2, locked: false },
    ];
    const verticalConnections: VerticalConnection[] = [
      {
        id: 'stair-render', name: '主階段', kind: 'stair', fromLevelId: 'ground', toLevelId: 'upper',
        from: { x: 3, y: 4 }, to: { x: 3, y: 4 }, width: 2.5, depth: 3.72,
        stairSpecification: { clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.168, riserCount: 19, landingDepth: 1.2, guardHeight: 1.1 },
        direction: 'both', accessible: false, locked: false,
      },
      {
        id: 'ev-render', name: 'バリアフリーEV', kind: 'elevator', fromLevelId: 'ground', toLevelId: 'upper',
        from: { x: 7, y: 4 }, to: { x: 7.01, y: 4.01 }, width: 2, depth: 2,
        elevatorSpecification: { shaftWidth: 2, shaftDepth: 2, carClearWidth: 1.4, carClearDepth: 1.4, doorClearWidth: 0.9, frontClearDepth: 1.5 },
        direction: 'both', accessible: true, locked: false,
      },
    ];
    const entrance: Zone = {
      id: 'ground-entrance',
      name: '正面入口',
      kind: 'entrance',
      levelId: 'ground',
      x: project.frontage / 2 - 1.1,
      y: project.depth - 1,
      width: 2.2,
      depth: 1,
      color: '#d9c7a6',
      locked: false,
      required: true,
      notes: '',
    };
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, levels, 'ground', [entrance], [], [], [], [], [],
      DEFAULT_MATERIALS, DEFAULT_VIEW_SETTINGS, 'detailed', 1,
      () => new THREE.MeshStandardMaterial({ color: '#999999' }), undefined, verticalConnections,
    );
    const nodes: THREE.Object3D[] = [];
    modelRoot.traverse((object) => nodes.push(object));
    expect(nodes.some((object) => object.name.startsWith('Vertical_Stair_') && object.userData.verticalConnectionId === 'stair-render')).toBe(true);
    expect(nodes.filter((object) => object.name.startsWith('Stair_Tread_'))).toHaveLength(17);
    expect(nodes.filter((object) => object.name.startsWith('Stair_Riser_'))).toHaveLength(19);
    const steelStringers = nodes.filter((object) => object.name.startsWith('Stair_SteelStringer_'));
    expect(steelStringers).toHaveLength(4);
    expect(steelStringers.every((object) => object.userData.stairConstructionType === 'steel-stringer'
      && object.userData.sourceGeometryUnit === 'mm')).toBe(true);
    expect(nodes.filter((object) => object.name.startsWith('Stair_RCWaistSlab_'))).toHaveLength(0);
    expect(nodes.filter((object) => object.name.startsWith('Stair_SteelLandingSupport_'))).toHaveLength(2);
    expect(nodes.filter((object) => object.name.startsWith('Stair_SteelLandingCrossSupport_'))).toHaveLength(2);
    const guardPosts = nodes.filter((object) => object.name.startsWith('Stair_GuardPost_'));
    expect(new Set(guardPosts.map((object) => object.userData.handrailSide))).toEqual(new Set(['left', 'right']));
    expect(guardPosts.every((object) => object.userData.postSpacingMm <= 900 && object.userData.maximumPostSpacingMm === 900)).toBe(true);
    expect(nodes.filter((object) => object.name.startsWith('Stair_HandrailExtension_'))).toHaveLength(8);
    expect(nodes.filter((object) => object.name.startsWith('Stair_HandrailExtension_')).every((object) => object.userData.extensionLengthMm === 300)).toBe(true);
    expect(nodes.filter((object) => object.name.startsWith('Stair_LandingHandrail_')).length).toBeGreaterThanOrEqual(6);
    expect(nodes.filter((object) => object.name.startsWith('Stair_UpperLandingGuard_'))).toHaveLength(1);
    expect(nodes.filter((object) => object.name.startsWith('Stair_UpperLandingRail_'))).toHaveLength(4);
    const turnaroundRails = nodes.filter((object) => object.name.startsWith('Stair_UpperLandingTurnaroundRail_'));
    expect(turnaroundRails).toHaveLength(2);
    expect(new Set(turnaroundRails.map((object) => object.userData.guardRailLevel))).toEqual(new Set(['top', 'mid']));
    expect(turnaroundRails.every((object) => object.userData.guardedEdge === 'positive-z' && object.userData.accessEdge === 'negative-z')).toBe(true);
    expect(nodes.some((object) => object.name.startsWith('Vertical_ElevatorShaft_') && object.userData.verticalConnectionId === 'ev-render')).toBe(true);
    expect(nodes.filter((object) => object.name.startsWith('Elevator_Door_'))).toHaveLength(4);
    expect(nodes.filter((object) => object.name.startsWith('Elevator_DoorCenterJoint_'))).toHaveLength(2);
    expect(nodes.filter((object) => object.name.startsWith('Elevator_DoorPocketJoint_'))).toHaveLength(4);
    expect(nodes.filter((object) => object.name.startsWith('Elevator_VisibleFrame'))).toHaveLength(6);
    const callPanels = nodes.filter((object) => object.userData.verticalRole === 'elevator-call-panel');
    const floorIndicators = nodes.filter((object) => object.userData.verticalRole === 'elevator-floor-indicator');
    expect(callPanels).toHaveLength(2);
    expect(floorIndicators).toHaveLength(2);
    expect(callPanels.every((object) => object.userData.mountingHeightMm === 1_050
      && object.userData.mountingRangeMinimumMm === 900
      && object.userData.mountingRangeMaximumMm === 1_200
      && object.userData.detailEmissionEnabled === true
      && object.userData.bevelEnhanced === true)).toBe(true);
    expect(new Set(floorIndicators.map((object) => object.userData.floorLabel))).toEqual(new Set(['1階', '2階']));
    const detailedDeviceIds = [...callPanels, ...floorIndicators].map((object) => object.userData.verticalElementId as string).sort();
    expect(new Set(detailedDeviceIds).size).toBe(4);
    expect(nodes.filter((object) => object.name.startsWith('Elevator_DirectionLamp_'))).toHaveLength(4);
    expect(nodes.filter((object) => object.name.startsWith('Elevator_FloorDisplaySegment_'))).toHaveLength(14);
    expect(nodes.some((object) => object.name.startsWith('Elevator_Car_') && object.userData.elevatorCar === true)).toBe(true);
    expect(nodes.some((object) => object.name.startsWith('Facade_') && object.userData.facadeDesign === true)).toBe(true);
    expect(nodes.some((object) => object.userData.sourceGeometryUnit === 'mm')).toBe(true);
    const upperLevelModel = nodes.find((object) => object.userData.levelId === 'upper' && object.name.startsWith('Level_Model_'));
    const upperFloor = upperLevelModel?.getObjectByName('Shell_Floor') as THREE.Mesh | undefined;
    expect(upperFloor?.userData.verticalFloorPenetrationConnectionIds).toEqual(['ev-render', 'stair-render']);
    const floorShapes = (upperFloor?.geometry as THREE.ExtrudeGeometry | undefined)?.parameters.shapes;
    const upperFloorShape = Array.isArray(floorShapes) ? floorShapes[0] : floorShapes;
    expect(upperFloorShape?.holes).toHaveLength(2);
    const groundLevelModel = nodes.find((object) => object.userData.levelId === 'ground' && object.name.startsWith('Level_Model_'));
    const groundFloor = groundLevelModel?.getObjectByName('Shell_Floor') as THREE.Mesh | undefined;
    expect(groundFloor?.userData.verticalFloorPenetrationConnectionIds).toEqual(['ev-render']);
    const groundFloorShapes = (groundFloor?.geometry as THREE.ExtrudeGeometry | undefined)?.parameters.shapes;
    const groundFloorShape = Array.isArray(groundFloorShapes) ? groundFloorShapes[0] : groundFloorShapes;
    expect(groundFloorShape?.holes).toHaveLength(1);
    const stairDesign = deriveVerticalCirculationDesign(verticalConnections, levels).designs
      .find((design) => design.sourceConnectionId === 'stair-render');
    if (!stairDesign || stairDesign.kind !== 'stair') throw new Error('expected stair design');
    const stairPenetration = deriveVerticalFloorPenetrations3D([stairDesign])[0];
    expect(stairDesign.segments[0].flights.map((flight) => flight.runMm)).toEqual([2_520, 2_240]);
    expect(stairPenetration).toMatchObject({
      levelId: 'upper',
      accessEdge: 'negative-z',
      accessEdgeLocalMm: -1_580,
      guardedEdgeLocalMm: 1_860,
      arrivalFlightId: stairDesign.segments[0].flights[1].id,
    });
    expect(stairPenetration.polygon.map((point) => point.y)).toEqual([2.42, 2.42, 5.86, 5.86]);
    const stairGuard = nodes.find((object) => object.name === 'Stair_UpperLandingGuard_stair-render_upper');
    const stairThreshold = nodes.find((object) => object.name === 'Stair_FloorLanding_stair-render_upper');
    expect(stairGuard?.userData).toMatchObject({
      accessEdge: 'negative-z',
      accessEdgeLocalMm: -1_580,
      guardedEdgeLocalMm: 1_860,
      guardDepthMm: 3_440,
      arrivalFlightId: stairDesign.segments[0].flights[1].id,
    });
    modelRoot.updateMatrixWorld(true);
    const thresholdInGuard = stairGuard?.worldToLocal(stairThreshold!.getWorldPosition(new THREE.Vector3()));
    expect(thresholdInGuard).toBeDefined();
    expect(thresholdInGuard!.z + 0.6).toBeCloseTo(-1.58, 5);
    const accessTopRails = nodes.filter((object): object is THREE.Mesh => object instanceof THREE.Mesh
      && object.name.startsWith('Stair_UpperLandingAccessRail_')
      && object.userData.guardRailLevel === 'top');
    expect(accessTopRails.reduce((sum, rail) => sum + (rail.geometry as THREE.BoxGeometry).parameters.width, 0)).toBeCloseTo(1.3, 5);
    const overrun = upperLevelModel?.children.find((object) => object.userData.elevatorOverrunEnclosure === true);
    expect(overrun?.name).toBe('Vertical_ElevatorOverrun_ev-render_upper');
    expect(overrun?.userData).toMatchObject({
      verticalElementId: expect.stringContaining(':overrun:upper'),
      levelId: 'upper',
      centerXMm: 7010,
      centerYMm: 4010,
      enclosureHeightMm: 3800,
      sourceGeometryUnit: 'mm',
    });
    const overrunFaces = new Set(overrun?.children.map((child) => child.userData.elevatorEnclosureFace));
    expect(overrunFaces).toEqual(new Set(['left', 'right', 'back', 'front', 'roof-cap']));
    expect(overrun?.userData.frontEnclosureElementIds).toEqual([
      expect.stringContaining(':landing-enclosure:upper:front-left-sleeve'),
      expect.stringContaining(':landing-enclosure:upper:front-right-sleeve'),
      expect.stringContaining(':landing-enclosure:upper:door-overhead-wall'),
    ]);
    const pit = groundLevelModel?.children.find((object) => object.userData.elevatorPitEnclosure === true);
    expect(pit?.name).toBe('Vertical_ElevatorPit_ev-render_ground');
    expect(pit?.userData).toMatchObject({
      verticalElementId: expect.stringContaining(':pit:ground'),
      pitDepthMm: 1400,
      baseElevationMm: -1400,
      topElevationMm: 0,
      sourceGeometryUnit: 'mm',
    });
    expect(pit?.children.map((child) => child.userData.verticalRole)).toEqual(expect.arrayContaining([
      'elevator-pit-wall-left',
      'elevator-pit-wall-right',
      'elevator-pit-wall-back',
      'elevator-pit-wall-front',
      'elevator-pit-base-slab',
    ]));
    const landingRoots = nodes.filter((object) => object instanceof THREE.Group
      && object.name.startsWith('Vertical_ElevatorLanding_'));
    expect(landingRoots).toHaveLength(2);
    landingRoots.forEach((landingRoot) => {
      const ownedRoles = new Set(landingRoot.children.map((child) => child.userData.elevatorLandingFaceRole));
      expect(ownedRoles.has('front-left-sleeve')).toBe(true);
      expect(ownedRoles.has('front-right-sleeve')).toBe(true);
      expect(ownedRoles.has('door-overhead-wall')).toBe(true);
    });
    const landingFaceRoles = nodes
      .map((object) => object.userData.elevatorLandingFaceRole)
      .filter((role): role is string => typeof role === 'string');
    expect(landingFaceRoles.filter((role) => role === 'front-left-sleeve')).toHaveLength(2);
    expect(landingFaceRoles.filter((role) => role === 'front-right-sleeve')).toHaveLength(2);
    expect(landingFaceRoles.filter((role) => role === 'door-overhead-wall')).toHaveLength(2);
    const elevatorMeshes = nodes.filter((object): object is THREE.Mesh => object instanceof THREE.Mesh && object.userData.verticalKind === 'elevator');
    const elevatorElementIds = elevatorMeshes.map((mesh) => mesh.userData.verticalElementId);
    expect(elevatorElementIds.every((id) => typeof id === 'string' && id.length > 0)).toBe(true);
    expect(new Set(elevatorElementIds).size).toBe(elevatorElementIds.length);

    const presentationState = createLevelPresentationState();
    applyLevelPresentation(modelRoot, helperRoot, 'upper', 'active-only', presentationState);
    expect(upperLevelModel?.visible).toBe(true);
    expect(groundLevelModel?.visible).toBe(false);
    expect(overrun?.visible).toBe(true);
    modelRoot.updateMatrixWorld(true);
    const overrunBounds = new THREE.Box3().setFromObject(overrun!);
    expect(overrunBounds.max.y).toBeCloseTo(levels[1].elevation + 3.8, 5);
    restoreLevelPresentation(presentationState);

    const baseFacadeRoots = groundLevelModel?.children.filter((object) => object.userData.facadeDesign === true) ?? [];
    const topFacadeRoots = upperLevelModel?.children.filter((object) => object.userData.facadeDesign === true) ?? [];
    expect(baseFacadeRoots.length).toBeGreaterThan(0);
    expect(topFacadeRoots.length).toBeGreaterThan(0);
    expect(baseFacadeRoots.every((object) => object.userData.facadeStoreyRole === 'base')).toBe(true);
    expect(topFacadeRoots.every((object) => object.userData.facadeStoreyRole === 'top')).toBe(true);
    const topFacadeRoles: unknown[] = [];
    topFacadeRoots.forEach((facadeRoot) => facadeRoot.traverse((object) => topFacadeRoles.push(object.userData.facadeRole)));
    expect(topFacadeRoles).toContain('top-cornice');
    expect(topFacadeRoles).not.toContain('awning');
    expect(topFacadeRoles).not.toContain('sign-band');
    const entranceFrames = nodes.filter((object) => object.userData.facadeRole === 'entrance-vertical-frame');
    const entranceCanopies = nodes.filter((object) => object.userData.facadeRole === 'entrance-canopy');
    const entranceDoorLeaves = nodes.filter((object) => object.userData.facadeRole === 'entrance-door-leaf');
    expect(entranceFrames).toHaveLength(2);
    expect(entranceCanopies).toHaveLength(1);
    expect(entranceCanopies[0].userData).toEqual(expect.objectContaining({
      facadeAssemblyElementKind: 'canopy-top',
      facadeAssemblyLayer: 'canopy',
      projectionMm: 900,
      sourceOpeningId: expect.any(String),
    }));
    expect(entranceDoorLeaves).toHaveLength(2);
    expect(nodes.filter((object) => object.userData.facadeRole === 'awning')).toHaveLength(0);
    expect(entranceDoorLeaves.every((leaf) => leaf.userData.exteriorOpeningPlan === true && leaf.userData.openingLeafCount === 2)).toBe(true);
    expect(new Set(entranceDoorLeaves.map((leaf) => leaf.userData.facadeElementId)).size).toBe(2);
    const entranceStartMm = entranceFrames[0].userData.startStationMm as number;
    const entranceEndMm = entranceFrames[0].userData.endStationMm as number;
    const entranceElevationId = entranceFrames[0].userData.facadeElevationId as string;
    expect(entranceElevationId).toMatch(/^facade-elevation-/);
    expect(new Set(entranceFrames.map((frame) => frame.userData.facadeElevationId))).toEqual(new Set([entranceElevationId]));
    const baseFacadeCladding = nodes.filter((object) => object.userData.facadeStoreyRole === 'base'
      // Stations are elevation-local. Numerically overlapping stations on a side/rear/courtyard
      // elevation are different physical faces and must not be compared with the entrance cut.
      && object.userData.facadeElevationId === entranceElevationId
      && ['bay-panel', 'glazing', 'plinth', 'mullion'].includes(object.userData.facadeRole as string));
    baseFacadeCladding.forEach((element) => {
      if (typeof element.userData.stationMm === 'number') {
        expect(element.userData.stationMm <= entranceStartMm || element.userData.stationMm >= entranceEndMm).toBe(true);
        return;
      }
      const elementStartMm = element.userData.startStationMm as number;
      const elementEndMm = element.userData.endStationMm as number;
      expect(Math.max(0, Math.min(elementEndMm, entranceEndMm) - Math.max(elementStartMm, entranceStartMm))).toBe(0);
    });
    const fastRoot = new THREE.Group();
    const fastHelpers = new THREE.Group();
    buildStackedStoreModel(
      fastRoot, fastHelpers, project, levels, 'ground', [entrance], [], [], [], [], [],
      DEFAULT_MATERIALS, DEFAULT_VIEW_SETTINGS, 'fast', 1,
      () => new THREE.MeshStandardMaterial({ color: '#999999' }), undefined, verticalConnections,
    );
    const fastDevices: THREE.Object3D[] = [];
    fastRoot.traverse((object) => {
      if (object.userData.verticalRole === 'elevator-call-panel' || object.userData.verticalRole === 'elevator-floor-indicator') fastDevices.push(object);
    });
    expect(fastDevices.map((object) => object.userData.verticalElementId as string).sort()).toEqual(detailedDeviceIds);
    expect(fastDevices.every((object) => object.userData.detailEmissionEnabled === false && object.userData.bevelEnhanced === false)).toBe(true);

    const livePolicy = deriveRenderingPolicy({
      intent: 'viewing',
      viewSettings: DEFAULT_VIEW_SETTINGS,
      fixtureCount: 0,
      requestedLod: 'detailed',
      devicePixelRatio: 1,
      deviceMemoryGb: 16,
    });
    const liveBatchedRoot = new THREE.Group();
    const liveBatchedHelpers = new THREE.Group();
    buildStackedStoreModel(
      liveBatchedRoot, liveBatchedHelpers, project, levels, 'ground', [entrance], [], [], [], [], [],
      DEFAULT_MATERIALS, livePolicy.effectiveViewSettings, livePolicy.renderLod, 1,
      () => new THREE.MeshStandardMaterial({ color: '#999999' }), livePolicy, verticalConnections,
    );
    const verticalSemanticIds = (root: THREE.Object3D) => {
      const ids = new Set<string>();
      root.traverse((object) => {
        if (typeof object.userData.verticalElementId === 'string') ids.add(object.userData.verticalElementId);
        const source = object.userData.verticalGeometrySourcePartMetadata as Array<Record<string, unknown>> | undefined;
        source?.forEach((metadata) => {
          if (typeof metadata.verticalElementId === 'string') ids.add(metadata.verticalElementId);
        });
      });
      return [...ids].sort();
    };
    const liveVerticalBatches: THREE.Mesh[] = [];
    liveBatchedRoot.traverse((object) => {
      if (object instanceof THREE.Mesh && object.userData.verticalGeometryBatch === true) liveVerticalBatches.push(object);
    });
    expect(liveVerticalBatches.length).toBeGreaterThan(0);
    expect(verticalSemanticIds(liveBatchedRoot)).toEqual(verticalSemanticIds(modelRoot));
    liveVerticalBatches.forEach((batch) => {
      expect(batch.userData.verticalGeometryBatchVersion).toBe('material-local-merge-v1');
      expect(batch.userData.verticalGeometrySourcePartCount).toBeGreaterThanOrEqual(2);
      expect(batch.userData.verticalGeometrySourcePartMetadata).toHaveLength(
        batch.userData.verticalGeometrySourcePartCount as number,
      );
    });
    const originalVerticalRoots: THREE.Object3D[] = [];
    const liveVerticalRoots = new Map<string, THREE.Object3D>();
    modelRoot.traverse((object) => {
      if (object instanceof THREE.Group && object.userData.verticalCirculation === true && object.parent?.name.startsWith('Level_Model_')) {
        originalVerticalRoots.push(object);
      }
    });
    liveBatchedRoot.traverse((object) => {
      if (object instanceof THREE.Group && object.userData.verticalCirculation === true && object.parent?.name.startsWith('Level_Model_')) {
        liveVerticalRoots.set(object.name, object);
      }
    });
    expect(liveVerticalRoots.size).toBe(originalVerticalRoots.length);
    originalVerticalRoots.forEach((originalRoot) => {
      const liveRoot = liveVerticalRoots.get(originalRoot.name);
      expect(liveRoot, originalRoot.name).toBeDefined();
      const originalBounds = new THREE.Box3().setFromObject(originalRoot);
      const liveBounds = new THREE.Box3().setFromObject(liveRoot!);
      expect(liveBounds.min.distanceTo(originalBounds.min), `${originalRoot.name}:min`).toBeLessThan(1e-5);
      expect(liveBounds.max.distanceTo(originalBounds.max), `${originalRoot.name}:max`).toBeLessThan(1e-5);
    });

    const detailed = await createDetailedExportScene({
      project,
      levels,
      verticalConnections,
      activeLevelId: 'ground',
      zones: [entrance], fixtures: [], fixtureTypes: [], obstacles: [], walls: [], openings: [], ceilings: [],
      materials: DEFAULT_MATERIALS, assets: [], viewSettings: DEFAULT_VIEW_SETTINGS,
      loadGltfScene: async () => new THREE.Group(),
      floorMaterialFactory: () => new THREE.MeshStandardMaterial({ color: '#999999' }),
    });
    const exportNames: string[] = [];
    const exportedDeviceIds: string[] = [];
    detailed.root.traverse((object) => {
      exportNames.push(object.name);
      if (object.userData.verticalRole === 'elevator-call-panel' || object.userData.verticalRole === 'elevator-floor-indicator') {
        exportedDeviceIds.push(object.userData.verticalElementId as string);
      }
    });
    expect(exportNames.some((name) => name.startsWith('Vertical_Stair_'))).toBe(true);
    expect(exportNames.some((name) => name.startsWith('Vertical_ElevatorShaft_'))).toBe(true);
    expect(exportNames.some((name) => name.startsWith('Vertical_ElevatorOverrun_'))).toBe(true);
    expect(exportNames.some((name) => name.startsWith('Vertical_ElevatorPit_'))).toBe(true);
    expect(exportNames.some((name) => name.startsWith('Facade_'))).toBe(true);
    expect(exportNames.filter((name) => name.startsWith('Storefront_DoorLeaf_'))).toHaveLength(2);
    expect(exportedDeviceIds.sort()).toEqual(detailedDeviceIds);
    const exportedUpper = detailed.root.children.find((object) => object.userData.levelId === 'upper');
    expect(exportedUpper?.getObjectByName('Shell_Floor')?.userData.verticalFloorPenetrationConnectionIds).toEqual(['ev-render', 'stair-render']);
    detailed.dispose();
    disposeTree(liveBatchedRoot);
    disposeTree(liveBatchedHelpers);
    disposeTree(fastRoot);
    disposeTree(fastHelpers);
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('keeps an express EV shaft and slab openings continuous through a non-stop floor without inventing landing doors', async () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [
      { id: 'express-low', name: '1F', elevation: 0, height: 3, locked: false },
      { id: 'express-pass', name: '2F通過', elevation: 3, height: 3, locked: false },
      { id: 'express-high', name: '3F', elevation: 6, height: 3, locked: false },
    ];
    const connection: VerticalConnection = {
      id: 'express-ev', name: '直通EV', kind: 'elevator', fromLevelId: 'express-low', toLevelId: 'express-high',
      from: { x: 5, y: 5 }, to: { x: 5, y: 5 }, width: 2, depth: 2,
      servedLevelIds: ['express-low', 'express-high'],
      elevatorSpecification: {
        shaftWidth: 2, shaftDepth: 2, carClearWidth: 1.4, carClearDepth: 1.4,
        doorClearWidth: 0.9, frontClearDepth: 1.5, doorClearHeight: 2.1, carClearHeight: 2.3,
        pitDepth: 1.4, overrunHeight: 3.8, sillDepth: 0.16, sillGap: 0.03,
      },
      direction: 'both', accessible: true, locked: false,
    };
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, levels, 'express-low', [], [], [], [], [], [],
      DEFAULT_MATERIALS, DEFAULT_VIEW_SETTINGS, 'detailed', 1,
      () => new THREE.MeshStandardMaterial({ color: '#999999' }), undefined, [connection],
    );
    const nodes: THREE.Object3D[] = [];
    modelRoot.traverse((object) => nodes.push(object));
    expect(nodes.filter((object) => object.name.startsWith('Vertical_ElevatorShaft_express-ev_'))).toHaveLength(2);
    expect(nodes.filter((object) => object.name.startsWith('Vertical_ElevatorLanding_express-ev_'))).toHaveLength(2);
    expect(nodes.filter((object) => object.name.startsWith('Elevator_Door_'))).toHaveLength(4);
    expect(nodes.some((object) => object.name.includes('express-pass') && object.name.startsWith('Vertical_ElevatorLanding_'))).toBe(false);
    const passLevel = modelRoot.children.find((object) => object.userData.levelId === 'express-pass');
    const lowLevel = modelRoot.children.find((object) => object.userData.levelId === 'express-low');
    const highLevel = modelRoot.children.find((object) => object.userData.levelId === 'express-high');
    expect(lowLevel?.getObjectByName('Shell_Floor')?.userData.verticalFloorPenetrationConnectionIds).toEqual(['express-ev']);
    expect(passLevel?.getObjectByName('Shell_Floor')?.userData.verticalFloorPenetrationConnectionIds).toEqual(['express-ev']);
    expect(highLevel?.getObjectByName('Shell_Floor')?.userData.verticalFloorPenetrationConnectionIds).toEqual(['express-ev']);
    expect(nodes.filter((object) => object.name.startsWith('Vertical_ElevatorPit_'))).toHaveLength(1);
    expect(nodes.filter((object) => object.name.startsWith('Vertical_ElevatorOverrun_'))).toHaveLength(1);

    const detailed = await createDetailedExportScene({
      project,
      levels,
      verticalConnections: [connection],
      activeLevelId: 'express-low',
      zones: [], fixtures: [], fixtureTypes: [], obstacles: [], walls: [], openings: [], ceilings: [],
      materials: DEFAULT_MATERIALS, assets: [], viewSettings: DEFAULT_VIEW_SETTINGS,
      loadGltfScene: async () => new THREE.Group(),
      floorMaterialFactory: () => new THREE.MeshStandardMaterial({ color: '#999999' }),
    });
    const viewportIds = new Set(nodes.flatMap((object) => (
      object.userData.verticalKind === 'elevator' && typeof object.userData.verticalElementId === 'string'
        ? [object.userData.verticalElementId as string]
        : []
    )));
    const exportIds = new Set<string>();
    detailed.root.traverse((object) => {
      if (object.userData.verticalKind === 'elevator' && typeof object.userData.verticalElementId === 'string') {
        exportIds.add(object.userData.verticalElementId as string);
      }
    });
    expect([...exportIds].sort()).toEqual([...viewportIds].sort());
    detailed.dispose();
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('centres every multi-storey stair segment between its own authored landing points in viewport and GLB', async () => {
    const project = { ...createDefaultProject('retail'), frontage: 12, depth: 10 };
    const levels: Level[] = [
      { id: 'shift-low', name: '1F', elevation: 0, height: 3, locked: false },
      { id: 'shift-mid', name: '2F', elevation: 3, height: 3, locked: false },
      { id: 'shift-high', name: '3F', elevation: 6, height: 3, locked: false },
    ];
    const connection: VerticalConnection = {
      id: 'shifted-stair', name: '段違い主階段', kind: 'stair', fromLevelId: 'shift-low', toLevelId: 'shift-high',
      from: { x: 3, y: 4 }, to: { x: 7, y: 4 }, width: 2.5, depth: 4,
      stairSpecification: { clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.167, riserCount: 36, landingDepth: 1.2, guardHeight: 1.1 },
      direction: 'both', accessible: false, locked: false,
    };
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, levels, 'shift-mid', [], [], [], [], [], [],
      DEFAULT_MATERIALS, DEFAULT_VIEW_SETTINGS, 'detailed', 1,
      () => new THREE.MeshStandardMaterial({ color: '#999999' }), undefined, [connection],
    );
    const stairRoots: THREE.Object3D[] = [];
    modelRoot.traverse((object) => {
      if (object.userData.verticalKind === 'stair' && typeof object.userData.verticalSegmentId === 'string'
        && object.name.startsWith('Vertical_Stair_')) stairRoots.push(object);
    });
    expect(stairRoots.map((root) => ({
      lower: root.userData.lowerLevelId,
      lowerX: root.userData.lowerCenterXMm,
      upperX: root.userData.upperCenterXMm,
      centerX: root.userData.centerXMm,
      centerY: root.userData.centerYMm,
      rotation: root.userData.rotationMilliDegrees,
    }))).toEqual([
      { lower: 'shift-low', lowerX: 3_000, upperX: 5_000, centerX: 4_000, centerY: 4_000, rotation: -90_000 },
      { lower: 'shift-mid', lowerX: 5_000, upperX: 7_000, centerX: 6_000, centerY: 4_000, rotation: -90_000 },
    ]);
    expect(stairRoots.map((root) => root.position.x)).toEqual([-2, 0]);
    expect(stairRoots.every((root) => root.rotation.y === Math.PI / 2)).toBe(true);

    const detailed = await createDetailedExportScene({
      project,
      levels,
      verticalConnections: [connection],
      activeLevelId: 'shift-mid',
      zones: [], fixtures: [], fixtureTypes: [], obstacles: [], walls: [], openings: [], ceilings: [],
      materials: DEFAULT_MATERIALS, assets: [], viewSettings: DEFAULT_VIEW_SETTINGS,
      loadGltfScene: async () => new THREE.Group(),
      floorMaterialFactory: () => new THREE.MeshStandardMaterial({ color: '#999999' }),
    });
    const exportCenters: number[] = [];
    detailed.root.traverse((object) => {
      if (object.name.startsWith('Vertical_Stair_shifted-stair_')) exportCenters.push(object.userData.centerXMm as number);
    });
    expect(exportCenters).toEqual([4_000, 6_000]);
    detailed.dispose();
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('builds an RC stair as thin treads and risers over continuous waist slabs without steel stringers', () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [
      { id: 'rc-low', name: '1F', elevation: 0, height: 3.2, locked: false },
      { id: 'rc-high', name: '2F', elevation: 3.2, height: 3.2, locked: false },
    ];
    const connection: VerticalConnection = {
      id: 'rc-stair', name: 'RC主階段', kind: 'stair', fromLevelId: 'rc-low', toLevelId: 'rc-high',
      from: { x: 3, y: 4 }, to: { x: 3, y: 4 }, width: 2.5, depth: 3.72,
      stairSpecification: {
        constructionType: 'rc-waist-slab', clearWidth: 1.2, treadDepth: 0.28,
        riserHeight: 0.168, riserCount: 19, landingDepth: 1.2, guardHeight: 1.1,
      },
      direction: 'both', accessible: false, locked: false,
    };
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, levels, 'rc-low', [], [], [], [], [], [],
      DEFAULT_MATERIALS, DEFAULT_VIEW_SETTINGS, 'detailed', 1,
      () => new THREE.MeshStandardMaterial({ color: '#999999' }), undefined, [connection],
    );
    const nodes: THREE.Object3D[] = [];
    modelRoot.traverse((object) => nodes.push(object));
    const waistSlabs = nodes.filter((object) => object.name.startsWith('Stair_RCWaistSlab_'));
    expect(waistSlabs).toHaveLength(2);
    expect(nodes.filter((object) => object.name.startsWith('Stair_SteelStringer_'))).toHaveLength(0);
    expect(nodes.filter((object) => object.name.startsWith('Stair_SteelLandingSupport_'))).toHaveLength(0);
    expect(waistSlabs.every((object) => object.userData.stairConstructionRole === 'rc-continuous-waist-slab'
      && object.userData.thicknessMm === 160
      && object.userData.sourceGeometryUnit === 'mm')).toBe(true);
    expect(new Set(waistSlabs.map((object) => object.userData.verticalElementId)).size).toBe(2);
    const landing = nodes.find((object) => object.name.startsWith('Stair_IntermediateLanding_'));
    expect(landing?.userData).toMatchObject({ stairConstructionType: 'rc-waist-slab', stairConstructionRole: 'rc-landing-slab', thicknessMm: 160 });
    const treads = nodes.filter((object): object is THREE.Mesh => object instanceof THREE.Mesh && object.name.startsWith('Stair_Tread_'));
    expect(treads).toHaveLength(17);
    expect(treads.every((mesh) => (mesh.geometry as THREE.BoxGeometry).parameters.height === 0.045
      && mesh.userData.stairConstructionRole === 'rc-tread-finish')).toBe(true);
    const terminalRisers = nodes.filter((object): object is THREE.Mesh => object instanceof THREE.Mesh
      && object.name.startsWith('Stair_Riser_') && object.userData.terminalRiser === true);
    expect(terminalRisers).toHaveLength(2);
    const result = deriveVerticalCirculationDesign([connection], levels).designs[0];
    if (!result || result.kind !== 'stair') throw new Error('expected RC stair design');
    expect(result.constructionType).toBe('rc-waist-slab');
    terminalRisers.forEach((riser) => {
      const flight = result.segments[0].flights.find((candidate) => candidate.id === riser.userData.verticalFlightId);
      expect(flight).toBeDefined();
      const top = riser.position.y + (riser.geometry as THREE.BoxGeometry).parameters.height / 2;
      expect(top).toBeCloseTo((flight!.endElevationMm - result.servedLevels[0].elevationMm) / 1_000, 6);
    });
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('fails closed for a low-rise one-flight proposal in viewport and GLB', async () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [
      { id: 'low', name: 'Lower', elevation: 0, height: 2.4, locked: false },
      { id: 'high', name: 'Upper', elevation: 0.5, height: 3, locked: false },
    ];
    const connection: VerticalConnection = {
      id: 'single-flight',
      name: 'Single flight',
      kind: 'stair',
      fromLevelId: 'low',
      toLevelId: 'high',
      from: { x: 3, y: 4 },
      to: { x: 3, y: 4 },
      width: 2,
      depth: 2,
      stairSpecification: {
        clearWidth: 1.2,
        treadDepth: 0.28,
        riserHeight: 0.168,
        riserCount: 3,
        landingDepth: 1.2,
        guardHeight: 1.1,
      },
      direction: 'both',
      accessible: false,
      locked: false,
    };
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, levels, 'high', [], [], [], [], [], [],
      DEFAULT_MATERIALS, DEFAULT_VIEW_SETTINGS, 'detailed', 1,
      () => new THREE.MeshStandardMaterial({ color: '#999999' }), undefined, [connection],
    );
    expect(modelRoot.getObjectByName('Vertical_Stair_single-flight')).toBeUndefined();
    expect(modelRoot.getObjectByName('Stair_IntermediateLanding_single-flight_1')).toBeUndefined();
    const report = deriveVerticalCirculationDesign([connection], levels);
    expect(report.designs).toHaveLength(0);
    expect(report.proposals).toHaveLength(1);
    expect(report.issues).toContainEqual(expect.objectContaining({
      code: 'stair.headroom.insufficient', fatal: true, connectionId: connection.id,
    }));
    expect(deriveVerticalFloorPenetrations3D(report.designs)).toEqual([]);

    const detailed = await createDetailedExportScene({
      project,
      levels,
      verticalConnections: [connection],
      activeLevelId: 'high',
      zones: [], fixtures: [], fixtureTypes: [], obstacles: [], walls: [], openings: [], ceilings: [],
      materials: DEFAULT_MATERIALS, assets: [], viewSettings: DEFAULT_VIEW_SETTINGS,
      loadGltfScene: async () => new THREE.Group(),
      floorMaterialFactory: () => new THREE.MeshStandardMaterial({ color: '#999999' }),
    });
    const exportedNames: string[] = [];
    detailed.root.traverse((object) => exportedNames.push(object.name));
    expect(exportedNames.some((name) => name.startsWith('Vertical_Stair_'))).toBe(false);
    expect(exportedNames.some((name) => name.startsWith('Stair_IntermediateLanding_'))).toBe(false);
    const exportedUpper = detailed.root.children.find((object) => object.userData.levelId === 'high');
    expect(exportedUpper?.getObjectByName('Shell_Floor')?.userData.verticalFloorPenetrationConnectionIds).toBeUndefined();
    detailed.dispose();
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('fails closed for outside and blocker-conflicted vertical footprints in viewport and GLB', async () => {
    const project = { ...createDefaultProject('retail'), frontage: 12, depth: 10 };
    const levels: Level[] = [
      { id: 'ground-safe', name: 'Ground', elevation: 0, height: 3.2, locked: false },
      { id: 'upper-safe', name: 'Upper', elevation: 3.2, height: 3.2, locked: false },
    ];
    const outsideStair: VerticalConnection = {
      id: 'stair-outside', name: 'Outside stair', kind: 'stair',
      fromLevelId: 'ground-safe', toLevelId: 'upper-safe',
      from: { x: 0.2, y: 0.2 }, to: { x: 0.2, y: 0.2 }, width: 2.5, depth: 3.72,
      stairSpecification: {
        clearWidth: 1.2, treadDepth: 0.28, riserHeight: 0.17,
        riserCount: 19, landingDepth: 1.2, guardHeight: 1.1,
      },
      direction: 'both', accessible: false, locked: false,
    };
    const blockedElevator: VerticalConnection = {
      id: 'ev-blocked', name: 'Blocked elevator', kind: 'elevator',
      fromLevelId: 'ground-safe', toLevelId: 'upper-safe',
      from: { x: 7, y: 4 }, to: { x: 7, y: 4 }, width: 2, depth: 2,
      elevatorSpecification: {
        shaftWidth: 2, shaftDepth: 2, carClearWidth: 1.4, carClearDepth: 1.35,
        doorClearWidth: 0.9, frontClearDepth: 1.5,
      },
      direction: 'both', accessible: true, locked: false,
    };
    const connections = [outsideStair, blockedElevator];
    const obstacle: Obstacle = {
      id: 'ev-shaft-column', name: 'Column in elevator shaft', kind: 'column', levelId: 'ground-safe',
      x: 6.7, y: 3.7, width: 0.5, depth: 0.5, locked: false,
    };
    const designReport = deriveVerticalCirculationDesign(connections, levels);
    expect(designReport.designs).toHaveLength(2);
    expect(designReport.issues.filter((issue) => issue.fatal)).toHaveLength(0);

    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, levels, 'ground-safe', [], [], [obstacle], [], [], [],
      DEFAULT_MATERIALS, DEFAULT_VIEW_SETTINGS, 'fast', 1,
      () => new THREE.MeshStandardMaterial({ color: '#999999' }), undefined, connections,
    );
    const viewportVerticalNodes: THREE.Object3D[] = [];
    modelRoot.traverse((object) => {
      if (object.userData.verticalCirculation === true) viewportVerticalNodes.push(object);
    });
    expect(viewportVerticalNodes).toHaveLength(0);
    expect(modelRoot.userData).toMatchObject({
      verticalCirculationSafety: 'blocked',
      blockedVerticalConnectionIds: ['ev-blocked', 'stair-outside'],
    });
    const viewportDiagnostics = modelRoot.userData.verticalCirculationDiagnostics as Array<{
      category: string;
      ruleId?: string;
      sourceConnectionId?: string;
      blocker?: { id: string };
    }>;
    expect(viewportDiagnostics).toEqual(expect.arrayContaining([
      expect.objectContaining({
        category: 'safety',
        ruleId: 'geometry.vertical.resolved-footprint.outside',
        sourceConnectionId: 'stair-outside',
      }),
      expect.objectContaining({
        category: 'safety',
        ruleId: 'geometry.vertical.resolved-footprint.obstacle-collision',
        sourceConnectionId: 'ev-blocked',
        blocker: { type: 'obstacle', id: obstacle.id },
      }),
    ]));
    const diagnosticHelpers = helperRoot.children.filter((child) => child.userData.verticalCirculationDiagnostic === true);
    expect(diagnosticHelpers).toHaveLength(modelRoot.userData.verticalCirculationDiagnosticCount as number);
    expect(diagnosticHelpers.every((child) => child.userData.exportExcluded === true && child.userData.ignoreRaycast === true)).toBe(true);
    const upperViewport = modelRoot.children.find((object) => object.userData.levelId === 'upper-safe');
    expect(upperViewport?.getObjectByName('Shell_Floor')?.userData.verticalFloorPenetrationConnectionIds ?? []).toEqual([]);

    const detailed = await createDetailedExportScene({
      project,
      levels,
      verticalConnections: connections,
      activeLevelId: 'ground-safe',
      zones: [], fixtures: [], fixtureTypes: [], obstacles: [obstacle], walls: [], openings: [], ceilings: [],
      materials: DEFAULT_MATERIALS, assets: [], viewSettings: DEFAULT_VIEW_SETTINGS,
      loadGltfScene: async () => new THREE.Group(),
      floorMaterialFactory: () => new THREE.MeshStandardMaterial({ color: '#999999' }),
    });
    const exportedVerticalNodes: THREE.Object3D[] = [];
    detailed.root.traverse((object) => {
      if (object.userData.verticalCirculation === true) exportedVerticalNodes.push(object);
    });
    expect(exportedVerticalNodes).toHaveLength(0);
    expect(detailed.root.userData).toMatchObject({
      exportQuality: 'detailed',
      verticalCirculationSafety: 'blocked',
      blockedVerticalConnectionIds: ['ev-blocked', 'stair-outside'],
    });
    expect(detailed.root.userData.verticalCirculationDiagnostics).toEqual(viewportDiagnostics);
    const upperExport = detailed.root.children.find((object) => object.userData.levelId === 'upper-safe');
    expect(upperExport?.getObjectByName('Shell_Floor')?.userData.verticalFloorPenetrationConnectionIds ?? []).toEqual([]);

    detailed.dispose();
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('keeps the two-leaf entrance and a fully clear plinth opening in fast LOD', () => {
    const project = createDefaultProject('retail');
    const level: Level = { id: 'active', name: 'Ground', elevation: 0, height: 3.2, locked: false };
    const entrance: Zone = {
      id: 'fast-entrance', name: 'Fast entrance', kind: 'entrance', levelId: level.id,
      x: project.frontage / 2 - 1, y: project.depth - 1, width: 2, depth: 1,
      color: '#d9c7a6', locked: false, required: true, notes: '',
    };
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, [level], level.id, [entrance], [], [], [], [], [],
      DEFAULT_MATERIALS, DEFAULT_VIEW_SETTINGS, 'fast', 1,
      () => new THREE.MeshStandardMaterial({ color: '#999999' }),
    );
    const nodes: THREE.Object3D[] = [];
    modelRoot.traverse((object) => nodes.push(object));
    const leaves = nodes.filter((object) => object.userData.facadeRole === 'entrance-door-leaf');
    expect(leaves).toHaveLength(2);
    expect(nodes.filter((object) => object.userData.facadeRole === 'entrance-door-handle')).toHaveLength(0);
    const frame = nodes.find((object) => object.userData.facadeRole === 'entrance-vertical-frame');
    expect(frame).toBeDefined();
    const openingStartMm = frame!.userData.startStationMm as number;
    const openingEndMm = frame!.userData.endStationMm as number;
    const plinth = nodes.filter((object) => object.userData.facadeRole === 'plinth');
    expect(plinth.length).toBeGreaterThan(0);
    plinth.forEach((segment) => {
      const startMm = segment.userData.startStationMm as number;
      const endMm = segment.userData.endStationMm as number;
      expect(Math.max(0, Math.min(endMm, openingEndMm) - Math.max(startMm, openingStartMm))).toBe(0);
    });
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('renders a no-entrance full-width awning only from the shared facade assembly', () => {
    const project = createDefaultProject('retail');
    const level: Level = { id: 'awning-base', name: 'Ground', elevation: 0, height: 3.2, locked: false };
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, [level], level.id, [], [], [], [], [], [],
      DEFAULT_MATERIALS, DEFAULT_VIEW_SETTINGS, 'detailed', 1,
      () => new THREE.MeshStandardMaterial({ color: '#999999' }),
    );
    const awnings: THREE.Object3D[] = [];
    modelRoot.traverse((object) => {
      if (object.userData.facadeRole === 'awning') awnings.push(object);
    });

    expect(awnings).toHaveLength(1);
    expect(awnings[0].userData).toEqual(expect.objectContaining({
      facadeAssemblyElementKind: 'canopy-top',
      facadeAssemblyLayer: 'canopy',
      facadeStoreyRole: 'base',
      projectionMm: 900,
      sourceOpeningId: undefined,
    }));
    expect(awnings[0].name).toContain('Facade_Assembly_canopy-top_');
    const legacyAwnings: THREE.Object3D[] = [];
    modelRoot.traverse((object) => {
      if (object.name.startsWith('Facade_Awning_')) legacyAwnings.push(object);
    });
    expect(legacyAwnings).toHaveLength(0);
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('retains every facade mullion stable id in fast LOD with detailed/GLB-equivalent semantics', () => {
    const baseProject = createDefaultProject('retail');
    const project: StoreProject = {
      ...baseProject,
      frontage: 30,
      depth: 10,
      facade: {
        ...baseProject.facade!,
        preferredBayWidth: 0.6,
        maximumBayWidth: 0.6,
      },
    };
    const level: Level = { id: 'facade-lod', name: 'Facade LOD', elevation: 0, height: 3.2, locked: false };
    const mullionIds = (lod: 'fast' | 'detailed') => {
      const modelRoot = new THREE.Group();
      const helperRoot = new THREE.Group();
      buildStackedStoreModel(
        modelRoot, helperRoot, project, [level], level.id, [], [], [], [], [], [],
        DEFAULT_MATERIALS, DEFAULT_VIEW_SETTINGS, lod, 1,
        () => new THREE.MeshStandardMaterial({ color: '#999999' }),
      );
      const ids: string[] = [];
      modelRoot.traverse((object) => {
        if (object.userData.facadeRole === 'mullion') ids.push(object.userData.facadeElementId as string);
      });
      disposeTree(modelRoot);
      disposeTree(helperRoot);
      return ids.sort();
    };

    const detailedIds = mullionIds('detailed');
    const fastIds = mullionIds('fast');
    expect(detailedIds.length).toBeGreaterThan(12);
    expect(new Set(detailedIds).size).toBe(detailedIds.length);
    expect(fastIds).toEqual(detailedIds);
  });

  it('cuts zone-derived and authored entrances through complex FootprintSet walls and facade cladding', () => {
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      frontage: 14,
      depth: 8,
      shellPolygon: [{ x: 0, y: 0 }, { x: 14, y: 0 }, { x: 0, y: 8 }],
      footprint: normalizedFootprintV4({
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'complex-opening-set',
          regions: [
            {
              id: 'main-region',
              outer: { id: 'main-outer', points: [{ x: 0, y: 0 }, { x: 8, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }] },
              holes: [{ id: 'main-hole', points: [{ x: 2, y: 2 }, { x: 2, y: 4 }, { x: 4, y: 4 }, { x: 4, y: 2 }] }],
            },
            {
              id: 'annex-region',
              outer: { id: 'annex-outer', points: [{ x: 10, y: 0 }, { x: 14, y: 0 }, { x: 14, y: 4 }, { x: 10, y: 4 }] },
              holes: [],
            },
          ],
        },
        levelOverrides: [],
      }),
    };
    const level: Level = { id: 'active', name: 'Ground', elevation: 0, height: 3.2, locked: false };
    const entrance: Zone = {
      id: 'complex-entrance', name: 'Complex entrance', kind: 'entrance', levelId: level.id,
      x: 5, y: 7, width: 2, depth: 1, color: '#d9c7a6', locked: false, required: true, notes: '',
    };
    const exteriorWall: Wall = {
      ...createWall(project, { x: 0, y: 8 }, { x: 4, y: 8 }, level.id),
      id: 'complex-authored-wall',
      name: 'Authored exterior storefront wall',
      thickness: 0.16,
      height: level.height,
    };
    const authoredOpening: Opening = {
      ...createOpening(exteriorWall, 'door'),
      id: 'complex-authored-door',
      name: 'Authored double sliding door',
      offset: 2,
      width: 1.2,
      height: 2.3,
      operation: 'sliding',
      leafCount: 2,
    };
    const authoredWindow: Opening = {
      ...createOpening(exteriorWall, 'window'),
      id: 'complex-authored-window',
      name: 'Authored exterior window',
      offset: 3.35,
      width: 0.7,
      height: 1.2,
      sillHeight: 0.9,
      operation: 'fixed',
      leafCount: undefined,
    };
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, [level], level.id, [entrance], [], [], [exteriorWall], [authoredOpening, authoredWindow], [],
      DEFAULT_MATERIALS, DEFAULT_VIEW_SETTINGS, 'fast', 1,
      () => new THREE.MeshStandardMaterial({ color: '#999999' }),
    );
    const nodes: THREE.Object3D[] = [];
    modelRoot.traverse((object) => nodes.push(object));
    const portals = nodes.filter((object) => object.userData.exteriorOpeningPlan === true && object instanceof THREE.Group);
    expect(portals).toHaveLength(3);
    expect(new Set(portals.map((portal) => portal.userData.exteriorOpeningSource))).toEqual(new Set(['authored', 'derived']));
    portals.forEach((portal) => {
      const leaves: THREE.Object3D[] = [];
      portal.traverse((object) => { if (object.userData.openingDoorLeaf === true) leaves.push(object); });
      expect(leaves).toHaveLength(portal.userData.openingKind === 'window' ? 0 : 2);
      const gapStart = portal.userData.gapStart as Point;
      const gapEnd = portal.userData.gapEnd as Point;
      const gapDx = gapEnd.x - gapStart.x;
      const gapDy = gapEnd.y - gapStart.y;
      const gapWidth = Math.hypot(gapDx, gapDy);
      const tangent = { x: gapDx / gapWidth, y: gapDy / gapWidth };
      const sameEdgeWalls = nodes.filter((object) => object instanceof THREE.Mesh
        && object.userData.footprintBoundary === true
        && object.userData.exteriorShellSolid === true
        && object.userData.shellEdgeIndex === portal.userData.shellEdgeIndex);
      expect(sameEdgeWalls.length).toBeGreaterThan(0);
      sameEdgeWalls.forEach((wall) => {
        const start = wall.userData.shellSegmentStart as Point;
        const end = wall.userData.shellSegmentEnd as Point;
        const first = (start.x - gapStart.x) * tangent.x + (start.y - gapStart.y) * tangent.y;
        const second = (end.x - gapStart.x) * tangent.x + (end.y - gapStart.y) * tangent.y;
        expect(Math.max(0, Math.min(Math.max(first, second), gapWidth) - Math.max(Math.min(first, second), 0))).toBe(0);
      });
    });
    expect(nodes.filter((object) => object.userData.exteriorOpeningVerticalRole === 'lintel')).toHaveLength(3);
    expect(nodes.filter((object) => object.userData.exteriorOpeningVerticalRole === 'sill')).toHaveLength(1);
    expect(nodes.some((object) => object.userData.facadeRole === 'entrance-canopy'
      && object.userData.sourceZoneId === entrance.id)).toBe(true);
    expect(nodes.some((object) => ['entrance-canopy', 'entrance-vertical-frame'].includes(object.userData.facadeRole as string)
      && object.userData.sourceOpeningId === authoredWindow.id)).toBe(false);
    const zoneFrame = nodes.find((object) => object.userData.facadeRole === 'entrance-vertical-frame'
      && object.userData.sourceZoneId === entrance.id);
    expect(zoneFrame).toBeDefined();
    const zoneStartMm = zoneFrame!.userData.startStationMm as number;
    const zoneEndMm = zoneFrame!.userData.endStationMm as number;
    nodes.filter((object) => object.userData.facadeStoreyRole === 'base'
      && object.userData.facadeEdgeId === zoneFrame!.userData.facadeEdgeId
      && ['bay-panel', 'glazing', 'plinth'].includes(object.userData.facadeRole as string))
      .forEach((element) => {
        const startMm = element.userData.startStationMm as number;
        const endMm = element.userData.endStationMm as number;
        expect(Math.max(0, Math.min(endMm, zoneEndMm) - Math.max(startMm, zoneStartMm))).toBe(0);
      });
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('preserves authored low and tall storey heights instead of visual clamping', () => {
    expect(storeyHeightForScene(1.8)).toBe(1.8);
    expect(storeyHeightForScene(9)).toBe(9);
    expect(storeyHeightForScene(30)).toBe(30);
    expect(storeyHeightForScene(Number.NaN)).toBe(3);
    expect(storeyHeightForScene(0)).toBe(3);
  });

  it('hides only non-active levels in active-only mode', () => {
    expect(isLevelVisible('active-only', true)).toBe(true);
    expect(isLevelVisible('active-only', false)).toBe(false);
    expect(isLevelVisible('ghost', false)).toBe(true);
    expect(isLevelVisible('all', false)).toBe(true);
  });

  it('limits interaction to the active level in every display mode', () => {
    expect(isLevelInteractive('ghost', 'level_active', 'level_active')).toBe(true);
    expect(isLevelInteractive('ghost', 'level_active', 'level_other')).toBe(false);
    expect(isLevelInteractive('active-only', 'level_active', 'level_other')).toBe(false);
    expect(isLevelInteractive('all', 'level_active', 'level_other')).toBe(false);
    expect(isLevelInteractive('all', 'level_active')).toBe(true);
  });

  it('pre-filters raycast roots before any non-active geometry intersection', () => {
    const modelRoot = new THREE.Group();
    const active = levelRoot('level_active', 0);
    const inactive = levelRoot('level_other', 3);
    const activeImport = levelRoot('level_active', 0);
    activeImport.name = 'Imported_active';
    const unscoped = new THREE.Group();
    modelRoot.add(active, inactive, activeImport, unscoped);

    expect(raycastRootsForLevel(modelRoot, 'level_active')).toEqual([active, activeImport]);
  });

  it('rejects invisible and ignoreRaycast hits even though Three raycasting returns them', () => {
    const root = new THREE.Group();
    const material = new THREE.MeshBasicMaterial();
    const mesh = box('candidate', material);
    root.add(mesh);
    root.updateMatrixWorld(true);
    const raycaster = new THREE.Raycaster(new THREE.Vector3(0, 0, 3), new THREE.Vector3(0, 0, -1));

    root.visible = false;
    expect(raycaster.intersectObject(root, true).length).toBeGreaterThan(0);
    expect(isObjectRaycastable(mesh)).toBe(false);
    root.visible = true;
    mesh.userData.ignoreRaycast = true;
    expect(isObjectRaycastable(mesh)).toBe(false);
    delete mesh.userData.ignoreRaycast;
    expect(isObjectRaycastable(mesh)).toBe(true);
    mesh.geometry.dispose();
    material.dispose();
  });

  it('provides a non-rendering but raycastable hit area for passage openings', () => {
    const proxy = createPassagePickProxy(1.2, 2.1, 0.16, 'passage_1');
    proxy.position.y = 1.05;
    proxy.updateMatrixWorld(true);
    const raycaster = new THREE.Raycaster(new THREE.Vector3(0, 1.05, 2), new THREE.Vector3(0, 0, -1));

    expect(raycaster.intersectObject(proxy)).not.toHaveLength(0);
    expect(proxy.userData).toMatchObject({ selectableType: 'opening', selectableId: 'passage_1', pickProxy: true, exportExcluded: true });
    expect((proxy.material as THREE.Material).visible).toBe(true);
    expect((proxy.material as THREE.Material).opacity).toBe(0);
    proxy.geometry.dispose();
    (proxy.material as THREE.Material).dispose();
  });

  it('parses session display mode defensively with ghost as the default', () => {
    expect(parseLevelDisplayMode('active-only')).toBe('active-only');
    expect(parseLevelDisplayMode('ghost')).toBe('ghost');
    expect(parseLevelDisplayMode('all')).toBe('all');
    expect(parseLevelDisplayMode('invalid')).toBe('ghost');
    expect(parseLevelDisplayMode(null)).toBe('ghost');
  });

  it('reuses cached ghost materials across transient and mode updates', () => {
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    const activeRoot = levelRoot('level_active', 0);
    const inactiveRoot = levelRoot('level_other', 3);
    const activeMaterial = new THREE.MeshStandardMaterial({ color: '#cc5533' });
    const inactiveMaterial = new THREE.MeshStandardMaterial({ color: '#3366cc' });
    const activeMesh = box('active', activeMaterial);
    const inactiveMesh = box('inactive', inactiveMaterial);
    inactiveMesh.castShadow = true;
    inactiveMesh.receiveShadow = true;
    activeRoot.add(activeMesh);
    inactiveRoot.add(inactiveMesh);
    modelRoot.add(activeRoot, inactiveRoot);
    const state = createLevelPresentationState();
    const cloneSpy = vi.spyOn(inactiveMaterial, 'clone');

    applyLevelPresentation(modelRoot, helperRoot, 'level_active', 'ghost', state);
    const firstGhost = inactiveMesh.material as THREE.Material;
    const disposeSpy = vi.spyOn(firstGhost, 'dispose');
    inactiveMesh.position.x = 4;
    applyLevelPresentation(modelRoot, helperRoot, 'level_active', 'ghost', state);
    applyLevelPresentation(modelRoot, helperRoot, 'level_active', 'ghost', state, true);
    expect(inactiveMesh.material).toBe(firstGhost);
    expect(disposeSpy).not.toHaveBeenCalled();
    expect(cloneSpy).toHaveBeenCalledOnce();

    applyLevelPresentation(modelRoot, helperRoot, 'level_active', 'all', state);
    expect(inactiveMesh.material).toBe(inactiveMaterial);
    applyLevelPresentation(modelRoot, helperRoot, 'level_active', 'ghost', state);
    expect(inactiveMesh.material).toBe(firstGhost);
    expect(cloneSpy).toHaveBeenCalledOnce();
    expect(activeMesh.material).toBe(activeMaterial);
    expect(inactiveMesh.castShadow).toBe(false);
    expect(inactiveMesh.receiveShadow).toBe(false);

    restoreLevelPresentation(state);
    expect(inactiveMesh.material).toBe(inactiveMaterial);
    expect(inactiveMesh.castShadow).toBe(true);
    expect(inactiveMesh.receiveShadow).toBe(true);
    expect(disposeSpy).toHaveBeenCalledOnce();
    activeMesh.geometry.dispose();
    inactiveMesh.geometry.dispose();
    activeMaterial.dispose();
    inactiveMaterial.dispose();
  });

  it('uses stronger fade and earlier transparent sorting for floors above the active floor', () => {
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    const belowRoot = levelRoot('below', 0);
    const activeRoot = levelRoot('active', 3);
    const aboveRoot = levelRoot('above', 6);
    const belowMesh = box('below', new THREE.MeshStandardMaterial({ color: '#4488cc' }));
    const activeMesh = box('active', new THREE.MeshStandardMaterial({ color: '#cc8844' }));
    const aboveMesh = box('above', new THREE.MeshStandardMaterial({ color: '#44cc88' }));
    const ceilingMesh = box('above_ceiling', new THREE.MeshStandardMaterial({ color: '#eeeeee' }));
    ceilingMesh.userData.ceilingCutaway = true;
    belowRoot.add(belowMesh);
    activeRoot.add(activeMesh);
    aboveRoot.add(aboveMesh, ceilingMesh);
    modelRoot.add(belowRoot, activeRoot, aboveRoot);
    const state = createLevelPresentationState();

    applyLevelPresentation(modelRoot, helperRoot, 'active', 'ghost', state);

    const belowGhost = belowMesh.material as THREE.Material;
    const aboveGhost = aboveMesh.material as THREE.Material;
    const ceilingGhost = ceilingMesh.material as THREE.Material;
    expect(aboveGhost.opacity).toBeLessThan(belowGhost.opacity);
    expect(ceilingGhost.opacity).toBeLessThan(aboveGhost.opacity);
    expect(aboveMesh.renderOrder).toBeLessThan(belowMesh.renderOrder);
    expect(aboveGhost.depthWrite).toBe(false);
    expect(aboveGhost.depthTest).toBe(true);
    expect(activeMesh.renderOrder).toBe(0);
    restoreLevelPresentation(state);
    [belowMesh, activeMesh, aboveMesh, ceilingMesh].forEach((mesh) => {
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    });
  });

  it('keeps inactive ghost floors structural while restoring full facade and fixture detail', () => {
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    const activeRoot = levelRoot('active', 0);
    const inactiveRoot = levelRoot('inactive', 3);
    const structuralMaterial = new THREE.MeshStandardMaterial({ color: '#9aa29d' });
    const detailMaterial = new THREE.MeshStandardMaterial({ color: '#4f665f' });
    const structural = box('inactive_partition', structuralMaterial);
    const facadeRoot = new THREE.Group();
    facadeRoot.userData.facadeDesign = true;
    const facadeDetail = box('inactive_facade_frame', detailMaterial);
    facadeRoot.add(facadeDetail);
    const fixtureRoot = new THREE.Group();
    fixtureRoot.userData = { selectableType: 'fixture', selectableId: 'fixture_inactive' };
    const fixtureDetail = box('inactive_fixture_detail', detailMaterial);
    fixtureRoot.add(fixtureDetail);
    inactiveRoot.add(structural, facadeRoot, fixtureRoot);
    modelRoot.add(activeRoot, inactiveRoot);
    const state = createLevelPresentationState();

    expect(suppressRenderableInGhostContext(structural)).toBe(false);
    expect(suppressRenderableInGhostContext(facadeDetail)).toBe(true);
    expect(suppressRenderableInGhostContext(fixtureDetail)).toBe(true);

    applyLevelPresentation(modelRoot, helperRoot, 'active', 'ghost', state);
    expect(structural.visible).toBe(true);
    expect(facadeDetail.visible).toBe(false);
    expect(fixtureDetail.visible).toBe(false);

    const staging = createGlbExportStaging(modelRoot, state);
    expect(staging.root.getObjectByName('inactive_facade_frame')?.visible).toBe(true);
    expect(staging.root.getObjectByName('inactive_fixture_detail')?.visible).toBe(true);
    staging.dispose();

    applyLevelPresentation(modelRoot, helperRoot, 'active', 'all', state);
    expect(facadeDetail.visible).toBe(true);
    expect(fixtureDetail.visible).toBe(true);
    restoreLevelPresentation(state);
    structural.geometry.dispose();
    facadeDetail.geometry.dispose();
    fixtureDetail.geometry.dispose();
    structuralMaterial.dispose();
    detailMaterial.dispose();
  });

  it('restores visibility across active-only and all mode transitions', () => {
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    const activeRoot = levelRoot('level_active', 0);
    const inactiveRoot = levelRoot('level_other', 3);
    modelRoot.add(activeRoot, inactiveRoot);
    const state = createLevelPresentationState();

    applyLevelPresentation(modelRoot, helperRoot, 'level_active', 'active-only', state);
    expect(activeRoot.visible).toBe(true);
    expect(inactiveRoot.visible).toBe(false);
    applyLevelPresentation(modelRoot, helperRoot, 'level_active', 'all', state);
    expect(activeRoot.visible).toBe(true);
    expect(inactiveRoot.visible).toBe(true);
    expect(state.mode).toBe('all');
    restoreLevelPresentation(state);
  });

  it('incrementally indexes children added to and removed from an existing level root', () => {
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    const activeRoot = levelRoot('active', 0);
    const inactiveRoot = levelRoot('inactive', 3);
    const originalMaterial = new THREE.MeshStandardMaterial({ color: '#557799' });
    const original = box('original', originalMaterial);
    inactiveRoot.add(original);
    modelRoot.add(activeRoot, inactiveRoot);
    const state = createLevelPresentationState();
    applyLevelPresentation(modelRoot, helperRoot, 'active', 'ghost', state);

    const addedMaterial = new THREE.MeshStandardMaterial({ color: '#995577' });
    const added = box('async_child', addedMaterial);
    added.castShadow = true;
    inactiveRoot.add(added);
    applyLevelPresentation(modelRoot, helperRoot, 'active', 'ghost', state, true);
    expect(state.objects.has(added)).toBe(true);
    expect(added.material).not.toBe(addedMaterial);
    expect(added.castShadow).toBe(false);

    inactiveRoot.remove(original);
    applyLevelPresentation(modelRoot, helperRoot, 'active', 'ghost', state, true);
    expect(state.objects.has(original)).toBe(false);
    expect(original.material).toBe(originalMaterial);
    expect(added.material).not.toBe(addedMaterial);
    restoreLevelPresentation(state);
    original.geometry.dispose();
    added.geometry.dispose();
    originalMaterial.dispose();
    addedMaterial.dispose();
  });

  it('creates an all-floor GLB staging tree without mutating ghost live state', () => {
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    const activeRoot = levelRoot('active', 0);
    const inactiveRoot = levelRoot('inactive', 3);
    const baseMaterial = new THREE.MeshStandardMaterial({ color: '#336699' });
    baseMaterial.userData.cutawayBaseOpacity = 0.84;
    const inactiveMesh = box('inactive_mesh', baseMaterial);
    inactiveMesh.userData.ceilingCutaway = true;
    inactiveMesh.visible = false;
    const helperMaterial = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const exportExcluded = box('export_excluded', helperMaterial);
    exportExcluded.userData.exportExcluded = true;
    inactiveRoot.add(inactiveMesh, exportExcluded);
    modelRoot.add(activeRoot, inactiveRoot);
    const state = createLevelPresentationState();
    applyLevelPresentation(modelRoot, helperRoot, 'active', 'ghost', state);
    const liveGhost = inactiveMesh.material;
    const liveRootVisibility = inactiveRoot.visible;

    const staging = createGlbExportStaging(modelRoot, state, { generator: 'test' });
    const stagedInactiveRoot = staging.root.getObjectByName('Level_inactive');
    const stagedMesh = staging.root.getObjectByName('inactive_mesh') as THREE.Mesh;
    const stagedExcluded = staging.root.getObjectByName('export_excluded');
    expect(stagedInactiveRoot?.visible).toBe(true);
    expect(stagedMesh.visible).toBe(true);
    expect(stagedExcluded?.visible).toBe(false);
    expect(staging.root.userData.generator).toBe('test');
    expect(modelRoot.userData.generator).toBeUndefined();
    expect(stagedMesh.material).not.toBe(liveGhost);
    expect(stagedMesh.material).not.toBe(baseMaterial);
    expect((stagedMesh.material as THREE.Material).opacity).toBe(0.84);
    expect(inactiveMesh.material).toBe(liveGhost);
    expect(inactiveMesh.visible).toBe(false);
    expect(inactiveRoot.visible).toBe(liveRootVisibility);

    staging.dispose();
    expect(inactiveMesh.material).toBe(liveGhost);
    restoreLevelPresentation(state);
    inactiveMesh.geometry.dispose();
    exportExcluded.geometry.dispose();
    baseMaterial.dispose();
    helperMaterial.dispose();
  });

  it('normalizes unsupported viewport materials only inside GLB export staging', () => {
    const modelRoot = new THREE.Group();
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(1, 0, 0),
    ]);
    const sourceMaterial = new THREE.LineBasicMaterial({ color: '#345f59', opacity: 0.7, transparent: true });
    sourceMaterial.userData = { sourceGeometryUnit: 'mm' };
    const authoredLine = new THREE.Line(geometry, sourceMaterial);
    authoredLine.name = 'Authored_ViewportLine';
    modelRoot.add(authoredLine);

    const staging = createGlbExportStaging(modelRoot, createLevelPresentationState());
    const stagedLine = staging.root.getObjectByName('Authored_ViewportLine') as THREE.Line;
    expect(stagedLine.material).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect(stagedLine.material).not.toBe(sourceMaterial);
    expect((stagedLine.material as THREE.MeshBasicMaterial).color.getHexString()).toBe('345f59');
    expect((stagedLine.material as THREE.Material).userData).toMatchObject({
      sourceGeometryUnit: 'mm',
      gltfCompatibilitySourceMaterialType: 'LineBasicMaterial',
      gltfCompatibilityApproximation: 'unlit-basic',
    });
    expect(authoredLine.material).toBe(sourceMaterial);

    staging.dispose();
    geometry.dispose();
    sourceMaterial.dispose();
  });

  it('keeps concurrent exports isolated and disposes staging on exporter failure', async () => {
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    const activeRoot = levelRoot('active', 0);
    const baseMaterial = new THREE.MeshStandardMaterial({ color: '#779955' });
    const mesh = box('export_mesh', baseMaterial);
    activeRoot.add(mesh);
    modelRoot.add(activeRoot);
    const state = createLevelPresentationState();
    applyLevelPresentation(modelRoot, helperRoot, 'active', 'all', state);

    const first = createGlbExportStaging(modelRoot, state);
    const second = createGlbExportStaging(modelRoot, state);
    const firstMaterial = [...first.materials][0];
    const secondMaterial = [...second.materials][0];
    expect(firstMaterial).not.toBe(secondMaterial);
    expect(firstMaterial).not.toBe(baseMaterial);
    const firstDispose = vi.spyOn(firstMaterial, 'dispose');
    const secondDispose = vi.spyOn(secondMaterial, 'dispose');
    const completions: Array<(result: ArrayBuffer) => void> = [];
    const deferredExporter = {
      parse: (_input: THREE.Object3D, done: (result: ArrayBuffer) => void) => { completions.push(done); },
    } as unknown as GLTFExporter;
    const firstExport = exportGlbFromStaging(first, deferredExporter);
    const secondExport = exportGlbFromStaging(second, deferredExporter);
    expect(firstDispose).not.toHaveBeenCalled();
    expect(secondDispose).not.toHaveBeenCalled();
    completions[1](new ArrayBuffer(8));
    await secondExport;
    expect(secondDispose).toHaveBeenCalledOnce();
    expect(firstDispose).not.toHaveBeenCalled();
    completions[0](new ArrayBuffer(8));
    await firstExport;
    expect(firstDispose).toHaveBeenCalledOnce();
    expect(mesh.material).toBe(baseMaterial);

    const failed = createGlbExportStaging(modelRoot, state);
    const failedMaterial = [...failed.materials][0];
    const failedDispose = vi.spyOn(failedMaterial, 'dispose');
    const failingExporter = {
      parse: (_input: THREE.Object3D, _done: (result: ArrayBuffer) => void, error: (reason: Error) => void) => error(new Error('simulated export failure')),
    } as unknown as GLTFExporter;
    await expect(exportGlbFromStaging(failed, failingExporter)).rejects.toThrow('simulated export failure');
    expect(failedDispose).toHaveBeenCalledOnce();
    expect(mesh.material).toBe(baseMaterial);
    restoreLevelPresentation(state);
    mesh.geometry.dispose();
    baseMaterial.dispose();
  });

  it('serializes imported authored meshes through the real GLTFExporter as a binary GLB', async () => {
    class TestFileReader {
      result: ArrayBuffer | string | null = null;
      onloadend: (() => void) | null = null;

      readAsArrayBuffer(blob: Blob) {
        void blob.arrayBuffer().then((buffer) => {
          this.result = buffer;
          this.onloadend?.();
        });
      }
    }
    vi.stubGlobal('FileReader', TestFileReader);
    const root = new THREE.Group();
    root.name = 'Floorplan_DetailedExportModel';
    const imported = new THREE.Group();
    imported.name = 'Imported_Vendor_fixture-1';
    const geometry = new THREE.BoxGeometry(0.8, 1.6, 0.5);
    const material = new THREE.MeshStandardMaterial({ color: '#32776d', roughness: 0.38 });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'Fixture_VendorAuthored';
    imported.add(mesh);
    root.add(imported);
    const staging = createGlbExportStaging(root, createLevelPresentationState(), { exportQuality: 'detailed' });
    try {
      const blob = await exportGlbFromStaging(staging, new GLTFExporter());
      const buffer = await blob.arrayBuffer();
      const header = new DataView(buffer);
      expect(blob.type).toBe('model/gltf-binary');
      expect(buffer.byteLength).toBeGreaterThan(200);
      expect(header.getUint32(0, true)).toBe(0x46546c67);
      expect(header.getUint32(4, true)).toBe(2);
      const jsonLength = header.getUint32(12, true);
      const json = JSON.parse(new TextDecoder().decode(buffer.slice(20, 20 + jsonLength)).trim());
      expect(json.asset.generator).toMatch(/^THREE\.GLTFExporter/);
      expect(json.nodes.map((node: { name?: string }) => node.name)).toEqual(expect.arrayContaining([
        'Floorplan_DetailedExportModel',
        'Imported_Vendor_fixture-1',
        'Fixture_VendorAuthored',
      ]));
    } finally {
      vi.unstubAllGlobals();
      geometry.dispose();
      material.dispose();
    }
  });

  it('resolves polygon ceilings as their actual translated footprint', () => {
    const ceiling: Ceiling = {
      id: 'ceiling_polygon',
      name: 'L ceiling',
      levelId: 'active',
      x: 2,
      y: 3,
      width: 4,
      depth: 3,
      polygon: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 1 }, { x: 1.5, y: 1 }, { x: 1.5, y: 3 }, { x: 0, y: 3 }],
      elevation: 2.8,
      thickness: 0.12,
      locked: false,
    };

    expect(ceilingFootprint(ceiling)).toEqual([
      { x: 2, y: 3 }, { x: 6, y: 3 }, { x: 6, y: 4 }, { x: 3.5, y: 4 }, { x: 3.5, y: 6 }, { x: 2, y: 6 },
    ]);

    expect(ceilingCenterElevation(ceiling)).toBeCloseTo(2.86);
    const geometry = createCeilingSlabGeometry(ceiling, { frontage: 10, depth: 10 });
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = ceilingCenterElevation(ceiling);
    mesh.updateMatrixWorld(true);
    const worldBounds = new THREE.Box3().setFromObject(mesh);
    expect(worldBounds.min.y).toBeCloseTo(ceiling.elevation);
    expect(worldBounds.max.y).toBeCloseTo(ceiling.elevation + ceiling.thickness);
    const uv = geometry.getAttribute('uv');
    const uValues = Array.from({ length: uv.count }, (_, index) => uv.getX(index));
    const vValues = Array.from({ length: uv.count }, (_, index) => uv.getY(index));
    const uRange = Math.max(...uValues) - Math.min(...uValues);
    const vRange = Math.max(...vValues) - Math.min(...vValues);
    expect(uRange).toBeCloseTo(1);
    expect(vRange).toBeCloseTo(1);
    expect(uRange * (ceiling.width / 0.5)).toBeCloseTo(8);
    expect(vRange * (ceiling.depth / 0.5)).toBeCloseTo(6);
    const raycaster = new THREE.Raycaster();
    raycaster.ray.set(new THREE.Vector3(-2.5, 10, 0), new THREE.Vector3(0, -1, 0));
    expect(raycaster.intersectObject(mesh).length).toBeGreaterThan(0);
    raycaster.ray.set(new THREE.Vector3(0, 10, 0), new THREE.Vector3(0, -1, 0));
    expect(raycaster.intersectObject(mesh)).toHaveLength(0);
    geometry.dispose();
    material.dispose();
  });

  it('uses the same underside-based center for rectangular ceiling slabs', () => {
    const ceiling: Ceiling = {
      id: 'ceiling_rect', name: 'Rect ceiling', levelId: 'active', x: 1, y: 2, width: 4, depth: 3,
      elevation: 2.7, thickness: 0.16, locked: false,
    };
    const geometry = createCeilingSlabGeometry(ceiling, { frontage: 10, depth: 10 });
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial());
    mesh.position.set(0, ceilingCenterElevation(ceiling), 0);
    mesh.updateMatrixWorld(true);
    const worldBounds = new THREE.Box3().setFromObject(mesh);
    expect(ceilingCenterElevation(ceiling)).toBeCloseTo(2.78);
    expect(worldBounds.min.y).toBeCloseTo(2.7);
    expect(worldBounds.max.y).toBeCloseTo(2.86);
    geometry.dispose();
    (mesh.material as THREE.Material).dispose();
  });
});

describe('ThreePreview production LOD', () => {
  const fixturesFor = (count: number): Fixture[] => Array.from({ length: count }, (_, index) => ({
    ...createFixture('shelf', 1 + (index % 25) * 0.55, 1 + Math.floor(index / 25) * 0.55, 'active'),
    id: `fixture-${index}`,
    color: index % 2 === 0 ? '#9c7653' : '#53786f',
  }));

  it('forces fast mode above 160 fixtures while respecting an explicit fast request', () => {
    expect(effectiveRenderLod('detailed', 160)).toBe('detailed');
    expect(effectiveRenderLod('detailed', 161)).toBe('fast');
    expect(effectiveRenderLod('fast', 12)).toBe('fast');
    const darkAuthored = new THREE.Color('#07100e');
    const readable = fastFixtureDisplayColor(darkAuthored);
    const hsl = { h: 0, s: 0, l: 0 };
    readable.getHSL(hsl, THREE.SRGBColorSpace);
    expect(hsl.l).toBeGreaterThanOrEqual(0.42);
    expect(hsl.l).toBeLessThanOrEqual(0.72);
    expect(readable.getHex()).not.toBe(darkAuthored.getHex());
  });

  it('keeps imported asset color semantics while applying bounded oblique sampling', () => {
    const texture = new THREE.Texture();
    texture.colorSpace = THREE.SRGBColorSpace;
    const normal = new THREE.Texture();
    normal.colorSpace = THREE.NoColorSpace;
    const material = new THREE.MeshStandardMaterial({ map: texture, normalMap: normal });
    const root = new THREE.Group();
    root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material));
    expect(configureImportedAssetTextureSampling(root, 32)).toBe(2);
    expect(texture.anisotropy).toBe(8);
    expect(normal.anisotropy).toBe(8);
    expect(texture.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(normal.colorSpace).toBe(THREE.NoColorSpace);
    expect(texture.userData.importedAssetSampling).toBe(true);
    expect(configureImportedAssetTextureSampling(root, Number.NaN)).toBe(2);
    expect(texture.anisotropy).toBe(1);
    disposeTree(root);
    texture.dispose();
    normal.dispose();
  });

  it('rejects GLB scenes that cannot reproducibly render visible fixture geometry', () => {
    const empty = new THREE.Group();
    expect(inspectImportedAssetRenderability(empty)).toMatchObject({
      valid: false,
      reason: 'no-visible-mesh',
      renderableMeshCount: 0,
      vertexCount: 0,
      renderedTriangleCount: 0,
    });

    const hidden = new THREE.Group();
    hidden.visible = false;
    hidden.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
    expect(inspectImportedAssetRenderability(hidden)).toMatchObject({ valid: false, reason: 'no-visible-mesh' });

    const transparent = new THREE.Group();
    transparent.add(new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }),
    ));
    expect(inspectImportedAssetRenderability(transparent)).toMatchObject({ valid: false, reason: 'no-visible-mesh' });

    const degenerate = new THREE.Group();
    degenerate.add(new THREE.Mesh(
      new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([
        0, 0, 0,
        0, 0, 0,
        0, 0, 0,
      ], 3)),
      new THREE.MeshBasicMaterial(),
    ));
    expect(inspectImportedAssetRenderability(degenerate)).toMatchObject({ valid: false, reason: 'degenerate-bounds' });

    const visible = new THREE.Group();
    visible.add(new THREE.Mesh(new THREE.BoxGeometry(2, 3, 4), new THREE.MeshBasicMaterial()));
    const valid = inspectImportedAssetRenderability(visible);
    expect(valid).toMatchObject({ valid: true, reason: 'ok', renderableMeshCount: 1, renderedTriangleCount: 12 });
    expect(valid.bounds.getSize(new THREE.Vector3()).toArray()).toEqual([2, 3, 4]);

    [hidden, transparent, degenerate, visible].forEach(disposeTree);
  });

  it('sorts viewport import requests and attached roots by stable fixture identity', () => {
    const fixtures = ['fixture-b', 'fixture-a'].map((id, index) => ({
      ...createFixture('custom', 1 + index, 1, 'active'),
      id,
      fixtureTypeId: `type-${id.at(-1)}`,
    }));
    const fixtureTypes: FixtureTypeDefinition[] = ['a', 'b'].map((suffix) => ({
      id: `type-${suffix}`,
      name: `Type ${suffix}`,
      width: 1,
      depth: 1,
      height: 1,
      assetModelId: `asset-${suffix}`,
      frontClearance: 0,
      sideClearance: 0,
      utilities: [],
    }));
    const assets: AssetModel[] = ['a', 'b'].map((suffix) => ({
      id: `asset-${suffix}`,
      name: `Asset ${suffix}`,
      mimeType: 'model/gltf-binary',
      storageKey: `asset-${suffix}.glb`,
      byteLength: 1_024,
      updatedAt: '2026-08-09T00:00:00.000Z',
    }));
    expect(fixtureImportRequestsForLod('detailed', fixtures, fixtureTypes, assets).map(({ fixture }) => fixture.id))
      .toEqual(['fixture-a', 'fixture-b']);

    const root = new THREE.Group();
    const authored = new THREE.Group();
    authored.name = 'Level_Model_active';
    root.add(authored);
    const importedB = new THREE.Group();
    importedB.name = 'Imported_B_fixture-b';
    importedB.userData = { selectableId: 'fixture-b', importedAssetId: 'asset-b' };
    const importedA = new THREE.Group();
    importedA.name = 'Imported_A_fixture-a';
    importedA.userData = { selectableId: 'fixture-a', importedAssetId: 'asset-a' };
    attachImportedFixtureRootDeterministically(root, importedB);
    attachImportedFixtureRootDeterministically(root, importedA);
    expect(root.children.map((child) => child.name)).toEqual([
      'Level_Model_active',
      'Imported_A_fixture-a',
      'Imported_B_fixture-b',
    ]);
  });

  it('records integer-mm imported-asset fit metadata and keeps placement extras current after retained transforms', () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [{ id: 'active', name: 'Active', elevation: 3.5, height: 3.2, locked: false }];
    const fixture: Fixture = {
      ...createFixture('custom', 2, 3, 'active'),
      id: 'fixture-audit',
      width: 1,
      depth: 1,
      height: 1,
      rotation: 45,
      fixtureTypeId: 'type-audit',
    };
    const type: FixtureTypeDefinition = {
      id: 'type-audit', name: 'Audited asset', width: 1, depth: 1, height: 1,
      assetModelId: 'asset-audit', frontClearance: 0, sideClearance: 0, utilities: [],
    };
    const asset: AssetModel = {
      id: 'asset-audit', name: 'Audited GLB', mimeType: 'model/gltf-binary', storageKey: 'asset-audit.glb',
      byteLength: 2_048, updatedAt: '2026-08-09T00:00:00.000Z',
    };
    const source = new THREE.Group();
    source.add(new THREE.Mesh(new THREE.BoxGeometry(2, 4, 1), new THREE.MeshStandardMaterial()));
    const imported = createImportedFixtureRoot(source, fixture, type, asset, project, levels, [fixture], []);
    expect(imported.userData).toEqual(expect.objectContaining({
      importedAssetTransformAuditVersion: 'imported-fixture-transform-v1',
      importedAssetSourceUnit: 'm',
      importedAssetTargetUnit: 'mm',
      importedAssetRenderableMeshCount: 1,
      importedAssetSourceVertexCount: 24,
      importedAssetRenderedTriangleCount: 12,
      importedAssetSourceSizeMm: { width: 2_000, height: 4_000, depth: 1_000 },
      importedAssetFittedSizeMm: { width: 500, height: 1_000, depth: 250 },
      importedAssetTargetEnvelopeMm: { width: 1_000, height: 1_000, depth: 1_000 },
      importedAssetUniformScaleMicrounits: 250_000,
      importedAssetPlacementBaseElevationMm: 0,
      importedAssetWorldBaseElevationMm: 3_500,
      importedAssetRotationMilliDegrees: 45_000,
    }));

    const modelRoot = new THREE.Group();
    const level = levelRoot('active', 3.5);
    const procedural = new THREE.Group();
    procedural.name = 'Fixture_Proxy_fixture-audit';
    procedural.userData = { selectableType: 'fixture', selectableId: fixture.id };
    procedural.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
    level.add(procedural);
    modelRoot.add(level, imported);
    const moved = { ...fixture, x: 4, y: 5, rotation: 90 };
    expect(updateRetainedFixtureTransforms(modelRoot, [moved], project, levels, [])).toBe(true);
    expect(imported.userData).toEqual(expect.objectContaining({
      importedAssetPlacementBaseElevationMm: 0,
      importedAssetWorldBaseElevationMm: 3_500,
      importedAssetRotationMilliDegrees: 90_000,
    }));
    expect(imported.position.x).toBeCloseTo(4 + 0.5 - project.frontage / 2);
    expect(imported.position.y).toBeCloseTo(3.5);
    expect(imported.position.z).toBeCloseTo(5 + 0.5 - project.depth / 2);
    disposeTree(modelRoot);
  });

  it('uses a bounded closed-front ice-maker proxy with exact envelope, no fridge substitution or extra seat',()=>{
    const project=createDefaultProject('retail');
    const fixture={...createFixture('custom',2,2,'active'),id:'ice',width:.395,depth:.45,height:.77,color:'#c2c5c5',assetPresetId:'hoshizaki-im25m2',shapeKey:'ice-maker-undercounter' as const,placementMode:'floor' as const};
    expect(isKnownMeasuredIceMakerProxy(fixture)).toBe(true);
    expect(isKnownMeasuredIceMakerProxy({...fixture,kind:'fridge'})).toBe(false);expect(isKnownMeasuredIceMakerProxy({...fixture,height:.8})).toBe(false);
    const near=builtinAssetForPreset('hoshizaki-im25m2')!;
    const type:FixtureTypeDefinition={id:'ice-type',name:'IM-25M-2',assetModelId:near.id,width:.395,depth:.45,height:.77,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:.8}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project,[],false),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_ice-maker-undercounter') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);expect(mesh.userData.fastDiningSeatCount).toBe(0);expect(mesh.userData.fastMeasuredProxyFixtureIds).toEqual([fixture.id]);
    expect(mesh.geometry.boundingBox!.min.toArray()).toEqual([-.5,-.5,-.5]);expect(mesh.geometry.boundingBox!.max.toArray()).toEqual([.5,.5,.5]);
    const matrix=new THREE.Matrix4();mesh.getMatrixAt(0,matrix);expect(new THREE.Vector3().setFromMatrixPosition(matrix).y).toBeCloseTo(.385);
    const cap=createFastFixtureBatch(Array.from({length:30},(_,i)=>({...fixture,id:'ice'+i})),project,[],false);expect((cap.getObjectByName(mesh.name) as THREE.InstancedMesh).count).toBe(24);
    disposeTree(batch);disposeTree(cap);
  });

  it('uses a bounded closed-front dishwasher proxy with exact envelope, no fridge substitution or extra seat',()=>{
    const project=createDefaultProject('retail');
    const fixture={...createFixture('custom',2,2,'active'),id:'ice',width:.6,depth:.6,height:.8,color:'#c2c5c5',assetPresetId:'hoshizaki-jwe400tuc',shapeKey:'dishwasher-undercounter' as const,placementMode:'floor' as const};
    expect(isKnownMeasuredDishwasherProxy(fixture)).toBe(true);
    expect(isKnownMeasuredDishwasherProxy({...fixture,kind:'fridge'})).toBe(false);expect(isKnownMeasuredDishwasherProxy({...fixture,height:.82})).toBe(false);
    const near=builtinAssetForPreset('hoshizaki-jwe400tuc')!;
    const type:FixtureTypeDefinition={id:'ice-type',name:'JWE-400TUC',assetModelId:near.id,width:.6,depth:.6,height:.8,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:.82}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project,[],false),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_dishwasher-undercounter') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);expect(mesh.userData.fastDiningSeatCount).toBe(0);expect(mesh.userData.fastMeasuredProxyFixtureIds).toEqual([fixture.id]);
    expect(mesh.geometry.boundingBox!.min.toArray()).toEqual([-.5,-.5,-.5]);expect(mesh.geometry.boundingBox!.max.toArray()).toEqual([.5,.5,.5]);
    const matrix=new THREE.Matrix4();mesh.getMatrixAt(0,matrix);expect(new THREE.Vector3().setFromMatrixPosition(matrix).y).toBeCloseTo(.4);
    const cap=createFastFixtureBatch(Array.from({length:30},(_,i)=>({...fixture,id:'ice'+i})),project,[],false);expect((cap.getObjectByName(mesh.name) as THREE.InstancedMesh).count).toBe(24);
    disposeTree(batch);disposeTree(cap);
  });

  it('uses a separate measured STIG counter-height proxy with exact envelope and seat height, no substitution',()=>{
    const project=createDefaultProject('restaurant');
    const chair={...createFixture('chair',2,2,'active'),id:'stig',width:.4,depth:.42,height:.9,color:'#18191a',assetPresetId:'ikea-stig-10498419-black-63',shapeKey:'chair-counter-high' as const,placementMode:'floor' as const};
    expect(isKnownMeasuredHighChairProxy(chair)).toBe(true);
    expect(isKnownMeasuredHighChairProxy({...chair,height:1.05})).toBe(false);expect(isKnownMeasuredHighChairProxy({...chair,assetPresetId:'unknown'})).toBe(false);
    const batch=createFastFixtureBatch([chair],project,[],false),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_chair-counter-high') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);expect(mesh.userData.fastMeasuredProxyFixtureIds).toEqual([chair.id]);expect(mesh.userData.importedAssetVerifiedSha256).toBeUndefined();
    expect(mesh.geometry.boundingBox!.min.toArray()).toEqual([-.5,-.5,-.5]);expect(mesh.geometry.boundingBox!.max.toArray()).toEqual([.5,.5,.5]);
    const pos=mesh.geometry.getAttribute('position');const seatTop:number[]=[];
    for(let i=0;i<pos.count;i++)if(Math.abs(pos.getY(i)-.2)<1e-5&&Math.abs(pos.getZ(i))>.35)seatTop.push(pos.getX(i));
    expect(Math.max(...seatTop)-Math.min(...seatTop)).toBeCloseTo(.9,5);
    const matrix=new THREE.Matrix4();mesh.getMatrixAt(0,matrix);expect(new THREE.Vector3().setFromMatrixPosition(matrix).y).toBeCloseTo(.45);
    const cap=createFastFixtureBatch(Array.from({length:30},(_,i)=>({...chair,id:'stig-'+i})),project,[],false);expect((cap.getObjectByName(mesh.name) as THREE.InstancedMesh).count).toBe(24);
    disposeTree(batch);disposeTree(cap);
  });

  it('uses bounded measured sanitary proxies without a fictitious tank or unsupported vessel admission',()=>{
    const project=createDefaultProject('restaurant');
    const support={...createFixture('counter',1,1,'active'),id:'sanitary-support',x:1,y:1,width:1.5,depth:1,height:.85,placementMode:'floor' as const};
    const basin={...createFixture('washbasin',1.2,1.2,'active'),id:'basin',x:1.2,y:1.2,width:.4,depth:.4,height:.125,placementMode:'surface' as const,supportFixtureId:support.id,assetPresetId:'toto-ls705-nw1',shapeKey:'washbasin-vessel' as const};
    const toilet={...createFixture('toilet',3,3,'active'),id:'toilet',width:.4,depth:.65,height:.542,placementMode:'floor' as const,assetPresetId:'lixil-ybc-s40s-dv-s826-bw1',shapeKey:'toilet-tankless-closed' as const};
    for(const shape of ['washbasin-vessel','toilet-tankless-closed'] as const){
      const geo=createSanitaryEnvelopeGeometry(shape,true,16);expect(geo.boundingBox!.min.toArray()).toEqual([-.5,-.5,-.5]);expect(geo.boundingBox!.max.toArray()).toEqual([.5,.5,.5]);geo.dispose();
    }
    const batch=createFastFixtureBatch([support,basin,toilet],project);
    const meshes=batch.children.filter(o=>o instanceof THREE.InstancedMesh&&o.userData.fastSanitaryEnvelopeShape) as THREE.InstancedMesh[];
    expect(meshes.map(m=>m.userData.fastSanitaryEnvelopeShape)).toEqual(['washbasin-vessel','toilet-tankless-closed']);
    const matrix=new THREE.Matrix4();meshes[0].getMatrixAt(0,matrix);expect(new THREE.Vector3().setFromMatrixPosition(matrix).y).toBeCloseTo(.9125);
    expect(setProceduralFixtureProxyVisibility(batch,basin.id,false)).toBe(true);meshes[0].getMatrixAt(0,matrix);expect(matrix.determinant()).toBe(0);
    expect(setProceduralFixtureProxyVisibility(batch,basin.id,true)).toBe(true);expect(meshes[0].userData.hiddenFixtureIds).toEqual([]);
    const unsupported=createFastFixtureBatch([{...basin,supportFixtureId:undefined},toilet],project);
    expect(unsupported.children.some(o=>o.userData.fastSanitaryEnvelopeShape==='washbasin-vessel')).toBe(false);
    expect((unsupported.getObjectByName('Fixture_FastBatch_Bodies') as THREE.InstancedMesh).userData.fixtureIds).toContain('basin');
    const capped=createFastFixtureBatch(Array.from({length:30},(_,i)=>({...toilet,id:'closed-'+i})),project);
    const closed=capped.children.find(o=>o.userData.fastSanitaryEnvelopeShape==='toilet-tankless-closed') as THREE.InstancedMesh;expect(closed.count).toBe(24);
    disposeTree(batch);disposeTree(unsupported);disposeTree(capped);
  });

  it('keeps the measured closed rice cooker supported, bounded and unscaled',()=>{
    const project=createDefaultProject('restaurant');
    const support={...createFixture('counter',1,1,'active'),id:'rice-support',x:1,y:1,width:1.5,depth:1,height:.85,placementMode:'floor' as const};
    const rice={...createFixture('custom',1.2,1.2,'active'),id:'rice',x:1.2,y:1.2,width:.36,depth:.426,height:.383,placementMode:'surface' as const,supportFixtureId:support.id,assetPresetId:'tiger-jno-a361xs',shapeKey:'rice-cooker-closed' as const};
    const near=builtinAssetForPreset('tiger-jno-a361xs')!;
    const type:FixtureTypeDefinition={id:'rice-type',name:'JNO-A361XS',assetModelId:near.id,width:.36,depth:.426,height:.383,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...rice,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([support,linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,supportFixtureId:undefined}],[type],[near],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([support,{...linked,height:.4}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([support,rice],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_rice-cooker-closed') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);expect(mesh.geometry.boundingBox!.min.toArray()).toEqual([-.5,-.5,-.5]);expect(mesh.geometry.boundingBox!.max.toArray()).toEqual([.5,.5,.5]);
    const matrix=new THREE.Matrix4();mesh.getMatrixAt(0,matrix);expect(new THREE.Vector3().setFromMatrixPosition(matrix).y).toBeCloseTo(.85+.383/2);
    expect(setProceduralFixtureProxyVisibility(batch,rice.id,false)).toBe(true);mesh.getMatrixAt(0,matrix);expect(matrix.determinant()).toBe(0);
    expect(setProceduralFixtureProxyVisibility(batch,rice.id,true)).toBe(true);
    const unsupported=createFastFixtureBatch([{...rice,supportFixtureId:undefined}],project);
    expect(unsupported.getObjectByName(mesh.name)).toBeUndefined();disposeTree(batch);disposeTree(unsupported);
  });

  it('keeps the measured water dispenser supported, bounded and unscaled',()=>{
    const project=createDefaultProject('restaurant');
    const support={...createFixture('counter',1,1,'active'),id:'water-support',x:1,y:1,width:1.5,depth:1,height:.85,placementMode:'floor' as const};
    const rice={...createFixture('custom',1.2,1.2,'active'),id:'water',x:1.2,y:1.2,width:.26,depth:.5,height:.66,placementMode:'surface' as const,supportFixtureId:support.id,assetPresetId:'hoshizaki-diw30ap',shapeKey:'water-dispenser-counter' as const};
    const near=builtinAssetForPreset('hoshizaki-diw30ap')!;
    const type:FixtureTypeDefinition={id:'water-type',name:'DIW-30AP',assetModelId:near.id,width:.26,depth:.5,height:.66,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...rice,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([support,linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,supportFixtureId:undefined}],[type],[near],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([support,{...linked,height:.68}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([support,rice],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_water-dispenser-counter') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);expect(mesh.geometry.boundingBox!.min.toArray()).toEqual([-.5,-.5,-.5]);expect(mesh.geometry.boundingBox!.max.toArray()).toEqual([.5,.5,.5]);
    const matrix=new THREE.Matrix4();mesh.getMatrixAt(0,matrix);expect(new THREE.Vector3().setFromMatrixPosition(matrix).y).toBeCloseTo(.85+.66/2);
    expect(setProceduralFixtureProxyVisibility(batch,rice.id,false)).toBe(true);mesh.getMatrixAt(0,matrix);expect(matrix.determinant()).toBe(0);
    expect(setProceduralFixtureProxyVisibility(batch,rice.id,true)).toBe(true);
    const unsupported=createFastFixtureBatch([{...rice,supportFixtureId:undefined}],project);
    expect(unsupported.getObjectByName(mesh.name)).toBeUndefined();disposeTree(batch);disposeTree(unsupported);
  });

  it('keeps the measured digital scale min 168 supported, bounded and unscaled',()=>{
    const project=createDefaultProject('restaurant');
    const support={...createFixture('counter',1,1,'active'),id:'scale-support',x:1,y:1,width:1.5,depth:1,height:.85,placementMode:'floor' as const};
    const rice={...createFixture('custom',1.2,1.2,'active'),id:'scale',x:1.2,y:1.2,width:.248,depth:.27,height:.168,placementMode:'surface' as const,supportFixtureId:support.id,assetPresetId:'yamato-uds211w10-min168',shapeKey:'digital-scale-counter' as const};
    const near=builtinAssetForPreset('yamato-uds211w10-min168')!;
    const type:FixtureTypeDefinition={id:'scale-type',name:'UDS-211W-10',assetModelId:near.id,width:.248,depth:.27,height:.168,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...rice,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([support,linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,supportFixtureId:undefined}],[type],[near],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([support,{...linked,height:.175}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([support,rice],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_digital-scale-counter') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);expect(mesh.geometry.boundingBox!.min.toArray()).toEqual([-.5,-.5,-.5]);expect(mesh.geometry.boundingBox!.max.toArray()).toEqual([.5,.5,.5]);
    const matrix=new THREE.Matrix4();mesh.getMatrixAt(0,matrix);expect(new THREE.Vector3().setFromMatrixPosition(matrix).y).toBeCloseTo(.85+.168/2);
    expect(setProceduralFixtureProxyVisibility(batch,rice.id,false)).toBe(true);mesh.getMatrixAt(0,matrix);expect(matrix.determinant()).toBe(0);
    expect(setProceduralFixtureProxyVisibility(batch,rice.id,true)).toBe(true);
    const unsupported=createFastFixtureBatch([{...rice,supportFixtureId:undefined}],project);
    expect(unsupported.getObjectByName(mesh.name)).toBeUndefined();disposeTree(batch);disposeTree(unsupported);
  });

  it('keeps the measured low cart at its 150mm visual envelope and 100mm deck',()=>{
    const project=createDefaultProject('restaurant');
    const cart={...createFixture('custom',1,1,'active'),id:'cart',width:.45,depth:.45,height:.15,placementMode:'floor' as const,assetPresetId:'maruzen-cr44',shapeKey:'rice-cart-low' as const};
    const near=builtinAssetForPreset('maruzen-cr44')!;
    const type:FixtureTypeDefinition={id:'cart-type',name:'CR44',assetModelId:near.id,width:.45,depth:.45,height:.15,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...cart,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:.100}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([cart],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_rice-cart-low') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);expect(mesh.geometry.boundingBox!.min.toArray()).toEqual([-.5,-.5,-.5]);expect(mesh.geometry.boundingBox!.max.toArray()).toEqual([.5,.5,.5]);
    const pos=mesh.geometry.getAttribute('position');const deckTop=Array.from({length:24},(_,i)=>pos.getY(i));expect(Math.max(...deckTop)).toBeCloseTo(1/6,5);
    disposeTree(batch);
  });

  it('keeps the measured closed dish cupboard 1800mm high with a 150mm leg gap',()=>{
    const project=createDefaultProject('restaurant');
    const cupboard={...createFixture('custom',1,1,'active'),id:'cupboard',width:1.5,depth:.6,height:1.8,placementMode:'floor' as const,assetPresetId:'maruzen-bds156',shapeKey:'dish-cupboard-closed' as const};
    const near=builtinAssetForPreset('maruzen-bds156')!;
    const type:FixtureTypeDefinition={id:'cupboard-type',name:'BDS-156',assetModelId:near.id,width:1.5,depth:.6,height:1.8,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...cupboard,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:1.82}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([cupboard],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_dish-cupboard-closed') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);expect(mesh.geometry.boundingBox!.min.toArray()).toEqual([-.5,-.5,-.5]);expect(mesh.geometry.boundingBox!.max.toArray()).toEqual([.5,.5,.5]);
    const pos=mesh.geometry.getAttribute('position');const body=Array.from({length:24},(_,i)=>pos.getY(i));expect((Math.min(...body)+.5)*1.8).toBeCloseTo(.15,5);
    disposeTree(batch);
  });

  it('keeps the minimum-height closed combi oven supported with full handle depth',()=>{
    const project=createDefaultProject('restaurant');
    const support={...createFixture('counter',1,1,'active'),id:'oven-support',x:1,y:1,width:1.5,depth:1,height:.85,placementMode:'floor' as const};
    const oven={...createFixture('custom',1.2,1.2,'active'),id:'oven',x:1.2,y:1.2,width:.5,depth:.553,height:.403,placementMode:'surface' as const,supportFixtureId:support.id,assetPresetId:'hoshizaki-mic3a-min403',shapeKey:'combi-oven-closed' as const};
    const near=builtinAssetForPreset('hoshizaki-mic3a-min403')!;
    const type:FixtureTypeDefinition={id:'oven-type',name:'MIC-3A',assetModelId:near.id,width:.5,depth:.553,height:.403,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...oven,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([support,linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([support,{...linked,height:.423}],[type],[near],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([support,{...linked,depth:.500}],[type],[near],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([{...linked,supportFixtureId:undefined}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([support,oven],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_combi-oven-closed') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);expect(mesh.geometry.boundingBox!.min.toArray()).toEqual([-.5,-.5,-.5]);expect(mesh.geometry.boundingBox!.max.toArray()).toEqual([.5,.5,.5]);
    const pos=mesh.geometry.getAttribute('position'),body=Array.from({length:24},(_,i)=>pos.getZ(i));expect((Math.max(...body)-Math.min(...body))*.553).toBeCloseTo(.5,5);
    disposeTree(batch);
  });

  it('keeps cold worktable legs at 100mm and full handle depth in floor proxy',()=>{
    const project=createDefaultProject('restaurant');
    const cold={...createFixture('custom',1,1,'active'),id:'cold',width:1.2,depth:.626,height:.8,placementMode:'floor' as const,assetPresetId:'hoshizaki-rt120mncgml',shapeKey:'cold-worktable-closed' as const};
    const near=builtinAssetForPreset('hoshizaki-rt120mncgml')!;
    const type:FixtureTypeDefinition={id:'cold-type',name:'RT-120MNCG-ML',assetModelId:near.id,width:1.2,depth:.626,height:.8,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...cold,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:.83}],[type],[near],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([{...linked,depth:.6}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([cold],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_cold-worktable-closed') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);expect(mesh.geometry.boundingBox!.min.toArray()).toEqual([-.5,-.5,-.5]);expect(mesh.geometry.boundingBox!.max.toArray()).toEqual([.5,.5,.5]);
    const pos=mesh.geometry.getAttribute('position'),bodyY=Array.from({length:24},(_,i)=>pos.getY(i)),bodyZ=Array.from({length:24},(_,i)=>pos.getZ(i));expect((Math.min(...bodyY)+.5)*.8).toBeCloseTo(.1,5);expect((Math.max(...bodyZ)-Math.min(...bodyZ))*.626).toBeCloseTo(.6,5);
    disposeTree(batch);
  });

  it('keeps handwash stand dry well rim 850mm under 1250mm back and grounded legs',()=>{
    const project=createDefaultProject('restaurant');
    const stand={...createFixture('custom',1,1,'active'),id:'stand',width:.6,depth:.45,height:1.25,placementMode:'floor' as const,assetPresetId:'maruzen-bshd064h',shapeKey:'handwash-dispenser-stand' as const};
    const near=builtinAssetForPreset('maruzen-bshd064h')!;
    const type:FixtureTypeDefinition={id:'stand-type',name:'BSHD-064H',assetModelId:near.id,width:.6,depth:.45,height:1.25,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...stand,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:.85}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([stand],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_handwash-dispenser-stand') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);expect(mesh.geometry.boundingBox!.min.toArray()).toEqual([-.5,-.5,-.5]);expect(mesh.geometry.boundingBox!.max.toArray()).toEqual([.5,.5,.5]);
    const pos=mesh.geometry.getAttribute('position'),rim=Array.from({length:24*4},(_,i)=>pos.getY(i));expect((Math.max(...rim)+.5)*1.25).toBeCloseTo(.85,5);
    disposeTree(batch);
  });

  it('keeps dual inlet wastebin envelope and two roof cut-outs in bounded proxy',()=>{
    const project=createDefaultProject('restaurant');
    const bin={...createFixture('custom',1,1,'active'),id:'bin',width:.5,depth:.5,height:.99,placementMode:'floor' as const,assetPresetId:'yamazaki-yw20lid',shapeKey:'dual-inlet-wastebin' as const};
    const near=builtinAssetForPreset('yamazaki-yw20lid')!;
    const type:FixtureTypeDefinition={id:'bin-type',name:'YW-20L-ID',assetModelId:near.id,width:.5,depth:.5,height:.99,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...bin,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:1.0}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([bin],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_dual-inlet-wastebin') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    const eave=.832/.99-.5,rise=.5-eave,slant=Math.hypot(.5,rise);
    for(const side of [-1,1]){
      const normal=new THREE.Vector3(0,.5/slant,side*rise/slant);
      const ray=(x:number)=>{const center=new THREE.Vector3(x,eave+rise/2,side*.25);return new THREE.Raycaster(center.clone().addScaledVector(normal,.06),normal.clone().negate()).intersectObject(local,false);};
      expect(ray(.24)[0].distance).toBeCloseTo(.06,5);expect(ray(0)[0].distance).toBeGreaterThan(.08);
    }
    local.material.dispose();disposeTree(batch);
  });

  it('keeps tea dispenser at measured minimum height and grounded support with static recess',()=>{
    const project=createDefaultProject('restaurant');
    const support={...createFixture('counter',1,1,'active'),id:'tea-support',x:1,y:1,width:1.5,depth:1,height:.85,placementMode:'floor' as const};
    const tea={...createFixture('custom',1.2,1.2,'active'),id:'tea',x:1.2,y:1.2,width:.45,depth:.527,height:.84,placementMode:'surface' as const,supportFixtureId:support.id,assetPresetId:'hoshizaki-pte100h3wb-wh-min840',shapeKey:'tea-dispenser-counter' as const};
    const near=builtinAssetForPreset('hoshizaki-pte100h3wb-wh-min840')!;
    const type:FixtureTypeDefinition={id:'tea-type',name:'PTE-100H3WB-WH',assetModelId:near.id,width:.45,depth:.527,height:.84,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...tea,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([support,linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([support,{...linked,height:.86}],[type],[near],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([{...linked,supportFixtureId:undefined}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([support,tea],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_tea-dispenser-counter') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    disposeTree(batch);
  });

  it('keeps MCF closed cabinet at authenticated envelope with measured foot gap',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'mcf',width:.85,depth:.50,height:1.53,placementMode:'floor' as const,assetPresetId:'maruzen-mcf085b',shapeKey:'knife-board-cabinet-closed' as const};
    const near=builtinAssetForPreset('maruzen-mcf085b')!;
    const type:FixtureTypeDefinition={id:'mcf-type',name:'MCF-085B',assetModelId:near.id,width:.85,depth:.50,height:1.53,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:1.55}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_knife-board-cabinet-closed') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    expect(new THREE.Raycaster(new THREE.Vector3(0,-.5+.07/1.53,-1),new THREE.Vector3(0,0,1)).intersectObject(local)).toHaveLength(0);
    local.material.dispose();disposeTree(batch);
  });

  it('keeps MSD empty receiving deck at 900mm and rejects resized native',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'msd',width:.53,depth:.64,height:.90,placementMode:'floor' as const,assetPresetId:'maruzen-msdl5151',shapeKey:'open-lift-dish-dispenser' as const};
    const near=builtinAssetForPreset('maruzen-msdl5151')!;
    const type:FixtureTypeDefinition={id:'msd-type',name:'MSD-L5151',assetModelId:near.id,width:.53,depth:.64,height:.90,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:.92}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_open-lift-dish-dispenser') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    expect(new THREE.Raycaster(new THREE.Vector3(0,0,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0].point.z).toBeGreaterThan(.3);
    local.material.dispose();disposeTree(batch);
  });

  it('keeps X-J open empty cart at measured deployed dimensions and rejects resize',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'xcart',width:.71,depth:.66,height:.95,placementMode:'floor' as const,assetPresetId:'yamazaki-ca387000xmb',shapeKey:'x-frame-dust-cart-open' as const};
    const near=builtinAssetForPreset('yamazaki-ca387000xmb')!;
    const type:FixtureTypeDefinition={id:'xcart-type',name:'X-J',assetModelId:near.id,width:.71,depth:.66,height:.95,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:.97}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_x-frame-dust-cart-open') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    expect(new THREE.Raycaster(new THREE.Vector3(0,1,0),new THREE.Vector3(0,-1,0)).intersectObject(local)[0].point.y).toBeLessThan(-.25);
    const colour=new THREE.Color();mesh.getColorAt(0,colour);expect(colour.toArray()).toEqual([1,1,1]);
    local.material.dispose();disposeTree(batch);
  });

  it('keeps P24 24 actual octagonal apertures and exact measured nominal envelope',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'p24',width:.972,depth:.208,height:.54,placementMode:'floor' as const,assetPresetId:'yamazaki-ya97lidbl',shapeKey:'umbrella-stand-octo-open' as const};
    const near=builtinAssetForPreset('yamazaki-ya97lidbl')!;
    const type:FixtureTypeDefinition={id:'p24-type',name:'P24',assetModelId:near.id,width:.972,depth:.208,height:.54,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:.56}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_umbrella-stand-octo-open') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    for(let i=0;i<12;i++)for(const z of [-.23,.23])expect(new THREE.Raycaster(new THREE.Vector3((i-5.5)/12,1,z),new THREE.Vector3(0,-1,0)).intersectObject(local)[0].point.y).toBeLessThan(.4);
    expect(new THREE.Raycaster(new THREE.Vector3(0,1,0),new THREE.Vector3(0,-1,0)).intersectObject(local)[0].point.y).toBeGreaterThan(.4);
    local.material.dispose();disposeTree(batch);
  });

  it('keeps YG single pole stored belt within measured diameter and height',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'yg',width:.406,depth:.406,height:.972,placementMode:'floor' as const,assetPresetId:'yamazaki-yg41lpc',shapeKey:'guide-pole-belt-stowed' as const};
    const near=builtinAssetForPreset('yamazaki-yg41lpc')!;
    const type:FixtureTypeDefinition={id:'yg-type',name:'YG-41L-PC',assetModelId:near.id,width:.406,depth:.406,height:.972,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:1}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_guide-pole-belt-stowed') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    expect(new THREE.Raycaster(new THREE.Vector3(.35,.32,1),new THREE.Vector3(0,0,-1)).intersectObject(local)).toHaveLength(0);
    local.material.dispose();disposeTree(batch);
  });

  it('keeps YO blank recessed sign body at measured nominal envelope, no resized native',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'yo',width:.46,depth:.3,height:.68,placementMode:'floor' as const,assetPresetId:'yamazaki-yo52lpc',shapeKey:'sign-brilliant-c-blank' as const};
    const near=builtinAssetForPreset('yamazaki-yo52lpc')!;
    const type:FixtureTypeDefinition={id:'yo-type',name:'YO-52L-PC',assetModelId:near.id,width:.46,depth:.3,height:.68,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:.70}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_sign-brilliant-c-blank') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    const ray=new THREE.Raycaster(new THREE.Vector3(.05,0,-1),new THREE.Vector3(0,0,1));
    const hit=ray.intersectObject(local)[0];expect(hit.point.z).toBeGreaterThan(-.35);expect(hit.point.z).toBeLessThan(-.1);
    local.material.dispose();disposeTree(batch);
  });

  it('keeps MBRC empty twenty-tier rail cart measured envelope with clear center',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'mbrc',width:.495,depth:.620,height:1.705,placementMode:'floor' as const,assetPresetId:'maruzen-mbrc620',shapeKey:'bakery-rack-cart-empty' as const};
    const near=builtinAssetForPreset('maruzen-mbrc620')!;
    const type:FixtureTypeDefinition={id:'mbrc-type',name:'MBRC-620',assetModelId:near.id,width:.495,depth:.620,height:1.705,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:1.75}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_bakery-rack-cart-empty') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    for(let i=0;i<20;i++){
      const y=-.5+220/1705+i*73/1705;
      expect(new THREE.Raycaster(new THREE.Vector3(0,y,-1),new THREE.Vector3(0,0,1)).intersectObject(local)).toHaveLength(0);
      for(const x of [-.426,.426])expect(new THREE.Raycaster(new THREE.Vector3(x,y+.001,-1),new THREE.Vector3(0,0,1)).intersectObject(local).length).toBeGreaterThan(0);
    }
    local.material.dispose();disposeTree(batch);
  });

  it('keeps YB static minimum-height standing support at measured envelope',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'yb',width:.430,depth:.375,height:.600,placementMode:'floor' as const,assetPresetId:'yamazaki-yb173lle-min600',shapeKey:'stand-support-chair-min600' as const};
    const near=builtinAssetForPreset('yamazaki-yb173lle-min600')!;
    const type:FixtureTypeDefinition={id:'yb-type',name:'YB-173L-LE',assetModelId:near.id,width:.430,depth:.375,height:.600,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:.65}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_stand-support-chair-min600') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    expect(new THREE.Raycaster(new THREE.Vector3(0,.04,-1),new THREE.Vector3(0,0,1)).intersectObject(local)).toHaveLength(0);
    local.material.dispose();disposeTree(batch);
  });

  it('keeps three-seat YB168 exact untextured far and independent curved seats',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'bench',width:1.48,depth:.395,height:.430,placementMode:'floor' as const,assetPresetId:'yamazaki-yb168lwn',shapeKey:'three-seat-plywood-bench' as const};
    const near=builtinAssetForPreset('yamazaki-yb168lwn')!,far=builtinAssetForPreset('yamazaki-yb168lwn','far','0.1.1')!;
    const type:FixtureTypeDefinition={id:'bench-type',name:'YB-168L-WN',assetModelId:near.id,width:1.48,depth:.395,height:.430,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    const req=fastBuiltinFixtureImportRequests([linked],[type],[near],'active');
    expect(req).toHaveLength(1);expect(req[0].asset?.storageKey).toBe(far.storageKey);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:.45}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_three-seat-plywood-bench') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    for(const x of [-500/1480,0,500/1480])expect(new THREE.Raycaster(new THREE.Vector3(x,1,0),new THREE.Vector3(0,-1,0)).intersectObject(local)[0].point.y).toBeGreaterThan(.38);
    for(const x of [-250/1480,250/1480])expect(new THREE.Raycaster(new THREE.Vector3(x,1,0),new THREE.Vector3(0,-1,0)).intersectObject(local)[0].point.y).toBeLessThan(.38);
    local.material.dispose();disposeTree(batch);
  });

  it('bounds presentation isolation to unique visible exact authenticated native roots',()=>{
    const root=new THREE.Group();
    const fixture=(id:string)=>{const child=new THREE.Group();child.name='Imported_'+id;child.userData={selectableId:id,importedAssetScalePolicy:'manufacturer-envelope-native',fastBuiltinDraws:4};root.add(child);return child;};
    const a=fixture('a'),b=fixture('b');
    expect(nativeFixtureIsolationTargets(root,{id:'a',ids:['a','b']})).toEqual([b]);
    expect(a.visible&&b.visible).toBe(true);
    expect(nativeFixtureIsolationTargets(root,{id:'a',ids:['a','a']})).toBeNull();
    b.visible=false;expect(nativeFixtureIsolationTargets(root,{id:'a',ids:['a','b']})).toBeNull();b.visible=true;
    delete b.userData.fastBuiltinDraws;expect(nativeFixtureIsolationTargets(root,{id:'a',ids:['a','b']})).toBeNull();
  });

  it('keeps PVN901 exact two-tier empty cart measured envelope and open basket chamber',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'shopcart',width:.521,depth:.571,height:.951,placementMode:'floor' as const,assetPresetId:'yamato-pvn901ec100',shapeKey:'shopping-cart-two-tier-empty' as const};
    const near=builtinAssetForPreset('yamato-pvn901ec100')!;
    const type:FixtureTypeDefinition={id:'shopcart-type',name:'PVN901EC100',assetModelId:near.id,width:.521,depth:.571,height:.951,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:1.0}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_shopping-cart-two-tier-empty') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    for(const y of [-.04,.30])expect(new THREE.Raycaster(new THREE.Vector3(0,y,-1),new THREE.Vector3(0,0,1)).intersectObject(local)).toHaveLength(0);
    local.material.dispose();disposeTree(batch);
  });

  it('keeps SL20 folded handles basket grounded on support with open top',()=>{
    const project=createDefaultProject('restaurant');
    const support={...createFixture('counter',1,1,'active'),id:'basket-support',x:1,y:1,width:1.5,depth:1,height:.85,placementMode:'floor' as const};
    const fixture={...createFixture('custom',1.2,1.2,'active'),id:'basket',x:1.2,y:1.2,width:.51,depth:.36,height:.24,placementMode:'surface' as const,supportFixtureId:support.id,assetPresetId:'yamato-sl20-red-darkgray-folded',shapeKey:'shopping-basket-perforated-folded' as const};
    const near=builtinAssetForPreset('yamato-sl20-red-darkgray-folded')!;
    const type:FixtureTypeDefinition={id:'basket-type',name:'SL20',assetModelId:near.id,width:.51,depth:.36,height:.24,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([support,linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([support,{...linked,height:.26}],[type],[near],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([{...linked,supportFixtureId:undefined}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([support,fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_shopping-basket-perforated-folded') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    expect(new THREE.Raycaster(new THREE.Vector3(0,1,0),new THREE.Vector3(0,-1,0)).intersectObject(local)[0].point.y).toBeLessThan(-.4);
    local.material.dispose();disposeTree(batch);
  });

  it('keeps garment rack fixed minimum open H frame measured envelope',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'rack',width:1.25,depth:.47,height:1.16,placementMode:'floor' as const,assetPresetId:'storeexpress-61-818-91-2-black-min1160',shapeKey:'garment-rack-h-base-min1160' as const};
    const near=builtinAssetForPreset('storeexpress-61-818-91-2-black-min1160')!;
    const type:FixtureTypeDefinition={id:'rack-type',name:'61-818-91-2',assetModelId:near.id,width:1.25,depth:.47,height:1.16,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:1.26}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_garment-rack-h-base-min1160') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    expect(new THREE.Raycaster(new THREE.Vector3(0,0,-1),new THREE.Vector3(0,0,1)).intersectObject(local)).toHaveLength(0);
    local.material.dispose();disposeTree(batch);
  });

  it('keeps curtainless fitting room open front and top, stage at eighty millimetres',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'fitting',width:.87,depth:.9,height:2.1,placementMode:'floor' as const,assetPresetId:'storeexpress-61-427-34-1-white-curtainless',shapeKey:'fitting-room-curtainless-open-top' as const};
    const near=builtinAssetForPreset('storeexpress-61-427-34-1-white-curtainless')!;
    const type:FixtureTypeDefinition={id:'fitting-type',name:'61-427-34-1',assetModelId:near.id,width:.87,depth:.9,height:2.1,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:2.2}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_fitting-room-curtainless-open-top') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    expect(new THREE.Raycaster(new THREE.Vector3(0,0,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0].point.z).toBeGreaterThan(.40);
    expect(new THREE.Raycaster(new THREE.Vector3(0,1,0),new THREE.Vector3(0,-1,0)).intersectObject(local)[0].point.y).toBeCloseTo(-.5+80/2100,6);
    local.material.dispose();disposeTree(batch);
  });

  it('keeps shoe fitting stool measured low seat, open frame and both inclined mirrors',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'shoe',width:.760,depth:.355,height:.4,placementMode:'floor' as const,assetPresetId:'storeexpress-61-139-7-1-shoe-mirror-stool',shapeKey:'shoe-mirror-stool-dual-ended' as const};
    const near=builtinAssetForPreset('storeexpress-61-139-7-1-shoe-mirror-stool')!;
    const type:FixtureTypeDefinition={id:'shoe-type',name:'61-139-7-1',assetModelId:near.id,width:.76,depth:.355,height:.4,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:.45}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_shoe-mirror-stool-dual-ended') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    expect(new THREE.Raycaster(new THREE.Vector3(0,0,-1),new THREE.Vector3(0,0,1)).intersectObject(local)).toHaveLength(0);
    for(const sign of [-1,1]){const hit=new THREE.Raycaster(new THREE.Vector3(sign,0,0),new THREE.Vector3(-sign,0,0)).intersectObject(local)[0];expect(hit).toBeDefined();expect(hit.point.x*sign).toBeGreaterThan(.25);}
    local.material.dispose();disposeTree(batch);
  });

  it('keeps CM691 open A frame with actual carry openings and blank display',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'sign',width:.330,depth:.380,height:.887,placementMode:'floor' as const,assetPresetId:'first-comabo-cm691-yellow-open',shapeKey:'signage-digital-a-frame-open' as const};
    const near=builtinAssetForPreset('first-comabo-cm691-yellow-open')!;
    const type:FixtureTypeDefinition={id:'sign-type',name:'CM691',assetModelId:near.id,width:.33,depth:.38,height:.887,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,height:.9}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_signage-digital-a-frame-open') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    expect(new THREE.Raycaster(new THREE.Vector3(0,.4,-1),new THREE.Vector3(0,0,1)).intersectObject(local)).toHaveLength(0);
    expect(new THREE.Raycaster(new THREE.Vector3(-1,0,0),new THREE.Vector3(1,0,0)).intersectObject(local)).toHaveLength(0);
    expect(new THREE.Raycaster(new THREE.Vector3(0,0,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0].point.z).toBeLessThan(-.2);
    local.material.dispose();disposeTree(batch);
  });

  it('gates only the canonical closed lateral showcase and keeps the editing proxy open without false opaque glass',()=>{
    const project=createDefaultProject('retail');
    const fixture:Fixture={...createFixture('shelf',1,1,'active'),id:'lateral',width:.954,depth:.419,height:1.8,placementMode:'floor',assetPresetId:'storeexpress-lateral-showcase-90-180',shapeKey:'lateral-glass-showcase-closed'};
    const near=builtinAssetForPreset('storeexpress-lateral-showcase-90-180')!;
    const type:FixtureTypeDefinition={id:'lateral-type',name:'61-830-39-2',assetModelId:near.id,width:.954,depth:.419,height:1.8,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    for(const changed of [{...linked,shapeKey:'shelf-glass' as const},{...linked,width:.9},{...linked,depth:.4},{...linked,height:1.7},{...linked,placementMode:'surface' as const},{...linked,supportFixtureId:'stale'},{...linked,hostWallId:'stale'},{...linked,phase:'demolish' as const}])expect(fastBuiltinFixtureImportRequests([changed],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_lateral-glass-showcase-closed') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);
    for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    const frontRay=(mm:number)=>new THREE.Raycaster(new THREE.Vector3(0,mm/1800-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local);
    expect(frontRay(100)).toHaveLength(0); // lower open legs
    for(const mm of [637.4,921.8,1206.2,1490.6])expect(frontRay(mm)[0].point.z).toBeLessThan(-.4); // four distinct shelf edges
    expect(frontRay(780)[0].point.z).toBeGreaterThan(.4); // no front solid slab, black opaque back only
    const center=new THREE.Raycaster(new THREE.Vector3(0,1,0),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];
    expect(center.point.y).toBeCloseTo(353/1800-.5,6); // clear shelf proxy outlines, base deck
    local.material.dispose();disposeTree(batch);
  });

  it('gates the exact tabletop MEG-066 envelope on a grounded containing support and depicts the actual open cooking layout',()=>{
    const project=createDefaultProject('restaurant');
    const support:Fixture={...createFixture('table4',.5,.5,'active'),id:'worktop',x:.5,y:.5,width:1.2,depth:.8,height:.85,placementMode:'floor',rotation:0};
    const fixture:Fixture={...createFixture('custom',.8,.585,'active'),id:'griddle',x:.8,y:.585,width:.6,depth:.63,height:.4,placementMode:'surface',rotation:0,supportFixtureId:support.id,assetPresetId:'maruzen-meg066',shapeKey:'electric-griddle-countertop'};
    const near=builtinAssetForPreset('maruzen-meg066')!;
    const type:FixtureTypeDefinition={id:'griddle-type',name:'MEG-066',assetModelId:near.id,width:.6,depth:.63,height:.4,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    const valid=fastBuiltinFixtureImportRequests([support,linked],[type],[near],'active');expect(valid).toHaveLength(1);expect(valid[0].fixture.id).toBe(linked.id);
    for(const [host,child] of [
      [support,{...linked,supportFixtureId:undefined}],
      [support,{...linked,placementMode:'floor' as const}],
      [{...support,levelId:'other'},linked],
      [{...support,depth:.6},linked],
      [support,{...linked,x:1.25}],
      [support,{...linked,width:.62}],
      [support,{...linked,shapeKey:'fryer-counter' as const}],
    ] as const)expect(fastBuiltinFixtureImportRequests([host,child],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([support,fixture],project);
    const mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_electric-griddle-countertop') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);
    for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    const ray=(x:number,z:number)=>new THREE.Raycaster(new THREE.Vector3(x,1,z),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];
    expect(ray(0,55/630).point.y).toBeCloseTo(.25,6);
    expect(ray(0,-225/630).point.y).toBeLessThan(.25);
    expect(ray(0,290/630).point.y).toBeCloseTo(.5,6);
    const colors=mesh.geometry.getAttribute('color');expect(Array.from({length:colors.count},(_,i)=>colors.getX(i)-colors.getY(i)).some(x=>x>.2)).toBe(true);
    local.material.dispose();disposeTree(batch);
    const invalid=createFastFixtureBatch([support,{...fixture,supportFixtureId:undefined}],project);
    expect(invalid.getObjectByName('Fixture_FastBatch_Bodies_electric-griddle-countertop')).toBeUndefined();disposeTree(invalid);
  });

  it('admits exact BS2-126N and keeps two recessed open wells without a false countertop',()=>{
    const project=createDefaultProject('restaurant');
    const fixture={...createFixture('custom',1,1,'active'),id:'twin-sink',width:1.2,depth:.6,height:.8,placementMode:'floor' as const,assetPresetId:'maruzen-bs2-126n',shapeKey:'sink-double-no-backguard' as const};
    const near=builtinAssetForPreset('maruzen-bs2-126n')!;
    const type:FixtureTypeDefinition={id:'sink-type',name:'BS2-126N',assetModelId:near.id,width:1.2,depth:.6,height:.8,frontClearance:0,sideClearance:0,utilities:[]};
    const linked={...fixture,fixtureTypeId:type.id};
    expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
    expect(fastBuiltinFixtureImportRequests([{...linked,width:1.21}],[type],[near],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([{...linked,shapeKey:'sink-single'}],[type],[near],'active')).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_sink-double-no-backguard') as THREE.InstancedMesh;
    expect(mesh.count).toBe(1);
    for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    const topRay=(x:number,z:number)=>new THREE.Raycaster(new THREE.Vector3(x,1,z),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];
    for(const center of [-297.5/1200,297.5/1200])for(const [dx,z] of [[0,0],[-.12,-.2],[.12,-.2],[-.12,.2],[.12,.2]])expect(topRay(center+dx,z).point.y).toBeCloseTo(.1875,5);
    expect(topRay(0,0).point.y).toBeCloseTo(.5,5);
    expect(new THREE.Raycaster(new THREE.Vector3(0,-.15,-1),new THREE.Vector3(0,0,1)).intersectObject(local)).toHaveLength(0);
    local.material.dispose();disposeTree(batch);
  });

  it('renders fast fixture bodies unlit and keeps front cues aligned with all cardinal 2D rotations', () => {
    const project = createDefaultProject('retail');
    const rotations = [0, 90, 180, 270];
    const fixtures = rotations.map((rotation, index) => ({
      ...createFixture('shelf', 2 + index * 1.5, 2, 'active'),
      id: `cardinal-${rotation}`,
      rotation,
      color: index % 2 === 0 ? '#9c7653' : '#53786f',
    }));
    const batch = createFastFixtureBatch(fixtures, project);
    const bodies = batch.getObjectByName('Fixture_FastBatch_Bodies') as THREE.InstancedMesh;
    const fronts = batch.getObjectByName('Fixture_FastBatch_FrontIndicators') as THREE.InstancedMesh;
    const bodyMaterial = bodies.material as THREE.MeshBasicMaterial;
    const outlineMaterial = (batch.getObjectByName('Fixture_FastBatch_Outlines') as THREE.InstancedMesh).material as THREE.MeshBasicMaterial;

    expect(bodyMaterial).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect(bodyMaterial.vertexColors).toBe(false);
    expect(bodies.instanceColor).not.toBeNull();
    expect(bodies.geometry.getAttribute('color')).toBeUndefined();
    expect(bodyMaterial.toneMapped).toBe(false);
    expect(bodyMaterial.transparent).toBe(false);
    expect(bodyMaterial.depthWrite).toBe(true);
    expect(outlineMaterial.side).toBe(THREE.BackSide);
    expect(outlineMaterial.depthWrite).toBe(false);

    const expectedDirections = [
      new THREE.Vector3(0, 0, -1),
      new THREE.Vector3(1, 0, 0),
      new THREE.Vector3(0, 0, 1),
      new THREE.Vector3(-1, 0, 0),
    ];
    rotations.forEach((_, index) => {
      const bodyMatrix = new THREE.Matrix4();
      const frontMatrix = new THREE.Matrix4();
      bodies.getMatrixAt(index, bodyMatrix);
      fronts.getMatrixAt(index, frontMatrix);
      const bodyPosition = new THREE.Vector3().setFromMatrixPosition(bodyMatrix);
      const frontPosition = new THREE.Vector3().setFromMatrixPosition(frontMatrix);
      const direction = frontPosition.sub(bodyPosition).setY(0).normalize();
      expect(direction.x).toBeCloseTo(expectedDirections[index].x, 5);
      expect(direction.z).toBeCloseTo(expectedDirections[index].z, 5);
    });
    const cuePositions = fronts.geometry.getAttribute('position');
    expect(cuePositions.getZ(2)).toBeLessThan(cuePositions.getZ(0));
    disposeTree(batch);
  });

  it('merges bounded generic dining shapes per kind without changing authored tabletop dimensions, selection or seat records', () => {
    const project=createDefaultProject('retail');
    for(const [kind,triangles] of [['table2',156],['table4',252]] as const){
      const geometry=createFastDiningTableGeometry(kind);
      expect(geometry.index!.count/3).toBe(triangles);
      expect(geometry.getAttribute('color').count).toBe(geometry.getAttribute('position').count);
      const positions=geometry.getAttribute('position');
      const top=new THREE.Box3();for(let i=0;i<24;i++)top.expandByPoint(new THREE.Vector3().fromBufferAttribute(positions,i));
      expect(top.min.x).toBeCloseTo(-.5);expect(top.max.x).toBeCloseTo(.5);expect(top.min.z).toBeCloseTo(-.5);expect(top.max.z).toBeCloseTo(.5);expect(top.max.y).toBeCloseTo(.5);
      const bounds=geometry.boundingBox!;expect(bounds.min.y).toBeCloseTo(-.5);expect(bounds.max.y).toBeCloseTo(.5);
      expect(bounds.max.x).toBeGreaterThan(.5); // tucked chair context is visible beyond the tabletop
      geometry.dispose();
    }
    const table2={...createFixture('table2',1,1,'active'),id:'t2'};
    const table4={...createFixture('table4',3,1,'active'),id:'t4'};
    const preset={...createFixture('table4',5,1,'active'),id:'manufacturer',assetPresetId:'ikea-sandsberg-09420394-black'};
    const fixtures=[table2,table4,preset];const before=JSON.stringify(fixtures);
    const batch=createFastFixtureBatch(fixtures,project);
    const t2=batch.getObjectByName('Fixture_FastBatch_Bodies_table2') as THREE.InstancedMesh;
    const t4=batch.getObjectByName('Fixture_FastBatch_Bodies_table4') as THREE.InstancedMesh;
    const boxes=batch.getObjectByName('Fixture_FastBatch_Bodies') as THREE.InstancedMesh;
    expect(t2.userData.fastDiningSeatCount).toBe(2);expect(t4.userData.fastDiningSeatCount).toBe(4);
    expect((t4.material as THREE.MeshBasicMaterial).vertexColors).toBe(true);
    expect(boxes.userData.fixtureIds).toEqual(['manufacturer']);expect(batch.children).toHaveLength(5);
    expect(resolveSelectionFromIntersection({object:t4,instanceId:0})).toEqual({type:'fixture',id:'t4'});
    expect(JSON.stringify(fixtures)).toBe(before);
    disposeTree(batch);
    const dense=createFastFixtureBatch(Array.from({length:30},(_,i)=>({...table4,id:'table-'+String(i).padStart(2,'0')})),project);
    expect((dense.getObjectByName('Fixture_FastBatch_Bodies_table4') as THREE.InstancedMesh).count).toBe(24);
    expect((dense.getObjectByName('Fixture_FastBatch_Bodies') as THREE.InstancedMesh).count).toBe(6);disposeTree(dense);
  });

  it('uses bounded counter and standalone chair meshes within exact envelopes and suppresses viewing arrows without losing selection',()=>{
    const project=createDefaultProject('retail');
    for(const [kind,triangles] of [['counter',60],['chair',72]] as const){const geometry=createFastDiningTableGeometry(kind);expect(geometry.index!.count/3).toBe(triangles);expect(geometry.boundingBox!.max.x).toBeCloseTo(.5);expect(geometry.boundingBox!.max.y).toBeCloseTo(.5);expect(geometry.boundingBox!.max.z).toBeCloseTo(.5);expect(geometry.boundingBox!.min.x).toBeCloseTo(-.5);expect(geometry.boundingBox!.min.y).toBeCloseTo(-.5);expect(geometry.boundingBox!.min.z).toBeCloseTo(-.5);geometry.dispose();}
    const counter={...createFixture('counter',1,1,'active'),id:'counter'};
    const chair={...createFixture('chair',3,1,'active'),id:'chair'};
    const batch=createFastFixtureBatch([counter,chair],project,[],false);
    const cues=batch.getObjectByName('Fixture_FastBatch_FrontIndicators')!;
    const counterBody=batch.getObjectByName('Fixture_FastBatch_Bodies_counter') as THREE.InstancedMesh;
    const chairBody=batch.getObjectByName('Fixture_FastBatch_Bodies_chair') as THREE.InstancedMesh;
    expect(cues.visible).toBe(false);expect(counterBody.userData.fastDiningSeatCount).toBe(0);expect(chairBody.userData.fastDiningSeatCount).toBe(1);
    expect(resolveSelectionFromIntersection({object:chairBody,instanceId:0})).toEqual({type:'fixture',id:'chair'});
    expect(setFastFixtureFrontIndicatorsVisible(batch,true)).toBe(true);expect(cues.visible).toBe(true);
    expect(setFastFixtureFrontIndicatorsVisible(batch,false)).toBe(true);expect(cues.visible).toBe(false);disposeTree(batch);
  });

  it('uses only the reviewed exact measured chair envelope as a recognizable non-native fallback',()=>{
    const project=createDefaultProject('retail');const fixture={...createFixture('chair',1,1,'active'),id:'exact',assetPresetId:'ikea-sandsberg-chair-80605430-black',placementMode:'floor' as const,width:.39,depth:.47,height:.77};
    expect(isKnownMeasuredChairProxy(fixture)).toBe(true);expect(isKnownMeasuredChairProxy({...fixture,width:.40})).toBe(false);expect(isKnownMeasuredChairProxy({...fixture,assetPresetId:'unknown'})).toBe(false);expect(isKnownMeasuredChairProxy({...fixture,placementMode:'surface'})).toBe(false);
    const many=Array.from({length:20},(_,i)=>({...fixture,id:'exact-'+i,x:i}));
    const batch=createFastFixtureBatch(many,project,[],false);const bodies=batch.getObjectByName('Fixture_FastBatch_Bodies_chair') as THREE.InstancedMesh;expect(bodies.count).toBe(20);expect(bodies.userData.fastMeasuredProxyFixtureIds).toEqual(many.map(f=>f.id));expect(bodies.userData.importedAssetVerifiedSha256).toBeUndefined();
    expect(resolveSelectionFromIntersection({object:bodies,instanceId:3})).toEqual({type:'fixture',id:'exact-3'});
    expect(setProceduralFixtureProxyVisibility(batch,'exact-3',false)).toBe(true);const hidden=new THREE.Matrix4(),other=new THREE.Matrix4();bodies.getMatrixAt(3,hidden);bodies.getMatrixAt(4,other);expect(hidden.determinant()).toBeCloseTo(0);expect(other.determinant()).toBeGreaterThan(0);disposeTree(batch);
  });

  it('resolves a surface appliance support across split table/body batches and restores hidden table instances',()=>{
    const project=createDefaultProject('retail');const levels:Level[]=[{id:'active',name:'Ground',elevation:0,height:3.2,locked:false}];
    const table={...createFixture('table4',1,1,'active'),id:'support',height:.72,placementMode:'floor' as const};
    const appliance={...createFixture('custom',1.3,1.2,'active'),id:'appliance',width:.3,depth:.3,height:.2,placementMode:'surface' as const,supportFixtureId:table.id};
    const fixtures=[table,appliance];const batch=createFastFixtureBatch(fixtures,project);
    const root=new THREE.Group(),active=levelRoot('active',0);active.add(batch);root.add(active);
    const boxes=batch.getObjectByName('Fixture_FastBatch_Bodies') as THREE.InstancedMesh;
    const tableBatch=batch.getObjectByName('Fixture_FastBatch_Bodies_table4') as THREE.InstancedMesh;
    const matrix=new THREE.Matrix4();boxes.getMatrixAt(0,matrix);expect(new THREE.Vector3().setFromMatrixPosition(matrix).y).toBeCloseTo(.82);
    expect(updateRetainedFixtureTransforms(root,[{...table,height:.9},appliance],project,levels,[])).toBe(true);
    boxes.getMatrixAt(0,matrix);expect(new THREE.Vector3().setFromMatrixPosition(matrix).y).toBeCloseTo(1.0);
    expect(setProceduralFixtureProxyVisibility(root,table.id,false)).toBe(true);tableBatch.getMatrixAt(0,matrix);expect(matrix.determinant()).toBeCloseTo(0);
    expect(setProceduralFixtureProxyVisibility(root,table.id,true)).toBe(true);expect(updateRetainedFixtureTransforms(root,fixtures,project,levels,[])).toBe(true);
    tableBatch.getMatrixAt(0,matrix);expect(matrix.determinant()).toBeGreaterThan(0);disposeTree(root);
  });

  it.each([250, 500])('keeps %i GLB-referencing fixtures fast in the viewport but imported and detailed in export staging', async (count) => {
    const project = createDefaultProject('retail');
    const fixtureType: FixtureTypeDefinition = {
      id: 'type-imported', name: 'Imported shelf', width: 1, depth: 0.5, height: 1.8,
      assetModelId: 'asset-shelf', frontClearance: 0.9, sideClearance: 0.1, utilities: [],
    };
    const asset: AssetModel = {
      id: 'asset-shelf', name: 'Shelf GLB', mimeType: 'model/gltf-binary', storageKey: 'asset-shelf-key',
      byteLength: 1024, updatedAt: '2026-07-28T00:00:00.000Z',
    };
    const levels: Level[] = [
      { id: 'active', name: 'Ground', elevation: 0, height: 3.2, locked: false },
      { id: 'upper', name: 'Upper', elevation: 4, height: 3.2, locked: false },
    ];
    const fixtures = fixturesFor(count).map((fixture, index) => ({
      ...fixture,
      kind: 'custom' as const,
      placementMode: 'wall' as const,
      levelId: index % 2 === 0 ? 'active' : 'upper',
      fixtureTypeId: fixtureType.id,
    }));
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    const viewSettings: ViewSettings = {
      ...DEFAULT_VIEW_SETTINGS,
      showGrid: false,
      showEdges: false,
      showShadows: false,
      layers: {
        spaces: false, walls: false, openings: false, ceilings: false, fixtures: true,
        obstacles: false, annotations: false, underlays: false,
      },
      sectionBox: { ...DEFAULT_VIEW_SETTINGS.sectionBox },
    };
    buildStackedStoreModel(
      modelRoot, helperRoot, project, levels, 'active', [], fixtures, [], [], [], [],
      DEFAULT_MATERIALS, viewSettings, 'fast', 1,
      () => new THREE.MeshStandardMaterial({ color: '#999999' }),
    );
    const drawUnits: THREE.InstancedMesh[] = [];
    modelRoot.traverse((object) => {
      if (object instanceof THREE.InstancedMesh && object.userData.fastFixtureBatch === true) drawUnits.push(object);
    });
    const bodies = drawUnits.filter((mesh) => mesh.userData.fastFixtureOutline !== true && mesh.userData.fastFixtureFrontIndicator !== true);
    const outlines = drawUnits.filter((mesh) => mesh.userData.fastFixtureOutline === true);
    const frontIndicators = drawUnits.filter((mesh) => mesh.userData.fastFixtureFrontIndicator === true);
    const targetFixture = fixtures.at(-1)!;
    const targetBody = bodies.find((mesh) => (mesh.userData.fixtureIds as string[]).includes(targetFixture.id))!;
    const targetInstance = (targetBody.userData.fixtureIds as string[]).indexOf(targetFixture.id);
    const targetFront = frontIndicators.find((mesh) => (mesh.userData.fixtureIds as string[]).includes(targetFixture.id))!;
    const targetFrontInstance = (targetFront.userData.fixtureIds as string[]).indexOf(targetFixture.id);

    expect(drawUnits).toHaveLength(6);
    expect(bodies).toHaveLength(2);
    expect(outlines).toHaveLength(2);
    expect(frontIndicators).toHaveLength(2);
    expect(bodies.reduce((sum, mesh) => sum + mesh.count, 0)).toBe(count);
    expect(outlines.reduce((sum, mesh) => sum + mesh.count, 0)).toBe(count);
    expect(fixtureImportRequestsForLod('fast', fixtures, [fixtureType], [asset])).toHaveLength(0);
    expect(fixtureImportRequestsForLod('detailed', fixtures, [fixtureType], [asset])).toHaveLength(count);
    expect(modelRoot.children.some((child) => child.name.startsWith('Imported_'))).toBe(false);
    expect(resolveSelectionFromIntersection({ object: targetBody, instanceId: targetInstance })).toEqual({
      type: 'fixture',
      id: targetFixture.id,
    });
    const renderedColor = targetBody.getColorAt(targetInstance, new THREE.Color());
    expect(renderedColor.getHex()).toBe(fastFixtureDisplayColor(targetFixture.color).getHex());
    expect(targetBody.userData.semanticColorFloor).toBe(0.42);
    const bodyMatrix = new THREE.Matrix4();
    const frontMatrix = new THREE.Matrix4();
    targetBody.getMatrixAt(targetInstance, bodyMatrix);
    targetFront.getMatrixAt(targetFrontInstance, frontMatrix);
    const bodyPosition = new THREE.Vector3().setFromMatrixPosition(bodyMatrix);
    const frontPosition = new THREE.Vector3().setFromMatrixPosition(frontMatrix);
    expect(frontPosition.z).toBeLessThan(bodyPosition.z);
    expect(frontPosition.y).toBeGreaterThan(bodyPosition.y);
    outlines.forEach((outline) => {
      expect(outline.userData.ignoreRaycast).toBe(true);
      expect(outline.userData.exportExcluded).toBe(true);
    });
    frontIndicators.forEach((indicator) => {
      expect(indicator.userData.ignoreRaycast).toBe(true);
      expect(indicator.userData.exportExcluded).toBe(true);
      expect(indicator.userData.semanticRole).toBe('fixture-front-direction');
    });

    const vendorGeometry = new THREE.BoxGeometry(0.5, 1.2, 0.45);
    vendorGeometry.userData = { sharedResource: true };
    const vendorMaterial = new THREE.MeshStandardMaterial({ color: '#4a7a72', roughness: 0.42 });
    vendorMaterial.userData = { sharedResource: true };
    const vendorMesh = new THREE.Mesh(vendorGeometry, vendorMaterial);
    // Deliberately collides with the procedural naming prefix: imported authored meshes must stay visible.
    vendorMesh.name = 'Fixture_VendorAuthored';
    const vendorSource = new THREE.Group();
    vendorSource.name = 'VendorSource';
    vendorSource.add(vendorMesh);
    vendorSource.updateMatrixWorld(true);
    const loadGltfScene = vi.fn(async () => vendorSource);
    const detailed = await createDetailedExportScene({
      project,
      levels,
      activeLevelId: 'active',
      zones: [],
      fixtures,
      fixtureTypes: [fixtureType],
      obstacles: [],
      walls: [],
      openings: [],
      ceilings: [],
      materials: DEFAULT_MATERIALS,
      assets: [asset],
      viewSettings,
      sourceRoot: modelRoot,
      loadGltfScene,
      floorMaterialFactory: () => new THREE.MeshStandardMaterial({ color: '#999999' }),
    });
    expect(loadGltfScene).toHaveBeenCalledTimes(1);
    expect(detailed.cancelled).toBe(false);
    expect(detailed.failedImports).toBe(0);
    expect(detailed.importedCount).toBe(count);
    expect(detailed.root.children.filter((child) => child.name.startsWith('Imported_'))).toHaveLength(count);
    const proceduralGroups: THREE.Object3D[] = [];
    const importedVendorMeshes: THREE.Object3D[] = [];
    let detailedFastBatchCount = 0;
    detailed.root.traverse((object) => {
      if (object.userData.fixtureId && object.name.startsWith('Fixture_')) proceduralGroups.push(object);
      if (object.name === 'Fixture_VendorAuthored') importedVendorMeshes.push(object);
      if (object instanceof THREE.InstancedMesh && object.userData.fastFixtureBatch === true) detailedFastBatchCount += 1;
    });
    expect(proceduralGroups).toHaveLength(count);
    expect(proceduralGroups.every((object) => object.visible === false)).toBe(true);
    expect(importedVendorMeshes).toHaveLength(count);
    expect(importedVendorMeshes.every((object) => object.visible)).toBe(true);
    expect(detailedFastBatchCount).toBe(0);

    const exportStaging = createGlbExportStaging(detailed.root, createLevelPresentationState());
    let stagedImportedRoots = 0;
    let stagedVendorMeshes = 0;
    let stagedFastBatches = 0;
    exportStaging.root.traverse((object) => {
      if (object.name.startsWith('Imported_')) stagedImportedRoots += 1;
      if (object.name === 'Fixture_VendorAuthored' && object.visible) stagedVendorMeshes += 1;
      if (object instanceof THREE.InstancedMesh && object.userData.fastFixtureBatch === true) stagedFastBatches += 1;
    });
    expect(stagedImportedRoots).toBe(count);
    expect(stagedVendorMeshes).toBe(count);
    expect(stagedFastBatches).toBe(0);
    exportStaging.dispose();
    detailed.dispose();
    vendorGeometry.dispose();
    vendorMaterial.dispose();
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('attaches multiple GLB assets in stable fixture-id order regardless of load completion order', async () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [{ id: 'asset-level', name: 'Asset level', elevation: 0, height: 3.2, locked: false }];
    const fixtureTypes: FixtureTypeDefinition[] = [
      {
        id: 'type-a', name: 'Type A', width: 1, depth: 1, height: 1,
        assetModelId: 'asset-a', frontClearance: 0, sideClearance: 0, utilities: [],
      },
      {
        id: 'type-b', name: 'Type B', width: 1, depth: 1, height: 1,
        assetModelId: 'asset-b', frontClearance: 0, sideClearance: 0, utilities: [],
      },
    ];
    const assets: AssetModel[] = [
      {
        id: 'asset-a', name: 'Asset A', mimeType: 'model/gltf-binary', storageKey: 'asset-a.glb',
        byteLength: 100, updatedAt: '2026-08-09T00:00:00.000Z',
      },
      {
        id: 'asset-b', name: 'Asset B', mimeType: 'model/gltf-binary', storageKey: 'asset-b.glb',
        byteLength: 100, updatedAt: '2026-08-09T00:00:00.000Z',
      },
    ];
    const fixtureA: Fixture = {
      ...createFixture('custom', 1, 1, 'asset-level'),
      id: 'fixture-a',
      fixtureTypeId: 'type-a',
      placementMode: 'wall',
    };
    const fixtureB: Fixture = {
      ...createFixture('custom', 3, 1, 'asset-level'),
      id: 'fixture-b',
      fixtureTypeId: 'type-b',
      placementMode: 'wall',
    };
    const viewSettings: ViewSettings = {
      ...DEFAULT_VIEW_SETTINGS,
      showGrid: false,
      showEdges: false,
      showShadows: false,
      layers: {
        spaces: false, walls: false, openings: false, ceilings: false, fixtures: true,
        obstacles: false, annotations: false, underlays: false,
      },
      sectionBox: { ...DEFAULT_VIEW_SETTINGS.sectionBox },
    };
    const importedFixtureOrder = async (completionOrder: readonly AssetModel['id'][]) => {
      const pending = new Map(assets.map((asset) => [asset.id, deferred<THREE.Group>()]));
      const sources = new Map(assets.map((asset) => {
        const root = new THREE.Group();
        root.name = `Source_${asset.id}`;
        root.add(new THREE.Mesh(
          new THREE.BoxGeometry(0.8, 1, 0.6),
          new THREE.MeshStandardMaterial({ color: asset.id === 'asset-a' ? '#9c5c42' : '#426c9c' }),
        ));
        return [asset.id, root] as const;
      }));
      const loadGltfScene = vi.fn((asset: AssetModel) => pending.get(asset.id)!.promise);
      const work = createDetailedExportScene({
        project,
        levels,
        activeLevelId: 'asset-level',
        zones: [],
        // Deliberately reverse authored input order; hierarchy identity must still sort by stable id.
        fixtures: [fixtureB, fixtureA],
        fixtureTypes,
        obstacles: [], walls: [], openings: [], ceilings: [],
        materials: DEFAULT_MATERIALS,
        assets,
        viewSettings,
        loadGltfScene,
        floorMaterialFactory: () => new THREE.MeshStandardMaterial({ color: '#999999' }),
      });
      for (const assetId of completionOrder) {
        pending.get(assetId)!.resolve(sources.get(assetId)!);
        await Promise.resolve();
      }
      const detailed = await work;
      expect(loadGltfScene).toHaveBeenCalledTimes(2);
      expect(detailed.cancelled).toBe(false);
      expect(detailed.failedImports).toBe(0);
      expect(detailed.importedCount).toBe(2);
      const order = detailed.root.children
        .filter((child) => child.name.startsWith('Imported_'))
        .map((child) => child.userData.selectableId as string);
      detailed.dispose();
      return order;
    };

    expect(await importedFixtureOrder(['asset-b', 'asset-a'])).toEqual(['fixture-a', 'fixture-b']);
    expect(await importedFixtureOrder(['asset-a', 'asset-b'])).toEqual(['fixture-a', 'fixture-b']);
  });

  it('cancels a stalled detailed-export import and returns the procedural fallback without hanging', async () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [{ id: 'active', name: 'Ground', elevation: 0, height: 3.2, locked: false }];
    const fixtureType: FixtureTypeDefinition = {
      id: 'type-stalled', name: 'Stalled vendor model', width: 1, depth: 1, height: 1,
      assetModelId: 'asset-stalled', frontClearance: 0, sideClearance: 0, utilities: [],
    };
    const asset: AssetModel = {
      id: 'asset-stalled', name: 'Stalled GLB', mimeType: 'model/gltf-binary', storageKey: 'stalled-key',
      byteLength: 128, updatedAt: '2026-07-28T00:00:00.000Z',
    };
    const fixture: Fixture = {
      ...createFixture('custom', 1, 1, 'active'),
      id: 'fixture-stalled',
      fixtureTypeId: fixtureType.id,
      placementMode: 'wall',
    };
    const stalledLoad = deferred<THREE.Group>();
    const cancel = deferred<void>();
    const loadGltfScene = vi.fn(() => stalledLoad.promise);
    const viewSettings: ViewSettings = {
      ...DEFAULT_VIEW_SETTINGS,
      showGrid: false,
      showEdges: false,
      showShadows: false,
      layers: {
        spaces: false, walls: false, openings: false, ceilings: false, fixtures: true,
        obstacles: false, annotations: false, underlays: false,
      },
      sectionBox: { ...DEFAULT_VIEW_SETTINGS.sectionBox },
    };
    const work = createDetailedExportScene({
      project,
      levels,
      activeLevelId: 'active',
      zones: [],
      fixtures: [fixture],
      fixtureTypes: [fixtureType],
      obstacles: [],
      walls: [],
      openings: [],
      ceilings: [],
      materials: DEFAULT_MATERIALS,
      assets: [asset],
      viewSettings,
      loadGltfScene,
      cancelSignal: cancel.promise,
      floorMaterialFactory: () => new THREE.MeshStandardMaterial({ color: '#999999' }),
    });
    cancel.resolve();
    const detailed = await work;
    let procedural: THREE.Object3D | undefined;
    detailed.root.traverse((object) => {
      if (object.userData.fixtureId === fixture.id) procedural = object;
    });
    expect(loadGltfScene).toHaveBeenCalledOnce();
    expect(detailed.cancelled).toBe(true);
    expect(detailed.importedCount).toBe(0);
    expect(detailed.failedImports).toBe(1);
    expect(procedural?.visible).toBe(true);
    expect(detailed.root.children.some((child) => child.name.startsWith('Imported_'))).toBe(false);
    detailed.dispose();
  });

  it('retains batched objects across transforms and preserves hidden imported-model proxies', () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [{ id: 'active', name: 'Active', elevation: 0, height: 3.2, locked: false }];
    const fixtures = fixturesFor(4);
    const modelRoot = new THREE.Group();
    const active = levelRoot('active', 0);
    const batch = createFastFixtureBatch(fixtures, project);
    active.add(batch);
    modelRoot.add(active);
    const bodies = batch.getObjectByName('Fixture_FastBatch_Bodies') as THREE.InstancedMesh;
    const before = new THREE.Matrix4();
    bodies.getMatrixAt(0, before);

    const moved = fixtures.map((fixture, index) => index === 0 ? { ...fixture, x: fixture.x + 2.25, rotation: 37 } : fixture);
    expect(updateRetainedFixtureTransforms(modelRoot, moved, project, levels, [])).toBe(true);
    expect(batch.getObjectByName('Fixture_FastBatch_Bodies')).toBe(bodies);
    const after = new THREE.Matrix4();
    bodies.getMatrixAt(0, after);
    expect(after.elements).not.toEqual(before.elements);

    expect(setProceduralFixtureProxyVisibility(modelRoot, moved[0].id, false)).toBe(true);
    expect(updateRetainedFixtureTransforms(modelRoot, moved, project, levels, [])).toBe(true);
    const hidden = new THREE.Matrix4();
    bodies.getMatrixAt(0, hidden);
    expect(Math.abs(hidden.determinant())).toBeLessThan(1e-12);
    const visibleBounds = collectRenderableBounds(modelRoot, project);
    expect(visibleBounds.isEmpty()).toBe(false);
    expect(visibleBounds.getSize(new THREE.Vector3()).x).toBeGreaterThan(0.5);
    disposeTree(modelRoot);
  });

  it('keeps batched transforms in GLB staging and excludes only the live silhouette helper', () => {
    const project = createDefaultProject('retail');
    const modelRoot = new THREE.Group();
    const active = levelRoot('active', 0);
    const batch = createFastFixtureBatch(fixturesFor(8), project);
    active.add(batch);
    modelRoot.add(active);
    const helpers = new THREE.Group();
    const state = createLevelPresentationState();
    applyLevelPresentation(modelRoot, helpers, 'active', 'all', state);

    const liveBodies = batch.getObjectByName('Fixture_FastBatch_Bodies') as THREE.InstancedMesh;
    const staging = createGlbExportStaging(modelRoot, state);
    const stagedBodies = staging.root.getObjectByName('Fixture_FastBatch_Bodies') as THREE.InstancedMesh;
    const stagedOutlines = staging.root.getObjectByName('Fixture_FastBatch_Outlines') as THREE.InstancedMesh;
    const liveMatrix = new THREE.Matrix4();
    const stagedMatrix = new THREE.Matrix4();
    liveBodies.getMatrixAt(7, liveMatrix);
    stagedBodies.getMatrixAt(7, stagedMatrix);

    expect(stagedBodies).toBeInstanceOf(THREE.InstancedMesh);
    expect(stagedBodies.count).toBe(8);
    expect(stagedMatrix.elements).toEqual(liveMatrix.elements);
    expect(stagedBodies.visible).toBe(true);
    expect(stagedOutlines.visible).toBe(false);
    expect(batch.getObjectByName('Fixture_FastBatch_Outlines')?.visible).toBe(true);
    staging.dispose();
    restoreLevelPresentation(state);
    disposeTree(modelRoot);
  });
});

describe('ThreePreview scene readiness', () => {
  it('waits for GLB and texture work, settles failures, and serializes repeated exports', async () => {
    const barrier = new SceneReadinessBarrier();
    const glb = deferred<void>();
    const texture = deferred<void>();
    barrier.track(glb.promise);
    barrier.track(texture.promise);
    const operations: string[] = [];
    const first = barrier.runWhenReady(async () => {
      operations.push('first:start');
      await Promise.resolve();
      operations.push('first:end');
      return 'first';
    });
    const second = barrier.runWhenReady(() => {
      operations.push('second');
      return 'second';
    });

    await Promise.resolve();
    expect(operations).toEqual([]);
    expect(barrier.status).toEqual({ pending: 2, failures: 0, cancellations: 0 });
    expect(describeSceneReadiness(barrier.status)).toBe('3D資産読込中（2処理）');
    glb.resolve();
    texture.reject(new Error('simulated texture decode failure'));

    await expect(first).resolves.toBe('first');
    await expect(second).resolves.toBe('second');
    expect(operations).toEqual(['first:start', 'first:end', 'second']);
    expect(barrier.status).toEqual({ pending: 0, failures: 1, cancellations: 0 });
    expect(describeSceneReadiness(barrier.status)).toBe('一部の3D資産を簡易表示中');
  });

  it('cancels obsolete work and stops notifying after an unmount-style unsubscribe', async () => {
    const barrier = new SceneReadinessBarrier();
    const snapshots: Array<{ pending: number; failures: number; cancellations: number }> = [];
    const unsubscribe = barrier.subscribe((status) => snapshots.push(status));
    const obsolete = deferred<void>();
    const cancel = barrier.track(obsolete.promise);
    const operation = barrier.runWhenReady(() => 'ready');
    expect(snapshots.at(-1)).toEqual({ pending: 1, failures: 0, cancellations: 0 });
    unsubscribe();
    const snapshotCount = snapshots.length;
    cancel();
    await expect(operation).resolves.toBe('ready');
    expect(snapshots).toHaveLength(snapshotCount);
    expect(barrier.status).toEqual({ pending: 0, failures: 0, cancellations: 0 });
  });

  it('times out a stalled asset, cancels its loader, and releases a queued capture', async () => {
    vi.useFakeTimers();
    try {
      const barrier = new SceneReadinessBarrier();
      const stalled = deferred<void>();
      const onCancel = vi.fn();
      barrier.track(stalled.promise, { timeoutMs: 50, onCancel });
      const capture = barrier.runWhenReady(() => 'fallback-capture');
      expect(barrier.status).toEqual({ pending: 1, failures: 0, cancellations: 0 });

      await vi.advanceTimersByTimeAsync(50);
      await expect(capture).resolves.toBe('fallback-capture');
      expect(onCancel).toHaveBeenCalledOnce();
      expect(barrier.status).toEqual({ pending: 0, failures: 1, cancellations: 0 });
      expect(describeSceneReadiness(barrier.status)).toBe('一部の3D資産を簡易表示中');

      barrier.clearFailures();
      expect(barrier.status).toEqual({ pending: 0, failures: 0, cancellations: 0 });
      expect(describeSceneReadiness(barrier.status)).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });

  it('reports a user cancellation, releases queued work, and clears stale status on the next asset cycle', async () => {
    const barrier = new SceneReadinessBarrier();
    const stalled = deferred<void>();
    const onCancel = vi.fn();
    barrier.track(stalled.promise, { timeoutMs: 0, onCancel });
    const exportOperation = barrier.runWhenReady(() => 'fallback-export');

    barrier.cancelAll();
    await expect(exportOperation).resolves.toBe('fallback-export');
    expect(onCancel).toHaveBeenCalledOnce();
    expect(barrier.status).toEqual({ pending: 0, failures: 0, cancellations: 1 });
    expect(describeSceneReadiness(barrier.status)).toBe('3D資産の読込をキャンセルしました');

    const nextCycle = deferred<void>();
    barrier.track(nextCycle.promise, { timeoutMs: 0 });
    expect(barrier.status).toEqual({ pending: 1, failures: 0, cancellations: 0 });
    nextCycle.resolve();
    await barrier.waitUntilSettled();
    expect(barrier.status).toEqual({ pending: 0, failures: 0, cancellations: 0 });
  });
});

describe('ThreePreview authored material continuity', () => {
  it('copies decoded viewport textures into artifact materials with artifact-specific repeat and phase', () => {
    const project = createDefaultProject('retail');
    const definition: MaterialDefinition = {
      id: 'wall-textured',
      name: 'Textured wall',
      category: 'wall',
      baseColor: '#d8d0c1',
      roughness: 0.72,
      metalness: 0.02,
      opacity: 1,
      textureScale: 0.5,
      baseColorAssetId: 'texture-color',
      normalAssetId: 'texture-normal',
    };
    const wall: Wall = {
      ...createWall(project, { x: 1, y: 2 }, { x: 7, y: 2 }, 'active'),
      id: 'wall-export-texture',
      materialId: definition.id,
      height: 3,
    };
    const source = new THREE.Group();
    const target = new THREE.Group();
    addAuthoredWalls(source, [wall], [], [definition], project, false, true, false);
    addAuthoredWalls(target, [wall], [], [definition], project, false, true, false);
    const sourceTarget = collectAuthoredMaterialTargets(source, [definition])[0];
    const targetTarget = collectAuthoredMaterialTargets(target, [definition])[0];
    const colorTexture = new THREE.Texture();
    const normalTexture = new THREE.Texture();
    colorTexture.repeat.set(99, 99);
    normalTexture.repeat.set(99, 99);
    sourceTarget.material.map = colorTexture;
    sourceTarget.material.normalMap = normalTexture;
    sourceTarget.material.normalScale.set(0.42, 0.67);

    const assigned = copyAuthoredTexturesForExport(source, target, [definition]);

    expect(assigned).toHaveLength(2);
    expect(targetTarget.material.map).not.toBe(colorTexture);
    expect(targetTarget.material.normalMap).not.toBe(normalTexture);
    expect(targetTarget.material.map?.repeat).toEqual(targetTarget.repeat);
    expect(targetTarget.material.map?.offset).toEqual(targetTarget.offset);
    expect(targetTarget.material.normalMap?.repeat).toEqual(targetTarget.repeat);
    expect(targetTarget.material.normalScale).toEqual(new THREE.Vector2(0.42, 0.67));
    assigned.forEach((texture) => texture.dispose());
    colorTexture.dispose();
    normalTexture.dispose();
    disposeTree(source);
    disposeTree(target);
  });

  it('continues the wall texture phase across opening-split solids', () => {
    const scale = 0.6;
    const firstLength = 2.5;
    const firstEndPhase = (texturePhaseFromMeters(0, scale) + firstLength / scale) % 1;
    expect(texturePhaseFromMeters(firstLength, scale)).toBeCloseTo(firstEndPhase);

    const project = createDefaultProject('retail');
    const wall: Wall = {
      ...createWall(project, { x: 1, y: 2 }, { x: 9, y: 2 }, 'active'),
      id: 'wall-continuous',
      height: 3,
    };
    const opening: Opening = {
      ...createOpening(wall, 'door'),
      id: 'door-one',
      offset: 3,
      width: 1,
      height: 2.1,
    };
    const wallMaterial: MaterialDefinition = {
      ...DEFAULT_MATERIALS.find((material) => material.category === 'wall')!,
      id: 'wall-textured',
      textureScale: scale,
      baseColorAssetId: 'texture-wall',
    };
    wall.materialId = wallMaterial.id;
    const root = new THREE.Group();
    addAuthoredWalls(root, [wall], [opening], [wallMaterial], project, false, true, false);
    const host = root.children[0];
    const meshes = host.children.filter((child): child is THREE.Mesh => child instanceof THREE.Mesh);
    const offsets = meshes.map((mesh) => (mesh.material as THREE.Material).userData.textureOffsetMeters);
    const transforms = new Map(collectAuthoredMaterialTargets(root, [wallMaterial]).map((target) => [target.material, target]));
    const boundaryPhase = (mesh: THREE.Mesh, normalZ: -1 | 1, edge: 'min' | 'max') => {
      mesh.geometry.computeBoundingBox();
      const bounds = mesh.geometry.boundingBox!;
      const targetX = edge === 'min' ? bounds.min.x : bounds.max.x;
      const positions = mesh.geometry.getAttribute('position');
      const normals = mesh.geometry.getAttribute('normal');
      const uvs = mesh.geometry.getAttribute('uv');
      const index = Array.from({ length: positions.count }, (_, candidate) => candidate).find((candidate) =>
        normals.getZ(candidate) * normalZ > 0.9 && Math.abs(positions.getX(candidate) - targetX) < 1e-6);
      expect(index).toBeDefined();
      const transform = transforms.get(mesh.material as THREE.MeshStandardMaterial)!;
      return ((transform.offset.x + uvs.getX(index!) * transform.repeat.x) % 1 + 1) % 1;
    };

    expect(offsets).toEqual([[0, 0], [2.5, 2.1], [3.5, 0]]);
    expect(meshes.map((mesh) => transforms.get(mesh.material as THREE.MeshStandardMaterial)!.repeat.x)).toEqual([
      2.5 / scale, 1 / scale, 4.5 / scale,
    ]);
    ([1, -1] as const).forEach((normalZ) => {
      expect(boundaryPhase(meshes[0], normalZ, 'max')).toBeCloseTo(boundaryPhase(meshes[1], normalZ, 'min'));
      expect(boundaryPhase(meshes[1], normalZ, 'max')).toBeCloseTo(boundaryPhase(meshes[2], normalZ, 'min'));
    });
    disposeTree(root);
  });
});

describe('ThreePreview opening layer wiring', () => {
  const build = (showWalls: boolean, showOpenings: boolean) => {
    const project = createDefaultProject('retail');
    const wall = { ...createWall(project, { x: 1, y: 2 }, { x: 9, y: 2 }, 'active'), id: 'wall-host' };
    const opening = { ...createOpening(wall, 'door'), id: 'opening-door', offset: 4 };
    const root = new THREE.Group();
    addAuthoredWalls(root, [wall], [opening], DEFAULT_MATERIALS, project, false, showWalls, showOpenings);
    return root;
  };

  it.each([
    ['left', 'positive-normal', 1],
    ['right', 'positive-normal', 1],
    ['left', 'negative-normal', -1],
    ['right', 'negative-normal', -1],
  ] as const)('matches the shared 2D hinge and opening side for %s / %s', (handing, opensToward, expectedNormalSign) => {
    const project = createDefaultProject('retail');
    const wall = { ...createWall(project, { x: 1, y: 2 }, { x: 9, y: 2 }, 'active'), id: 'wall-door-semantics' };
    const opening: Opening = {
      ...createOpening(wall, 'door'),
      id: `door-${handing}-${opensToward}`,
      offset: 4,
      handing,
      operation: 'swing-in',
      opensToward,
      leafCount: 1,
    };
    const root = new THREE.Group();
    addAuthoredWalls(root, [wall], [opening], DEFAULT_MATERIALS, project, false, false, true, false);
    const hinges: THREE.Group[] = [];
    root.traverse((object) => { if (object instanceof THREE.Group && object.userData.openingDoorHinge) hinges.push(object); });
    expect(hinges).toHaveLength(1);
    const hinge = hinges[0];
    expect(hinge.userData.handingSide).toBe(handing);
    expect(hinge.userData.normalSign).toBe(expectedNormalSign);
    expect(hinge.position.x * (handing === 'left' ? -1 : 1)).toBeGreaterThan(0);
    const leaf = hinge.children.find((object) => object.userData.openingDoorLeaf)!;
    root.updateWorldMatrix(true, true);
    const direction = leaf.getWorldPosition(new THREE.Vector3()).sub(hinge.getWorldPosition(new THREE.Vector3()));
    expect(Math.sign(direction.z)).toBe(expectedNormalSign);
    expect(Math.abs(hinge.rotation.y)).toBeCloseTo(Math.PI / 2);
    disposeTree(root);
  });

  it('creates both swing leaves and both sliding panels from leafCount without changing the primary handing', () => {
    const project = createDefaultProject('retail');
    const wall = { ...createWall(project, { x: 1, y: 2 }, { x: 9, y: 2 }, 'active'), id: 'wall-double-door' };
    const buildDoor = (operation: Opening['operation']) => {
      const opening: Opening = {
        ...createOpening(wall, 'door'),
        id: `door-${operation}`,
        offset: 4,
        width: 1.8,
        handing: 'right',
        operation,
        opensToward: 'negative-normal',
        leafCount: 2,
      };
      const root = new THREE.Group();
      addAuthoredWalls(root, [wall], [opening], DEFAULT_MATERIALS, project, false, false, true, false);
      return root;
    };
    const swinging = buildDoor('swing-out');
    const hinges: THREE.Group[] = [];
    swinging.traverse((object) => { if (object instanceof THREE.Group && object.userData.openingDoorHinge) hinges.push(object); });
    expect(hinges).toHaveLength(2);
    expect(hinges.find((hinge) => hinge.userData.role === 'primary')?.userData.handingSide).toBe('right');
    swinging.updateWorldMatrix(true, true);
    hinges.forEach((hinge) => {
      const leaf = hinge.children.find((object) => object.userData.openingDoorLeaf)!;
      const direction = leaf.getWorldPosition(new THREE.Vector3()).sub(hinge.getWorldPosition(new THREE.Vector3()));
      expect(Math.sign(direction.z)).toBe(-1);
    });

    const sliding = buildDoor('sliding');
    const panels: THREE.Object3D[] = [];
    sliding.traverse((object) => { if (object.userData.openingDoorLeaf && object.userData.sliding) panels.push(object); });
    expect(panels).toHaveLength(2);
    disposeTree(swinging);
    disposeTree(sliding);
  });

  it('keeps wall holes but omits all opening helpers when the opening layer is off', () => {
    const root = build(true, false);
    const selectableOpenings: THREE.Object3D[] = [];
    root.traverse((object) => {
      if (object.userData.selectableType === 'opening') selectableOpenings.push(object);
    });
    expect(root.children).toHaveLength(1);
    expect(root.children[0].children.filter((child) => child instanceof THREE.Mesh)).toHaveLength(3);
    expect(selectableOpenings).toHaveLength(0);
    disposeTree(root);
  });

  it('renders selectable opening content without invisible wall solids when walls are off', () => {
    const root = build(false, true);
    const host = root.children[0];
    const selectableOpenings: THREE.Object3D[] = [];
    host.traverse((object) => {
      if (object.userData.selectableType === 'opening') selectableOpenings.push(object);
    });
    expect(host.children.some((child) => child instanceof THREE.Mesh && child.userData.selectableType === 'wall')).toBe(false);
    expect(selectableOpenings).toHaveLength(1);
    expect(selectableOpenings[0].children.length).toBeGreaterThan(0);
    disposeTree(root);
  });

  it('creates no selectable or renderable wall host when both layers are off', () => {
    const root = build(false, false);
    expect(root.children).toHaveLength(0);
    disposeTree(root);
  });
});

describe('ThreePreview camera depth and precision', () => {
  it('keeps the golden multilevel facade inside safe framing in 1680 split/full and ghost/all modes', () => {
    const source = createRound12GoldenInitialLayoutSource();
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    const policy = deriveRenderingPolicy({
      intent: 'editing',
      viewSettings: DEFAULT_VIEW_SETTINGS,
      fixtureCount: source.fixtures.length,
      requestedLod: 'detailed',
      devicePixelRatio: 1,
      deviceMemoryGb: 8,
    });
    buildStackedStoreModel(
      modelRoot, helperRoot, source.project, source.levels, source.levels[0].id,
      source.zones, source.fixtures, source.obstacles, source.walls, source.openings, [],
      DEFAULT_MATERIALS, policy.effectiveViewSettings, policy.renderLod, 1,
      () => new THREE.MeshStandardMaterial({ color: '#999999' }), policy, source.verticalConnections,
    );
    const presentation = createLevelPresentationState();
    for (const mode of ['ghost', 'all'] as const) {
      applyLevelPresentation(modelRoot, helperRoot, source.levels[0].id, mode, presentation, true);
      const bounds = collectRenderableBounds(modelRoot, source.project);
      expect(bounds.max.y).toBeGreaterThan(7.9);
      for (const aspect of [539 / 880, 1088 / 879, 1400 / 879]) {
        for (const preset of ['front', 'top'] as const) {
          const camera = new THREE.PerspectiveCamera(42, aspect, 0.1, 500);
          camera.clearViewOffset();
          fitCameraForBounds(camera, source.project, preset, bounds, aspect);
          const audit = inspectCameraBoundsFraming(camera, bounds);
          expect(audit.containsBounds, `${mode}:${aspect}:${preset}`).toBe(true);
          expect(audit.safeContainsBounds, `${mode}:${aspect}:${preset}`).toBe(true);
          expect(Math.max(...audit.projectedExtents.map(Math.abs))).toBeLessThanOrEqual(CAMERA_FRAME_SAFE_NDC + 1e-6);
        }
        const isoCamera = new THREE.PerspectiveCamera(42, aspect, 0.1, 500);
        const isoFit = fitCameraForBounds(isoCamera, source.project, 'iso', bounds, aspect);
        applyLiveIsoComposition(isoCamera, isoFit.target, bounds);
        const isoAudit = inspectCameraBoundsFraming(isoCamera, bounds);
        expect(isoAudit.containsBounds, `${mode}:${aspect}:iso`).toBe(true);
        expect(isoAudit.safeContainsBounds, `${mode}:${aspect}:iso`).toBe(true);
      }
    }
    restoreLevelPresentation(presentation);
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('refits automatic cameras for viewport/content changes while preserving deliberate user framing', () => {
    for (const trigger of ['viewport-resize', 'content-bounds'] as const) {
      expect(shouldRefitLiveCamera(false, 'front', trigger)).toBe(true);
      expect(shouldRefitLiveCamera(true, 'front', trigger)).toBe(false);
      expect(shouldRefitLiveCamera(false, 'walk', trigger)).toBe(false);
    }
    expect(shouldRefitLiveCamera(true, 'front', 'preset')).toBe(true);
    expect(shouldRefitLiveCamera(true, 'iso', 'home')).toBe(true);
    expect(shouldRefitLiveCamera(false, 'front', 'automatic-memory')).toBe(true);
    expect(shouldRefitLiveCamera(true, 'front', 'automatic-memory')).toBe(false);
  });

  it.each(['ghost', 'all'] as const)('includes a level at 500m in %s bounds and camera limits', (mode) => {
    const project = createDefaultProject('retail');
    const modelRoot = new THREE.Group();
    const low = levelRoot('low', 0);
    const high = levelRoot('high', 500);
    low.position.y = 0;
    high.position.y = 500;
    low.add(new THREE.Mesh(new THREE.BoxGeometry(10, 3, 10), new THREE.MeshBasicMaterial()));
    high.add(new THREE.Mesh(new THREE.BoxGeometry(10, 30, 10), new THREE.MeshBasicMaterial()));
    modelRoot.add(low, high);
    const state = createLevelPresentationState();
    applyLevelPresentation(modelRoot, new THREE.Group(), 'low', mode, state);

    const bounds = collectRenderableBounds(modelRoot, project);
    expect(bounds.max.y).toBeGreaterThan(514);
    const cameraPosition = new THREE.Vector3(180, 690, 180);
    const limits = cameraLimitsForBounds(bounds, cameraPosition);
    const furthest = Math.max(
      new THREE.Vector3(bounds.min.x, bounds.min.y, bounds.min.z).distanceTo(cameraPosition),
      new THREE.Vector3(bounds.max.x, bounds.max.y, bounds.max.z).distanceTo(cameraPosition),
      new THREE.Vector3(bounds.min.x, bounds.max.y, bounds.max.z).distanceTo(cameraPosition),
      new THREE.Vector3(bounds.max.x, bounds.min.y, bounds.min.z).distanceTo(cameraPosition),
    );
    expect(limits.far).toBeGreaterThan(furthest);
    expect(limits.maxDistance).toBeGreaterThan(cameraPosition.distanceTo(bounds.getCenter(new THREE.Vector3())));
    restoreLevelPresentation(state);
    disposeTree(modelRoot);
  });

  it('refits perspective-to-orthographic and back around 500m visible bounds without clipping', () => {
    const project = createDefaultProject('retail');
    const bounds = new THREE.Box3(new THREE.Vector3(-6, -0.1, -6), new THREE.Vector3(6, 530, 6));
    const initial = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 300);
    initial.position.set(20, 20, 20);
    const orthographic = createProjectionCameraForBounds(initial, 'orthographic', 16 / 9, project, 'iso', bounds);
    expect(orthographic.camera).toBeInstanceOf(THREE.OrthographicCamera);
    boxCorners(bounds).forEach((corner) => {
      const ndc = corner.clone().project(orthographic.camera);
      expect(Math.abs(ndc.x)).toBeLessThanOrEqual(1.001);
      expect(Math.abs(ndc.y)).toBeLessThanOrEqual(1.001);
      expect(ndc.z).toBeGreaterThanOrEqual(-1.001);
      expect(ndc.z).toBeLessThanOrEqual(1.001);
    });

    const perspective = createProjectionCameraForBounds(orthographic.camera, 'perspective', 16 / 9, project, 'iso', bounds);
    expect(perspective.camera).toBeInstanceOf(THREE.PerspectiveCamera);
    const furthest = Math.max(...boxCorners(bounds).map((corner) => corner.distanceTo(perspective.camera.position)));
    expect(perspective.camera.far).toBeGreaterThan(furthest);
    expect(perspective.fit.maxDistance).toBeGreaterThan(perspective.camera.position.distanceTo(perspective.fit.target));
    boxCorners(bounds).forEach((corner) => {
      const ndc = corner.clone().project(perspective.camera);
      expect(Math.abs(ndc.x)).toBeLessThanOrEqual(1.001);
      expect(Math.abs(ndc.y)).toBeLessThanOrEqual(1.001);
      expect(ndc.z).toBeGreaterThanOrEqual(-1.001);
      expect(ndc.z).toBeLessThanOrEqual(1.001);
    });
  });

  it('uses a narrow world-space line threshold: a 0.9m miss stays a miss while a near hit resolves', () => {
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 1000);
    const threshold = lineRaycastThreshold(camera, 800, 10);
    expect(threshold).toBeGreaterThanOrEqual(0.02);
    expect(threshold).toBeLessThanOrEqual(0.08);
    const line = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 1, 0)]),
      new THREE.LineBasicMaterial(),
    );
    line.updateMatrixWorld(true);
    const raycaster = new THREE.Raycaster();
    raycaster.params.Line.threshold = threshold;
    raycaster.ray.set(new THREE.Vector3(0.9, 0, 2), new THREE.Vector3(0, 0, -1));
    expect(raycaster.intersectObject(line)).toHaveLength(0);
    raycaster.ray.set(new THREE.Vector3(threshold * 0.5, 0, 2), new THREE.Vector3(0, 0, -1));
    expect(raycaster.intersectObject(line).length).toBeGreaterThan(0);
    disposeTree(line);
  });
});

describe('ThreePreview bounds-aware lighting', () => {
  it('retargets lights to a 500m active level and resizes the shadow frustum for display mode', () => {
    const base = createDefaultProject('retail');
    const lowProject = { ...base, floorElevation: 0, ceilingHeight: 3.2 };
    const highProject = { ...base, floorElevation: 500, ceilingHeight: 3.2 };
    const allBounds = new THREE.Box3(new THREE.Vector3(-6, -0.1, -6), new THREE.Vector3(6, 503.2, 6));
    const highOnlyBounds = new THREE.Box3(new THREE.Vector3(-6, 499.9, -6), new THREE.Vector3(6, 503.2, 6));
    const rig = createLightingRig(lowProject, 4096);
    const target = rig.getObjectByName('Lighting_SunTarget')!;
    const fillTarget = rig.getObjectByName('Lighting_FillTarget')!;
    const sun = rig.getObjectByName('Lighting_Sun') as THREE.DirectionalLight;

    updateLightingRig(rig, lowProject, true, 4096, 'presentation', allBounds);
    const lowTargetY = target.position.y;
    updateLightingRig(rig, highProject, true, 4096, 'presentation', allBounds);
    const allLevelsShadowExtent = sun.shadow.camera.right;
    expect(target.position.y - lowTargetY).toBeCloseTo(500);
    expect(target.position.y).toBeGreaterThan(500);
    expect(fillTarget.position.y).toBeCloseTo(target.position.y);
    expect(allLevelsShadowExtent).toBeGreaterThan(500);
    expect(sun.shadow.camera.far).toBeGreaterThan(allLevelsShadowExtent);

    updateLightingRig(rig, highProject, true, 4096, 'presentation', highOnlyBounds);
    expect(target.position.y).toBeGreaterThan(500);
    expect(sun.shadow.camera.right).toBeLessThan(allLevelsShadowExtent * 0.1);
    disposeTree(rig);
  });

  it('keeps the architectural key dominant and uses the supported shadow path', () => {
    const project = createDefaultProject('restaurant');
    const rig = createLightingRig(project, 4096);
    updateLightingRig(rig, project, true, 4096, 'presentation');
    const sun = rig.getObjectByName('Lighting_Sun') as THREE.DirectionalLight;
    const fill = rig.getObjectByName('Lighting_Fill') as THREE.DirectionalLight;
    const hemisphere = rig.getObjectByName('Lighting_Hemisphere') as THREE.HemisphereLight;
    // Area lights are retired (their LTC shading doubled cold shader compilation).
    const areaLights: THREE.RectAreaLight[] = [];
    rig.traverse((object) => { if (object instanceof THREE.RectAreaLight) areaLights.push(object); });
    expect(areaLights).toHaveLength(0);

    expect(architecturalShadowMapType()).toBe(THREE.VSMShadowMap);
    expect(sun.intensity / fill.intensity).toBeGreaterThan(15);
    expect(hemisphere.intensity).toBeLessThan(sun.intensity * 0.1);
    expect(sun.color.getHexString()).toBe('fff4e8');
    expect(fill.color.getHexString()).toBe('b9cfda');
    expect(architecturalEnvironmentIntensityForTemplate('presentation')).toBeCloseTo(THREE_VISUAL_PROFILE.environmentIntensity);
    expect(architecturalEnvironmentIntensityForTemplate('work')).toBeCloseTo(0.48);
    expect(sun.castShadow).toBe(true);
    expect(sun.shadow.mapSize.x).toBeGreaterThanOrEqual(1024);
    expect(sun.shadow.normalBias).toBeGreaterThanOrEqual(0.003);
    expect(sun.shadow.normalBias).toBeLessThanOrEqual(0.012);
    expect(sun.shadow.radius).toBeGreaterThanOrEqual(4.2);
    // Presentation grounds the building with a legible cast shadow; work keeps the light 0.64 read.
    expect(sun.shadow.intensity).toBeCloseTo(THREE_VISUAL_PROFILE.presentationShadowIntensity);
    expect(sun.shadow.intensity).toBeGreaterThanOrEqual(0.8);
    expect(sun.shadow.blurSamples).toBe(12);
    // Key light comes from the street (+z) side, front-left, low enough (~38°) for a readable shadow.
    const toSun = sun.position.clone().sub(sun.target.position).normalize();
    expect(toSun.z).toBeGreaterThan(0.4);
    expect(toSun.x).toBeLessThan(0);
    expect(THREE.MathUtils.radToDeg(Math.asin(toSun.y))).toBeGreaterThan(30);
    expect(THREE.MathUtils.radToDeg(Math.asin(toSun.y))).toBeLessThan(45);
    updateLightingRig(rig, project, true, 4096, 'work');
    expect(sun.shadow.intensity).toBeLessThanOrEqual(0.65);
    disposeTree(rig);
  });
});

describe('ThreePreview rounded box template cache', () => {
  it('returns independent copies with identical vertex data and box parameters', () => {
    const first = roundedBoxGeometry(0.8, 0.75, 0.6, 2, 0.02);
    const second = roundedBoxGeometry(0.8, 0.75, 0.6, 2, 0.02);
    expect(second).not.toBe(first);
    expect(second.getAttribute('position')).not.toBe(first.getAttribute('position'));
    expect(Array.from(second.getAttribute('position').array)).toEqual(Array.from(first.getAttribute('position').array));
    expect(Array.from(second.getAttribute('uv').array)).toEqual(Array.from(first.getAttribute('uv').array));
    expect((second as unknown as { parameters: { width: number } }).parameters.width).toBe(0.8);
    (first.getAttribute('position').array as Float32Array)[0] = 99;
    first.dispose();
    const third = roundedBoxGeometry(0.8, 0.75, 0.6, 2, 0.02);
    expect((third.getAttribute('position').array as Float32Array)[0]).not.toBe(99);
    second.dispose();
    third.dispose();
  });
});

describe('ThreePreview facade corner closures', () => {
  it('closes all four convex corners of a rectangular envelope out to the cladding face', () => {
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      frontage: 12,
      depth: 10,
      shellPolygon: [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 10 }, { x: 0, y: 10 }],
    };
    const level: Level = { id: 'active', name: 'Ground', elevation: 0, height: project.ceilingHeight, locked: false };
    const result = deriveFacadeDesign({ project, level, walls: [], openings: [] });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const closures = facadeCornerClosureFootprints(result.design, 0.176);
    expect(closures).toHaveLength(4);
    const corners = closures.map(({ points }) => `${points[0]!.x},${points[0]!.y}`).sort();
    expect(corners).toEqual(['0,0', '0,10', '12,0', '12,10']);
    closures.forEach(({ points }) => {
      expect(points).toHaveLength(4);
      const [vertex, , miter] = points;
      // Right-angle mitre sits diagonally outside the corner at the cladding face offset.
      expect(Math.abs(miter!.x - vertex!.x)).toBeCloseTo(0.176);
      expect(Math.abs(miter!.y - vertex!.y)).toBeCloseTo(0.176);
      const outside = (miter!.x < 0 || miter!.x > 12) && (miter!.y < 0 || miter!.y > 10);
      expect(outside).toBe(true);
    });
  });
});

describe('ThreePreview site context orientation', () => {
  it('places the street, arrival and human-scale cues on the entrance (+z, plan bottom) side', () => {
    const project = createDefaultProject('restaurant');
    const context = createArchitecturalSiteContext(project, true);
    const front = project.depth / 2;
    const worldZ = (name: string, index = 0) => {
      const object = context.getObjectByName(name)!;
      if (object instanceof THREE.InstancedMesh) {
        const matrix = new THREE.Matrix4();
        object.getMatrixAt(index, matrix);
        return new THREE.Vector3().setFromMatrixPosition(matrix).z;
      }
      return object.position.z;
    };
    expect(worldZ('Context_Sidewalk')).toBeGreaterThan(front);
    expect(worldZ('Context_Road')).toBeGreaterThan(worldZ('Context_Sidewalk'));
    expect(worldZ('Context_Curb')).toBeGreaterThan(front);
    expect(worldZ('Context_Road_LaneMarkers')).toBeCloseTo(worldZ('Context_Road'));
    expect(worldZ('Context_Entrance_Approach')).toBeGreaterThan(front);
    [0, 1, 2, 3].forEach((index) => expect(worldZ('Context_Entrance_Bollards', index)).toBeGreaterThan(front));
    [0, 1].forEach((index) => expect(worldZ('Context_HumanScale_Bodies', index)).toBeGreaterThan(front));
    expect(worldZ('Context_Landscape_Planters', 0)).toBeGreaterThan(front);
    expect(worldZ('Context_Landscape_Planters', 2)).toBeLessThan(front);
    disposeTree(context);
  });
});

describe('ThreePreview explicit CG artifact, independent of live planning view',()=>{
  const project={...createDefaultProject('restaurant'),floorFinish:'concrete' as const};
  const levels:Level[]=[{id:'cg-ground',name:'1F',elevation:0,height:3,locked:false}];
  const zones:Zone[]=[
    {id:'cg-kitchen',name:'kitchen',kind:'kitchen',levelId:levels[0].id,x:1,y:1,width:2,depth:3,color:'#d8ab73',locked:false,required:true,notes:''},
    {id:'cg-entrance',name:'entry',kind:'entrance',levelId:levels[0].id,x:4,y:project.depth-1,width:2,depth:1,color:'#d8ab73',locked:false,required:true,notes:''},
  ];
  const ceilings:Ceiling[]=[{id:'cg-ceiling',name:'registered ceiling',levelId:levels[0].id,x:1,y:1,width:4,depth:5,elevation:2.74,thickness:.06,materialId:'mat_ceiling_white',locked:false}];
  const fixture={...createFixture('table2',4,4,levels[0].id),id:'cg-fixture'};
  const settings:ViewSettings={...DEFAULT_VIEW_SETTINGS,template:'work',showGrid:false,showShadows:false,layers:{...DEFAULT_VIEW_SETTINGS.layers,ceilings:true}};
  const loadGltfScene=vi.fn(async()=>new THREE.Group());
  const make=(view:ViewSettings,cgOptions?:CgGlbExportOptions, ceilingSource=ceilings, materials=DEFAULT_MATERIALS)=>createDetailedExportScene({
    project,levels,activeLevelId:levels[0].id,zones,fixtures:[fixture],fixtureTypes:[],obstacles:[],walls:[],openings:[],ceilings:ceilingSource,materials,assets:[],viewSettings:view,cgOptions,
    loadGltfScene,floorMaterialFactory:()=>new THREE.MeshStandardMaterial(),
  });
  const pathFor=(obj:THREE.Object3D):string=>obj.parent?pathFor(obj.parent)+'/'+obj.name+'#'+obj.parent.children.filter(sibling=>sibling.name===obj.name).indexOf(obj):obj.name;
  const rawArray=(array:ArrayBufferView)=>({type:array.constructor.name,bytes:array.byteLength,sha:createHash('sha256').update(new Uint8Array(array.buffer,array.byteOffset,array.byteLength)).digest('hex')});
  const attr=(a:THREE.BufferAttribute|THREE.InterleavedBufferAttribute)=>a instanceof THREE.InterleavedBufferAttribute
    ? {count:a.count,itemSize:a.itemSize,normalized:a.normalized,offset:a.offset,stride:a.data.stride,array:rawArray(a.data.array)}
    : {count:a.count,itemSize:a.itemSize,normalized:a.normalized,array:rawArray(a.array)};
  const textureFingerprint=(t:THREE.Texture|null|undefined)=>{
    if(!t)return null;
    const image=t.image as {data?:ArrayBufferView;width?:number;height?:number}|undefined;
    return {type:t.constructor.name,name:t.name,mapping:t.mapping,channel:t.channel,wrapS:t.wrapS,wrapT:t.wrapT,minFilter:t.minFilter,magFilter:t.magFilter,anisotropy:t.anisotropy,format:t.format,dataType:t.type,colorSpace:t.colorSpace,
      repeat:t.repeat.toArray(),offset:t.offset.toArray(),center:t.center.toArray(),rotation:t.rotation,flipY:t.flipY,generateMipmaps:t.generateMipmaps,
      image:image?{width:image.width,height:image.height,raw:image.data&&ArrayBuffer.isView(image.data)?rawArray(image.data):null}:null,
      userData:t.userData};
  };
  const materialFingerprint=(m:THREE.Material)=>{
    const p=m as THREE.MeshPhysicalMaterial;
    return {type:m.type,name:m.name,visible:m.visible,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite,colorWrite:m.colorWrite,side:m.side,
      color:p.color?.toArray(),emissive:p.emissive?.toArray(),emissiveIntensity:p.emissiveIntensity,roughness:p.roughness,metalness:p.metalness,
      clearcoat:p.clearcoat,clearcoatRoughness:p.clearcoatRoughness,transmission:p.transmission,thickness:p.thickness,ior:p.ior,envMapIntensity:p.envMapIntensity,
      maps:[p.map,p.normalMap,p.roughnessMap,p.metalnessMap,p.bumpMap,p.alphaMap,p.aoMap,p.emissiveMap].map(textureFingerprint),normalScale:p.normalScale?.toArray(),bumpScale:p.bumpScale,userData:m.userData};
  };
  const meshRow=(root:THREE.Group,obj:THREE.Mesh)=>{
    const metadata={...obj.userData};
    if(metadata.cutawaySourceUuid!==undefined){
      expect(metadata.cutawaySectionTrace).toBe(true);expect(metadata.exportExcluded).toBe(true);expect(metadata.ignoreRaycast).toBe(true);
      const source=root.getObjectByProperty('uuid',metadata.cutawaySourceUuid);
      expect(source).toBeInstanceOf(THREE.Mesh);expect(source?.userData.shellCutaway).toBe(true);expect(source?.parent).toBe(obj.parent);expect(source?.name).toMatch(/^(Wall_|Shell_Wall_)/);
      // Resolve the ephemeral UUID to its exact wall source path; not a dropped field.
      metadata.cutawaySourceUuid=pathFor(source!);
    }
    const geometry=obj.geometry,attributes=Object.fromEntries(Object.entries(geometry.attributes).map(([name,a])=>[name,attr(a)]));
    return JSON.stringify([pathFor(obj),metadata,obj.position.toArray(),obj.quaternion.toArray(),obj.scale.toArray(),obj.visible,obj.castShadow,obj.receiveShadow,
      attributes,geometry.index?attr(geometry.index):null,geometry.groups,geometry.drawRange,
      (Array.isArray(obj.material)?obj.material:[obj.material]).map(materialFingerprint)]);
  };
  const nodes=(root:THREE.Group)=>{
    const rows:string[]=[];root.traverse(obj=>{if(obj instanceof THREE.Mesh)rows.push(meshRow(root,obj));});return rows;
  };
  const assertFixtureWitness=(root:THREE.Group)=>{
    const groups:THREE.Object3D[]=[];root.traverse(obj=>{if(obj.userData.selectableType==='fixture'&&obj.userData.selectableId==='cg-fixture')groups.push(obj);});
    expect(groups).toHaveLength(1);const group=groups[0];expect(group.userData.fixtureId).toBe('cg-fixture');expect(group.visible).toBe(true);
    expect(group.position.toArray()).toEqual([fixture.x+fixture.width/2-project.frontage/2,0,fixture.y+fixture.depth/2-project.depth/2]);
    expect(group.parent?.userData.levelId).toBe(levels[0].id);
    const visibleMeshes:THREE.Mesh[]=[];group.traverseVisible(obj=>{if(obj instanceof THREE.Mesh&&obj.geometry.attributes.position?.count>0&&!obj.userData.exportExcluded)visibleMeshes.push(obj);});
    expect(visibleMeshes.length).toBeGreaterThan(0);
    return visibleMeshes.map(mesh=>meshRow(root,mesh));
  };
  const planning=(obj:THREE.Object3D)=>obj.userData.selectableType==='zone'&&(obj.userData.presentationSurface===true||obj.userData.areaSqm!==undefined);
  it('CG removes exactly trusted generated planning leaves and preserves all other mesh identity, ordinary artifact untouched',async()=>{
    const original=await make(settings),cg=await make(settings,{ceilingPolicy:'include-registered'});
    try{
      const expected:string[]=[];const targets:THREE.Object3D[]=[];original.root.traverse(obj=>{if(planning(obj))targets.push(obj);else if(obj instanceof THREE.Mesh)expected.push(meshRow(original.root,obj));});
      expect(targets).toHaveLength(3);expect(original.cgEvidence).toBeUndefined();
      expect(cg.cgEvidence).toEqual({version:1,ceilingPolicy:'include-registered',registeredCeilingIds:['cg-ceiling'],includedCeilingIds:['cg-ceiling'],removedPlanningRows:[{zoneId:'cg-kitchen',role:'kind-surface'},{zoneId:'cg-kitchen',role:'tint'},{zoneId:'cg-entrance',role:'tint'}]});
      expect(nodes(cg.root)).toEqual(expected);expect(cg.root.getObjectByName('Shell_Floor')).toBeDefined();
      expect(assertFixtureWitness(cg.root)).toEqual(assertFixtureWitness(original.root));
      expect(nodes(original.root)).toHaveLength(expected.length+3);
    }finally{original.dispose();cg.dispose();}
  });
  it('explicit include uses registered ceiling despite hidden editor layers; omit and absent never synthesize geometry',async()=>{
    const hidden={...settings,template:'walkthrough' as const,layers:{...settings.layers,ceilings:false,spaces:false,walls:false,openings:false,fixtures:false,obstacles:false}};
    const original=JSON.stringify(hidden),normal=await make(hidden),cg=await make(hidden,{ceilingPolicy:'include-registered'}),omit=await make(settings,{ceilingPolicy:'omit-cutaway'}),absent=await make(hidden,{ceilingPolicy:'include-registered'},[]);
    try{
      const count=(root:THREE.Group)=>{let n=0;root.traverse(obj=>{if(obj.userData.selectableType==='ceiling')n++;});return n;};
      expect(count(normal.root)).toBe(0);expect(count(cg.root)).toBe(1);expect(count(omit.root)).toBe(0);expect(count(absent.root)).toBe(0);
      const ceiling=cg.root.getObjectByName('Ceiling_registered_ceiling') as THREE.Mesh;
      expect(ceiling.userData.selectableId).toBe('cg-ceiling');expect(ceiling.position.y).toBeCloseTo(2.77,8);
      ceiling.geometry.computeBoundingBox();expect(ceiling.geometry.boundingBox?.getSize(new THREE.Vector3()).y).toBeCloseTo(.06,6);
      expect(assertFixtureWitness(cg.root)).toEqual(assertFixtureWitness(omit.root));expect(cg.cgEvidence?.includedCeilingIds).toEqual(['cg-ceiling']);expect(omit.cgEvidence?.includedCeilingIds).toEqual([]);expect(absent.cgEvidence?.registeredCeilingIds).toEqual([]);
      expect(JSON.stringify(hidden)).toBe(original);
    }finally{normal.dispose();cg.dispose();omit.dispose();absent.dispose();}
  });
  it('passive opt-in changes only known registered white ceiling emissive values and leaves unknown ceiling materials and legacy repeat exact',async()=>{
    const other={...ceilings[0],id:'cg-other-ceiling',name:'other ceiling',materialId:'other-ceiling'};
    const source=[...ceilings,other], materials=[...DEFAULT_MATERIALS,{...DEFAULT_MATERIALS.find(m=>m.id==='mat_ceiling_white')!,id:'other-ceiling',name:'custom white'}];
    const before=JSON.stringify([source,materials,settings]);
    const a=await make(settings,{ceilingPolicy:'include-registered'},source,materials);
    const b=await make(settings,{ceilingPolicy:'include-registered',ceilingSurfacePolicy:'passive-registered-white'},source,materials);
    const a1=await make(settings,{ceilingPolicy:'include-registered'},source,materials);
    try{
      const expected=nodes(a.root).map(row=>{
        const p=JSON.parse(row);
        if(p[1].selectableType==='ceiling'&&p[1].selectableId==='cg-ceiling'){
          expect(p[12][0].emissive).toEqual(new THREE.Color('#d4cbbb').toArray());expect(p[12][0].emissiveIntensity).toBe(1);
          p[12][0].emissive=[0,0,0];p[12][0].emissiveIntensity=1;
        }
        return JSON.stringify(p);
      });
      expect(nodes(b.root)).toEqual(expected);expect(nodes(a1.root)).toEqual(nodes(a.root));
      const passiveMesh=b.root.getObjectByName('Ceiling_registered_ceiling') as THREE.Mesh;
      const passiveMaterial=passiveMesh.material as THREE.MeshStandardMaterial;
      expect(passiveMaterial.emissiveIntensity).toBe(1);expect(passiveMaterial.emissiveMap).toBeNull();
      expect(passiveMaterial.emissive.clone().multiplyScalar(passiveMaterial.emissiveIntensity).toArray()).toEqual([0,0,0]);
      expect(b.cgEvidence?.passiveCeiling).toEqual({policy:'passive-registered-white',changedCeilingIds:['cg-ceiling'],untouchedCeilingIds:['cg-other-ceiling']});
      expect(a.cgEvidence?.passiveCeiling).toBeUndefined();expect(a1.cgEvidence).toEqual(a.cgEvidence);expect(JSON.stringify([source,materials,settings])).toBe(before);
    }finally{a.dispose();b.dispose();a1.dispose();}
    await expect(make(settings,{ceilingPolicy:'include-registered',ceilingSurfacePolicy:'passive-registered-white'},[other],materials)).rejects.toThrow('対象がありません');
  });
  it('never treats unauthenticated metadata as generated plan surface; rejects incomplete authentic target set without partial deletion',()=>{
    const root=new THREE.Group(),helpers=new THREE.Group();
    buildStackedStoreModel(root,helpers,project,levels,levels[0].id,zones,[],[],[],[],[],DEFAULT_MATERIALS,settings,'detailed',1,()=>new THREE.MeshStandardMaterial());
    const spoof=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshStandardMaterial());spoof.name='Zone_Surface_kitchen';spoof.userData={zoneId:'cg-kitchen',selectableId:'cg-kitchen',selectableType:'zone',kind:'kitchen',presentationSurface:true,authored:true,physicalFinishId:'test-future'};root.add(spoof);
    try{
      const removed=filterCgPlanningZoneMeshes(root,zones);expect(removed).toHaveLength(3);expect(spoof.parent).toBe(root);
      expect(()=>filterCgPlanningZoneMeshes(root,zones)).toThrow('識別が不足');expect(spoof.parent).toBe(root);
    }finally{disposeTree(root);disposeTree(helpers);}
  });
  it('holds rather than silently replacing explicitly referenced external ceiling texture',async()=>{
    const materials=DEFAULT_MATERIALS.map(m=>m.id==='mat_ceiling_white'?{...m,baseColorAssetId:'source-image'}:m);
    await expect(make(settings,{ceilingPolicy:'include-registered'},ceilings,materials)).rejects.toThrow('画像指定の建材に未対応');
  });
});

describe('ThreePreview architectural visual profile', () => {
  it('calibrates ACES exposure and creates materially separated floor responses', () => {
    const referenceExposure = calibratedToneMappingExposure(1.12);
    expect(referenceExposure / 1.12).toBeCloseTo(THREE_VISUAL_PROFILE.exposureScale, 5);
    expect(referenceExposure).toBeGreaterThanOrEqual(0.95);
    expect(referenceExposure).toBeLessThanOrEqual(1.02);
    expect(THREE_VISUAL_PROFILE.exposureScale).toBeGreaterThanOrEqual(0.85);
    expect(THREE_VISUAL_PROFILE.exposureScale).toBeLessThanOrEqual(0.92);
    expect(THREE_VISUAL_PROFILE.environmentIntensity).toBeGreaterThanOrEqual(0.5);
    expect(THREE_VISUAL_PROFILE.sunIntensity / THREE_VISUAL_PROFILE.fillIntensity).toBeGreaterThan(16);
    expect(THREE_VISUAL_PROFILE.warmAreaIntensity / THREE_VISUAL_PROFILE.coolAreaIntensity).toBeGreaterThan(1.75);
    expect(THREE_VISUAL_PROFILE.contactShadowOpacity).toBeGreaterThanOrEqual(0.1);
    expect(THREE_VISUAL_PROFILE.contactShadowOpacity).toBeLessThanOrEqual(0.14);
    expect(calibratedToneMappingExposure(Number.NaN)).toBeCloseTo(THREE_VISUAL_PROFILE.exposureScale, 5);
    expect(calibratedToneMappingExposure(10)).toBe(1.48);

    const concrete = calibrateArchitecturalFloorMaterial(new THREE.MeshStandardMaterial(), 'concrete');
    const oak = calibrateArchitecturalFloorMaterial(new THREE.MeshStandardMaterial(), 'oak');
    expect(concrete.color.getHexString()).toBe('dacdb9');
    expect(concrete.roughness).toBe(1);
    expect(concrete.envMapIntensity).toBeLessThan(oak.envMapIntensity);
    expect(oak.normalScale.x).toBeGreaterThan(concrete.normalScale.x);
    expect(oak.color.equals(concrete.color)).toBe(false);
    expect(concrete.bumpMap).toBeNull();
    expect(concrete.userData.architecturalFloorPbrPreserved).toBe(true);
    concrete.dispose();
    oak.dispose();

    const kitchen = presentationZoneSurface('kitchen')!;
    const dining = presentationZoneSurface('dining')!;
    expect(kitchen.opacity).toBeGreaterThan(0.9);
    expect(dining.opacity).toBeGreaterThanOrEqual(0.25);
    expect(new THREE.Color(kitchen.color).getHex()).not.toBe(new THREE.Color(dining.color).getHex());
    expect(presentationZoneSurface('entrance')).toBeNull();

    const contactMaterial = new THREE.MeshBasicMaterial({ color: '#ffffff', opacity: 1 });
    expect(applyFixtureContactShadowProfile(contactMaterial)).toBe(true);
    expect(contactMaterial.opacity).toBeCloseTo(THREE_VISUAL_PROFILE.contactShadowOpacity);
    expect(contactMaterial.color.getHexString()).toBe('1b1d20');
    expect(contactMaterial.transparent).toBe(true);
    expect(contactMaterial.depthWrite).toBe(false);
    expect(contactMaterial.toneMapped).toBe(false);
    const unsupportedContactMaterial = new THREE.MeshStandardMaterial();
    expect(applyFixtureContactShadowProfile(unsupportedContactMaterial)).toBe(false);
    contactMaterial.dispose();
    unsupportedContactMaterial.dispose();
  });

  it('adds deterministic micro-roughness and keeps the studio ground edge beyond camera framing', () => {
    const first = createArchitecturalMicroTexture('timber', 24);
    const second = createArchitecturalMicroTexture('timber', 24);
    expect(first.image.width).toBe(24);
    expect(first.image.height).toBe(24);
    expect(Array.from(first.image.data as Uint8Array)).toEqual(Array.from(second.image.data as Uint8Array));
    expect(first.colorSpace).toBe(THREE.NoColorSpace);
    const material = applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial({ roughness: 0.5 }), 'fabric', 7, 9);
    expect(material.roughnessMap?.repeat.toArray()).toEqual([7, 9]);
    expect((material.roughnessMap?.image as { width: number }).width).toBe(256);
    expect(material.bumpMap).toBeNull();
    expect(material.normalMap?.repeat.toArray()).toEqual([7, 9]);
    expect(material.normalScale.x).toBeGreaterThanOrEqual(0.2);
    expect(material.bumpScale).toBe(0);
    expect(material.roughness).toBe(1);
    expect(material.sheen).toBeCloseTo(PROCEDURAL_PBR_PRESETS.fabric.sheen);
    expect(material.userData.normalOnlyMicroRelief).toBe(true);
    expect(material.userData.architecturalMacroResponseProfile).toBe('fabric');
    expect(material.userData.architecturalMacroResponseTextureCost).toBe(0);
    expect(architecturalSurfaceRepeatForDimensions('timber', 2.4, 0.44)).toEqual([2, 2]);
    expect(fixtureUsesDistributedContactShadows('table4')).toBe(true);
    expect(fixtureUsesDistributedContactShadows('register')).toBe(false);
    const project = createDefaultProject('restaurant');
    const groundSize = architecturalContextGroundSize(project);
    expect(groundSize).toBeGreaterThanOrEqual(Math.max(project.frontage, project.depth) * 20);
    expect(THREE_VISUAL_PROFILE.contextGround).toBe(THREE_VISUAL_PROFILE.fog);
    expect(architecturalAtmosphereLowerColor().getHexString()).toBe(new THREE.Color(THREE_VISUAL_PROFILE.fog).getHexString());
    const atmosphere = createAtmosphereDome();
    const atmosphereMaterial = atmosphere.material as THREE.ShaderMaterial;
    expect(atmosphereMaterial.fragmentShader).toContain('#include <colorspace_fragment>');
    expect(atmosphereMaterial.toneMapped).toBe(false);
    expect(architecturalFogTransmittanceAtDistance(groundSize / 2)).toBeLessThan(0.002);
    atmosphere.geometry.dispose();
    atmosphereMaterial.dispose();
    first.dispose();
    second.dispose();
    material.roughnessMap?.dispose();
    material.normalMap?.dispose();
    material.map?.dispose();
    material.dispose();
  });

  it('keeps every repeated architectural channel periodic and color-space explicit', () => {
    const profiles = ['eggshell', 'timber', 'fabric', 'powder-coat', 'brushed-metal', 'ceramic'] as const;
    for (const profile of profiles) {
      const micro = createArchitecturalMicroTexture(profile, 32);
      const albedo = createArchitecturalAlbedoTexture(profile, 32);
      const roughness = createArchitecturalRoughnessTexture(profile, 32);
      const normal = createArchitecturalNormalTexture(profile, 32);
      expect(textureEdgeMismatchCount(micro), `${profile} micro seam`).toBe(0);
      expect(textureEdgeMismatchCount(albedo), `${profile} albedo seam`).toBe(0);
      expect(textureEdgeMismatchCount(roughness), `${profile} roughness seam`).toBe(0);
      expect(textureEdgeMismatchCount(normal), `${profile} normal seam`).toBe(0);
      expect(albedo.colorSpace).toBe(THREE.SRGBColorSpace);
      expect(micro.colorSpace).toBe(THREE.NoColorSpace);
      expect(roughness.colorSpace).toBe(THREE.NoColorSpace);
      expect(normal.colorSpace).toBe(THREE.NoColorSpace);
      expect([micro, albedo, roughness, normal].every((texture) => texture.userData.tileable === true)).toBe(true);
      expect([albedo, roughness, normal].every((texture) => texture.generateMipmaps === false)).toBe(true);
      expect(albedo.userData.deterministicCpuMipFilter).toBe('srgb-color');
      expect(roughness.userData.deterministicCpuMipFilter).toBe('linear-data');
      expect(normal.userData.deterministicCpuMipFilter).toBe('tangent-normal');
      expect([albedo, roughness, normal].every((texture) => texture.mipmaps.length === 6)).toBe(true);
      micro.dispose();
      albedo.dispose();
      roughness.dispose();
      normal.dispose();
    }
  });

  it('builds deterministic, visibly distinct albedo and floor-finish maps', () => {
    const timber = createArchitecturalAlbedoTexture('timber', 32);
    const timberAgain = createArchitecturalAlbedoTexture('timber', 32);
    const fabric = createArchitecturalAlbedoTexture('fabric', 32);
    const timberBytes = Array.from(timber.image.data as Uint8Array);
    expect(timber.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(timberBytes).toEqual(Array.from(timberAgain.image.data as Uint8Array));
    expect(timberBytes).not.toEqual(Array.from(fabric.image.data as Uint8Array));

    const finishes = ['concrete', 'oak', 'terrazzo', 'dark-tile'] as const;
    const maps = finishes.map((finish) => createArchitecturalFloorPresentationMap(finish, 64));
    const signatures = maps.map((map, mapIndex) => {
      const bytes = map.image.data as Uint8Array;
      let minimum = 255;
      let maximum = 0;
      let checksum = 0;
      for (let index = 0; index < bytes.length; index += 4) {
        minimum = Math.min(minimum, bytes[index]);
        maximum = Math.max(maximum, bytes[index]);
        checksum = (checksum + bytes[index] * (index + 1)) % 2_147_483_647;
      }
      expect(maximum - minimum).toBeGreaterThan(16);
      expect(map.colorSpace).toBe(THREE.SRGBColorSpace);
      expect(textureEdgeMismatchCount(map), `${finishes[mapIndex]} floor seam`).toBe(0);
      expect(map.generateMipmaps).toBe(false);
      expect(map.mipmaps).toHaveLength(7);
      return checksum;
    });
    expect(new Set(signatures).size).toBe(finishes.length);
    const authoredTerrazzo = new THREE.Texture();
    authoredTerrazzo.repeat.set(6, 9);
    authoredTerrazzo.offset.set(0.125, 0.25);
    const quietTerrazzo = createQuietTerrazzoAlbedoTexture(authoredTerrazzo);
    expect(quietTerrazzo.image.width).toBe(512);
    expect(quietTerrazzo.image.height).toBe(512);
    expect(quietTerrazzo.repeat.toArray()).toEqual([6, 9]);
    expect(quietTerrazzo.offset.toArray()).toEqual([0.125, 0.25]);
    expect(quietTerrazzo.userData.architecturalFloorPresentation).toBe('terrazzo-quiet');
    expect(quietTerrazzo.userData.chipCoverage).toBeLessThanOrEqual(0.008);
    expect(quietTerrazzo.userData.maximumChipSaturation).toBeLessThanOrEqual(0.1);
    expect(textureEdgeMismatchCount(quietTerrazzo)).toBe(0);
    expect(quietTerrazzo.userData.tileable).toBe(true);
    expect(quietTerrazzo.generateMipmaps).toBe(false);
    expect(quietTerrazzo.mipmaps).toHaveLength(10);
    timber.dispose();
    timberAgain.dispose();
    fabric.dispose();
    authoredTerrazzo.dispose();
    quietTerrazzo.dispose();
    maps.forEach((map) => map.dispose());
  });

  it('uses a compact contact core with a soft penumbra under fine fixture legs', () => {
    const patch = createSoftContactPatch(0.145, 0.145, 0.27, 0, 0);
    const material = patch.material as THREE.ShaderMaterial;
    expect(material.uniforms.uOpacity.value).toBeGreaterThanOrEqual(FIXTURE_CONTACT_SHADOW_VISUAL_PROFILE.minimumCoreOpacity);
    expect(material.uniforms.uOpacity.value).toBeLessThanOrEqual(FIXTURE_CONTACT_SHADOW_VISUAL_PROFILE.maximumCoreOpacity);
    expect(material.uniforms.uCoreRadius.value).toBeGreaterThan(0.3);
    expect(material.uniforms.uCoreRadius.value).toBeLessThan(0.38);
    expect(material.uniforms.uPenumbraRadius.value).toBeGreaterThan(material.uniforms.uCoreRadius.value);
    expect(material.fragmentShader).toContain('fwidth(radius)');
    expect(material.fragmentShader).toContain('core * 0.82 + penumbra * 0.18');
    expect(material.fragmentShader).toContain('#include <colorspace_fragment>');
    expect(patch.position.y).toBeLessThanOrEqual(0.01);
    expect(patch.userData.contactCoreDiameterMeters).toBeGreaterThanOrEqual(FIXTURE_CONTACT_SHADOW_VISUAL_PROFILE.minimumCoreDiameterMeters);
    expect(patch.userData.contactCoreDiameterMeters).toBeLessThanOrEqual(0.07);
    expect(patch.userData.contactPenumbraDiameterMeters).toBeGreaterThan(patch.userData.contactCoreDiameterMeters);
    expect(patch.userData.contactPenumbraDiameterMeters).toBeLessThanOrEqual(0.145 * FIXTURE_CONTACT_SHADOW_VISUAL_PROFILE.maximumPenumbraDiameterScale);
    expect(patch.userData.contactLobesShareDrawCall).toBe(true);
    expect(patch.geometry.type).toBe('CircleGeometry');
    expect(patch.userData.contactPatchShape).toBe('circle');
    expect(patch.userData.contactPatchWidthMeters).toBeCloseTo(0.145 * FIXTURE_CONTACT_SHADOW_VISUAL_PROFILE.patchScale);
    expect(patch.userData.contactPenumbraDiameterMeters).toBeLessThan(patch.userData.contactPatchWidthMeters);

    const macroCamera = new THREE.PerspectiveCamera(42, 945 / 630, 0.1, 100);
    macroCamera.position.set(6, 4, 7);
    macroCamera.lookAt(0, 0, 0);
    macroCamera.updateMatrixWorld(true);
    const worldUnitsPerPixel = selectionWorldUnitsPerPixel(macroCamera, new THREE.Vector3(), 630);
    const coreRadiusPixels = (patch.userData.contactCoreDiameterMeters / 2) / worldUnitsPerPixel;
    const penumbraRadiusPixels = (patch.userData.contactPenumbraDiameterMeters / 2) / worldUnitsPerPixel;
    expect(coreRadiusPixels).toBeGreaterThanOrEqual(2);
    expect(coreRadiusPixels).toBeLessThanOrEqual(4);
    expect(penumbraRadiusPixels).toBeGreaterThanOrEqual(4.5);
    expect(penumbraRadiusPixels).toBeLessThanOrEqual(8);

    const floorLuminance = 0.78;
    const shadowLuminance = 0.105;
    const coreRatio = ((1 - material.uniforms.uOpacity.value) * floorLuminance
      + material.uniforms.uOpacity.value * shadowLuminance) / floorLuminance;
    const penumbraOpacity = material.uniforms.uOpacity.value * FIXTURE_CONTACT_SHADOW_VISUAL_PROFILE.penumbraWeight;
    const penumbraRatio = ((1 - penumbraOpacity) * floorLuminance
      + penumbraOpacity * shadowLuminance) / floorLuminance;
    expect(coreRatio).toBeGreaterThanOrEqual(0.77);
    expect(coreRatio).toBeLessThanOrEqual(0.81);
    expect(penumbraRatio).toBeGreaterThanOrEqual(0.94);
    expect(penumbraRatio).toBeLessThanOrEqual(0.97);
    patch.geometry.dispose();
    material.dispose();
  });

  it('merges exact-uniform contact siblings without changing their physical shadow profile', () => {
    const fixture = new THREE.Group();
    const first = createSoftContactPatch(0.145, 0.145, 0.27, -0.18, -0.16);
    const second = createSoftContactPatch(0.145, 0.145, 0.27, 0.18, -0.16);
    const third = createSoftContactPatch(0.145, 0.145, 0.27, 0.18, 0.16);
    const distinct = createSoftContactPatch(0.28, 0.24, 0.31, -0.18, 0.16);
    const sourcePositionCount = first.geometry.getAttribute('position').count;
    fixture.add(first, second, third, distinct);

    expect(consolidateFixtureContactShadowsForViewport(fixture)).toBe(1);
    const batch = fixture.getObjectByName('Fixture_ContactShadow_Batch_1') as THREE.Mesh;
    expect(batch).toBeInstanceOf(THREE.Mesh);
    expect(batch.userData).toEqual(expect.objectContaining({
      softContactShadow: true,
      fixtureContactShadowBatch: true,
      fixtureContactShadowSourceCount: 3,
    }));
    expect(batch.geometry.getAttribute('position').count).toBe(sourcePositionCount * 3);
    expect((batch.material as THREE.ShaderMaterial).uniforms.uCoreRadius.value)
      .toBeCloseTo((first.material as THREE.ShaderMaterial).uniforms.uCoreRadius.value);
    expect(fixture.children.filter((object) => object.userData.softContactShadow)).toHaveLength(2);
    expect(distinct.parent).toBe(fixture);
    disposeTree(fixture);
  });

  it('keeps architectural and dominant fixture silhouette shadows while suppressing micro casters', () => {
    const root = new THREE.Group();
    const fixture = new THREE.Group();
    fixture.userData = { selectableType: 'fixture', selectableId: 'fixture-shadow-budget' };
    [1.2, 0.8, 0.22, 0.08].forEach((size, index) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshStandardMaterial());
      mesh.name = `Fixture_ShadowPart_${index}`;
      mesh.castShadow = true;
      fixture.add(mesh);
    });
    const staging = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), new THREE.MeshStandardMaterial());
    staging.castShadow = true;
    staging.userData = { visualizationOnly: true };
    const stair = new THREE.Mesh(new THREE.BoxGeometry(2, 0.2, 1), new THREE.MeshStandardMaterial());
    stair.name = 'Vertical_Stair_Landing';
    stair.castShadow = true;
    root.add(fixture, staging, stair);

    expect(applyDetailedViewportShadowCasterBudget(root)).toEqual({
      before: 6,
      after: 3,
      suppressedFixtureCasters: 2,
      suppressedStagingCasters: 1,
    });
    expect(fixture.children.filter((object) => (object as THREE.Mesh).castShadow)).toHaveLength(2);
    expect(stair.castShadow).toBe(true);
    expect(staging.castShadow).toBe(false);
    disposeTree(root);
  });

  it('separates timber, fabric and brushed metal through normal, roughness and specular response', () => {
    const timberNormal = createArchitecturalNormalTexture('timber', 32);
    const timberNormalAgain = createArchitecturalNormalTexture('timber', 32);
    const fabricNormal = createArchitecturalNormalTexture('fabric', 32);
    expect(Array.from(timberNormal.image.data as Uint8Array)).toEqual(Array.from(timberNormalAgain.image.data as Uint8Array));
    expect(Array.from(timberNormal.image.data as Uint8Array)).not.toEqual(Array.from(fabricNormal.image.data as Uint8Array));
    const timber = applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial({ roughness: 0.7, metalness: 0.1 }), 'timber');
    const fabric = applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial({ roughness: 0.42, metalness: 0.2 }), 'fabric');
    const metal = applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial({ roughness: 0.6, metalness: 0.2 }), 'brushed-metal');
    const ceramic = applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial({ roughness: 0.5, metalness: 0.2 }), 'ceramic');
    const averageRoughness = (material: THREE.MeshStandardMaterial) => {
      const data = (material.roughnessMap!.image as { data: Uint8Array }).data;
      let sum = 0;
      for (let index = 1; index < data.length; index += 4) sum += data[index];
      return sum / (data.length / 4) / 255;
    };
    const materialResponseDistance = (left: THREE.MeshStandardMaterial, right: THREE.MeshStandardMaterial) => Math.hypot(
      averageRoughness(left) - averageRoughness(right),
      left.metalness - right.metalness,
      left.envMapIntensity - right.envMapIntensity,
      left.normalScale.length() - right.normalScale.length(),
    );
    expect(averageRoughness(metal)).toBeLessThan(averageRoughness(timber));
    expect(averageRoughness(timber)).toBeLessThan(averageRoughness(fabric));
    expect(metal.metalness).toBeGreaterThanOrEqual(0.75);
    expect(fabric.metalness).toBe(0);
    expect(ceramic.specularIntensity).toBeCloseTo(PROCEDURAL_PBR_PRESETS.ceramic.specularIntensity);
    expect(metal.anisotropy).toBeGreaterThan(timber.anisotropy);
    expect(timber.normalScale.x).toBeGreaterThan(metal.normalScale.x);
    expect(fabric.normalScale.x).toBeGreaterThan(timber.normalScale.x);
    expect(metal.envMapIntensity).toBeGreaterThan(ceramic.envMapIntensity);
    expect(ceramic.envMapIntensity).toBeGreaterThan(timber.envMapIntensity);
    expect(timber.envMapIntensity).toBeGreaterThan(fabric.envMapIntensity);
    expect(metal.envMapIntensity / fabric.envMapIntensity).toBeGreaterThanOrEqual(PROCEDURAL_PBR_MACRO_RESPONSE_GATES.minimumEnvironmentRatio.metalToFabric);
    expect(ceramic.envMapIntensity / timber.envMapIntensity).toBeGreaterThanOrEqual(PROCEDURAL_PBR_MACRO_RESPONSE_GATES.minimumEnvironmentRatio.ceramicToTimber);
    expect(timber.envMapIntensity / fabric.envMapIntensity).toBeGreaterThanOrEqual(PROCEDURAL_PBR_MACRO_RESPONSE_GATES.minimumEnvironmentRatio.timberToFabric);
    expect(ceramic.clearcoat).toBeGreaterThanOrEqual(0.58);
    expect(materialResponseDistance(timber, fabric)).toBeGreaterThanOrEqual(0.5);
    expect(materialResponseDistance(metal, ceramic)).toBeGreaterThanOrEqual(0.8);
    expect(timber.userData.architecturalMacroResponseProfile).toBe('timber');
    expect(metal.userData.architecturalMacroResponseProfile).toBe('brushed-metal');
    expect(ceramic.userData.architecturalMacroResponseProfile).toBe('ceramic');
    const metalRoughness = createArchitecturalRoughnessTexture('brushed-metal', 64);
    expect(metalRoughness.image.width).toBe(64);
    [timberNormal, timberNormalAgain, fabricNormal, metalRoughness].forEach((texture) => texture.dispose());
    [timber, fabric, metal, ceramic].forEach((material) => {
      material.map?.dispose();
      material.roughnessMap?.dispose();
      material.normalMap?.dispose();
      material.dispose();
    });
  });

  it('builds read-only validation bounds for zone, wall and obstacle source geometry', () => {
    const project = createDefaultProject('retail');
    const zone: Zone = {
      id: 'focus-zone', name: '売場', kind: 'sales', levelId: 'ground', x: 1, y: 1, width: 2, depth: 2,
      color: '#cccccc', locked: false, required: true, notes: '',
    };
    const wall: Wall = {
      id: 'focus-wall', name: '壁', levelId: 'ground', start: { x: 1, y: 4 }, end: { x: 5, y: 4 },
      thickness: 0.16, height: 3, baseOffset: 0, phase: 'new', locked: false,
    };
    const obstacle: Obstacle = {
      id: 'focus-obstacle', name: '柱', kind: 'column', levelId: 'ground', x: 5, y: 2, width: 0.6, depth: 0.6, locked: false,
    };
    ([
      { type: 'zone', id: zone.id },
      { type: 'wall', id: wall.id },
      { type: 'obstacle', id: obstacle.id },
    ] as const).forEach((sourceSelection) => {
      const root = new THREE.Group();
      const focus: ValidationFocus = { issueId: `diag-${sourceSelection.type}`, levelId: 'ground', sourceSelection, sourceLabel: sourceSelection.id };
      const count = addValidationFocusOverlay3D(
        root,
        focus,
        'ground',
        [],
        [],
        [zone],
        [],
        [obstacle],
        [wall],
        [],
        [],
        project,
      );
      expect(count).toBe(1);
      expect(root.children[0].userData).toMatchObject({
        validationFocus: true,
        validationFocusIssueId: focus.issueId,
        validationFocusType: sourceSelection.type,
        exportExcluded: true,
        ignoreRaycast: true,
      });
      expect(root.children[0].children.length).toBeGreaterThan(0);
      disposeTree(root);
    });
  });

  it('focuses a multi-storey vertical connection on the requested stop with stable 3D bounds', () => {
    const project = { ...createDefaultProject('retail'), floorElevation: 3.2 };
    const levels: Level[] = [
      { id: 'ground', name: '1F', elevation: 0, height: 3.2, locked: false },
      { id: 'upper', name: '2F', elevation: 3.2, height: 3.2, locked: false },
    ];
    const connection: VerticalConnection = {
      id: 'focus-ev', name: 'EV', kind: 'elevator', fromLevelId: 'ground', toLevelId: 'upper',
      from: { x: 7, y: 4 }, to: { x: 7.01, y: 4.01 }, width: 2, depth: 2,
      elevatorSpecification: {
        shaftWidth: 2, shaftDepth: 2, carClearWidth: 1.4, carClearDepth: 1.4,
        doorClearWidth: 0.9, frontClearDepth: 1.5,
      },
      direction: 'both', accessible: true, locked: false,
    };
    const focus: ValidationFocus = {
      issueId: 'diag-vertical', levelId: 'upper',
      sourceSelection: { type: 'vertical-connection', id: connection.id }, sourceLabel: connection.name,
    };
    const root = new THREE.Group();
    const count = addValidationFocusOverlay3D(root, focus, 'upper', levels, [connection], [], [], [], [], [], [], project);
    const target = validationFocusWorldTarget3D(focus, 'upper', levels, [connection], [], [], [], [], [], [], project);

    expect(count).toBe(1);
    expect(root.children[0].userData.validationFocusTargetIds).toEqual([connection.id]);
    expect(target).toBeInstanceOf(THREE.Vector3);
    expect(target?.y).toBeCloseTo(4.8);
    expect(Number.isFinite(target!.x) && Number.isFinite(target!.z)).toBe(true);
    disposeTree(root);
  });

  it('uses surface, footprint and offset occlusion cues without a cyan volume box', () => {
    const project = createDefaultProject('restaurant');
    const fixture = { ...createFixture('register', 4.5, 7, 'active'), id: 'selected-register' };
    const root = new THREE.Group();
    addFixtureSelectionOverlay(root, fixture, [fixture], [], project, 'move', false);
    const footprint = root.children.find((object) => object.userData.selectionFootprint) as THREE.Line;
    const axes = root.children.find((object) => object.userData.selectionAxes) as THREE.LineSegments;
    const footprintGlow = root.children.find((object) => object.userData.selectionFootprintGlow) as THREE.Mesh;
    const footprintSilhouette = root.children.find((object) => object.userData.selectionFootprintSilhouette) as THREE.Group;
    const surfaceSilhouette = root.children.find((object) => object.userData.selectionSurfaceSilhouette) as THREE.Group;
    const occlusionCue = root.children.find((object) => object.userData.selectionOcclusionCue) as THREE.Group;
    const worldAxes = root.children.find((object) => object.userData.selectionWorldAxes) as THREE.Group;
    const cornerHandles = root.children.filter((object) => object.userData.selectionCornerHandle);
    expect(root.children.some((object) => object.userData.selectionSilhouetteTubes)).toBe(false);
    expect(root.children.some((object) => object.userData.selectionHalo)).toBe(false);
    expect(footprint.geometry.getAttribute('position').count).toBe(5);
    expect(footprintGlow).toBeInstanceOf(THREE.Mesh);
    expect((footprintGlow.material as THREE.MeshBasicMaterial).blending).toBe(THREE.AdditiveBlending);
    expect(footprintSilhouette).toBeInstanceOf(THREE.Group);
    expect(footprintSilhouette.children).toHaveLength(4);
    expect(footprintSilhouette.children.every((object) => object instanceof THREE.Mesh && object.scale.x >= 0.012)).toBe(true);
    expect(surfaceSilhouette).toBeInstanceOf(THREE.Group);
    expect(surfaceSilhouette.children).toHaveLength(4);
    expect(surfaceSilhouette.position.y).toBeGreaterThan((fixture.height ?? 0));
    expect(occlusionCue).toBeInstanceOf(THREE.Group);
    expect(occlusionCue.children).toHaveLength(3);
    expect(occlusionCue.visible).toBe(false);
    expect(occlusionCue.position.y).toBeGreaterThan((fixture.height ?? 0) + 0.18);
    expect(Math.hypot(occlusionCue.position.x - worldAxes.position.x, occlusionCue.position.z - worldAxes.position.z)).toBeGreaterThan(0.05);
    expect(worldAxes).toBeInstanceOf(THREE.Group);
    expect(worldAxes.children).toHaveLength(4);
    expect(cornerHandles).toHaveLength(4);
    expect(axes.geometry.getAttribute('position').count).toBe(8);
    expect(axes.geometry.getAttribute('color').count).toBe(8);
    disposeTree(root);
  });

  it('keeps footprint selection at a camera-aware two-pixel stroke and gates the occlusion beacon', () => {
    const small = createSelectionFootprintTubeOverlay(0.18, 0.12, '#46d5b7');
    const large = createSelectionFootprintTubeOverlay(8, 5, '#46d5b7');
    const cue = createSelectionOcclusionCue('#46d5b7');
    expect(small.children).toHaveLength(4);
    expect(large.children).toHaveLength(4);
    expect((small.children[0] as THREE.Mesh).scale.x).toBeCloseTo(0.012);
    expect((large.children[0] as THREE.Mesh).scale.x).toBeCloseTo(0.012);
    expect(((small.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).depthTest).toBe(true);
    const camera = new THREE.PerspectiveCamera(42, 1.5, 0.1, 100);
    camera.position.set(5, 4, 5);
    expect(selectionWorldUnitsPerPixel(camera, new THREE.Vector3(), 600)).toBeGreaterThan(0);
    expect(cue.visible).toBe(false);
    const project = createDefaultProject('restaurant');
    const fixture = { ...createFixture('counter', 4, 6, 'active'), id: 'pixel-selected' };
    const selectionRoot = new THREE.Group();
    addFixtureSelectionOverlay(selectionRoot, fixture, [fixture], [], project);
    const modelRoot = new THREE.Group();
    const fixtureRoot = new THREE.Group();
    fixtureRoot.userData = { selectableType: 'fixture', selectableId: fixture.id };
    const fixtureHeight = fixture.height ?? 0.9;
    const fixtureMesh = new THREE.Mesh(new THREE.BoxGeometry(fixture.width, fixtureHeight, fixture.depth), new THREE.MeshStandardMaterial());
    fixtureMesh.position.y = fixtureHeight / 2;
    fixtureRoot.position.set(fixture.x + fixture.width / 2 - project.frontage / 2, 0, fixture.y + fixture.depth / 2 - project.depth / 2);
    fixtureRoot.add(fixtureMesh);
    modelRoot.add(fixtureRoot);
    const anchor = selectionRoot.userData.selectionTargetAnchor as THREE.Vector3;
    camera.position.set(anchor.x, anchor.y + 0.2, anchor.z + 6);
    camera.lookAt(anchor);
    camera.updateMatrixWorld(true);
    modelRoot.updateMatrixWorld(true);
    selectionRoot.updateMatrixWorld(true);
    expect(updateFixtureSelectionOverlayForCamera(selectionRoot, camera, modelRoot, 600)).toBe(false);
    const blocker = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 0.12), new THREE.MeshStandardMaterial());
    blocker.position.set(anchor.x, anchor.y, anchor.z + 2);
    modelRoot.add(blocker);
    modelRoot.updateMatrixWorld(true);
    expect(updateFixtureSelectionOverlayForCamera(selectionRoot, camera, modelRoot, 600)).toBe(true);
    expect((selectionRoot.children.find((object) => object.userData.selectionOcclusionCue) as THREE.Group).visible).toBe(true);
    disposeTree(selectionRoot);
    disposeTree(modelRoot);
    expect(cue.children.every((object) => !((object as THREE.Mesh).material instanceof THREE.Material) || ((object as THREE.Mesh).material as THREE.Material).depthTest === false)).toBe(true);
    disposeTree(small);
    disposeTree(large);
    disposeTree(cue);
  });

  it('applies the selected state to the rendered fixture surface itself', () => {
    const root = new THREE.Group();
    const material = new THREE.MeshPhysicalMaterial({ color: '#987654', emissive: '#000000', emissiveIntensity: 0 });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
    root.add(mesh);
    expect(applyFixtureSelectionSurfaceCue(root, false)).toBe(0);
    expect(applyFixtureSelectionSurfaceCue(root, true)).toBe(1);
    expect(mesh.userData.selectionSurfaceCue).toBe(true);
    expect(material.userData.selectionSurfaceCue).toBe(true);
    expect(material.emissiveIntensity).toBe(0);
    expect(material.emissive.getHex()).toBe(0);
    expect(applyFixtureSelectionSurfaceCue(root, false)).toBe(0);
    expect(material.emissiveIntensity).toBe(0);
    expect(material.emissive.getHex()).toBe(0);
    disposeTree(root);
  });

  it('moves the surface cue between retained fixture roots without leaving stale emissive state', () => {
    const model = new THREE.Group();
    const fixtureA = new THREE.Group();
    fixtureA.userData = { selectableType: 'fixture', selectableId: 'a' };
    const materialA = new THREE.MeshStandardMaterial({ emissive: '#000000', emissiveIntensity: 0 });
    fixtureA.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), materialA));
    const fixtureB = new THREE.Group();
    fixtureB.userData = { selectableType: 'fixture', selectableId: 'b' };
    const materialB = new THREE.MeshStandardMaterial({ emissive: '#000000', emissiveIntensity: 0 });
    fixtureB.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), materialB));
    model.add(fixtureA, fixtureB);
    expect(updateFixtureSelectionSurfaceCues(model, 'a')).toBe(1);
    expect(materialA.emissiveIntensity).toBe(0);
    expect(materialB.emissiveIntensity).toBe(0);
    expect(materialA.userData.selectionSurfaceCue).toBe(true);
    expect(materialB.userData.selectionSurfaceCue).toBe(false);
    expect(updateFixtureSelectionSurfaceCues(model, 'b')).toBe(1);
    expect(materialA.emissiveIntensity).toBe(0);
    expect(materialB.emissiveIntensity).toBe(0);
    expect(materialA.userData.selectionSurfaceCue).toBe(false);
    expect(materialB.userData.selectionSurfaceCue).toBe(true);
    expect(updateFixtureSelectionSurfaceCues(model)).toBe(0);
    expect(materialB.emissiveIntensity).toBe(0);
    disposeTree(model);
  });

  it('casts shell shadows only while the source cutaway wall is fully visible', () => {
    expect(cutawayCastShadowForFade(true, 1)).toBe(true);
    expect(cutawayCastShadowForFade(true, 0.985)).toBe(true);
    expect(cutawayCastShadowForFade(true, 0.9849)).toBe(false);
    expect(cutawayCastShadowForFade(true, 0.45)).toBe(false);
    expect(cutawayCastShadowForFade(true, Number.NaN)).toBe(false);
    expect(cutawayCastShadowForFade(false, 1)).toBe(false);
  });

  it('builds detailed restaurant silhouettes, practicals and contact shadows without changing fast LOD', () => {
    const project = createDefaultProject('restaurant');
    const level: Level = { id: 'active', name: 'Ground', elevation: 0, height: project.ceilingHeight, locked: false };
    const zones: Zone[] = [
      { id: 'dining', name: 'Dining', kind: 'dining', levelId: 'active', x: 0.8, y: 6, width: 7.4, depth: 5.4, color: '#e7a977', locked: false, required: true, notes: '' },
      { id: 'kitchen', name: 'Kitchen', kind: 'kitchen', levelId: 'active', x: 0.2, y: 0.2, width: 4, depth: 4.2, color: '#c76f5c', locked: false, required: true, notes: '' },
      { id: 'service', name: 'Service', kind: 'service', levelId: 'active', x: 4.5, y: 3.4, width: 2.2, depth: 1.2, color: '#c49a66', locked: false, required: false, notes: '' },
    ];
    const fixtures = [
      { ...createFixture('table4', 3, 8, 'active'), id: 'table-detail', placementMode: 'floor' as const },
      { ...createFixture('sofa', 1.8, 7.2, 'active'), id: 'sofa-detail', placementMode: 'floor' as const },
      { ...createFixture('register', 7.2, 11.8, 'active'), id: 'register-detail', placementMode: 'wall' as const },
    ];
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    const viewSettings: ViewSettings = {
      ...DEFAULT_VIEW_SETTINGS,
      template: 'presentation',
      showGrid: false,
      showEdges: false,
      showShadows: true,
      layers: { ...DEFAULT_VIEW_SETTINGS.layers },
      sectionBox: { ...DEFAULT_VIEW_SETTINGS.sectionBox },
    };
    buildStackedStoreModel(
      modelRoot, helperRoot, project, [level], 'active', zones, fixtures, [], [], [], [],
      DEFAULT_MATERIALS, viewSettings, 'detailed', 1,
      () => new THREE.MeshStandardMaterial({ color: '#ffffff' }),
    );

    const fixtureVisual = (id: string) => {
      let match: THREE.Object3D | undefined;
      modelRoot.traverse((object) => { if (object.userData.fixtureId === id) match = object; });
      return match!;
    };
    const table = fixtureVisual('table-detail');
    const sofa = fixtureVisual('sofa-detail');
    const register = fixtureVisual('register-detail');
    const tableMeshes: THREE.Mesh[] = [];
    table.traverse((object) => { if (object instanceof THREE.Mesh) tableMeshes.push(object); });
    expect(table.getObjectsByProperty('name', 'Fixture_DiningChair_0')).toHaveLength(1);
    const tableware = table.getObjectByName('Fixture_VisualizationStaging_Tableware') as THREE.Group;
    expect(tableware).toBeInstanceOf(THREE.Group);
    expect(tableware.userData).toMatchObject({
      visualizationOnly: true,
      authored: false,
      scheduleExcluded: true,
      validationExcluded: true,
      exportExcluded: true,
    });
    const tablewareObjects: THREE.Object3D[] = [];
    tableware.traverse((object) => tablewareObjects.push(object));
    expect(tablewareObjects.every((object) => object.userData.exportExcluded === true)).toBe(true);
    expect(table.getObjectsByProperty('name', 'Fixture_DiningChair_3')).toHaveLength(1);
    expect(tableMeshes.length).toBeGreaterThanOrEqual(35);
    expect(sofa.children.length).toBeGreaterThanOrEqual(10);
    expect(register.children.length).toBeGreaterThanOrEqual(12);
    const distributedContacts: THREE.Mesh[] = [];
    [table, sofa].forEach((fixtureRoot) => fixtureRoot.traverse((object) => {
      if (object instanceof THREE.Mesh && object.userData.softContactShadow) distributedContacts.push(object);
    }));
    expect(distributedContacts).toHaveLength(21);
    expect(distributedContacts.every((mesh) => !mesh.castShadow && !mesh.receiveShadow)).toBe(true);
    const individualLegContacts = distributedContacts.filter((mesh) => {
      mesh.geometry.computeBoundingBox();
      return mesh.geometry.boundingBox!.getSize(new THREE.Vector3()).x <= 0.22;
    });
    expect(individualLegContacts).toHaveLength(20);
    expect(individualLegContacts.every((mesh) => mesh.userData.contactCoreDiameterMeters >= FIXTURE_CONTACT_SHADOW_VISUAL_PROFILE.minimumCoreDiameterMeters)).toBe(true);
    expect(individualLegContacts.every((mesh) => {
      mesh.geometry.computeBoundingBox();
      const patchWidth = mesh.geometry.boundingBox!.getSize(new THREE.Vector3()).x;
      return mesh.geometry.type === 'CircleGeometry'
        && mesh.userData.contactPenumbraDiameterMeters < patchWidth;
    })).toBe(true);
    expect(individualLegContacts.every((mesh) => mesh.userData.contactLobesShareDrawCall === true)).toBe(true);

    expect(modelRoot.getObjectByName('Fixture_ContactShadows')).toBeUndefined();
    const practicals = modelRoot.getObjectByName('Architectural_VisualDetails') as THREE.Group;
    expect(practicals.userData).toMatchObject({
      visualizationOnly: true,
      authored: false,
      scheduleExcluded: true,
      validationExcluded: true,
      exportExcluded: true,
      sourceTruth: 'non-authored-presentation-staging',
    });
    expect(practicals.children.length).toBeGreaterThanOrEqual(6);
    expect(practicals.children.some((object) => object instanceof THREE.PointLight)).toBe(true);
    expect(practicals.children.some((object) => object instanceof THREE.RectAreaLight)).toBe(false);
    const diningGradients = practicals.children.filter(
      (object): object is THREE.PointLight => object instanceof THREE.PointLight && object.userData.localGradientKey === true,
    );
    expect(diningGradients.length).toBeGreaterThanOrEqual(2);
    diningGradients.forEach((gradient) => {
      const index = gradient.name.split('_').at(-1);
      const fill = practicals.getObjectByName(`Lighting_PracticalFill_Dining_${index}`) as THREE.PointLight;
      expect(fill).toBeInstanceOf(THREE.PointLight);
      expect(fill.color.getHexString()).toBe(new THREE.Color(PENDANT_POOL_VISUAL_PROFILE.fillColor).getHexString());
      expect(fill.distance).toBeLessThan(gradient.position.y - 0.012);
      expect(gradient.intensity / fill.intensity).toBeGreaterThanOrEqual(1.2);
      expect(gradient.intensity / fill.intensity).toBeLessThanOrEqual(1.6);
      expect(gradient.castShadow).toBe(false);
      expect(gradient.userData.floorGradientDiameterMeters).toBeGreaterThanOrEqual(PENDANT_POOL_VISUAL_PROFILE.minimumFloorGradientDiameterMeters);
      expect(gradient.userData.centerIlluminance).toBeLessThanOrEqual(PENDANT_POOL_VISUAL_PROFILE.maximumCenterIlluminance);
      expect(gradient.userData.continuousRadialFalloff).toBe(true);
      expect(gradient.userData.coneCutoffRemoved).toBe(true);
    });
    expect(practicals.getObjectByName('Kitchen_ExtractorCanopy')).toBeInstanceOf(THREE.Mesh);
    expect(practicals.getObjectByName('Kitchen_BrushedBacksplash')).toBeInstanceOf(THREE.Mesh);
    expect(practicals.getObjectByName('Service_GlassGuard')).toBeInstanceOf(THREE.Mesh);
    expect(practicals.getObjectByName('Dining_WallArtFrame_0')).toBeInstanceOf(THREE.Mesh);
    const cutawayShellWalls: THREE.Mesh[] = [];
    modelRoot.traverse((object) => {
      if (object instanceof THREE.Mesh && object.userData.cutawayShadowCoupled) cutawayShellWalls.push(object);
    });
    expect(cutawayShellWalls.length).toBeGreaterThanOrEqual(4);
    expect(cutawayShellWalls.every((wall) => wall.castShadow)).toBe(true);
    expect(modelRoot.children.some((object) => object.name.startsWith('Shell_ShadowCaster_'))).toBe(false);
    const ambientOcclusion: THREE.Mesh[] = [];
    modelRoot.traverse((object) => {
      if (object instanceof THREE.Mesh && object.userData.ambientOcclusion) ambientOcclusion.push(object);
    });
    expect(ambientOcclusion.length).toBeGreaterThanOrEqual(4);
    expect(ambientOcclusion.every((mesh) => mesh.userData.shadowOnly === true)).toBe(true);
    const surfaces: THREE.Mesh[] = [];
    modelRoot.traverse((object) => {
      if (object instanceof THREE.Mesh && object.userData.presentationSurface) surfaces.push(object);
    });
    expect(surfaces).toHaveLength(3);
    expect(surfaces.every((surface) => surface.receiveShadow)).toBe(true);
    const boundaryDecals: THREE.Mesh[] = [];
    modelRoot.traverse((object) => {
      if (object instanceof THREE.Mesh && object.userData.floorBoundaryDecal) boundaryDecals.push(object);
    });
    expect(boundaryDecals).toHaveLength(0);

    const context = helperRoot.getObjectByName('Context_Ground') as THREE.Group;
    expect(context.userData.seamlessContext).toBe(true);
    expect(context.userData.siteContextVersion).toBe('architectural-arrival-v1');
    expect(context.children.length).toBeGreaterThanOrEqual(12);
    expect(context.children.length).toBeLessThanOrEqual(13);
    const contextBase = context.getObjectByName('Context_Ground_Base') as THREE.Mesh;
    expect(contextBase.material).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(contextBase.receiveShadow).toBe(true);
    expect(contextBase.userData.contextRole).toBe('shadow-receiving-ground');
    const requiredContextObjects = [
      'Context_Site_Apron',
      'Context_Road',
      'Context_Sidewalk',
      'Context_Entrance_Approach',
      'Context_Curb',
      'Context_Road_LaneMarkers',
      'Context_Entrance_Bollards',
      'Context_Landscape_Planters',
      'Context_Landscape_Foliage',
      'Context_HumanScale_Bodies',
      'Context_HumanScale_Heads',
    ];
    requiredContextObjects.forEach((name) => expect(context.getObjectByName(name)).toBeDefined());
    expect(context.getObjectByName('Context_Road_LaneMarkers')).toBeInstanceOf(THREE.InstancedMesh);
    expect(context.getObjectByName('Context_Entrance_Bollards')).toBeInstanceOf(THREE.InstancedMesh);
    expect(context.getObjectByName('Context_Landscape_Foliage')).toBeInstanceOf(THREE.InstancedMesh);
    expect(context.getObjectByName('Context_HumanScale_Bodies')).toBeInstanceOf(THREE.InstancedMesh);
    const humanBodies = context.getObjectByName('Context_HumanScale_Bodies') as THREE.InstancedMesh;
    const humanHeads = context.getObjectByName('Context_HumanScale_Heads') as THREE.InstancedMesh;
    humanBodies.geometry.computeBoundingBox();
    humanHeads.geometry.computeBoundingBox();
    const bodyMatrix = new THREE.Matrix4();
    const headMatrix = new THREE.Matrix4();
    humanBodies.getMatrixAt(0, bodyMatrix);
    humanHeads.getMatrixAt(0, headMatrix);
    const humanBounds = humanBodies.geometry.boundingBox!.clone().applyMatrix4(bodyMatrix);
    humanBounds.union(humanHeads.geometry.boundingBox!.clone().applyMatrix4(headMatrix));
    expect(humanBounds.min.y).toBeCloseTo(0, 2);
    expect(humanBounds.max.y).toBeGreaterThanOrEqual(1.68);
    expect(humanBounds.max.y).toBeLessThanOrEqual(1.78);
    expect(humanHeads.userData.humanScaleHeightMeters).toBeCloseTo(1.72);
    const contextMaterials = new Set<string>();
    context.traverse((object) => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.InstancedMesh)) return;
      expect(object.userData.exportExcluded).toBe(true);
      expect(object.userData.ignoreRaycast).toBe(true);
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach((material) => {
        if (material instanceof THREE.MeshStandardMaterial) contextMaterials.add(material.color.getHexString());
      });
    });
    expect(contextMaterials.size).toBeGreaterThanOrEqual(8);

    const fastRoot = new THREE.Group();
    const fastHelpers = new THREE.Group();
    buildStackedStoreModel(
      fastRoot, fastHelpers, project, [level], 'active', zones, fixtures, [], [], [], [],
      DEFAULT_MATERIALS, viewSettings, 'fast', 1,
      () => new THREE.MeshStandardMaterial({ color: '#ffffff' }),
    );
    expect(fastRoot.getObjectByName('Architectural_VisualDetails')).toBeUndefined();
    expect(fastRoot.getObjectByName('Fixture_FastBatch_Bodies')).toBeInstanceOf(THREE.InstancedMesh);
    const restoreVisualizationStaging = hideVisualizationStagingForArtifact(modelRoot);
    expect(practicals.visible).toBe(false);
    expect(tableware.visible).toBe(false);
    restoreVisualizationStaging();
    restoreVisualizationStaging();
    expect(practicals.visible).toBe(true);
    expect(tableware.visible).toBe(true);
    const staging = createGlbExportStaging(modelRoot, createLevelPresentationState());
    expect(staging.root.getObjectByName('Architectural_VisualDetails')?.visible).toBe(false);
    expect(staging.root.getObjectByName('Fixture_VisualizationStaging_Tableware')?.visible).toBe(false);
    staging.dispose();
    disposeTree(modelRoot);
    disposeTree(helperRoot);
    disposeTree(fastRoot);
    disposeTree(fastHelpers);
  });
});

describe('ThreePreview v4 footprint rendering', () => {
  const workSettings = (): ViewSettings => ({
    ...DEFAULT_VIEW_SETTINGS,
    template: 'work',
    showGrid: false,
    showEdges: false,
    showShadows: false,
    layers: {
      ...DEFAULT_VIEW_SETTINGS.layers,
      spaces: false,
      walls: true,
      openings: true,
      ceilings: false,
      fixtures: false,
      obstacles: false,
      annotations: false,
      underlays: false,
    },
    sectionBox: { ...DEFAULT_VIEW_SETTINGS.sectionBox },
  });

  const editingPolicy = (settings: ViewSettings) => deriveRenderingPolicy({
    intent: 'editing',
    viewSettings: settings,
    fixtureCount: 0,
    requestedLod: 'detailed',
    devicePixelRatio: 2,
    deviceMemoryGb: 8,
  });

  const rayHitsFloorAt = (
    mesh: THREE.Mesh,
    project: Pick<StoreProject, 'frontage' | 'depth'>,
    point: { x: number; y: number },
  ) => {
    mesh.updateMatrixWorld(true);
    const raycaster = new THREE.Raycaster(
      new THREE.Vector3(point.x - project.frontage / 2, 1, point.y - project.depth / 2),
      new THREE.Vector3(0, -1, 0),
    );
    return raycaster.intersectObject(mesh, false);
  };

  it('cuts courtyard holes out of both slab faces instead of triangulating across them', () => {
    const project = { frontage: 10, depth: 10 };
    const outer = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }];
    const hole = [{ x: 3, y: 3 }, { x: 3, y: 7 }, { x: 7, y: 7 }, { x: 7, y: 3 }];
    const geometry = createPolygonSlabGeometry(outer, 0.2, project, [hole]);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));

    [{ x: 4, y: 4 }, { x: 5, y: 5 }, { x: 6, y: 6 }]
      .forEach((point) => expect(rayHitsFloorAt(mesh, project, point)).toHaveLength(0));
    expect(rayHitsFloorAt(mesh, project, { x: 1, y: 1 }).length).toBeGreaterThan(0);
    expect(rayHitsFloorAt(mesh, project, { x: 9, y: 9 }).length).toBeGreaterThan(0);
    disposeTree(mesh);
  });

  it('resolves each level footprint, groups multiple region slabs, and builds every outer/hole wall', () => {
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      frontage: 14,
      depth: 8,
      // Deliberately stale legacy geometry: a complex v4 level must never render these three edges.
      shellPolygon: [{ x: 0, y: 0 }, { x: 14, y: 0 }, { x: 0, y: 8 }],
      footprint: normalizedFootprintV4({
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'set-base',
          regions: [
            {
              id: 'region-courtyard',
              outer: { id: 'ring-courtyard-outer', points: [{ x: 0, y: 0 }, { x: 8, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }] },
              holes: [{ id: 'ring-courtyard-hole', points: [{ x: 2, y: 2 }, { x: 2, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 2 }] }],
            },
            {
              id: 'region-annex',
              outer: { id: 'ring-annex-outer', points: [{ x: 10, y: 0 }, { x: 14, y: 0 }, { x: 14, y: 4 }, { x: 10, y: 4 }] },
              holes: [],
            },
          ],
        },
        levelOverrides: [{
          id: 'override-L2',
          levelId: 'L2',
          footprint: {
            id: 'set-L2',
            regions: [{
              id: 'region-L2',
              outer: { id: 'ring-L2-outer', points: [{ x: 1, y: 1 }, { x: 7, y: 1 }, { x: 7, y: 5 }, { x: 1, y: 5 }] },
              holes: [],
            }],
          },
        }],
      }),
    };
    const levels: Level[] = [
      { id: 'L1', name: 'Ground', elevation: 0, height: 3, locked: false },
      { id: 'L2', name: 'Upper', elevation: 3, height: 3, locked: false },
    ];
    const settings = workSettings();
    const policy = editingPolicy(settings);
    const floorFactory = vi.fn(() => new THREE.MeshStandardMaterial({ color: '#ffffff' }));
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, levels, 'L1', [], [], [], [], [], [],
      DEFAULT_MATERIALS, policy.effectiveViewSettings, policy.renderLod, 1, floorFactory, policy,
    );

    const ground = modelRoot.children.find((object) => object.userData.levelId === 'L1') as THREE.Group;
    const upper = modelRoot.children.find((object) => object.userData.levelId === 'L2') as THREE.Group;
    const groundFloor = ground.getObjectByName('Shell_Floor') as THREE.Group;
    expect(groundFloor).toBeInstanceOf(THREE.Group);
    expect(groundFloor.userData).toMatchObject({ footprintSetId: 'set-base', footprintSlabGroup: true });
    expect(groundFloor.children).toHaveLength(2);
    expect(groundFloor.children.map((object) => object.name)).toEqual(expect.arrayContaining([
      'Shell_Floor_Region_0_region-courtyard',
      'Shell_Floor_Region_1_region-annex',
    ]));
    const courtyardFloor = groundFloor.children.find(
      (object) => object.userData.footprintRegionId === 'region-courtyard',
    ) as THREE.Mesh;
    expect(rayHitsFloorAt(courtyardFloor, project, { x: 4, y: 4 })).toHaveLength(0);
    expect(rayHitsFloorAt(courtyardFloor, project, { x: 1, y: 1 }).length).toBeGreaterThan(0);

    const groundWalls: THREE.Mesh[] = [];
    ground.traverse((object) => {
      if (object instanceof THREE.Mesh && object.userData.footprintBoundary
        && object.userData.exteriorShellSolid === true) groundWalls.push(object);
    });
    const boundaryKeys = (walls: readonly THREE.Mesh[]) => new Set(walls.map((wall) => [
      wall.userData.footprintRegionId,
      wall.userData.footprintRingId,
      wall.userData.footprintLocalEdgeIndex,
    ].join('|')));
    expect(boundaryKeys(groundWalls).size).toBe(12);
    expect(boundaryKeys(groundWalls.filter((wall) => wall.userData.footprintRingRole === 'outer')).size).toBe(8);
    expect(boundaryKeys(groundWalls.filter((wall) => wall.userData.footprintRingRole === 'hole')).size).toBe(4);
    expect(new Set(groundWalls.map((wall) => wall.userData.footprintRegionId)))
      .toEqual(new Set(['region-courtyard', 'region-annex']));
    const renderedEdges = new Set(groundWalls.map((wall) => {
      const start = wall.userData.footprintEdgeStart as Point;
      const end = wall.userData.footprintEdgeEnd as Point;
      return [`${start.x},${start.y}`, `${end.x},${end.y}`].sort().join('|');
    }));
    expect(renderedEdges).not.toContain('0,8|14,0');
    expect(renderedEdges).toContain('2,2|2,6');
    expect(renderedEdges).toContain('10,0|14,0');

    const upperFloor = upper.getObjectByName('Shell_Floor') as THREE.Mesh;
    expect(upperFloor).toBeInstanceOf(THREE.Mesh);
    expect(upperFloor.userData.footprintRegionId).toBe('region-L2');
    upperFloor.geometry.computeBoundingBox();
    expect(upperFloor.geometry.boundingBox!.min.x).toBeCloseTo(1 - project.frontage / 2);
    expect(upperFloor.geometry.boundingBox!.max.x).toBeCloseTo(7 - project.frontage / 2);
    const upperShellWalls: THREE.Mesh[] = [];
    upper.traverse((object) => {
      if (object instanceof THREE.Mesh && object.userData.exteriorShellSolid === true) upperShellWalls.push(object);
    });
    expect(new Set(upperShellWalls.map((wall) => wall.userData.shellEdgeIndex)).size).toBe(4);
    expect(upperShellWalls.every((wall) => {
      const start = wall.userData.shellSegmentStart as Point;
      const end = wall.userData.shellSegmentEnd as Point;
      return [start, end].every((point) => point.x >= 1 && point.x <= 7 && point.y >= 1 && point.y <= 5);
    })).toBe(true);
    expect(floorFactory).not.toHaveBeenCalled();
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('keeps legacy rectangle and single-shell wall/opening geometry unchanged after v4 migration', () => {
    const level: Level = { id: 'active', name: 'Ground', elevation: 0, height: 3, locked: false };
    const settings = workSettings();
    const policy = editingPolicy(settings);
    const build = (project: StoreProject, zones: Zone[]) => {
      const modelRoot = new THREE.Group();
      const helperRoot = new THREE.Group();
      buildStackedStoreModel(
        modelRoot, helperRoot, project, [level], level.id, zones, [], [], [], [], [],
        DEFAULT_MATERIALS, policy.effectiveViewSettings, policy.renderLod, 1,
        () => new THREE.MeshStandardMaterial({ color: '#ffffff' }), policy,
      );
      return { modelRoot, helperRoot };
    };
    const objectBounds = (root: THREE.Object3D, names: readonly string[]) => Object.fromEntries(names.map((name) => {
      const object = root.getObjectByName(name)!;
      const bounds = new THREE.Box3().setFromObject(object);
      return [name, [...bounds.min.toArray(), ...bounds.max.toArray()].map((value) => Number(value.toFixed(5)))];
    }));

    const legacyRectangle: StoreProject = { ...createDefaultProject('retail'), frontage: 12, depth: 10 };
    const rectangleFootprint = normalizedFootprintV4({
      schemaVersion: 4,
      coordinateUnit: 'm',
      base: { regions: [{ outer: { points: [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 10 }, { x: 0, y: 10 }] }, holes: [] }] },
      levelOverrides: [],
    });
    const rectangleV4 = { ...legacyRectangle, footprint: rectangleFootprint };
    const entrance = exteriorZone3D('legacy-rect-entry', 'entrance', 5, 8.5, 2, 1.5);
    const legacyRectScene = build(legacyRectangle, [entrance]);
    const v4RectScene = build(rectangleV4, [entrance]);
    const rectangleNames = ['Shell_Floor', 'Wall_Back', 'Wall_Left', 'Wall_Right', 'Wall_Front_Left', 'Wall_Front_Right', 'Entrance_Header'];
    expect(objectBounds(v4RectScene.modelRoot, rectangleNames)).toEqual(objectBounds(legacyRectScene.modelRoot, rectangleNames));
    expect(v4RectScene.modelRoot.getObjectByName('Shell_Floor')).toBeInstanceOf(THREE.Mesh);

    const shell = [
      { x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 10 },
      { x: 7, y: 10 }, { x: 7, y: 6 }, { x: 0, y: 6 },
    ];
    const legacyPolygon: StoreProject = { ...legacyRectangle, shellPolygon: shell };
    const polygonV4: StoreProject = {
      ...legacyPolygon,
      footprint: normalizedFootprintV4({
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: { regions: [{ outer: { points: shell }, holes: [] }] },
        levelOverrides: [],
      }),
    };
    const polygonEntrance = exteriorZone3D('legacy-poly-entry', 'entrance', 8, 8.5, 2, 1.5);
    const legacyPolygonScene = build(legacyPolygon, [polygonEntrance]);
    const v4PolygonScene = build(polygonV4, [polygonEntrance]);
    const shellSegments = (root: THREE.Object3D) => {
      const values: string[] = [];
      root.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || object.userData.exteriorShellSolid !== true) return;
        const start = object.userData.shellSegmentStart as Point;
        const end = object.userData.shellSegmentEnd as Point;
        values.push(`${object.name}:${start.x},${start.y}-${end.x},${end.y}`);
      });
      return values.sort();
    };
    expect(shellSegments(v4PolygonScene.modelRoot)).toEqual(shellSegments(legacyPolygonScene.modelRoot));
    expect(exteriorPortalRoots3D(v4PolygonScene.modelRoot).map((portal) => portal.userData.exteriorOpeningMark))
      .toEqual(exteriorPortalRoots3D(legacyPolygonScene.modelRoot).map((portal) => portal.userData.exteriorOpeningMark));

    [legacyRectScene, v4RectScene, legacyPolygonScene, v4PolygonScene].forEach(({ modelRoot, helperRoot }) => {
      disposeTree(modelRoot);
      disposeTree(helperRoot);
    });
  });

  it('includes footprint geometry in the retained-scene rebuild signature', () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [{ id: 'active', name: 'Ground', elevation: 0, height: 3, locked: false }];
    const settings = workSettings();
    const footprint = normalizedFootprintV4({
      schemaVersion: 4,
      coordinateUnit: 'm',
      base: { regions: [{ outer: { points: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 4 }, { x: 0, y: 4 }] }, holes: [] }] },
      levelOverrides: [],
    });
    const changed = structuredClone(footprint);
    changed.base.regions[0].outer.points[1].x = 5;
    const signature = (candidate: StoreProject) => sceneGeometrySignature(
      candidate, levels, [], [], [], [], [], DEFAULT_MATERIALS, settings,
    );

    expect(signature({ ...project, footprint })).not.toBe(signature({ ...project, footprint: changed }));
  });
});



describe('read-only direct ceiling reference warning in the 3D toolbar', () => {
  const level: Level = { id: 'ground', name: '1階', elevation: 0, height: 3, locked: false };
  const other: Level = { ...level, id: 'upper', name: '2階', elevation: 3 };
  const light: Fixture = { id: 'xfx', name: 'XFX450DEN LE9', kind: 'custom', levelId: level.id,
    x: .875, y: 1.385, width: 1.25, depth: .23, height: .05, rotation: 0, color: '#e8e7e2',
    locked: false, assetPresetId: 'panasonic-xfx450denle9', shapeKey: 'linear-led-base-light-surface',
    manufacturer: 'パナソニック エレクトリックワークス', model: 'XFX450DEN LE9', placementMode: 'ceiling' };
  const ceiling: Ceiling = { id: 'host', name: '検証天井', levelId: level.id, x: 0, y: 0, width: 3,
    depth: 3, elevation: 2.4, thickness: .08, locked: false };
  const panel: Fixture = { ...light, id: 'mitsu', name: 'PLP-P160EWF', kind: 'aircon',
    assetPresetId: 'mitsubishi-pl-zrp80ea-plp-p160ewf-panel', shapeKey: 'aircon-cassette-panel',
    manufacturer: '三菱電機', model: 'PLP-P160EWF', x: 1, y: 1, width: .95, depth: .95, height: .04 };
  const render = (fixtures: Fixture[], ceilings: Ceiling[], showFixtures = true) => renderToStaticMarkup(createElement(ThreePreview, {
    project: createDefaultProject('retail'), levels: [level,other], activeLevelId: level.id,
    zones: [], fixtures, fixtureTypes: [], obstacles: [], walls: [], openings: [], ceilings, materials: DEFAULT_MATERIALS,
    assets: [], viewSettings: { ...DEFAULT_VIEW_SETTINGS, template: 'work', layers: { ...DEFAULT_VIEW_SETTINGS.layers, fixtures: showFixtures } },
    interactionMode: 'viewing', selection: null, readOnly: true, snapEnabled: true, snapStep: .1,
    onToggleSnap: () => undefined, onSelect: () => undefined, onBeginGesture: () => undefined,
    onEndGesture: () => undefined, onUpdateZone: () => undefined, onUpdateFixture: () => undefined,
    onUpdateObstacle: () => undefined,
  }));
  it('shows one amber authored-scope warning for a missing host, independently of native proof failures', () => {
    const html=render([light],[]);
    expect(html).toContain('data-direct-ceiling-unconfirmed-count="1"');
    expect(html).toContain('選択階の天井直付未確認 1件（FL未確認・仮表示対象）');
    expect(html).toMatch(/role="status" aria-live="polite" aria-atomic="true" data-direct-ceiling-unconfirmed-count="1"/);
    expect(html).not.toContain('data-fast-builtin-failure-notice');
    expect(html).not.toContain('FL上端');
  });
  it('keeps warning outside mobile disclosure, links all secondary controls and preserves desktop control order', () => {
    const html=render([light],[]);
    expect(html).toContain('data-mobile-tools-expanded="false"');
    const warningIndex=html.indexOf('data-direct-ceiling-unconfirmed-count="1"');
    const disclosure=html.match(/<button[^>]*aria-label="視点・編集ツールを開く"[^>]*>/)?.[0]??'';
    expect(disclosure).toContain('aria-expanded="false"');
    const controlledIds=disclosure.match(/aria-controls="([^"]+)"/)?.[1]?.split(' ')??[];
    expect(controlledIds).toHaveLength(3);
    expect(new Set(controlledIds).size).toBe(3);
    for (const id of controlledIds) {
      const groupIndex=html.indexOf(`id="${id}" class="three-tools-secondary"`);
      expect(groupIndex).toBeGreaterThan(warningIndex);
    }
    const cameraLabelOrder=['アイソメ表示','上面表示','正面表示','正面壁のみ一時非表示','右側壁のみ一時非表示','左側壁のみ一時非表示','正面・右側壁のみ一時非表示','選択什器にフォーカス','選択什器の正面にフォーカス','全景保持','ウォークスルー表示','アクティブ階のみ表示','他の階をゴースト表示','全階を通常表示','3Dマグネットスナップ','3D移動モード','3D軸回転モード','3D描画品質'];
    const indices=cameraLabelOrder.map(label=>html.indexOf(`aria-label="${label}"`));
    expect(indices.every((index,position)=>index>=0&&(position===0||index>indices[position-1]))).toBe(true);
    expect(html).toMatch(/class="icon-tool three-tools-phone-only"[^>]*aria-label="現在の視点をリセット"/);
    expect(html).toContain('Home:リセット');
  });
  it('suppresses the warning for confirmed XFX and legacy panels; duplicate host only invalidates XFX', () => {
    expect(render([light,panel],[ceiling])).not.toContain('data-direct-ceiling-unconfirmed-count');
    expect(render([light,panel],[ceiling,{...ceiling,id:'duplicate'}])).toContain('data-direct-ceiling-unconfirmed-count="1"');
  });
  it('labels authored active floor explicitly even with fixture display layer off, ignoring other-level and demolished references', () => {
    const html=render([light,panel,{...light,id:'upper-light',levelId:other.id},{...panel,id:'demolished',phase:'demolish'}],[],false);
    expect(html).toContain('data-direct-ceiling-unconfirmed-count="2"');
    expect(html).toContain('選択階の天井直付未確認 2件（FL未確認・仮表示対象）');
    expect(html).toContain('表示レイヤーやGLB描画結果とは別の集計');
    expect(render([{...light,levelId:other.id},{...panel,phase:'demolish'}],[])).not.toContain('data-direct-ceiling-unconfirmed-count');
  });
});

describe('ThreePreview interaction rendering policy integration', () => {
  const presentationSettings = (): ViewSettings => ({
    ...DEFAULT_VIEW_SETTINGS,
    template: 'presentation',
    showGrid: false,
    showEdges: false,
    showShadows: true,
    layers: { ...DEFAULT_VIEW_SETTINGS.layers },
    sectionBox: { ...DEFAULT_VIEW_SETTINGS.sectionBox },
  });

  it('locks the LOD control in edit mode and exposes effective mode and quality in the overlay', () => {
    const project = createDefaultProject('restaurant');
    const level: Level = { id: 'active', name: 'Ground', elevation: 0, height: project.ceilingHeight, locked: false };
    const render = (
      interactionMode: 'editing' | 'viewing',
      template: ViewSettings['template'] = 'presentation',
    ) => renderToStaticMarkup(createElement(ThreePreview, {
      project,
      levels: [level],
      activeLevelId: 'active',
      zones: [],
      fixtures: [],
      fixtureTypes: [],
      obstacles: [],
      walls: [],
      openings: [],
      ceilings: [],
      materials: DEFAULT_MATERIALS,
      assets: [],
      viewSettings: { ...presentationSettings(), template },
      interactionMode,
      selection: null,
      readOnly: interactionMode === 'viewing',
      snapEnabled: true,
      snapStep: 0.1,
      onToggleSnap: () => undefined,
      onSelect: () => undefined,
      onBeginGesture: () => undefined,
      onEndGesture: () => undefined,
      onUpdateZone: () => undefined,
      onUpdateFixture: () => undefined,
      onUpdateObstacle: () => undefined,
    }));
    const editing = render('editing');
    const viewing = render('viewing');
    const editingButton = editing.match(/<button[^>]*aria-label="3D描画品質、編集モードは軽量描画固定"[^>]*>/)?.[0] ?? '';
    const viewingButton = viewing.match(/<button[^>]*aria-label="3D描画品質"[^>]*>/)?.[0] ?? '';
    expect(editingButton).toContain('disabled=""');
    expect(viewingButton).not.toContain('disabled=""');
    expect(editing).toContain('編集モード · 軽量固定');
    expect(viewing).toContain('閲覧モード · 詳細');
    const overlapButton=viewing.match(/<button[^>]*aria-label="同じ位置の選択候補"[^>]*>/)?.[0]??'';
    expect(overlapButton).toContain('aria-expanded="false"');
    const overlapPanelId=overlapButton.match(/aria-controls="([^"]+)"/)?.[1];
    expect(overlapPanelId).toBeTruthy();
    expect(viewing).toContain(`id="${overlapPanelId}"`);
    expect(viewing).toMatch(/class="three-tools-secondary">\s*<button[^>]*aria-label="同じ位置の選択候補"/);
    expect(viewing).toMatch(/role="region" aria-label="同じ位置の什器候補" tabindex="-1" hidden=""/);
    expect(viewing).not.toContain('data-three-overlap-candidate-id');
    expect(editing).toContain('data-quality-state="ready"');
    expect(viewing).toContain('data-quality-state="switching"');
    expect(viewing).toContain('data-quality-switch-feedback="pending"');
    expect(viewing).toContain('data-visualization-staging="active"');
    expect(viewing).toContain('演出レイヤー ON · 非実体');
    expect(viewing).toContain('図面・集計・検証・出力対象外');
    expect(editing).not.toContain('data-visualization-staging="active"');
    expect(render('viewing', 'work')).not.toContain('data-visualization-staging="active"');
    expect(render('viewing', 'coordination')).not.toContain('data-visualization-staging="active"');
  });

  it('queues presentation prewarm one idle task at a time and never executes it synchronously', () => {
    const callbacks = new Map<number, () => void>();
    let nextHandle = 0;
    const first = vi.fn();
    const second = vi.fn();
    const cancelIdle = vi.fn();
    const cancel = schedulePresentationPrewarmTasks([first, second], {
      requestIdle: (callback) => {
        nextHandle += 1;
        callbacks.set(nextHandle, callback);
        return nextHandle;
      },
      cancelIdle,
      requestDeferred: (callback) => setTimeout(callback, 0),
      cancelDeferred: (handle) => clearTimeout(handle),
    });

    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
    expect(callbacks.size).toBe(1);
    callbacks.get(1)!();
    expect(first).toHaveBeenCalledOnce();
    expect(second).not.toHaveBeenCalled();
    expect(callbacks.size).toBe(2);
    cancel();
    expect(cancelIdle).toHaveBeenCalledWith(2);
    callbacks.get(2)!();
    expect(second).not.toHaveBeenCalled();
  });

  it('keeps quality feedback busy through the release frame and synchronous scene build', () => {
    expect(threeQualitySwitchPhase('view:detailed', 'view:detailed', 'view:detailed')).toBe('ready');
    expect(threeQualitySwitchPhase('edit:fast', 'edit:fast', 'view:detailed')).toBe('switching');
    expect(threeQualitySwitchPhase('edit:fast', 'view:detailed', 'view:detailed')).toBe('switching');
    expect(threeQualitySwitchPhase('view:detailed', 'view:detailed', 'view:detailed')).toBe('ready');
  });

  it('never releases enhancements from a stale core-ready key reused by a later warm cycle', () => {
    const work = 'viewing:detailed:work';
    expect(canReleaseDetailedEnhancements(work, 'editing:fast:work', 'editing:fast:work', work)).toBe(false);
    expect(canReleaseDetailedEnhancements(work, work, 'editing:fast:work', work)).toBe(true);
    expect(canReleaseDetailedEnhancements('', work, 'editing:fast:work', work)).toBe(false);
    expect(canReleaseDetailedEnhancements(work, work, work, work)).toBe(false);
  });

  it('deduplicates repeat-specific wrappers by GPU Source and uploads one source per frame', () => {
    const source = new THREE.DataTexture(new Uint8Array(16), 2, 2, THREE.RGBAFormat);
    source.wrapS = THREE.RepeatWrapping;
    source.wrapT = THREE.RepeatWrapping;
    source.minFilter = THREE.LinearMipmapLinearFilter;
    source.needsUpdate = true;
    const repeated = source.clone();
    repeated.repeat.set(7, 3);
    expect(textureUploadIdentity(repeated)).toBe(textureUploadIdentity(source));

    const root = new THREE.Group();
    root.add(
      new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: source })),
      new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ map: repeated })),
    );
    const uploads = collectUniqueTextureUploads(root);
    expect(uploads).toHaveLength(1);

    const frames: FrameRequestCallback[] = [];
    const initialized: string[] = [];
    const complete = vi.fn();
    scheduleTextureUploads(
      [uploads[0], { key: 'second-source', texture: new THREE.Texture() }],
      (request) => { initialized.push(request.key); },
      complete,
      (callback) => { frames.push(callback); return frames.length; },
      vi.fn(),
    );
    expect(initialized).toEqual([]);
    frames.shift()!(0);
    expect(initialized).toEqual([uploads[0].key]);
    expect(complete).not.toHaveBeenCalled();
    frames.shift()!(16);
    expect(initialized).toEqual([uploads[0].key, 'second-source']);
    expect(complete).toHaveBeenCalledOnce();

    root.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        (object.material as THREE.Material).dispose();
      }
    });
    source.dispose();
    repeated.dispose();
  });

  it('uses a cooperative time budget to batch cheap texture uploads without creating a long frame', () => {
    const frames: FrameRequestCallback[] = [];
    const initialized: string[] = [];
    const progress: Array<{ completed: number; frameCount: number; maximumUploadsInFrame: number }> = [];
    let clock = 0;
    const requests = Array.from({ length: 5 }, (_, index) => ({
      key: `source-${index + 1}`,
      texture: new THREE.Texture(),
    }));
    const complete = vi.fn();
    scheduleTextureUploads(
      requests,
      (request) => {
        initialized.push(request.key);
        clock += 2;
      },
      complete,
      (callback) => { frames.push(callback); return frames.length; },
      vi.fn(),
      {
        maxUploadsPerFrame: 4,
        frameBudgetMs: 5,
        now: () => clock,
        onProgress: (stats) => progress.push(stats),
      },
    );

    frames.shift()!(0);
    expect(initialized).toEqual(['source-1', 'source-2', 'source-3']);
    expect(complete).not.toHaveBeenCalled();
    frames.shift()!(16);
    expect(initialized).toEqual(['source-1', 'source-2', 'source-3', 'source-4', 'source-5']);
    expect(complete).toHaveBeenCalledOnce();
    expect(progress.at(-1)).toMatchObject({ completed: 5, frameCount: 2, maximumUploadsInFrame: 3 });
    requests.forEach(({ texture }) => texture.dispose());
  });

  it('can initialize the first budgeted upload slice without paying a scheduler turn', () => {
    const scheduled: FrameRequestCallback[] = [];
    const initialized: string[] = [];
    let clock = 0;
    const requests = Array.from({ length: 4 }, (_, index) => ({
      key: `immediate-${index + 1}`,
      texture: new THREE.Texture(),
    }));
    const complete = vi.fn();
    scheduleTextureUploads(
      requests,
      (request) => {
        initialized.push(request.key);
        clock += 2;
      },
      complete,
      (callback) => { scheduled.push(callback); return scheduled.length; },
      vi.fn(),
      {
        maxUploadsPerFrame: 4,
        frameBudgetMs: 5,
        startImmediately: true,
        now: () => clock,
      },
    );

    expect(initialized).toEqual(['immediate-1', 'immediate-2', 'immediate-3']);
    expect(scheduled).toHaveLength(1);
    scheduled.shift()!(clock);
    expect(initialized).toEqual(['immediate-1', 'immediate-2', 'immediate-3', 'immediate-4']);
    expect(complete).toHaveBeenCalledOnce();
    requests.forEach(({ texture }) => texture.dispose());
  });

  it('deduplicates shader-equivalent renderables and dispatches compile batches across input boundaries', async () => {
    const root = new THREE.Group();
    const sharedGeometry = new THREE.BoxGeometry(1, 1, 1);
    const firstMaterial = new THREE.MeshStandardMaterial({ color: '#ff0000' });
    const equivalentMaterial = new THREE.MeshStandardMaterial({ color: '#00ff00' });
    const mappedMaterial = new THREE.MeshStandardMaterial({ color: '#ffffff', normalMap: new THREE.Texture() });
    const shaderSource = {
      vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: 'void main(){gl_FragColor=vec4(1.0);}',
    };
    const firstShaderMaterial = new THREE.ShaderMaterial(shaderSource);
    const equivalentShaderMaterial = new THREE.ShaderMaterial(shaderSource);
    root.add(
      new THREE.Mesh(sharedGeometry, firstMaterial),
      new THREE.Mesh(sharedGeometry, equivalentMaterial),
      new THREE.Mesh(sharedGeometry, mappedMaterial),
      new THREE.Mesh(sharedGeometry, firstShaderMaterial),
      new THREE.Mesh(sharedGeometry, equivalentShaderMaterial),
    );
    const representatives = collectShaderCompileRepresentatives([root]);
    expect(representatives).toHaveLength(3);

    const syntheticRepresentatives = Array.from({ length: 5 }, (_, index) => ({
      key: `program-${index + 1}`,
      object: new THREE.Mesh(sharedGeometry, firstMaterial),
    }));
    const frames: FrameRequestCallback[] = [];
    const batches: string[][] = [];
    const settled = vi.fn();
    scheduleShaderCompileBatches(
      syntheticRepresentatives,
      async (batch) => { batches.push(batch.map(({ key }) => key)); },
      settled,
      (callback) => { frames.push(callback); return frames.length; },
      vi.fn(),
      { batchSize: 2 },
    );
    expect(batches).toEqual([]);
    const inputBoundaries: string[] = [];
    while (frames.length > 0) {
      frames.shift()!(0);
      inputBoundaries.push('input-can-run');
      await Promise.resolve();
    }
    await Promise.resolve();
    expect(batches).toEqual([
      ['program-1', 'program-2'],
      ['program-3', 'program-4'],
      ['program-5'],
    ]);
    expect(inputBoundaries).toHaveLength(3);
    expect(settled).toHaveBeenCalledWith(expect.objectContaining({
      cancelled: false,
      stats: expect.objectContaining({ totalBatches: 3, representativeCount: 5 }),
    }));

    const immediateFrames: FrameRequestCallback[] = [];
    const immediateBatches: string[][] = [];
    const cancelImmediate = scheduleShaderCompileBatches(
      syntheticRepresentatives,
      async (batch) => { immediateBatches.push(batch.map(({ key }) => key)); },
      vi.fn(),
      (callback) => { immediateFrames.push(callback); return immediateFrames.length; },
      vi.fn(),
      { batchSize: 2, startImmediately: true },
    );
    expect(immediateBatches).toEqual([['program-1', 'program-2']]);
    expect(immediateFrames).toHaveLength(1);
    cancelImmediate();

    sharedGeometry.dispose();
    firstMaterial.dispose();
    equivalentMaterial.dispose();
    mappedMaterial.normalMap?.dispose();
    mappedMaterial.dispose();
    firstShaderMaterial.dispose();
    equivalentShaderMaterial.dispose();
  });

  it('collapses opaque Physical permutations while retaining one true transmission family', () => {
    const root = new THREE.Group();
    const authoredMap = new THREE.DataTexture(new Uint8Array([190, 130, 90, 255]), 1, 1);
    authoredMap.needsUpdate = true;
    const firstOpaque = new THREE.MeshPhysicalMaterial({
      color: '#d8cbb9', roughness: 0.46, metalness: 0.08, clearcoat: 0.62, anisotropy: 0.5,
      map: authoredMap, envMapIntensity: 0.8,
    });
    const secondOpaque = new THREE.MeshPhysicalMaterial({
      color: '#78827f', roughness: 0.3, metalness: 0.72, clearcoat: 0.18,
    });
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#c9e2e8', roughness: 0.08, transmission: 0.82, transparent: true, opacity: 0.38,
    });
    const firstMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), firstOpaque);
    const secondMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), secondOpaque);
    const glassMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), glass);
    root.add(firstMesh, secondMesh, glassMesh);

    const stats = normalizeDetailedViewportMaterials(root);
    expect(stats).toMatchObject({
      normalizedOpaquePhysicalMaterials: 2,
      normalizedTransmissionMaterials: 1,
      uniqueMaterials: 3,
    });
    const first = firstMesh.material as THREE.MeshPhysicalMaterial;
    const second = secondMesh.material as THREE.MeshPhysicalMaterial;
    expect(first).toBe(firstOpaque);
    expect(first).toBeInstanceOf(THREE.MeshPhysicalMaterial);
    expect(first.map).toBe(authoredMap);
    expect(first.roughness).toBeCloseTo(0.46);
    expect(first.envMapIntensity).toBeCloseTo(0.8);
    expect(first.clearcoat).toBeCloseTo(0.62);
    expect(first.anisotropy).toBeCloseTo(0.5);
    expect(first.userData.viewportShaderFamily).toBe('architectural-physical-v1');
    expect(first.toneMapped).toBe(true);
    expect(first.side).toBe(THREE.DoubleSide);
    expect(second.clearcoat).toBeCloseTo(0.18);
    expect(second.anisotropy).toBeCloseTo(0.0001);
    expect(second.sheen).toBeCloseTo(0.0001);
    expect(second.userData.viewportShaderFamily).toBe('architectural-physical-v1');
    expect(second.map?.userData.viewportCanonicalShaderTexture).toBe(true);
    expect(first.roughnessMap).toBe(second.roughnessMap);
    expect(first.normalMap).toBe(second.normalMap);
    expect(first.metalnessMap).toBe(second.metalnessMap);
    expect(glassMesh.material).toBe(glass);
    expect(glass.transmission).toBeCloseTo(0.82);
    expect(glass.clearcoat).toBeCloseTo(0.32);
    expect(glass.side).toBe(THREE.DoubleSide);
    expect(glass.depthWrite).toBe(false);

    const ownedTextures = new Set<THREE.Texture>();
    [first, second].forEach((material) => {
      [material.map, material.roughnessMap, material.normalMap, material.metalnessMap]
        .forEach((texture) => { if (texture) ownedTextures.add(texture); });
    });
    ownedTextures.forEach((texture) => texture.dispose());
    disposeTree(root);
  });

  it('bounds the Golden100 detailed candidate to renderer-equivalent compile representatives', () => {
    const radialGradient = { addColorStop: vi.fn() };
    const context = {
      createRadialGradient: vi.fn(() => radialGradient),
      fillRect: vi.fn(),
      fillStyle: '' as string | CanvasGradient,
    };
    vi.stubGlobal('document', {
      createElement: vi.fn(() => ({ width: 0, height: 0, getContext: vi.fn(() => context) })),
    });
    const source = createRound12GoldenInitialLayoutSource();
    const settings = presentationSettings();
    const policy = deriveRenderingPolicy({
      intent: 'viewing',
      viewSettings: settings,
      fixtureCount: source.fixtures.length,
      requestedLod: 'detailed',
      devicePixelRatio: 1,
      deviceMemoryGb: 16,
    });
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, source.project, source.levels, source.levels[0].id,
      source.zones, source.fixtures, source.obstacles, source.walls, source.openings, [],
      DEFAULT_MATERIALS, settings, 'detailed', 8,
      () => new THREE.MeshStandardMaterial({ color: '#ffffff' }), policy, source.verticalConnections,
    );
    vi.unstubAllGlobals();
    const modelNormalization = normalizeDetailedViewportMaterials(modelRoot);
    const helperNormalization = normalizeDetailedViewportMaterials(helperRoot);
    const lighting = createLightingRig(source.project, 1024, policy);
    const atmosphere = createAtmosphereDome();
    const representatives = collectShaderCompileRepresentatives([modelRoot, helperRoot, lighting, atmosphere]);
    expect(modelNormalization.normalizedOpaquePhysicalMaterials).toBeGreaterThan(30);
    expect(helperNormalization.uniqueMaterials).toBeGreaterThanOrEqual(8);
    expect(representatives.length).toBeLessThanOrEqual(24);

    disposeLightingRigResources(lighting);
    disposeTree(lighting);
    disposeTree(atmosphere);
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('settles a cancelled in-flight compile exactly once before candidate resources may be released', async () => {
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshStandardMaterial();
    const representative = { key: 'pending-program', object: new THREE.Mesh(geometry, material) };
    const pending = deferred<void>();
    const settled = vi.fn();
    const cancel = scheduleShaderCompileBatches(
      [representative],
      () => pending.promise,
      settled,
      () => 1,
      vi.fn(),
      { startImmediately: true },
    );

    cancel();
    expect(settled).not.toHaveBeenCalled();
    pending.resolve();
    await pending.promise;
    await Promise.resolve();
    expect(settled).toHaveBeenCalledOnce();
    expect(settled).toHaveBeenCalledWith(expect.objectContaining({
      cancelled: true,
      stats: expect.objectContaining({ completedBatches: 1, dispatchedBatches: 1 }),
    }));

    geometry.dispose();
    material.dispose();
  });

  it('keeps candidate level presentation isolated and restores the live owner with a rollback frame', () => {
    const previousModel = new THREE.Group();
    const previousHelpers = new THREE.Group();
    const previousActive = levelRoot('active', 0);
    const previousInactive = levelRoot('inactive', 3);
    const previousActiveMaterial = new THREE.MeshStandardMaterial({ color: '#d4b483' });
    const previousInactiveMaterial = new THREE.MeshStandardMaterial({ color: '#557c8b' });
    const previousInactiveMesh = box('previous-inactive', previousInactiveMaterial);
    previousActive.add(box('previous-active', previousActiveMaterial));
    previousInactive.add(previousInactiveMesh);
    previousModel.add(previousActive, previousInactive);
    const previousState = createLevelPresentationState();
    applyLevelPresentation(previousModel, previousHelpers, 'active', 'ghost', previousState);
    const previousGhost = previousInactiveMesh.material;

    const candidateModel = new THREE.Group();
    const candidateHelpers = new THREE.Group();
    const candidateActive = levelRoot('active', 0);
    const candidateInactive = levelRoot('inactive', 3);
    const candidateActiveMaterial = new THREE.MeshStandardMaterial({ color: '#c9995d' });
    const candidateInactiveMaterial = new THREE.MeshStandardMaterial({ color: '#315d6a' });
    const candidateInactiveMesh = box('candidate-inactive', candidateInactiveMaterial);
    candidateActive.add(box('candidate-active', candidateActiveMaterial));
    candidateInactive.add(candidateInactiveMesh);
    candidateModel.add(candidateActive, candidateInactive);
    const candidateState = createLevelPresentationState();
    applyLevelPresentation(candidateModel, candidateHelpers, 'active', 'ghost', candidateState);

    // Building/compiling the candidate cannot unregister or restore the still-rendered scene.
    expect(previousState.roots.has(previousActive)).toBe(true);
    expect(previousState.roots.has(previousInactive)).toBe(true);
    expect(previousInactiveMesh.material).toBe(previousGhost);
    expect(candidateState.roots.has(candidateInactive)).toBe(true);
    expect(candidateInactiveMesh.material).not.toBe(candidateInactiveMaterial);

    const owner = { current: previousState };
    activateCandidateLevelPresentationState(owner, candidateState);
    expect(owner.current).toBe(candidateState);

    const invalidate = vi.fn();
    rollbackCandidateLevelPresentationState(
      owner,
      previousModel,
      previousHelpers,
      'active',
      'ghost',
      invalidate,
      candidateState,
      previousState,
    );
    expect(owner.current).toBe(previousState);
    expect(candidateState.roots.size).toBe(0);
    expect(candidateInactiveMesh.material).toBe(candidateInactiveMaterial);
    expect(previousState.roots.has(previousInactive)).toBe(true);
    expect(previousInactiveMesh.material).toBe(previousGhost);
    expect(invalidate).toHaveBeenCalledOnce();

    restoreLevelPresentation(previousState);
    disposeTree(previousModel);
    disposeTree(candidateModel);
  });

  it('commits candidate presentation ownership and tolerates a legacy HMR rollback payload', () => {
    const previousModel = new THREE.Group();
    const previousHelpers = new THREE.Group();
    const previousActive = levelRoot('active', 0);
    const previousInactive = levelRoot('inactive', 3);
    const previousMaterial = new THREE.MeshStandardMaterial({ color: '#6d7f88' });
    const previousInactiveMesh = box('previous-inactive', previousMaterial);
    previousActive.add(box('previous-active', previousMaterial));
    previousInactive.add(previousInactiveMesh);
    previousModel.add(previousActive, previousInactive);
    const previousState = createLevelPresentationState();
    applyLevelPresentation(previousModel, previousHelpers, 'active', 'ghost', previousState);
    const previousGhost = previousInactiveMesh.material as THREE.Material;
    const previousGhostDispose = vi.spyOn(previousGhost, 'dispose');

    const candidateModel = new THREE.Group();
    const candidateHelpers = new THREE.Group();
    const candidateActive = levelRoot('active', 0);
    const candidateInactive = levelRoot('inactive', 3);
    const candidateMaterial = new THREE.MeshStandardMaterial({ color: '#ad8157' });
    candidateActive.add(box('candidate-active', candidateMaterial));
    candidateInactive.add(box('candidate-inactive', candidateMaterial));
    candidateModel.add(candidateActive, candidateInactive);
    const candidateState = createLevelPresentationState();
    applyLevelPresentation(candidateModel, candidateHelpers, 'active', 'ghost', candidateState);

    const owner = { current: previousState };
    activateCandidateLevelPresentationState(owner, candidateState);
    commitCandidateLevelPresentationState(owner, candidateState, previousState);
    expect(owner.current).toBe(candidateState);
    expect(previousState.roots.size).toBe(0);
    expect(previousGhostDispose).toHaveBeenCalledOnce();

    // A transaction created before the ownership fields existed falls back to the current shared
    // registry, restores it, registers the previous roots, and still requests a responsive frame.
    const legacyState = createLevelPresentationState();
    applyLevelPresentation(candidateModel, candidateHelpers, 'active', 'ghost', legacyState);
    const legacyOwner = { current: legacyState };
    const legacyInvalidate = vi.fn();
    expect(() => rollbackCandidateLevelPresentationState(
      legacyOwner,
      previousModel,
      previousHelpers,
      'active',
      'ghost',
      legacyInvalidate,
      undefined,
      undefined,
    )).not.toThrow();
    expect(legacyOwner.current).toBe(legacyState);
    expect(legacyState.roots.has(previousInactive)).toBe(true);
    expect(legacyInvalidate).toHaveBeenCalledOnce();

    restoreLevelPresentation(candidateState);
    restoreLevelPresentation(legacyState);
    disposeTree(previousModel);
    disposeTree(candidateModel);
  });

  it('redraws the restored scene synchronously and terminates failed detailed work through fast fallback', () => {
    const previousScene = new THREE.Scene();
    const previousRoot = new THREE.Group();
    previousRoot.visible = true;
    previousScene.add(previousRoot);
    const camera = new THREE.PerspectiveCamera();
    const setRenderTarget = vi.fn();
    const render = vi.fn((scene: THREE.Scene) => {
      expect(scene).toBe(previousScene);
      expect(previousRoot.visible).toBe(true);
    });
    const renderer = {
      setRenderTarget,
      render,
      info: {
        render: { calls: 139, triangles: 49_418, lines: 438 },
        programs: Array.from({ length: 36 }, () => ({})),
      },
    } as unknown as THREE.WebGLRenderer;

    expect(renderCandidateRollbackFrame(renderer, previousScene, camera)).toEqual({
      drawCalls: 139,
      triangles: 49_418,
      lines: 438,
      programCount: 36,
    });
    expect(setRenderTarget).toHaveBeenCalledWith(null);
    expect(render).toHaveBeenCalledOnce();
    expect(candidateRollbackFallbackLod('failed', 'detailed')).toBe('fast');
    expect(candidateRollbackFallbackLod('failed', 'fast')).toBeNull();
    expect(candidateRollbackFallbackLod('cancelled', 'detailed')).toBeNull();
  });

  it('commits a retained fallback scene under the reachable fast key and releases busy state', () => {
    const canvas = {
      dataset: { qualityFallback: 'software-webgl-fast' },
    } as unknown as Pick<HTMLCanvasElement, 'dataset'>;
    const setCoreSceneReadyKey = vi.fn();
    const setEnhancedQualityStateKey = vi.fn();
    const setCommittedQualityStateKey = vi.fn();
    const invalidate = vi.fn();
    const key = 'viewing:fast:work';

    commitRetainedQualityScene(canvas, key, 'fast', {
      setCoreSceneReadyKey,
      setEnhancedQualityStateKey,
      setCommittedQualityStateKey,
      invalidate,
    });

    expect(canvas.dataset).toMatchObject({
      qualityFallback: 'software-webgl-fast',
      qualityStage: 'fast',
      qualityBuildStage: 'fallback-rendered',
      renderedQualityKey: key,
    });
    expect(setCoreSceneReadyKey).toHaveBeenCalledWith('');
    expect(setEnhancedQualityStateKey).toHaveBeenCalledWith(key);
    expect(setCommittedQualityStateKey).toHaveBeenCalledWith(key);
    expect(invalidate).toHaveBeenCalledOnce();
    expect(threeQualitySwitchPhase(key, key, key)).toBe('ready');
  });

  it('distinguishes an empty first-mount rollback root from a proven renderable baseline', () => {
    const empty = new THREE.Group();
    empty.add(new THREE.Group());
    expect(hasRenderableModelContent(empty)).toBe(false);

    const baseline = new THREE.Group();
    const geometry = new THREE.BoxGeometry(1, 1, 1);
    const material = new THREE.MeshBasicMaterial();
    baseline.add(new THREE.Mesh(geometry, material));
    expect(hasRenderableModelContent(baseline)).toBe(true);

    geometry.dispose();
    material.dispose();
  });

  it('falls back only for positively identified software WebGL renderers and records the reason', () => {
    expect(classifyWebglRendererName(
      'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)))',
    )).toMatchObject({ classification: 'software', reason: 'software-token:swiftshader' });
    expect(classifyWebglRendererName('Mesa/X.org llvmpipe (LLVM 18.1.8, 256 bits)')).toMatchObject({
      classification: 'software',
      reason: 'software-token:llvmpipe',
    });
    expect(classifyWebglRendererName('ANGLE (NVIDIA GeForce RTX 4080 Direct3D11)')).toMatchObject({
      classification: 'hardware',
      reason: 'hardware-token:nvidia',
    });
    expect(classifyWebglRendererName('WebKit WebGL')).toMatchObject({
      classification: 'unknown',
      reason: 'renderer-name-unrecognized',
    });
    expect(classifyWebglRendererName(undefined)).toMatchObject({
      classification: 'unknown',
      reason: 'renderer-name-unavailable',
    });

    const context = {
      RENDERER: 0x1f01,
      getExtension: vi.fn().mockReturnValue({ UNMASKED_RENDERER_WEBGL: 0x9246 }),
      getParameter: vi.fn().mockReturnValue('ANGLE (Google, Vulkan SwiftShader Device)'),
    };
    const renderer = { getContext: vi.fn().mockReturnValue(context) } as unknown as THREE.WebGLRenderer;
    expect(inspectWebglRenderer(renderer)).toMatchObject({
      classification: 'software',
      reason: 'unmasked-renderer:software-token:swiftshader',
    });
  });

  it('compiles the exact candidate hierarchy against its own target scene', async () => {
    const candidateScene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    const compile = vi.fn().mockReturnValue(new Set());
    const renderer = { compile, extensions: { get: () => ({}) }, getContext: () => ({ isContextLost: () => false }) } as unknown as THREE.WebGLRenderer;

    await compileExactCandidateScene(renderer, candidateScene, camera);

    expect(compile).toHaveBeenCalledOnce();
    expect(compile).toHaveBeenCalledWith(candidateScene, camera, candidateScene);
  });

  it('keeps candidate lighting, environment and fog isolated from the rendered scene until commit', () => {
    const live = new THREE.Scene();
    const liveEnvironment = new THREE.Texture();
    const candidateEnvironment = new THREE.Texture();
    const fog = new THREE.FogExp2('#dbe4e8', 0.01);
    const liveLighting = new THREE.Group();
    liveLighting.name = 'Live_Lighting';
    liveLighting.add(new THREE.HemisphereLight('#ffffff', '#333333', 0.5));
    live.environment = liveEnvironment;
    live.environmentIntensity = 0.4;
    live.fog = fog;
    live.add(liveLighting);

    const candidateModel = new THREE.Group();
    const candidateHelpers = new THREE.Group();
    const candidateLighting = new THREE.Group();
    const candidateAtmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(4, 8, 4),
      new THREE.MeshBasicMaterial({ color: '#eef5f7', side: THREE.BackSide }),
    );
    candidateLighting.add(new THREE.DirectionalLight('#ffffff', 2));

    const target = createCandidateCompilationScene(
      live,
      candidateModel,
      candidateHelpers,
      candidateLighting,
      candidateAtmosphere,
      candidateEnvironment,
      0.72,
    );

    expect(live.environment).toBe(liveEnvironment);
    expect(live.environmentIntensity).toBe(0.4);
    expect(live.children).toEqual([liveLighting]);
    expect(target.environment).toBe(candidateEnvironment);
    expect(target.environmentIntensity).toBe(0.72);
    expect(target.fog).toBe(fog);
    expect(candidateModel.parent).toBe(target);
    expect(candidateHelpers.parent).toBe(target);
    expect(candidateLighting.parent).toBe(target);
    expect(candidateAtmosphere.parent).toBe(target);
    expect(target.getObjectByName('Live_Lighting')).toBeUndefined();

    target.clear();
    candidateAtmosphere.geometry.dispose();
    (candidateAtmosphere.material as THREE.Material).dispose();
    liveEnvironment.dispose();
    candidateEnvironment.dispose();
  });

  it('atomically swaps and rolls back scene resources, tolerating a pre-update HMR payload', () => {
    const scene = new THREE.Scene();
    const previousLighting = new THREE.Group();
    const candidateLighting = new THREE.Group();
    const previousAtmosphere = new THREE.Mesh(new THREE.SphereGeometry(), new THREE.MeshBasicMaterial());
    const candidateAtmosphere = new THREE.Mesh(new THREE.SphereGeometry(), new THREE.MeshBasicMaterial());
    scene.add(previousLighting, previousAtmosphere);

    swapViewportSceneResourceRoots(
      scene,
      previousLighting,
      candidateLighting,
      previousAtmosphere,
      candidateAtmosphere,
    );
    expect(previousLighting.parent).toBeNull();
    expect(previousAtmosphere.parent).toBeNull();
    expect(candidateLighting.parent).toBe(scene);
    expect(candidateAtmosphere.parent).toBe(scene);

    swapViewportSceneResourceRoots(
      scene,
      candidateLighting,
      previousLighting,
      candidateAtmosphere,
      previousAtmosphere,
    );
    expect(previousLighting.parent).toBe(scene);
    expect(previousAtmosphere.parent).toBe(scene);
    expect(candidateLighting.parent).toBeNull();
    expect(candidateAtmosphere.parent).toBeNull();
    expect(() => swapViewportSceneResourceRoots(scene, undefined, undefined, undefined, undefined)).not.toThrow();

    previousAtmosphere.geometry.dispose();
    (previousAtmosphere.material as THREE.Material).dispose();
    candidateAtmosphere.geometry.dispose();
    (candidateAtmosphere.material as THREE.Material).dispose();
  });

  it('fails closed when the proof frame changes or lacks the prepared shader program count', () => {
    expect(candidateProgramPreparationAudit(72, 72)).toEqual({ measured: true, valid: true, delta: 0 });
    expect(candidateProgramPreparationAudit(72, 73)).toEqual({ measured: true, valid: false, delta: 1 });
    expect(candidateProgramPreparationAudit(73, 72)).toEqual({ measured: true, valid: false, delta: -1 });
    expect(candidateProgramPreparationAudit(undefined, 72)).toEqual({ measured: false, valid: false, delta: null });
    expect(candidateProgramPreparationAudit(Number.NaN, 72)).toEqual({ measured: false, valid: false, delta: null });
    expect(candidateProgramPreparationAudit(72, undefined)).toEqual({ measured: false, valid: false, delta: null });
    expect(candidateProgramPreparationAudit(72, Number.NaN)).toEqual({ measured: false, valid: false, delta: null });
    expect(candidateProgramPreparationAudit(0, -1)).toEqual({ measured: false, valid: false, delta: null });
  });

  it('bounds lazy live-scene program growth and requires two consecutive stable frames', () => {
    expect(candidateProgramStabilizationDecision(
      candidateProgramPreparationAudit(36, 41),
      0,
      2,
      120,
    )).toEqual({ action: 'settle', nextStableFrames: 0 });
    expect(candidateProgramStabilizationDecision(
      candidateProgramPreparationAudit(41, 41),
      0,
      3,
      150,
    )).toEqual({ action: 'settle', nextStableFrames: 1 });
    expect(candidateProgramStabilizationDecision(
      candidateProgramPreparationAudit(41, 41),
      1,
      4,
      180,
    )).toEqual({ action: 'pass', nextStableFrames: 2 });
    expect(candidateProgramStabilizationDecision(
      candidateProgramPreparationAudit(41, 42),
      0,
      6,
      200,
    )).toEqual({ action: 'fail', nextStableFrames: 0 });
    expect(candidateProgramStabilizationDecision(
      candidateProgramPreparationAudit(undefined, 41),
      0,
      2,
      100,
    )).toEqual({ action: 'fail', nextStableFrames: 0 });
  });

  it('builds a deterministic CPU-only enhancement prewarm plan for hero Presentation maps', () => {
    const policy = deriveRenderingPolicy({
      intent: 'viewing',
      viewSettings: presentationSettings(),
      fixtureCount: 12,
      requestedLod: 'detailed',
      devicePixelRatio: 2,
      deviceMemoryGb: 8,
    });
    expect(presentationEnhancementPrewarmTasks(policy, 'terrazzo')).toHaveLength(8);
    expect(presentationEnhancementPrewarmTasks(deriveProgressiveDetailedCorePolicy(policy), 'terrazzo')).toHaveLength(0);
    expect(presentationEnhancementPrewarmTasks(deriveRenderingPolicy({
      intent: 'viewing',
      viewSettings: { ...presentationSettings(), template: 'work' },
      fixtureCount: 12,
      requestedLod: 'detailed',
    }), 'terrazzo')).toHaveLength(0);
  });

  it('renders a zero-map detailed core before the denser enhanced material tier', () => {
    const project = { ...createDefaultProject('restaurant'), floorFinish: 'terrazzo' as const };
    const full = deriveRenderingPolicy({
      intent: 'viewing',
      viewSettings: presentationSettings(),
      fixtureCount: 12,
      requestedLod: 'detailed',
      devicePixelRatio: 2,
      deviceMemoryGb: 16,
    });
    const core = deriveProgressiveDetailedCorePolicy(full);
    const constrained = deriveRenderingPolicy({
      intent: 'viewing',
      viewSettings: presentationSettings(),
      fixtureCount: 12,
      requestedLod: 'detailed',
      deviceMemoryGb: 4,
    });
    const floorFactory = vi.fn(() => new THREE.MeshStandardMaterial({ color: '#ffffff' }));
    const coreFloor = createViewportFloorMaterial(project, 8, floorFactory, core);

    expect(renderedQualityStageForPolicy(core, true)).toBe('detailed-core');
    expect(renderedQualityStageForPolicy(full, false)).toBe('detailed-enhanced');
    expect(renderedQualityStageForPolicy(full, false, true)).toBe('detailed-final');
    expect(shouldBuildDetailedSceneInSinglePass(full)).toBe(true);
    expect(shouldBuildDetailedSceneInSinglePass(core)).toBe(false);
    expect(shouldBuildDetailedSceneInSinglePass(constrained)).toBe(false);
    expect(architecturalShapeSegmentsForPolicy(core, core.renderLod)).toBe(3);
    expect(architecturalShapeSegmentsForPolicy(full, full.renderLod)).toBe(4);
    expect(floorFactory).not.toHaveBeenCalled();
    expect(coreFloor.map).toBeNull();
    expect(coreFloor.roughnessMap).toBeNull();
    expect(coreFloor.normalMap).toBeNull();
    expect(coreFloor.userData.renderingPolicyPbr).toBe('off');
    expect(coreFloor.userData.architecturalMacroResponseProfile).toBeUndefined();
    coreFloor.dispose();
  });

  it('retains PMREM resources for warm desktop toggles but releases them under the low-memory cap', () => {
    const normal = deriveRenderingPolicy({
      intent: 'viewing', viewSettings: presentationSettings(), fixtureCount: 12, requestedLod: 'detailed', deviceMemoryGb: 16,
    });
    const constrained = deriveRenderingPolicy({
      intent: 'viewing', viewSettings: presentationSettings(), fixtureCount: 12, requestedLod: 'detailed', deviceMemoryGb: 2,
    });
    expect(shouldRetainViewportEnvironmentResources(normal)).toBe(true);
    expect(shouldRetainViewportEnvironmentResources(constrained)).toBe(false);
  });

  it.each(['work', 'coordination'] as const)('keeps %s detailed views source-truth-only', (template) => {
    const project = createDefaultProject('restaurant');
    const level: Level = { id: 'active', name: 'Ground', elevation: 0, height: project.ceilingHeight, locked: false };
    const dining: Zone = {
      id: 'truth-dining', name: 'Dining', kind: 'dining', levelId: 'active', x: 1, y: 2, width: 5, depth: 4,
      color: '#e7a977', locked: false, required: true, notes: '',
    };
    const fixture = { ...createFixture('table4', 2.5, 3, 'active'), id: `truth-table-${template}` };
    const settings = { ...presentationSettings(), template };
    const policy = deriveRenderingPolicy({
      intent: 'viewing', viewSettings: settings, fixtureCount: 1, requestedLod: 'detailed', deviceMemoryGb: 16,
    });
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, [level], 'active', [dining], [fixture], [], [], [], [],
      DEFAULT_MATERIALS, policy.effectiveViewSettings, policy.renderLod, 8,
      () => new THREE.MeshStandardMaterial({ color: '#ffffff' }), policy,
    );

    let authoredFixture: THREE.Object3D | undefined;
    modelRoot.traverse((object) => {
      if (object.userData.fixtureId === fixture.id) authoredFixture = object;
    });
    expect(authoredFixture).toBeInstanceOf(THREE.Group);
    expect(modelRoot.getObjectByName('Architectural_VisualDetails')).toBeUndefined();
    expect(modelRoot.getObjectByName('Fixture_VisualizationStaging_Tableware')).toBeUndefined();
    expect(policy.features.importedModels).toBe(true);
    expect(policy.features.decorativeDetails).toBe(false);
    const boundaryDecals: THREE.Mesh[] = [];
    modelRoot.traverse((object) => {
      if (object instanceof THREE.Mesh && object.userData.floorBoundaryDecal) boundaryDecals.push(object);
    });
    expect(boundaryDecals.length).toBeGreaterThanOrEqual(4);
    boundaryDecals.forEach((decal) => {
      decal.geometry.computeBoundingBox();
      const size = decal.geometry.boundingBox!.getSize(new THREE.Vector3());
      const material = decal.material as THREE.MeshBasicMaterial;
      expect(size.y).toBeLessThanOrEqual(0.0021);
      expect(Math.min(size.x, size.z)).toBeLessThanOrEqual(0.025);
      expect(material.opacity).toBeLessThanOrEqual(0.2);
      expect(material.depthWrite).toBe(false);
      expect(decal.castShadow).toBe(false);
    });
    const facadeBatches: THREE.InstancedMesh[] = [];
    modelRoot.traverse((object) => {
      if (object instanceof THREE.InstancedMesh && object.userData.facadeAssemblyBatch === true) {
        facadeBatches.push(object);
      }
    });
    expect(facadeBatches.length).toBeGreaterThan(0);
    facadeBatches.forEach((batch) => {
      const instanceMetadata = batch.userData.facadeAssemblyInstanceMetadata as Array<Record<string, unknown>>;
      expect(batch.userData.facadeAssemblyBatchVersion).toBe('material-elevation-instancing-v1');
      expect(batch.userData.sourceGeometryUnit).toBe('mm');
      expect(instanceMetadata).toHaveLength(batch.count);
      expect(batch.userData.facadeAssemblyElementIds).toEqual(
        instanceMetadata.map((metadata) => metadata.facadeAssemblyElementId),
      );
      const matrix = new THREE.Matrix4();
      const scale = new THREE.Vector3();
      batch.getMatrixAt(0, matrix);
      matrix.decompose(new THREE.Vector3(), new THREE.Quaternion(), scale);
      const first = instanceMetadata[0];
      const rect = first.facadeAssemblyRectMm as FacadeSceneRectMm3D;
      expect(scale.x).toBeCloseTo(rect.widthMm / 1_000, 5);
      expect(scale.y).toBeCloseTo(rect.heightMm / 1_000, 5);
      expect(scale.z).toBeCloseTo((first.facadePhysicalDepthMm as number) / 1_000, 5);
      if (batch.userData.facadeMaterialLayer === 'glass') {
        expect(batch.castShadow).toBe(false);
        expect(batch.renderOrder).toBe(4);
        expect(batch.userData.transmissionShadowMode).toBe('clear-aperture');
        const material = batch.material as THREE.MeshPhysicalMaterial;
        expect(material.transmission).toBe(0);
        expect(material.forceSinglePass).toBe(true);
        expect(material.userData).toEqual(expect.objectContaining({
          viewportGlassModel: 'single-pass-thin-surface-v1',
          viewportAuthoredTransmission: expect.any(Number),
          artifactTransmissionPreserved: true,
        }));
      }
    });
    const facadeGeometryBatches: THREE.Mesh[] = [];
    modelRoot.traverse((object) => {
      if (object instanceof THREE.Mesh && object.userData.facadeGeometryBatch === true) {
        facadeGeometryBatches.push(object);
      }
    });
    expect(facadeGeometryBatches.length).toBeGreaterThan(0);
    facadeGeometryBatches.forEach((batch) => {
      const sourceMetadata = batch.userData.facadeGeometrySourcePartMetadata as Array<Record<string, unknown>>;
      expect(batch.userData.facadeGeometryBatchVersion).toBe('material-local-merge-v1');
      expect(sourceMetadata).toHaveLength(batch.userData.facadeGeometrySourcePartCount as number);
      expect(sourceMetadata.every((metadata) => metadata.facadeDesign === true)).toBe(true);
      expect(sourceMetadata.some((metadata) => typeof metadata.facadeElementId === 'string'
        || typeof metadata.facadeSignageElementId === 'string')).toBe(true);
    });
    const shellBatches: THREE.InstancedMesh[] = [];
    const sectionTraceSources = new Set<string>();
    modelRoot.traverse((object) => {
      if (object instanceof THREE.InstancedMesh && object.userData.facadeShellCellBatch === true) {
        shellBatches.push(object);
      }
      if (typeof object.userData.cutawaySourceUuid === 'string') {
        sectionTraceSources.add(object.userData.cutawaySourceUuid);
      }
    });
    expect(shellBatches.length).toBeGreaterThan(0);
    shellBatches.forEach((batch) => {
      const metadata = batch.userData.viewportBoxInstanceMetadata as Array<Record<string, unknown>>;
      expect(batch.userData.viewportBoxBatchVersion).toBe('static-box-instancing-v1');
      expect(metadata).toHaveLength(batch.count);
      expect(batch.userData.sourceGeometryUnit).toBe('mm');
      if (batch.userData.shellCutaway === true && batch.name.startsWith('Shell_Wall_')) {
        expect(sectionTraceSources.has(batch.uuid)).toBe(true);
      }
    });
    const fixtureGeometryBatches: THREE.Mesh[] = [];
    modelRoot.traverse((object) => {
      if (object instanceof THREE.Mesh && object.userData.fixtureGeometryBatch === true) {
        fixtureGeometryBatches.push(object);
      }
    });
    expect(fixtureGeometryBatches.length).toBeGreaterThan(0);
    fixtureGeometryBatches.forEach((batch) => {
      expect(batch.userData.fixtureGeometryBatchVersion).toBe('material-local-merge-v1');
      expect(batch.userData.fixtureGeometrySourcePartCount).toBeGreaterThanOrEqual(2);
      expect(batch.userData.fixtureGeometrySourcePartNames).toHaveLength(
        batch.userData.fixtureGeometrySourcePartCount as number,
      );
    });
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('constructs the edit scene without presentation-only factories or GPU-heavy resources', () => {
    const project = { ...createDefaultProject('restaurant'), floorFinish: 'terrazzo' as const };
    const settings = presentationSettings();
    const policy = deriveRenderingPolicy({
      intent: 'editing',
      viewSettings: settings,
      fixtureCount: 1,
      requestedLod: 'detailed',
      devicePixelRatio: 2.5,
      deviceMemoryGb: 16,
    });
    expect(policy.renderLod).toBe('fast');
    expect(policy.pixelRatio).toBe(1);
    expect(policy.effectiveViewSettings.showShadows).toBe(false);

    const floorFactory = vi.fn(() => new THREE.MeshStandardMaterial({ color: '#ffffff' }));
    const level: Level = { id: 'active', name: 'Ground', elevation: 0, height: project.ceilingHeight, locked: false };
    const fixture = { ...createFixture('table4', 2, 2, 'active'), id: 'edit-table' };
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, [level], 'active', [], [fixture], [], [], [], [],
      DEFAULT_MATERIALS, policy.effectiveViewSettings, policy.renderLod, 8, floorFactory, policy,
    );

    expect(floorFactory).not.toHaveBeenCalled();
    const tableProxy=modelRoot.getObjectByName('Fixture_FastBatch_Bodies_table4') as THREE.InstancedMesh;
    expect(tableProxy).toBeInstanceOf(THREE.InstancedMesh);
    expect(tableProxy.userData.fastDiningSeatCount).toBe(4);
    expect(modelRoot.getObjectByName('Architectural_VisualDetails')).toBeUndefined();
    let contactShadowCount = 0;
    let localLightCount = 0;
    let textureCount = 0;
    modelRoot.traverse((object) => {
      if (object.userData.softContactShadow) contactShadowCount += 1;
      if (object instanceof THREE.PointLight || object instanceof THREE.SpotLight || object instanceof THREE.RectAreaLight) localLightCount += 1;
      if (!(object instanceof THREE.Mesh || object instanceof THREE.InstancedMesh)) return;
      const assigned = Array.isArray(object.material) ? object.material : [object.material];
      assigned.forEach((material) => {
        const mapped = material as THREE.MeshStandardMaterial;
        [mapped.map, mapped.roughnessMap, mapped.normalMap, mapped.metalnessMap].forEach((texture) => {
          if (texture) textureCount += 1;
        });
      });
    });
    expect(contactShadowCount).toBe(0);
    expect(localLightCount).toBe(0);
    expect(textureCount).toBe(0);

    const environmentFactory = vi.fn(() => ({ texture: new THREE.Texture(), dispose: vi.fn() }));
    expect(createViewportEnvironmentResources(policy, {} as THREE.WebGLRenderer, environmentFactory)).toBeNull();
    expect(environmentFactory).not.toHaveBeenCalled();

    const lighting = createLightingRig(project, 4096, policy);
    expect(lighting.children.filter((object) => object instanceof THREE.RectAreaLight)).toHaveLength(0);
    const sun = lighting.getObjectByName('Lighting_Sun') as THREE.DirectionalLight;
    expect(sun.castShadow).toBe(false);
    expect(sun.shadow.map).toBeNull();
    expect(sun.shadow.mapSize.toArray()).toEqual([1, 1]);
    disposeLightingRigResources(lighting);
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('creates hero PBR, environment, practical lights and contacts only for detailed viewing', () => {
    const project = { ...createDefaultProject('restaurant'), floorFinish: 'terrazzo' as const };
    const settings = presentationSettings();
    const policy = deriveRenderingPolicy({
      intent: 'viewing',
      viewSettings: settings,
      fixtureCount: 2,
      requestedLod: 'detailed',
      devicePixelRatio: 2,
      deviceMemoryGb: 8,
    });
    expect(policy.renderLod).toBe('detailed');
    expect(policy.features.pbr).toBe('full');
    expect(policy.features.contactShadows).toBe(true);
    expect(policy.features.localLighting).toBe('full');

    const legacyFloorFactory = vi.fn(() => new THREE.MeshStandardMaterial({ color: '#ffffff' }));
    const floor = createViewportFloorMaterial(project, 8, legacyFloorFactory, policy);
    expect(legacyFloorFactory).not.toHaveBeenCalled();
    expect(floor).toBeInstanceOf(THREE.MeshPhysicalMaterial);
    expect(floor.map).toBeInstanceOf(THREE.DataTexture);
    expect(floor.roughnessMap).toBeInstanceOf(THREE.DataTexture);
    expect(floor.normalMap).toBeInstanceOf(THREE.DataTexture);
    expect(floor.metalnessMap).toBeInstanceOf(THREE.DataTexture);
    expect(floor.userData.heroFloorProfile).toBe('terrazzo');
    expect(floor.userData.architecturalMacroResponseProfile).toBe('floor-mineral');
    expect(floor.userData.architecturalMacroResponseTextureCost).toBe(0);
    expect((floor.map!.image as { width: number }).width).toBe(256);
    expect(floor.map!.repeat.x).toBeCloseTo(project.frontage / 1.2);
    expect(floor.map!.repeat.y).toBeCloseTo(project.depth / 1.2);

    const environmentTexture = new THREE.Texture();
    const disposeEnvironment = vi.fn(() => environmentTexture.dispose());
    const environmentFactory = vi.fn(() => ({ texture: environmentTexture, dispose: disposeEnvironment }));
    const environment = createViewportEnvironmentResources(policy, {} as THREE.WebGLRenderer, environmentFactory);
    expect(environmentFactory).toHaveBeenCalledOnce();
    expect(environment?.texture).toBe(environmentTexture);
    environment?.dispose();
    environment?.dispose();
    expect(disposeEnvironment).toHaveBeenCalledOnce();

    const lighting = createLightingRig(project, 4096, policy);
    expect(lighting.children.filter((object) => object instanceof THREE.RectAreaLight)).toHaveLength(0);
    const sun = lighting.getObjectByName('Lighting_Sun') as THREE.DirectionalLight;
    expect(sun.castShadow).toBe(true);
    expect(sun.shadow.mapSize.x).toBeGreaterThanOrEqual(1024);
    expect(sun.shadow.mapSize.x).toBeLessThanOrEqual(policy.budgets.shadowMapSize);
    expect(sun.shadow.mapSize.y).toBe(sun.shadow.mapSize.x);

    const level: Level = { id: 'active', name: 'Ground', elevation: 0, height: project.ceilingHeight, locked: false };
    const dining: Zone = {
      id: 'dining', name: 'Dining', kind: 'dining', levelId: 'active', x: 1, y: 2, width: 5.5, depth: 4,
      color: '#e7a977', locked: false, required: true, notes: '',
    };
    const fixture = { ...createFixture('table4', 2.5, 3, 'active'), id: 'view-table', placementMode: 'floor' as const };
    const matchingFixture = { ...createFixture('table4', 5.5, 3, 'active'), id: 'view-table-matching', placementMode: 'floor' as const };
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, [level], 'active', [dining], [fixture, matchingFixture], [], [], [], [],
      DEFAULT_MATERIALS, policy.effectiveViewSettings, policy.renderLod, 8, legacyFloorFactory, policy,
    );
    const details = modelRoot.getObjectByName('Architectural_VisualDetails') as THREE.Group;
    expect(details).toBeInstanceOf(THREE.Group);
    expect(details.children.some((object) => object instanceof THREE.PointLight && object.userData.localGradientKey === true)).toBe(true);
    expect(details.children.some((object) => object instanceof THREE.SpotLight)).toBe(false);
    expect(details.children.some((object) => object instanceof THREE.PointLight)).toBe(true);
    let contactShadowDrawObjectCount = 0;
    let contactShadowCount = 0;
    modelRoot.traverse((object) => {
      if (!object.userData.softContactShadow) return;
      contactShadowDrawObjectCount += 1;
      contactShadowCount += Number(object.userData.fixtureContactShadowSourceCount ?? 1);
    });
    expect(contactShadowCount).toBeGreaterThan(0);
    expect(contactShadowCount).toBeLessThanOrEqual(policy.budgets.maxContactShadowInstances);
    expect(contactShadowCount).toBe(8);
    expect(contactShadowDrawObjectCount).toBeLessThan(contactShadowCount);

    const fixtureRoot = (fixtureId: string) => {
      let match: THREE.Object3D | undefined;
      modelRoot.traverse((object) => { if (object.userData.fixtureId === fixtureId) match = object; });
      return match!;
    };
    const profileMap = (root: THREE.Object3D, profile: string): THREE.Texture | null => {
      let match: THREE.Texture | null = null;
      root.traverse((object) => {
        if (match || !(object instanceof THREE.Mesh)) return;
        const assigned = Array.isArray(object.material) ? object.material : [object.material];
        const material = assigned.find((candidate) => candidate.userData.architecturalMicroSurface === profile) as THREE.MeshStandardMaterial | undefined;
        if (material?.map) match = material.map;
      });
      return match;
    };
    const firstTimberMap = profileMap(fixtureRoot('view-table'), 'timber');
    expect(firstTimberMap).toBe(profileMap(fixtureRoot('view-table-matching'), 'timber'));
    expect(firstTimberMap?.anisotropy).toBe(8);
    const wall = modelRoot.getObjectByName('Wall_Back') as THREE.Mesh;
    const wallMaterial = wall.material as THREE.MeshStandardMaterial;
    expect(wallMaterial.map?.anisotropy).toBe(8);
    expect(wallMaterial.roughnessMap?.anisotropy).toBe(8);
    expect(wallMaterial.normalMap?.anisotropy).toBe(8);

    const ownedTextures = new Set<THREE.Texture>();
    modelRoot.traverse((object) => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.InstancedMesh)) return;
      const assigned = Array.isArray(object.material) ? object.material : [object.material];
      assigned.forEach((material) => Object.values(material).forEach((value) => {
        if (value instanceof THREE.Texture) ownedTextures.add(value);
      }));
    });
    [floor.map, floor.roughnessMap, floor.normalMap, floor.metalnessMap].forEach((texture) => texture?.dispose());
    floor.dispose();
    ownedTextures.forEach((texture) => texture.dispose());
    disposeLightingRigResources(lighting);
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('ships a prefiltered directional CubeUV environment without a runtime PMREM pass', () => {
    const texture = createArchitecturalEnvironmentTexture();
    expect(texture).toBeInstanceOf(THREE.DataTexture);
    expect(texture.mapping).toBe(THREE.CubeUVReflectionMapping);
    expect(texture.colorSpace).toBe(THREE.LinearSRGBColorSpace);
    expect(texture.generateMipmaps).toBe(false);
    expect(texture.userData.architecturalPrefilteredEnvironment).toBe(true);
    expect(texture.userData.faceSize).toBe(16);
    expect(texture.userData.filterLevels).toBe(7);
    expect(texture.image.width).toBe(336);
    expect(texture.image.height).toBe(64);
    const pixels = texture.image.data as Uint8Array;
    expect(new Set(pixels.filter((_value, index) => index % 4 !== 3)).size).toBeGreaterThan(48);
    texture.dispose();
  });

  it('honors the 128px architectural PBR budget on very-low-memory viewers', () => {
    const project = { ...createDefaultProject('restaurant'), floorFinish: 'terrazzo' as const };
    const policy = deriveRenderingPolicy({
      intent: 'viewing',
      viewSettings: presentationSettings(),
      fixtureCount: 1,
      requestedLod: 'detailed',
      devicePixelRatio: 2,
      deviceMemoryGb: 2,
    });
    expect(policy.budgets.pbrTextureSize).toBe(128);

    const level: Level = { id: 'active', name: 'Ground', elevation: 0, height: project.ceilingHeight, locked: false };
    const fixture = { ...createFixture('table4', 2.5, 3, 'active'), id: 'low-memory-table', placementMode: 'floor' as const };
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, [level], 'active', [], [fixture], [], [], [], [],
      DEFAULT_MATERIALS, policy.effectiveViewSettings, policy.renderLod, 2,
      () => new THREE.MeshStandardMaterial({ color: '#ffffff' }), policy,
    );

    const textureResolutions = new Set<number>();
    modelRoot.traverse((object) => {
      if (!(object instanceof THREE.Mesh || object instanceof THREE.InstancedMesh)) return;
      const assigned = Array.isArray(object.material) ? object.material : [object.material];
      assigned.forEach((material) => {
        const resolution = material.userData.architecturalTextureResolution;
        if (typeof material.userData.architecturalMicroSurface === 'string' && typeof resolution === 'number') {
          textureResolutions.add(resolution);
        }
      });
    });
    expect([...textureResolutions]).toEqual([128]);
    const shellFloor = modelRoot.getObjectByName('Shell_Floor') as THREE.Mesh;
    const shellFloorMaterial = shellFloor.material as THREE.MeshStandardMaterial;
    expect((shellFloorMaterial.map!.image as { width: number }).width).toBe(policy.budgets.floorPbrTextureSize);
    expect(shellFloorMaterial.userData.architecturalTextureResolution).toBe(policy.budgets.floorPbrTextureSize);
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('does not duplicate generated rectangular room walls with legacy zone partitions', () => {
    const project = createDefaultProject('restaurant');
    const level: Level = { id: 'active', name: 'Ground', elevation: 0, height: project.ceilingHeight, locked: false };
    const room: Zone = {
      id: 'generated-room', name: 'Generated room', kind: 'restroom', levelId: 'active',
      x: 0, y: 0, width: 2.4, depth: 2.1, color: '#88aaa2', locked: false, required: true, notes: '',
    };
    const bottom = { ...createWall(project, { x: 0, y: 2.1 }, { x: 2.4, y: 2.1 }, 'active'), id: 'za-wall-bottom' };
    const right = { ...createWall(project, { x: 2.4, y: 0 }, { x: 2.4, y: 2.1 }, 'active'), id: 'za-wall-right' };
    expect(zoneUsesGeneratedWallArchitecture(room, [bottom, right], project)).toBe(true);
    expect(zoneUsesGeneratedWallArchitecture(room, [bottom], project)).toBe(false);
    expect(zoneUsesGeneratedWallArchitecture(room, [
      { ...bottom, id: 'manual-bottom' },
      { ...right, id: 'manual-right' },
    ], project)).toBe(false);
    expect(zoneUsesGeneratedWallArchitecture({ ...room, polygon: [{ x: 0, y: 0 }, { x: 2.4, y: 0 }, { x: 2.2, y: 2.1 }] }, [bottom, right], project)).toBe(false);

    const policy = deriveRenderingPolicy({
      intent: 'editing',
      viewSettings: presentationSettings(),
      fixtureCount: 0,
      requestedLod: 'detailed',
      devicePixelRatio: 2,
      deviceMemoryGb: 8,
    });
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, [level], 'active', [room], [], [], [bottom, right], [], [],
      DEFAULT_MATERIALS, policy.effectiveViewSettings, policy.renderLod, 1,
      () => new THREE.MeshStandardMaterial(), policy,
    );
    const legacyPartitions: THREE.Object3D[] = [];
    modelRoot.traverse((object) => {
      if (object.name.includes('Partition') || object.name.includes('DoorAssembly')) legacyPartitions.push(object);
    });
    expect(legacyPartitions).toHaveLength(0);
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('hides enclosed inferred walls when walls are disabled while retaining spaces and open-zone boundaries', () => {
    const project=createDefaultProject('restaurant');
    const level:Level={id:'active',name:'Ground',elevation:0,height:project.ceilingHeight,locked:false};
    const rectangle:Zone={id:'rect',name:'ClosedRect',kind:'kitchen',levelId:'active',x:1,y:1,width:2,depth:2,color:'#88aaa2',locked:false,required:true,notes:''};
    const polygon:Zone={...rectangle,id:'poly',name:'ClosedPoly',x:4,polygon:[{x:4,y:1},{x:6,y:1},{x:6,y:3},{x:4,y:3}]};
    const open:Zone={...polygon,id:'open',name:'OpenPoly',kind:'dining',x:7,polygon:[{x:7,y:1},{x:9,y:1},{x:9,y:3},{x:7,y:3}]};
    const openRect:Zone={...rectangle,id:'openRect',name:'OpenRect',kind:'dining',x:1,y:4};
    const base=presentationSettings();
    for(const walls of [false,true]){
      const policy=deriveRenderingPolicy({intent:'editing',viewSettings:{...base,template:'work',layers:{...base.layers,walls,spaces:true}},fixtureCount:0,requestedLod:'fast'});
      const model=new THREE.Group(),helper=new THREE.Group();
      buildStackedStoreModel(model,helper,project,[level],'active',[rectangle,polygon,open,openRect],[],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,policy.renderLod,1,()=>new THREE.MeshStandardMaterial(),policy);
      expect(Boolean(model.getObjectByName('ClosedRect_BackPartition'))).toBe(walls);
      expect(Boolean(model.getObjectByName('ClosedPoly_PolygonEdge_0'))).toBe(walls);
      expect(model.getObjectByName('ClosedRect_BoundaryBack')).toBeUndefined();
      expect(model.getObjectByName('Zone_ClosedRect')).toBeDefined();
      expect(model.getObjectByName('Zone_ClosedPoly')).toBeDefined();
      expect(model.getObjectByName('OpenPoly_PolygonEdge_0')).toBeDefined();
      expect(model.getObjectByName('OpenRect_BoundaryBack')).toBeDefined();
      disposeTree(model);disposeTree(helper);
    }
  });

  it('recognizes complete generated architecture around a concave L-shaped zone', () => {
    const project = createDefaultProject('restaurant');
    const room: Zone = {
      id: 'l-room', name: 'L room', kind: 'storage', levelId: 'active',
      x: 0, y: 0, width: 4, depth: 4,
      polygon: [
        { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 },
        { x: 2, y: 2 }, { x: 2, y: 4 }, { x: 0, y: 4 },
      ],
      color: '#88aaa2', locked: false, required: true, notes: '',
    };
    const walls = [
      { id: 'right', start: { x: 4, y: 0 }, end: { x: 4, y: 2 } },
      { id: 'notch-top', start: { x: 4, y: 2 }, end: { x: 2, y: 2 } },
      { id: 'notch-side', start: { x: 2, y: 2 }, end: { x: 2, y: 4 } },
      { id: 'bottom', start: { x: 2, y: 4 }, end: { x: 0, y: 4 } },
    ].map(({ id, start, end }) => ({ ...createWall(project, start, end, 'active'), id: `za-wall-${id}` }));

    expect(zoneUsesGeneratedWallArchitecture(room, walls, project)).toBe(true);
  });

  it('recognizes fragmented oblique generated walls around a trapezoidal zone', () => {
    const project = createDefaultProject('restaurant');
    const room: Zone = {
      id: 'trapezoid-room', name: 'Trapezoid room', kind: 'office', levelId: 'active',
      x: 0, y: 0, width: 4, depth: 3,
      polygon: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 3, y: 3 }, { x: 1, y: 3 }],
      color: '#88aaa2', locked: false, required: true, notes: '',
    };
    const walls = [
      { id: 'right-a', start: { x: 4, y: 0 }, end: { x: 3.5, y: 1.5 } },
      { id: 'right-b', start: { x: 3.5, y: 1.5 }, end: { x: 3, y: 3 } },
      { id: 'bottom', start: { x: 3, y: 3 }, end: { x: 1, y: 3 } },
      { id: 'left', start: { x: 1, y: 3 }, end: { x: 0, y: 0 } },
    ].map(({ id, start, end }) => ({ ...createWall(project, start, end, 'active'), id: `za-wall-${id}` }));

    expect(zoneUsesGeneratedWallArchitecture(room, walls, project)).toBe(true);
  });

  it('retains polygon fallback walls when generated coverage has a gap', () => {
    const project = createDefaultProject('restaurant');
    const room: Zone = {
      id: 'partial-trapezoid', name: 'Partial trapezoid', kind: 'office', levelId: 'active',
      x: 0, y: 0, width: 4, depth: 3,
      polygon: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 3, y: 3 }, { x: 1, y: 3 }],
      color: '#88aaa2', locked: false, required: true, notes: '',
    };
    const walls = [
      { id: 'right-a', start: { x: 4, y: 0 }, end: { x: 3.58, y: 1.26 } },
      { id: 'right-b', start: { x: 3.42, y: 1.74 }, end: { x: 3, y: 3 } },
      { id: 'bottom', start: { x: 3, y: 3 }, end: { x: 1, y: 3 } },
      { id: 'left', start: { x: 1, y: 3 }, end: { x: 0, y: 0 } },
    ].map(({ id, start, end }) => ({ ...createWall(project, start, end, 'active'), id: `za-wall-${id}` }));

    expect(zoneUsesGeneratedWallArchitecture(room, walls, project)).toBe(false);
  });

  it('combines shell and generated intervals on the same exterior-facing polygon edge', () => {
    const project = {
      ...createDefaultProject('restaurant'),
      shellPolygon: [
        { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: -1 },
        { x: 5, y: -1 }, { x: 5, y: 5 }, { x: 0, y: 5 },
      ],
    };
    const room: Zone = {
      id: 'mixed-boundary-room', name: 'Mixed boundary room', kind: 'restroom', levelId: 'active',
      x: 0, y: 0, width: 4, depth: 2,
      polygon: [{ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 }, { x: 0, y: 2 }],
      color: '#88aaa2', locked: false, required: true, notes: '',
    };
    const walls = [
      { id: 'top-extension', start: { x: 2, y: 0 }, end: { x: 4, y: 0 } },
      { id: 'right', start: { x: 4, y: 0 }, end: { x: 4, y: 2 } },
      { id: 'bottom', start: { x: 4, y: 2 }, end: { x: 0, y: 2 } },
    ].map(({ id, start, end }) => ({ ...createWall(project, start, end, 'active'), id: `za-wall-${id}` }));

    expect(zoneUsesGeneratedWallArchitecture(room, walls, project)).toBe(true);
  });

  it('suppresses polygon edge meshes when an L-shaped room is completely authored', () => {
    const project = createDefaultProject('restaurant');
    const level: Level = { id: 'active', name: 'Ground', elevation: 0, height: project.ceilingHeight, locked: false };
    const room: Zone = {
      id: 'rendered-l-room', name: 'Rendered L room', kind: 'storage', levelId: 'active',
      x: 0, y: 0, width: 4, depth: 4,
      polygon: [
        { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 4, y: 2 },
        { x: 2, y: 2 }, { x: 2, y: 4 }, { x: 0, y: 4 },
      ],
      color: '#88aaa2', locked: false, required: true, notes: '',
    };
    const walls = [
      { id: 'right', start: { x: 4, y: 0 }, end: { x: 4, y: 2 } },
      { id: 'notch-top', start: { x: 4, y: 2 }, end: { x: 2, y: 2 } },
      { id: 'notch-side', start: { x: 2, y: 2 }, end: { x: 2, y: 4 } },
      { id: 'bottom', start: { x: 2, y: 4 }, end: { x: 0, y: 4 } },
    ].map(({ id, start, end }) => ({ ...createWall(project, start, end, 'active'), id: `za-wall-${id}` }));
    const policy = deriveRenderingPolicy({
      intent: 'editing',
      viewSettings: presentationSettings(),
      fixtureCount: 0,
      requestedLod: 'detailed',
      devicePixelRatio: 2,
      deviceMemoryGb: 8,
    });
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, [level], 'active', [room], [], [], walls, [], [],
      DEFAULT_MATERIALS, policy.effectiveViewSettings, policy.renderLod, 1,
      () => new THREE.MeshStandardMaterial(), policy,
    );
    const polygonEdges: THREE.Object3D[] = [];
    modelRoot.traverse((object) => { if (object.name.includes('_PolygonEdge_')) polygonEdges.push(object); });
    expect(polygonEdges).toHaveLength(0);
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('prewarms CPU-only source data and releases both caches on explicit lifecycle cleanup', () => {
    releaseViewportPresentationCpuCaches();
    expect(proceduralMaterialMapCacheSize()).toBe(0);
    expect(architecturalTextureDataCacheSize()).toBe(0);

    prewarmArchitecturalTextureData('eggshell', 128);
    prewarmProceduralMaterialMapData('timber', 128);
    expect(architecturalTextureDataCacheSize()).toBe(4);
    expect(proceduralMaterialMapCacheSize()).toBe(1);

    const legacy = applyArchitecturalMicrostructure(new THREE.MeshPhysicalMaterial(), 'eggshell', 4, 4);
    const project = { ...createDefaultProject('restaurant'), floorFinish: 'terrazzo' as const };
    const policy = deriveRenderingPolicy({
      intent: 'viewing',
      viewSettings: presentationSettings(),
      fixtureCount: 1,
      requestedLod: 'detailed',
      devicePixelRatio: 2,
      deviceMemoryGb: 8,
    });
    const floor = createViewportFloorMaterial(project, 4, undefined, policy);
    expect(architecturalTextureDataCacheSize()).toBeGreaterThan(0);
    expect(proceduralMaterialMapCacheSize()).toBeGreaterThan(0);

    releaseViewportPresentationCpuCaches();
    expect(architecturalTextureDataCacheSize()).toBe(0);
    expect(proceduralMaterialMapCacheSize()).toBe(0);
    [legacy.map, legacy.roughnessMap, legacy.normalMap].forEach((texture) => texture?.dispose());
    legacy.dispose();
    [floor.map, floor.roughnessMap, floor.normalMap, floor.metalnessMap].forEach((texture) => texture?.dispose());
    floor.dispose();
  });
});

type ExteriorShellBuildOptions = Readonly<{
  walls?: Wall[];
  openings?: Opening[];
  showWalls?: boolean;
  showOpenings?: boolean;
}>;

function exteriorZone3D(
  id: string,
  kind: 'entrance' | 'receiving',
  x: number,
  y: number,
  width: number,
  depth: number,
): Zone {
  return {
    id,
    name: kind === 'entrance' ? '正面入口' : '搬入口',
    kind,
    levelId: 'active',
    x,
    y,
    width,
    depth,
    color: '#d9c7a6',
    locked: false,
    required: true,
    notes: '',
  };
}

function slopedExteriorZone3D(
  id: string,
  kind: 'entrance' | 'receiving',
  edgeStart: Readonly<{ x: number; y: number }>,
  edgeEnd: Readonly<{ x: number; y: number }>,
  startStation: number,
  endStation: number,
): Zone {
  const length = Math.hypot(edgeEnd.x - edgeStart.x, edgeEnd.y - edgeStart.y);
  const tangent = { x: (edgeEnd.x - edgeStart.x) / length, y: (edgeEnd.y - edgeStart.y) / length };
  const inward = { x: -tangent.y, y: tangent.x };
  const pointAt = (station: number) => ({
    x: edgeStart.x + tangent.x * station,
    y: edgeStart.y + tangent.y * station,
  });
  const start = pointAt(startStation);
  const end = pointAt(endStation);
  return {
    ...exteriorZone3D(id, kind, 0, 0, 12, 10),
    polygon: [
      start,
      end,
      { x: end.x + inward.x * 1.2, y: end.y + inward.y * 1.2 },
      { x: start.x + inward.x * 1.2, y: start.y + inward.y * 1.2 },
    ],
  };
}

function buildExteriorShellScene3D(
  project: StoreProject,
  zones: Zone[],
  options: ExteriorShellBuildOptions = {},
): {
  modelRoot: THREE.Group;
  helperRoot: THREE.Group;
  plans: ExteriorOpeningPlan2D[];
  policy: ReturnType<typeof deriveRenderingPolicy>;
} {
  const walls = options.walls ?? [];
  const openings = options.openings ?? [];
  const viewSettings: ViewSettings = {
    ...DEFAULT_VIEW_SETTINGS,
    template: 'work',
    showGrid: false,
    showEdges: false,
    showShadows: false,
    layers: {
      ...DEFAULT_VIEW_SETTINGS.layers,
      spaces: false,
      walls: options.showWalls ?? true,
      openings: options.showOpenings ?? true,
      ceilings: false,
      fixtures: false,
      obstacles: false,
      annotations: false,
      underlays: false,
    },
    sectionBox: { ...DEFAULT_VIEW_SETTINGS.sectionBox },
  };
  const policy = deriveRenderingPolicy({
    intent: 'editing',
    viewSettings,
    fixtureCount: 0,
    requestedLod: 'detailed',
    devicePixelRatio: 2,
    deviceMemoryGb: 8,
  });
  const level: Level = {
    id: 'active',
    name: 'Ground',
    elevation: 0,
    height: project.ceilingHeight,
    locked: false,
  };
  const modelRoot = new THREE.Group();
  const helperRoot = new THREE.Group();
  buildStackedStoreModel(
    modelRoot,
    helperRoot,
    project,
    [level],
    level.id,
    zones,
    [],
    [],
    walls,
    openings,
    [],
    DEFAULT_MATERIALS,
    policy.effectiveViewSettings,
    policy.renderLod,
    1,
    () => new THREE.MeshStandardMaterial({ color: '#ffffff' }),
    // Geometry-authority checks inspect the complete unbatched artifact hierarchy. Live
    // edit/view batching is covered independently by the rendering-policy integration tests.
    undefined,
  );
  return {
    modelRoot,
    helperRoot,
    plans: deriveExteriorOpeningPlans2D({ project, zones, walls, openings, levelId: level.id }),
    policy,
  };
}

function exteriorPortalRoots3D(root: THREE.Object3D): THREE.Group[] {
  const portals: THREE.Group[] = [];
  root.traverse((object) => {
    if (object instanceof THREE.Group && object.userData.exteriorOpeningPlan) portals.push(object);
  });
  return portals;
}

function expectShellWallsOutsideExteriorGaps3D(
  root: THREE.Object3D,
  project: StoreProject,
  plans: readonly ExteriorOpeningPlan2D[],
): void {
  root.updateMatrixWorld(true);
  const shellWalls: THREE.Mesh[] = [];
  root.traverse((object) => {
    if (object instanceof THREE.Mesh && object.userData.exteriorShellSolid) shellWalls.push(object);
  });
  expect(shellWalls.length).toBeGreaterThan(0);
  plans.forEach((plan) => {
    const sameEdge = shellWalls.filter((wall) => wall.userData.shellEdgeIndex === plan.gap.shellEdgeIndex);
    expect(sameEdge.length).toBeGreaterThan(0);
    const shell = project.shellPolygon ?? [
      { x: 0, y: 0 },
      { x: project.frontage, y: 0 },
      { x: project.frontage, y: project.depth },
      { x: 0, y: project.depth },
    ];
    const edgeStart = shell[plan.gap.shellEdgeIndex];
    const edgeEnd = shell[(plan.gap.shellEdgeIndex + 1) % shell.length];
    const edgeLength = Math.hypot(edgeEnd.x - edgeStart.x, edgeEnd.y - edgeStart.y);
    const tangent = { x: (edgeEnd.x - edgeStart.x) / edgeLength, y: (edgeEnd.y - edgeStart.y) / edgeLength };
    sameEdge.forEach((wall) => {
      wall.geometry.computeBoundingBox();
      const bounds = wall.geometry.boundingBox!;
      const first = new THREE.Vector3(bounds.min.x, 0, 0).applyMatrix4(wall.matrixWorld);
      const second = new THREE.Vector3(bounds.max.x, 0, 0).applyMatrix4(wall.matrixWorld);
      const firstPoint = { x: first.x + project.frontage / 2, y: first.z + project.depth / 2 };
      const secondPoint = { x: second.x + project.frontage / 2, y: second.z + project.depth / 2 };
      const firstStation = (firstPoint.x - edgeStart.x) * tangent.x + (firstPoint.y - edgeStart.y) * tangent.y;
      const secondStation = (secondPoint.x - edgeStart.x) * tangent.x + (secondPoint.y - edgeStart.y) * tangent.y;
      const solidStart = Math.min(firstStation, secondStation);
      const solidEnd = Math.max(firstStation, secondStation);
      const overlap = Math.max(
        0,
        Math.min(solidEnd, plan.gap.endStation) - Math.max(solidStart, plan.gap.startStation),
      );
      expect(overlap).toBeLessThan(0.001);
    });
  });
}

function expectExteriorSliderAligned3D(
  root: THREE.Object3D,
  project: StoreProject,
  plan: ExteriorOpeningPlan2D,
): void {
  const portal = exteriorPortalRoots3D(root).find((item) => item.userData.exteriorOpeningMark === plan.mark);
  expect(portal).toBeDefined();
  expect(portal?.userData.exteriorOpeningSource).toBe(plan.source);
  const leaves: THREE.Object3D[] = [];
  portal!.traverse((object) => {
    if (object.userData.openingDoorLeaf && object.userData.sliding) leaves.push(object);
  });
  expect(leaves).toHaveLength(2);
  portal!.updateMatrixWorld(true);
  const center = leaves
    .map((leaf) => leaf.getWorldPosition(new THREE.Vector3()))
    .reduce((sum, position) => sum.add(position), new THREE.Vector3())
    .multiplyScalar(1 / leaves.length);
  const expectedX = (plan.gap.start.x + plan.gap.end.x) / 2 - project.frontage / 2;
  const expectedZ = (plan.gap.start.y + plan.gap.end.y) / 2 - project.depth / 2;
  expect(center.x).toBeCloseTo(expectedX, 5);
  expect(center.z).toBeCloseTo(expectedZ, 5);

  let host: THREE.Group | undefined;
  portal!.traverse((object) => {
    if (!host && object instanceof THREE.Group && object.name.startsWith('Wall_')) host = object;
  });
  expect(host).toBeDefined();
  const hostAxis = new THREE.Vector3(1, 0, 0).applyQuaternion(host!.getWorldQuaternion(new THREE.Quaternion())).normalize();
  const gapAxis = new THREE.Vector3(
    plan.gap.end.x - plan.gap.start.x,
    0,
    plan.gap.end.y - plan.gap.start.y,
  ).normalize();
  expect(Math.abs(hostAxis.dot(gapAxis))).toBeCloseTo(1, 5);
}

function expectExteriorLintel3D(
  root: THREE.Object3D,
  plan: ExteriorOpeningPlan2D,
  shellHeight: number,
): void {
  let lintel: THREE.Mesh | undefined;
  root.traverse((object) => {
    if (
      !lintel
      && object instanceof THREE.Mesh
      && object.userData.exteriorOpeningVerticalRole === 'lintel'
      && object.userData.openingId === plan.opening.id
    ) lintel = object;
  });
  expect(lintel).toBeDefined();
  const bounds = new THREE.Box3().setFromObject(lintel!);
  expect(bounds.min.y).toBeCloseTo(plan.wall.baseOffset + plan.opening.sillHeight + plan.opening.height, 5);
  expect(bounds.max.y).toBeCloseTo(shellHeight, 5);
}

interface FacadeSceneRectMm3D {
  xMm: number;
  yMm: number;
  widthMm: number;
  heightMm: number;
}

function facadeRectOverlapAreaMm2ThreePreview(
  first: FacadeSceneRectMm3D,
  second: FacadeSceneRectMm3D,
): number {
  return Math.max(0, Math.min(first.xMm + first.widthMm, second.xMm + second.widthMm) - Math.max(first.xMm, second.xMm))
    * Math.max(0, Math.min(first.yMm + first.heightMm, second.yMm + second.heightMm) - Math.max(first.yMm, second.yMm));
}

function facadeAssemblyMeshesThreePreview(root: THREE.Object3D): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  root.traverse((object) => {
    if (object instanceof THREE.Mesh && typeof object.userData.facadeAssemblyElementId === 'string') meshes.push(object);
  });
  return meshes;
}

function expectAssemblyGlazingWithoutBackingThreePreview(root: THREE.Object3D): void {
  const assemblyMeshes = facadeAssemblyMeshesThreePreview(root);
  const glazing = assemblyMeshes.filter((mesh) => mesh.userData.facadeAssemblyElementKind === 'glazing');
  const shellCells: THREE.Mesh[] = [];
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    if (!object.userData.exteriorShellSolid && !object.userData.exteriorShellBaseboard) return;
    if (!object.userData.facadeShellCellRectMm) return;
    shellCells.push(object);
  });
  expect(glazing.length).toBeGreaterThan(0);
  glazing.forEach((glass) => {
    const elementId = glass.userData.facadeAssemblyElementId as string;
    const cutId = `facade-shell-cut:${elementId}`;
    const glassRect = glass.userData.facadeAssemblyRectMm as FacadeSceneRectMm3D;
    const matchedShellCells = shellCells.filter((cell) => (
      cell.userData.facadeShellCutIds as string[] | undefined
    )?.includes(cutId));
    expect(matchedShellCells.length).toBeGreaterThan(0);
    matchedShellCells.forEach((cell) => {
      expect(facadeRectOverlapAreaMm2ThreePreview(
        glassRect,
        cell.userData.facadeShellCellRectMm as FacadeSceneRectMm3D,
      )).toBe(0);
    });
    assemblyMeshes
      .filter((candidate) => candidate.userData.facadeElevationId === glass.userData.facadeElevationId
        && candidate.userData.facadeAssemblyLayer === 'envelope-partition'
        && candidate.userData.facadeAssemblyElementKind !== 'glazing')
      .forEach((candidate) => {
        expect(facadeRectOverlapAreaMm2ThreePreview(
          glassRect,
          candidate.userData.facadeAssemblyRectMm as FacadeSceneRectMm3D,
        )).toBe(0);
      });
  });
}

describe('ThreePreview exterior opening parity for complex shells', () => {
  const base = createDefaultProject('retail');
  const shellCases: Array<{
    name: string;
    shellPolygon: NonNullable<StoreProject['shellPolygon']>;
    entrance: Zone;
  }> = [
    {
      name: 'rectangular',
      shellPolygon: [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 10 }, { x: 0, y: 10 }],
      entrance: exteriorZone3D('entry-rect', 'entrance', 5, 8.5, 2, 1.5),
    },
    {
      name: 'L-shaped',
      shellPolygon: [
        { x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 10 },
        { x: 7, y: 10 }, { x: 7, y: 6 }, { x: 0, y: 6 },
      ],
      entrance: exteriorZone3D('entry-l', 'entrance', 8, 8.5, 2, 1.5),
    },
    {
      name: 'left-notch',
      shellPolygon: [
        { x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 10 }, { x: 0, y: 10 },
        { x: 0, y: 6 }, { x: 2, y: 6 }, { x: 2, y: 3 }, { x: 0, y: 3 },
      ],
      entrance: exteriorZone3D('entry-left-notch', 'entrance', 5, 8.5, 2, 1.5),
    },
    {
      name: 'right-notch',
      shellPolygon: [
        { x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 3 }, { x: 10, y: 3 },
        { x: 10, y: 6 }, { x: 12, y: 6 }, { x: 12, y: 10 }, { x: 0, y: 10 },
      ],
      entrance: exteriorZone3D('entry-right-notch', 'entrance', 4, 8.5, 2, 1.5),
    },
    {
      name: 'trapezoid-horizontal-frontage',
      shellPolygon: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 12, y: 10 }, { x: 0, y: 10 }],
      entrance: exteriorZone3D('entry-trapezoid-horizontal', 'entrance', 3, 8.5, 2, 1.5),
    },
    {
      name: 'trapezoid-sloped-frontage',
      shellPolygon: [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 12, y: 10 }, { x: 0, y: 10 }],
      entrance: slopedExteriorZone3D('entry-trapezoid-slope', 'entrance', { x: 10, y: 0 }, { x: 12, y: 10 }, 3, 5.4),
    },
  ];

  it.each(shellCases)('keeps E01 physically open and aligned in fast editing for $name shells', ({ shellPolygon: points, entrance }) => {
    const project: StoreProject = { ...base, frontage: 12, depth: 10, shellPolygon: points };
    const { modelRoot, helperRoot, plans, policy } = buildExteriorShellScene3D(project, [entrance]);
    const entry = plans.find((plan) => plan.mark === 'E01');
    expect(policy.renderLod).toBe('fast');
    expect(entry).toBeDefined();
    expectShellWallsOutsideExteriorGaps3D(modelRoot, project, plans);
    expectExteriorSliderAligned3D(modelRoot, project, entry!);
    expectExteriorLintel3D(modelRoot, entry!, project.ceilingHeight);
    const transientSelections: THREE.Object3D[] = [];
    exteriorPortalRoots3D(modelRoot)[0].traverse((object) => {
      if (object.userData.selectableType || object.userData.selectableId) transientSelections.push(object);
      expect(object.userData.ignoreRaycast).toBe(true);
    });
    expect(transientSelections).toHaveLength(0);
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('keeps both E01 and exterior-contact supermarket R01 open and renders centered service sliders', () => {
    const project: StoreProject = {
      ...createDefaultProject('supermarket'),
      frontage: 12,
      depth: 10,
      shellPolygon: shellCases[4].shellPolygon,
    };
    const entrance = exteriorZone3D('super-entry', 'entrance', 3, 8.5, 2, 1.5);
    const receiving = slopedExteriorZone3D('super-receiving', 'receiving', { x: 10, y: 0 }, { x: 12, y: 10 }, 3, 5.4);
    const { modelRoot, helperRoot, plans } = buildExteriorShellScene3D(project, [receiving, entrance]);
    const entry = plans.find((plan) => plan.mark === 'E01');
    const receivingPlan = plans.find((plan) => plan.mark === 'R01');
    expect(entry).toBeDefined();
    expect(receivingPlan).toBeDefined();
    expectShellWallsOutsideExteriorGaps3D(modelRoot, project, plans);
    expectExteriorSliderAligned3D(modelRoot, project, entry!);
    expectExteriorSliderAligned3D(modelRoot, project, receivingPlan!);
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('keeps wall gaps with the opening layer off and shows portals without shell solids when walls are off', () => {
    const project: StoreProject = { ...base, frontage: 12, depth: 10, shellPolygon: shellCases[0].shellPolygon };
    const entrance = shellCases[0].entrance;
    const wallOnly = buildExteriorShellScene3D(project, [entrance], { showWalls: true, showOpenings: false });
    expect(wallOnly.policy.renderLod).toBe('fast');
    expect(exteriorPortalRoots3D(wallOnly.modelRoot)).toHaveLength(0);
    expectShellWallsOutsideExteriorGaps3D(wallOnly.modelRoot, project, wallOnly.plans);
    expectExteriorLintel3D(wallOnly.modelRoot, wallOnly.plans[0], project.ceilingHeight);

    const openingsOnly = buildExteriorShellScene3D(project, [entrance], { showWalls: false, showOpenings: true });
    const shellSolids: THREE.Object3D[] = [];
    openingsOnly.modelRoot.traverse((object) => {
      if (object.userData.exteriorShellSolid) shellSolids.push(object);
    });
    expect(shellSolids).toHaveLength(0);
    expect(exteriorPortalRoots3D(openingsOnly.modelRoot).map((portal) => portal.userData.exteriorOpeningMark)).toEqual(['E01']);
    disposeTree(wallOnly.modelRoot);
    disposeTree(wallOnly.helperRoot);
    disposeTree(openingsOnly.modelRoot);
    disposeTree(openingsOnly.helperRoot);
  });

  it('reuses an authored exterior slider without duplicating its wall solid', () => {
    const project: StoreProject = { ...base, frontage: 12, depth: 10, shellPolygon: shellCases[0].shellPolygon };
    const entrance = exteriorZone3D('authored-entry', 'entrance', 5, 8.5, 2, 1.5);
    const wall: Wall = {
      ...createWall(project, { x: 12, y: 10 }, { x: 0, y: 10 }, 'active'),
      id: 'authored-exterior-wall',
      name: 'Authored exterior wall',
    };
    const opening: Opening = {
      ...createOpening(wall, 'door'),
      id: 'authored-exterior-slider',
      name: 'Authored exterior slider',
      offset: 6,
      width: 2,
      operation: 'sliding',
      leafCount: 2,
    };
    const windowOpening: Opening = {
      ...createOpening(wall, 'window'),
      id: 'authored-exterior-window',
      name: 'Authored exterior window',
      offset: 10,
      width: 1.2,
      height: 1.2,
      sillHeight: 0.9,
    };
    const { modelRoot, helperRoot, plans } = buildExteriorShellScene3D(project, [entrance], {
      walls: [wall],
      openings: [opening, windowOpening],
    });
    const entry = plans.find((plan) => plan.mark === 'E01');
    expect(entry).toEqual(expect.objectContaining({ source: 'authored', wall, opening }));
    const windowGeometry = buildOpeningPlanGeometry(wall, windowOpening)!;
    const windowGapPlan: ExteriorOpeningPlan2D = {
      source: 'authored',
      role: 'entrance',
      mark: 'E-W01',
      zoneId: 'authored-window',
      wall,
      opening: windowOpening,
      geometry: windowGeometry,
      gap: {
        shellEdgeIndex: 2,
        startStation: 9.4,
        endStation: 10.6,
        startCoordinate: 1.4,
        endCoordinate: 2.6,
        width: 1.2,
        start: { x: 1.4, y: 10 },
        end: { x: 2.6, y: 10 },
      },
    };
    expectShellWallsOutsideExteriorGaps3D(modelRoot, project, [entry!, windowGapPlan]);
    expectExteriorSliderAligned3D(modelRoot, project, entry!);
    const duplicatedWallSolids: THREE.Mesh[] = [];
    const selectableOpenings: THREE.Object3D[] = [];
    const selectableWindows: THREE.Object3D[] = [];
    modelRoot.traverse((object) => {
      if (object instanceof THREE.Mesh && object.userData.selectableType === 'wall' && object.userData.selectableId === wall.id) {
        duplicatedWallSolids.push(object);
      }
      if (object.userData.selectableType === 'opening' && object.userData.selectableId === opening.id) selectableOpenings.push(object);
      if (object.userData.selectableType === 'opening' && object.userData.selectableId === windowOpening.id) selectableWindows.push(object);
    });
    expect(duplicatedWallSolids).toHaveLength(0);
    expect(selectableOpenings).toHaveLength(1);
    expect(selectableWindows).toHaveLength(1);
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('retains companion authored openings and shell cuts on a sloped exterior host wall', () => {
    const shellPolygon = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 12, y: 10 }, { x: 0, y: 10 }];
    const project: StoreProject = { ...base, frontage: 12, depth: 10, shellPolygon };
    const edgeStart = shellPolygon[1];
    const edgeEnd = shellPolygon[2];
    const edgeLength = Math.hypot(edgeEnd.x - edgeStart.x, edgeEnd.y - edgeStart.y);
    const tangent = { x: (edgeEnd.x - edgeStart.x) / edgeLength, y: (edgeEnd.y - edgeStart.y) / edgeLength };
    const pointAt = (station: number) => ({ x: edgeStart.x + tangent.x * station, y: edgeStart.y + tangent.y * station });
    const entrance = slopedExteriorZone3D('authored-slope-entry', 'entrance', edgeStart, edgeEnd, 3, 5.4);
    const wall: Wall = {
      ...createWall(project, edgeStart, edgeEnd, 'active'),
      id: 'authored-sloped-exterior-wall',
      name: 'Authored sloped exterior wall',
    };
    const entryOpening: Opening = {
      ...createOpening(wall, 'door'),
      id: 'authored-sloped-slider',
      offset: 4.2,
      width: 2.4,
      operation: 'sliding',
      leafCount: 2,
    };
    const windowOpening: Opening = {
      ...createOpening(wall, 'window'),
      id: 'authored-sloped-window',
      offset: 7.5,
      width: 1.2,
      height: 1.2,
      sillHeight: 0.9,
    };
    const { modelRoot, helperRoot, plans } = buildExteriorShellScene3D(project, [entrance], {
      walls: [wall],
      openings: [entryOpening, windowOpening],
    });
    const entry = plans.find((plan) => plan.mark === 'E01');
    expect(entry).toEqual(expect.objectContaining({ source: 'authored', opening: entryOpening }));
    const windowGeometry = buildOpeningPlanGeometry(wall, windowOpening)!;
    const windowGapPlan: ExteriorOpeningPlan2D = {
      source: 'authored',
      role: 'entrance',
      mark: 'E-SLOPE-W01',
      zoneId: 'authored-slope-window',
      wall,
      opening: windowOpening,
      geometry: windowGeometry,
      gap: {
        shellEdgeIndex: 1,
        startStation: 6.9,
        endStation: 8.1,
        startCoordinate: 6.9,
        endCoordinate: 8.1,
        width: 1.2,
        start: pointAt(6.9),
        end: pointAt(8.1),
      },
    };
    expectShellWallsOutsideExteriorGaps3D(modelRoot, project, [entry!, windowGapPlan]);
    expectExteriorSliderAligned3D(modelRoot, project, entry!);
    const duplicatedWallSolids: THREE.Mesh[] = [];
    const authoredSelections = new Set<string>();
    modelRoot.traverse((object) => {
      if (object instanceof THREE.Mesh && object.userData.selectableType === 'wall' && object.userData.selectableId === wall.id) {
        duplicatedWallSolids.push(object);
      }
      if (object.userData.selectableType === 'opening' && typeof object.userData.selectableId === 'string') {
        authoredSelections.add(object.userData.selectableId);
      }
    });
    expect(duplicatedWallSolids).toHaveLength(0);
    expect(authoredSelections).toEqual(new Set([entryOpening.id, windowOpening.id]));
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });
});

describe('ThreePreview facade assembly integration', () => {
  it('fails closed for malformed authoritative v4 instead of rendering the legacy shell or facade', () => {
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      shellPolygon: [{ x: 0, y: 0 }, { x: 20, y: 0 }, { x: 20, y: 12 }, { x: 0, y: 12 }],
      footprint: {
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'invalid-authoritative-set',
          regions: [{
            id: 'invalid-authoritative-region',
            outer: { id: 'invalid-authoritative-outer', points: [{ x: 0, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }, { x: 8, y: 0 }] },
            holes: [],
          }],
        },
        levelOverrides: [],
      },
    };
    const { modelRoot, helperRoot } = buildExteriorShellScene3D(project, []);
    const rejected = modelRoot.getObjectByName('Shell_Floor_Invalid_Authoritative_Footprint');
    expect(rejected?.userData).toMatchObject({
      footprintRejected: true,
      footprintFailureMode: 'fail-closed',
      footprintIssueCodes: expect.arrayContaining(['self-intersection']),
    });
    const renderedShellOrFacade: THREE.Object3D[] = [];
    modelRoot.traverse((object) => {
      if (object.userData.exteriorShellSolid === true || object.userData.facadeDesign === true) {
        renderedShellOrFacade.push(object);
      }
    });
    expect(renderedShellOrFacade).toEqual([]);
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it.each([
    {
      name: 'default rectangle',
      project: { ...createDefaultProject('retail'), frontage: 12, depth: 10 },
    },
    {
      name: 'legacy L shell',
      project: {
        ...createDefaultProject('retail'),
        frontage: 12,
        depth: 10,
        shellPolygon: [
          { x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 10 },
          { x: 7, y: 10 }, { x: 7, y: 6 }, { x: 0, y: 6 },
        ],
      },
    },
    {
      name: 'v4 multi-region courtyard shell',
      project: {
        ...createDefaultProject('retail'),
        frontage: 14,
        depth: 8,
        shellPolygon: [{ x: 0, y: 0 }, { x: 14, y: 0 }, { x: 0, y: 8 }],
        footprint: normalizedFootprintV4({
          schemaVersion: 4,
          coordinateUnit: 'm',
          base: {
            id: 'facade-assembly-complex',
            regions: [
              {
                id: 'facade-main-courtyard',
                outer: { id: 'facade-main-outer', points: [{ x: 0, y: 0 }, { x: 8, y: 0 }, { x: 8, y: 8 }, { x: 0, y: 8 }] },
                holes: [{ id: 'facade-main-hole', points: [{ x: 2, y: 2 }, { x: 2, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 2 }] }],
              },
              {
                id: 'facade-annex',
                outer: { id: 'facade-annex-outer', points: [{ x: 10, y: 0 }, { x: 14, y: 0 }, { x: 14, y: 4 }, { x: 10, y: 4 }] },
                holes: [],
              },
            ],
          },
          levelOverrides: [],
        }),
      },
    },
  ])('removes every glazing backing shell/panel in the $name', ({ project }) => {
    const { modelRoot, helperRoot } = buildExteriorShellScene3D(project, []);
    expectAssemblyGlazingWithoutBackingThreePreview(modelRoot);
    if (project.footprint) {
      const footprintWalls: THREE.Mesh[] = [];
      modelRoot.traverse((object) => {
        if (object instanceof THREE.Mesh && object.userData.footprintBoundary && object.userData.exteriorShellSolid) {
          footprintWalls.push(object);
        }
      });
      expect(new Set(footprintWalls.map((wall) => wall.userData.footprintRegionId)))
        .toEqual(new Set(['facade-main-courtyard', 'facade-annex']));
      expect(footprintWalls.some((wall) => wall.userData.footprintRingRole === 'hole')).toBe(true);
    }
    disposeTree(modelRoot);
    disposeTree(helperRoot);
  });

  it('keeps semantic IDs, quantities, millimetre metadata and material layers identical in fast/detail/GLB staging', async () => {
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      frontage: 14,
      depth: 10,
      ceilingHeight: 3.2,
      footprint: normalizedFootprintV4({
        schemaVersion: 4,
        coordinateUnit: 'm',
        base: {
          id: 'facade-parity-base-set',
          regions: [
            {
              id: 'facade-parity-main',
              outer: { id: 'facade-parity-main-outer', points: [{ x: 0, y: 0 }, { x: 9, y: 0 }, { x: 9, y: 10 }, { x: 0, y: 10 }] },
              holes: [{ id: 'facade-parity-court', points: [{ x: 3, y: 3 }, { x: 3, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 3 }] }],
            },
            {
              id: 'facade-parity-annex',
              outer: { id: 'facade-parity-annex-outer', points: [{ x: 10, y: 0 }, { x: 14, y: 0 }, { x: 14, y: 5 }, { x: 10, y: 5 }] },
              holes: [],
            },
          ],
        },
        levelOverrides: [
          {
            id: 'facade-parity-middle-override',
            levelId: 'middle',
            footprint: {
              id: 'facade-parity-middle-set',
              regions: [{
                id: 'facade-parity-middle-main',
                sourceRegionId: 'facade-parity-main',
                outer: { id: 'facade-parity-middle-outer', points: [{ x: 0.5, y: 0.5 }, { x: 8.5, y: 0.5 }, { x: 8.5, y: 9.5 }, { x: 0.5, y: 9.5 }] },
                holes: [{ id: 'facade-parity-middle-court', points: [{ x: 3, y: 3 }, { x: 3, y: 5.5 }, { x: 6, y: 5.5 }, { x: 6, y: 3 }] }],
              }],
            },
          },
          {
            id: 'facade-parity-top-override',
            levelId: 'top',
            footprint: {
              id: 'facade-parity-top-set',
              regions: [{
                id: 'facade-parity-top-main',
                sourceRegionId: 'facade-parity-main',
                outer: { id: 'facade-parity-top-outer', points: [{ x: 1, y: 1 }, { x: 8, y: 1 }, { x: 8, y: 9 }, { x: 1, y: 9 }] },
                holes: [],
              }],
            },
          },
        ],
      }),
    };
    const levels: Level[] = [
      { id: 'ground', name: 'Ground', elevation: 0, height: 3.2, locked: false },
      { id: 'middle', name: 'Middle', elevation: 3.2, height: 3.2, locked: false },
      { id: 'top', name: 'Top', elevation: 6.4, height: 3.2, locked: false },
    ];
    const entrance: Zone = {
      ...exteriorZone3D('facade-parity-entrance', 'entrance', 6, 8.6, 2, 1.4),
      levelId: 'ground',
    };
    const buildViewport = (renderLod: 'fast' | 'detailed') => {
      const modelRoot = new THREE.Group();
      const helperRoot = new THREE.Group();
      buildStackedStoreModel(
        modelRoot, helperRoot, project, levels, 'ground', [entrance], [], [], [], [], [],
        DEFAULT_MATERIALS, DEFAULT_VIEW_SETTINGS, renderLod, 1,
        () => new THREE.MeshStandardMaterial({ color: '#ffffff' }),
      );
      return { modelRoot, helperRoot };
    };
    const snapshot = (root: THREE.Object3D) => facadeAssemblyMeshesThreePreview(root)
      .map((mesh) => ({
        id: mesh.userData.facadeAssemblyElementId as string,
        kind: mesh.userData.facadeAssemblyElementKind as string,
        role: mesh.userData.facadeAssemblyElementRole as string,
        layer: mesh.userData.facadeAssemblyLayer as string,
        materialLayer: mesh.userData.facadeMaterialLayer as string,
        elevationId: mesh.userData.facadeElevationId as string,
        storeyRole: mesh.userData.facadeStoreyRole as string,
        rect: mesh.userData.facadeAssemblyRectMm as FacadeSceneRectMm3D,
        depthMm: mesh.userData.depthMm as number,
      }))
      .sort((first, second) => first.id.localeCompare(second.id));
    const fast = buildViewport('fast');
    const detailed = buildViewport('detailed');
    const exported = await createDetailedExportScene({
      project,
      levels,
      activeLevelId: 'ground',
      zones: [entrance],
      fixtures: [],
      fixtureTypes: [],
      obstacles: [],
      walls: [],
      openings: [],
      ceilings: [],
      materials: DEFAULT_MATERIALS,
      assets: [],
      viewSettings: DEFAULT_VIEW_SETTINGS,
      loadGltfScene: async () => new THREE.Group(),
      floorMaterialFactory: () => new THREE.MeshStandardMaterial({ color: '#ffffff' }),
    });
    const staging = createGlbExportStaging(exported.root, createLevelPresentationState());
    try {
      const fastSnapshot = snapshot(fast.modelRoot);
      expect(fastSnapshot.length).toBeGreaterThan(0);
      expect(snapshot(detailed.modelRoot)).toEqual(fastSnapshot);
      expect(snapshot(exported.root)).toEqual(fastSnapshot);
      expect(snapshot(staging.root)).toEqual(fastSnapshot);
      expect(new Set(fastSnapshot.map((element) => element.id)).size).toBe(fastSnapshot.length);
      expect(new Set(fastSnapshot.map((element) => element.storeyRole))).toEqual(new Set(['base', 'middle', 'top']));
      const kinds = new Set(fastSnapshot.map((element) => element.kind));
      [
        'glazing', 'opaque-panel', 'plinth', 'spandrel', 'frame-head', 'frame-jamb', 'frame-sill',
        'gasket', 'reveal', 'flashing', 'drip', 'canopy-top', 'canopy-fascia',
        'canopy-nose', 'canopy-soffit', 'canopy-support', 'canopy-gutter',
      ].forEach((kind) => expect(kinds.has(kind), kind).toBe(true));
      const basePlinths = fastSnapshot.filter((element) => (
        element.storeyRole === 'base' && element.kind === 'plinth'
      ));
      const baseBottomSpandrels = fastSnapshot.filter((element) => (
        element.storeyRole === 'base' && element.kind === 'spandrel' && element.role === 'bottom-spandrel'
      ));
      expect(basePlinths.length).toBeGreaterThan(0);
      expect(basePlinths.every((element) => element.role === 'authored-plinth'
        && element.rect.yMm === 0 && element.rect.heightMm === 320)).toBe(true);
      expect(baseBottomSpandrels.length).toBeGreaterThan(0);
      expect(baseBottomSpandrels.every((element) => (
        element.rect.yMm === 320 && element.rect.yMm + element.rect.heightMm === 520
      ))).toBe(true);

      const facadeRoots: THREE.Object3D[] = [];
      detailed.modelRoot.traverse((object) => {
        if (object.userData.facadeDesign === true) facadeRoots.push(object);
      });
      expect(facadeRoots.length).toBeGreaterThan(0);
      facadeRoots.forEach((facadeRoot) => {
        expect(facadeRoot.userData).toEqual(expect.objectContaining({
          facadeAssemblyId: expect.any(String),
          facadeAssemblyElevationId: expect.any(String),
          sourceGeometryUnit: 'mm',
          facadeAssemblyAreaMm2: expect.any(Number),
          facadePartitionAreaMm2: expect.any(Number),
          facadePartitionAreaErrorMm2: 0,
          facadeTargetGlazingAreaMm2: expect.any(Number),
          facadeAchievedGlazingAreaMm2: expect.any(Number),
          facadeTargetGlazingPermille: expect.any(Number),
          facadeAchievedGlazingPermille: expect.any(Number),
          facadeGlazingVariancePermille: expect.any(Number),
          facadeGlazingConstrained: expect.any(Boolean),
          footprintSetId: expect.any(String),
          footprintRegionId: expect.any(String),
          footprintRingId: expect.any(String),
          footprintRingRole: expect.stringMatching(/^(outer|courtyard)$/),
          footprintRingEdgeIndex: expect.any(Number),
        }));
      });
      expect(new Set(facadeRoots.map((item) => item.userData.footprintSetId))).toEqual(new Set([
        'facade-parity-base-set', 'facade-parity-middle-set', 'facade-parity-top-set',
      ]));
      expect(facadeRoots.some((item) => item.userData.footprintRingRole === 'courtyard')).toBe(true);

      const detailedGlazing = facadeAssemblyMeshesThreePreview(detailed.modelRoot)
        .filter((mesh) => mesh.userData.facadeAssemblyElementKind === 'glazing');
      expect(detailedGlazing.length).toBeGreaterThan(0);
      detailedGlazing.forEach((glass) => {
        expect(glass.material).toBeInstanceOf(THREE.MeshPhysicalMaterial);
        const material = glass.material as THREE.MeshPhysicalMaterial;
        expect(material.transparent).toBe(true);
        expect(material.transmission).toBeGreaterThanOrEqual(0.75);
        expect(material.opacity).toBeLessThan(0.5);
        expect(material.depthWrite).toBe(false);
        expect(material.side).toBe(THREE.DoubleSide);
        expect(glass.castShadow).toBe(false);
        expect(glass.renderOrder).toBe(4);
        expect(glass.userData).toEqual(expect.objectContaining({
          sourceGeometryUnit: 'mm',
          facadeShellOuterFaceOffsetMm: 80,
          facadeLayerBackFaceOffsetMm: 112,
          shadowGapMm: 32,
          transmissionShadowMode: 'clear-aperture',
        }));
      });
      const widestGlass = [...detailedGlazing].sort((first, second) => (
        (second.userData.widthMm as number) - (first.userData.widthMm as number)
      ))[0];
      ([30, 60] as const).forEach((viewAngleDegrees) => {
        const lateralTravelMm = Math.tan(THREE.MathUtils.degToRad(viewAngleDegrees))
          * (widestGlass.userData.shadowGapMm as number);
        expect(lateralTravelMm).toBeLessThan((widestGlass.userData.widthMm as number) / 2);
      });
      expectAssemblyGlazingWithoutBackingThreePreview(detailed.modelRoot);
    } finally {
      staging.dispose();
      exported.dispose();
      disposeTree(fast.modelRoot);
      disposeTree(fast.helperRoot);
      disposeTree(detailed.modelRoot);
      disposeTree(detailed.helperRoot);
    }
  });
});

describe('ThreePreview structural scene signature', () => {
  it('ignores descriptive and lock metadata but changes for geometry', () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [{ id: 'active', name: 'Ground', elevation: 0, height: 3.2, locked: false }];
    const zones: Zone[] = [{
      id: 'zone-one', name: 'Sales', kind: 'sales', levelId: 'active', x: 1, y: 1, width: 4, depth: 3,
      color: '#998866', locked: false, required: true, notes: 'original',
    }];
    const obstacles: Obstacle[] = [{
      id: 'obstacle-one', name: 'Column', kind: 'column', levelId: 'active', x: 2, y: 2, width: 0.5, depth: 0.5, locked: false,
    }];
    const walls: Wall[] = [{ ...createWall(project, { x: 0, y: 0 }, { x: 5, y: 0 }, 'active'), id: 'wall-one' }];
    const openings: Opening[] = [{ ...createOpening(walls[0], 'window'), id: 'window-one' }];
    const ceilings: Ceiling[] = [{
      id: 'ceiling-one', name: 'Ceiling', levelId: 'active', x: 0, y: 0, width: 5, depth: 5,
      elevation: 3, thickness: 0.1, materialId: 'mat_ceiling_white', locked: false,
    }];
    const viewSettings: ViewSettings = {
      ...DEFAULT_VIEW_SETTINGS,
      layers: { ...DEFAULT_VIEW_SETTINGS.layers },
      sectionBox: { ...DEFAULT_VIEW_SETTINGS.sectionBox },
    };
    const initial = sceneGeometrySignature(project, levels, zones, obstacles, walls, openings, ceilings, DEFAULT_MATERIALS, viewSettings);
    const metadataOnly = sceneGeometrySignature(
      { ...project, name: 'Renamed', notes: 'changed', budgetYen: project.budgetYen + 1000 },
      [{ ...levels[0], name: 'Renamed floor', locked: true }],
      [{ ...zones[0], name: 'Renamed zone', notes: 'changed', locked: true, required: false }],
      [{ ...obstacles[0], name: 'Renamed obstacle', locked: true }],
      [{ ...walls[0], name: 'Renamed wall', locked: true }],
      [{ ...openings[0], name: 'Renamed opening', locked: true }],
      [{ ...ceilings[0], name: 'Renamed ceiling', locked: true }],
      DEFAULT_MATERIALS.map((material) => ({ ...material, name: `${material.name} renamed`, unitCostYen: (material.unitCostYen ?? 0) + 1 })),
      viewSettings,
    );

    expect(metadataOnly).toBe(initial);
    expect(sceneGeometrySignature(
      { ...project, frontage: project.frontage + 0.1 }, levels, zones, obstacles, walls, openings, ceilings, DEFAULT_MATERIALS, viewSettings,
    )).not.toBe(initial);
    expect(sceneGeometrySignature(
      project, levels, [{ ...zones[0], x: zones[0].x + 0.1 }], obstacles, walls, openings, ceilings, DEFAULT_MATERIALS, viewSettings,
    )).not.toBe(initial);
    expect(sceneGeometrySignature(
      project, levels, zones, obstacles, walls, [{ ...openings[0], opensToward: 'negative-normal' }], ceilings, DEFAULT_MATERIALS, viewSettings,
    )).not.toBe(initial);
    expect(sceneGeometrySignature(
      project, levels, zones, obstacles, walls, [{ ...openings[0], leafCount: 2 }], ceilings, DEFAULT_MATERIALS, viewSettings,
    )).not.toBe(initial);
  });
});

describe('ThreePreview facade PBR and dimensional signage integration', () => {
  const level: Level = { id: 'facade-level', name: 'Ground', elevation: 0, height: 3.2, locked: false };
  const floorFactory = () => new THREE.MeshStandardMaterial({ color: '#ffffff' });

  function buildFacadeScene(renderLod: 'fast' | 'detailed', signIllumination: 'none' | 'backlit' | 'halo' | 'projected' = 'halo', facadePatch?: Parameters<typeof normalizeFacadeSpecification>[0], sourceId?: string) {
    const source = createDefaultProject('retail');
    const project = {
      ...source,
      ...(sourceId ? { id: sourceId } : {}),
      frontage: 14,
      depth: 10,
      ceilingHeight: 3.2,
      facade: normalizeFacadeSpecification({ ...source.facade, signText: 'STORE', signIllumination, ...facadePatch }),
    };
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, [level], level.id, [], [], [], [], [], [], DEFAULT_MATERIALS,
      DEFAULT_VIEW_SETTINGS, renderLod, 1, floorFactory,
    );
    return { project, modelRoot, helperRoot };
  }

  function signageSnapshot(root: THREE.Object3D) {
    const records: Array<Record<string, unknown>> = [];
    root.traverse((object) => {
      if (typeof object.userData.facadeSignageElementId !== 'string') return;
      records.push({
        id: object.userData.facadeSignageElementId,
        role: object.userData.facadeRole,
        text: object.userData.facadeSignText,
        illumination: object.userData.facadeSignIllumination,
        requestedLetterHeightMm: object.userData.requestedLetterHeightMm,
        letterHeightMm: object.userData.letterHeightMm,
        fittedTextWidthMm: object.userData.fittedTextWidthMm,
        glyph: object.userData.facadeSignGlyph,
        glyphIndex: object.userData.facadeSignGlyphIndex,
      });
    });
    return records.sort((first, second) => String(first.id).localeCompare(String(second.id)));
  }

  it('binds every facade mesh to resolved role colors/scalars and stable profile IDs', () => {
    const scene = buildFacadeScene('detailed');
    try {
      const profiles = resolveFacadeMaterialProfiles(
        scene.project.facade.materialPreset,
        scene.project.facade.glassType,
      );
      const seenRoles = new Set<string>();
      scene.modelRoot.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || typeof object.userData.facadeMaterialProfileId !== 'string'
          || object.userData.facadeRole === 'signage-glyph') return;
        const role = object.userData.facadeMaterialRole as keyof typeof profiles;
        const profile = profiles[role];
        expect(profile, `${object.name}:${String(role)}`).toBeDefined();
        const material = object.material as THREE.MeshPhysicalMaterial;
        expect(object.userData.facadeMaterialProfileId).toBe(profile.id);
        expect(material.userData.facadeMaterialProfileId).toBe(profile.id);
        expect(`#${material.color.getHexString()}`).toBe(profile.baseTint);
        expect(material.roughness).toBeCloseTo(profile.roughness, 8);
        expect(material.metalness).toBeCloseTo(profile.metalness, 8);
        expect(material.clearcoat).toBeCloseTo(profile.clearcoat, 8);
        expect(material.envMapIntensity).toBeCloseTo(profile.environmentIntensity, 8);
        seenRoles.add(role);
      });
      expect(seenRoles).toEqual(new Set(['panel', 'frame', 'accent', 'glass', 'gasket', 'metal', 'soffit']));
      let facadeRoot: THREE.Object3D | undefined;
      scene.modelRoot.traverse((object) => {
        if (!facadeRoot && object.userData.facadeDesign === true) facadeRoot = object;
      });
      expect(facadeRoot?.userData.facadeMaterialProfileIds).toEqual(Object.values(profiles).map((profile) => profile.id));
    } finally {
      disposeTree(scene.modelRoot);
      disposeTree(scene.helperRoot);
    }
  });

  it.each(['fast', 'detailed'] as const)('uses explicit authored accent tint only in %s, with all role geometry and non-target material scalars exact', (lod) => {
    const common = { materialPreset: 'timber' as const, accentColor: '#6b452b' };
    const a = buildFacadeScene(lod, 'none', common, 'explicit-accent-fixture');
    const b = buildFacadeScene(lod, 'none', { ...common, authoredAccentTintV1: FACADE_ACCENT_TINT_AUTHORITY_V1 }, 'explicit-accent-fixture');
    const capture = (root: THREE.Group) => {
      const rows: { mesh: THREE.Mesh; material: THREE.MeshPhysicalMaterial }[] = [];
      root.updateMatrixWorld(true);
      root.traverse((o) => {
        if (o instanceof THREE.Mesh && (typeof o.userData.facadeMaterialProfileId === 'string' || o.userData.facadeDesign === true || o.userData.facadeCornerClosure === true)) {
          if (o.material instanceof THREE.MeshPhysicalMaterial) rows.push({ mesh: o, material: o.material });
        }
      });
      return rows;
    };
    try {
      const old = capture(a.modelRoot), next = capture(b.modelRoot);
      expect(next.length).toBe(old.length);
      expect(old.length).toBeGreaterThan(3);
      let targets = 0;
      for (let i = 0; i < old.length; i += 1) {
        const x = old[i], y = next[i];
        expect(y.mesh.name).toBe(x.mesh.name);
        expect(y.mesh.matrixWorld.elements).toEqual(x.mesh.matrixWorld.elements);
        expect(y.mesh.geometry.getAttribute('position').array).toEqual(x.mesh.geometry.getAttribute('position').array);
        expect(y.mesh.geometry.index?.array).toEqual(x.mesh.geometry.index?.array);
        expect(y.material.name).toBe(x.material.name);
        expect(y.material.roughness).toBe(x.material.roughness);
        expect(y.material.metalness).toBe(x.material.metalness);
        expect(y.material.clearcoat).toBe(x.material.clearcoat);
        expect(y.material.envMapIntensity).toBe(x.material.envMapIntensity);
        expect(y.material.map?.name).toBe(x.material.map?.name);
        expect(y.material.normalMap?.name).toBe(x.material.normalMap?.name);
        expect(y.material.roughnessMap?.name).toBe(x.material.roughnessMap?.name);
        if (x.material.userData.facadeMaterialRole === 'accent') {
          targets += 1;
          expect(x.material.color.getHexString()).toBe('c18b54');
          expect(y.material.color.getHexString()).toBe('6b452b');
          expect(y.material.userData.facadeMaterialTintAuthority).toBe('authored-accent-v1');
          expect(y.material.userData.facadeMaterialBaseTint).toBe('#c18b54');
          expect(y.material.userData.facadeMaterialEffectiveTint).toBe('#6b452b');
        } else {
          expect(y.material.color.getHexString()).toBe(x.material.color.getHexString());
          expect(y.material.userData.facadeMaterialTintAuthority).toBeUndefined();
        }
      }
      expect(targets).toBeGreaterThan(0);
      expect(signageSnapshot(b.modelRoot)).toEqual(signageSnapshot(a.modelRoot));
    } finally {
      for (const scene of [a, b]) { disposeTree(scene.modelRoot); disposeTree(scene.helperRoot); }
    }
  });

  it.each(['none', 'backlit', 'halo', 'projected'] as const)('keeps %s signage measured and identical in fast/detail', (illumination) => {
    const fast = buildFacadeScene('fast', illumination);
    const detailed = buildFacadeScene('detailed', illumination);
    try {
      const fastSnapshot = signageSnapshot(fast.modelRoot);
      expect(fastSnapshot.length).toBeGreaterThanOrEqual(6);
      expect(signageSnapshot(detailed.modelRoot)).toEqual(fastSnapshot);
      const root = fastSnapshot.find((record) => record.role === 'signage');
      expect(root).toEqual(expect.objectContaining({
        text: 'STORE',
        illumination,
        requestedLetterHeightMm: expect.any(Number),
        letterHeightMm: expect.any(Number),
        fittedTextWidthMm: expect.any(Number),
      }));
      expect(fastSnapshot.filter((record) => record.role === 'signage-glyph').map((record) => record.glyph).join('')).toBe('STORE');
      expect(new Set(fastSnapshot.map((record) => record.id)).size).toBe(fastSnapshot.length);
      let fastSignRoot: THREE.Object3D | undefined;
      let detailedSignRoot: THREE.Object3D | undefined;
      fast.modelRoot.traverse((object) => {
        if (!fastSignRoot && object.userData.facadeRole === 'signage') fastSignRoot = object;
      });
      detailed.modelRoot.traverse((object) => {
        if (!detailedSignRoot && object.userData.facadeRole === 'signage') detailedSignRoot = object;
      });
      expect(fastSignRoot?.scale.x).toBe(-1);
      expect(detailedSignRoot?.scale.x).toBe(-1);
      expect(fastSignRoot?.userData).toEqual(expect.objectContaining({
        facadeSignReadingFace: 'exterior',
        facadeSignExteriorScaleX: -1,
      }));
    } finally {
      disposeTree(fast.modelRoot);
      disposeTree(fast.helperRoot);
      disposeTree(detailed.modelRoot);
      disposeTree(detailed.helperRoot);
    }
  });

  it('preserves signage semantic IDs, counts and millimetres in detailed export staging and GLB extras', async () => {
    class FacadeFileReader {
      result: ArrayBuffer | string | null = null;
      onloadend: (() => void) | null = null;

      readAsArrayBuffer(blob: Blob) {
        void blob.arrayBuffer().then((buffer) => {
          this.result = buffer;
          this.onloadend?.();
        });
      }
    }
    vi.stubGlobal('FileReader', FacadeFileReader);
    const viewport = buildFacadeScene('detailed');
    const exported = await createDetailedExportScene({
      project: viewport.project,
      levels: [level],
      activeLevelId: level.id,
      zones: [],
      fixtures: [],
      fixtureTypes: [],
      obstacles: [],
      walls: [],
      openings: [],
      ceilings: [],
      materials: DEFAULT_MATERIALS,
      assets: [],
      viewSettings: DEFAULT_VIEW_SETTINGS,
      loadGltfScene: async () => new THREE.Group(),
      floorMaterialFactory: floorFactory,
    });
    const viewportSnapshot = signageSnapshot(viewport.modelRoot);
    const exportSnapshot = signageSnapshot(exported.root);
    expect(exportSnapshot).toEqual(viewportSnapshot);
    let signageRoot: THREE.Object3D | undefined;
    exported.root.traverse((object) => {
      if (!signageRoot && object.name.startsWith('Facade_Signage_')) signageRoot = object;
    });
    expect(signageRoot).toBeDefined();
    const isolatedRoot = new THREE.Group();
    isolatedRoot.name = 'FacadeSignageGlbParity';
    if (signageRoot) isolatedRoot.add(signageRoot.clone(true));
    isolatedRoot.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const material = (object.material as THREE.MeshPhysicalMaterial).clone();
      material.map = null;
      material.roughnessMap = null;
      material.normalMap = null;
      material.metalnessMap = null;
      object.material = material;
    });
    const staging = createGlbExportStaging(isolatedRoot, createLevelPresentationState());
    try {
      expect(signageSnapshot(staging.root)).toEqual(viewportSnapshot);
      const blob = await exportGlbFromStaging(staging, new GLTFExporter());
      const buffer = await blob.arrayBuffer();
      const header = new DataView(buffer);
      const jsonLength = header.getUint32(12, true);
      const json = JSON.parse(new TextDecoder().decode(buffer.slice(20, 20 + jsonLength)).trim()) as {
        nodes: Array<{ name?: string; extras?: Record<string, unknown> }>;
        materials?: Array<{ name?: string; extras?: Record<string, unknown> }>;
      };
      const signageNode = json.nodes.find((node) => node.name?.startsWith('Facade_Signage_'));
      const storeGlyphs = json.nodes.filter((node) => node.extras?.facadeRole === 'signage-glyph');
      expect(signageNode?.extras).toEqual(expect.objectContaining({
        facadeSignText: 'STORE',
        facadeSignIllumination: 'halo',
        letterHeightMm: expect.any(Number),
        fittedTextWidthMm: expect.any(Number),
        sourceGeometryUnit: 'mm',
      }));
      expect(storeGlyphs.map((node) => node.extras?.facadeSignGlyph).join('')).toBe('STORE');
      expect(storeGlyphs.every((node) => typeof node.extras?.facadeDerivedMaterialId === 'string'
        && typeof node.extras?.facadeSourceMaterialProfileId === 'string')).toBe(true);
      expect(json.materials?.some((material) => typeof material.extras?.facadeDerivedMaterialId === 'string'
        && typeof material.extras?.facadeSourceMaterialProfileId === 'string')).toBe(true);
    } finally {
      vi.unstubAllGlobals();
      exported.dispose();
      disposeTree(viewport.modelRoot);
      disposeTree(viewport.helperRoot);
    }
  });
});

describe('ThreePreview authored facade mother-material regression', () => {
  it('preserves window sill/head partitions through design, assembly and shell generation', () => {
    const project: StoreProject = {
      ...createDefaultProject('retail'),
      frontage: 12,
      depth: 10,
      shellPolygon: [{ x: 0, y: 0 }, { x: 12, y: 0 }, { x: 12, y: 10 }, { x: 0, y: 10 }],
    };
    const level: Level = { id: 'active', name: 'Ground', elevation: 0, height: project.ceilingHeight, locked: false };
    const wall: Wall = {
      ...createWall(project, { x: 12, y: 10 }, { x: 0, y: 10 }, level.id),
      id: 'authored-regression-facade-wall',
    };
    const windowOpening: Opening = {
      ...createOpening(wall, 'window'),
      id: 'authored-regression-facade-window',
      offset: 5,
      width: 1.4,
      sillHeight: 0.9,
      height: 1.2,
    };
    const designResult = deriveFacadeDesign({ project, level, walls: [wall], openings: [windowOpening] });
    expect(designResult.ok).toBe(true);
    if (!designResult.ok) throw new Error('Authored ThreePreview facade fixture must derive.');
    const elevation = designResult.design.facadeElevations.find((candidate) => (
      candidate.openings.some((opening) => opening.sourceOpeningId === windowOpening.id)
    ))!;
    const projection = elevation.openings.find((opening) => opening.sourceOpeningId === windowOpening.id)!;
    expect(elevation.bays.some((bay) => bay.role === 'opening')).toBe(true);

    const { modelRoot, helperRoot } = buildExteriorShellScene3D(project, [], {
      walls: [wall],
      openings: [windowOpening],
    });
    try {
      const aperture: FacadeSceneRectMm3D = {
        xMm: projection.startStationMm,
        yMm: projection.bottomMm,
        widthMm: projection.widthMm,
        heightMm: projection.heightMm,
      };
      const partitions = facadeAssemblyMeshesThreePreview(modelRoot).filter((mesh) => (
        mesh.userData.facadeElevationId === elevation.id
        && mesh.userData.facadeAssemblyLayer === 'envelope-partition'
      ));
      expect(partitions.length).toBeGreaterThan(0);
      expect(partitions.every((mesh) => facadeRectOverlapAreaMm2ThreePreview(
        mesh.userData.facadeAssemblyRectMm as FacadeSceneRectMm3D,
        aperture,
      ) === 0)).toBe(true);
      expect(partitions.some((mesh) => facadeRectOverlapAreaMm2ThreePreview(
        mesh.userData.facadeAssemblyRectMm as FacadeSceneRectMm3D,
        { xMm: aperture.xMm, yMm: 0, widthMm: aperture.widthMm, heightMm: aperture.yMm },
      ) > 0)).toBe(true);
      expect(partitions.some((mesh) => facadeRectOverlapAreaMm2ThreePreview(
        mesh.userData.facadeAssemblyRectMm as FacadeSceneRectMm3D,
        {
          xMm: aperture.xMm,
          yMm: aperture.yMm + aperture.heightMm,
          widthMm: aperture.widthMm,
          heightMm: elevation.heightMm - aperture.yMm - aperture.heightMm,
        },
      ) > 0)).toBe(true);

      const shellRoles = new Set<string>();
      modelRoot.traverse((object) => {
        if (!(object instanceof THREE.Mesh) || object.userData.exteriorOpeningVerticalSolid !== true) return;
        const sourceOpeningIds = object.userData.sourceOpeningIds as string[] | undefined;
        if (sourceOpeningIds?.includes(windowOpening.id)) shellRoles.add(object.userData.exteriorOpeningVerticalRole as string);
      });
      expect(shellRoles).toEqual(new Set(['sill', 'lintel']));
    } finally {
      disposeTree(modelRoot);
      disposeTree(helperRoot);
    }
  });
});

describe('ThreePreview continuous signage and glazed elevator refinement', () => {
  const floorFactory = () => new THREE.MeshStandardMaterial({ color: '#ffffff' });

  function buildRefinedFacade(renderLod: 'fast' | 'detailed', signText = 'STORE景🏬') {
    const source = createDefaultProject('retail');
    const project: StoreProject = {
      ...source,
      frontage: 14,
      depth: 10,
      ceilingHeight: 3.2,
      facade: normalizeFacadeSpecification({ ...source.facade, signText, signIllumination: 'halo' }),
    };
    const level: Level = { id: 'sign-level', name: 'Ground', elevation: 0, height: 3.2, locked: false };
    const modelRoot = new THREE.Group();
    const helperRoot = new THREE.Group();
    buildStackedStoreModel(
      modelRoot, helperRoot, project, [level], level.id, [], [], [], [], [], [], DEFAULT_MATERIALS,
      DEFAULT_VIEW_SETTINGS, renderLod, 1, floorFactory,
    );
    return { modelRoot, helperRoot };
  }

  function refinedElevatorSnapshot(root: THREE.Object3D) {
    const records: Array<Record<string, unknown>> = [];
    root.traverse((object) => {
      if (object.userData.verticalKind !== 'elevator') return;
      if (object.userData.shaftGlazingContinuous !== true
        && object.userData.elevatorLandingFaceRole !== 'threshold-nosing'
        && object.userData.verticalRole !== 'elevator-floor-indicator') return;
      records.push({
        id: object.userData.verticalElementId,
        role: object.userData.verticalRole ?? object.userData.elevatorLandingFaceRole,
        face: object.userData.shaftGlazingFace,
        spanMm: object.userData.shaftGlazingSpanMm,
        widthMm: object.userData.widthMm ?? object.userData.thresholdNosingWidthMm,
        heightMm: object.userData.heightMm ?? object.userData.thresholdNosingHeightMm,
      });
    });
    return records.sort((first, second) => String(first.id).localeCompare(String(second.id)));
  }

  it('uses continuous channel-letter paths and deterministic Unicode fallback with stable face/return IDs', () => {
    const fast = buildRefinedFacade('fast');
    const detailed = buildRefinedFacade('detailed');
    try {
      const snapshot = (root: THREE.Object3D) => {
        const records: Array<Record<string, unknown>> = [];
        root.traverse((object) => {
          if (!['signage-glyph', 'signage-glyph-return'].includes(object.userData.facadeRole as string)) return;
          records.push({
            id: object.userData.facadeSignageElementId,
            role: object.userData.facadeRole,
            glyph: object.userData.facadeSignGlyph,
            glyphIndex: object.userData.facadeSignGlyphIndex,
            style: object.userData.facadeSignGlyphStyle,
            fallback: object.userData.facadeSignGlyphFallback,
            pathCount: object.userData.facadeSignStrokePathCount,
            advanceMm: object.userData.glyphAdvanceMm,
          });
          expect(object).toBeInstanceOf(THREE.Mesh);
          expect((object as THREE.Mesh).geometry.getAttribute('position').count).toBeGreaterThan(20);
        });
        return records.sort((first, second) => String(first.id).localeCompare(String(second.id)));
      };
      const fastSnapshot = snapshot(fast.modelRoot);
      expect(snapshot(detailed.modelRoot)).toEqual(fastSnapshot);
      expect(fastSnapshot).toHaveLength(14);
      expect(fastSnapshot.every((record) => record.style === 'continuous-channel-stroke-v1')).toBe(true);
      expect(fastSnapshot.filter((record) => record.role === 'signage-glyph').map((record) => record.glyph).join('')).toBe('STORE景🏬');
      expect(fastSnapshot.filter((record) => ['景', '🏬'].includes(record.glyph as string))
        .every((record) => record.fallback === 'unicode-codepoint-frame-v1')).toBe(true);
      expect(new Set(fastSnapshot.map((record) => record.id)).size).toBe(fastSnapshot.length);
    } finally {
      disposeTree(fast.modelRoot);
      disposeTree(fast.helperRoot);
      disposeTree(detailed.modelRoot);
      disposeTree(detailed.helperRoot);
    }
  });

  it('uses deterministic non-periodic accent roughness without directional facade banding', () => {
    const scene = buildRefinedFacade('detailed', 'STORE');
    try {
      let signBand: THREE.Mesh | undefined;
      scene.modelRoot.traverse((object) => {
        if (!signBand && object instanceof THREE.Mesh && object.userData.facadeRole === 'sign-band') signBand = object;
      });
      expect(signBand).toBeDefined();
      const material = signBand!.material as THREE.MeshPhysicalMaterial;
      const roughnessMap = material.roughnessMap as THREE.DataTexture;
      expect(material.userData).toEqual(expect.objectContaining({
        facadeNonPeriodicRoughness: true,
        facadeDirectionalBanding: false,
      }));
      expect(roughnessMap.userData).toEqual(expect.objectContaining({
        facadeNonPeriodicRoughness: true,
        tileable: false,
        directionalBanding: false,
      }));
      expect(roughnessMap.wrapS).toBe(THREE.ClampToEdgeWrapping);
      expect(roughnessMap.wrapT).toBe(THREE.ClampToEdgeWrapping);
      expect(roughnessMap.generateMipmaps).toBe(false);
      expect(roughnessMap.userData).toEqual(expect.objectContaining({
        deterministicCpuMipChain: true,
        deterministicCpuMipFilter: 'linear-data',
        deterministicCpuMipLevelCount: 8,
        driverMipmapGenerationSkipped: true,
      }));
      const mipmaps = roughnessMap.mipmaps as THREE.CompressedTextureMipmap[];
      expect(mipmaps.map((level) => [level.width, level.height])).toEqual([
        [128, 32], [64, 16], [32, 8], [16, 4], [8, 2], [4, 1], [2, 1], [1, 1],
      ]);
      expect(mipmaps.at(-1)!.data).toHaveLength(4);
      const data = (roughnessMap.image as { data: Uint8Array }).data;
      expect(new Set(Array.from(data.filter((_value, index) => index % 4 === 1))).size).toBeGreaterThan(16);
      const firstMip = mipmaps[1].data;
      const expectedFirstGreen = Math.round((data[1] + data[5] + data[128 * 4 + 1] + data[129 * 4 + 1]) / 4);
      expect(firstMip[1]).toBe(expectedFirstGreen);
      expect(Array.from(data.slice(0, 4))).not.toEqual(Array.from(data.slice((128 - 1) * 4, 128 * 4)));
    } finally {
      disposeTree(scene.modelRoot);
      disposeTree(scene.helperRoot);
    }
  });

  it('keeps continuous glazed shaft, landing nosing and enlarged floor indicators identical in fast/detail/GLB staging', () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [
      { id: 'ev-low', name: '1階', elevation: 0, height: 3.2, locked: false },
      { id: 'ev-high', name: '2階', elevation: 3.2, height: 3.2, locked: false },
    ];
    const elevator: VerticalConnection = {
      id: 'ev-refined', name: 'ガラスEV', kind: 'elevator', fromLevelId: 'ev-low', toLevelId: 'ev-high',
      from: { x: 7, y: 4 }, to: { x: 7.01, y: 4.01 }, width: 2, depth: 2,
      elevatorSpecification: { shaftWidth: 2, shaftDepth: 2, carClearWidth: 1.4, carClearDepth: 1.4, doorClearWidth: 0.9, frontClearDepth: 1.5 },
      direction: 'both', accessible: true, locked: false,
    };
    const build = (renderLod: 'fast' | 'detailed') => {
      const modelRoot = new THREE.Group();
      const helperRoot = new THREE.Group();
      buildStackedStoreModel(
        modelRoot, helperRoot, project, levels, levels[0].id, [], [], [], [], [], [], DEFAULT_MATERIALS,
        DEFAULT_VIEW_SETTINGS, renderLod, 1, floorFactory, undefined, [elevator],
      );
      return { modelRoot, helperRoot };
    };
    const fast = build('fast');
    const detailed = build('detailed');
    const staging = createGlbExportStaging(detailed.modelRoot, createLevelPresentationState());
    try {
      const detailedSnapshot = refinedElevatorSnapshot(detailed.modelRoot);
      expect(refinedElevatorSnapshot(fast.modelRoot)).toEqual(detailedSnapshot);
      expect(refinedElevatorSnapshot(staging.root)).toEqual(detailedSnapshot);
      expect(detailedSnapshot.filter((record) => record.role === 'elevator-threshold-nosing')).toHaveLength(2);
      expect(detailedSnapshot.filter((record) => record.role === 'elevator-floor-indicator')).toHaveLength(2);
      expect(detailedSnapshot.filter((record) => record.face === 'left' || record.face === 'right' || record.face === 'back').length).toBeGreaterThanOrEqual(6);
      const overrunGlass: THREE.Mesh[] = [];
      detailed.modelRoot.traverse((object) => {
        if (object instanceof THREE.Mesh && object.userData.verticalRole?.toString().startsWith('overrun-')
          && object.userData.shaftGlazingFace) overrunGlass.push(object);
      });
      expect(overrunGlass).toHaveLength(3);
      overrunGlass.forEach((mesh) => {
        const material = mesh.material as THREE.MeshPhysicalMaterial;
        expect(material.transparent).toBe(true);
        expect(material.transmission).toBeGreaterThanOrEqual(0.55);
        expect(mesh.castShadow).toBe(false);
      });
    } finally {
      staging.dispose();
      disposeTree(fast.modelRoot);
      disposeTree(fast.helperRoot);
      disposeTree(detailed.modelRoot);
      disposeTree(detailed.helperRoot);
    }
  });
});

import { firstLiveProgramProfile } from './ThreePreview';
describe('first live GPU-program telemetry', () => {
  it('reports only added program identities', () => {
    expect(firstLiveProgramProfile(new Set([1]), [{id: 1,name:'surface'}, {id: 2,name:'depth'}, {id:3,name:'blur'}])).toEqual({before:1,after:3,added:[{id:2,name:'depth'},{id:3,name:'blur'}]});
    expect(firstLiveProgramProfile(new Set([1]), [{id:1}])?.added).toEqual([]);
    expect(firstLiveProgramProfile(undefined, [])).toBeNull();
  });
});

describe('bounded built-in native viewing previews', () => {
  it('admits only canonical linked bundles on the active floor and selects one HR near plus one stove far', () => {
    const hr = builtinAssetForPreset('hoshizaki-hr75bt3')!;
    const stove = builtinAssetForPreset('maruzen-m822e')!;
    const custom: AssetModel = { ...hr, id:'custom', storageKey:'custom' };
    const types: FixtureTypeDefinition[] = [hr, stove, custom].map((asset, index) => ({id:'t'+index,name:'fixture',width:1,depth:1,height:1,assetModelId:asset.id,frontClearance:0,sideClearance:0,utilities:[]}));
    const all = [0,1,0,2,1].map((type,index) => ({ ...createFixture('custom', 1+index, 1, index===4?'inactive':'active'),id:'f'+index,fixtureTypeId:'t'+type }));
    const requests = fastBuiltinFixtureImportRequests(all,types,[hr,stove,custom],'active');
    expect(requests.map(request=>[request.fixture.id, request.asset?.storageKey])).toEqual([['f1',builtinAssetForPreset('maruzen-m822e','far')?.storageKey],['f0',hr.storageKey]]);
    expect(requests.reduce((n,request)=>n+(request.asset?.byteLength??0),0)).toBe(296628);
    expect(fixtureImportRequestsForLod('fast',all,types,[hr,stove,custom])).toEqual([]);
    expect(fastBuiltinFixtureImportRequests(all,types,[{...hr,byteLength:hr.byteLength+1},stove,custom],'active').map(request=>request.fixture.id)).toEqual(['f1']);
  });
});

describe('practical bounded native viewport priority', () => {
  it('prefers smaller opaque stove/rack/worktable previews over dense native refrigeration when budgets conflict', () => {
    const ids=['hoshizaki-hr75bt3','tanico-tre-wt180nb','maruzen-m822e','tanico-tre-pr-150','hoshizaki-ssb48dt'];
    const assets=ids.map(id=>builtinAssetForPreset(id)!);
    const types:FixtureTypeDefinition[]=assets.map((asset,index)=>({id:'t'+index,name:'fixture',width:1,depth:1,height:1,assetModelId:asset.id,frontClearance:0,sideClearance:0,utilities:[]}));
    const fixtures=types.map((type,index)=>({...createFixture('custom',index+1,1,'active'),id:'fixture-'+index,fixtureTypeId:type.id}));
    const requests=fastBuiltinFixtureImportRequests(fixtures,types,assets,'active');
    expect(requests.slice(0,3).map(request=>request.asset?.storageKey)).toEqual(['maruzen-m822e','tanico-tre-pr-150','tanico-tre-wt180nb'].map(id=>builtinAssetForPreset(id,'far')?.storageKey));
    expect(requests).toHaveLength(5);
    expect(requests.slice(0,3).reduce((n,r)=>n+(r.asset?.byteLength??0),0)).toBe(88812);
    expect(requests.reduce((n,r)=>n+(r.asset?.byteLength??0),0)).toBe(152756);
    expect(requests[3].asset?.storageKey).toBe(builtinAssetForPreset('hoshizaki-hr75bt3','far')?.storageKey);
    expect(requests[4].asset?.storageKey).toBe(builtinAssetForPreset('hoshizaki-ssb48dt','far')?.storageKey);
    expect(builtinManifestForPreset('tanico-tre-pr-150','far')?.revision).toBe('0.1.1');
    expect(builtinManifestForPreset('tanico-tre-wt180nb','far')?.revision).toBe('0.1.1');
    const noHr=fastBuiltinFixtureImportRequests(fixtures.filter(f=>f.id!=='fixture-0'),types,assets,'active');
    expect(noHr).toHaveLength(4);
    expect(noHr[3].asset?.storageKey).toBe(builtinAssetForPreset('hoshizaki-ssb48dt','far')?.storageKey);
    expect(noHr.reduce((n,r)=>n+(r.asset?.byteLength??0),0)).toBe(126780);
    const ssbOnly=fastBuiltinFixtureImportRequests(fixtures.filter(f=>f.id==='fixture-4'),types,assets,'active');
    expect(ssbOnly[0].asset?.storageKey).toBe(builtinAssetForPreset('hoshizaki-ssb48dt','far')?.storageKey);
    const sink=builtinAssetForPreset('maruzen-bsm1-126rn')!;
    const sinkType={...types[0],id:'sink-type',assetModelId:sink.id};
    const sinkFixture={...fixtures[0],id:'sink-fixture',fixtureTypeId:sinkType.id};
    const allSix=fastBuiltinFixtureImportRequests([...fixtures,sinkFixture],[...types,sinkType],[...assets,sink],'active');
    expect(allSix).toHaveLength(6);
    expect(allSix.some(r=>r.asset?.storageKey===builtinAssetForPreset('maruzen-bsm1-126rn','far')?.storageKey)).toBe(true);
    expect(allSix.some(r=>r.asset?.storageKey===builtinAssetForPreset('hoshizaki-ssb48dt','far')?.storageKey)).toBe(true);
    expect(allSix.reduce((n,r)=>n+(r.asset?.byteLength??0),0)).toBe(184640);
    const ikea=builtinAssetForPreset('ikea-sandsberg-09420394-black')!;
    const ikeaType={...types[0],id:'ikea-type',assetModelId:ikea.id};
    const ikeaFixture={...fixtures[0],id:'ikea-fixture',fixtureTypeId:ikeaType.id,assetPresetId:'ikea-sandsberg-09420394-black'};
    const allSeven=fastBuiltinFixtureImportRequests([...fixtures,sinkFixture,ikeaFixture],[...types,sinkType,ikeaType],[...assets,sink,ikea],'active');
    expect(allSeven).toHaveLength(7);expect(allSeven.reduce((n,r)=>n+(r.asset?.byteLength??0),0)).toBe(199488);
    expect(allSeven.at(-1)?.asset?.storageKey).toBe(builtinAssetForPreset('ikea-sandsberg-09420394-black','far')?.storageKey);
    const chair=builtinAssetForPreset('ikea-sandsberg-chair-80605430-black')!;
    const chairType={...types[0],id:'chair-type',assetModelId:chair.id};
    const chairFixture={...fixtures[0],id:'chair-fixture',kind:'chair' as const,fixtureTypeId:chairType.id,assetPresetId:'ikea-sandsberg-chair-80605430-black'};
    const allEight=fastBuiltinFixtureImportRequests([...fixtures,sinkFixture,ikeaFixture,chairFixture],[...types,sinkType,ikeaType,chairType],[...assets,sink,ikea,chair],'active');
    expect(allEight).toHaveLength(8);expect(allEight.reduce((n,r)=>n+(r.asset?.byteLength??0),0)).toBe(226220);
    expect(allEight.at(-1)?.asset?.storageKey).toBe(builtinAssetForPreset('ikea-sandsberg-chair-80605430-black','far')?.storageKey);
    expect(builtinManifestForPreset('ikea-sandsberg-chair-80605430-black','far')?.revision).toBe('0.1.2');
    const repeats=[1,2,3].map(i=>({...chairFixture,id:'chair-repeat-'+i}));
    const repeatPlan=planFastBuiltinFixtureImports([...fixtures,sinkFixture,ikeaFixture,chairFixture,...repeats],[...types,sinkType,ikeaType,chairType],[...assets,sink,ikea,chair],'active');
    expect(repeatPlan.requests).toHaveLength(11);expect(repeatPlan.requests.slice(0,8).map(r=>r.fixture.id)).toEqual(allEight.map(r=>r.fixture.id));
    expect(repeatPlan.requests.slice(8).map(r=>r.fixture.id)).toEqual(repeats.map(r=>r.id));
    expect(repeatPlan.requests.reduce((n,r)=>n+(r.asset?.byteLength??0),0)).toBe(306416);
    expect(repeatPlan.budgetSkippedFixtureIds).toEqual([]);
    const many=Array.from({length:20},(_,i)=>({...chairFixture,id:'chair-'+String(i).padStart(2,'0')}));
    const capped=planFastBuiltinFixtureImports(many,[chairType],[chair],'active');
    expect(capped.requests).toHaveLength(11);expect(capped.budgetSkippedFixtureIds).toHaveLength(9);
    expect(capped.requests.every(r=>r.asset?.storageKey===builtinAssetForPreset('ikea-sandsberg-chair-80605430-black','far')?.storageKey)).toBe(true);
    const duplicate=planFastBuiltinFixtureImports([chairFixture,{...chairFixture,levelId:'inactive'}],[chairType],[chair],'active');
    expect(duplicate.requests).toEqual([]);expect(duplicate.duplicateFixtureIds).toEqual([chairFixture.id]);
    // Reserve a distinct chair before investing the dense refrigerator near geometry.
    const fairness=fastBuiltinFixtureImportRequests([fixtures[0],chairFixture],[types[0],chairType],[assets[0],chair],'active');
    expect(fairness.map(r=>r.asset?.storageKey)).toEqual([builtinAssetForPreset('hoshizaki-hr75bt3','far')?.storageKey,builtinAssetForPreset('ikea-sandsberg-chair-80605430-black','far')?.storageKey]);
    const historicalChair=builtinAssetForPreset('ikea-sandsberg-chair-80605430-black','near','0.1.2')!;
    const historicalType={...chairType,assetModelId:historicalChair.id};
    expect(fastBuiltinFixtureImportRequests([chairFixture],[historicalType],[historicalChair],'active')[0].asset?.storageKey).toBe(builtinAssetForPreset('ikea-sandsberg-chair-80605430-black','far')?.storageKey);
    const failedChair=builtinAssetForPreset('ikea-sandsberg-chair-80605430-black','near','0.1.0')!;
    expect(fastBuiltinFixtureImportRequests([chairFixture],[{...chairType,assetModelId:failedChair.id}],[failedChair],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([chairFixture],[historicalType],[{...historicalChair,storageKey:'spoof'}],'active')).toEqual([]);
    const pos=builtinAssetForPreset('teraoka-web3800p-g3-customer104')!;
    const posType={...types[0],id:'pos-type',assetModelId:pos.id};
    const support={...createFixture('counter',2,2,'active'),id:'pos-support',x:1,y:1,width:1.5,depth:1,height:.85,placementMode:'floor' as const};
    const posFixture={...createFixture('register',2,2,'active'),id:'pos-native',x:1.5,y:1.3,width:.36,depth:.368,height:.332,assetPresetId:'teraoka-web3800p-g3-customer104',fixtureTypeId:posType.id,placementMode:'surface' as const,supportFixtureId:support.id};
    const posRequest=fastBuiltinFixtureImportRequests([support,posFixture],[posType],[pos],'active');
    expect(posRequest).toHaveLength(1);expect(posRequest[0].asset?.storageKey).toBe(builtinAssetForPreset('teraoka-web3800p-g3-customer104','far')?.storageKey);
    const oldPos=builtinAssetForPreset('teraoka-web3800p-g3-customer104','near','0.1.0')!;
    const historicalPosType={...posType,id:'old-pos-type',assetModelId:oldPos.id};
    const historicalPosFixture={...posFixture,id:'old-pos-native',x:1.95,fixtureTypeId:historicalPosType.id};
    const mixedPos=fastBuiltinFixtureImportRequests([support,posFixture,historicalPosFixture],[posType,historicalPosType],[pos,oldPos],'active');
    expect(mixedPos).toHaveLength(2);
    expect(mixedPos.find(r=>r.fixture.id===posFixture.id)?.asset?.storageKey).toBe(builtinAssetForPreset('teraoka-web3800p-g3-customer104','far','0.1.1')?.storageKey);
    expect(mixedPos.find(r=>r.fixture.id===historicalPosFixture.id)?.asset?.storageKey).toBe(builtinAssetForPreset('teraoka-web3800p-g3-customer104','far','0.1.0')?.storageKey);
    expect(mixedPos.reduce((n,r)=>n+(r.asset?.byteLength??0),0)).toBe(21444);
    expect(fastBuiltinFixtureImportRequests([posFixture],[posType],[pos],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([support,{...posFixture,placementMode:'floor'}],[posType],[pos],'active')).toEqual([]);
    const tic=builtinAssetForPreset('tanico-tic-a2cpi')!;
    const ticType={...posType,id:'tic-type',assetModelId:tic.id,width:.3,depth:.45,height:.125};
    const ticFixture={...posFixture,id:'tic-native',fixtureTypeId:ticType.id,assetPresetId:'tanico-tic-a2cpi',width:.3,depth:.45,height:.125};
    expect(fastBuiltinFixtureImportRequests([support,ticFixture],[ticType],[tic],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset('tanico-tic-a2cpi','far')?.storageKey);
    expect(fastBuiltinFixtureImportRequests([ticFixture],[ticType],[tic],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([support,{...ticFixture,x:20}],[ticType],[tic],'active')).toEqual([]);
    const toto=builtinAssetForPreset('toto-ls705-nw1')!,totoType={...posType,id:'toto-type',assetModelId:toto.id,width:.4,depth:.4,height:.125};
    const totoFixture={...ticFixture,id:'toto-native',fixtureTypeId:totoType.id,assetPresetId:'toto-ls705-nw1',width:.4,depth:.4,height:.125};
    expect(fastBuiltinFixtureImportRequests([support,totoFixture],[totoType],[toto],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset('toto-ls705-nw1','far')?.storageKey);
    expect(fastBuiltinFixtureImportRequests([totoFixture],[totoType],[toto],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([support,{...totoFixture,x:20}],[totoType],[toto],'active')).toEqual([]);
    // The authoritative detailed/export path continues using the original linked near media.
    expect(fixtureImportRequestsForLod('detailed',fixtures,types,assets).map(r=>r.asset?.id)).toEqual(assets.map(asset=>asset.id));
  });
  it('settles one optional preview at a time and does not start new work after cancellation', async () => {
    let active=0,peak=0,cancelled=false;const started:number[]=[];
    const results=await settleFastBuiltinPreviews([1,2,3,4],async request=>{started.push(request);active++;peak=Math.max(peak,active);await Promise.resolve();active--;if(request===2)throw new Error('failed');if(request===3)cancelled=true;},()=>cancelled);
    expect(started).toEqual([1,2,3]);expect(peak).toBe(1);expect(results.map(result=>result.status)).toEqual(['fulfilled','rejected','fulfilled']);
  });
});

describe('verified Nocria dual-side-pod wall indoor unit',()=>{
  it('gates exact dedicated closed body and real aligned host, rejects old generic/native mismatch and opening/FL conflicts',async()=>{
    const project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Ground',elevation:0,height:3.2,locked:false}];
    const wall={...createWall(project,{x:0,y:1},{x:6,y:1},'active'),id:'wall-nocria',thickness:.1,height:3.2,baseOffset:0};
    const fixture:Fixture={...createFixture('aircon',2,2,'active'),id:'nocria',x:2,y:.554,width:.798,depth:.396,height:.293,rotation:0,placementMode:'wall',hostWallId:wall.id,hostWallSide:-1,wallMountBaseElevation:1.9,assetPresetId:'fujitsu-as-x404r2',shapeKey:'aircon-wall-dual-side-pods',fixtureTypeId:'type-nocria'};
    const near=builtinAssetForPreset('fujitsu-as-x404r2')!;
    const type:FixtureTypeDefinition={id:'type-nocria',name:'AS-X404R2W',width:.798,depth:.396,height:.293,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
    const context={walls:[wall],levels,ceilings:[],defaultStoreyHeight:3.2};
    const opening={...createOpening(wall,'window'),id:'conflict',offset:2.399,width:1,height:.4,sillHeight:1.85};
    expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset('fujitsu-as-x404r2','far')?.storageKey);
    for(const invalid of [{...fixture,shapeKey:'aircon-wall' as const},{...fixture,hostWallId:undefined},{...fixture,hostWallSide:1 as const},{...fixture,y:.559},{...fixture,rotation:180},{...fixture,wallMountBaseElevation:3.1},{...fixture,depth:.401},{...fixture,placementMode:'floor' as const}])expect(fastBuiltinFixtureImportRequests([invalid],[type],[near],'active',context)).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active',{...context,walls:[{...wall,levelId:'other'}]})).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active',{...context,openings:[opening]})).toEqual([]);
    const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_aircon-wall-dual-side-pods') as THREE.InstancedMesh;expect(mesh.count).toBe(1);
    for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
    const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
    for(const sx of [-1,1]){
      const ray=(mm:number)=>new THREE.Raycaster(new THREE.Vector3(sx,mm/293-.5,0),new THREE.Vector3(-sx,0,0)).intersectObject(local)[0];
      expect(ray(151).point.x*sx).toBeCloseTo(394/798,5);
      expect(ray(167).point.x*sx).toBeGreaterThan(396/798);
    }
    local.material.dispose();disposeTree(batch);
    for(const [lod,triangles,bytes]of [['near',1840,100200],['far',468,24336]] as const){
      const asset=builtinAssetForPreset('fujitsu-as-x404r2',lod,'0.1.2')!,buffer=await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
      expect(buffer.byteLength).toBe(bytes);const manifest=await authenticateVerifiedNativeAsset(buffer);expect(manifest?.placementMode).toBe('wall');
      const source=await parseImportedGltfBuffer(buffer);
      const imported=createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],[],1,[wall]);
      expect(imported.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:798,height:293,depth:396},importedAssetWallHostId:wall.id,importedAssetWorldBaseElevationMm:1900,importedAssetRenderedTriangleCount:triangles});
      expect(()=>createImportedFixtureRoot(source,{...fixture,shapeKey:'aircon-wall'},type,asset,project,levels,[fixture],[],1,[wall])).toThrow('壁掛け専用');
      for(const invalid of [{...fixture,y:.559},{...fixture,hostWallId:undefined},{...fixture,hostWallSide:1 as const},{...fixture,wallMountBaseElevation:3.1}])expect(()=>createImportedFixtureRoot(source,invalid,type,asset,project,levels,[invalid],[],1,[wall])).toThrow('有効な同階壁');
      expect(()=>createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],[],1,[wall],[opening])).toThrow('有効な同階壁');
      if(lod==='far'){
        prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:468,fastBuiltinBytes:24336});
        imported.traverse(o=>{if(o instanceof THREE.Mesh){expect(o.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((o.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}});
      }
      disposeTree(imported);disposeTree(source);
    }
  });
});

describe('verified authored wall host for the Panasonic native indoor unit',()=>{
  it('keeps far/near at original scale only with an aligned same-level authored host, including export placement checks',async()=>{
    const project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Ground',elevation:0,height:3.2,locked:false}];
    const wall={...createWall(project,{x:0,y:1},{x:6,y:1},'active'),id:'wall-host',thickness:.1,height:3.2,baseOffset:0};
    const fixture:Fixture={...createFixture('aircon',2,2,'active'),id:'hvac',x:2,y:.565,width:.799,depth:.385,height:.295,rotation:0,placementMode:'wall',hostWallId:wall.id,hostWallSide:-1,assetPresetId:'panasonic-cslx903d2',fixtureTypeId:'type-hvac'};
    const near=builtinAssetForPreset('panasonic-cslx903d2')!;
    const type:FixtureTypeDefinition={id:'type-hvac',name:'HVAC',width:.799,depth:.385,height:.295,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
    const context={walls:[wall],levels,ceilings:[],defaultStoreyHeight:3.2};
    expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset('panasonic-cslx903d2','far')?.storageKey);
    expect(fastBuiltinFixtureImportRequests([{...fixture,y:.60}],[type],[near],'active',context)).toEqual([]);
    for(const lod of ['near','far'] as const){
      const asset=builtinAssetForPreset('panasonic-cslx903d2',lod,'0.1.2')!;
      const buffer=await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
      const manifest=await authenticateVerifiedNativeAsset(buffer);expect(manifest?.placementMode).toBe('wall');expect(manifest?.revision).toBe('0.1.2');
      const source=await parseImportedGltfBuffer(buffer);
      const imported=createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],[],1,[wall]);
      expect(imported.userData.importedAssetFittedSizeMm).toEqual({width:799,depth:385,height:295});
      expect(imported.userData.importedAssetUniformScaleMicrounits).toBe(1000000);
      expect(imported.userData.importedAssetWallHostId).toBe(wall.id);expect(imported.userData.importedAssetWallHostSide).toBe(-1);
      expect(imported.userData.importedAssetInstallationStatus).toBe('unverified');
      const explicit={...fixture,wallMountBaseElevation:1.9};
      const mounted=createImportedFixtureRoot(source,explicit,type,asset,project,levels,[explicit],[],1,[wall]);
      expect(mounted.position.y).toBeCloseTo(1.9,6);disposeTree(mounted);
      expect(()=>createImportedFixtureRoot(source,{...fixture,wallMountBaseElevation:3.1},type,asset,project,levels,[fixture],[],1,[wall])).toThrow('有効な同階壁');
      expect(imported.userData.importedAssetRenderedTriangleCount).toBe(lod==='far'?104:488);
      for(const invalid of [{...fixture,hostWallId:undefined},{...fixture,hostWallSide:1 as const},{...fixture,y:.60},{...fixture,rotation:180}])expect(()=>createImportedFixtureRoot(source,invalid,type,asset,project,levels,[invalid],[],1,[wall])).toThrow('有効な同階壁');
      expect(()=>createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],[])).toThrow('有効な同階壁');
      expect(()=>createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],[],1,[{...wall,levelId:'other'}])).toThrow('有効な同階壁');
      if(lod==='far'){prepareFastBuiltinPreview(imported);expect(imported.userData.fastBuiltinDraws).toBe(3);expect(imported.userData.fastBuiltinRenderTriangles).toBe(104);}
      disposeTree(imported);disposeTree(source);
    }
  });
});

describe('verified authored ceiling host for the Mitsubishi decorative panel only',()=>{
  it('admits exact near/far only below a fully covering same-plane ceiling; rejects missing, partial and conflicting ceiling',async()=>{
    const project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Ground',elevation:0,height:3.2,locked:false}];
    const host:Ceiling={id:'host-ceiling',name:'Flat ceiling',levelId:'active',x:1,y:1,width:3,depth:3,elevation:2.7,thickness:.12,locked:false};
    const fixture:Fixture={...createFixture('aircon',2,2,'active'),id:'panel',x:1.6,y:1.6,width:.95,depth:.95,height:.04,rotation:45,placementMode:'ceiling',shapeKey:'aircon-cassette-panel',assetPresetId:'mitsubishi-pl-zrp80ea-plp-p160ewf-panel',fixtureTypeId:'type-panel'};
    const near=builtinAssetForPreset('mitsubishi-pl-zrp80ea-plp-p160ewf-panel')!;
    const type:FixtureTypeDefinition={id:'type-panel',name:'Ceiling panel only',width:.95,depth:.95,height:.04,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
    const ctx={walls:[],levels,ceilings:[host],defaultStoreyHeight:3.2};
    expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active')).toEqual([]);
    expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active',ctx)[0]?.asset?.storageKey).toBe(builtinAssetForPreset('mitsubishi-pl-zrp80ea-plp-p160ewf-panel','far')?.storageKey);
    for(const bad of [[],[{...host,width:1}],[{...host,levelId:'other'}],[host,{...host,id:'conflicting',elevation:2.6}]])expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active',{...ctx,ceilings:bad})).toEqual([]);
    for(const lod of ['near','far'] as const){
      const asset=builtinAssetForPreset('mitsubishi-pl-zrp80ea-plp-p160ewf-panel',lod,'0.1.0')!;
      const buffer=await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),manifest=await authenticateVerifiedNativeAsset(buffer);
      expect(manifest?.placementMode).toBe('ceiling');const source=await parseImportedGltfBuffer(buffer);
      const imported=createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],[host]);
      expect(imported.position.y).toBeCloseTo(2.66,6);expect(imported.userData.importedAssetFittedSizeMm).toEqual({width:950,depth:950,height:40});
      expect(imported.userData.importedAssetCeilingPanelTopElevationMm).toBe(2700);expect(imported.userData.importedAssetUniformScaleMicrounits).toBe(1000000);
      expect(imported.userData.importedAssetInstallationStatus).toBe('unverified');
      expect(imported.userData.importedAssetRenderedTriangleCount).toBe(lod==='far'?468:1164);
      for(const bad of [[],[{...host,width:1}],[{...host,levelId:'other'}],[host,{...host,id:'conflicting',elevation:2.6}]])expect(()=>createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],bad)).toThrow('天井パネル実寸GLB');
      if(lod==='far'){prepareFastBuiltinPreview(imported);expect(imported.userData.fastBuiltinDraws).toBe(2);expect(imported.userData.fastBuiltinRenderTriangles).toBe(468);}
      disposeTree(imported);disposeTree(source);
    }
  });
});

describe('published native-scale original model assets', () => {
  async function originalGlb(archive: string, member: string): Promise<ArrayBuffer> {
    const zip = await JSZip.loadAsync(await readFile(new URL('../../assets/pilots/' + archive, import.meta.url)));
    const entry = zip.file(member);
    if (!entry) throw new Error('missing asset ' + member);
    return entry.async('arraybuffer');
  }
  it.each([
    ['hr75bt3-v0.1.0.zip', 'hoshizaki-hr75bt3.glb', 'hoshizaki-hr75bt3', 0.75, 0.65, 1.91, 'floor'],
    ['', 'hoshizaki-hr75bt3-v0.1.1-far.glb', 'hoshizaki-hr75bt3', 0.75, 0.65, 1.91, 'floor'],
    ['m822e-v0.1.1.zip', 'maruzen-m822e-near.glb', 'maruzen-m822e', 0.6, 0.32, 0.164, 'surface'],
    ['m822e-v0.1.1.zip', 'maruzen-m822e-mid.glb', 'maruzen-m822e', 0.6, 0.32, 0.164, 'surface'],
    ['m822e-v0.1.1.zip', 'maruzen-m822e-far.glb', 'maruzen-m822e', 0.6, 0.32, 0.164, 'surface'],
    ['tre-pr-150-v0.1.0.zip', 'assets/pilots/tre-pr-150/tanico-tre-pr-150-far.glb', 'tanico-tre-pr-150', 1.5, 0.6, 1.85, 'floor'],
    ['tanico-tre-wt180nb-v0.1.0.zip', 'assets/pilots/tre-wt180-variants/tanico-tre-wt180nb-far.glb', 'tanico-tre-wt180nb', 1.8, 0.6, 0.85, 'floor'],
    ['', 'tanico-tre-pr-150-v0.1.1-far.glb', 'tanico-tre-pr-150', 1.5, 0.6, 1.85, 'floor'],
    ['', 'tanico-tre-wt180nb-v0.1.1-far.glb', 'tanico-tre-wt180nb', 1.8, 0.6, 0.85, 'floor'],
    ['ssb48dt-v0.1.0.zip', 'assets/pilots/ssb48dt/hoshizaki-ssb48dt-far.glb', 'hoshizaki-ssb48dt', 0.485, 0.45, 1.41, 'floor'],
    ['', 'maruzen-bsm1-126rn-far.glb', 'maruzen-bsm1-126rn', 1.2, 0.6, 0.8, 'floor'],
    ['', 'ikea-sandsberg-09420394-black-far.glb', 'ikea-sandsberg-09420394-black', 1.1, 0.67, 0.75, 'floor'],
    ['', 'ikea-sandsberg-chair-80605430-black-v0.1.2-near.glb', 'ikea-sandsberg-chair-80605430-black', 0.39, 0.47, 0.77, 'floor'],
    ['', 'ikea-sandsberg-chair-80605430-black-v0.1.3-near.glb', 'ikea-sandsberg-chair-80605430-black', 0.39, 0.47, 0.77, 'floor'],
    ['', 'ikea-sandsberg-chair-80605430-black-v0.1.2-far.glb', 'ikea-sandsberg-chair-80605430-black', 0.39, 0.47, 0.77, 'floor'],
    ['', 'teraoka-web3800p-g3-customer104-v0.1.0-far.glb', 'teraoka-web3800p-g3-customer104', .36, .368, .332, 'surface'],
    ['', 'teraoka-web3800p-g3-customer104-v0.1.1-far.glb', 'teraoka-web3800p-g3-customer104', .36, .368, .332, 'surface'],
    ['', 'hoshizaki-rts120std-v0.1.0-far.glb', 'hoshizaki-rts120std', 1.2, .45, .8, 'floor'],
    ['', 'okamura-63y6am-za75-v0.1.2-far.glb', 'okamura-63y6am-za75', 1.2, .45, 2.1, 'floor'],
    ['', 'okamura-63y6am-za75-v0.1.2-near.glb', 'okamura-63y6am-za75', 1.2, .45, 2.1, 'floor'],
    ['', 'tanico-tic-a2cpi-v0.1.1-far.glb', 'tanico-tic-a2cpi', .3, .45, .125, 'surface'],
    ['', 'tanico-tic-a2cpi-v0.1.1-near.glb', 'tanico-tic-a2cpi', .3, .45, .125, 'surface'],
    ['', 'ikea-norden-70422394-white-one-leaf-v0.1.1-far.glb', 'ikea-norden-70422394-white-one-leaf', .89, .8, .74, 'floor'],
    ['', 'ikea-norden-70422394-white-one-leaf-v0.1.1-near.glb', 'ikea-norden-70422394-white-one-leaf', .89, .8, .74, 'floor'],
    ['', 'storeexpress-61-809-53-2-white-v0.1.0-far.glb', 'storeexpress-61-809-53-2-white', .9, .45, .92, 'floor'],
    ['', 'storeexpress-61-809-53-2-white-v0.1.0-near.glb', 'storeexpress-61-809-53-2-white', .9, .45, .92, 'floor'],
    ['', 'toto-ls705-nw1-v0.1.1-far.glb', 'toto-ls705-nw1', .4, .4, .125, 'surface'],
    ['', 'toto-ls705-nw1-v0.1.1-near.glb', 'toto-ls705-nw1', .4, .4, .125, 'surface'],
    ['', 'lixil-ybc-s40s-dv-s826-bw1-v0.1.0-far.glb', 'lixil-ybc-s40s-dv-s826-bw1', .4, .65, .542, 'floor'],
    ['', 'lixil-ybc-s40s-dv-s826-bw1-v0.1.0-near.glb', 'lixil-ybc-s40s-dv-s826-bw1', .4, .65, .542, 'floor'],
    ['', 'ikea-stig-10498419-black-63-v0.1.1-far.glb', 'ikea-stig-10498419-black-63', .4, .42, .9, 'floor'],
    ['', 'ikea-stig-10498419-black-63-v0.1.1-near.glb', 'ikea-stig-10498419-black-63', .4, .42, .9, 'floor'],
    ['', 'hoshizaki-im25m2-v0.1.3-far.glb', 'hoshizaki-im25m2', .395, .45, .77, 'floor'],
    ['', 'hoshizaki-im25m2-v0.1.3-near.glb', 'hoshizaki-im25m2', .395, .45, .77, 'floor'],
    ['', 'hoshizaki-hmn18d-v0.1.2-far.glb', 'hoshizaki-hmn18d', .422, .476, .337, 'surface'],
    ['', 'hoshizaki-hmn18d-v0.1.2-near.glb', 'hoshizaki-hmn18d', .422, .476, .337, 'surface'],
    ['', 'hoshizaki-jwe400tuc-v0.1.2-far.glb', 'hoshizaki-jwe400tuc', .6, .6, .8, 'floor'],
    ['', 'hoshizaki-jwe400tuc-v0.1.2-near.glb', 'hoshizaki-jwe400tuc', .6, .6, .8, 'floor'],
    ['', 'tiger-jno-a361xs-v0.1.1-far.glb', 'tiger-jno-a361xs', .36, .426, .383, 'surface'],
    ['', 'tiger-jno-a361xs-v0.1.1-near.glb', 'tiger-jno-a361xs', .36, .426, .383, 'surface'],
    ['', 'hoshizaki-diw30ap-v0.1.2-far.glb', 'hoshizaki-diw30ap', .26, .5, .66, 'surface'],
    ['', 'hoshizaki-diw30ap-v0.1.2-near.glb', 'hoshizaki-diw30ap', .26, .5, .66, 'surface'],
    ['', 'hoshizaki-pte100h3wb-wh-min840-v0.1.1-far.glb', 'hoshizaki-pte100h3wb-wh-min840', .450, .527, .840, 'surface'],
    ['', 'hoshizaki-pte100h3wb-wh-min840-v0.1.1-near.glb', 'hoshizaki-pte100h3wb-wh-min840', .450, .527, .840, 'surface'],
    ['', 'maruzen-mcf085b-v0.1.2-far.glb', 'maruzen-mcf085b', .850, .500, 1.530, 'floor'],
    ['', 'maruzen-mcf085b-v0.1.2-near.glb', 'maruzen-mcf085b', .850, .500, 1.530, 'floor'],
    ['', 'maruzen-msdl5151-v0.1.2-far.glb', 'maruzen-msdl5151', .530, .640, .900, 'floor'],
    ['', 'maruzen-msdl5151-v0.1.2-near.glb', 'maruzen-msdl5151', .530, .640, .900, 'floor'],
    ['', 'yamazaki-ca387000xmb-v0.1.3-far.glb', 'yamazaki-ca387000xmb', .710, .660, .950, 'floor'],
    ['', 'yamazaki-ca387000xmb-v0.1.3-near.glb', 'yamazaki-ca387000xmb', .710, .660, .950, 'floor'],
    ['', 'yamazaki-ya97lidbl-v0.1.3-far.glb', 'yamazaki-ya97lidbl', .972, .208, .540, 'floor'],
    ['', 'yamazaki-ya97lidbl-v0.1.3-near.glb', 'yamazaki-ya97lidbl', .972, .208, .540, 'floor'],
    ['', 'yamazaki-yg41lpc-v0.1.3-far.glb', 'yamazaki-yg41lpc', .406, .406, .972, 'floor'],
    ['', 'yamazaki-yg41lpc-v0.1.3-near.glb', 'yamazaki-yg41lpc', .406, .406, .972, 'floor'],
    ['', 'yamazaki-yo52lpc-v0.1.2-far.glb', 'yamazaki-yo52lpc', .460, .300, .680, 'floor'],
    ['', 'yamazaki-yo52lpc-v0.1.2-near.glb', 'yamazaki-yo52lpc', .460, .300, .680, 'floor'],
    ['', 'maruzen-mbrc620-v0.1.2-far.glb', 'maruzen-mbrc620', .495, .620, 1.705, 'floor'],
    ['', 'maruzen-mbrc620-v0.1.2-near.glb', 'maruzen-mbrc620', .495, .620, 1.705, 'floor'],
    ['', 'yamazaki-yb173lle-min600-v0.1.1-far.glb', 'yamazaki-yb173lle-min600', .430, .375, .600, 'floor'],
    ['', 'yamazaki-yb173lle-min600-v0.1.1-near.glb', 'yamazaki-yb173lle-min600', .430, .375, .600, 'floor'],
    ['', 'yamazaki-yb168lwn-v0.1.1-far.glb', 'yamazaki-yb168lwn', 1.480, .395, .430, 'floor'],
    ['', 'yamato-pvn901ec100-v0.1.2-far.glb', 'yamato-pvn901ec100', .521, .571, .951, 'floor'],
    ['', 'yamato-pvn901ec100-v0.1.2-near.glb', 'yamato-pvn901ec100', .521, .571, .951, 'floor'],
    ['', 'yamato-sl20-red-darkgray-folded-v0.1.3-far.glb', 'yamato-sl20-red-darkgray-folded', .510, .360, .240, 'surface'],
    ['', 'yamato-sl20-red-darkgray-folded-v0.1.3-near.glb', 'yamato-sl20-red-darkgray-folded', .510, .360, .240, 'surface'],
    ['', 'storeexpress-61-818-91-2-black-min1160-v0.1.2-far.glb', 'storeexpress-61-818-91-2-black-min1160', 1.25, .47, 1.16, 'floor'],
    ['', 'storeexpress-61-818-91-2-black-min1160-v0.1.2-near.glb', 'storeexpress-61-818-91-2-black-min1160', 1.25, .47, 1.16, 'floor'],
    ['', 'storeexpress-61-427-34-1-white-curtainless-v0.1.3-far.glb', 'storeexpress-61-427-34-1-white-curtainless', .87, .9, 2.1, 'floor'],
    ['', 'storeexpress-61-139-7-1-shoe-mirror-stool-v0.1.1-far.glb', 'storeexpress-61-139-7-1-shoe-mirror-stool', .76, .355, .4, 'floor'],
    ['', 'storeexpress-61-139-7-1-shoe-mirror-stool-v0.1.1-near.glb', 'storeexpress-61-139-7-1-shoe-mirror-stool', .76, .355, .4, 'floor'],
    ['', 'first-comabo-cm691-yellow-open-v0.1.2-far.glb', 'first-comabo-cm691-yellow-open', .330, .380, .887, 'floor'],
    ['', 'first-comabo-cm691-yellow-open-v0.1.2-near.glb', 'first-comabo-cm691-yellow-open', .330, .380, .887, 'floor'],
    ['', 'yamazaki-yw20lid-v0.1.1-far.glb', 'yamazaki-yw20lid', .500, .500, .990, 'floor'],
    ['', 'yamazaki-yw20lid-v0.1.1-near.glb', 'yamazaki-yw20lid', .500, .500, .990, 'floor'],
    ['', 'maruzen-bshd064h-v0.1.2-far.glb', 'maruzen-bshd064h', .600, .450, 1.250, 'floor'],
    ['', 'maruzen-bshd064h-v0.1.2-near.glb', 'maruzen-bshd064h', .600, .450, 1.250, 'floor'],
    ['', 'hoshizaki-rt120mncgml-v0.1.2-far.glb', 'hoshizaki-rt120mncgml', 1.2, .626, .8, 'floor'],
    ['', 'hoshizaki-rt120mncgml-v0.1.2-near.glb', 'hoshizaki-rt120mncgml', 1.2, .626, .8, 'floor'],
    ['', 'hoshizaki-mic3a-min403-v0.1.2-far.glb', 'hoshizaki-mic3a-min403', .500, .553, .403, 'surface'],
    ['', 'hoshizaki-mic3a-min403-v0.1.2-near.glb', 'hoshizaki-mic3a-min403', .500, .553, .403, 'surface'],
    ['', 'maruzen-bds156-v0.1.1-far.glb', 'maruzen-bds156', 1.500, .600, 1.800, 'floor'],
    ['', 'maruzen-bds156-v0.1.1-near.glb', 'maruzen-bds156', 1.500, .600, 1.800, 'floor'],
    ['', 'maruzen-cr44-v0.1.3-far.glb', 'maruzen-cr44', .450, .450, .150, 'floor'],
    ['', 'maruzen-cr44-v0.1.3-near.glb', 'maruzen-cr44', .450, .450, .150, 'floor'],
    ['', 'maruzen-mef5tae-v0.1.2-far.glb', 'maruzen-mef5tae', .300, .420, .200, 'surface'],
    ['', 'maruzen-mef5tae-v0.1.2-near.glb', 'maruzen-mef5tae', .300, .420, .200, 'surface'],
    ['', 'yamato-uds211w10-min168-v0.1.2-far.glb', 'yamato-uds211w10-min168', .248, .27, .168, 'surface'],
    ['', 'yamato-uds211w10-min168-v0.1.2-near.glb', 'yamato-uds211w10-min168', .248, .27, .168, 'surface'],
  ] as const)('authenticates archived %s / %s and retains native scale', async (archive, member, presetId, width, depth, height, placementMode) => {
    const explicitRevision=/-v(\d+\.\d+\.\d+)-(?:near|far)\.glb$/.exec(member)?.[1];
    const buffer = archive ? await originalGlb(archive, member) : await (await getBuiltinAssetBlob(builtinAssetForPreset(presetId,member.endsWith('-near.glb')?'near':'far',explicitRevision)!.storageKey))!.arrayBuffer();
    const manifest = await authenticateVerifiedNativeAsset(buffer);
    expect(manifest?.presetId).toBe(presetId);
    if(explicitRevision)expect(manifest?.revision).toBe(explicitRevision);
    const source = await parseImportedGltfBuffer(buffer);
    const project = createDefaultProject('retail');
    const levels: Level[] = [{ id: 'active', name: 'Active', elevation: 0, height: 3.2, locked: false }];
    const support: Fixture = { ...createFixture('table4', 2, 3, 'active'), id: 'native-test-support', width:2, depth:2, x:1, y:2, height:.85, rotation:0 };
    const fixture: Fixture = { ...createFixture('custom', 2, 3, 'active'), width, depth, height, placementMode, rotation: 90, ...(placementMode==='surface'?{supportFixtureId:support.id}:{}) };
    const fixtureList = placementMode==='surface'?[fixture,support]:[fixture];
    const type: FixtureTypeDefinition = { id:'type-test',name:'Native',width,depth,height,assetModelId:'asset-test',frontClearance:0,sideClearance:0,utilities:[] };
    const asset: AssetModel = { id:'asset-test',name:member,mimeType:'model/gltf-binary',storageKey:'test',byteLength: buffer.byteLength,updatedAt:'2026-12-23' };
    const imported = createImportedFixtureRoot(source, fixture, type, asset, project, levels, fixtureList, []);
    expect(imported.userData).toMatchObject({
      importedAssetUniformScaleMicrounits: 1000000, importedAssetScalePolicy:'manufacturer-envelope-native',
      importedAssetVerifiedPresetId: presetId, importedAssetInstallationStatus:'unverified', importedAssetFrontCorrectionMilliDegrees:180000,
      importedAssetFittedSizeMm:{width: Math.round(width*1000), depth: Math.round(depth*1000),height: Math.round(height*1000)}
    });
    expect(() => createImportedFixtureRoot(source, {...fixture,width:width-0.01}, type, asset, project, levels, fixtureList, [])).toThrow('実寸GLB');
    if(presetId==='hoshizaki-im25m2')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.8},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='hoshizaki-jwe400tuc')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.82},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='tiger-jno-a361xs')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.4},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='first-comabo-cm691-yellow-open')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.9},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='storeexpress-61-139-7-1-shoe-mirror-stool')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.45},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='storeexpress-61-427-34-1-white-curtainless')expect(()=>createImportedFixtureRoot(source,{...fixture,height:2.2},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='storeexpress-61-818-91-2-black-min1160')expect(()=>createImportedFixtureRoot(source,{...fixture,height:1.26},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='yamato-sl20-red-darkgray-folded')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.26},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='yamato-pvn901ec100')expect(()=>createImportedFixtureRoot(source,{...fixture,height:1},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='yamazaki-yb168lwn')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.45},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='yamazaki-yb173lle-min600')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.65},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='maruzen-mbrc620')expect(()=>createImportedFixtureRoot(source,{...fixture,height:1.75},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='yamazaki-yo52lpc')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.70},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='yamazaki-yg41lpc')expect(()=>createImportedFixtureRoot(source,{...fixture,height:1},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='yamazaki-ya97lidbl')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.56},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='yamazaki-ca387000xmb')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.97},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='maruzen-msdl5151')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.92},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='maruzen-mcf085b')expect(()=>createImportedFixtureRoot(source,{...fixture,height:1.55},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='hoshizaki-pte100h3wb-wh-min840')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.855},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='maruzen-bshd064h')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.85},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='hoshizaki-rt120mncgml'){expect(()=>createImportedFixtureRoot(source,{...fixture,height:.83},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');expect(()=>createImportedFixtureRoot(source,{...fixture,depth:.600},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');}
    if(presetId==='hoshizaki-mic3a-min403'){expect(()=>createImportedFixtureRoot(source,{...fixture,height:.423},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');expect(()=>createImportedFixtureRoot(source,{...fixture,depth:.500},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');}
    if(presetId==='maruzen-cr44')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.100},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(presetId==='yamato-uds211w10-min168')expect(()=>createImportedFixtureRoot(source,{...fixture,height:.175},type,asset,project,levels,fixtureList,[])).toThrow('実寸GLB');
    if(placementMode==='surface')expect(()=>createImportedFixtureRoot(source,{...fixture,supportFixtureId:undefined},type,asset,project,levels,[fixture],[])).toThrow('支持面');
    expect(() => createImportedFixtureRoot(source, {...fixture,placementMode:placementMode==='surface'?'floor':'surface'}, type, asset, project, levels, [fixture], [])).toThrow('実寸GLB');
    if(presetId==='yamato-uds211w10-min168'&&member.endsWith('-near.glb')){
      expect(()=>prepareFastBuiltinPreview(imported)).toThrow('identity budget');
      prepareFastBuiltinPreview(imported,true,true);
      expect(imported.userData.fastBuiltinRenderTriangles).toBe(1260);
      expect(imported.userData.fastBuiltinDraws).toBe(4);
      expect(imported.userData.fastBuiltinBytes).toBe(64440);
    }
    const wrapper=imported.getObjectByName('VerifiedNativeFrontAlignment')!;
    expect(wrapper.rotation.y).toBeCloseTo(Math.PI);
    const front=new THREE.Vector3(0,0,1).applyQuaternion(wrapper.quaternion);
    expect(front.z).toBeCloseTo(-1);
    const supersededFar=(presetId==='tanico-tre-pr-150'||presetId==='tanico-tre-wt180nb')&&manifest?.revision==='0.1.0';
    if(supersededFar)expect(()=>prepareFastBuiltinPreview(imported)).toThrow('identity budget');
    else if(presetId==='hoshizaki-hr75bt3'||member.endsWith('-far.glb')){
      const originalMaterials = new Set<THREE.Material>();
      source.traverse(obj=>{if(obj instanceof THREE.Mesh&&!Array.isArray(obj.material)) originalMaterials.add(obj.material);});
      const before = new Map<THREE.Mesh, { geometry:THREE.BufferGeometry; normal:THREE.BufferAttribute | THREE.InterleavedBufferAttribute; material:THREE.Material; renderOrder:number }>();
      imported.traverse(obj=>{if(obj instanceof THREE.Mesh&&!Array.isArray(obj.material))before.set(obj,{geometry:obj.geometry,normal:obj.geometry.getAttribute('normal'),material:obj.material,renderOrder:obj.renderOrder});});
      if(presetId==='hoshizaki-rts120std'){
        const panes=[...before.keys()].filter(m=>m.userData.assetRole==='glassPane');
        expect(panes).toHaveLength(2);expect(panes[0].geometry).not.toBe(panes[1].geometry);
        const oldName=panes[0].name;panes[0].name='unauthorized-pane';
        expect(()=>prepareFastBuiltinPreview(imported)).toThrow('unsupported transparency');panes[0].name=oldName;
        const base=[...before.keys()].find(m=>m.userData.assetRole==='base')!;
        expect((base.material as THREE.MeshStandardMaterial).vertexColors).toBe(true);
        expect(base.geometry.getAttribute('color').count).toBe(base.geometry.getAttribute('position').count);
      }
      prepareFastBuiltinPreview(imported);
      if(presetId==='hoshizaki-rts120std'){
        const base=[...before.keys()].find(m=>m.userData.assetRole==='base')!;
        expect((base.material as THREE.MeshLambertMaterial).vertexColors).toBe(true);
        expect((base.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);
        expect(base.geometry.getAttribute('color')).toBe(before.get(base)!.geometry.getAttribute('color'));
      }
      expect(imported.userData.fastBuiltinDraws).toBe(presetId==='hoshizaki-hr75bt3'&&manifest?.lod==='far'?4:({ 'hoshizaki-hr75bt3':25, 'maruzen-m822e':15, 'tanico-tre-pr-150':2, 'tanico-tre-wt180nb':2, 'hoshizaki-ssb48dt':26, 'maruzen-bsm1-126rn':3, 'ikea-sandsberg-09420394-black':3, 'ikea-sandsberg-chair-80605430-black':3, 'teraoka-web3800p-g3-customer104':4, 'hoshizaki-rts120std':6, 'okamura-63y6am-za75':1, 'tanico-tic-a2cpi':4, 'ikea-norden-70422394-white-one-leaf':2, 'storeexpress-61-809-53-2-white':3, 'toto-ls705-nw1':1, 'lixil-ybc-s40s-dv-s826-bw1':3, 'ikea-stig-10498419-black-63':2, 'hoshizaki-im25m2':2, 'hoshizaki-hmn18d':4, 'hoshizaki-jwe400tuc':4, 'tiger-jno-a361xs':3, 'hoshizaki-diw30ap':4, 'yamato-uds211w10-min168':4, 'maruzen-mef5tae':4, 'maruzen-cr44':4, 'maruzen-bds156':4, 'hoshizaki-mic3a-min403':4, 'hoshizaki-rt120mncgml':4, 'maruzen-bshd064h':4, 'yamazaki-yw20lid':4, 'hoshizaki-pte100h3wb-wh-min840':4, 'maruzen-mcf085b':4, 'maruzen-msdl5151':4, 'yamazaki-ca387000xmb':4, 'yamazaki-ya97lidbl':4, 'yamazaki-yg41lpc':4, 'yamazaki-yo52lpc':4, 'maruzen-mbrc620':4, 'yamazaki-yb173lle-min600':3, 'yamazaki-yb168lwn':4, 'yamato-pvn901ec100':4, 'yamato-sl20-red-darkgray-folded':3, 'storeexpress-61-818-91-2-black-min1160':4, 'storeexpress-61-427-34-1-white-curtainless':4, 'storeexpress-61-139-7-1-shoe-mirror-stool':4, 'first-comabo-cm691-yellow-open':4 })[presetId]);
      expect(imported.userData.fastBuiltinTransparentMeshes).toBe(presetId==='hoshizaki-ssb48dt'||presetId==='hoshizaki-rts120std'?2:0);
      expect(imported.userData.fastBuiltinRenderTriangles).toBe(presetId==='hoshizaki-ssb48dt'?272:presetId==='hoshizaki-rts120std'?308:imported.userData.importedAssetRenderedTriangleCount);
      expect(imported.userData.fastBuiltinBytes).toBe(buffer.byteLength);
      if(presetId==='hoshizaki-rt120mncgml'||presetId==='maruzen-bds156'){
        imported.traverse(obj=>{if(obj instanceof THREE.Mesh){
          const original=before.get(obj)!.material as THREE.MeshStandardMaterial,filled=obj.material as THREE.MeshLambertMaterial;
          expect(filled.emissive.toArray()).toEqual(original.color.clone().multiplyScalar((presetId==='hoshizaki-rt120mncgml'||presetId==='maruzen-bds156')&&original.name==='Satin stainless steel proxy'?.16:.08).toArray());
        }});
      }

      if(presetId==='hoshizaki-mic3a-min403'){
        const tested=new Set<string>();
        imported.traverse(obj=>{if(obj instanceof THREE.Mesh){
          const original=before.get(obj)!.material as THREE.MeshStandardMaterial,filled=obj.material as THREE.MeshLambertMaterial;
          const amount=(original.name==='Control black polymer and recess proxy'||original.name==='Opaque smoked door window visual proxy')?.40:original.name==='Satin stainless steel proxy'?.15:.08;
          expect(filled.emissive.toArray()).toEqual(original.color.clone().multiplyScalar(amount).toArray());
          tested.add(original.name);
        }});
        expect(tested.size).toBe(4);
      }

      imported.traverse(obj=>{if(obj instanceof THREE.Mesh){const original=before.get(obj)!; if(original.material.transparent){const material=obj.material as THREE.MeshStandardMaterial;expect(material).toBeInstanceOf(THREE.MeshStandardMaterial);expect(material.opacity).toBe(original.material.opacity);expect(material.side).toBe(THREE.DoubleSide);expect(material.depthWrite).toBe(false);expect(material.depthTest).toBe(true);expect(material.forceSinglePass).toBe(false);expect(material.blending).toBe(THREE.NormalBlending);expect(obj.renderOrder).toBe(original.renderOrder);expect(material.userData.sharedResource).toBeUndefined();}else expect(obj.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect(obj.geometry).toBe(original.geometry);expect(obj.geometry.getAttribute('normal')).toBe(original.normal);expect(Object.values(obj.material).some(value=>value instanceof THREE.Texture)).toBe(false);expect(obj.castShadow).toBe(false);expect(obj.receiveShadow).toBe(false);expect(originalMaterials.has(obj.material as THREE.Material)).toBe(false);}});
      expect([...originalMaterials].every(material=>material instanceof THREE.MeshStandardMaterial)).toBe(true);
      expect(imported.userData.importedAssetUniformScaleMicrounits).toBe(1000000);
    }

    const modified=buffer.slice(0); const bytes = new Uint8Array(modified); bytes[bytes.length-1] ^= 1;
    expect(await authenticateVerifiedNativeAsset(modified)).toBeNull();
    // Spoofed extras and an identical filename are not credentials.
    const spoof=new THREE.Group();
    spoof.userData={assetId:presetId, importedAssetVerifiedSha256:manifest?.sha256};
    spoof.add(new THREE.Mesh(new THREE.BoxGeometry(2,4,1), new THREE.MeshStandardMaterial()));
    const custom = createImportedFixtureRoot(spoof,fixture,type,asset,project,levels,[fixture],[]);
    expect(custom.userData.importedAssetScalePolicy).toBeUndefined();
    expect(custom.userData.importedAssetUniformScaleMicrounits).not.toBe(1000000);
    disposeTree(imported); disposeTree(custom); disposeTree(source);
  });
});

describe('work-mode lighting and inactive-level context readability',()=>{
  it('adds only a small neutral local fill to the two authenticated black preview finish colors without mutating source',()=>{
    const color=new THREE.Color().setRGB(.022,.024,.025),before=color.toArray();
    const chair='ikea-sandsberg-chair-80605430-black',table='ikea-sandsberg-09420394-black';
    for(const id of [chair,table,'ikea-stig-10498419-black-63']){const off=fastBuiltinPreviewEmissive(color,id,false),on=fastBuiltinPreviewEmissive(color,id,true);expect(on.r-off.r).toBeCloseTo(.006);expect(on.g-off.g).toBeCloseTo(.006);expect(on.b-off.b).toBeCloseTo(.006);}
    for(const id of ['hoshizaki-hr75bt3','hoshizaki-ssb48dt','unverified'])expect(fastBuiltinPreviewEmissive(color,id,true).toArray()).toEqual(fastBuiltinPreviewEmissive(color,id,false).toArray());
    const bright=new THREE.Color().setRGB(.5,.55,.6);expect(fastBuiltinPreviewEmissive(bright,chair,true).toArray()).toEqual(fastBuiltinPreviewEmissive(bright,chair,false).toArray());expect(color.toArray()).toEqual(before);
  });
  it('improves work fill without introducing a new light or changing beauty lighting',()=>{
    const project=createDefaultProject('restaurant'),rig=createLightingRig(project,4096);
    updateLightingRig(rig,project,true,4096,'presentation');
    const sun=rig.getObjectByName('Lighting_Sun') as THREE.DirectionalLight;
    const fill=rig.getObjectByName('Lighting_Fill') as THREE.DirectionalLight;
    const hemisphere=rig.getObjectByName('Lighting_Hemisphere') as THREE.HemisphereLight;
    const beauty=[sun.intensity,fill.intensity,hemisphere.intensity];const lights=rig.children.filter(x=>x instanceof THREE.Light).length;
    updateLightingRig(rig,project,false,4096,'work');
    expect([sun.intensity,fill.intensity,hemisphere.intensity]).toEqual([1.68,.34,.44]);
    expect(rig.children.filter(x=>x instanceof THREE.Light)).toHaveLength(lights);
    expect(sun.castShadow).toBe(false);
    updateLightingRig(rig,project,true,4096,'presentation');
    expect([sun.intensity,fill.intensity,hemisphere.intensity]).toEqual(beauty);
    disposeTree(rig);
  });
  it('keeps ghost lines distinct and restores authored line colors/opacity for active and all',()=>{
    const modelRoot=new THREE.Group(),helperRoot=new THREE.Group();
    const below=levelRoot('below',0),active=levelRoot('active',3),above=levelRoot('above',6),distant=levelRoot('distant',12);
    function line(root:THREE.Group){
      const original=new THREE.LineBasicMaterial({color:'#314152'});
      const l=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(),new THREE.Vector3(1,1,1)]),original);
      root.add(l);return {l,original};
    }
    const a=line(active),b=line(below),u=line(above),far=line(distant);
    modelRoot.add(below,active,above,distant);
    const state=createLevelPresentationState();
    applyLevelPresentation(modelRoot,helperRoot,'active','ghost',state);
    expect((b.l.material as THREE.LineBasicMaterial).opacity).toBeCloseTo(.21);
    expect((u.l.material as THREE.LineBasicMaterial).opacity).toBeCloseTo(.16);
    expect((far.l.material as THREE.LineBasicMaterial).opacity).toBeLessThan(.16);
    expect((u.l.material as THREE.LineBasicMaterial).color.getHexString()).toBe('b7d0cc');
    expect((u.l.material as THREE.LineBasicMaterial).depthWrite).toBe(false);
    expect(a.l.material).toBe(a.original);
    applyLevelPresentation(modelRoot,helperRoot,'active','all',state);
    for(const item of [a,b,u,far]){expect(item.l.material).toBe(item.original);expect(item.original.color.getHexString()).toBe('314152');expect(item.original.opacity).toBe(1);}
    restoreLevelPresentation(state);disposeTree(modelRoot);
  });
});

it('distinguishes a retained previous frame from a pending or completed quality switch',()=>{
  expect(threeQualitySwitchPhase('editing:fast','viewing:fast','viewing:fast','viewing:fast')).toBe('retained');
  expect(threeQualitySwitchPhase('editing:fast','viewing:fast','viewing:fast','other')).toBe('switching');
  expect(threeQualitySwitchPhase('viewing:fast','viewing:fast','viewing:fast','')).toBe('ready');
});


it('rebuilds the fast oak albedo mip chain without changing canonical level zero or shared sources', () => {
  const data=new Uint8Array([20,40,60,255,100,120,140,250,20,40,60,240,100,120,140,255]);
  const original=new THREE.DataTexture(data,2,2);original.colorSpace=THREE.SRGBColorSpace;
  const a=original.clone(),b=original.clone(), source=original.source;
  quietFastOakAlbedo(a); quietFastOakAlbedo(b);
  expect(original.source).toBe(source);expect(original.image.data).toBe(data);
  expect(a.source).not.toBe(source);expect(b.source).toBe(a.source);
  expect((a.mipmaps[0] as THREE.CompressedTextureMipmap).data).toBe(a.image.data);expect((a.mipmaps[0] as THREE.CompressedTextureMipmap).data).not.toBe(data);
  expect((b.mipmaps[0] as THREE.CompressedTextureMipmap).data).toBe((a.mipmaps[0] as THREE.CompressedTextureMipmap).data);expect(a.mipmaps).toHaveLength(2);
  expect(a.image.data![3]).toBe(255);expect(a.image.data![7]).toBe(250);
  expect(a.generateMipmaps).toBe(false);expect(a.minFilter).toBe(THREE.LinearMipmapLinearFilter);
  expect(a.image.data![0]).toBe(39);expect(a.image.data![4]).toBe(81);
  a.dispose();b.dispose();original.dispose();
});

it('fits the authored fixture front for four rotations without clipping measured corners',()=>{
 const project=createDefaultProject('retail');
 const bounds=new THREE.Box3(new THREE.Vector3(-.5,.75,-.3),new THREE.Vector3(.5,1.35,.3));
 for(const [r,x,z] of [[0,0,-1],[90,1,0],[180,0,1],[270,-1,0]]){
  const direction=fixtureFrontFocusDirection(r);
  expect(direction.x).toBeCloseTo(x,2);expect(direction.z).toBeCloseTo(z,2);expect(direction.y).toBeGreaterThan(0);
  for(const camera of [new THREE.PerspectiveCamera(42,1.5,.001,520),new THREE.OrthographicCamera(-1.5,1.5,1,-1,.001,520)]){
   const fit=fitCameraForBounds(camera,project,'front',bounds,1.5,direction);
   expect(camera.position.clone().sub(fit.target).normalize().dot(direction)).toBeCloseTo(1,6);
   expect(inspectCameraBoundsFraming(camera,bounds).safeContainsBounds).toBe(true);
  }
 }
});

it('authenticates lateral showcase exact closed RGBA pane volumes and retains single-pass sort and original opaque RGB',async()=>{
 const preset='storeexpress-lateral-showcase-90-180',project=createDefaultProject('retail');
 const asset=builtinAssetForPreset(preset,'far','0.1.2')!,near=builtinAssetForPreset(preset,'near','0.1.2')!;
 const fixture:Fixture={...createFixture('shelf',2,3,'active'),width:.954,depth:.419,height:1.8,rotation:180,placementMode:'floor',assetPresetId:preset,shapeKey:'lateral-glass-showcase-closed'};
 const type:FixtureTypeDefinition={id:'lateral-type',name:'61-830-39-2',width:.954,depth:.419,height:1.8,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
 const levels:Level[]=[{id:'active',name:'Active',elevation:0,height:3.2,locked:false}];
 const buffer=await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buffer.byteLength).toBe(47672);
 expect((await authenticateVerifiedNativeAsset(buffer))?.sha256).toBe('fd29178ca5d6b6cbb49d4363375e89c862f873f4c17e0d0e56bb27d8ae7aaf89');
 const source=await parseImportedGltfBuffer(buffer);
 expect(()=>createImportedFixtureRoot(source,{...fixture,shapeKey:'shelf-glass'},type,asset,project,levels,[fixture],[])).toThrow('専用の床置什器');
 const imported=createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],[]);
 expect(imported.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetWorldBaseElevationMm:0,importedAssetFittedSizeMm:{width:954,depth:419,height:1800}});
 const meshes:THREE.Mesh[]=[];imported.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
 const panes=meshes.filter(m=>(m.material as THREE.Material).transparent),opaque=meshes.find(m=>!(m.material as THREE.Material).transparent)!;expect(panes).toHaveLength(3);
 const roleCounts=panes.map(m=>[m.userData.batchRole,m.geometry.index!.count/3,m.geometry.getAttribute('color').count]).sort();
 expect(roleCounts).toEqual([['interiorAndSideGlass',84,168],['leftDoorGlass',12,24],['rightDoorGlass',12,24]]);
 const color=panes[0].geometry.getAttribute('color') as THREE.BufferAttribute;expect(color.array).toBeInstanceOf(Uint16Array);expect(color.normalized).toBe(true);expect(color.itemSize).toBe(4);
 const name=panes[0].name;panes[0].name='unknown';expect(()=>prepareFastBuiltinPreview(imported)).toThrow('showcase exact RGBA');panes[0].name=name;
 const alpha=color.array[3];color.array[3]=0;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('showcase invalid authored RGBA');color.array[3]=alpha;
 color.normalized=false;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('showcase exact RGBA');color.normalized=true;
 const paneMat=panes[0].material as THREE.Material;paneMat.side=THREE.DoubleSide;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('showcase exact RGBA');paneMat.side=THREE.FrontSide;
 const rgb=opaque.geometry.getAttribute('color') as THREE.BufferAttribute;const old=rgb.array[0];rgb.array[0]=1;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('showcase invalid authored opaque RGB');rgb.array[0]=old;
 const before=meshes.map(m=>({geometry:m.geometry,normal:m.geometry.getAttribute('normal'),color:m.geometry.getAttribute('color'),material:m.material as THREE.MeshStandardMaterial,order:m.renderOrder}));
 prepareFastBuiltinPreview(imported);
 expect(imported.userData).toMatchObject({fastBuiltinBytes:47672,fastBuiltinDraws:4,fastBuiltinRenderTriangles:488,fastBuiltinTransparentMeshes:3});
 for(const [i,m] of meshes.entries()){
  const old=before[i],mat=m.material as THREE.MeshStandardMaterial|THREE.MeshLambertMaterial;
  expect(m.geometry).toBe(old.geometry);expect(m.geometry.getAttribute('normal')).toBe(old.normal);expect(m.geometry.getAttribute('color')).toBe(old.color);
  expect(mat).not.toBe(old.material);expect(m.renderOrder).toBe(old.order);expect(mat.vertexColors).toBe(true);expect(mat.color.toArray()).toEqual(old.material.transparent?old.material.color.toArray():old.material.color.clone().multiplyScalar(1-.18*old.material.metalness).toArray());
  if(panes.includes(m)){
   expect(mat).toBeInstanceOf(THREE.MeshStandardMaterial);expect(mat.transparent).toBe(true);expect(mat.opacity).toBe(1);expect(mat.depthWrite).toBe(false);expect(mat.depthTest).toBe(true);expect(mat.side).toBe(THREE.FrontSide);expect(mat.forceSinglePass).toBe(false);expect(mat.alphaTest).toBe(0);expect(mat.blending).toBe(THREE.NormalBlending);
   expect((mat as THREE.MeshStandardMaterial).roughness).toBe(old.material.roughness);expect((mat as THREE.MeshStandardMaterial).metalness).toBe(old.material.metalness);
  }else{expect(mat).toBeInstanceOf(THREE.MeshLambertMaterial);expect(mat.transparent).toBe(false);expect(mat.emissive.getHex()).toBe(0);}
 }
 disposeTree(imported);disposeTree(source);
});

it('authenticates MEG-066 Far and preserves only its original nonemissive control RGB on valid support',async()=>{
 const preset='maruzen-meg066',project=createDefaultProject('retail');
 const asset=builtinAssetForPreset(preset,'far','0.1.2')!;
 const near=builtinAssetForPreset(preset,'near','0.1.2')!;
 const fixture:Fixture={...createFixture('custom',2,3,'active'),id:'meg',x:1.3,y:2.685,width:.6,depth:.63,height:.4,rotation:0,placementMode:'surface',supportFixtureId:'table',assetPresetId:preset,shapeKey:'electric-griddle-countertop'};
 const support:Fixture={...createFixture('table4',1,2.6,'active'),id:'table',x:1,y:2.6,width:1.2,depth:.8,height:.85,rotation:0,placementMode:'floor'};
 const type:FixtureTypeDefinition={id:'meg-type',name:'MEG-066',width:.6,depth:.63,height:.4,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
 const levels:Level[]=[{id:'active',name:'Active',elevation:0,height:3.2,locked:false}];
 const buffer=await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
 expect(buffer.byteLength).toBe(33168);
 const manifest=await authenticateVerifiedNativeAsset(buffer);expect(manifest?.sha256).toBe('837070e2b756eb5f100b6cb0180772341f2310727900cce84eb598f29065dcce');
 const source=await parseImportedGltfBuffer(buffer);
 const imported=createImportedFixtureRoot(source,fixture,type,asset,project,levels,[support,fixture],[]);
 expect(imported.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetPlacementBaseElevationMm:850,importedAssetWorldBaseElevationMm:850,importedAssetFittedSizeMm:{width:600,height:400,depth:630}});
 const meshes:THREE.Mesh[]=[];imported.traverse(obj=>{if(obj instanceof THREE.Mesh)meshes.push(obj);});expect(meshes).toHaveLength(4);
 const colored=meshes.find(m=>m.geometry.getAttribute('color'))!;
 const color=colored.geometry.getAttribute('color');expect(color.itemSize).toBe(3);expect(color.count).toBe(68);
 const other=meshes.find(m=>m!==colored)!;
 const name=colored.name;colored.name='arbitrary';expect(()=>prepareFastBuiltinPreview(imported)).toThrow('MEG control color');colored.name=name;
 const old=color.getX(0);color.setX(0,1.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('MEG invalid control RGB');color.setX(0,old);
 other.geometry.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(other.geometry.getAttribute('position').count*3),3));
 expect(()=>prepareFastBuiltinPreview(imported)).toThrow('unexpected MEG color');other.geometry.deleteAttribute('color');
 const before=meshes.map(m=>({geometry:m.geometry,normal:m.geometry.getAttribute('normal'),material:m.material}));
 prepareFastBuiltinPreview(imported);
 expect(imported.userData).toMatchObject({fastBuiltinBytes:33168,fastBuiltinDraws:4,fastBuiltinRenderTriangles:470});
 for(const [i,m]of meshes.entries()){
  expect(m.geometry).toBe(before[i].geometry);expect(m.geometry.getAttribute('normal')).toBe(before[i].normal);
  expect(before[i].material).toBeInstanceOf(THREE.MeshStandardMaterial);expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);
  expect((m.material as THREE.MeshLambertMaterial).vertexColors).toBe(m===colored);
 }
 expect((colored.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);
 expect(colored.geometry.getAttribute('color')).toBe(color);
 disposeTree(imported);disposeTree(source);
});

it('authenticates BS2-126N focused near separately and preserves native geometry and normal attributes',async()=>{
 const preset='maruzen-bs2-126n';
 const project=createDefaultProject('retail');
 const levels:Level[]=[{id:'active',name:'Active',elevation:0,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('custom',2,3,'active'),width:1.2,depth:.6,height:.8,rotation:180,placementMode:'floor',assetPresetId:preset,shapeKey:'sink-double-no-backguard'};
 for(const [lod,triangles,bytes] of [['far',496,28912],['near',3376,173480]] as const){
  const asset=builtinAssetForPreset(preset,lod,'0.1.1')!;
  const type:FixtureTypeDefinition={id:'type-test',name:'BS2',width:1.2,depth:.6,height:.8,assetModelId:asset.id,frontClearance:0,sideClearance:0,utilities:[]};
  const liveFixture={...fixture,fixtureTypeId:type.id};
  const buffer=await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  const manifest=await authenticateVerifiedNativeAsset(buffer);
  expect(manifest?.lod).toBe(lod);expect(buffer.byteLength).toBe(bytes);
  const source=await parseImportedGltfBuffer(buffer);
  const imported=createImportedFixtureRoot(source,liveFixture,type,asset,project,levels,[liveFixture],[]);
  const before=new Map<THREE.Mesh,{geometry:THREE.BufferGeometry;normal:THREE.BufferAttribute|THREE.InterleavedBufferAttribute;material:THREE.Material}>();
  imported.traverse(obj=>{if(obj instanceof THREE.Mesh&&!Array.isArray(obj.material))before.set(obj,{geometry:obj.geometry,normal:obj.geometry.getAttribute('normal'),material:obj.material});});
  expect(()=>prepareFastBuiltinPreview(imported,true,lod==='far')).toThrow('identity budget');
  const sha=imported.userData.importedAssetVerifiedSha256;imported.userData.importedAssetVerifiedSha256='wrong';
  expect(()=>prepareFastBuiltinPreview(imported,true,lod==='near')).toThrow('identity budget');imported.userData.importedAssetVerifiedSha256=sha;
  prepareFastBuiltinPreview(imported,true,lod==='near');
  expect(imported.userData).toMatchObject({fastBuiltinBytes:bytes,fastBuiltinDraws:4,fastBuiltinRenderTriangles:triangles,importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:1200,height:800,depth:600}});
  expect(before.size).toBe(4);
  imported.traverse(obj=>{if(obj instanceof THREE.Mesh){
    expect(obj.geometry).toBe(before.get(obj)!.geometry);
    expect(obj.geometry.getAttribute('normal')).toBe(before.get(obj)!.normal);
    expect(before.get(obj)!.material).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(obj.material).toBeInstanceOf(THREE.MeshLambertMaterial);
  }});
  disposeTree(imported);disposeTree(source);
 }
});

it('admits only isolated bounded focused scale staging',()=>{
 expect(canStageFocusedScaleNear(1,23544,308,4)).toBe(true);
 expect(canStageFocusedScaleNear(1,28912,496,4,'maruzen-bs2-126n')).toBe(true);
 for(const [n,b,t,d] of [[2,28912,496,4],[1,28913,496,4],[1,28912,495,4],[1,28912,496,5]])expect(canStageFocusedScaleNear(n,b,t,d,'maruzen-bs2-126n')).toBe(false);
 expect(canStageFocusedScaleNear(1,20568,496,4,'yamato-pvn901ec100')).toBe(true);
 expect(canStageFocusedScaleNear(2,31308+28080,458+392,3+2,'yamato-sl20-red-darkgray-folded')).toBe(true);
 expect(canStageFocusedScaleNear(1,31308,458,3,'yamato-sl20-red-darkgray-folded')).toBe(false);
 expect(canStageFocusedScaleNear(2,20568,496,4,'yamato-pvn901ec100')).toBe(false);
 expect(canStageFocusedScaleNear(1,20568,1873,4,'yamato-pvn901ec100')).toBe(false);
 expect(canStageFocusedScaleNear(12,272664,3704,37)).toBe(false);
 expect(canStageFocusedScaleNear(2,50000,600,8)).toBe(false);
 expect(canStageFocusedScaleNear(1,384*1024-64439,308,4)).toBe(false);
 expect(canStageFocusedScaleNear(1,23544,3741,4)).toBe(false);
 expect(canStageFocusedScaleNear(1,23544,308,97)).toBe(false);
 expect(canStageFocusedScaleNear(1,NaN,308,4)).toBe(false);
});


it('explicit selected angle fit preserves the current optical axis, supports orthographic and perspective, and snapshots the exact actual pose',()=>{
 const bounds=new THREE.Box3(new THREE.Vector3(-.7,.1,-.5),new THREE.Vector3(.7,2.2,.5));
 for(const camera of [new THREE.PerspectiveCamera(42,1.5,.001,520),new THREE.OrthographicCamera(-.3,.3,.2,-.2,.001,520)]){
  const target=bounds.getCenter(new THREE.Vector3()),dir=new THREE.Vector3(.4,.18,1).normalize();
  camera.position.copy(target).addScaledVector(dir,.5);camera.lookAt(target);camera.updateProjectionMatrix();
  expect(inspectCameraBoundsFraming(camera,bounds).safeContainsBounds).toBe(false);
  expect(fitSelectedBoundsCurrentAngle(camera,target,dir,bounds)).toBe(true);
  expect(camera.position.clone().sub(target).normalize().dot(dir)).toBeCloseTo(1,10);
  expect(inspectCameraBoundsFraming(camera,bounds).safeContainsBounds).toBe(true);
  const context={cameraGeneration:1,cameraId:camera.uuid,selectionId:'fixture',levelId:'L1',qualityKey:'q',boundsKey:'box',viewportWidth:900,viewportHeight:600,pixelRatio:1};
  const f=selectedCameraViewFrame(camera,target,bounds,context,3,false);
  expect(f.pose.position).toEqual(camera.position.toArray());expect(f.pose.projectionMatrix).toEqual(camera.projectionMatrix.toArray());
  expect(f.projectedExtents.slice(0,4)).toEqual(inspectCameraBoundsFraming(camera,bounds).projectedExtents);
 }
});

it('authenticates only lateral showcase Near original RGBA and opaque RGB without changing geometry or blending',async()=>{
 const preset='storeexpress-lateral-showcase-90-180',project=createDefaultProject('retail');
 const asset=builtinAssetForPreset(preset,'near','0.1.2')!;
 const fixture:Fixture={...createFixture('shelf',2,3,'active'),width:.954,depth:.419,height:1.8,rotation:180,placementMode:'floor',assetPresetId:preset,shapeKey:'lateral-glass-showcase-closed'};
 const type:FixtureTypeDefinition={id:'lateral-type',name:'61-830-39-2',width:.954,depth:.419,height:1.8,assetModelId:asset.id,frontClearance:0,sideClearance:0,utilities:[]};
 const levels:Level[]=[{id:'active',name:'Active',elevation:0,height:3.2,locked:false}];
 const buffer=await (await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buffer.byteLength).toBe(299048);
 expect((await authenticateVerifiedNativeAsset(buffer))?.sha256).toBe('4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2');
 const source=await parseImportedGltfBuffer(buffer),imported=createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],[]);
 const meshes:THREE.Mesh[]=[];imported.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
 const before=meshes.map(m=>({geometry:m.geometry,color:m.geometry.getAttribute('color'),normal:m.geometry.getAttribute('normal'),material:m.material as THREE.MeshStandardMaterial,order:m.renderOrder}));
 expect(()=>prepareFastBuiltinPreview(imported)).toThrow('identity budget');
 const opaque=meshes.find(m=>!(m.material as THREE.Material).transparent)!;
 const color=opaque.geometry.getAttribute('color') as THREE.BufferAttribute,old=color.array[0];color.array[0]=1;
 expect(()=>prepareFastBuiltinPreview(imported,true,true)).toThrow('showcase invalid authored opaque RGB');color.array[0]=old;
 prepareFastBuiltinPreview(imported,true,true);
 expect(imported.userData).toMatchObject({fastBuiltinBytes:299048,fastBuiltinRenderTriangles:4072,fastBuiltinDraws:4,fastBuiltinTransparentMeshes:3});
 for(const [i,m] of meshes.entries()){
  const a=before[i],mat=m.material as THREE.MeshStandardMaterial;
  expect(m.geometry).toBe(a.geometry);expect(m.geometry.getAttribute('color')).toBe(a.color);expect(m.geometry.getAttribute('normal')).toBe(a.normal);expect(m.renderOrder).toBe(a.order);
  if(a.material.transparent){expect(mat).toBeInstanceOf(THREE.MeshStandardMaterial);expect(mat.transparent).toBe(true);expect(mat.depthWrite).toBe(false);expect(mat.opacity).toBe(1);expect(mat.side).toBe(THREE.FrontSide);expect(mat.blending).toBe(THREE.NormalBlending);}
  else {expect(mat).toBeInstanceOf(THREE.MeshLambertMaterial);expect(mat.vertexColors).toBe(true);expect(mat.emissive.getHex()).toBe(0);}
 }
 expect(canStageFocusedScaleNear(1,47672,488,4,preset)).toBe(true);
 for(const [n,b,t,d] of [[2,47672,488,4],[1,47673,488,4],[1,47672,487,4],[1,47672,488,5]])expect(canStageFocusedScaleNear(n,b,t,d,preset)).toBe(false);
 disposeTree(imported);disposeTree(source);
});

it('gates exact WebSpeezaSL-S dedicated floor register only and retains physical open bays, worktop and tower in cheap proxy',()=>{
 const project=createDefaultProject('retail'),preset='teraoka-webspeeza-sl-s';
 const near=builtinAssetForPreset(preset,'near','0.1.2')!;
 const fixture:Fixture={...createFixture('register',1,1,'active'),id:'speeza',width:1.7,depth:.45,height:1.38,placementMode:'floor',assetPresetId:preset,shapeKey:'pos-checkout-lane-tower'};
 const type:FixtureTypeDefinition={id:'speeza-type',name:'WebSpeezaSL-S',assetModelId:near.id,width:1.7,depth:.45,height:1.38,frontClearance:0,sideClearance:0,utilities:[]};
 const linked={...fixture,fixtureTypeId:type.id};
 expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
 for(const changed of [{...linked,assetPresetId:'teraoka-webspeeza-sl'},{...linked,shapeKey:'pos-self-checkout' as const},{...linked,kind:'custom' as const},{...linked,width:1.6},{...linked,depth:.46},{...linked,height:1.4},{...linked,placementMode:'surface' as const},{...linked,supportFixtureId:'stale'},{...linked,hostWallId:'stale'},{...linked,phase:'demolish' as const},{...linked,levelId:'other'}])expect(fastBuiltinFixtureImportRequests([changed],[type],[near],'active')).toEqual([]);
 const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_pos-checkout-lane-tower') as THREE.InstancedMesh;
 expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
 const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
 const front=(x:number,y:number)=>new THREE.Raycaster(new THREE.Vector3(-x/1700,y/1380-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0].point.z*450;
 for(const x of [-700,-550,-400,340,500,670])for(const y of [170,390])expect(front(x,y)).toBeCloseTo(189,3);
 for(const x of [-814,-294,196,814])expect(front(x,400)).toBeCloseTo(-211,3);
 for(const x of [310,690])expect(front(x,550)).toBeCloseTo(-213,3);
 for(const x of [-730,-450,450,730])for(const z of [-150,0,150]){
   const hit=new THREE.Raycaster(new THREE.Vector3(-x/1700,1,z/450),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];
   expect((hit.point.y+.5)*1380).toBeCloseTo(630,3);
 }
 for(const x of [-795,795])for(const z of [-181,181]){
   const hit=new THREE.Raycaster(new THREE.Vector3(-x/1700,-1,z/450),new THREE.Vector3(0,1,0)).intersectObject(local)[0];
   expect(hit.point.y).toBeCloseTo(-.5,6);
 }
 local.material.dispose();disposeTree(batch);
});

it('authenticates WebSpeezaSL-S Far four opaque inert materials and Near source unchanged; forbids old generic POS from linking native',async()=>{
 const preset='teraoka-webspeeza-sl-s',project=createDefaultProject('retail');
 const near=builtinAssetForPreset(preset,'near','0.1.2')!;
 const fixture:Fixture={...createFixture('register',1,1,'active'),width:1.7,depth:.45,height:1.38,placementMode:'floor',rotation:180,assetPresetId:preset,shapeKey:'pos-checkout-lane-tower'};
 const type:FixtureTypeDefinition={id:'speeza-type',name:'WebSpeezaSL-S',assetModelId:near.id,width:1.7,depth:.45,height:1.38,frontClearance:0,sideClearance:0,utilities:[]};
 const levels:Level[]=[{id:'active',name:'Active',elevation:0,height:3.2,locked:false}];
 for(const [lod,triangles,bytes,sha] of [['far',384,32116,'17442c57de4f0b778f32e76d624f5626384803b06eb433a8e8ea14601ec17b9e'],['near',4080,218204,'67a6dadf195bccf4d913bd6c0902e3636201686e956d7bf446e216572db3bb77']] as const){
  const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buffer=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buffer.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buffer))?.sha256).toBe(sha);
  const source=await parseImportedGltfBuffer(buffer);
  for(const changed of [{...fixture,assetPresetId:'teraoka-webspeeza-sl'},{...fixture,shapeKey:'pos-self-checkout' as const},{...fixture,kind:'custom' as const},{...fixture,phase:'demolish' as const},{...fixture,supportFixtureId:'stale'},{...fixture,hostWallId:'stale'},{...fixture,levelId:'missing'}])expect(()=>createImportedFixtureRoot(source,changed,type,asset,project,levels,[changed],[])).toThrow('専用の床置什器');
  expect(()=>createImportedFixtureRoot(source,{...fixture,width:1.6},type,asset,project,levels,[fixture],[])).toThrow('配置寸法');
  const imported=createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],[]);
  expect(imported.userData).toMatchObject({importedAssetWorldBaseElevationMm:0,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:triangles,importedAssetFittedSizeMm:{width:1700,height:1380,depth:450}});
  const meshes:THREE.Mesh[]=[];imported.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
  const before=meshes.map(m=>({geometry:m.geometry,normal:m.geometry.getAttribute('normal'),material:m.material as THREE.MeshStandardMaterial}));
  for(const {geometry,material}of before){expect(geometry.getAttribute('color')).toBeUndefined();expect(material).toBeInstanceOf(THREE.MeshStandardMaterial);expect(material.transparent).toBe(false);expect(material.emissive.getHex()).toBe(0);}
  if(lod==='far'){
   const screen=meshes.find(m=>(m.material as THREE.Material).name.startsWith('Dark charcoal'))!,mat=screen.material as THREE.MeshStandardMaterial;
   mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('WebSpeeza exact nonemissive material');mat.emissive.setRGB(0,0,0);
   mat.color.setRGB(.7,.7,.7);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('WebSpeeza exact nonemissive material');mat.color.setRGB(.025,.031,.035);
   prepareFastBuiltinPreview(imported);
   expect(imported.userData).toMatchObject({fastBuiltinBytes:bytes,fastBuiltinDraws:4,fastBuiltinRenderTriangles:384,fastBuiltinTransparentMeshes:0});
   for(const [i,m]of meshes.entries()){expect(m.geometry).toBe(before[i].geometry);expect(m.geometry.getAttribute('normal')).toBe(before[i].normal);expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);expect((m.material as THREE.MeshLambertMaterial).vertexColors).toBe(false);}
  }
  disposeTree(imported);disposeTree(source);
 }
});

it('gates only exact MSHC ramp-installed reference; retains the distinct low front ramp and closed high-body proxy',()=>{
 const project=createDefaultProject('retail'),preset='maruzen-mshc30se-ramp-reference';
 const near=builtinAssetForPreset(preset,'near','0.1.2')!;
 const fixture:Fixture={...createFixture('custom',1,1,'active'),id:'mshc',width:1.35,depth:1.3,height:2,placementMode:'floor',assetPresetId:preset,manufacturer:'マルゼン',model:'MSHC-30SE',shapeKey:'cart-in-disinfection-cabinet-ramp-reference'};
 const type:FixtureTypeDefinition={id:'mshc-type',name:'MSHC-30SE ramp reference',assetModelId:near.id,width:1.35,depth:1.3,height:2,frontClearance:0,sideClearance:0,utilities:[]};
 const linked={...fixture,fixtureTypeId:type.id};
 expect(fastBuiltinFixtureImportRequests([linked],[type],[near],'active')).toHaveLength(1);
 for(const changed of [{...linked,assetPresetId:'maruzen-mshc-30se'},{...linked,shapeKey:'cabinet-solid' as const},{...linked,kind:'register' as const},{...linked,manufacturer:'other'},{...linked,model:'other'},{...linked,width:1.3505},{...linked,width:1.3},{...linked,depth:1},{...linked,height:1.9},{...linked,placementMode:'surface' as const},{...linked,supportFixtureId:'stale'},{...linked,hostWallId:'stale'},{...linked,phase:'demolish' as const},{...linked,levelId:'other'}])expect(fastBuiltinFixtureImportRequests([changed],[type],[near],'active')).toEqual([]);
 const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_cart-in-disinfection-cabinet-ramp-reference') as THREE.InstancedMesh;
 expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,6);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,6);}
 const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
 const top=(x:number,z:number)=>{const hit=new THREE.Raycaster(new THREE.Vector3(x/1350,1,z/1300),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];return (hit.point.y+.5)*2000;};
 for(const x of [-500,0,500])for(const [z,h] of [[-600,5],[-500,13],[-400,21]])expect(top(x,z)).toBeCloseTo(h,2);
 for(const x of [-300,0,300])for(const z of [-300,0,500])expect(top(x,z)).toBeCloseTo(1920,2);
 const front=new THREE.Raycaster(new THREE.Vector3(300/1350,900/2000-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0];
 expect(front.point.z*1300).toBeCloseTo(-349,2);
 local.material.dispose();disposeTree(batch);
 const nominal=createFastFixtureBatch([{...fixture,id:'legacy',assetPresetId:'maruzen-mshc-30se',shapeKey:'cabinet-solid',depth:1}],project);
 expect(nominal.getObjectByName('Fixture_FastBatch_Bodies_cart-in-disinfection-cabinet-ramp-reference')).toBeUndefined();disposeTree(nominal);
});

it('authenticates MSHC ramp exact LODs, inert materials and native full envelope; never upgrades old nominal cabinet',async()=>{
 const project=createDefaultProject('retail'),preset='maruzen-mshc30se-ramp-reference';
 const near=builtinAssetForPreset(preset,'near','0.1.2')!;
 const fixture:Fixture={...createFixture('custom',1,1,'active'),id:'mshc',width:1.35,depth:1.3,height:2,placementMode:'floor',rotation:180,assetPresetId:preset,manufacturer:'マルゼン',model:'MSHC-30SE',shapeKey:'cart-in-disinfection-cabinet-ramp-reference'};
 const type:FixtureTypeDefinition={id:'mshc-type',name:'MSHC-30SE ramp reference',assetModelId:near.id,width:1.35,depth:1.3,height:2,frontClearance:0,sideClearance:0,utilities:[]};
 const levels:Level[]=[{id:'active',name:'Active',elevation:0,height:3.2,locked:false}];
 for(const [lod,triangles,bytes,sha] of [['far',444,34992,'5ca7e582a10c8381dcfee76ebea960cd3ce3b2ea6c5656cbdf69aaa42f1c08c3'],['near',3084,171272,'52bf4954b6e94289b2f4061c9781b0bf5c6761b3fdb5f115a6be55a03a30108e']] as const){
  const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buffer=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
  expect(buffer.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buffer))?.sha256).toBe(sha);
  const source=await parseImportedGltfBuffer(buffer);
  for(const changed of [{...fixture,assetPresetId:'maruzen-mshc-30se'},{...fixture,shapeKey:'cabinet-solid' as const},{...fixture,kind:'register' as const},{...fixture,manufacturer:'other'},{...fixture,model:'other'},{...fixture,phase:'demolish' as const},{...fixture,supportFixtureId:'stale'},{...fixture,hostWallId:'stale'},{...fixture,levelId:'missing'}])expect(()=>createImportedFixtureRoot(source,changed,type,asset,project,levels,[changed],[])).toThrow('専用の床置什器');
  expect(()=>createImportedFixtureRoot(source,{...fixture,depth:1},type,asset,project,levels,[fixture],[])).toThrow('配置寸法');
  const imported=createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],[]);
  expect(imported.userData).toMatchObject({importedAssetWorldBaseElevationMm:0,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:triangles,importedAssetFittedSizeMm:{width:1350,height:2000,depth:1300}});
  const meshes:THREE.Mesh[]=[];imported.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
  const before=meshes.map(m=>({geometry:m.geometry,normal:m.geometry.getAttribute('normal'),material:m.material as THREE.MeshStandardMaterial}));
  for(const {geometry,material}of before){expect(geometry.getAttribute('color')).toBeUndefined();expect(material).toBeInstanceOf(THREE.MeshStandardMaterial);expect(material.transparent).toBe(false);expect(material.emissive.getHex()).toBe(0);}
  if(lod==='far'){
   const screen=meshes.find(m=>(m.material as THREE.Material).name.startsWith('Charcoal'))!,mat=screen.material as THREE.MeshStandardMaterial;
   mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('MSHC ramp exact nonemissive material');mat.emissive.setRGB(0,0,0);
   prepareFastBuiltinPreview(imported);
   expect(imported.userData).toMatchObject({fastBuiltinBytes:bytes,fastBuiltinDraws:4,fastBuiltinRenderTriangles:444,fastBuiltinTransparentMeshes:0});
   for(const [i,m]of meshes.entries()){expect(m.geometry).toBe(before[i].geometry);expect(m.geometry.getAttribute('normal')).toBe(before[i].normal);expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
  }
  disposeTree(imported);disposeTree(source);
 }
});

describe('XFX exact static direct-ceiling native admission',()=>{
 it('authenticates near/far and one full ceiling, maintains direct-contact FL and never emits',async()=>{
  const project=createDefaultProject('retail'),preset='panasonic-xfx450denle9',levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
  const host:Ceiling={id:'host',name:'ceiling',levelId:'active',x:0,y:0,width:4,depth:4,elevation:2.7,thickness:.12,locked:false};
  const fixture:Fixture={...createFixture('custom',2,2,'active'),id:'xfx',x:1.4,y:1.8,width:1.25,depth:.23,height:.05,rotation:45,placementMode:'ceiling',shapeKey:'linear-led-base-light-surface',assetPresetId:preset,manufacturer:'パナソニック エレクトリックワークス',model:'XFX450DEN LE9',fixtureTypeId:'type-xfx'};
  const near=builtinAssetForPreset(preset,'near','0.1.1')!;
  const type:FixtureTypeDefinition={id:'type-xfx',name:'XFX light OFF',width:1.25,depth:.23,height:.05,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
  const ctx={walls:[],levels,ceilings:[host],defaultStoreyHeight:3.2};
  expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active')).toEqual([]);
  expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active',ctx)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.1')?.storageKey);
  const badHosts:Ceiling[][]=[[],[{...host,width:1}],[{...host,levelId:'other'}],[host,{...host,id:'duplicate'}],[host,{...host,id:'conflict',elevation:2.6}]];
  const badFixtures:Partial<Fixture>[]=[{assetPresetId:'other'},{shapeKey:'aircon-cassette-panel'},{kind:'aircon'},{manufacturer:'other'},{model:'other'},{width:1.2505},{placementMode:'floor'},{placementMode:'surface'},{placementMode:undefined},{hostWallId:'bad'},{hostWallSide:1},{supportFixtureId:'bad'},{phase:'demolish'}];
  for(const h of badHosts)expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active',{...ctx,ceilings:h})).toEqual([]);
  for(const patch of badFixtures)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type],[near],'active',ctx)).toEqual([]);
  for(const [lod,triangles,bytes,sha] of [['near',1392,71212,'319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e'],['far',500,32280,'511f5db82dc68101dfbaa260c5af926756f63278817f0c997686ef683bdbe4c9']] as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.1')!,buffer=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
   expect(buffer.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buffer))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buffer);
   for(const h of badHosts)expect(()=>createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],h)).toThrow('天井直付照明');
   for(const patch of badFixtures)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type,asset,project,levels,[fixture],[host])).toThrow('天井直付照明');
   const imported=createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],[host]);
   expect(imported.position.y).toBeCloseTo(6.65,6);
   expect(imported.userData).toMatchObject({importedAssetDirectCeilingHostVerified:true,importedAssetDirectCeilingTopElevationMm:2700,importedAssetLightState:'off',importedAssetPlacementBaseElevationMm:2650,importedAssetWorldBaseElevationMm:6650,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:triangles,importedAssetFittedSizeMm:{width:1250,depth:230,height:50},importedAssetInstallationStatus:'unverified'});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(6.65,6);expect(world.max.y).toBeCloseTo(6.7,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});
   expect(meshes).toHaveLength(3);for(const mesh of meshes){const mat=mesh.material as THREE.MeshStandardMaterial;expect(mat.transparent).toBe(false);expect(mat.emissive.getHex()).toBe(0);}
   if(lod==='far'){
    const mat=meshes[0].material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('XFX exact nonemissive material');mat.emissive.setRGB(0,0,0);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:3,fastBuiltinRenderTriangles:500,fastBuiltinTransparentMeshes:0});
    for(const mesh of meshes){expect(mesh.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((mesh.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }
   if(lod==='near'){
    const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();
    proxy.name='Fixture_Proxy_xfx';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(1.25,.05,.23),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,y:1.9,rotation:-45},raised={...host,elevation:2.8};
    expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[raised])).toBe(true);
    expect(imported.position.y).toBeCloseTo(6.75,6);expect(imported.userData.importedAssetDirectCeilingTopElevationMm).toBe(2800);expect(imported.rotation.y).toBeCloseTo(Math.PI/4,6);
    expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,x:20}],project,levels,[raised])).toBe(false);
    expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[raised,{...raised,id:'duplicate'}])).toBe(false);
    expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,model:'spoof'}],project,levels,[raised])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
});

describe('QT-300 exact static maximum-height surface native admission',()=>{
 const preset='toshibatec-qt300-15-white-max419';
 const project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const desk:Fixture={...createFixture('table2',2,2,'active'),id:'qt-desk',x:1,y:1,width:1,depth:.7,height:.85,rotation:0,placementMode:'floor'};
 const fixture:Fixture={...createFixture('register',2,2,'active'),id:'qt',x:1.3,y:1.2,width:.359,depth:.28,height:.419,rotation:30,placementMode:'surface',supportFixtureId:desk.id,shapeKey:'pos-compact-15-integrated-printer',assetPresetId:preset,manufacturer:'東芝テック',model:'QT-300',fixtureTypeId:'type-qt'};
 const near=builtinAssetForPreset(preset,'near','0.1.1')!;
 const type:FixtureTypeDefinition={id:'type-qt',name:'QT-300 15型 white OFF',width:.359,depth:.28,height:.419,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
 const badFixtures:Partial<Fixture>[]=[{assetPresetId:'toshibatec-qt300'},{shapeKey:'pos-compact'},{manufacturer:'other'},{model:'other'},{kind:'custom'},{width:.3595},{depth:.2805},{height:.403},{placementMode:undefined},{placementMode:'floor'},{supportFixtureId:undefined},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{x:5},{levelId:'other'}];
 const badDesks:Fixture[][]=[[],[{...desk,levelId:'other'}],[{...desk,height:undefined}],[{...desk,phase:'demolish'}],[{...desk,width:.3}],[desk,{...desk}]];
 it('admits exact linked grounded support only and keeps inert proxy within the measured envelope',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture,desk],[type],[near],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.1')?.storageKey);
  for(const patch of badFixtures)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch},desk],[type],[near],'active')).toEqual([]);
  for(const supports of badDesks)expect(fastBuiltinFixtureImportRequests([fixture,...supports],[type],[near],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture,desk],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_pos-compact-15-integrated-printer') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const colors=mesh.geometry.getAttribute('color');expect(colors.count).toBe(mesh.geometry.getAttribute('position').count);expect(Array.from(colors.array).some(v=>v<.02)).toBe(true);
  const invalid=createFastFixtureBatch([{...fixture,x:5},desk],project);
  expect(invalid.getObjectByName('Fixture_FastBatch_Bodies_pos-compact-15-integrated-printer')).toBeUndefined();
  disposeTree(batch);disposeTree(invalid);
 });
 it('authenticates Near/Far, rejects old or unsupported native links, preserves exact support FL/materials and rejects retained stale transforms',async()=>{
  for(const [lod,triangles,bytes,sha] of [['near',1020,52540,'d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c'],['far',456,25620,'8bdbf0857682fd38f38e18c7ad7011a3e42d12cf5d1c21ba2e27f72127fe584e']] as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.1')!,buffer=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
   expect(buffer.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buffer))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buffer);
   for(const patch of badFixtures){const changed={...fixture,...patch};expect(()=>createImportedFixtureRoot(source,changed,type,asset,project,levels,[changed,desk],[])).toThrow('QT-300');}
   for(const supports of badDesks)expect(()=>createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture,...supports],[])).toThrow('QT-300');
   const imported=createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture,desk],[]);
   expect(imported.userData).toMatchObject({importedAssetSurfaceSupportVerified:true,importedAssetSurfaceSupportId:desk.id,importedAssetDeviceState:'off',importedAssetPlacementBaseElevationMm:850,importedAssetWorldBaseElevationMm:4850,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:triangles,importedAssetFittedSizeMm:{width:359,depth:280,height:419},importedAssetInstallationStatus:'unverified'});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.85,6);expect(world.max.y).toBeCloseTo(5.269,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});
   expect(meshes).toHaveLength(4);const geometry=meshes.map(m=>m.geometry);
   for(const m of meshes){const mat=m.material as THREE.MeshStandardMaterial;expect(mat.transparent).toBe(false);expect(mat.emissive.getHex()).toBe(0);expect(m.geometry.getAttribute('color')).toBeUndefined();}
   if(lod==='far'){
    const m=meshes.find(m=>(m.material as THREE.Material).name==='Inactive touch screen surface')!,mat=m.material as THREE.MeshStandardMaterial;
    mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('QT-300 exact nonemissive material');mat.emissive.setRGB(0,0,0);
    mat.color.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('QT-300 exact nonemissive material');mat.color.setRGB(.027,.033,.037);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:456,fastBuiltinTransparentMeshes:0});
    for(const [i,m]of meshes.entries()){expect(m.geometry).toBe(geometry[i]);expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }else{
    const modelRoot=new THREE.Group(),level=levelRoot('active',4);
    for(const f of [fixture,desk]){const proxy=new THREE.Group();proxy.name='Fixture_Proxy_'+f.id;proxy.userData={selectableType:'fixture',selectableId:f.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(f.width,f.height??1,f.depth),new THREE.MeshBasicMaterial()));level.add(proxy);}
    modelRoot.add(level,imported);
    const raised={...desk,height:.9},moved={...fixture,x:1.31,rotation:-30};
    expect(updateRetainedFixtureTransforms(modelRoot,[moved,raised],project,levels,[])).toBe(true);expect(imported.position.y).toBeCloseTo(4.9,6);expect(imported.rotation.y).toBeCloseTo(Math.PI/6,6);
    expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,x:5},raised],project,levels,[])).toBe(false);
    expect(updateRetainedFixtureTransforms(modelRoot,[moved,{...raised,width:.2}],project,levels,[])).toBe(false);
    expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,model:'spoof'},raised],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
});

it('QT-300 exact invalid dedicated references use an inert exact-envelope detailed/GLB proxy; old generic remains unchanged',()=>{
 const project=createDefaultProject('retail'),level:Level={id:'active',name:'Active',elevation:0,height:3.2,locked:false};
 const desk:Fixture={...createFixture('counter',1,1,'active'),id:'desk-qt',name:'desk',x:1,y:1,width:1.2,depth:.8,height:.85,rotation:0,placementMode:'floor'};
 const qt:Fixture={...createFixture('register',1,1,'active'),id:'qt-inert',name:'qt-inert',x:1.3,y:1.2,width:.359,depth:.28,height:.419,rotation:0,placementMode:'surface',supportFixtureId:desk.id,assetPresetId:'toshibatec-qt300-15-white-max419',shapeKey:'pos-compact-15-integrated-printer',manufacturer:'東芝テック',model:'QT-300'};
 const cases:Fixture[]=[{...qt,supportFixtureId:undefined},{...qt,x:5},{...qt,width:.3595},{...qt,manufacturer:'unknown'},{...qt,assetPresetId:'other'}];
 for(const value of cases){
  const model=new THREE.Group(),helper=new THREE.Group();
  buildStackedStoreModel(model,helper,project,[level],level.id,[],[value,desk],[],[],[],[],DEFAULT_MATERIALS,DEFAULT_VIEW_SETTINGS,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
  const check=(root:THREE.Group)=>{
   const node=root.getObjectByName('Fixture_qt-inert')!;expect(node).toBeTruthy();
   const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);
   const mat=meshes[0].material as THREE.MeshStandardMaterial;expect(mat.emissive.getHex()).toBe(0);
   const bounds=new THREE.Box3().setFromObject(node),size=bounds.getSize(new THREE.Vector3());
   expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);
  };
  check(model);const staging=createGlbExportStaging(model,createLevelPresentationState());check(staging.root);staging.dispose();disposeTree(model);disposeTree(helper);
 }
 const model=new THREE.Group(),helper=new THREE.Group();
 const valid={...qt},old:Fixture={...qt,id:'legacy-qt',name:'legacy-qt',assetPresetId:'toshibatec-qt300',shapeKey:'pos-compact'};
 buildStackedStoreModel(model,helper,project,[level],level.id,[],[valid,old,desk],[],[],[],[],DEFAULT_MATERIALS,DEFAULT_VIEW_SETTINGS,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
 const validNode=model.getObjectByName('Fixture_qt-inert')!,oldNode=model.getObjectByName('Fixture_legacy-qt')!;
 expect(validNode.children.length).toBeGreaterThan(0);expect(oldNode.children.length).toBeGreaterThan(1);
 let oldEmission=false;oldNode.traverse(o=>{if(o instanceof THREE.Mesh&&o.material instanceof THREE.MeshStandardMaterial&&o.material.emissive.getHex()!==0)oldEmission=true;});expect(oldEmission).toBe(true);
 disposeTree(model);disposeTree(helper);
});

describe('RFT-120MTCJ exact closed handle-envelope native admission',()=>{
 const preset='hoshizaki-rft120mtcj-handle476',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('freezer',1,1,'active'),id:'rft',name:'rft',x:1,y:1,width:1.2,depth:.476,height:.8,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'cold-freezer-worktable-closed',manufacturer:'ホシザキ',model:'RFT-120MTCJ',fixtureTypeId:'rft-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'rft-type',name:'RFT-120MTCJ closed OFF',width:1.2,depth:.476,height:.8,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'hoshizaki-rft120mncj'},{shapeKey:'fridge-counter'},{manufacturer:'other'},{model:'RFT-120MNCJ'},{kind:'custom'},{depth:.45},{depth:.4765},{height:.79},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('gates exact nominal floor only; top is the real 450mm deck rather than the 26mm handle strip',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_cold-freezer-worktable-closed') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  const fromTop=(x:number,z:number)=>new THREE.Raycaster(new THREE.Vector3(x/1200,1,z/476),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];
  for(const x of [-580,0,580])for(const z of [-210,13,236])expect((fromTop(x,z).point.y+.5)*800).toBeCloseTo(800,3);
  for(const x of [78,-370])expect((fromTop(x,-235).point.y+.5)*800).toBeLessThan(750);
  for(const x of [281,-539])for(const z of [-99,175]){
   const hit=new THREE.Raycaster(new THREE.Vector3(x/1200,-1,z/476),new THREE.Vector3(0,1,0)).intersectObject(local)[0];expect(hit.point.y).toBeCloseTo(-.5,6);
  }
  local.material.dispose();disposeTree(batch);
  const qtAsset=builtinAssetForPreset('toshibatec-qt300-15-white-max419','near','0.1.1')!;
  const qtType:FixtureTypeDefinition={id:'qt-type',name:'QT300',assetModelId:qtAsset.id,width:.359,depth:.28,height:.419,frontClearance:0,sideClearance:0,utilities:[]};
  const qt:Fixture={...createFixture('register',1,1,'active'),id:'qt-rft-child',name:'child',x:1.4,y:1.07,width:.359,depth:.28,height:.419,placementMode:'surface',rotation:0,supportFixtureId:fixture.id,assetPresetId:'toshibatec-qt300-15-white-max419',shapeKey:'pos-compact-15-integrated-printer',manufacturer:'東芝テック',model:'QT-300',fixtureTypeId:qtType.id};
  expect(fastBuiltinFixtureImportRequests([fixture,qt],[qtType],[qtAsset],'active')).toHaveLength(1);
  expect(fastBuiltinFixtureImportRequests([fixture,{...qt,y:1.01}],[qtType],[qtAsset],'active')).toHaveLength(0);
  expect(fastBuiltinFixtureImportRequests([{...fixture,depth:.4765},qt],[qtType],[qtAsset],'active')).toHaveLength(0);
 });
 it('authenticates exact Near/Far original 4 static materials, never upgrades old model or stale retained transform',async()=>{
  for(const [lod,triangles,bytes,sha] of [['near',2410,129832,'9cd6fb6c2dc371d2f7962545bca5420422e2d7986acc7c774d9d6dcc94eaf48b'],['far',478,36008,'f69e3c079805034074834134f3b9fda86e3224c82811ba14bc5365337508aab8']] as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buffer=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buffer.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buffer))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buffer);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('RFT-120MTCJ');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetReferenceDeckMm:{width:1200,depth:450,height:800,rearOffset:13},importedAssetDeviceState:'off',importedAssetDoorState:'closed',importedAssetSupportLoadStatus:'unverified',importedAssetPlacementBaseElevationMm:0,importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:triangles,importedAssetFittedSizeMm:{width:1200,depth:476,height:800}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(4.8,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   const geometry=meshes.map(m=>m.geometry);
   for(const mesh of meshes){const mat=mesh.material as THREE.MeshStandardMaterial;expect(mat.transparent).toBe(false);expect(mat.emissive.getHex()).toBe(0);expect(mesh.geometry.getAttribute('color')).toBeUndefined();}
   if(lod==='far'){
    const m=meshes.find(m=>(m.material as THREE.Material).name==='Satin stainless cabinet and tabletop')!,mat=m.material as THREE.MeshStandardMaterial;
    mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('RFT exact nonemissive material');mat.emissive.setRGB(0,0,0);
    mat.color.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('RFT exact nonemissive material');mat.color.setRGB(.35,.37,.38);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:478,fastBuiltinTransparentMeshes:0});
    for(const [i,m]of meshes.entries()){expect(m.geometry).toBe(geometry[i]);expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }else{
    const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_rft';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(1.2,.8,.476),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.rotation.y).toBeCloseTo(-Math.PI/6,6);
    for(const patch of [{depth:.4765},{model:'RFT-120MNCJ'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated RFT uses a nonemissive exact authored box in detailed and GLB staging; previous generic and RT remain',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  const cases:Fixture[]=[{...fixture,depth:.45},{...fixture,depth:.4765},{...fixture,model:'RFT-120MNCJ'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface'}];
  for(const value of cases){
   const model=new THREE.Group(),helper=new THREE.Group();
   buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}),policy);
   const check=(root:THREE.Group)=>{
    const node=root.getObjectByName('Fixture_rft')!;expect(node).toBeTruthy();const meshes:THREE.Mesh[]=[];
    node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);
    expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);
    const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);
   };
   check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const oldRtAsset=builtinAssetForPreset('hoshizaki-rt120mncgml','near','0.1.2')!;
  const oldRt:Fixture={...fixture,id:'old-rt',name:'old-rt',kind:'custom',assetPresetId:'hoshizaki-rt120mncgml',model:'RT-120MNCG-ML',shapeKey:'cold-worktable-closed',depth:.626,fixtureTypeId:'old-rt-type'};
  const oldRtType={...type(),id:oldRt.fixtureTypeId!,depth:.626,assetModelId:oldRtAsset.id};
  expect(fastBuiltinFixtureImportRequests([oldRt],[oldRtType],[oldRtAsset],'active')).toHaveLength(1);
  const oldGeneric:Fixture={...fixture,assetPresetId:'hoshizaki-rft120mncj',shapeKey:'fridge-counter',depth:.45,model:'RFT-120MNCJ'};
  expect(fastBuiltinFixtureImportRequests([oldGeneric],[type()],[near()],'active')).toHaveLength(0);
  const model=new THREE.Group(),helper=new THREE.Group();
  buildStackedStoreModel(model,helper,project,levels,'active',[],[oldGeneric],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}),policy);
  expect(model.getObjectByName('Fixture_rft')!.children.length).toBeGreaterThan(1);disposeTree(model);disposeTree(helper);
 });
});

describe('SAR-ES120FU exact empty open-top native glass admission',()=>{
 const preset='panasonic-sar-es120fu-open-glass',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('fridge',1,1,'active'),id:'sar',name:'sar',x:1,y:1,width:1.17,depth:.87,height:.83,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'showcase-island-open-glass',manufacturer:'パナソニック',model:'SAR-ES120FU',fixtureTypeId:'sar-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'sar-type',name:'SAR-ES120FU open OFF',width:1.17,depth:.87,height:.83,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'panasonic-sar-es120fu'},{shapeKey:'showcase-island'},{manufacturer:'other'},{model:'other'},{kind:'custom'},{depth:.8705},{height:.82},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('gates exact floor linked only; cheap proxy stays open and does not paint opaque glass or lid',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_showcase-island-open-glass') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  for(const x of [-400,0,400])for(const z of [-250,0,250]){
   const hit=new THREE.Raycaster(new THREE.Vector3(x/1170,1,z/870),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];expect((hit.point.y+.5)*830).toBeCloseTo(484,3);
  }
  for(const x of [-446,446])for(const z of [-247,259]){
   const hit=new THREE.Raycaster(new THREE.Vector3(x/1170,-1,z/870),new THREE.Vector3(0,1,0)).intersectObject(local)[0];expect(hit.point.y).toBeCloseTo(-.5,6);
  }
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates exact one four-pane normalized RGBA mesh and 3 opaque roles; no opaque glass shadow or geometry mutation',async()=>{
  for(const [lod,triangles,bytes,sha] of [['near',2854,155608,'f69eec6328e195344c1c6c1b19383f639399fce5bc03ac389671f1da3f9973f2'],['far',486,40116,'4d312af33786c10d0d331954e7665bbc3f8a3ae2097dfd6e57a9e03e33de1608']] as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buffer=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buffer.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buffer))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buffer);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('SAR-ES120FU');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDeviceState:'off',importedAssetDisplayState:'empty-open-top',importedAssetOpticalStatus:'illustrative-unverified',importedAssetSupportLoadStatus:'unverified',importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:triangles,importedAssetFittedSizeMm:{width:1170,depth:870,height:830}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(4.83,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   const glass=meshes.find(m=>(m.material as THREE.Material).transparent)!,mat=glass.material as THREE.MeshStandardMaterial,color=glass.geometry.getAttribute('color') as THREE.BufferAttribute;
   expect(glass.castShadow).toBe(false);expect(glass.receiveShadow).toBe(false);expect(mat.side).toBe(THREE.FrontSide);expect(mat.depthWrite).toBe(false);expect(mat.depthTest).toBe(true);expect(mat.opacity).toBe(1);expect(mat.emissive.getHex()).toBe(0);expect(color.normalized).toBe(true);expect(color.array).toBeInstanceOf(Uint16Array);expect(color.itemSize).toBe(4);expect(color.count).toBe(96);
   const tuples=Array.from({length:96},(_,i)=>Array.from(color.array.slice(i*4,i*4+4)).join(','));
   expect(tuples.filter(t=>t==='32768,43253,45875,2294')).toHaveLength(32);expect(tuples.filter(t=>t==='24903,43908,45875,34734')).toHaveLength(64);
   for(const m of meshes.filter(m=>m!==glass)){expect(m.castShadow).toBe(true);expect((m.material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);}
   if(lod==='far'){
    const old=color.array[3];color.array[3]=65535;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('SAR exact RGBA');color.array[3]=old;
    mat.depthWrite=true;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('SAR exact RGBA');mat.depthWrite=false;
    const white=meshes.find(m=>(m.material as THREE.Material).name==='White coated cabinet and tray')!.material as THREE.MeshStandardMaterial;
    white.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('SAR exact opaque material');white.emissive.setRGB(0,0,0);
    const geometry=glass.geometry,order=glass.renderOrder;prepareFastBuiltinPreview(imported);
    expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:486,fastBuiltinTransparentMeshes:1});
    expect(glass.geometry).toBe(geometry);expect(glass.geometry.getAttribute('color')).toBe(color);expect(glass.renderOrder).toBe(order);
    expect(glass.material).toBeInstanceOf(THREE.MeshStandardMaterial);expect(glass.material).not.toBe(mat);
    expect((glass.material as THREE.MeshStandardMaterial).side).toBe(THREE.FrontSide);expect((glass.material as THREE.MeshStandardMaterial).depthWrite).toBe(false);
    for(const m of meshes.filter(m=>m!==glass)){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }else{
    const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_sar';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(1.17,.83,.87),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.rotation.y).toBeCloseTo(-Math.PI/6,6);
    for(const patch of [{height:.8305},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated SAR uses only exact inert envelope in detailed/GLB staging; old generic remains',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  const cases:Fixture[]=[{...fixture,depth:.8705},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface'}];
  for(const value of cases){
   const model=new THREE.Group(),helper=new THREE.Group();
   buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}),policy);
   const check=(root:THREE.Group)=>{
    const node=root.getObjectByName('Fixture_sar')!;expect(node).toBeTruthy();const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);
    expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);
   };
   check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'panasonic-sar-es120fu',shapeKey:'showcase-island'};
  expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('MGTX-126F exact nominal body/backguard native reference',()=>{
 const preset='maruzen-mgtx126f-backguard1000',project=createDefaultProject('restaurant'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('stove',1,1,'active'),id:'mgtx',name:'mgtx',x:1,y:1,width:1.2,depth:.6,height:1,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'gas-table-four-ring-backguard-nominal',manufacturer:'マルゼン',model:'MGTX-126F',fixtureTypeId:'mgtx-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.3')!;
 const type=():FixtureTypeDefinition=>({id:'mgtx-type',name:'MGTX-126F nominal static',width:1.2,depth:.6,height:1,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'maruzen-mgtx-126e'},{shapeKey:'stove-range'},{manufacturer:'other'},{model:'MGTX-126E'},{kind:'custom'},{depth:.6005},{height:.8},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('gates only exact static floor nominal model and proxy has explicit rear backguard, body-height top and grounded legs',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.3')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_gas-table-four-ring-backguard-nominal') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  const top=(x:number,z:number)=>new THREE.Raycaster(new THREE.Vector3(x/1200,1,z/600),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];
  for(const x of [-500,0,500])expect((top(x,290).point.y+.5)*1000).toBeCloseTo(1000,3);
  for(const x of [-500,0,500])expect((top(x,-293).point.y+.5)*1000).toBeCloseTo(800,3);
  for(const x of [-551,551])for(const z of [-222,243]){
   const hit=new THREE.Raycaster(new THREE.Vector3(x/1200,-1,z/600),new THREE.Vector3(0,1,0)).intersectObject(local)[0];expect(hit.point.y).toBeCloseTo(-.5,6);
  }
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates four original inert materials and exact modeled nominal dimensions, not actual physical occupied depth',async()=>{
  for(const [lod,triangles,bytes,sha] of [['near',7670,353144,'c8457ad295b7bf758901f4acbe185087263f213f5bfe805042f41b8a6ee72e15'],['far',498,32852,'36ad4215154f645f06111c90f958daf0876c26aff7716b193aef14a58314c4db']] as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.3')!,buffer=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buffer.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buffer))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buffer);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('MGTX-126F');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDimensionScope:'nominal-body-with-fixed-backguard-front-projection-unverified',importedAssetActualFrontProjectionStatus:'unverified',importedAssetDeviceState:'off',importedAssetSupportLoadStatus:'unverified',importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:triangles,importedAssetFittedSizeMm:{width:1200,depth:600,height:1000}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(5,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   const geometry=meshes.map(m=>m.geometry);
   for(const mesh of meshes){const mat=mesh.material as THREE.MeshStandardMaterial;expect(mat.transparent).toBe(false);expect(mat.emissive.getHex()).toBe(0);expect(mesh.geometry.getAttribute('color')).toBeUndefined();}
   if(lod==='far'){
    const m=meshes.find(m=>(m.material as THREE.Material).name==='Dark cast iron visual grate and rings')!,mat=m.material as THREE.MeshStandardMaterial;
    mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('MGTX exact nonemissive material');mat.emissive.setRGB(0,0,0);
    mat.color.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('MGTX exact nonemissive material');mat.color.setRGB(.014,.012,.012);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:498,fastBuiltinTransparentMeshes:0});
    for(const [i,m]of meshes.entries()){expect(m.geometry).toBe(geometry[i]);expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }else{
    const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_mgtx';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(1.2,1,.6),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.rotation.y).toBeCloseTo(-Math.PI/6,6);
    for(const patch of [{depth:.6005},{model:'MGTX-126E'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid nominal reference uses nonemissive exact authored box in detailed and GLB staging; old generic is not promoted',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  const cases:Fixture[]=[{...fixture,depth:.6005},{...fixture,height:.8},{...fixture,model:'MGTX-126E'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface'}];
  for(const value of cases){
   const model=new THREE.Group(),helper=new THREE.Group();
   buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}),policy);
   const check=(root:THREE.Group)=>{
    const node=root.getObjectByName('Fixture_mgtx')!;expect(node).toBeTruthy();const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);
    expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);
   };
   check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'maruzen-mgtx-126e',shapeKey:'stove-range',model:'MGTX-126E'};
  expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('QT-30H exact fixed 18-degree static surface native admission',()=>{
 const preset='toshibatec-qt30h-12-black-18deg',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const desk:Fixture={...createFixture('table2',2,2,'active'),id:'qt30h-desk',x:1,y:1,width:1,depth:.7,height:.85,rotation:0,placementMode:'floor'};
 const fixture:Fixture={...createFixture('register',2,2,'active'),id:'qt30h',name:'qt30h',x:1.3,y:1.2,width:.295,depth:.265,height:.142,rotation:30,placementMode:'surface',supportFixtureId:desk.id,shapeKey:'pos-flat-12-fixed18',assetPresetId:preset,manufacturer:'東芝テック',model:'WILLPOS-Touch QT-30H 12.1型',fixtureTypeId:'type-qt30h'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'type-qt30h',name:'QT-30H 12.1型 fixed 18° OFF',width:.295,depth:.265,height:.142,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const badFixtures:Partial<Fixture>[]=[{assetPresetId:'toshibatec-qt30h-12'},{shapeKey:'pos-flat'},{manufacturer:'other'},{model:'other'},{kind:'custom'},{width:.2955},{depth:.2655},{height:.143},{placementMode:undefined},{placementMode:'floor'},{supportFixtureId:undefined},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{x:5},{levelId:'other'}];
 const badDesks:Fixture[][]=[[],[{...desk,levelId:'other'}],[{...desk,height:undefined}],[{...desk,phase:'demolish'}],[{...desk,width:.2}],[desk,{...desk}]];
 it('admits exact linked grounded support only; proxy is inert within exact fixed envelope',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture,desk],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of badFixtures)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch},desk],[type()],[near()],'active')).toEqual([]);
  for(const supports of badDesks)expect(fastBuiltinFixtureImportRequests([fixture,...supports],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture,desk],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_pos-flat-12-fixed18') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  const front=new THREE.Raycaster(new THREE.Vector3(0,1,-.4),new THREE.Vector3(0,-1,0)).intersectObject(local)[0],rear=new THREE.Raycaster(new THREE.Vector3(0,1,.4),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];
  expect(Math.atan2((rear.point.y-front.point.y)*142,.8*265)*180/Math.PI).toBeCloseTo(18,1);
  const invalid=createFastFixtureBatch([{...fixture,x:5},desk],project);expect(invalid.getObjectByName('Fixture_FastBatch_Bodies_pos-flat-12-fixed18')).toBeUndefined();
  local.material.dispose();disposeTree(batch);disposeTree(invalid);
 });
 it('authenticates Near/Far exact materials, preserves optional ABS spec only in detailed/export; Fast stays diffuse OFF without extra draws',async()=>{
  for(const [lod,triangles,bytes,sha] of [['near',760,43524,'08d90b02fab010d5ee1cab172d36a8eee190ed9bdafdf61028101a5ff8805438'],['far',216,16428,'86ecf46558245b91dde41f3d4ed221a054a5431c27635dd46b4364a72dde7fe0']] as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buffer=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
   expect(buffer.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buffer))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buffer);
   for(const patch of badFixtures){const changed={...fixture,...patch};expect(()=>createImportedFixtureRoot(source,changed,type(),asset,project,levels,[changed,desk],[])).toThrow('QT-30H');}
   for(const supports of badDesks)expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture,...supports],[])).toThrow('QT-30H');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture,desk],[]);
   expect(imported.userData).toMatchObject({importedAssetSurfaceSupportVerified:true,importedAssetSurfaceSupportId:desk.id,importedAssetDeviceState:'off',importedAssetPlacementBaseElevationMm:850,importedAssetWorldBaseElevationMm:4850,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:triangles,importedAssetFittedSizeMm:{width:295,depth:265,height:142},importedAssetFixedDisplayTiltMilliDegrees:18000,importedAssetDimensionScope:'nominal-fixed-18-degree-without-reader-peripherals',importedAssetInstallationStatus:'unverified',importedAssetSupportLoadStatus:'unverified'});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.85,6);expect(world.max.y).toBeCloseTo(4.992,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});
   expect(meshes).toHaveLength(4);const geometry=meshes.map(m=>m.geometry);
   const abs=meshes.find(m=>(m.material as THREE.Material).name==='Black ABS housing and display bezel')!,physical=abs.material as THREE.MeshPhysicalMaterial;
   expect(physical).toBeInstanceOf(THREE.MeshPhysicalMaterial);expect(physical.specularIntensity).toBeCloseTo(.26,6);
   for(const m of meshes){const mat=m.material as THREE.MeshStandardMaterial;expect(mat.transparent).toBe(false);expect(mat.emissive.getHex()).toBe(0);expect(m.geometry.getAttribute('color')).toBeUndefined();if(m!==abs)expect(mat).not.toBeInstanceOf(THREE.MeshPhysicalMaterial);}
   if(lod==='far'){
    physical.specularIntensity=.5;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('QT-30H exact optional ABS specular role');physical.specularIntensity=.26;
    const screen=meshes.find(m=>(m.material as THREE.Material).name==='Static display OFF graphite glass')!.material as THREE.MeshStandardMaterial;
    screen.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('QT-30H exact nonemissive material');screen.emissive.setRGB(0,0,0);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:216,fastBuiltinTransparentMeshes:0});
    for(const [i,m]of meshes.entries()){expect(m.geometry).toBe(geometry[i]);expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
    expect(physical.specularIntensity).toBeCloseTo(.26,6);
   }else{
    const staging=createGlbExportStaging(imported,createLevelPresentationState());let found:THREE.MeshPhysicalMaterial|undefined;
    staging.root.traverse(o=>{if(o instanceof THREE.Mesh&&o.material instanceof THREE.MeshPhysicalMaterial&&o.material.name==='Black ABS housing and display bezel')found=o.material;});
    expect(found).toBeInstanceOf(THREE.MeshPhysicalMaterial);expect(found!.specularIntensity).toBeCloseTo(.26,6);expect(found).not.toBe(physical);staging.dispose();
    const modelRoot=new THREE.Group(),level=levelRoot('active',4);
    for(const f of [fixture,desk]){const proxy=new THREE.Group();proxy.name='Fixture_Proxy_'+f.id;proxy.userData={selectableType:'fixture',selectableId:f.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(f.width,f.height??1,f.depth),new THREE.MeshBasicMaterial()));level.add(proxy);}
    modelRoot.add(level,imported);
    const raised={...desk,height:.9},moved={...fixture,x:1.31,rotation:-30};
    expect(updateRetainedFixtureTransforms(modelRoot,[moved,raised],project,levels,[])).toBe(true);expect(imported.position.y).toBeCloseTo(4.9,6);expect(imported.rotation.y).toBeCloseTo(Math.PI/6,6);
    expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,x:5},raised],project,levels,[])).toBe(false);
    expect(updateRetainedFixtureTransforms(modelRoot,[moved,{...raised,width:.15}],project,levels,[])).toBe(false);
    expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,model:'spoof'},raised],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated reference gets inert authored-envelope detailed/export fallback; old generic unchanged',()=>{
  const cases:Fixture[]=[{...fixture,rotation:0,supportFixtureId:undefined},{...fixture,rotation:0,x:5},{...fixture,rotation:0,width:.2955},{...fixture,rotation:0,manufacturer:'unknown'},{...fixture,rotation:0,assetPresetId:'other'}];
  for(const value of cases){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value,desk],[],[],[],[],DEFAULT_MATERIALS,DEFAULT_VIEW_SETTINGS,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_qt30h')!;expect(node).toBeTruthy();const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};
   check(model);const staging=createGlbExportStaging(model,createLevelPresentationState());check(staging.root);staging.dispose();disposeTree(model);disposeTree(helper);
  }
  const model=new THREE.Group(),helper=new THREE.Group(),old:Fixture={...fixture,id:'legacy-qt30h',name:'legacy-qt30h',assetPresetId:'toshibatec-qt30h-12',shapeKey:'pos-flat'};
  buildStackedStoreModel(model,helper,project,levels,'active',[],[fixture,old,desk],[],[],[],[],DEFAULT_MATERIALS,DEFAULT_VIEW_SETTINGS,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
  const valid=model.getObjectByName('Fixture_qt30h')!,legacy=model.getObjectByName('Fixture_legacy-qt30h')!;expect(valid.children.length).toBeGreaterThan(0);expect(legacy.children.length).toBeGreaterThan(1);let oldEmission=false;legacy.traverse(o=>{if(o instanceof THREE.Mesh&&o.material instanceof THREE.MeshStandardMaterial&&o.material.emissive.getHex()!==0)oldEmission=true;});expect(oldEmission).toBe(true);
  disposeTree(model);disposeTree(helper);
 });
});

describe('BILLY exact same-ID dedicated six-bay anchoring reference',()=>{
 const preset='ikea-billy-80-202',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Ground',elevation:0,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('shelf',1,1,'active'),id:'billy',name:'billy',x:1,y:1,width:.8,depth:.28,height:2.02,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'bookcase-six-bay-anchoring-reference',manufacturer:'IKEA',model:'BILLY 005.220.47 / white',fixtureTypeId:'type-billy'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.1')!;
 const type=():FixtureTypeDefinition=>({id:'type-billy',name:'BILLY required anchoring reference',width:.8,depth:.28,height:2.02,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'other'},{shapeKey:'shelf-open'},{shapeKey:undefined},{manufacturer:'other'},{model:'BILLY'},{kind:'custom'},{depth:.2805},{height:2.021},{placementMode:'wall'},{placementMode:undefined},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('admits only explicit new dedicated model; six true empty bays and beam/shelf geometry exact',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.1')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  for(const patch of [{shapeKey:'shelf-open' as const},{shapeKey:undefined},{model:'BILLY'}])expect(fixtureImportRequestsForLod('detailed',[{...fixture,...patch}],[type()],[near()])).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_bookcase-six-bay-anchoring-reference') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  for(const y of [250,570,890,1210,1530,1850]){const hit=new THREE.Raycaster(new THREE.Vector3(0,y/2020-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0];expect(hit.point.z).toBeCloseTo(130/280,5);}
  const old=createFastFixtureBatch([{...fixture,shapeKey:'shelf-open',model:'BILLY'}],project);expect(old.getObjectByName('Fixture_FastBatch_Bodies_bookcase-six-bay-anchoring-reference')).toBeUndefined();
  local.material.dispose();disposeTree(batch);disposeTree(old);
 });
 it('authenticates Near/Far original exact material roles and rejects legacy/stale retained transforms',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',2100,99820,'67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0'],['far',132,12088,'5fe2d149ce854fa0962494366b3725007ff5005a4e4f09e5a0e7fccf2e8ff1c1']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.1')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('BILLY');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetVerifiedPresetId:preset,importedAssetWallAnchoringRequired:true,importedAssetWallAnchoringStatus:'unverified',importedAssetInstallationStatus:'unverified',importedAssetSupportLoadStatus:'unverified',importedAssetDisplayState:'empty-six-bay',importedAssetFittedSizeMm:{width:800,depth:280,height:2020},importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri});
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(lod==='near'?3:2);
   for(const m of meshes){expect(m.material).toBeInstanceOf(THREE.MeshStandardMaterial);expect((m.material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);expect(m.geometry.getAttribute('color')).toBeUndefined();}
   if(lod==='far'){
    const mat=meshes[0].material as THREE.MeshStandardMaterial;const original=mat.color.clone();mat.color.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('BILLY exact opaque nonemissive material');mat.color.copy(original);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:2,fastBuiltinRenderTriangles:132,fastBuiltinTransparentMeshes:0});
    for(const m of meshes){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }else{
    const modelRoot=new THREE.Group(),level=levelRoot('active',0),proxy=new THREE.Group();proxy.name='Fixture_Proxy_billy';proxy.userData={selectableType:'fixture',selectableId:'billy'};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.8,2.02,.28),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    expect(updateRetainedFixtureTransforms(modelRoot,[{...fixture,x:1.2,rotation:30}],project,levels,[])).toBe(true);
    expect(updateRetainedFixtureTransforms(modelRoot,[{...fixture,shapeKey:'shelf-open'}],project,levels,[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[{...fixture,model:'BILLY'}],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('preserves old explicit/missing-shape detailed generic and unverified external GLB, while invalid new shape is an inert envelope',()=>{
  const old:Fixture={...fixture,id:'old-billy',name:'old-billy',shapeKey:'shelf-open',model:'BILLY'},missing:Fixture={...old,id:'missing-billy',name:'missing-billy',shapeKey:undefined},invalid:Fixture={...fixture,id:'invalid-billy',name:'invalid-billy',depth:.2805};
  const settings={...DEFAULT_VIEW_SETTINGS,template:'work' as const,showShadows:false};const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:settings,fixtureCount:3,requestedLod:'detailed'});
  const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[old,missing,invalid],[],[],[],[],DEFAULT_MATERIALS,settings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
  const meshes=(r:THREE.Object3D)=>{const a:THREE.Mesh[]=[];r.traverse(o=>{if(o instanceof THREE.Mesh)a.push(o);});return a;};
  const oldM=meshes(model.getObjectByName('Fixture_old-billy')!),missingM=meshes(model.getObjectByName('Fixture_missing-billy')!),badM=meshes(model.getObjectByName('Fixture_invalid-billy')!);
  expect(oldM.length).toBeGreaterThan(1);expect(missingM.length).toBe(oldM.length);expect(missingM.map(m=>m.geometry.getAttribute('position').count)).toEqual(oldM.map(m=>m.geometry.getAttribute('position').count));expect(badM).toHaveLength(1);expect((badM[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);
  const sz=new THREE.Box3().setFromObject(model.getObjectByName('Fixture_invalid-billy')!).getSize(new THREE.Vector3());expect(sz.toArray()).toEqual(expect.arrayContaining([expect.closeTo(.8,6),expect.closeTo(2.02,6),expect.closeTo(.2805,6)]));
  const external:AssetModel={...near(),id:'custom-billy-glb',storageKey:'custom-billy-glb',name:'authored custom'},t={...type(),assetModelId:external.id};
  expect(fixtureImportRequestsForLod('detailed',[old,missing],[t],[external])).toHaveLength(2);
  const source=new THREE.Group();source.add(new THREE.Mesh(new THREE.BoxGeometry(.5,1,.2),new THREE.MeshStandardMaterial()));const root=createImportedFixtureRoot(source,old,t,external,project,levels,[old],[]);expect(root.userData.importedAssetVerifiedPresetId).toBeUndefined();expect(root.userData.importedAssetUniformScaleMicrounits).not.toBe(1000000);
  disposeTree(root);disposeTree(source);disposeTree(model);disposeTree(helper);
 });
});

describe('explicit 3D same-ray fixture overlap candidates',()=>{
  const f=(id:string,levelId='active')=>({...createFixture('custom',1,1,levelId),id});
  const item=(id:string,z:number,type:'fixture'|'wall'|'opening'='fixture',level='active')=>{
    const group=new THREE.Group();
    group.userData={selectableType:type,selectableId:id,levelId:level};
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(.8,.8,.5),new THREE.MeshBasicMaterial());
    group.add(mesh);group.position.z=z;return {group,mesh};
  };
  const renderer={domElement:{dataset:{},getBoundingClientRect:()=>({left:0,top:0,width:320,height:500})}} as unknown as THREE.WebGLRenderer;
  const camera=()=>{
    const c=new THREE.PerspectiveCamera(45,320/500,.01,100);c.position.set(0,0,8);c.lookAt(0,0,0);c.updateMatrixWorld(true);c.updateProjectionMatrix();return c;
  };
  const event={clientX:160,clientY:250};
  const ids=(result:ReturnType<typeof collectRayFixtureCandidatesFromHits>)=>result.candidates.map(c=>c.id);
  it('ordinary first hit stays identical while the actual sorted ray exposes deeper fixture once',()=>{
    const front=item('front',2),back=item('back',0),other=item('foreign',3,'fixture','other'),root=new THREE.Group();
    root.add(back.group,front.group,other.group);root.updateMatrixWorld(true);
    const c=camera(),fixtures=[f('front'),f('back'),f('foreign','other')];
    expect(pickSelectionFromEvent(event,c,renderer,root,'active','all')).toEqual({type:'fixture',id:'front'});
    const hits=raycastInteractiveHits(event,c,renderer,root,'active','all');
    expect(ids(collectRayFixtureCandidatesFromHits(hits,fixtures,'active','all'))).toEqual(['front','back']);
    expect(pickSelectionFromEvent(event,c,renderer,root,'active','all')).toEqual({type:'fixture',id:'front'});
    const wall=item('barrier',1,'wall');root.add(wall.group);root.updateMatrixWorld(true);
    expect(ids(collectRayFixtureCandidatesFromHits(raycastInteractiveHits(event,c,renderer,root,'active','ghost'),fixtures,'active','ghost'))).toEqual(['front']);
  });
  it('deduplicates repeated pane hits, preserves material visibility and semantic opening barriers',()=>{
    const front=item('front',2),back=item('back',0),open=item('opening',1,'opening');
    const fixtures=[f('front'),f('back')];
    const hits=[{object:front.mesh,distance:1},{object:front.mesh,distance:1},{object:back.mesh,distance:1}];
    expect(ids(collectRayFixtureCandidatesFromHits(hits,fixtures,'active','all'))).toEqual(['front','back']);
    (open.mesh.material as THREE.Material).visible=false;
    expect(ids(collectRayFixtureCandidatesFromHits([{object:front.mesh,distance:1},{object:open.mesh,distance:1},{object:back.mesh,distance:1}],fixtures,'active','all'))).toEqual(['front']);
    (front.mesh.material as THREE.Material).visible=false;
    expect(ids(collectRayFixtureCandidatesFromHits(hits,fixtures,'active','all'))).toEqual(['back']);
    (front.mesh.material as THREE.Material).visible=true;
    (front.mesh.material as THREE.Material).colorWrite=false;
    expect(ids(collectRayFixtureCandidatesFromHits(hits,fixtures,'active','all'))).toEqual(['back']);
    expect(resolveSelectionFromIntersection({object:front.mesh})).toEqual({type:'fixture',id:'front'}); // ordinary resolver unchanged
    (front.mesh.material as THREE.Material).colorWrite=true;
    (open.mesh.material as THREE.Material).visible=true;
    (open.mesh.material as THREE.Material).colorWrite=false;
    expect(ids(collectRayFixtureCandidatesFromHits([{object:front.mesh,distance:1},{object:open.mesh,distance:1},{object:back.mesh,distance:1}],fixtures,'active','all'))).toEqual(['front']); // architectural semantic barrier unchanged
    front.group.visible=false;
    expect(ids(collectRayFixtureCandidatesFromHits(hits,fixtures,'active','all'))).toEqual(['back']);
  });
  it('rejects hidden/malformed instance IDs and isolates semantic fixture IDs across rendering representations',()=>{
    const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial(),3);
    m.userData={fastFixtureBatch:true,fixtureIds:['hidden','A','B'],hiddenFixtureIds:['hidden'],levelId:'active'};
    const native=item('C',0);const fixtures=['hidden','A','B','C'].map(id=>f(id));
    const hits=[{object:m,instanceId:0,distance:1},{object:m,distance:1},{object:m,instanceId:8,distance:1},{object:m,instanceId:1,distance:1},{object:m,instanceId:2,distance:1},{object:native.mesh,distance:1}];
    expect(ids(collectRayFixtureCandidatesFromHits([ {object:m,instanceId:2,distance:NaN},{object:m,instanceId:2,distance:-1},...hits],fixtures,'active','all'))).toEqual(['A','B','C']);
    expect(ids(collectRayFixtureCandidatesFromHits(hits,fixtures,'active','all','B'))).toEqual(['B']);
    expect(ids(collectRayFixtureCandidatesFromHits(hits,fixtures,'active','all','C'))).toEqual(['C']);
    expect(ids(collectRayFixtureCandidatesFromHits(hits,[...fixtures,f('A')],'active','all'))).toEqual(['B','C']);
    expect(resolveSelectionFromIntersection({object:m,instanceId:0})).toEqual({type:'fixture',id:'hidden'}); // ordinary resolver unchanged
  });
  it('rejects wrong level even if malformed visible hit has a canonical other-level fixture',()=>{
    const foreign=item('foreign',2,'fixture','other'),same=item('same',0);
    expect(ids(collectRayFixtureCandidatesFromHits([{object:foreign.mesh,distance:1},{object:same.mesh,distance:1}],[f('foreign','other'),f('same')],'active','all'))).toEqual(['same']);
  });
});

describe('MEHX-T126 exact closed handle-envelope two-pane native admission',()=>{
 const preset='maruzen-mehx-t126-closed632',project=createDefaultProject('restaurant'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('custom',1,1,'active'),id:'mehx',name:'mehx',x:1,y:1,width:1.2,depth:.632,height:.8,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'hot-storage-glass-double-closed',manufacturer:'マルゼン',model:'MEHX-T126',fixtureTypeId:'mehx-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'mehx-type',name:'MEHX-T126 closed OFF',width:1.2,depth:.632,height:.8,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'maruzen-mehx-t126'},{shapeKey:'cabinet-solid'},{manufacturer:'other'},{model:'spoof'},{kind:'counter'},{depth:.6},{depth:.6325},{height:.79},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('admits only exact closed floor reference; opaque fallback has two physical apertures and separate nominal worktop/handle',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_hot-storage-glass-double-closed') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  for(const x of [357.5,-55])for(const y of [360,500,640]){const hit=new THREE.Raycaster(new THREE.Vector3(x/1200,y/800-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0];expect(hit.point.z*632).toBeCloseTo(288,4);}
  for(const x of [-500,0,500]){const hit=new THREE.Raycaster(new THREE.Vector3(x/1200,1,310/632),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];expect((hit.point.y+.5)*800).toBeCloseTo(800,4);}
  for(const x of [535,-225])for(const z of [-161,259]){const hit=new THREE.Raycaster(new THREE.Vector3(x/1200,-1,z/632),new THREE.Vector3(0,1,0)).intersectObject(local)[0];expect(hit.point.y).toBeCloseTo(-.5,5);}
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates original Near/Far exact single two-pane normalized RGBA role and opaque PBR; no opaque glass shadow',async()=>{
  for(const [lod,tri,bytes,sha,vertices,face,edge]of [['near',4880,307308,'643e79169062ec28d53c2a5ce1cf5a32a200b4e8ca148e8352edd88c6ca881fd',240,80,160],['far',490,37884,'1ed40bb6a1a3f134a3cb1ce1d1c111c2ac0665b567bd3cfabc73346966a25da6',48,16,32]]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('MEHX-T126');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDeviceState:'off',importedAssetDoorState:'closed',importedAssetDisplayState:'empty-three-static-shelf-stages',importedAssetOpticalStatus:'illustrative-unverified',importedAssetSupportLoadStatus:'unverified',importedAssetDoorOpeningClearanceStatus:'unverified',importedAssetReferenceBodyDepthMm:600,importedAssetClosedHandleProjectionMm:32,importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:1200,depth:632,height:800}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(4.8,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   const glass=meshes.find(m=>(m.material as THREE.Material).transparent)!,mat=glass.material as THREE.MeshStandardMaterial,color=glass.geometry.getAttribute('color') as THREE.BufferAttribute;
   expect(glass.castShadow).toBe(false);expect(glass.receiveShadow).toBe(false);expect(mat.side).toBe(THREE.FrontSide);expect(mat.depthWrite).toBe(false);expect(mat.depthTest).toBe(true);expect(mat.opacity).toBe(1);expect(mat.emissive.getHex()).toBe(0);expect(color.normalized).toBe(true);expect(color.array).toBeInstanceOf(Uint16Array);expect(color.itemSize).toBe(4);expect(color.count).toBe(vertices);
   const tuples=Array.from({length:vertices},(_,i)=>Array.from(color.array.slice(i*4,i*4+4)).join(','));expect(tuples.filter(t=>t==='32768,43253,45875,2294')).toHaveLength(face);expect(tuples.filter(t=>t==='24903,43908,45875,34734')).toHaveLength(edge);
   for(const m of meshes.filter(m=>m!==glass)){expect(m.castShadow).toBe(true);expect((m.material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);}
   if(lod==='far'){
    const old=color.array[3];color.array[3]=65535;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('MEHX exact RGBA');color.array[3]=old;
    mat.depthWrite=true;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('MEHX exact RGBA');mat.depthWrite=false;
    const opaque=meshes.find(m=>(m.material as THREE.Material).name==='Dark gaskets and blank inactive control recesses')!.material as THREE.MeshStandardMaterial;opaque.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('MEHX exact opaque nonemissive material');opaque.emissive.setRGB(0,0,0);
    const geom=glass.geometry,order=glass.renderOrder;prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:490,fastBuiltinTransparentMeshes:1});expect(glass.geometry).toBe(geom);expect(glass.geometry.getAttribute('color')).toBe(color);expect(glass.renderOrder).toBe(order);expect(glass.material).not.toBe(mat);expect((glass.material as THREE.MeshStandardMaterial).side).toBe(THREE.FrontSide);expect((glass.material as THREE.MeshStandardMaterial).depthWrite).toBe(false);
    for(const m of meshes.filter(m=>m!==glass)){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }else{
    const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_mehx';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(1.2,.8,.632),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.rotation.y).toBeCloseTo(-Math.PI/6,6);
    for(const patch of [{depth:.6325},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated MEHX exact inert authored box detailed/export; old generic unchanged',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,depth:.6325},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_mehx')!;expect(node).toBeTruthy();const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'maruzen-mehx-t126',shapeKey:'cabinet-solid',kind:'counter',depth:.6};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('DAIKIN F40ZTEP-W exact closed indoor wall native admission',()=>{
 const preset='daikin-f40ztep-w-indoor-closed',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const wall={...createWall(project,{x:0,y:1},{x:6,y:1},'active'),id:'wall-daikin',thickness:.1,height:3.2,baseOffset:0};
 const fixture:Fixture={...createFixture('aircon',2,2,'active'),id:'daikin',name:'daikin',x:2,y:.717,width:.770,depth:.233,height:.285,rotation:0,placementMode:'wall',hostWallId:wall.id,hostWallSide:-1,wallMountBaseElevation:1.9,assetPresetId:preset,shapeKey:'aircon-wall-closed-rounded',manufacturer:'ダイキン工業',model:'F40ZTEP-W',fixtureTypeId:'daikin-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.0')!;
 const type=():FixtureTypeDefinition=>({id:'daikin-type',name:'F40ZTEP-W closed OFF',width:.770,depth:.233,height:.285,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const context={walls:[wall],levels,ceilings:[],defaultStoreyHeight:3.2};
 const opening={...createOpening(wall,'window'),id:'conflict',offset:2.385,width:1,height:.4,sillHeight:1.85};
 const bad:Partial<Fixture>[]=[{assetPresetId:'other'},{shapeKey:'aircon-wall'},{manufacturer:'other'},{model:'spoof'},{kind:'counter'},{depth:.235},{depth:.2335},{height:.28},{placementMode:undefined},{placementMode:'floor'},{supportFixtureId:'fake'},{hostWallId:undefined},{hostWallSide:1},{wallMountBaseElevation:3.1},{rotation:180},{y:.722},{phase:'demolish'},{levelId:'other'}];
 it('strict exact wall host and native plan, authored envelope before proof',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')).toEqual([]);
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.0')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active',context)).toEqual([]);
  for(const ctx of [{...context,walls:[]},{...context,walls:[{...wall,levelId:'other'}]},{...context,walls:[wall,{...wall}]},{...context,openings:[opening]}])expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active',ctx)).toEqual([]);
  const root=createFastFixtureBatch([fixture],project),body=root.getObjectByName('Fixture_FastBatch_Bodies') as THREE.InstancedMesh;expect(body.count).toBe(1);disposeTree(root);
 });
 it('authenticates exact original near/far three static opaque roles, restores host and FL correctly',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',402,23768,'c3fcb86cfe246d4f523f3bf2cb2777535962f33e36b6d6246ffbbfa017d4fe3a'],['far',158,14084,'45eebae3740e72b3d009d77a404862f6912f5945e43abdc514210bf34d5666d5']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.0')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[],1,[wall])).toThrow('F40ZTEP-W');
   for(const ww of [[],[{...wall,levelId:'other'}],[wall,{...wall}]])expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,ww)).toThrow('F40ZTEP-W');
   expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,[wall],[opening])).toThrow('F40ZTEP-W');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,[wall]);expect(imported.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:770,height:285,depth:233},importedAssetWallHostId:wall.id,importedAssetWallHostSide:-1,importedAssetWorldBaseElevationMm:5900,importedAssetRenderedTriangleCount:tri,importedAssetDeviceState:'off',importedAssetFlapState:'closed',importedAssetInstalledReferenceDepthMm:235,importedAssetOpenReferenceDepthMm:414,importedAssetInstallationClearanceStatus:'unverified'});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(5.9,6);expect(world.max.y).toBeCloseTo(6.185,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(3);
   if(lod==='far'){const mat=meshes[0].material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('DAIKIN exact opaque');mat.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:3,fastBuiltinRenderTriangles:158,fastBuiltinBytes:14084});for(const m of meshes){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_daikin';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.77,.285,.233),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:2.5};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[wall])).toBe(true);
    for(const patch of [{depth:.235},{y:.722},{model:'spoof'},{hostWallId:undefined}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[],[wall])).toBe(false);
    expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[],[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[wall],[{...opening,offset:2.885}])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('dedicated invalid and unconfirmed references use one nonemissive authored envelope, old generic does not native-link',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,hostWallId:undefined},{...fixture,depth:.235},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'floor' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[wall],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_daikin')!;expect(node).toBeTruthy();const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const legacy:Fixture={...fixture,assetPresetId:'daikin-s40ztep-w',shapeKey:'aircon-wall'};expect(fastBuiltinFixtureImportRequests([legacy],[type()],[near()],'active',context)).toHaveLength(0);
 });
});

describe('SS-U1 exact fixed 20-degree portrait surface native admission',()=>{
 const preset='toshibatec-ssu1-156-20deg',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const desk:Fixture={...createFixture('table2',2,2,'active'),id:'ssu1-desk',x:1,y:1,width:1,depth:.7,height:.8505,rotation:0,placementMode:'floor'};
 const fixture:Fixture={...createFixture('register',2,2,'active'),id:'ssu1',name:'ssu1',x:1.3,y:1.2,width:.237,depth:.2,height:.6575,rotation:30,placementMode:'surface',supportFixtureId:desk.id,shapeKey:'pos-portrait-156-fixed20',assetPresetId:preset,manufacturer:'東芝テック',model:'WILLPOS-One SS-U1 15.6型 対面POS/セルフレジタイプ',fixtureTypeId:'type-ssu1'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.1')!;
 const type=():FixtureTypeDefinition=>({id:'type-ssu1',name:'SS-U1 15.6 fixed 20° OFF',width:.237,depth:.2,height:.6575,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const badFixtures:Partial<Fixture>[]=[{assetPresetId:'other'},{shapeKey:'pos-compact'},{manufacturer:'other'},{model:'other'},{kind:'custom'},{width:.2375},{depth:.2005},{height:.658},{placementMode:undefined},{placementMode:'floor'},{supportFixtureId:undefined},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{x:5},{levelId:'other'}];
 const badDesks:Fixture[][]=[[],[{...desk,levelId:'other'}],[{...desk,height:undefined}],[{...desk,phase:'demolish'}],[{...desk,width:.15}],[desk,{...desk}]];
 it('exact full projected footprint grounded support and measured nonemissive portrait proxy',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture,desk],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.1')?.storageKey);
  for(const patch of badFixtures)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch},desk],[type()],[near()],'active')).toEqual([]);
  for(const supports of badDesks)expect(fastBuiltinFixtureImportRequests([fixture,...supports],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture,desk],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_pos-portrait-156-fixed20') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  const lower=new THREE.Raycaster(new THREE.Vector3(0,350/657.5-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0],upper=new THREE.Raycaster(new THREE.Vector3(0,550/657.5-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0];
  expect(Math.atan2((upper.point.z-lower.point.z)*200,200)*180/Math.PI).toBeCloseTo(20,1);
  const invalid=createFastFixtureBatch([{...fixture,x:5},desk],project);expect(invalid.getObjectByName('Fixture_FastBatch_Bodies_pos-portrait-156-fixed20')).toBeUndefined();
  local.material.dispose();disposeTree(batch);disposeTree(invalid);
 });
 it('authenticates original Near/Far exact opaque nonemissive roles, support and 657.5mm envelope, retained updates reject invalid',async()=>{
  for(const [lod,triangles,bytes,sha] of [['near',252,18060,'8e89993c07402757b6cea2ec8a94320f40fa9e1fda8964ab3e5e2962b4879f78'],['far',216,16108,'1984a7c6783a159bcdeda17d89eb632aed49ce52c45a371ebee4a77f6c4abc15']] as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.1')!,buffer=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
   expect(buffer.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buffer))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buffer);
   for(const patch of badFixtures){const changed={...fixture,...patch};expect(()=>createImportedFixtureRoot(source,changed,type(),asset,project,levels,[changed,desk],[])).toThrow('SS-U1');}
   for(const supports of badDesks)expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture,...supports],[])).toThrow('SS-U1');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture,desk],[]);
   expect(imported.userData).toMatchObject({importedAssetSurfaceSupportVerified:true,importedAssetSurfaceSupportId:desk.id,importedAssetDeviceState:'off',importedAssetPlacementBaseElevationMm:850.5,importedAssetWorldBaseElevationMm:4850.5,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:triangles,importedAssetSourceBoundsMm:{minX:-118.5,minY:0,minZ:-100,maxX:118.5,maxY:657.5,maxZ:100},importedAssetSourceSizeMm:{width:237,depth:200,height:657.5},importedAssetFittedSizeMm:{width:237,depth:200,height:657.5},importedAssetTargetEnvelopeMm:{width:237,depth:200,height:657.5},importedAssetReferenceNominalEnvelopeMm:{width:237,depth:200,height:657.5},importedAssetReferenceBaseFootprintMm:{width:150,depth:200},importedAssetSupportFootprintPolicy:'complete-projected-envelope',importedAssetFixedDisplayTiltMilliDegrees:20000,importedAssetSupportLoadStatus:'unverified'});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.8505,6);expect(world.max.y).toBeCloseTo(5.508,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);const geometry=meshes.map(m=>m.geometry);
   for(const m of meshes){const mat=m.material as THREE.MeshStandardMaterial;expect(mat.transparent).toBe(false);expect(mat.emissive.getHex()).toBe(0);expect(m.geometry.getAttribute('color')).toBeUndefined();expect(mat).not.toBeInstanceOf(THREE.MeshPhysicalMaterial);}
   if(lod==='far'){const mat=meshes[0].material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('SS-U1 exact opaque');mat.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:216,fastBuiltinTransparentMeshes:0});for(const [i,m]of meshes.entries()){expect(m.geometry).toBe(geometry[i]);expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4);for(const f of [fixture,desk]){const proxy=new THREE.Group();proxy.name='Fixture_Proxy_'+f.id;proxy.userData={selectableType:'fixture',selectableId:f.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(f.width,f.height??1,f.depth),new THREE.MeshBasicMaterial()));level.add(proxy);}modelRoot.add(level,imported);
    const raised={...desk,height:.9005},moved={...fixture,x:1.31,rotation:-30};expect(updateRetainedFixtureTransforms(modelRoot,[moved,raised],project,levels,[])).toBe(true);expect(imported.position.y).toBeCloseTo(4.9005,6);expect(imported.userData.importedAssetPlacementBaseElevationMm).toBe(900.5);expect(imported.userData.importedAssetWorldBaseElevationMm).toBe(4900.5);expect(imported.rotation.y).toBeCloseTo(Math.PI/6,6);
    expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,x:5},raised],project,levels,[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[moved,{...raised,width:.15}],project,levels,[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,model:'spoof'},raised],project,levels,[])).toBe(false);modelRoot.remove(imported);disposeTree(modelRoot);}
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated reference exact inert box detailed/export and old generic does not native-link',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:2,requestedLod:'detailed'});
  for(const value of [{...fixture,rotation:0,supportFixtureId:undefined},{...fixture,rotation:0,x:5},{...fixture,rotation:0,height:.658},{...fixture,rotation:0,manufacturer:'unknown'},{...fixture,rotation:0,assetPresetId:'other'}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value,desk],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_ssu1')!;expect(node).toBeTruthy();const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'toshibatec-willpos-one-ssu1',shapeKey:'pos-compact',height:.658};expect(fastBuiltinFixtureImportRequests([old,desk],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('BSM1-126R exact right drainboard fixed backguard floor native admission',()=>{
 const preset='maruzen-bsm1-126r-bg950',project=createDefaultProject('restaurant'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('sink',1,1,'active'),id:'bsm',name:'bsm',x:1,y:1,width:1.2,depth:.6,height:.95,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'sink-drainboard-right-backguard',manufacturer:'マルゼン',model:'BSM1-126R',fixtureTypeId:'bsm-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.1')!;
 const type=():FixtureTypeDefinition=>({id:'bsm-type',name:'BSM1-126R fixed BG',width:1.2,depth:.6,height:.95,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'maruzen-bsm1-126r'},{assetPresetId:'maruzen-bsm1-126rn'},{shapeKey:'sink-double-no-backguard'},{manufacturer:'other'},{model:'spoof'},{kind:'custom'},{height:.8},{height:.9505},{depth:.601},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('strict floor fixed-BG admission; measured proxy open basin and separate FL800 worktop/FL950 rear BG',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.1')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_sink-drainboard-right-backguard') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  const top=(x:number,z:number)=>{const hit=new THREE.Raycaster(new THREE.Vector3(x/1200,1,z/600),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];return (hit.point.y+.5)*950;};
  expect(top(200,-100)).toBeCloseTo(550,3);expect(top(360,-100)).toBeCloseTo(550,3);expect(top(280,55)).toBeCloseTo(557.5,3);
  expect(top(-280,-100)).toBeCloseTo(782.5,3);expect(top(0,-280)).toBeCloseTo(800,3);expect(top(0,270)).toBeCloseTo(950,3);
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates exact Near/Far four opaque nonemissive roles, dimensions and retained rejection; old RN unaffected',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',1648,59032,'09dca71c091c269da3217d28fe14afa338110e7a462620805046aa90db3d41d8'],['far',460,27416,'2fff254aa6dd559b668692c856d1b8959c75fc9bd9cde4bfd32b9bc31a1e225e']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.1')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('BSM1-126R');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDimensionScope:'nominal-fixed-backguard-included',importedAssetReferenceWorktopHeightMm:800,importedAssetReferenceBackguardMm:{height:150,depth:60},importedAssetReferenceBowlDepthMm:250,importedAssetDrainboardSide:'right-native-front',importedAssetBowlSide:'left-native-front',importedAssetBowlState:'empty-dry-open',importedAssetPlumbingStatus:'unverified',importedAssetSupportLoadStatus:'unverified',importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:1200,depth:600,height:950}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(4.95,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   if(lod==='far'){const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('BSM exact opaque');m.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:460,fastBuiltinTransparentMeshes:0});for(const x of meshes){expect(x.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((x.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_bsm';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(1.2,.95,.6),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.rotation.y).toBeCloseTo(-Math.PI/6,6);
    for(const patch of [{height:.8},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);modelRoot.remove(imported);disposeTree(modelRoot);}
   disposeTree(imported);disposeTree(source);
  }
  const rnAsset=builtinAssetForPreset('maruzen-bsm1-126rn','near','0.1.0')!,rn={...fixture,assetPresetId:'maruzen-bsm1-126rn',shapeKey:undefined,model:'BSM1-126RN',height:.8};const rnType={...type(),height:.8,assetModelId:rnAsset.id};
  expect(fastBuiltinFixtureImportRequests([rn],[rnType],[rnAsset],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset('maruzen-bsm1-126rn','far','0.1.0')?.storageKey);
 });
 it('invalid dedicated BSM exact inert box, old generic R native denied',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,height:.8},{...fixture,height:.9505},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_bsm')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'maruzen-bsm1-126r',shapeKey:undefined,height:.8};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('FRBC121EB exact closed handleless split blast-chiller floor native admission',()=>{
 const preset='fujimak-frbc121eb-closed',project=createDefaultProject('restaurant'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('freezer',1,1,'active'),id:'frbc',name:'frbc',x:1,y:1,width:.84,depth:.88,height:1.95,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'blast-chiller-handleless-split-closed',manufacturer:'フジマック',model:'FRBC121EB',fixtureTypeId:'frbc-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'frbc-type',name:'FRBC121EB closed OFF',width:.84,depth:.88,height:1.95,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'fujimak-frbc121e'},{shapeKey:'fridge-vertical'},{manufacturer:'other'},{model:'FRBC121E'},{kind:'fridge'},{height:1.9505},{depth:.881},{width:.839},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('strict floor closed admission; measured proxy retains split front, blank OFF and 4 decorative grille row gaps',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_blast-chiller-handleless-split-closed') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  const front=(x:number,y:number)=>new THREE.Raycaster(new THREE.Vector3(x/840,y/1950-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0].point.z*880;
  expect(front(-270,1000)).toBeCloseTo(-440,3);expect(front(270,1000)).toBeCloseTo(-437,3);expect(front(140,1000)).toBeCloseTo(-432,3);expect(front(275,1380)).toBeCloseTo(-439.5,3);
  for(const y of [200,312,424,536]){expect(front(0,y)).toBeCloseTo(-413,3);expect(front(50.625,y)).toBeCloseTo(-437,3);}
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates original Near/Far exact four opaque static OFF roles and dimensions; retained invalid rejects',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',3364,174120,'b723530521a9b74f2c204b285855e0a9c88d17744d0bb0bc2249bddf8ccbf086'],['far',500,30968,'ddcb440e4e20144fa4bc32e9ebcbb6fab0dadf705cfdfb1a1b86947b9e340412']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('FRBC121EB');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDimensionScope:'nominal-handleless-split-closed',importedAssetDeviceState:'off',importedAssetDoorState:'closed',importedAssetMaintenancePanelSide:'left-native-front',importedAssetLoadingPanelSide:'right-native-front',importedAssetDecorativeGrilleRows:4,importedAssetThermalStatus:'unverified',importedAssetSupportLoadStatus:'unverified',importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:840,depth:880,height:1950}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(5.95,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   if(lod==='far'){const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('FRBC exact opaque');m.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:500,fastBuiltinTransparentMeshes:0});for(const x of meshes){expect(x.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((x.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_frbc';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.84,1.95,.88),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.rotation.y).toBeCloseTo(-Math.PI/6,6);
    for(const patch of [{height:1.9505},{model:'FRBC121E'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);modelRoot.remove(imported);disposeTree(modelRoot);}
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated FRBC exact inert box, old generic E native denied',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,height:1.9505},{...fixture,depth:.881},{...fixture,model:'FRBC121E'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_frbc')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'fujimak-frbc121e',shapeKey:'fridge-vertical',model:'FRBC121E'};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('FOS exact single-sided two shelf floor native admission',()=>{
 const preset='rakudana-fos-900-470-1500-single-2shelf',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('shelf',1,1,'active'),id:'fos',name:'fos',x:1,y:1,width:.9,depth:.47,height:1.5,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'gondola-single-two-shelves',manufacturer:'楽棚',model:'FOS片面・基本タイプ H1500×W900×D470 棚板2枚構成',fixtureTypeId:'fos-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'fos-type',name:'FOS single two shelf',width:.9,depth:.47,height:1.5,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'rakutana-fos-900-470-1500'},{shapeKey:'shelf-gondola'},{manufacturer:'other'},{model:'spoof'},{kind:'custom'},{height:1.5005},{depth:.330},{width:.901},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('exact single-sided empty shelf proxy at base100 and illustrative upper650/1200, no rear shelves',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_gondola-single-two-shelves') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  const top=(y:number,z:number)=>{const hit=new THREE.Raycaster(new THREE.Vector3(0,y/1500-.5,z/470),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];return hit?(hit.point.y+.5)*1500:null;};
  expect(top(1400,0)).toBeCloseTo(1200,3);expect(top(1000,0)).toBeCloseTo(650,3);expect(top(350,0)).toBeCloseTo(100,3);expect(top(1400,210)).toBeNull();
  const front=new THREE.Raycaster(new THREE.Vector3(0,900/1500-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0];expect(front.point.z*470).toBeCloseTo(174.8,3);
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates original Near/Far exact four opaque static roles and dimensions; retained invalid rejects',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',572,35560,'4172d5fa776c45c8a5ffb2a078ed4a98f75737f3e3e2b56d7e84494be8957efb'],['far',404,26480,'7b8ca487969944c97f24faa1b8cb98ec99e1d36e034cd7462b8b03611621cdb8']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('FOS片面2段');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDimensionScope:'nominal-single-sided-two-shelf-reference',importedAssetDisplayState:'empty-single-sided-two-shelves-and-base',importedAssetReferenceStageMm:{width:880,depth:410,height:100},importedAssetReferenceShelvesMm:{width:875,depth:360,levels:[650,1200]},importedAssetShelfLevelStatus:'illustrative-adjustable-reference',importedAssetSupportLoadStatus:'unverified',importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:900,depth:470,height:1500}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(5.5,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   if(lod==='far'){const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('FOS exact opaque');m.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:404,fastBuiltinTransparentMeshes:0});for(const x of meshes){expect(x.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((x.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_fos';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.9,1.5,.47),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.rotation.y).toBeCloseTo(-Math.PI/6,6);
    for(const patch of [{depth:.33},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);modelRoot.remove(imported);disposeTree(modelRoot);}
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated FOS exact inert box, old typo-ID generic remains native denied',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,height:1.5005},{...fixture,depth:.33},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_fos')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'rakutana-fos-900-470-1500',shapeKey:'shelf-gondola',manufacturer:'楽棚 / 店舗用什器',model:'FOS 片面H1500-W900'};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('VEDBO exact table-only rounded splayed floor native admission',()=>{
 const preset='ikea-vedbo-10417456-white',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('table4',1,1,'active'),id:'vedbo',name:'vedbo',x:1,y:1,width:1.6,depth:.95,height:.75,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'dining-table-rounded-splayed',manufacturer:'IKEA',model:'VEDBO 104.174.56 white',fixtureTypeId:'vedbo-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.1')!;
 const type=():FixtureTypeDefinition=>({id:'vedbo-type',name:'VEDBO table only',width:1.6,depth:.95,height:.75,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'ikea-vedbo-table'},{shapeKey:'table-light'},{manufacturer:'other'},{model:'spoof'},{kind:'custom'},{height:.7505},{depth:.800},{width:1.601},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('table-only exact proxy rounded corner and four open leg spaces',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.1')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_dining-table-rounded-splayed') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  expect(batch.getObjectByName('Fixture_FastBatch_Bodies_table4')).toBeUndefined();
  const top=(x:number,z:number)=>new THREE.Raycaster(new THREE.Vector3(x,1,z),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];
  expect(top(0,0).point.y).toBeCloseTo(.5,5);expect(top(.5,.5)).toBeUndefined();
  expect(new THREE.Raycaster(new THREE.Vector3(0,0,-1),new THREE.Vector3(0,0,1)).intersectObject(local)).toHaveLength(0);
  const badBatch=createFastFixtureBatch([{...fixture,height:.7505}],project);expect(badBatch.getObjectByName('Fixture_FastBatch_Bodies_dining-table-rounded-splayed')).toBeUndefined();expect(badBatch.getObjectByName('Fixture_FastBatch_Bodies_table4')).toBeUndefined();disposeTree(badBatch);
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates original Near/Far exact two opaque static roles and dimensions; retained invalid rejects',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',924,35304,'6b92a0dd95dab497c407939d0e8f1be61073c2ba028edf07f706c11f790f85c3'],['far',348,16100,'f1f8c15dc8e049047420d0e6dc54dbaf397f324c8f86a16a01d3028b46357330']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.1')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('VEDBO');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDimensionScope:'nominal-table-only-rounded-splayed-reference',importedAssetSeatCountReference:0,importedAssetSupportLoadStatus:'unverified',importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:1600,depth:950,height:750}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(4.75,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(2);
   if(lod==='far'){const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('VEDBO exact opaque');m.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:2,fastBuiltinRenderTriangles:348,fastBuiltinTransparentMeshes:0});for(const x of meshes){expect(x.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((x.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_vedbo';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(1.6,.75,.95),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.rotation.y).toBeCloseTo(-Math.PI/6,6);
    for(const patch of [{depth:.8},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);modelRoot.remove(imported);disposeTree(modelRoot);}
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated VEDBO exact inert box, old generic remains native denied',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,height:.7505},{...fixture,depth:.8},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_vedbo')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'ikea-vedbo-table',shapeKey:'table-light',manufacturer:'IKEA',model:'VEDBO 160×95×75'};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('TRE-3S-120 exact triple open bowl fixed backguard floor native admission',()=>{
 const preset='tanico-tre3s120-bg1000',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('sink',1,1,'active'),id:'tre',name:'tre',x:1,y:1,width:1.2,depth:.6,height:1,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'sink-triple-backguard-open',manufacturer:'タニコー',model:'TRE-3S-120',fixtureTypeId:'tre-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'tre-type',name:'TRE triple open bowl',width:1.2,depth:.6,height:1,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'tanico-tre-3s-120'},{shapeKey:'sink-multi'},{manufacturer:'other'},{model:'spoof'},{kind:'custom'},{height:1.0005},{depth:.500},{width:1.201},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('exact three dry open wells with depth280 and rear fixed BG',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_sink-triple-backguard-open') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  const top=(x:number,z:number)=>{const hit=new THREE.Raycaster(new THREE.Vector3(x/1200,1,z/600),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];return (hit.point.y+.5)*1000;};
  for(const x of [-380,0,380])for(const z of [-100,100])expect(top(x,z)).toBeCloseTo(570,3);
  expect(top(-190,0)).toBeCloseTo(850,3);expect(top(190,0)).toBeCloseTo(850,3);expect(top(0,270)).toBeCloseTo(1000,3);
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates exact Near/Far four opaque static roles and dimensions; retained invalid rejects',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',2106,70872,'993c71d8c6bed64ce7e8deffafdf09d7a09c505095d48e6716cc93177596c905'],['far',460,25836,'7aef1b06890cb0fbe86f5a06a8ee58fd9fdbda36bb4305ed6bba87239b78b8bb']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('TRE-3S-120');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDimensionScope:'nominal-fixed-backguard-included',importedAssetReferenceWorktopHeightMm:850,importedAssetReferenceBackguardMm:{height:150,depth:60},importedAssetReferenceBowlDepthMm:280,importedAssetBowlCount:3,importedAssetBowlState:'empty-dry-open',importedAssetBowlPlanStatus:'illustrative-unverified',importedAssetSupportLoadStatus:'unverified',importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:1200,depth:600,height:1000}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(5,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   if(lod==='far'){const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('TRE exact opaque');m.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:460,fastBuiltinTransparentMeshes:0});for(const x of meshes){expect(x.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((x.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_tre';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(1.2,1,.6),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.rotation.y).toBeCloseTo(-Math.PI/6,6);
    for(const patch of [{depth:.5},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);modelRoot.remove(imported);disposeTree(modelRoot);}
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated TRE exact inert box, old generic remains native denied',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,height:1.0005},{...fixture,depth:.5},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_tre')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'tanico-tre-3s-120',shapeKey:'sink-multi',manufacturer:'タニコー',model:'TRE-3S-120',height:.85};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('BW-126 exact open worktable fixed backguard floor native admission',()=>{
 const preset='maruzen-bw126-bg950',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('counter',1,1,'active'),id:'bw',name:'bw',x:1,y:1,width:1.2,depth:.6,height:.95,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'worktable-backguard-shelf-open',manufacturer:'マルゼン',model:'BW-126',fixtureTypeId:'bw-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.1')!;
 const type=():FixtureTypeDefinition=>({id:'bw-type',name:'BW open worktable',width:1.2,depth:.6,height:.95,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'maruzen-bw126'},{shapeKey:'worktable-open'},{manufacturer:'other'},{model:'spoof'},{kind:'custom'},{height:.9505},{depth:.500},{width:1.201},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('open deck FL800 and lower shelf FL200, rear fixed BG950',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.1')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_worktable-backguard-shelf-open') as THREE.InstancedMesh;
  expect(batch.getObjectByName('Fixture_FastBatch_Bodies_counter')).toBeUndefined();
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  const top=(x:number,z:number,y=1)=>{const hit=new THREE.Raycaster(new THREE.Vector3(x/1200,y,z/600),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];return (hit.point.y+.5)*950;};
  for(const x of [-400,0,400])for(const z of [-200,0,150])expect(top(x,z)).toBeCloseTo(800,3);
  expect(top(0,270)).toBeCloseTo(950,3);expect(top(0,0,0)).toBeCloseTo(200,3);
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates exact Near/Far two opaque static roles and dimensions; retained invalid rejects',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',1408,48220,'f53bbf1502359743e23225a12742cb16f9be19f9ac6f54bf6fdf6fe5fe397f8c'],['far',248,11772,'5051766832863d92379496353ffb26fd189ac3ca0cadd034f988d21a5ceba8b2']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.1')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('BW-126');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDimensionScope:'nominal-fixed-backguard-included',importedAssetReferenceWorktopHeightMm:800,importedAssetReferenceBackguardMm:{height:150,depth:60},importedAssetReferenceLowerShelfHeightMm:200,importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified',importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:1200,depth:600,height:950}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(4.95,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(2);
   if(lod==='far'){const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('BW exact opaque');m.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:2,fastBuiltinRenderTriangles:248,fastBuiltinTransparentMeshes:0});for(const x of meshes){expect(x.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((x.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_bw';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(1.2,.95,.6),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.rotation.y).toBeCloseTo(-Math.PI/6,6);
    for(const patch of [{depth:.5},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);modelRoot.remove(imported);disposeTree(modelRoot);}
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated BW exact inert box, old generic remains native denied',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,height:.9505},{...fixture,depth:.5},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_bw')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'maruzen-bw126',shapeKey:'worktable-open',manufacturer:'マルゼン',model:'BW-126',height:.8};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('FT-90SNJ exact one-door left-unit handle626 floor native admission',()=>{
 const preset='hoshizaki-ft90snj-handle626',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('freezer',1,1,'active'),id:'ft',name:'ft',x:1,y:1,width:.9,depth:.626,height:.8,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'coldtable-single-left-unit-closed',manufacturer:'ホシザキ',model:'FT-90SNJ',fixtureTypeId:'ft-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.4')!;
 const type=():FixtureTypeDefinition=>({id:'ft-type',name:'FT closed one-door',width:.9,depth:.626,height:.8,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'hoshizaki-table-freezer-900'},{shapeKey:'fridge-counter'},{manufacturer:'other'},{model:'spoof'},{kind:'custom'},{height:.8005},{depth:.500},{width:.901},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('exact closed case handle-inclusive, left machinery and five feet',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.4')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_coldtable-single-left-unit-closed') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  const top=(x:number,z:number)=>{const hit=new THREE.Raycaster(new THREE.Vector3(x/900,1,z/626),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];return (hit.point.y+.5)*800;};
  for(const x of [-350,0,350])for(const z of [-250,0,250])expect(top(x,z)).toBeCloseTo(800,3);
  const front=(x:number,y:number)=>new THREE.Raycaster(new THREE.Vector3(x/900,y/800-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0].point.z*626;
  expect(front(-295,711)).toBeCloseTo(-313,4);expect(front(308,668)).toBeCloseTo(-295.5,4);
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates exact Near/Far four opaque static roles and dimensions; retained invalid rejects',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',1048,51120,'107821b886109f496619fd40720851f5d4dec44b72da9f0c525abe0bebd314ff'],['far',496,30328,'5e4b0ca6c1753516dddc5de564137e2ab98fd1aa5ff3e5e5455cb049fdef4fd3']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.4')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('FT-90SNJ');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDimensionScope:'nominal-closed-body-handle-inclusive',importedAssetReferenceBodyDepthMm:600,importedAssetReferenceHandleProjectionMm:26,importedAssetMachineUnitSide:'left-native-front',importedAssetDoorState:'closed',importedAssetDeviceState:'off',importedAssetReferenceFootCount:5,importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified',importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:900,depth:626,height:800}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(4.8,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   if(lod==='far'){const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('FT90 exact opaque');m.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:496,fastBuiltinTransparentMeshes:0});for(const x of meshes){expect(x.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((x.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_ft';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.9,.8,.626),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.rotation.y).toBeCloseTo(-Math.PI/6,6);
    for(const patch of [{depth:.5},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);modelRoot.remove(imported);disposeTree(modelRoot);}
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated FT90 exact inert box, old generic remains native denied',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,height:.8005},{...fixture,depth:.5},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_ft')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'hoshizaki-table-freezer-900',shapeKey:'fridge-counter',manufacturer:'ホシザキ',model:'FT-90SNJ',height:.8};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('H80-5 exact open shelves three empty drawers floor native admission',()=>{
 const preset='ikea-metod-h80-5-open-drawers',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('shelf',1,1,'active'),id:'h80',name:'h80',x:1,y:1,width:.8,depth:.405,height:2.08,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'cabinet-open-three-drawers',manufacturer:'IKEA',model:'METOD H80-5 open storage combination',fixtureTypeId:'h80-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.1')!;
 const type=():FixtureTypeDefinition=>({id:'h80-type',name:'METOD H80-5 open storage',width:.8,depth:.405,height:2.08,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'ikea-kitchen-cabinet-h80'},{shapeKey:'shelf-open'},{manufacturer:'other'},{model:'spoof'},{kind:'custom'},{height:2.0805},{depth:.400},{width:.801},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('open upper shelves and three accessible empty trays with fixed front',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.1')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_cabinet-open-three-drawers') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  const down=(x:number,y:number,z:number)=>new THREE.Raycaster(new THREE.Vector3(x/800,y/2080-.5,z/405),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];
  for(const [y,expected]of [[200,112],[590,483],[890,783],[1250,1120],[1570,1465],[1950,1810]])expect((down(0,y,0).point.y+.5)*2080).toBeCloseTo(expected,3);
  const front=(y:number)=>new THREE.Raycaster(new THREE.Vector3(0,y/2080-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0].point.z*405;
  expect(front(200)).toBeCloseTo(-200.5,3);expect(front(670)).toBeCloseTo(199.5,3);expect(front(1400)).toBeCloseTo(199.5,3);
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates exact Near four and Far three opaque static roles and dimensions; retained invalid rejects',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',1784,67276,'8535ecbf0b333b1c9fa3008d052609be37cd9b92f911788613e42c489a1286ae'],['far',424,24344,'fddb277631b952bc90b7a71db3cac0d893b79a71776c963fb30c6a4cedbac672']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.1')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('METOD H80-5');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDimensionScope:'nominal-body-rail-omitted',importedAssetReferenceInstalledDepthMm:415,importedAssetWallFixingRequired:true,importedAssetRailOmitted:true,importedAssetReferenceFootHeightMm:80,importedAssetReferenceUpperShelfCount:3,importedAssetReferenceDrawerCounts:{medium:2,high:1},importedAssetDrawerState:'closed-position-empty-open-bin',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified',importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:800,depth:405,height:2080}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(6.08,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(lod==='near'?4:3);
   if(lod==='far'){const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('H80 exact opaque');m.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:3,fastBuiltinRenderTriangles:424,fastBuiltinTransparentMeshes:0});for(const x of meshes){expect(x.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((x.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_h80';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.8,2.08,.405),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.rotation.y).toBeCloseTo(-Math.PI/6,6);
    for(const patch of [{depth:.5},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);modelRoot.remove(imported);disposeTree(modelRoot);}
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated H80 exact inert box, old generic remains native denied',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,height:2.0805},{...fixture,depth:.5},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_h80')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'ikea-kitchen-cabinet-h80',shapeKey:'shelf-open',manufacturer:'IKEA',model:'H80-5相当',height:2.08};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('6H75LG exact single medium rack five open levels floor native admission',()=>{
 const preset='okamura-6h75lg-za75-single1240',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('shelf',1,1,'active'),id:'sixh',name:'sixh',x:1,y:1,width:1.24,depth:.45,height:2.1,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'rack-five-level-open-medium',manufacturer:'オカムラ',model:'6H75LG ZA75',fixtureTypeId:'sixh-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.1')!;
 const type=():FixtureTypeDefinition=>({id:'sixh-type',name:'6H75LG five level rack',width:1.24,depth:.45,height:2.1,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'okamura-6h-shelf'},{shapeKey:'shelf-open'},{manufacturer:'other'},{model:'spoof'},{kind:'custom'},{height:2.1005},{depth:.400},{width:1.241},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('five open shelves, four open bays, exact post pitch geometry',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.1')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_rack-five-level-open-medium') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  const down=(x:number,y:number,z:number)=>new THREE.Raycaster(new THREE.Vector3(x/1240,y/2100-.5,z/450),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];
  for(const [y,expected]of [[300,105],[800,605],[1300,1105],[1800,1605],[2200,2074]])expect((down(0,y,0).point.y+.5)*2100).toBeCloseTo(expected,3);
  for(const y of [350,850,1350,1850])expect(new THREE.Raycaster(new THREE.Vector3(0,y/2100-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local)).toHaveLength(0);
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates exact Near/Far three opaque static roles and dimensions; retained invalid rejects',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',1212,69104,'83fa38b5e5305c686e83dc7d65e32c2f3cfdd4ce1da8811864c5796d55361b3f'],['far',460,28484,'4608ce0680576b9464967e034d01389223da3283016a52d66befd3cbb5052d75']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.1')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('6H75LG ZA75');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDimensionScope:'nominal-single-unit-open-five-level-reference',importedAssetReferenceNominalWidthMm:1200,importedAssetReferenceSingleUnitWidthMm:1240,importedAssetReferencePostSizeMm:40,importedAssetReferencePitchMm:25,importedAssetReferenceShelfLevelsMm:[105,605,1105,1605,2074],importedAssetShelfLevelStatus:'illustrative-adjustable-reference',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified',importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:1240,depth:450,height:2100}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(6.1,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(3);
   if(lod==='far'){const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('6H exact opaque');m.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:3,fastBuiltinRenderTriangles:460,fastBuiltinTransparentMeshes:0});for(const x of meshes){expect(x.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((x.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_sixh';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(1.24,2.1,.45),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.rotation.y).toBeCloseTo(-Math.PI/6,6);
    for(const patch of [{depth:.5},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);modelRoot.remove(imported);disposeTree(modelRoot);}
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated 6H exact inert box, old generic remains native denied',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,height:2.1005},{...fixture,depth:.5},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_sixh')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'okamura-6h-shelf',shapeKey:'shelf-open',manufacturer:'オカムラ',model:'6H75LG ZA75',height:2.1,width:.94};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('EPD0945C-M strict closed six-pane and opaque RGB laminate admission',()=>{
 const preset='chiyoda-epd0945c-m-closed',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('shelf',1,1,'active'),id:'epd',name:'epd',x:1,y:1,width:.9,depth:.45,height:.9,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'frameless-glass-counter-closed',manufacturer:'チヨダディステム',model:'EPD0945C-M',fixtureTypeId:'epd-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.3')!;
 const type=():FixtureTypeDefinition=>({id:'epd-type',name:'EPD0945C-M static closed glass',width:.9,depth:.45,height:.9,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'other'},{shapeKey:'shelf-open'},{manufacturer:'other'},{model:'spoof'},{kind:'custom'},{height:.9005},{depth:.400},{width:.901},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('admits only explicit exact identity and floor; proxy does not fabricate glazing',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.3')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_frameless-glass-counter-closed') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);
  for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  expect(new THREE.Raycaster(new THREE.Vector3(0,.34,-1),new THREE.Vector3(0,0,1)).intersectObject(local)).toHaveLength(0);
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates exact Near/Far, keeps authored RGB and RGBA attributes distinct, and rejects mutated roles/pose',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',9720,750508,'509d1e182513c7f24b07123ff8f889b22a2404a9b4341431ed0a2b5dee135df3'],['far',384,29188,'87b65c2e7cdeb22ea32c2a454658e9f41e971c5dab4ed9bfd0874025f911b235']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.3')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('EPD0945C-M');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDeviceState:'off',importedAssetDoorState:'closed',importedAssetReferenceDisplayInnerHeightMm:272,importedAssetOpticalStatus:'illustrative-unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:900,depth:450,height:900}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(4.9,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   const wood=meshes.find(m=>(m.material as THREE.Material).name==='Independent pale oak colored laminate waist')!;
   const glass=meshes.find(m=>(m.material as THREE.Material).transparent)!;
   const woodAttr=wood.geometry.getAttribute('color'),glassAttr=glass.geometry.getAttribute('color');
   expect(woodAttr.itemSize).toBe(3);expect(woodAttr.array).toBeInstanceOf(Float32Array);expect(woodAttr.normalized).toBe(false);
   expect(glassAttr.itemSize).toBe(4);expect(glassAttr.array).toBeInstanceOf(Uint16Array);expect(glassAttr.normalized).toBe(true);
   expect(glass.castShadow).toBe(false);expect(glass.receiveShadow).toBe(false);expect((glass.material as THREE.Material).side).toBe(THREE.FrontSide);expect((glass.material as THREE.Material).depthWrite).toBe(false);
   if(lod==='far'){
    const v=woodAttr.array[0];woodAttr.array[0]=.99;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('EPD authored RGB');woodAttr.array[0]=v;
    const a=glassAttr.array[3];glassAttr.array[3]=0;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('EPD exact RGBA');glassAttr.array[3]=a;
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:384,fastBuiltinTransparentMeshes:1});
    expect(wood.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((wood.material as THREE.MeshLambertMaterial).vertexColors).toBe(true);expect(wood.geometry.getAttribute('color')).toBe(woodAttr);
    expect(glass.material).toBeInstanceOf(THREE.MeshStandardMaterial);expect(glass.geometry.getAttribute('color')).toBe(glassAttr);
    for(const x of meshes)expect((x.material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);
   }else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_epd';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.9,.9,.45),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);for(const patch of [{depth:.5},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);modelRoot.remove(imported);disposeTree(modelRoot);}
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated EPD exact inert box, older generic remains native denied',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,height:.9005},{...fixture,depth:.5},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_epd')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'generic-epd-legacy',shapeKey:'shelf-open'};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});
describe('BYFP56D exact visible-only direct-ceiling native admission',()=>{
 it('authenticates near/far and one full ceiling, maintains direct-contact FL and never emits',async()=>{
  const project=createDefaultProject('retail'),preset='daikin-byfp56d-visible8',levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
  const host:Ceiling={id:'host',name:'ceiling',levelId:'active',x:0,y:0,width:4,depth:4,elevation:2.7005,thickness:.12,locked:false};
  const fixture:Fixture={...createFixture('aircon',2,2,'active'),id:'byfp',x:1.4,y:1.8,width:.62,depth:.62,height:.008,rotation:45,placementMode:'ceiling',shapeKey:'ceiling-cassette-compact-panel-visible',assetPresetId:preset,manufacturer:'ダイキン工業',model:'BYFP56D フレッシュホワイト',fixtureTypeId:'type-byfp'};
  const near=builtinAssetForPreset(preset,'near','0.1.2')!;
  const type:FixtureTypeDefinition={id:'type-byfp',name:'BYFP56D visible OFF',width:.62,depth:.62,height:.008,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
  const ctx={walls:[],levels,ceilings:[host],defaultStoreyHeight:3.2};
  expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active')).toEqual([]);
  expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active',ctx)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  const badHosts:Ceiling[][]=[[],[{...host,width:1}],[{...host,levelId:'other'}],[host,{...host,id:'duplicate'}],[host,{...host,id:'conflict',elevation:2.6}]];
  const badFixtures:Partial<Fixture>[]=[{assetPresetId:'other'},{shapeKey:'aircon-cassette-panel'},{kind:'custom'},{manufacturer:'other'},{model:'other'},{width:.6205},{height:.0085},{placementMode:'floor'},{placementMode:'surface'},{placementMode:undefined},{hostWallId:'bad'},{hostWallSide:1},{supportFixtureId:'bad'},{phase:'demolish'}];
  for(const h of badHosts)expect(fastBuiltinFixtureImportRequests([fixture],[type],[near],'active',{...ctx,ceilings:h})).toEqual([]);
  for(const patch of badFixtures)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type],[near],'active',ctx)).toEqual([]);
  for(const [lod,triangles,bytes,sha] of [['near',7824,426220,'f49ff1566f864eea730b41c1ca46e6082ca05aec039b8b89e106b22f9721c309'],['far',400,24344,'1220abb7e60132abdb7a0acf048e24c53664e7c9541ff5ce803a37e450d7a093']] as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buffer=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();
   expect(buffer.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buffer))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buffer);
   for(const h of badHosts)expect(()=>createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],h)).toThrow('BYFP56D');
   for(const patch of badFixtures)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type,asset,project,levels,[fixture],[host])).toThrow('BYFP56D');
   const imported=createImportedFixtureRoot(source,fixture,type,asset,project,levels,[fixture],[host]);
   expect(imported.position.y).toBeCloseTo(6.6925,6);
   expect(imported.userData).toMatchObject({importedAssetDirectCeilingHostVerified:true,importedAssetDirectCeilingTopElevationMm:2700.5,importedAssetDeviceState:'off',importedAssetDimensionScope:'nominal-room-visible-lip-only',importedAssetHiddenBodyOmitted:true,importedAssetReferenceVisibleOffsetMm:8,importedAssetPlacementBaseElevationMm:2692.5,importedAssetWorldBaseElevationMm:6692.5,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:triangles,importedAssetFittedSizeMm:{width:620,depth:620,height:8},importedAssetInstallationStatus:'unverified'});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(6.6925,6);expect(world.max.y).toBeCloseTo(6.7005,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});
   expect(meshes).toHaveLength(lod==='near'?3:2);for(const mesh of meshes){const mat=mesh.material as THREE.MeshStandardMaterial;expect(mat.transparent).toBe(false);expect(mat.emissive.getHex()).toBe(0);}
   if(lod==='far'){
    const mat=meshes[0].material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('BYFP exact opaque nonemissive roles');mat.emissive.setRGB(0,0,0);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:2,fastBuiltinRenderTriangles:400,fastBuiltinTransparentMeshes:0});
    for(const mesh of meshes){expect(mesh.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((mesh.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }
   if(lod==='near'){
    const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();
    proxy.name='Fixture_Proxy_byfp';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.62,.008,.62),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,y:1.9,rotation:-45},raised={...host,elevation:2.8005};
    expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[raised])).toBe(true);
    expect(imported.position.y).toBeCloseTo(6.7925,6);expect(imported.userData.importedAssetDirectCeilingTopElevationMm).toBe(2800.5);expect(imported.rotation.y).toBeCloseTo(Math.PI/4,6);
    expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,x:20}],project,levels,[raised])).toBe(false);
    expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[raised,{...raised,id:'duplicate'}])).toBe(false);
    expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,model:'spoof'}],project,levels,[raised])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
});

describe('BYFP56D invalid always inert authored visible envelope',()=>{
 const project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('aircon',1,1,'active'),id:'byfp',name:'byfp',width:.62,depth:.62,height:.008,rotation:0,placementMode:'ceiling',shapeKey:'ceiling-cassette-compact-panel-visible',assetPresetId:'daikin-byfp56d-visible8',manufacturer:'ダイキン工業',model:'BYFP56D フレッシュホワイト'};
 it('does not fabricate hidden equipment or emit even with invalid host, shape or height',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [fixture,{...fixture,height:.0085},{...fixture,model:'spoof'},{...fixture,shapeKey:'aircon-cassette-panel' as const},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'floor' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_byfp')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const near=builtinAssetForPreset('daikin-byfp56d-visible8','near','0.1.2')!;
  const old:Fixture={...fixture,assetPresetId:'daikin-cassette-multiflow',shapeKey:'aircon-cassette-panel',fixtureTypeId:'old-type',width:.71,depth:.78,height:.256};
  const type:FixtureTypeDefinition={id:'old-type',name:'old generic',width:.71,depth:.78,height:.256,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
  expect(fastBuiltinFixtureImportRequests([old],[type],[near],'active')).toEqual([]);
 });
});

describe('ZAP A25706 exact single starter open mesh base-only native admission',()=>{
 const preset='zap-a25706-single-mesh-925515',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('shelf',1,1,'active'),id:'zap',name:'zap',x:1,y:1,width:.925,depth:.515,height:1.2,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'gondola-single-mesh-base',manufacturer:'ZAP',model:'A25706 片面メッシュ スタート',fixtureTypeId:'zap-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.1')!;
 const type=():FixtureTypeDefinition=>({id:'zap-type',name:'A25706 starter base only',width:.925,depth:.515,height:1.2,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'zap-gondola-900-450-1200'},{shapeKey:'shelf-gondola'},{manufacturer:'other'},{model:'spoof'},{kind:'custom'},{height:1.2005},{depth:.450},{width:.900},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('supplied base only, no fake solid mesh or upper shelf in measuring proxy',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.1')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_gondola-single-mesh-base') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  const deck=new THREE.Raycaster(new THREE.Vector3(0,.9,0),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];expect((deck.point.y+.5)*1200).toBeCloseTo(110,4);
  expect(new THREE.Raycaster(new THREE.Vector3(.03,.097,-1),new THREE.Vector3(0,0,1)).intersectObject(local)).toHaveLength(0);
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates exact Near/Far four nonemissive roles, floor, bounded placement and retained rejection',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',1908,100144,'e23fa36f72e24900f01be4223f6b75a8216c646823bd915cdcb3d04e6ee6a5f5'],['far',358,24012,'764d7f40a07e8b63698279f9b0e1b71aa7573a8393ab6425051032443093d84d']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.1')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('A25706');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDimensionScope:'nominal-single-starter-base-only-mesh',importedAssetReferenceCatalogueWidthMm:900,importedAssetReferenceCatalogueDepthMm:450,importedAssetReferenceStandaloneEnvelopeMm:{width:925,depth:515,height:1200},importedAssetReferenceBaseStageHeightMm:110,importedAssetReferenceUpperShelfCount:0,importedAssetMeshCells:{columns:35,rows:42},importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified',importedAssetWorldBaseElevationMm:4000,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:925,depth:515,height:1200}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(5.2,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   if(lod==='far'){const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('ZAP exact opaque');m.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:358,fastBuiltinTransparentMeshes:0});for(const x of meshes){expect(x.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((x.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_zap';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.925,1.2,.515),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.rotation.y).toBeCloseTo(-Math.PI/6,6);
    for(const patch of [{depth:.45},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);modelRoot.remove(imported);disposeTree(modelRoot);}
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated exact inert box, actual old generic remains native denied',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,height:1.2005},{...fixture,depth:.45},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_zap')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'zap-gondola-900-450-1200',shapeKey:'shelf-gondola',manufacturer:'ZAP / 店舗什器カタログ',model:'W900 D450 H1200',width:.9,depth:.45};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('AGV-G390X strict three-pane closed D474.5 scope and exact floor native admission',()=>{
 const preset='sdrs-agvg390x-handle4745',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4.0005,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('fridge',1,1,'active'),id:'agv',name:'agv',x:1,y:1,width:.423,depth:.4745,height:1.378,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'showcase-three-glass-mirror-closed',manufacturer:'ＳＤＲＳ',model:'AGV-G390X',fixtureTypeId:'agv-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'agv-type',name:'AGV-G390X closed static three-pane',width:.423,depth:.4745,height:1.378,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'sanden-agv90x'},{shapeKey:'showcase-glass'},{manufacturer:'other'},{model:'spoof'},{kind:'custom'},{height:1.3785},{depth:.46},{depth:.475},{width:.424},{placementMode:undefined},{placementMode:'surface'},{supportFixtureId:'fake'},{hostWallId:'fake'},{hostWallSide:1},{phase:'demolish'},{levelId:'other'}];
 it('admits exact fractional nominal D474.5 only and has no fake glass in measuring proxy',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_showcase-three-glass-mirror-closed') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  const front=new THREE.Raycaster(new THREE.Vector3(0,900/1378-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0];expect(front.point.z*474.5).toBeCloseTo(208.75,3);
  local.material.dispose();disposeTree(batch);
 });
 it('exact Near/Far RGBA glass and opaque satin rear; preserves half-mm metadata and retained FL',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',2192,122228,'908dcfc0187ffbc695918d0c13ef68b3f09372751763903cc83d7e47c9e152f0'],['far',500,32380,'2d1551d732a7d7f9745045d09bc2664dfa74e222727cb34b2834502aa9f0a5ba']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[])).toThrow('AGV-G390X');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDeviceState:'off',importedAssetDoorState:'closed',importedAssetReferenceBodyDepthMm:460,importedAssetClosedHandleProjectionMm:14.5,importedAssetReferenceInteriorEnvelopeMm:{width:380,depth:418.5,height:825},importedAssetMirrorStatus:'opaque-satin-visual-reference-unverified',importedAssetOpticalStatus:'illustrative-unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetWorldBaseElevationMm:4000.5,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetSourceBoundsMm:{minX:-211.5,minY:0,minZ:-237.25,maxX:211.5,maxY:1378,maxZ:237.25},importedAssetSourceSizeMm:{width:423,depth:474.5,height:1378},importedAssetTargetEnvelopeMm:{width:423,depth:474.5,height:1378},importedAssetFittedSizeMm:{width:423,depth:474.5,height:1378}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.0005,6);expect(world.max.y).toBeCloseTo(5.3785,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   const glass=meshes.find(m=>(m.material as THREE.Material).transparent)!;const rear=meshes.find(m=>(m.material as THREE.Material).name==='Satin stainless rear mirror visual reference')!;const g=glass.geometry.getAttribute('color');
   expect(g.itemSize).toBe(4);expect(g.array).toBeInstanceOf(Uint16Array);expect(g.normalized).toBe(true);expect(g.count).toBe(72);
   expect(glass.castShadow).toBe(false);expect(glass.receiveShadow).toBe(false);expect((glass.material as THREE.Material).side).toBe(THREE.FrontSide);expect((glass.material as THREE.Material).depthWrite).toBe(false);
   expect((rear.material as THREE.Material).transparent).toBe(false);expect(rear.geometry.getAttribute('color')).toBeUndefined();
   if(lod==='far'){
    const a=g.array[3];g.array[3]=0;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('AGV exact RGBA');g.array[3]=a;
    const mat=rear.material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('AGV exact opaque');mat.emissive.setRGB(0,0,0);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:500,fastBuiltinTransparentMeshes:1});
    expect(glass.material).toBeInstanceOf(THREE.MeshStandardMaterial);expect(glass.geometry.getAttribute('color')).toBe(g);expect(rear.material).toBeInstanceOf(THREE.MeshLambertMaterial);
    for(const x of meshes)expect((x.material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);
   }else{const modelRoot=new THREE.Group(),level=levelRoot('active',4.0005),proxy=new THREE.Group();proxy.name='Fixture_Proxy_agv';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.423,1.378,.4745),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};const raised=[{...levels[0],elevation:4.1235}];
    expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,raised,[])).toBe(true);expect(imported.userData.importedAssetWorldBaseElevationMm).toBe(4123.5);expect(imported.userData.importedAssetFittedSizeMm.depth).toBe(474.5);
    for(const patch of [{depth:.475},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,raised,[])).toBe(false);modelRoot.remove(imported);disposeTree(modelRoot);}
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated exact closed inert box, old actual four-side generic stays native denied',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,height:1.3785},{...fixture,depth:.46},{...fixture,depth:.475},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'surface' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_agv')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'sanden-agv90x',shapeKey:'showcase-glass',depth:.46};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('SSC-05MSD fixed drawing envelope strict grounded native and two-pane static scope',()=>{
 const preset='maruzen-ssc05msd-fixed740625715',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4.0005,height:3.2,locked:false}];
 const desk:Fixture={...createFixture('table2',2,2,'active'),id:'ssc-desk',x:1,y:1,width:1.3,depth:1.1,height:.8505,rotation:0,placementMode:'floor'};
 const fixture:Fixture={...createFixture('custom',2,2,'active'),id:'ssc',name:'ssc',x:1.2,y:1.2,width:.74,depth:.625,height:.715,rotation:0,placementMode:'surface',supportFixtureId:desk.id,shapeKey:'combi-oven-static-glass-closed',assetPresetId:preset,manufacturer:'マルゼン',model:'SSC-05MSD',fixtureTypeId:'type-ssc'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'type-ssc',name:'SSC-05MSD closed drawing reference OFF',width:.74,depth:.625,height:.715,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const badFixtures:Partial<Fixture>[]=[{assetPresetId:'hoshizaki-mic3a-min403'},{shapeKey:'combi-oven-closed'},{manufacturer:'other'},{model:'spoof'},{kind:'chair'},{width:.7405},{depth:.6255},{height:.685},{placementMode:undefined},{placementMode:'floor'},{supportFixtureId:undefined},{hostWallId:'fake'},{phase:'demolish'},{x:5},{levelId:'other'}];
 const badDesks:Fixture[][]=[[],[{...desk,levelId:'other'}],[{...desk,height:undefined}],[{...desk,phase:'demolish'}],[{...desk,width:.6}],[desk,{...desk}]];
 it('admits only exact linked grounded whole-envelope support; legacy distinct and measuring proxy exact',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture,desk],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of badFixtures)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch},desk],[type()],[near()],'active')).toEqual([]);
  for(const supports of badDesks)expect(fastBuiltinFixtureImportRequests([fixture,...supports],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture,desk],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_combi-oven-static-glass-closed') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const invalid=createFastFixtureBatch([{...fixture,x:5},desk],project);expect(invalid.getObjectByName('Fixture_FastBatch_Bodies_combi-oven-static-glass-closed')).toBeUndefined();disposeTree(batch);disposeTree(invalid);
 });
 it('authenticates exact Near/Far RGBA glass and separate opaque RGB; preserves fractional retained FL and no emission',async()=>{
  for(const [lod,tri,bytes,sha,glassVertices,rgbVertices]of [['near',2534,142768,'1b5316504349744ac011ae1166ae0f4bbfad5e471cfb02181106115fd7d2be3a',192,980],['far',498,34564,'e7bdf19ad0598fe3a5f8ae2f0716175dfbcc4e4a6eab2f55a1b54c46d4beab2d',48,208]]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of badFixtures){const changed={...fixture,...patch};expect(()=>createImportedFixtureRoot(source,changed,type(),asset,project,levels,[changed,desk],[])).toThrow('SSC-05MSD');}
   for(const supports of badDesks)expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture,...supports],[])).toThrow('SSC-05MSD');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture,desk],[]);
   expect(imported.userData).toMatchObject({importedAssetSurfaceSupportVerified:true,importedAssetSurfaceSupportId:desk.id,importedAssetDeviceState:'off',importedAssetDoorState:'closed',importedAssetPlacementBaseElevationMm:850.5,importedAssetWorldBaseElevationMm:4851,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:740,depth:625,height:715},importedAssetReferenceBodyEnvelopeMm:{width:680,depth:560,height:685},importedAssetReferenceFixedProjectionsMm:{left:60,front:65,top:30},importedAssetSupportLoadStatus:'unverified',importedAssetOpticalStatus:'illustrative-unverified'});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.851,6);expect(world.max.y).toBeCloseTo(5.566,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   const glass=meshes.find(m=>(m.material as THREE.Material).transparent)!;const opaque=meshes.find(m=>(m.material as THREE.Material).name==='Opaque vertex color inert controls handles contact feet')!;const g=glass.geometry.getAttribute('color'),rgb=opaque.geometry.getAttribute('color');
   expect(g.itemSize).toBe(4);expect(g.array).toBeInstanceOf(Uint16Array);expect(g.normalized).toBe(true);expect(g.count).toBe(glassVertices);
   expect(rgb.itemSize).toBe(3);expect(rgb.array).toBeInstanceOf(Float32Array);expect(rgb.normalized).toBe(false);expect(rgb.count).toBe(rgbVertices);
   expect(glass.castShadow).toBe(false);expect(glass.receiveShadow).toBe(false);expect((glass.material as THREE.Material).side).toBe(THREE.FrontSide);expect((glass.material as THREE.Material).depthWrite).toBe(false);
   if(lod==='far'){
    const a=g.array[3];g.array[3]=0;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('SSC exact RGBA');g.array[3]=a;
    const col=rgb.array[0];rgb.array[0]=1;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('SSC exact opaque RGB range');rgb.array[0]=col;
    const mat=opaque.material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('SSC exact opaque');mat.emissive.setRGB(0,0,0);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:498,fastBuiltinTransparentMeshes:1});
    expect(glass.material).toBeInstanceOf(THREE.MeshStandardMaterial);expect(glass.geometry.getAttribute('color')).toBe(g);expect(opaque.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((opaque.material as THREE.MeshLambertMaterial).vertexColors).toBe(true);expect(opaque.geometry.getAttribute('color')).toBe(rgb);
    for(const m of meshes)expect((m.material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);
   }else{
    const staged=createGlbExportStaging(imported,createLevelPresentationState());let vertices=0;staged.root.traverse(o=>{if(o instanceof THREE.Mesh&&o.geometry.getAttribute('color'))vertices+=o.geometry.getAttribute('color').count;});expect(vertices).toBe(glassVertices+rgbVertices);staged.dispose();
    const modelRoot=new THREE.Group(),level=levelRoot('active',4.0005);
    for(const f of [fixture,desk]){const proxy=new THREE.Group();proxy.name='Fixture_Proxy_'+f.id;proxy.userData={selectableType:'fixture',selectableId:f.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(f.width,f.height??1,f.depth),new THREE.MeshBasicMaterial()));level.add(proxy);}
    modelRoot.add(level,imported);const raised={...desk,height:.9015},moved={...fixture,x:1.25,rotation:10};
    expect(updateRetainedFixtureTransforms(modelRoot,[moved,raised],project,levels,[])).toBe(true);expect(imported.userData.importedAssetPlacementBaseElevationMm).toBe(901.5);expect(imported.userData.importedAssetWorldBaseElevationMm).toBe(4902);expect(imported.userData.importedAssetSurfaceSupportId).toBe(desk.id);
    expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,x:5},raised],project,levels,[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[moved,{...raised,width:.6}],project,levels,[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,model:'spoof'},raised],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated static box only in detailed/export, no inherited MIC appearance',()=>{
  const cases:Fixture[]=[{...fixture,supportFixtureId:undefined},{...fixture,x:5},{...fixture,width:.7405},{...fixture,manufacturer:'unknown'},{...fixture,assetPresetId:'other'}];
  for(const value of cases){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value,desk],[],[],[],[],DEFAULT_MATERIALS,{...DEFAULT_VIEW_SETTINGS,showShadows:false},'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_ssc')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
 });
});

describe('Cimbali M26-DT/2CPT(TS) handle-inclusive strict grounded static reference',()=>{
 const preset='cimbali-m26dt2cptts-handle600',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4.0005,height:3.2,locked:false}];
 const desk:Fixture={...createFixture('table2',2,2,'active'),id:'m26-desk',x:1,y:1,width:1.2,depth:1.0,height:.8005,rotation:0,placementMode:'floor'};
 const fixture:Fixture={...createFixture('custom',2,2,'active'),id:'m26',name:'m26',x:1.2,y:1.2,width:.604,depth:.6,height:.558,rotation:0,placementMode:'surface',supportFixtureId:desk.id,shapeKey:'espresso-two-group-static',assetPresetId:preset,manufacturer:'ラ・チンバリ',model:'M26-DT/2CPT(TS)',fixtureTypeId:'type-m26'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'type-m26',name:'M26-DT/2CPT(TS) static OFF',width:.604,depth:.6,height:.558,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const badFixtures:Partial<Fixture>[]=[{assetPresetId:'hoshizaki-mic3a-min403'},{shapeKey:'combi-oven-closed'},{manufacturer:'other'},{model:'spoof'},{kind:'chair'},{width:.6045},{depth:.547},{height:.5575},{placementMode:undefined},{placementMode:'floor'},{supportFixtureId:undefined},{hostWallId:'fake'},{phase:'demolish'},{x:5},{levelId:'other'}];
 const badDesks:Fixture[][]=[[],[{...desk,levelId:'other'}],[{...desk,height:undefined}],[{...desk,phase:'demolish'}],[{...desk,depth:.547}],[desk,{...desk}]];
 it('admits exact whole handle-inclusive support only; static measuring proxy has actual open recess',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture,desk],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of badFixtures)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch},desk],[type()],[near()],'active')).toEqual([]);
  for(const supports of badDesks)expect(fastBuiltinFixtureImportRequests([fixture,...supports],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture,desk],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_espresso-two-group-static') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);const front=new THREE.Raycaster(new THREE.Vector3(0,260/558-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local)[0];expect(front.point.z*600).toBeCloseTo(240,3);
  const invalid=createFastFixtureBatch([{...fixture,x:5},desk],project);expect(invalid.getObjectByName('Fixture_FastBatch_Bodies_espresso-two-group-static')).toBeUndefined();local.material.dispose();disposeTree(batch);disposeTree(invalid);
 });
 it('authenticates Near/Far exact three material roles and authored RGB without emission, retains fractional support FL',async()=>{
  for(const [lod,tri,bytes,sha,rgbVertices]of [['near',3898,210868,'e3951d04a35c65b464307e0a2420a4f4b40f4263fdd95371024453b9540152c1',2296],['far',500,33532,'29fc70057ac2dd671ddd3274b055709894ab5f7e8ddcf7070e0ce9024e058cf2',440]]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of badFixtures){const changed={...fixture,...patch};expect(()=>createImportedFixtureRoot(source,changed,type(),asset,project,levels,[changed,desk],[])).toThrow('M26-DT');}
   for(const supports of badDesks)expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture,...supports],[])).toThrow('M26-DT');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture,desk],[]);
   expect(imported.userData).toMatchObject({importedAssetSurfaceSupportVerified:true,importedAssetSurfaceSupportId:desk.id,importedAssetDeviceState:'off',importedAssetPlacementBaseElevationMm:800.5,importedAssetWorldBaseElevationMm:4801,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:604,depth:600,height:558},importedAssetReferenceNominalBodyEnvelopeMm:{width:604,depth:547,height:558},importedAssetReferenceGroupCount:2,importedAssetReferenceServingTrayElevationMm:190,importedAssetReferenceGroupOutletElevationMm:311,importedAssetSupportLoadStatus:'unverified'});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.801,6);expect(world.max.y).toBeCloseTo(5.359,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(3);
   const opaque=meshes.find(m=>(m.material as THREE.Material).name==='Opaque vertex RGB controls dark side cheeks and grips')!;const rgb=opaque.geometry.getAttribute('color');
   expect(rgb.itemSize).toBe(3);expect(rgb.array).toBeInstanceOf(Float32Array);expect(rgb.normalized).toBe(false);expect(rgb.count).toBe(rgbVertices);
   for(const m of meshes){expect((m.material as THREE.MeshStandardMaterial).transparent).toBe(false);expect((m.material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);if(m!==opaque)expect(m.geometry.getAttribute('color')).toBeUndefined();}
   if(lod==='far'){
    const col=rgb.array[0];rgb.array[0]=1;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('Cimbali exact opaque RGB colors');rgb.array[0]=col;
    const mat=opaque.material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('Cimbali exact opaque');mat.emissive.setRGB(0,0,0);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:3,fastBuiltinRenderTriangles:500,fastBuiltinTransparentMeshes:0});
    expect(opaque.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((opaque.material as THREE.MeshLambertMaterial).vertexColors).toBe(true);expect(opaque.geometry.getAttribute('color')).toBe(rgb);
    for(const m of meshes)expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);
   }else{
    const staged=createGlbExportStaging(imported,createLevelPresentationState());let vertices=0;staged.root.traverse(o=>{if(o instanceof THREE.Mesh&&o.geometry.getAttribute('color'))vertices+=o.geometry.getAttribute('color').count;});expect(vertices).toBe(rgbVertices);staged.dispose();
    const modelRoot=new THREE.Group(),level=levelRoot('active',4.0005);
    for(const f of [fixture,desk]){const proxy=new THREE.Group();proxy.name='Fixture_Proxy_'+f.id;proxy.userData={selectableType:'fixture',selectableId:f.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(f.width,f.height??1,f.depth),new THREE.MeshBasicMaterial()));level.add(proxy);}
    modelRoot.add(level,imported);const raised={...desk,height:.9015},moved={...fixture,x:1.25,rotation:10};
    expect(updateRetainedFixtureTransforms(modelRoot,[moved,raised],project,levels,[])).toBe(true);expect(imported.userData.importedAssetPlacementBaseElevationMm).toBe(901.5);expect(imported.userData.importedAssetWorldBaseElevationMm).toBe(4902);expect(imported.userData.importedAssetSurfaceSupportId).toBe(desk.id);
    expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,x:5},raised],project,levels,[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[moved,{...raised,depth:.547}],project,levels,[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,model:'spoof'},raised],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated static box only in detailed/export with authored D547 not misrepresented as handle-inclusive',()=>{
  const cases:Fixture[]=[{...fixture,supportFixtureId:undefined},{...fixture,x:5},{...fixture,depth:.547},{...fixture,manufacturer:'unknown'},{...fixture,assetPresetId:'other'}];
  for(const value of cases){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value,desk],[],[],[],[],DEFAULT_MATERIALS,{...DEFAULT_VIEW_SETTINGS,showShadows:false},'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_m26')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
 });
});

describe('KALLAX 203.518.84 upright strict eight through-open bay reference',()=>{
 const preset='ikea-kallax-20351884-white-upright',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4.0005,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('shelf',1,1,'active'),id:'kallax',name:'kallax',x:1,y:1,width:.765,depth:.39,height:1.465,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'shelf-cube-eight-open-upright',manufacturer:'IKEA',model:'KALLAX 203.518.84',fixtureTypeId:'kallax-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.0')!;
 const type=():FixtureTypeDefinition=>({id:'kallax-type',name:'KALLAX upright eight bays',width:.765,depth:.39,height:1.465,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'ikea-billy-80-202'},{shapeKey:'shelf-open'},{manufacturer:'other'},{model:'spoof'},{kind:'chair'},{width:1.465,height:.765},{depth:.391},{height:1.4655},{placementMode:undefined},{placementMode:'surface'},{hostWallId:'fake'},{supportFixtureId:'fake'},{phase:'demolish'},{levelId:'other'}];
 const intervals=[[41,375.75],[390.75,725.5],[740.5,1075.25],[1090.25,1425]],cols=[[-342.5,-7.5],[7.5,342.5]];
 it('admits only exact upright identity; measuring proxy has eight through-open bays and no false backing',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.0')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_shelf-cube-eight-open-upright') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  for(const [a,b]of cols)for(const [c,d]of intervals)for(const z of [-1,1]){
   const hit=new THREE.Raycaster(new THREE.Vector3((a+b)/2/765,(c+d)/2/1465-.5,z),new THREE.Vector3(0,0,-z)).intersectObject(local);expect(hit).toHaveLength(0);
  }
  expect(new THREE.Raycaster(new THREE.Vector3(0,.1,-1),new THREE.Vector3(0,0,1)).intersectObject(local).length).toBeGreaterThan(0);local.material.dispose();disposeTree(batch);
 });
 it('verified Near/Far two opaque materials and required-unverified wall anchoring metadata retained',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',1564,76888,'60439b0b8e0faa1c2d0f6d8ae9be3368fd21a942ffcbcd12d97dc321e2af574b'],['far',316,14428,'e46774f1b5980f2b3fbfda1fcd7ec75b83496e9b7007bef445a8c848f33b5f4a']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.0')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad){const changed={...fixture,...patch};expect(()=>createImportedFixtureRoot(source,changed,type(),asset,project,levels,[changed],[])).toThrow('KALLAX');}
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetWallAnchoringRequired:true,importedAssetWallAnchoringStatus:'unverified',importedAssetAnchorHardwareStatus:'not-modeled',importedAssetSupportLoadStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetReferenceBayCount:8,importedAssetReferenceBaySizeMm:{width:335,height:334.75},importedAssetBayDimensionStatus:'illustrative-approximation',importedAssetWorldBaseElevationMm:4000.5,importedAssetSourceBoundsMm:{minX:-382.5,minY:0,minZ:-195,maxX:382.5,maxY:1465,maxZ:195},importedAssetSourceSizeMm:{width:765,depth:390,height:1465},importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:765,depth:390,height:1465}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.0005,6);expect(world.max.y).toBeCloseTo(5.4655,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(2);
   for(const m of meshes){expect((m.material as THREE.MeshStandardMaterial).transparent).toBe(false);expect((m.material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);expect(m.geometry.getAttribute('color')).toBeUndefined();}
   if(lod==='far'){
    const mat=meshes[0].material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('KALLAX exact opaque');mat.emissive.setRGB(0,0,0);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:2,fastBuiltinRenderTriangles:316,fastBuiltinTransparentMeshes:0});
    for(const m of meshes){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }else{
    const modelRoot=new THREE.Group(),level=levelRoot('active',4.0005),proxy=new THREE.Group();proxy.name='Fixture_Proxy_kallax';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.765,1.465,.39),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};const raised=[{...levels[0],elevation:4.1235}];expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,raised,[])).toBe(true);expect(imported.userData.importedAssetWallAnchoringStatus).toBe('unverified');expect(imported.userData.importedAssetWorldBaseElevationMm).toBe(4123.5);expect(imported.userData.importedAssetSourceBoundsMm).toMatchObject({minX:-382.5,maxX:382.5});
    for(const patch of [{depth:.391},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated envelope remains inert and BILLY existing identity cannot be silently migrated',()=>{
  for(const patch of [{depth:.391},{width:1.465,height:.765},{model:'spoof'},{assetPresetId:'other'}]){
   const value={...fixture,...patch},model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,{...DEFAULT_VIEW_SETTINGS,showShadows:false},'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_kallax')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'ikea-billy-80-202',shapeKey:'shelf-open',width:.8,depth:.28,height:2.02};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('Store Express 61-753-26-4 black static wire wagon strict reference',()=>{
 const preset='storeexpress-61-753-26-4-black-wire-maxdepth',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('shelf',1,1,'active'),id:'wire-wagon',name:'wire-wagon',x:1,y:1,width:.6,depth:.45,height:.86,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'wire-wagon-single-lowest-reference',manufacturer:'ストア・エキスプレス',model:'61-753-26-4',fixtureTypeId:'wire-wagon-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'wire-wagon-type',name:'61-753-26-4 fixed low shelf',width:.6,depth:.45,height:.86,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'other'},{shapeKey:'shelf-open'},{manufacturer:'other'},{model:'spoof'},{kind:'chair'},{width:.601},{depth:.451},{height:.8605},{placementMode:undefined},{placementMode:'surface'},{hostWallId:'fake'},{supportFixtureId:'fake'},{phase:'demolish'},{levelId:'other'}];
 it('strict floor native admission and low single shelf measuring wire openings',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_wire-wagon-single-lowest-reference') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  expect(new THREE.Raycaster(new THREE.Vector3(0,390/860-.5,-1),new THREE.Vector3(0,0,1)).intersectObject(local)).toHaveLength(0);
  expect(new THREE.Raycaster(new THREE.Vector3(0,1,0),new THREE.Vector3(0,-1,0)).intersectObject(local)).toHaveLength(0);
  const hit=new THREE.Raycaster(new THREE.Vector3(24/600,1,0),new THREE.Vector3(0,-1,0)).intersectObject(local)[0];expect((hit.point.y+.5)*860).toBeCloseTo(150,3);
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates Near/Far exact three opaque nonemissive fast roles, static caster and shelf metadata; retained identity guard',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',6388,293820,'6423cdeac8f3e9f251833de62343d54bf95705a9e86577e94421b6fdc07634f6'],['far',472,28472,'7e18ec0b720c70ccd72fba233f8726fa5d0a0ff1f380de4e880ebaea9f829abe']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad){const changed={...fixture,...patch};expect(()=>createImportedFixtureRoot(source,changed,type(),asset,project,levels,[changed],[])).toThrow('61-753-26-4');}
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDeviceState:'static',importedAssetReferenceShelfCount:1,importedAssetReferenceShelfElevationMm:150,importedAssetReferenceMaximumBasketDepthMm:710,importedAssetShelfLevelStatus:'illustrative-lowest-reference',importedAssetReferenceCasterDiameterMm:50,importedAssetCasterMotionStatus:'not-modeled',importedAssetSupportLoadStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetWorldBaseElevationMm:4000,importedAssetSourceBoundsMm:{minX:-300,minY:0,minZ:-225,maxX:300,maxY:860,maxZ:225},importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:600,depth:450,height:860}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4,6);expect(world.max.y).toBeCloseTo(4.86,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(3);
   for(const m of meshes){expect((m.material as THREE.MeshStandardMaterial).transparent).toBe(false);expect((m.material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);expect(m.geometry.getAttribute('color')).toBeUndefined();}
   if(lod==='far'){
    const mat=meshes[0].material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('Wire wagon exact opaque');mat.emissive.setRGB(0,0,0);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:3,fastBuiltinRenderTriangles:472,fastBuiltinTransparentMeshes:0});
    for(const m of meshes){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }else{
    const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_wire-wagon';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.6,.86,.45),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[])).toBe(true);expect(imported.userData.importedAssetShelfLevelStatus).toBe('illustrative-lowest-reference');
    for(const patch of [{depth:.451},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated authored envelope is static nonemissive box; generic cart not migrated',()=>{
  for(const patch of [{depth:.451},{height:.861},{model:'spoof'},{assetPresetId:'other'}]){
   const value={...fixture,...patch},model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,{...DEFAULT_VIEW_SETTINGS,showShadows:false},'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_wire-wagon')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'other',shapeKey:'shelf-open'};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('JCMC-310 static closed chest strict reference',()=>{
 const preset='jcm-jcmc310-closed',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4.0005,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('fridge',1,1,'active'),id:'jcmc310',name:'jcmc310',x:1,y:1,width:1.104,depth:.743,height:.852,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'chest-freezer-lid-closed',manufacturer:'JCM',model:'JCMC-310',fixtureTypeId:'jcmc310-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'jcmc310-type',name:'JCMC-310 closed reference',width:1.104,depth:.743,height:.852,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'other'},{shapeKey:'shelf-open'},{manufacturer:'other'},{model:'spoof'},{kind:'chair'},{width:1.105},{depth:.744},{height:.8525},{placementMode:undefined},{placementMode:'surface'},{hostWallId:'fake'},{supportFixtureId:'fake'},{phase:'demolish'},{levelId:'other'}];
 it('strict floor native admission, opaque closed measuring shape',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_chest-freezer-lid-closed') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  expect(new THREE.Raycaster(new THREE.Vector3(0,1,0),new THREE.Vector3(0,-1,0)).intersectObject(local).length).toBeGreaterThan(0);
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates Near/Far exact four opaque nonemissive fast roles, exact half-mm metadata and static closed; retained identity guard',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',1368,71868,'2cfcdfe81d7f8b571b326c638d2cc7a5905cb5f8b4fa4ce82b4b3e7a3f0def32'],['far',448,25920,'5d1f31d7e94eb7b7b1ac13218eccba9f18c84c230e6e1163f6f37e2047d98dc8']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad){const changed={...fixture,...patch};expect(()=>createImportedFixtureRoot(source,changed,type(),asset,project,levels,[changed],[])).toThrow('JCMC-310');}
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDeviceState:'off',importedAssetLidState:'closed',importedAssetReferenceLowerBodyEnvelopeMm:{width:1100,depth:690,height:716},importedAssetReferenceBodyBottomElevationMm:75,importedAssetReferenceBodyTopElevationMm:791,importedAssetReferenceRearHingeProjectionMm:40,importedAssetReferenceFrontResidualMm:13,importedAssetVentStatus:'decorative-opaque-backed-reference',importedAssetInteriorStatus:'not-modeled',importedAssetSupportLoadStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetWorldBaseElevationMm:4000.5,importedAssetSourceBoundsMm:{minX:-552,minY:0,minZ:-371.5,maxX:552,maxY:852,maxZ:371.5},importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:1104,depth:743,height:852}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.0005,6);expect(world.max.y).toBeCloseTo(4.8525,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   for(const m of meshes){expect((m.material as THREE.MeshStandardMaterial).transparent).toBe(false);expect((m.material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);expect(m.geometry.getAttribute('color')).toBeUndefined();}
   if(lod==='far'){
    const mat=meshes[0].material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('JCMC-310 exact opaque');mat.emissive.setRGB(0,0,0);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:448,fastBuiltinTransparentMeshes:0});
    for(const m of meshes){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }else{
    const modelRoot=new THREE.Group(),level=levelRoot('active',4.0005),proxy=new THREE.Group();proxy.name='Fixture_Proxy_jcmc310';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(1.104,.852,.743),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};const raised=[{...levels[0],elevation:4.1235}];expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,raised,[])).toBe(true);expect(imported.userData.importedAssetLidState).toBe('closed');expect(imported.userData.importedAssetWorldBaseElevationMm).toBe(4123.5);expect(imported.userData.importedAssetSourceBoundsMm).toMatchObject({minZ:-371.5,maxZ:371.5});
    for(const patch of [{depth:.744},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated authored envelope is static nonemissive box; generic cart not migrated',()=>{
  for(const patch of [{depth:.744},{height:.853},{model:'spoof'},{assetPresetId:'other'}]){
   const value={...fixture,...patch},model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,{...DEFAULT_VIEW_SETTINGS,showShadows:false},'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_jcmc310')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'other',shapeKey:'shelf-open'};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('Three tier static empty open basket stand strict reference',()=>{
 const preset='storeexpress-61-778-61-2-black-net-basket-three-tier',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4.0005,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('shelf',1,1,'active'),id:'basket-stand',name:'basket-stand',x:1,y:1,width:.320,depth:.345,height:.900,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'basket-stand-three-tier-open',manufacturer:'ストア・エキスプレス',model:'61-778-61-2',fixtureTypeId:'basket-stand-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'basket-stand-type',name:'61-778-61-2 black open reference',width:.320,depth:.345,height:.900,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'other'},{shapeKey:'shelf-open'},{manufacturer:'other'},{model:'spoof'},{kind:'chair'},{width:.321},{depth:.346},{height:.9005},{placementMode:undefined},{placementMode:'surface'},{hostWallId:'fake'},{supportFixtureId:'fake'},{phase:'demolish'},{levelId:'other'}];
 it('strict floor native admission, opaque open measuring shape',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies_basket-stand-three-tier-open') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);for(let i=0;i<3;i++){expect(mesh.geometry.boundingBox!.min.getComponent(i)).toBeCloseTo(-.5,5);expect(mesh.geometry.boundingBox!.max.getComponent(i)).toBeCloseTo(.5,5);}
  const local=new THREE.Mesh(mesh.geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));local.updateMatrixWorld(true);
  expect(new THREE.Raycaster(new THREE.Vector3(.025,1,.035),new THREE.Vector3(0,-1,0)).intersectObject(local).length).toBe(0);
  local.material.dispose();disposeTree(batch);
 });
 it('authenticates Near/Far exact four opaque nonemissive fast roles, exact half-mm metadata and static open; retained identity guard',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',10568,484000,'a0a66e89ded6a9fb079bd9472cf7575f27f7abea04fca525dc9bfc9dd6365c96'],['far',450,28876,'29d8bb834d1a9b36d9f784e50e4cc5ede88e3d3a836ae2afb51a981b2baf556c']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad){const changed={...fixture,...patch};expect(()=>createImportedFixtureRoot(source,changed,type(),asset,project,levels,[changed],[])).toThrow('三段ネットバスケット');}
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetReferenceBasketCount:3,importedAssetReferenceBasketEnvelopeMm:{width:290,depth:330,height:200},importedAssetReferenceBasketBottomLevelsMm:[90,350,610],importedAssetReferenceFrontLipHeightMm:86,importedAssetReferenceRearHeightMm:200,importedAssetBasketState:'empty-open-three-tier',importedAssetMobilityStatus:'stationary-illustrative-feet',importedAssetSupportLoadStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetWorldBaseElevationMm:4000.5,importedAssetSourceBoundsMm:{minX:-160,minY:0,minZ:-172.5,maxX:160,maxY:900,maxZ:172.5},importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:320,depth:345,height:900}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.0005,6);expect(world.max.y).toBeCloseTo(4.9005,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   for(const m of meshes){expect((m.material as THREE.MeshStandardMaterial).transparent).toBe(false);expect((m.material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);expect(m.geometry.getAttribute('color')).toBeUndefined();}
   if(lod==='far'){
    const mat=meshes[0].material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('Basket stand exact opaque');mat.emissive.setRGB(0,0,0);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:450,fastBuiltinTransparentMeshes:0});
    for(const m of meshes){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }else{
    const modelRoot=new THREE.Group(),level=levelRoot('active',4.0005),proxy=new THREE.Group();proxy.name='Fixture_Proxy_basket-stand';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.320,.900,.345),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};const raised=[{...levels[0],elevation:4.1235}];expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,raised,[])).toBe(true);expect(imported.userData.importedAssetBasketState).toBe('empty-open-three-tier');expect(imported.userData.importedAssetWorldBaseElevationMm).toBe(4123.5);expect(imported.userData.importedAssetSourceBoundsMm).toMatchObject({minZ:-172.5,maxZ:172.5});
    for(const patch of [{depth:.346},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated authored envelope is static nonemissive box; generic shelf not migrated',()=>{
  for(const patch of [{depth:.346},{height:.901},{model:'spoof'},{assetPresetId:'other'}]){
   const value={...fixture,...patch},model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,{...DEFAULT_VIEW_SETTINGS,showShadows:false},'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_basket-stand')!;const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'other',shapeKey:'shelf-open'};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('BK-W62K static open unoccupied exact wall native admission',()=>{
 const preset='combiwith-bkw62k-open-reference',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const wall={...createWall(project,{x:0,y:1},{x:6,y:1},'active'),id:'wall-bkw62k',thickness:.1,height:3.2,baseOffset:0};
 const fixture:Fixture={...createFixture('custom',2,2,'active'),id:'bkw62k',name:'bkw62k',x:2,y:.67,width:.286,depth:.280,height:.676,rotation:0,placementMode:'wall',hostWallId:wall.id,hostWallSide:-1,wallMountBaseElevation:.3055,assetPresetId:preset,shapeKey:'baby-seat-wall-open-reference',manufacturer:'コンビウィズ',model:'BK-W62K',fixtureTypeId:'bkw62k-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.0')!;
 const type=():FixtureTypeDefinition=>({id:'bkw62k-type',name:'BK-W62K static open unoccupied',width:.286,depth:.280,height:.676,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const context={walls:[wall],levels,ceilings:[],defaultStoreyHeight:3.2};
 const opening={...createOpening(wall,'window'),id:'conflict',offset:2.143,width:.6,height:.5,sillHeight:.25};
 const bad:Partial<Fixture>[]=[{assetPresetId:'other'},{shapeKey:'cabinet-solid'},{manufacturer:'other'},{model:'spoof'},{kind:'counter'},{depth:.281},{depth:.2795},{height:.675},{placementMode:undefined},{placementMode:'floor'},{supportFixtureId:'fake'},{hostWallId:undefined},{hostWallSide:1},{wallMountBaseElevation:3.1},{wallMountBaseElevation:undefined},{wallMountBaseElevation:-.001},{rotation:180},{y:.675},{phase:'demolish'},{levelId:'other'}];
 it('strict exact wall host and native plan, authored envelope before proof',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')).toEqual([]);
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.0')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active',context)).toEqual([]);
  for(const ctx of [{...context,walls:[]},{...context,walls:[{...wall,levelId:'other'}]},{...context,walls:[wall,{...wall}]},{...context,openings:[opening]}])expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active',ctx)).toEqual([]);
  const root=createFastFixtureBatch([fixture],project),body=root.getObjectByName('Fixture_FastBatch_Bodies') as THREE.InstancedMesh;expect(body.count).toBe(1);disposeTree(root);
 });
 it('authenticates exact original near/far four static opaque roles, restores host and FL correctly',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',1748,47824,'40c3da706114fe808dc5be3e11751c490633683aa835e29f258287713c681d47'],['far',484,17560,'75e87f8bd7934472a53bd6bea856b8d7a1b439dddbcc46364b9e217a5af8ba9b']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.0')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[],1,[wall])).toThrow('BK-W62K');
   for(const ww of [[],[{...wall,levelId:'other'}],[wall,{...wall}]])expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,ww)).toThrow('BK-W62K');
   expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,[wall],[opening])).toThrow('BK-W62K');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,[wall]);expect(imported.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:286,height:676,depth:280},importedAssetWallHostId:wall.id,importedAssetWallHostSide:-1,importedAssetWorldBaseElevationMm:4305.5,importedAssetPlacementBaseElevationMm:305.5,importedAssetRenderedTriangleCount:tri,importedAssetSeatState:'open-unoccupied-static-reference',importedAssetReferenceClosedDepthMm:98,importedAssetSourceInstalledSeatFLMm:450,importedAssetSourceInstalledSeatFLStatus:'informational-only-not-applied',importedAssetReferenceLocalSeatElevationMm:{center:144,rim:171},importedAssetWallFixingRequired:true,importedAssetWallReinforcementRequired:true,importedAssetWallFixingStatus:'unverified',importedAssetChildSafetyStatus:'unverified',importedAssetOperationStatus:'not-modeled',importedAssetAccessibilityStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified'});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.3055,6);expect(world.max.y).toBeCloseTo(4.9815,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   if(lod==='far'){const mat=meshes[0].material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('BK-W62K exact opaque');mat.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:484,fastBuiltinBytes:17560});for(const m of meshes){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_bkw62k';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.286,.676,.28),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:2.5,wallMountBaseElevation:.3215};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[wall])).toBe(true);expect(imported.userData.importedAssetWorldBaseElevationMm).toBe(4321.5);expect(imported.userData.importedAssetPlacementBaseElevationMm).toBe(321.5);
    for(const patch of [{depth:.281},{y:.675},{model:'spoof'},{hostWallId:undefined}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[],[wall])).toBe(false);
    expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[],[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[wall],[{...opening,offset:2.643}])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('dedicated invalid and unconfirmed references use one nonemissive authored envelope, old generic does not native-link',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,hostWallId:undefined},{...fixture,depth:.281},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'floor' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[wall],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_bkw62k')!;expect(node).toBeTruthy();const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const legacy:Fixture={...fixture,assetPresetId:'legacy-custom',shapeKey:'cabinet-solid'};expect(fastBuiltinFixtureImportRequests([legacy],[type()],[near()],'active',context)).toHaveLength(0);
 });
});


describe('GK-2509S3 static horizontal exact wall native admission',()=>{
 const preset='mitsubishi-gk2509s3-wall-reference',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const wall={...createWall(project,{x:0,y:1},{x:6,y:1},'active'),id:'wall-gk2509s3',thickness:.1,height:3.2,baseOffset:0};
 const fixture:Fixture={...createFixture('aircon',2,2,'active'),id:'gk2509s3',name:'gk2509s3',x:2,y:.735,width:.900,depth:.215,height:.153,rotation:0,placementMode:'wall',hostWallId:wall.id,hostWallSide:-1,wallMountBaseElevation:1.9005,assetPresetId:preset,shapeKey:'air-curtain-wall-horizontal-static',manufacturer:'三菱電機',model:'GK-2509S3',fixtureTypeId:'gk2509s3-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.1')!;
 const type=():FixtureTypeDefinition=>({id:'gk2509s3-type',name:'GK-2509S3 static horizontal',width:.900,depth:.215,height:.153,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const context={walls:[wall],levels,ceilings:[],defaultStoreyHeight:3.2};
 const opening={...createOpening(wall,'window'),id:'conflict',offset:2.45,width:.6,height:.5,sillHeight:1.85};
 const bad:Partial<Fixture>[]=[{assetPresetId:'other'},{shapeKey:'cabinet-solid'},{manufacturer:'other'},{model:'spoof'},{kind:'counter'},{depth:.216},{depth:.2145},{height:.152},{placementMode:undefined},{placementMode:'floor'},{supportFixtureId:'fake'},{hostWallId:undefined},{hostWallSide:1},{wallMountBaseElevation:3.1},{wallMountBaseElevation:undefined},{wallMountBaseElevation:-.001},{rotation:180},{y:.740},{phase:'demolish'},{levelId:'other'}];
 it('strict exact wall host and native plan, authored envelope before proof',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')).toEqual([]);
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.1')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active',context)).toEqual([]);
  for(const ctx of [{...context,walls:[]},{...context,walls:[{...wall,levelId:'other'}]},{...context,walls:[wall,{...wall}]},{...context,openings:[opening]}])expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active',ctx)).toEqual([]);
  const root=createFastFixtureBatch([fixture],project),body=root.getObjectByName('Fixture_FastBatch_Bodies') as THREE.InstancedMesh;expect(body.count).toBe(1);disposeTree(root);
 });
 it('authenticates exact original near/far four static opaque roles, restores host and FL correctly',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',504,30288,'b554d947d8082fc276db5f425e953e708de80c5ec8b9ad56cf27e11556de8e0c'],['far',432,26400,'d1a1841c8e09d7fe74375ebdcd0dc3fb952386d7a3942cf9932714c56a6aa28e']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.1')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[],1,[wall])).toThrow('GK-2509S3');
   for(const ww of [[],[{...wall,levelId:'other'}],[wall,{...wall}]])expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,ww)).toThrow('GK-2509S3');
   expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,[wall],[opening])).toThrow('GK-2509S3');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,[wall]);expect(imported.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:900,height:153,depth:215},importedAssetWallHostId:wall.id,importedAssetWallHostSide:-1,importedAssetWorldBaseElevationMm:5900.5,importedAssetPlacementBaseElevationMm:1900.5,importedAssetRenderedTriangleCount:tri,importedAssetDeviceState:'off',importedAssetReferenceBodyDepthMm:190,importedAssetReferenceRearPlateDepthMm:25,importedAssetFanMotorStatus:'not-modeled',importedAssetOperationStatus:'not-modeled',importedAssetAirflowStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified'});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(5.9005,6);expect(world.max.y).toBeCloseTo(6.0535,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   if(lod==='far'){const mat=meshes[0].material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('GK-2509S3 exact opaque');mat.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:432,fastBuiltinBytes:26400});for(const m of meshes){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_gk2509s3';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.9,.153,.215),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:2.5,wallMountBaseElevation:1.9215};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[wall])).toBe(true);expect(imported.userData.importedAssetWorldBaseElevationMm).toBe(5921.5);expect(imported.userData.importedAssetPlacementBaseElevationMm).toBe(1921.5);
    for(const patch of [{depth:.216},{y:.740},{model:'spoof'},{hostWallId:undefined}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[],[wall])).toBe(false);
    expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[],[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[wall],[{...opening,offset:2.95}])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('dedicated invalid and unconfirmed references use one nonemissive authored envelope, old generic does not native-link',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,hostWallId:undefined},{...fixture,depth:.216},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'floor' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[wall],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_gk2509s3')!;expect(node).toBeTruthy();const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const legacy:Fixture={...fixture,assetPresetId:'daikin-e-series-f40ztep',shapeKey:'aircon-wall'};expect(fastBuiltinFixtureImportRequests([legacy],[type()],[near()],'active',context)).toHaveLength(0);
 });
});


describe('JT-SB116LH-W static open exact wall native admission',()=>{
 const preset='mitsubishi-jtsb116lh-wall-reference',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const wall={...createWall(project,{x:0,y:1},{x:6,y:1},'active'),id:'wall-jtsb116lh',thickness:.1,height:3.2,baseOffset:0};
 const fixture:Fixture={...createFixture('custom',2,2,'active'),id:'jtsb116lh',name:'jtsb116lh',x:2,y:.729,width:.300,depth:.221,height:.755,rotation:0,placementMode:'wall',hostWallId:wall.id,hostWallSide:-1,wallMountBaseElevation:.6005,assetPresetId:preset,shapeKey:'hand-dryer-wall-open-static',manufacturer:'三菱電機',model:'JT-SB116LH-W',fixtureTypeId:'jtsb116lh-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'jtsb116lh-type',name:'JT-SB116LH-W static open',width:.300,depth:.221,height:.755,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const context={walls:[wall],levels,ceilings:[],defaultStoreyHeight:3.2};
 const opening={...createOpening(wall,'window'),id:'conflict',offset:2.15,width:.6,height:.5,sillHeight:.55};
 const bad:Partial<Fixture>[]=[{assetPresetId:'other'},{shapeKey:'cabinet-solid'},{manufacturer:'other'},{model:'spoof'},{kind:'counter'},{depth:.222},{depth:.2205},{height:.754},{placementMode:undefined},{placementMode:'floor'},{supportFixtureId:'fake'},{hostWallId:undefined},{hostWallSide:1},{wallMountBaseElevation:3.1},{wallMountBaseElevation:undefined},{wallMountBaseElevation:-.001},{rotation:180},{y:.734},{phase:'demolish'},{levelId:'other'}];
 it('strict exact wall host and native plan, authored envelope before proof',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')).toEqual([]);
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active',context)).toEqual([]);
  for(const ctx of [{...context,walls:[]},{...context,walls:[{...wall,levelId:'other'}]},{...context,walls:[wall,{...wall}]},{...context,openings:[opening]}])expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active',ctx)).toEqual([]);
  const root=createFastFixtureBatch([fixture],project),body=root.getObjectByName('Fixture_FastBatch_Bodies') as THREE.InstancedMesh;expect(body.count).toBe(1);disposeTree(root);
 });
 it('authenticates exact original near/far four static opaque roles, restores host and FL correctly',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',428,28296,'56b42093ba0d6b11e7034541ea5d844cc773ee3b6e1af76f70ec86bb34402d69'],['far',284,19936,'aae543a487fe5526a5407df991de8cefe2fbea3417969480bb70ff3c342cf03a']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[],1,[wall])).toThrow('JT-SB116LH-W');
   for(const ww of [[],[{...wall,levelId:'other'}],[wall,{...wall}]])expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,ww)).toThrow('JT-SB116LH-W');
   expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,[wall],[opening])).toThrow('JT-SB116LH-W');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,[wall]);expect(imported.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:300,height:755,depth:221},importedAssetWallHostId:wall.id,importedAssetWallHostSide:-1,importedAssetWorldBaseElevationMm:4600.5,importedAssetPlacementBaseElevationMm:600.5,importedAssetRenderedTriangleCount:tri,importedAssetDeviceState:'off',importedAssetReferenceBodyDepthMm:219,importedAssetReferenceRearPlateDepthMm:2,importedAssetOperationStatus:'not-modeled',importedAssetAirflowStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified'});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.6005,6);expect(world.max.y).toBeCloseTo(5.3555,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   if(lod==='far'){const mat=meshes[0].material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('JT-SB116LH-W exact opaque');mat.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:284,fastBuiltinBytes:19936});for(const m of meshes){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_jtsb116lh';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.3,.755,.221),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:2.5,wallMountBaseElevation:.6215};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[wall])).toBe(true);expect(imported.userData.importedAssetWorldBaseElevationMm).toBe(4621.5);expect(imported.userData.importedAssetPlacementBaseElevationMm).toBe(621.5);
    for(const patch of [{depth:.222},{y:.734},{model:'spoof'},{hostWallId:undefined}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[],[wall])).toBe(false);
    expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[],[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[wall],[{...opening,offset:2.65}])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('dedicated invalid and unconfirmed references use one nonemissive authored envelope, old generic does not native-link',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,hostWallId:undefined},{...fixture,depth:.222},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'floor' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[wall],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_jtsb116lh')!;expect(node).toBeTruthy();const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const legacy:Fixture={...fixture,assetPresetId:'daikin-e-series-f40ztep',shapeKey:'aircon-wall'};expect(fastBuiltinFixtureImportRequests([legacy],[type()],[near()],'active',context)).toHaveLength(0);
 });
});


describe('YH650#NW1 static empty exact wall native admission',()=>{
 const preset='toto-yh650-white-empty-wall',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}];
 const wall={...createWall(project,{x:0,y:1},{x:6,y:1},'active'),id:'wall-yh650',thickness:.1,height:3.2,baseOffset:0};
 const fixture:Fixture={...createFixture('custom',2,2,'active'),id:'yh650',name:'yh650',x:2,y:.84,width:.325,depth:.110,height:.097,rotation:0,placementMode:'wall',hostWallId:wall.id,hostWallSide:-1,wallMountBaseElevation:.6005,assetPresetId:preset,shapeKey:'paper-holder-dual-empty-wall-static',manufacturer:'TOTO',model:'YH650#NW1',fixtureTypeId:'yh650-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.1')!;
 const type=():FixtureTypeDefinition=>({id:'yh650-type',name:'YH650#NW1 static empty',width:.325,depth:.110,height:.097,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const context={walls:[wall],levels,ceilings:[],defaultStoreyHeight:3.2};
 const opening={...createOpening(wall,'window'),id:'conflict',offset:2.15,width:.6,height:.5,sillHeight:.55};
 const bad:Partial<Fixture>[]=[{assetPresetId:'other'},{shapeKey:'cabinet-solid'},{manufacturer:'other'},{model:'spoof'},{kind:'counter'},{depth:.111},{depth:.1095},{height:.096},{placementMode:undefined},{placementMode:'floor'},{supportFixtureId:'fake'},{hostWallId:undefined},{hostWallSide:1},{wallMountBaseElevation:3.15},{wallMountBaseElevation:undefined},{wallMountBaseElevation:-.001},{rotation:180},{y:.845},{phase:'demolish'},{levelId:'other'}];
 it('strict exact wall host and native plan, authored envelope before proof',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')).toEqual([]);
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.1')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active',context)).toEqual([]);
  for(const ctx of [{...context,walls:[]},{...context,walls:[{...wall,levelId:'other'}]},{...context,walls:[wall,{...wall}]},{...context,openings:[opening]}])expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active',ctx)).toEqual([]);
  const root=createFastFixtureBatch([fixture],project),body=root.getObjectByName('Fixture_FastBatch_Bodies') as THREE.InstancedMesh;expect(body.count).toBe(1);disposeTree(root);
 });
 it('authenticates exact original near/far two static opaque roles, restores host and FL correctly',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',260,14884,'60291bc8ced5099682df2c59d8643bce40eaa39ad936a1e71aa06756cd53a9af'],['far',156,9836,'c58944e9d54567aa5cd412870f0fbdab31bfcb0e6ff12fb39442c0403b888051']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.1')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...fixture,...patch},type(),asset,project,levels,[{...fixture,...patch}],[],1,[wall])).toThrow('YH650#NW1');
   for(const ww of [[],[{...wall,levelId:'other'}],[wall,{...wall}]])expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,ww)).toThrow('YH650#NW1');
   expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,[wall],[opening])).toThrow('YH650#NW1');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[],1,[wall]);expect(imported.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:325,height:97,depth:110},importedAssetWallHostId:wall.id,importedAssetWallHostSide:-1,importedAssetWorldBaseElevationMm:4600.5,importedAssetPlacementBaseElevationMm:600.5,importedAssetRenderedTriangleCount:tri,importedAssetReferenceShelfThicknessMm:15,importedAssetReferenceShelfLocalBottomMm:82,importedAssetReferenceShelfLocalTopMm:97,importedAssetReferenceMountShelfTopFLMm:700,importedAssetReferenceMountHeightStatus:'informational-only-not-applied',importedAssetOperationStatus:'not-modeled',importedAssetPaperFitStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified'});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.6005,6);expect(world.max.y).toBeCloseTo(4.6975,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(2);
   if(lod==='far'){const mat=meshes[0].material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('YH650#NW1 exact opaque');mat.emissive.setRGB(0,0,0);prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:2,fastBuiltinRenderTriangles:156,fastBuiltinBytes:9836});for(const m of meshes){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}}
   else{const modelRoot=new THREE.Group(),level=levelRoot('active',4),proxy=new THREE.Group();proxy.name='Fixture_Proxy_yh650';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.325,.097,.110),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:2.5,wallMountBaseElevation:.6215};expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[wall])).toBe(true);expect(imported.userData.importedAssetWorldBaseElevationMm).toBe(4621.5);expect(imported.userData.importedAssetPlacementBaseElevationMm).toBe(621.5);
    for(const patch of [{depth:.111},{y:.845},{model:'spoof'},{hostWallId:undefined}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[],[wall])).toBe(false);
    expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[],[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,levels,[],[wall],[{...opening,offset:2.65}])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('dedicated invalid and unconfirmed references use one nonemissive authored envelope, old generic does not native-link',()=>{
  const policy=deriveRenderingPolicy({intent:'viewing',viewSettings:{...DEFAULT_VIEW_SETTINGS,template:'work',showShadows:false},fixtureCount:1,requestedLod:'detailed'});
  for(const value of [{...fixture,hostWallId:undefined},{...fixture,depth:.111},{...fixture,model:'spoof'},{...fixture,assetPresetId:'other'},{...fixture,placementMode:'floor' as const}]){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[wall],[],[],DEFAULT_MATERIALS,policy.effectiveViewSettings,'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#fff'}),policy);
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_yh650')!;expect(node).toBeTruthy();const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const legacy:Fixture={...fixture,assetPresetId:'daikin-e-series-f40ztep',shapeKey:'aircon-wall'};expect(fastBuiltinFixtureImportRequests([legacy],[type()],[near()],'active',context)).toHaveLength(0);
 });
});


describe('MOD-2 empty hopper strict grounded static reference',()=>{
 const preset='cimbali-mod2-empty-hopper',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4.0005,height:3.2,locked:false}];
 const desk:Fixture={...createFixture('table2',2,2,'active'),id:'mod2-desk',x:1,y:1,width:1.2,depth:1.,height:.8005,rotation:0,placementMode:'floor'};
 const fixture:Fixture={...createFixture('custom',2,2,'active'),id:'mod2',name:'MOD-2',x:1.2,y:1.2,width:.215,depth:.405,height:.625,rotation:0,placementMode:'surface',supportFixtureId:desk.id,shapeKey:'coffee-grinder-empty-hopper-static',assetPresetId:preset,manufacturer:'ラ・チンバリ',model:'MOD-2 (MAGNUM ON DEMAND)',fixtureTypeId:'type-mod2'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.1')!;
 const type=():FixtureTypeDefinition=>({id:'type-mod2',name:'MOD-2 static OFF',width:.215,depth:.405,height:.625,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const badFixtures:Partial<Fixture>[]=[{assetPresetId:'cimbali-m26dt2cptts-handle600'},{shapeKey:'espresso-two-group-static'},{manufacturer:'other'},{model:'spoof'},{kind:'chair'},{width:.2155},{depth:.404},{height:.6245},{placementMode:undefined},{placementMode:'floor'},{supportFixtureId:undefined},{hostWallId:'fake'},{phase:'demolish'},{x:5},{levelId:'other'}];
 const badDesks:Fixture[][]=[[],[{...desk,levelId:'other'}],[{...desk,height:undefined}],[{...desk,phase:'demolish'}],[{...desk,depth:.35}],[desk,{...desk}]];
 it('admits exact whole projected grounded support only, prior generic identity not migrated',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture,desk],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.1')?.storageKey);
  for(const patch of badFixtures)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch},desk],[type()],[near()],'active')).toEqual([]);
  for(const supports of badDesks)expect(fastBuiltinFixtureImportRequests([fixture,...supports],[type()],[near()],'active')).toEqual([]);
  const old:Fixture={...fixture,assetPresetId:'legacy-custom',shapeKey:'cabinet-solid'};expect(fastBuiltinFixtureImportRequests([old,desk],[type()],[near()],'active')).toEqual([]);
 });
 it('authenticates exact three opaque and one tinted double-sided hopper; counts both draw passes and retains fractional FL',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',1360,42216,'fbb424b1616f3791139e88cbf87082f62210ef5f714ee6fddfbed1ec746eea6c'],['far',390,16704,'2210ea9154d60fd2095642086d00dcbecac200b7cdc21f926267cac82b5959c8']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.1')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of badFixtures){const changed={...fixture,...patch};expect(()=>createImportedFixtureRoot(source,changed,type(),asset,project,levels,[changed,desk],[])).toThrow('MOD-2');}
   for(const supports of badDesks)expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture,...supports],[])).toThrow('MOD-2');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture,desk],[]);
   expect(imported.userData).toMatchObject({importedAssetSurfaceSupportVerified:true,importedAssetSurfaceSupportId:desk.id,importedAssetDeviceState:'off',importedAssetPlacementBaseElevationMm:800.5,importedAssetWorldBaseElevationMm:4801,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:215,depth:405,height:625},importedAssetSourceBoundsMm:{minX:-107.5,minY:0,minZ:-202.5,maxX:107.5,maxY:625,maxZ:202.5},importedAssetHopperState:'empty-closed-static',importedAssetReferenceHopperDiameterMm:190,importedAssetReferenceHopperHeightMm:200,importedAssetReferenceTrayTopFLMm:50,importedAssetReferenceFixedReceiverHeightMm:125,importedAssetInternalMechanismStatus:'not-modeled',importedAssetSupportLoadStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only'});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.801,6);expect(world.max.y).toBeCloseTo(5.426,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   const hopper=meshes.find(m=>(m.material as THREE.Material).name==='Tinted transparent empty hopper shell')!;
   const checkHopper=(material:THREE.MeshStandardMaterial)=>{expect(material).toBeInstanceOf(THREE.MeshStandardMaterial);expect(material.transparent).toBe(true);expect(material.opacity).toBeCloseTo(.22,6);expect(material.side).toBe(THREE.DoubleSide);expect(material.forceSinglePass).toBe(false);expect(material.depthWrite).toBe(false);expect(material.depthTest).toBe(true);expect(material.emissive.getHex()).toBe(0);expect(material.vertexColors).toBe(false);};
   checkHopper(hopper.material as THREE.MeshStandardMaterial);expect(hopper.castShadow).toBe(false);expect(hopper.receiveShadow).toBe(false);
   for(const m of meshes){expect(m.geometry.getAttribute('color')).toBeUndefined();expect((m.material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);if(m!==hopper){expect((m.material as THREE.MeshStandardMaterial).transparent).toBe(false);expect((m.material as THREE.MeshStandardMaterial).opacity).toBe(1);}}
   if(lod==='far'){
    const mat=hopper.material as THREE.MeshStandardMaterial;mat.opacity=.24;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('MOD-2 exact double-sided transparent hopper');mat.opacity=.22;
    mat.forceSinglePass=true;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('MOD-2 exact double-sided transparent hopper');mat.forceSinglePass=false;
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:5,fastBuiltinRenderTriangles:454,fastBuiltinTransparentMeshes:1});checkHopper(hopper.material as THREE.MeshStandardMaterial);
    for(const m of meshes.filter(m=>m!==hopper)){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }else{
    const staged=createGlbExportStaging(imported,createLevelPresentationState());let count=0;staged.root.traverse(o=>{if(o instanceof THREE.Mesh&&(o.material as THREE.Material).name==='Tinted transparent empty hopper shell'){checkHopper(o.material as THREE.MeshStandardMaterial);count++;}});expect(count).toBe(1);staged.dispose();
    const modelRoot=new THREE.Group(),level=levelRoot('active',4.0005);
    for(const f of [fixture,desk]){const proxy=new THREE.Group();proxy.name='Fixture_Proxy_'+f.id;proxy.userData={selectableType:'fixture',selectableId:f.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(f.width,f.height??1,f.depth),new THREE.MeshBasicMaterial()));level.add(proxy);}
    modelRoot.add(level,imported);const raised={...desk,height:.9015},moved={...fixture,x:1.25,rotation:10};
    expect(updateRetainedFixtureTransforms(modelRoot,[moved,raised],project,levels,[])).toBe(true);expect(imported.userData.importedAssetPlacementBaseElevationMm).toBe(901.5);expect(imported.userData.importedAssetWorldBaseElevationMm).toBe(4902);expect(imported.userData.importedAssetSurfaceSupportId).toBe(desk.id);expect(imported.userData.importedAssetSourceBoundsMm).toMatchObject({minX:-107.5,maxX:107.5,minZ:-202.5,maxZ:202.5});
    expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,x:5},raised],project,levels,[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[moved,{...raised,depth:.35}],project,levels,[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,model:'spoof'},raised],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated static box only in detailed/export, no fake hopper or operation',()=>{
  const cases:Fixture[]=[{...fixture,supportFixtureId:undefined},{...fixture,x:5},{...fixture,depth:.404},{...fixture,manufacturer:'unknown'},{...fixture,assetPresetId:'other'}];
  for(const value of cases){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value,desk],[],[],[],[],DEFAULT_MATERIALS,{...DEFAULT_VIEW_SETTINGS,showShadows:false},'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_MOD-2')!;expect(node).toBeTruthy();expect(node.userData.selectableId).toBe(value.id);const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);expect((meshes[0].material as THREE.MeshStandardMaterial).transparent).toBe(false);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
 });
});

describe('MIH-02C induction strict grounded static reference',()=>{
 const preset='maruzen-mih02c-raised135-static',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4.0005,height:3.2,locked:false}];
 const desk:Fixture={...createFixture('table2',2,2,'active'),id:'mih02c-desk',x:1,y:1,width:1.2,depth:1.,height:.8005,rotation:0,placementMode:'floor'};
 const fixture:Fixture={...createFixture('custom',2,2,'active'),id:'mih02c',name:'MIH-02C',x:1.2,y:1.2,width:.3,depth:.45,height:.135,rotation:0,placementMode:'surface',supportFixtureId:desk.id,shapeKey:'induction-single-raised-rear-static',assetPresetId:preset,manufacturer:'マルゼン',model:'MIH-02C',fixtureTypeId:'type-mih02c'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.2')!;
 const type=():FixtureTypeDefinition=>({id:'type-mih02c',name:'MIH-02C static OFF',width:.3,depth:.45,height:.135,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const badFixtures:Partial<Fixture>[]=[{assetPresetId:'tanico-tic-2cpi'},{shapeKey:'electric-griddle-countertop'},{manufacturer:'other'},{model:'spoof'},{kind:'chair'},{width:.3005},{depth:.449},{height:.1345},{placementMode:undefined},{placementMode:'floor'},{supportFixtureId:undefined},{hostWallId:'fake'},{phase:'demolish'},{x:5},{levelId:'other'}];
 const badDesks:Fixture[][]=[[],[{...desk,levelId:'other'}],[{...desk,height:undefined}],[{...desk,phase:'demolish'}],[{...desk,depth:.35}],[desk,{...desk}]];
 it('admits exact whole projected grounded support only, prior generic identity not migrated',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture,desk],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.2')?.storageKey);
  for(const patch of badFixtures)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch},desk],[type()],[near()],'active')).toEqual([]);
  for(const supports of badDesks)expect(fastBuiltinFixtureImportRequests([fixture,...supports],[type()],[near()],'active')).toEqual([]);
  const old:Fixture={...fixture,assetPresetId:'tanico-tic-2cpi',shapeKey:'electric-griddle-countertop'};expect(fastBuiltinFixtureImportRequests([old,desk],[type()],[near()],'active')).toEqual([]);
 });
 it('authenticates exact five opaque OFF reference roles and retains fractional FL',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',1298,74836,'7166dbda083841a586909572f54d361f418956ec145a740994d6ed6845987de6'],['far',490,32436,'35bbe938bf5645095a815573b9830960d5e394d5f21775b8c09165bcbe0ef321']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.2')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of badFixtures){const changed={...fixture,...patch};expect(()=>createImportedFixtureRoot(source,changed,type(),asset,project,levels,[changed,desk],[])).toThrow('MIH-02C');}
   for(const supports of badDesks)expect(()=>createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture,...supports],[])).toThrow('MIH-02C');
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture,desk],[]);
   expect(imported.userData).toMatchObject({importedAssetSurfaceSupportVerified:true,importedAssetSurfaceSupportId:desk.id,importedAssetDeviceState:'off',importedAssetPlacementBaseElevationMm:800.5,importedAssetWorldBaseElevationMm:4801,importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:300,depth:450,height:135},importedAssetSourceBoundsMm:{minX:-150,minY:0,minZ:-225,maxX:150,maxY:135,maxZ:225},importedAssetManufacturerNominalDimensionsMm:{width:300,depth:450,height:120},importedAssetReferenceRearLipHeightMm:15,importedAssetReferencePlateMm:[275,300],importedAssetReferenceFootPitchMm:[266,325],importedAssetOperationStatus:'not-modeled',importedAssetElectricalStatus:'unverified',importedAssetSupportLoadStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only'});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.801,6);expect(world.max.y).toBeCloseTo(4.936,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(5);
   for(const m of meshes){const material=m.material as THREE.MeshStandardMaterial;expect(material).toBeInstanceOf(THREE.MeshStandardMaterial);expect(material.transparent).toBe(false);expect(material.opacity).toBe(1);expect(material.emissive.getHex()).toBe(0);expect(material.side).toBe(THREE.DoubleSide);expect(m.geometry.getAttribute('color')).toBeUndefined();expect(material.vertexColors).toBe(false);}
   if(lod==='far'){
    const mat=meshes[0]!.material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('MIH-02C exact opaque');mat.emissive.setRGB(0,0,0);
    mat.opacity=.9;expect(()=>prepareFastBuiltinPreview(imported)).toThrow('MIH-02C exact opaque');mat.opacity=1;
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:5,fastBuiltinRenderTriangles:490,fastBuiltinTransparentMeshes:0});
    for(const m of meshes){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }else{
    const staged=createGlbExportStaging(imported,createLevelPresentationState());let count=0;staged.root.traverse(o=>{if(o instanceof THREE.Mesh){expect(o.material).toBeInstanceOf(THREE.MeshStandardMaterial);expect((o.material as THREE.MeshStandardMaterial).transparent).toBe(false);count++;}});expect(count).toBe(5);staged.dispose();
    const modelRoot=new THREE.Group(),level=levelRoot('active',4.0005);
    for(const f of [fixture,desk]){const proxy=new THREE.Group();proxy.name='Fixture_Proxy_'+f.id;proxy.userData={selectableType:'fixture',selectableId:f.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(f.width,f.height??1,f.depth),new THREE.MeshBasicMaterial()));level.add(proxy);}
    modelRoot.add(level,imported);const raised={...desk,height:.9015},moved={...fixture,x:1.25,rotation:10};
    expect(updateRetainedFixtureTransforms(modelRoot,[moved,raised],project,levels,[])).toBe(true);expect(imported.userData.importedAssetPlacementBaseElevationMm).toBe(901.5);expect(imported.userData.importedAssetWorldBaseElevationMm).toBe(4902);expect(imported.userData.importedAssetSurfaceSupportId).toBe(desk.id);expect(imported.userData.importedAssetSourceBoundsMm).toMatchObject({minX:-150,maxX:150,minZ:-225,maxZ:225});
    expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,x:5},raised],project,levels,[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[moved,{...raised,depth:.35}],project,levels,[])).toBe(false);expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,model:'spoof'},raised],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated static box only in detailed/export, no heating or operation',()=>{
  const cases:Fixture[]=[{...fixture,supportFixtureId:undefined},{...fixture,x:5},{...fixture,depth:.449},{...fixture,manufacturer:'unknown'},{...fixture,assetPresetId:'other'}];
  for(const value of cases){
   const model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value,desk],[],[],[],[],DEFAULT_MATERIALS,{...DEFAULT_VIEW_SETTINGS,showShadows:false},'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_MIH-02C')!;expect(node).toBeTruthy();expect(node.userData.selectableId).toBe(value.id);const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);expect((meshes[0].material as THREE.MeshStandardMaterial).transparent).toBe(false);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
 });
});

describe('detailed generic counter authored top height',()=>{
 const project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Level',height:3,elevation:0,locked:false}];
 const host:Fixture={...createFixture('counter',2,2,'active'),id:'generic-counter',name:'generic-counter',kind:'counter',x:1,y:1,width:1.4,depth:1.2,height:.8005,rotation:0,placementMode:'floor',assetPresetId:undefined,shapeKey:undefined};
 it.each([.8005,.85,1.05])('upper counter mesh and whole vertical envelope equal authored H %s',height=>{
  const fixture={...host,height},before=JSON.stringify(fixture),model=new THREE.Group(),helper=new THREE.Group();
  buildStackedStoreModel(model,helper,project,levels,'active',[],[fixture],[],[],[],[],DEFAULT_MATERIALS,{...DEFAULT_VIEW_SETTINGS,showShadows:false},'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
  const verify=(root:THREE.Group)=>{
   const node=root.getObjectByName('Fixture_generic-counter')!;expect(node).toBeDefined();expect(node.userData.selectableId).toBe(fixture.id);
   const bounds=new THREE.Box3().setFromObject(node);expect(bounds.max.y).toBeCloseTo(height,6);
   const top=node.children.find(o=>o instanceof THREE.Mesh&&Math.abs(o.position.y-(height-.0375))<1e-9) as THREE.Mesh;expect(top).toBeDefined();
   const tb=new THREE.Box3().setFromObject(top);expect(tb.max.y).toBeCloseTo(height,6);expect(tb.max.y-tb.min.y).toBeCloseTo(.075,6);expect(tb.max.x-tb.min.x).toBeCloseTo(fixture.width,6);expect(tb.max.z-tb.min.z).toBeCloseTo(fixture.depth,6);
  };verify(model);const staged=createGlbExportStaging(model,createLevelPresentationState());verify(staged.root);expect(JSON.stringify(fixture)).toBe(before);staged.dispose();disposeTree(model);disposeTree(helper);
 });
 it('leaves tiny legacy invalid dimensions outside the ordinary slab correction',()=>{
  const fixture={...host,height:.05},model=new THREE.Group(),helper=new THREE.Group();
  buildStackedStoreModel(model,helper,project,levels,'active',[],[fixture],[],[],[],[],DEFAULT_MATERIALS,{...DEFAULT_VIEW_SETTINGS,showShadows:false},'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
  const node=model.getObjectByName('Fixture_generic-counter')!;expect(node.children.some(o=>o instanceof THREE.Mesh&&o.position.y===.05)).toBe(true);disposeTree(model);disposeTree(helper);
 });
});

describe('CL513 static cleaning locker strict closed reference',()=>{
 const preset='yamazaki-cl513000xmb-closed',project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4.0005,height:3.2,locked:false}];
 const fixture:Fixture={...createFixture('custom',1,1,'active'),id:'cl513',name:'cl513',x:1,y:1,width:.455,depth:.400,height:1.790,rotation:0,placementMode:'floor',assetPresetId:preset,shapeKey:'cleaning-locker-single-door-closed',manufacturer:'山崎産業',model:'CL513-000X-MB',fixtureTypeId:'cl513-type'};
 const near=()=>builtinAssetForPreset(preset,'near','0.1.1')!;
 const type=():FixtureTypeDefinition=>({id:'cl513-type',name:'CL513-000X-MB closed reference',width:.455,depth:.400,height:1.790,assetModelId:near().id,frontClearance:0,sideClearance:0,utilities:[]});
 const bad:Partial<Fixture>[]=[{assetPresetId:'other'},{shapeKey:'shelf-open'},{manufacturer:'other'},{model:'spoof'},{kind:'chair'},{width:.456},{depth:.401},{height:1.7905},{placementMode:undefined},{placementMode:'surface'},{hostWallId:'fake'},{supportFixtureId:'fake'},{phase:'demolish'},{levelId:'other'}];
 it('strict floor native admission, opaque authored measurement envelope',()=>{
  expect(fastBuiltinFixtureImportRequests([fixture],[type()],[near()],'active')[0]?.asset?.storageKey).toBe(builtinAssetForPreset(preset,'far','0.1.1')?.storageKey);
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...fixture,...patch}],[type()],[near()],'active')).toEqual([]);
  const batch=createFastFixtureBatch([fixture],project),mesh=batch.getObjectByName('Fixture_FastBatch_Bodies') as THREE.InstancedMesh;
  expect(mesh.count).toBe(1);disposeTree(batch);
 });
 it('authenticates Near/Far exact four opaque nonemissive fast roles, exact half-mm metadata and static closed; retained identity guard',async()=>{
  for(const [lod,tri,bytes,sha]of [['near',892,48036,'ae9f095ddcb5f370b7914b3286aa6a4af7e21f8d3ef969623e1246bc7c4fc42d'],['far',380,23212,'9b864fdb74e23256c849fd096e253bbbeed1f5c601f0b557dd1bc1fb3c48adb0']]as const){
   const asset=builtinAssetForPreset(preset,lod,'0.1.1')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer();expect(buf.byteLength).toBe(bytes);expect((await authenticateVerifiedNativeAsset(buf))?.sha256).toBe(sha);
   const source=await parseImportedGltfBuffer(buf);
   for(const patch of bad){const changed={...fixture,...patch};expect(()=>createImportedFixtureRoot(source,changed,type(),asset,project,levels,[changed],[])).toThrow('CL513-000X-MB');}
   const imported=createImportedFixtureRoot(source,fixture,type(),asset,project,levels,[fixture],[]);
   expect(imported.userData).toMatchObject({importedAssetDoorState:'closed-static-reference',importedAssetReferenceDoorCount:1,importedAssetReferenceHingeCount:3,importedAssetReferenceHingeSide:'right-native-front',importedAssetReferenceLouverCueCount:12,importedAssetLouverStatus:'decorative-opaque-backed-reference',importedAssetGripStatus:'illustrative-recess-unverified',importedAssetInteriorStatus:'not-modeled',importedAssetToolStatus:'not-modeled',importedAssetOperationStatus:'not-modeled',importedAssetAntiTipStatus:'unverified',importedAssetSupportLoadStatus:'unverified',importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetWorldBaseElevationMm:4000.5,importedAssetSourceBoundsMm:{minX:-227.5,minY:0,minZ:-200,maxX:227.5,maxY:1790,maxZ:200},importedAssetUniformScaleMicrounits:1000000,importedAssetRenderedTriangleCount:tri,importedAssetFittedSizeMm:{width:455,depth:400,height:1790}});
   const world=new THREE.Box3().setFromObject(imported);expect(world.min.y).toBeCloseTo(4.0005,6);expect(world.max.y).toBeCloseTo(5.7905,6);
   const meshes:THREE.Mesh[]=[];imported.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(4);
   for(const m of meshes){expect((m.material as THREE.MeshStandardMaterial).transparent).toBe(false);expect((m.material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);expect(m.geometry.getAttribute('color')).toBeUndefined();}
   if(lod==='far'){
    const mat=meshes[0].material as THREE.MeshStandardMaterial;mat.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(imported)).toThrow('CL513 exact opaque');mat.emissive.setRGB(0,0,0);
    prepareFastBuiltinPreview(imported);expect(imported.userData).toMatchObject({fastBuiltinDraws:4,fastBuiltinRenderTriangles:380,fastBuiltinTransparentMeshes:0});
    for(const m of meshes){expect(m.material).toBeInstanceOf(THREE.MeshLambertMaterial);expect((m.material as THREE.MeshLambertMaterial).emissive.getHex()).toBe(0);}
   }else{
    const modelRoot=new THREE.Group(),level=levelRoot('active',4.0005),proxy=new THREE.Group();proxy.name='Fixture_Proxy_cl513';proxy.userData={selectableType:'fixture',selectableId:fixture.id};proxy.add(new THREE.Mesh(new THREE.BoxGeometry(.455,1.790,.400),new THREE.MeshBasicMaterial()));level.add(proxy);modelRoot.add(level,imported);
    const moved={...fixture,x:1.5,rotation:30};const raised=[{...levels[0],elevation:4.1235}];expect(updateRetainedFixtureTransforms(modelRoot,[moved],project,raised,[])).toBe(true);expect(imported.userData.importedAssetDoorState).toBe('closed-static-reference');expect(imported.userData.importedAssetWorldBaseElevationMm).toBe(4123.5);expect(imported.userData.importedAssetSourceBoundsMm).toMatchObject({minX:-227.5,maxX:227.5});
    for(const patch of [{depth:.401},{model:'spoof'},{placementMode:'surface' as const},{supportFixtureId:'fake'}])expect(updateRetainedFixtureTransforms(modelRoot,[{...moved,...patch}],project,levels,[])).toBe(false);
    modelRoot.remove(imported);disposeTree(modelRoot);
   }
   disposeTree(imported);disposeTree(source);
  }
 });
 it('invalid dedicated authored envelope is static nonemissive box; generic cabinet not migrated',()=>{
  for(const patch of [{depth:.401},{height:1.791},{model:'spoof'},{assetPresetId:'other'}]){
   const value={...fixture,...patch},model=new THREE.Group(),helper=new THREE.Group();buildStackedStoreModel(model,helper,project,levels,'active',[],[value],[],[],[],[],DEFAULT_MATERIALS,{...DEFAULT_VIEW_SETTINGS,showShadows:false},'detailed',1,()=>new THREE.MeshStandardMaterial({color:'#ffffff'}));
   const check=(root:THREE.Group)=>{const node=root.getObjectByName('Fixture_cl513')!;expect(node).toBeTruthy();expect(node.userData.selectableId).toBe(value.id);const meshes:THREE.Mesh[]=[];node.traverse(o=>{expect(o).not.toBeInstanceOf(THREE.Light);if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(1);expect((meshes[0].material as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0);const size=new THREE.Box3().setFromObject(node).getSize(new THREE.Vector3());expect(size.x).toBeCloseTo(value.width,6);expect(size.y).toBeCloseTo(value.height!,6);expect(size.z).toBeCloseTo(value.depth,6);};check(model);const staged=createGlbExportStaging(model,createLevelPresentationState());check(staged.root);staged.dispose();disposeTree(model);disposeTree(helper);
  }
  const old:Fixture={...fixture,assetPresetId:'other',shapeKey:'cabinet-solid'};expect(fastBuiltinFixtureImportRequests([old],[type()],[near()],'active')).toHaveLength(0);
 });
});

describe('KZ dual net exact height-SKU authenticity',()=>{
 const pk=['storeexpress-61-651-3-1-black-net-double','storeexpress-61-651-3-4-black-net-double'] as const;
 const project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}],context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
 it('authenticates each SKU Near/Far and rejects height, linked SKU, support and host mismatch',async()=>{
  for(const [i,id] of pk.entries()){
   const h=i===0?1.2:1.65,near=builtinAssetForPreset(id,'near','0.1.0')!,other=builtinAssetForPreset(pk[1-i],'near','0.1.0')!;
   const f:Fixture={...createFixture('shelf',2,2,'active'),id:'kz'+i,name:id,x:2,y:2,width:.926,depth:.876,height:h,rotation:37.125,placementMode:'floor',assetPresetId:id,shapeKey:'gondola-double-net-empty-static',manufacturer:'ストア・エキスプレス',model:i===0?'61-651-3-1':'61-651-3-4',fixtureTypeId:'kz-type'+i};
   const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name:id,width:.926,depth:.876,height:h,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
   expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far','0.1.0')!.storageKey);
   expect(fastBuiltinFixtureImportRequests([f],[{...type,assetModelId:other.id}],[other],'active',context)).toHaveLength(0);
   const bad:Partial<Fixture>[]=[{height:i===0?1.65:1.2},{assetPresetId:pk[1-i]},{width:.9265},{depth:.8755},{model:'wrong'},{hostWallId:'x'},{supportFixtureId:'x'},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{levelId:'unknown'}];
   for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context)).toHaveLength(0);
   for(const lod of ['near','far'] as const){const asset=builtinAssetForPreset(id,lod,'0.1.0')!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),source=await parseImportedGltfBuffer(buf);
    expect((await authenticateVerifiedNativeAsset(buf))?.presetId).toBe(id);
    for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[])).toThrow('KZ');
    const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
    expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:926,depth:876,height:h*1000},importedAssetReferenceStageDepthMm:400,importedAssetStageCount:2,importedAssetSupportSurfaceStatus:'excluded-reference-only'});
    const all:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)all.push(o);});expect(all).toHaveLength(3);
    if(lod==='far'){prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:3,fastBuiltinRenderTriangles:i===0?344:380});}
    disposeTree(model);disposeTree(source);
   }
  }
 });
});

describe('strict P0 RTS90/HRF120 refrigeration exact native',()=>{
 const specs=[{ id:'hoshizaki-rts90std-front459',revision:'0.1.2',name:'RTS-90STD',kind:'fridge',shape:'showcase-sliding-glass-left-unit-closed',width:.9,depth:.459,height:.8,nominal:450,triangles:418,draws:6,glass:2 },
 { id:'hoshizaki-hrf120bt3-handle683',revision:'0.1.1',name:'HRF-120BT3',kind:'freezer',shape:'fridge-four-door-split-freezer-closed',width:1.2,depth:.683,height:1.91,nominal:650,triangles:416,draws:5,glass:0 }] as const;
 const project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}],context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
 for(const spec of specs)it(spec.name+' exact native and rejects altered or cross-SKU assignments',async()=>{
  const {id,name,kind,shape,width,depth,height,revision}=spec;
  const near=builtinAssetForPreset(id,'near',revision)!;
  const f:Fixture={...createFixture(kind,2,2,'active'),id:'refrig',name,x:2,y:2,width,depth,height,rotation:37.125,placementMode:'floor',assetPresetId:id,shapeKey:shape,manufacturer:'ホシザキ',model:name,fixtureTypeId:'refrig-type'};
  const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name,width,depth,height,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far',revision)!.storageKey);
  const other=builtinAssetForPreset(specs.find(s=>s.id!==id)!.id,'near')!;
  expect(fastBuiltinFixtureImportRequests([f],[{...type,assetModelId:other.id}],[other],'active',context)).toHaveLength(0);
  const bad:Partial<Fixture>[]=[{width:width+.0001},{depth:spec.nominal/1000},{height:height-.0001},{kind:'custom'},{model:'wrong'},{manufacturer:'wrong'},{assetPresetId:other.id},{shapeKey:'rectangular' as Fixture['shapeKey']},{hostWallId:'x'},{supportFixtureId:'x'},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{levelId:'unknown'}];
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context)).toHaveLength(0);
  for(const lod of ['near','far'] as const){
   const asset=builtinAssetForPreset(id,lod,revision)!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),source=await parseImportedGltfBuffer(buf);
   expect((await authenticateVerifiedNativeAsset(buf))?.presetId).toBe(id);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[])).toThrow('RTS90/HRF120');
   const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
   expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:width*1000,depth:depth*1000,height:height*1000},importedAssetReferenceBodyDepthMm:spec.nominal,importedAssetSupportSurfaceStatus:'excluded-reference-only'});
   const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(spec.glass?4:5);
   const panes=meshes.filter(m=>(m.material as THREE.MeshStandardMaterial).transparent);expect(panes).toHaveLength(spec.glass);
   for(const m of panes)expect((m.material as THREE.MeshStandardMaterial).opacity).toBeCloseTo(.1,6);
   if(lod==='far'){
    const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('RTS90/HRF120 exact material');m.emissive.setRGB(0,0,0);
    prepareFastBuiltinPreview(model);
    expect(model.userData).toMatchObject({fastBuiltinDraws:spec.draws,fastBuiltinRenderTriangles:spec.triangles,fastBuiltinTransparentMeshes:spec.glass});
    if(spec.glass){expect(new Set(panes.map(p=>p.geometry)).size).toBe(2);for(const pane of panes){expect((pane.material as THREE.MeshStandardMaterial).opacity).toBeCloseTo(.1,6);expect((pane.material as THREE.MeshStandardMaterial).depthWrite).toBe(false);}const body=meshes.find(m=>m.userData.assetRole==='body')!;expect((body.material as THREE.MeshLambertMaterial).vertexColors).toBe(true);}
   }
   disposeTree(model);disposeTree(source);
  }
 });
});

describe('bounded interior focus visual ray choice',()=>{
 const project={...createDefaultProject('cafe'),frontage:8,depth:11,ceilingHeight:2.6,footprint:undefined};
 const levels:Level[]=[{id:'active',name:'Ground',elevation:0,height:2.6,locked:false}];
 const cold={...createFixture('fridge',6.45,.25,'active'),id:'rts',name:'RTS',x:6.45,y:.25,width:.9,depth:.459,height:.8,rotation:180,placementMode:'floor' as const};
 const selected={...createFixture('freezer',.25,.25,'active'),id:'hrf',name:'HRF',x:.25,y:.25,width:1.2,depth:.683,height:1.91,rotation:180,placementMode:'floor' as const};
 function block(w:number,h:number,d:number,x:number,y:number,z:number,root:THREE.Group){
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({side:THREE.DoubleSide}));m.position.set(x,y,z);root.add(m);return m;
 }
 it('uses an interior alternate for cold near side wall and tall refrigerator, retains geometry and shell visibility',()=>{
  const root=new THREE.Group(),right=block(.12,2.6,11,3.94,1.3,0,root),north=block(8,2.6,.12,0,1.3,-5.44,root);
  right.userData.shellCutaway=true;north.userData.shellCutaway=true;right.visible=false; // current cutaway must remain unchanged
  const before=JSON.stringify([cold,selected]);const pose=new THREE.PerspectiveCamera(42,1.05,.08,520);
  for(const f of [cold,selected]){
   const bounds=measuredFixtureFocusBounds(f,project,levels,[cold,selected],[])!;
   const choice=chooseInteriorFixtureFocus(pose,project,'iso',bounds,f,levels,[cold,selected],[],[],[],root);
   expect(choice.status).toBe('interior-alternate');expect(choice.clearRays).toBe(9);expect(choice.baselineInterior).toBe(false);
   expect(choice.camera!.position.x).toBeLessThan(3.88);expect(choice.camera!.position.y).toBeLessThan(2.48);
   expect(inspectCameraBoundsFraming(choice.camera!,bounds).safeContainsBounds).toBe(true);
  }
  expect(pose.position.toArray()).toEqual([0,0,0]);expect(JSON.stringify([cold,selected])).toBe(before);expect(right.visible).toBe(false);expect(north.visible).toBe(true);
  disposeTree(root);
 });
 it('retains existing interior unoccluded fit exactly and holds original view if every candidate blocked',()=>{
  const f={...cold,x:3.5,y:4.9},bounds=measuredFixtureFocusBounds(f,project,levels,[f],[])!;
  const camera=new THREE.PerspectiveCamera(42,1.5,.08,520),root=new THREE.Group();
  const baseline=camera.clone(),expected=fitCameraForBounds(baseline,project,'iso',bounds);
  const choice=chooseInteriorFixtureFocus(camera,project,'iso',bounds,f,levels,[f],[],[],[],root);
  expect(choice.status).toBe('baseline-interior');expect(choice.camera!.position.toArray()).toEqual(baseline.position.toArray());expect(choice.fit!.target.toArray()).toEqual(expected.target.toArray());
  // A complete opaque enclosure outside the selected hull, but not a hidden/cutaway change.
  block(2.4,2.4,.08,0,1.2,.8,root);block(2.4,2.4,.08,0,1.2,-.8,root);
  block(.08,2.4,1.6,1.2,1.2,0,root);block(.08,2.4,1.6,-1.2,1.2,0,root);
  const held=chooseInteriorFixtureFocus(camera,project,'iso',bounds,f,levels,[f],[],[],[],root);
  expect(held.status).toBe('held-occluded');expect(held.camera).toBeNull();expect(held.fit).toBeNull();expect(camera.position.toArray()).toEqual([0,0,0]);
  expect(root.children.every(o=>o.visible)).toBe(true);disposeTree(root);
 });
});

describe('explicit authored-front focus visibility (bounded, no alternate)',()=>{
 const project={...createDefaultProject('cafe'),frontage:8,depth:12,ceilingHeight:2.8,footprint:undefined};
 const levels:Level[]=[{id:'active',name:'Ground',elevation:0,height:2.8,locked:false}];
 const f={...createFixture('counter',.35,5.2,'active'),id:'checkout1',name:'Checkout',x:.35,y:5.2,width:1.2,depth:.6,height:.91,rotation:0,placementMode:'floor' as const};
 const target=(root:THREE.Group,fixture=f)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(fixture.width,fixture.height,fixture.depth),new THREE.MeshStandardMaterial({side:THREE.DoubleSide}));mesh.position.set(fixture.x+fixture.width/2-project.frontage/2,fixture.height/2,fixture.y+fixture.depth/2-project.depth/2);mesh.rotation.y=-fixture.rotation*Math.PI/180;mesh.userData={selectableId:fixture.id,selectableType:'fixture'};root.add(mesh);return mesh;};
 const cam=()=>new THREE.PerspectiveCamera(42,1.05,.08,520);
 const audit=(camera:THREE.PerspectiveCamera,root:THREE.Group,fixture=f,fixtures:Fixture[]=[fixture])=>chooseInteriorFixtureFocus(camera,project,'front',measuredFixtureFocusBounds(fixture,project,levels,fixtures,[])!,fixture,levels,fixtures,[],[],[],root,true);
 it('fits precisely the previous authored-front pose only when all nine front-plane probes clear',()=>{
  const root=new THREE.Group(),fixture={...f,x:3.4,y:6,rotation:37.125},t=target(root,fixture),camera=cam();const expected=camera.clone();const bounds=measuredFixtureFocusBounds(fixture,project,levels,[fixture],[])!;const expectedFit=fitCameraForBounds(expected,project,'front',bounds,undefined,fixtureFrontFocusDirection(fixture.rotation));
  const choice=audit(camera,root,fixture);expect(choice.status).toBe('front-visible');expect(choice.tested).toBe(1);expect(choice.clearRays).toBe(9);expect(choice.camera!.position.toArray()).toEqual(expected.position.toArray());expect(choice.fit!.target.toArray()).toEqual(expectedFit.target.toArray());expect(camera.position.toArray()).toEqual([0,0,0]);expect(t.visible).toBe(true);disposeTree(root);
 });
 it('does not move or try an oblique alternative when a bakery-style cart obstructs the authored front',()=>{
  const root=new THREE.Group(),t=target(root),cart={...createFixture('custom',.95,2.85,'active'),id:'cart2',x:.95,y:2.85,width:.495,depth:.62,height:1.705,rotation:0,placementMode:'floor' as const},b=target(root,cart),camera=cam();const before=JSON.stringify([f,cart]);
  const choice=audit(camera,root,f,[f,cart]);expect(choice.status).toBe('front-occluded');expect(choice.tested).toBe(1);expect(choice.clearRays).toBeLessThan(9);expect(choice.camera).toBeNull();expect(choice.fit).toBeNull();expect(camera.position.toArray()).toEqual([0,0,0]);expect([t.visible,b.visible]).toEqual([true,true]);expect((b.material as THREE.Material).opacity).toBe(1);expect(JSON.stringify([f,cart])).toBe(before);disposeTree(root);
 });
 it('is explicitly unchecked when the actual selected mesh is not present or the bounded mesh cap is exceeded',()=>{
  const root=new THREE.Group(),camera=cam();expect(audit(camera,root).status).toBe('front-unchecked');expect(audit(camera,root).frontUncheckedReason).toBe('selected-mesh-not-ready');const t=target(root);t.visible=false;expect(audit(camera,root).status).toBe('front-unchecked');t.visible=true;
  const g=new THREE.BoxGeometry(.01,.01,.01),mat=new THREE.MeshStandardMaterial();for(let i=0;i<1801;i++)root.add(new THREE.Mesh(g,mat));const ch=audit(camera,root);expect(ch.status).toBe('front-unchecked');expect(ch.frontUncheckedReason).toBe('bounded-mesh-cap');expect(ch.tested).toBe(0);expect(ch.camera).toBeNull();disposeTree(root);
 });
 it('conservatively checks a faded physical shell without changing its cutaway state',()=>{
  const root=new THREE.Group(),fixture={...f,x:3.4,y:6},t=target(root,fixture),camera=cam();const wall=new THREE.Mesh(new THREE.BoxGeometry(3,2,.1),new THREE.MeshStandardMaterial({colorWrite:true,opacity:0,transparent:true,side:THREE.DoubleSide}));wall.position.set(0,1,-1);wall.userData.shellCutaway=true;wall.material.userData.cutawayBaseOpacity=1;wall.visible=false;root.add(wall);const before=wall.material.opacity;const ch=audit(camera,root,fixture);expect(ch.status).toBe('front-occluded');expect(ch.camera).toBeNull();expect(wall.visible).toBe(false);expect(wall.material.opacity).toBe(before);expect(t.visible).toBe(true);disposeTree(root);
 });
});

describe('P0 BW width variant exact native offline',()=>{
 const specs=[{id:'maruzen-bw096-bg950',name:'BW-096',width:.9,pitch:834},{id:'maruzen-bw156-bg950',name:'BW-156',width:1.5,pitch:1434}] as const;
 const project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}],context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
 for(const spec of specs)it(spec.name+' exact Near/Far and rejects wrong SKU, dimension, supported/hosted/phase placements',async()=>{
  const {id,name,width}=spec,depth=0.6,height=0.95,revision='0.1.0';
  const near=builtinAssetForPreset(id,'near',revision)!;
  const f:Fixture={...createFixture('counter',2,2,'active'),id:'p0',name,x:2,y:2,width,depth,height,rotation:37.125,placementMode:'floor',assetPresetId:id,shapeKey:'worktable-backguard-shelf-open-width-variant',manufacturer:'マルゼン',model:name,fixtureTypeId:'p0-type'};
  const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name,width,depth,height,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far',revision)!.storageKey);
  for(const otherId of ['maruzen-bw126-bg950',...specs.filter(s=>s.id!==id).map(s=>s.id)]){
    const other=builtinAssetForPreset(otherId,'near')!;
    expect(fastBuiltinFixtureImportRequests([f],[{...type,assetModelId:other.id}],[other],'active',context)).toHaveLength(0);
  }
  const bad:Partial<Fixture>[]=[{width:width+.0001},{height:height+.0001},{depth:depth+.0001},{height:.8},{assetPresetId:'maruzen-bw126-bg950'},{shapeKey:'worktable-backguard-shelf-open'},{kind:'chair'},{manufacturer:'wrong'},{model:'wrong'},{supportFixtureId:'other'},{hostWallId:'x'},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{levelId:'unknown'}];
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context)).toHaveLength(0);
  for(const lod of ['near','far'] as const){
   const asset=builtinAssetForPreset(id,lod,revision)!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),source=await parseImportedGltfBuffer(buf);
   expect((await authenticateVerifiedNativeAsset(buf))?.presetId).toBe(id);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[])).toThrow('BW width variant');
   const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
   expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:width*1000,depth:depth*1000,height:height*1000},importedAssetReferenceWorktopHeightMm:800,importedAssetReferenceNominalDeckDepthMm:540,importedAssetReferenceModeledFlatDeckDepthMm:530,importedAssetReferenceLegPitchMm:{width:spec.pitch,depth:495},importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified'});
   const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(2);
   expect(meshes.every(m=>!(m.material as THREE.MeshStandardMaterial).transparent)).toBe(true);
   if(lod==='far'){
    const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow();m.emissive.setRGB(0,0,0);
    prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:2,fastBuiltinRenderTriangles:248,fastBuiltinTransparentMeshes:0});
    expect(meshes.every(m=>m.material instanceof THREE.MeshLambertMaterial&&(m.material as THREE.MeshLambertMaterial).emissive.getHex()===0)).toBe(true);
   }
   disposeTree(model);disposeTree(source);
  }
 });
});

describe('P0 RT150 MNCJ exact native offline',()=>{
 const specs=[{id:'hoshizaki-rt150mncj-handle626',name:'RT-150MNCJ',width:1.5,pitch:1120}] as const;
 const project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}],context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
 for(const spec of specs)it(spec.name+' exact Near/Far and rejects wrong SKU, dimension, supported/hosted/phase placements',async()=>{
  const {id,name,width}=spec,depth=0.626,height=0.8,revision='0.1.1';
  const near=builtinAssetForPreset(id,'near',revision)!;
  const f:Fixture={...createFixture('fridge',2,2,'active'),id:'p0',name,x:2,y:2,width,depth,height,rotation:37.125,placementMode:'floor',assetPresetId:id,shapeKey:'coldtable-double-right-doors-left-unit-closed',manufacturer:'ホシザキ',model:name,fixtureTypeId:'p0-type'};
  const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name,width,depth,height,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far',revision)!.storageKey);
  for(const otherId of ['hoshizaki-rt120mncgml',...specs.filter(s=>s.id!==id).map(s=>s.id)]){
    const other=builtinAssetForPreset(otherId,'near')!;
    expect(fastBuiltinFixtureImportRequests([f],[{...type,assetModelId:other.id}],[other],'active',context)).toHaveLength(0);
  }
  const bad:Partial<Fixture>[]=[{width:width+.0001},{height:height+.0001},{depth:depth+.0001},{depth:.6},{assetPresetId:'hoshizaki-rt120mncgml'},{shapeKey:'cold-worktable-closed' as Fixture['shapeKey']},{kind:'chair'},{manufacturer:'wrong'},{model:'wrong'},{supportFixtureId:'other'},{hostWallId:'x'},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{levelId:'unknown'}];
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context)).toHaveLength(0);
  for(const lod of ['near','far'] as const){
   const asset=builtinAssetForPreset(id,lod,revision)!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),source=await parseImportedGltfBuffer(buf);
   expect((await authenticateVerifiedNativeAsset(buf))?.presetId).toBe(id);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[])).toThrow('RT150 MNCJ');
   const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
   expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:width*1000,depth:depth*1000,height:height*1000},importedAssetReferenceWorktopHeightMm:800,importedAssetReferenceBodyDepthMm:600,importedAssetReferenceHandleProjectionMm:26,importedAssetReferenceDoorCount:2,importedAssetReferenceCenterMullionPresent:true,importedAssetReferenceLegPitchMm:{width:spec.pitch,depth:423},importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified'});
   const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(5);
   expect(meshes.every(m=>!(m.material as THREE.MeshStandardMaterial).transparent)).toBe(true);
   if(lod==='far'){
    const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow();m.emissive.setRGB(0,0,0);
    prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:5,fastBuiltinRenderTriangles:496,fastBuiltinTransparentMeshes:0});
    expect(meshes.every(m=>m.material instanceof THREE.MeshLambertMaterial&&(m.material as THREE.MeshLambertMaterial).emissive.getHex()===0)).toBe(true);
   }
   disposeTree(model);disposeTree(source);
  }
 });
});

describe('P0 checkout flat and MBKH4E strict native offline',()=>{
 const specs=[{id:'storeexpress-61-838-6-1-black-flat-open-h910-reference',name:'61-838-6-1',maker:'ストア・エキスプレス',kind:'counter',shape:'checkout-flat-open-storage-reference',width:1.2,depth:.6,height:.91,triangles:392,draws:5,glass:0,old:'storeexpress-61-809-53-2-white'},
 {id:'maruzen-mbkh4e-handle680-closed',name:'MBKH-4E',maker:'マルゼン',kind:'custom',shape:'proofer-ten-rail-closed-reference',width:.77,depth:.68,height:1,triangles:476,draws:6,glass:1,old:'maruzen-bds156'}] as const;
 const project=createDefaultProject('retail'),levels:Level[]=[{id:'active',name:'Upper',elevation:4,height:3.2,locked:false}],context={walls:[],levels,ceilings:[],defaultStoreyHeight:3.2};
 for(const spec of specs)it(spec.name+' exact model, rejects wrong nominal/host/cross SKU, keeps exact transparent draw count',async()=>{
  const {id,name,maker,kind,shape,width,depth,height}=spec,revision='0.1.2';
  const near=builtinAssetForPreset(id,'near',revision)!;
  const f:Fixture={...createFixture(kind,2,2,'active'),id:'p0',name,x:2,y:2,width,depth,height,rotation:37.125,placementMode:'floor',assetPresetId:id,shapeKey:shape,manufacturer:maker,model:name,fixtureTypeId:'p0-type'};
  const type:FixtureTypeDefinition={id:f.fixtureTypeId!,name,width,depth,height,assetModelId:near.id,frontClearance:0,sideClearance:0,utilities:[]};
  expect(fastBuiltinFixtureImportRequests([f],[type],[near],'active',context)[0]?.asset?.storageKey).toBe(builtinAssetForPreset(id,'far',revision)!.storageKey);
  for(const otherId of [spec.old,...specs.filter(s=>s.id!==id).map(s=>s.id)]){
    const other=builtinAssetForPreset(otherId,'near')!;
    expect(fastBuiltinFixtureImportRequests([f],[{...type,assetModelId:other.id}],[other],'active',context)).toHaveLength(0);
  }
  // Shape-only spoof retaining a valid old SKU/old asset link must be refused before staging.
  const legacy=builtinAssetForPreset(spec.old,'near')!;
  const spoof:Fixture={...f,assetPresetId:spec.old,model:spec.glass?'BDS-156':'61-809-53-2',width:spec.glass?1.5:.9,depth:spec.glass ? .6 : .45,height:spec.glass?1.8:.92};
  expect(fastBuiltinFixtureImportRequests([spoof],[{...type,assetModelId:legacy.id,width:spoof.width,depth:spoof.depth,height:spoof.height!}],[legacy],'active',context)).toHaveLength(0);
  const bad:Partial<Fixture>[]=[{width:width+.0001},{height:height+.0001},{depth:depth+.0001},spec.glass?{depth:.645}:{height:.9},{assetPresetId:spec.old},{shapeKey:'rectangular' as Fixture['shapeKey']},{kind:'chair'},{manufacturer:'wrong'},{model:'wrong'},{supportFixtureId:'other'},{hostWallId:'x'},{wallMountBaseElevation:0},{phase:'demolish'},{placementMode:'wall'},{levelId:'unknown'}];
  for(const patch of bad)expect(fastBuiltinFixtureImportRequests([{...f,...patch}],[type],[near],'active',context)).toHaveLength(0);
  for(const lod of ['near','far'] as const){
   const asset=builtinAssetForPreset(id,lod,revision)!,buf=await(await getBuiltinAssetBlob(asset.storageKey))!.arrayBuffer(),source=await parseImportedGltfBuffer(buf);
   expect((await authenticateVerifiedNativeAsset(buf))?.presetId).toBe(id);
   for(const patch of bad)expect(()=>createImportedFixtureRoot(source,{...f,...patch},type,asset,project,levels,[{...f,...patch}],[])).toThrow('CheckoutFlat/MBKH4E');
   const model=createImportedFixtureRoot(source,f,type,asset,project,levels,[f],[]);
   expect(model.userData).toMatchObject({importedAssetUniformScaleMicrounits:1000000,importedAssetFittedSizeMm:{width:width*1000,depth:depth*1000,height:height*1000},importedAssetSupportSurfaceStatus:'excluded-reference-only',importedAssetSupportLoadStatus:'unverified'});
   if(spec.glass)expect(model.userData).toMatchObject({importedAssetReferenceBodyDepthMm:645,importedAssetReferenceHandleProjectionMm:35,importedAssetReferenceRailPairCount:10,importedAssetReferenceCombinationStatus:'source-reference-only-no-support-or-installation-admission'});
   else expect(model.userData).toMatchObject({importedAssetReferenceNominalBodyEnvelopeMm:{width:1200,depth:600,height:900},importedAssetReferenceDrawingEnvelopeMm:{width:1200,depth:600,height:910},importedAssetReferenceHeightDifferenceMm:10,importedAssetReferenceHeightDifferenceCauseStatus:'unverified'});
   const meshes:THREE.Mesh[]=[];model.traverse(o=>{if(o instanceof THREE.Mesh)meshes.push(o);});expect(meshes).toHaveLength(5);
   const panes=meshes.filter(m=>(m.material as THREE.MeshStandardMaterial).transparent);expect(panes).toHaveLength(spec.glass);
   for(const pane of panes){const mat=pane.material as THREE.MeshStandardMaterial;expect(mat.opacity).toBeCloseTo(.14,6);expect(mat.side).toBe(THREE.DoubleSide);expect(mat.depthWrite).toBe(false);expect(mat.forceSinglePass).toBe(false);}
   if(lod==='far'){
    const m=meshes[0].material as THREE.MeshStandardMaterial;m.emissive.setRGB(.1,.1,.1);expect(()=>prepareFastBuiltinPreview(model)).toThrow('CheckoutFlat/MBKH4E exact material');m.emissive.setRGB(0,0,0);
    if(spec.glass){const mat=panes[0].material as THREE.MeshStandardMaterial;mat.opacity=.20;expect(()=>prepareFastBuiltinPreview(model)).toThrow('CheckoutFlat/MBKH4E exact material');mat.opacity=.14;}
    prepareFastBuiltinPreview(model);expect(model.userData).toMatchObject({fastBuiltinDraws:spec.draws,fastBuiltinRenderTriangles:spec.triangles,fastBuiltinTransparentMeshes:spec.glass});
    expect(meshes.filter(m=>!panes.includes(m)).every(m=>m.material instanceof THREE.MeshLambertMaterial&&(m.material as THREE.MeshLambertMaterial).emissive.getHex()===0)).toBe(true);
    for(const pane of panes){const mat=pane.material as THREE.MeshStandardMaterial;expect(mat.opacity).toBeCloseTo(.14,6);expect(mat.depthWrite).toBe(false);expect(mat.forceSinglePass).toBe(false);}
   }
   disposeTree(model);disposeTree(source);
  }
 });
});


describe('rectangular storefront authored entrance authority (fictional actual GLB regression)', () => {
  const project = { ...createDefaultProject('cafe'), frontage: 9, depth: 11.5, ceilingHeight: 2.8 };
  const level: Level = { id: 'active', name: 'Ground', elevation: 0, height: 2.8, locked: false };
  const zone = exteriorZone3D('source-entry-zone', 'entrance', 4.25, 10.5, 1.6, 1.0);
  const wall: Wall = {
    ...createWall(project, { x: 0, y: 11.5 }, { x: 9, y: 11.5 }, level.id),
    id: 'source-front-wall', thickness: 0.16, height: 2.8,
  };
  const door: Opening = {
    ...createOpening(wall, 'door'), id: 'source-entry-door', offset: 5.05,
    width: 1.6, height: 2.1, sillHeight: 0, operation: 'sliding', leafCount: 2,
  };
  const window: Opening = {
    ...createOpening(wall, 'window'), id: 'source-front-window', offset: 2,
    width: 2.8, height: 1.65, sillHeight: 0.65, operation: 'fixed', leafCount: undefined,
  };
  function build(renderLod: 'fast' | 'detailed', authored: boolean, showOpenings = true) {
    const root = new THREE.Group();
    const helpers = new THREE.Group();
    const settings: ViewSettings = {
      ...DEFAULT_VIEW_SETTINGS,
      layers: { ...DEFAULT_VIEW_SETTINGS.layers, walls: true, openings: showOpenings, fixtures: false, ceilings: false },
      sectionBox: { ...DEFAULT_VIEW_SETTINGS.sectionBox },
    };
    const walls = authored ? [wall] : [];
    const openings = authored ? [door, window] : [];
    const before = JSON.stringify({ project, zone, walls, openings, settings });
    buildStackedStoreModel(root, helpers, project, [level], level.id, [zone], [], [], walls, openings, [],
      DEFAULT_MATERIALS, settings, renderLod, 1, () => new THREE.MeshStandardMaterial({ color: '#fff' }));
    root.updateMatrixWorld(true);
    expect(JSON.stringify({ project, zone, walls, openings, settings })).toBe(before);
    return { root, helpers, plans: deriveExteriorOpeningPlans2D({ project, zones: [zone], walls, openings, levelId: level.id }) };
  }
  it.each(['fast', 'detailed'] as const)('uses one exact authored 1600x2100 portal in %s; no legacy duplicate or 2300 metadata', (lod) => {
    const { root, helpers, plans } = build(lod, true);
    try {
      expect(plans.find(plan => plan.zoneId === zone.id && plan.role === 'entrance')).toMatchObject({
        source: 'authored', opening: { id: door.id, height: 2.1, width: 1.6 }, wall: { id: wall.id },
      });
      expect(root.getObjectByName('Entrance_Header')).toBeUndefined();
      expect(root.getObjectByName('Storefront_GlazedEntry')).toBeUndefined();
      const entries: THREE.Object3D[] = [];
      root.traverse(node => {
        if (node.userData.exteriorOpeningPlan === true && node.userData.sourceOpeningId === door.id) entries.push(node);
      });
      expect(entries).toHaveLength(1);
      expect(entries[0].userData).toMatchObject({
        exteriorOpeningSource: 'authored', sourceWallId: wall.id, openingWidthMm: 1600,
        openingHeightMm: 2100, openingOperation: 'sliding', openingLeafCount: 2,
      });
      expect(entries[0].name.startsWith('Exterior_Opening_')).toBe(true);
      const box = new THREE.Box3().setFromObject(entries[0]);
      expect(box.min.y).toBeCloseTo(0, 5);
      expect(box.max.y).toBeCloseTo(2.1, 5);
      expect(box.max.x - box.min.x).toBeCloseTo(1.6, 5);
      const leaves: THREE.Object3D[] = [];
      entries[0].traverse(node => { if (node.userData.openingDoorLeaf === true) leaves.push(node); });
      expect(leaves).toHaveLength(2);
      const windows: THREE.Object3D[] = [];
      root.traverse(node => { if (node.userData.exteriorOpeningPlan === true && node.userData.sourceOpeningId === window.id) windows.push(node); });
      expect(windows).toHaveLength(1);
      expect(windows[0].userData).toMatchObject({ sourceWallId: wall.id, openingWidthMm: 2800, openingHeightMm: 1650 });
      const decorativeRoles: unknown[] = [];
      root.traverse(node => { if (node.userData.facadeRole) decorativeRoles.push(node.userData.facadeRole); });
      expect(decorativeRoles).toContain('entrance-canopy');
      expect(decorativeRoles).toContain('entrance-vertical-frame');
      expect(decorativeRoles).toContain('sign-band');
    } finally { disposeTree(root); disposeTree(helpers); }
  });
  it.each(['fast', 'detailed'] as const)('keeps existing derived rectangular entry in %s when no authored source', (lod) => {
    const { root, helpers, plans } = build(lod, false);
    try {
      expect(plans.find(plan => plan.zoneId === zone.id && plan.role === 'entrance')?.source).toBe('derived');
      expect(root.getObjectByName('Entrance_Header')).toBeInstanceOf(THREE.Mesh);
      const legacy = root.getObjectByName('Storefront_GlazedEntry');
      expect(legacy).toBeInstanceOf(THREE.Group);
      expect(legacy?.userData).toMatchObject({ exteriorOpeningSource: 'derived', openingWidthMm: 1600, openingHeightMm: 2300 });
      expect(new THREE.Box3().setFromObject(legacy!).max.y).toBeCloseTo(2.3, 5);
    } finally { disposeTree(root); disposeTree(helpers); }
  });
  it('does not resurrect a legacy doorway when authored opening layer is off', () => {
    const { root, helpers } = build('detailed', true, false);
    try {
      expect(root.getObjectByName('Entrance_Header')).toBeUndefined();
      expect(root.getObjectByName('Storefront_GlazedEntry')).toBeUndefined();
      const entries: THREE.Object3D[] = [];
      root.traverse(node => { if (node.userData.exteriorOpeningPlan === true && node.userData.sourceOpeningId === door.id) entries.push(node); });
      expect(entries).toHaveLength(0);
    } finally { disposeTree(root); disposeTree(helpers); }
  });
});
