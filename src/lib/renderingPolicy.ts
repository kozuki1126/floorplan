import type { ViewSettings } from '../types';

export type RenderingIntent = 'editing' | 'viewing';
/** App/header-friendly alias; values stay `editing` and `viewing`. */
export type InteractionMode = RenderingIntent;
export type RenderingLod = 'fast' | 'detailed';
export type PbrQuality = 'off' | 'essential' | 'full';
export type LocalLightingQuality = 'key-only' | 'full';
export type RenderingResourceImportance = 'essential' | 'enhancement';

export type RenderingResourceKind =
  | 'interaction-helper'
  | 'key-light'
  | 'pbr-map'
  | 'environment-map'
  | 'local-area-light'
  | 'contact-shadow'
  | 'decorative-geometry'
  | 'imported-model'
  | 'shadow-map'
  | 'high-resolution-shadow-map'
  | 'post-processing-buffer';

export type RenderingPolicyInput = Readonly<{
  intent: RenderingIntent;
  viewSettings: ViewSettings;
  fixtureCount: number;
  requestedLod?: RenderingLod;
  devicePixelRatio?: number;
  deviceMemoryGb?: number;
}>;

export type RenderingFeatures = Readonly<{
  pbr: PbrQuality;
  localLighting: LocalLightingQuality;
  environmentReflections: boolean;
  shellShadows: boolean;
  contactShadows: boolean;
  decorativeDetails: boolean;
  importedModels: boolean;
  highDpr: boolean;
}>;

export type RenderingBudgets = Readonly<{
  pbrTextureSize: 0 | 128 | 256;
  floorPbrTextureSize: 0 | 256 | 512;
  shadowMapSize: 0 | 1024 | 2048 | 4096;
  maxAreaLights: number;
  maxContactShadowInstances: number;
  maxDecorativeObjects: number;
  maxImportedModels: number;
  maxSingleEnhancementBytes: number;
}>;

export type RenderingPolicy = Readonly<{
  intent: RenderingIntent;
  renderLod: RenderingLod;
  visibleFixtureCount: number;
  pixelRatio: number;
  pixelRatioCap: number;
  effectiveViewSettings: ViewSettings;
  features: RenderingFeatures;
  budgets: RenderingBudgets;
  reasons: readonly RenderingPolicyReason[];
  signature: string;
}>;

export type RenderingPolicyReason =
  | 'editing-interactive-policy'
  | 'requested-fast-lod'
  | 'fixture-density-fast-lod'
  | 'fixtures-layer-hidden'
  | 'low-memory-cap'
  | 'saved-shadows-disabled'
  | 'progressive-detailed-core';

export type RenderingResourceRequest = Readonly<{
  kind: RenderingResourceKind;
  importance?: RenderingResourceImportance;
  ordinal?: number;
  estimatedBytes?: number;
}>;

export type RenderingResourceDecision = Readonly<{
  create: boolean;
  reason:
    | 'required-for-interaction'
    | 'within-policy'
    | 'feature-disabled'
    | 'quality-tier-excludes-enhancement'
    | 'count-budget-exhausted'
    | 'memory-budget-exceeded';
}>;

export const RENDERING_FIXTURE_THRESHOLDS = Object.freeze({
  highDprMaximum: 48,
  mediumDprMaximum: 96,
  detailedLodMaximum: 160,
  denseSceneMaximum: 320,
});

const MEBIBYTE = 1024 * 1024;

/** Adapter for the current ThreePreview readOnly contract. */
export function renderingIntentFromReadOnly(readOnly: boolean): RenderingIntent {
  return readOnly ? 'viewing' : 'editing';
}

/** Only explicitly presentation-oriented templates may add non-authored scene dressing. */
export function viewTemplateAllowsVisualizationStaging(template: ViewSettings['template']): boolean {
  return template === 'presentation' || template === 'walkthrough';
}

/**
 * Derives a transient viewport policy. Saved ViewSettings and all nested objects remain untouched;
 * callers can freely discard this result when switching modes without restoring user settings.
 */
export function deriveRenderingPolicy(input: RenderingPolicyInput): RenderingPolicy {
  const visibleFixtureCount = input.viewSettings.layers.fixtures ? nonNegativeInteger(input.fixtureCount) : 0;
  const requestedLod = input.requestedLod ?? 'detailed';
  const lowMemory = finitePositive(input.deviceMemoryGb) !== undefined && finitePositive(input.deviceMemoryGb)! <= 4;
  const veryLowMemory = finitePositive(input.deviceMemoryGb) !== undefined && finitePositive(input.deviceMemoryGb)! <= 2;
  const reasons: RenderingPolicyReason[] = [];
  if (input.intent === 'editing') reasons.push('editing-interactive-policy');
  if (requestedLod === 'fast') reasons.push('requested-fast-lod');
  if (visibleFixtureCount > RENDERING_FIXTURE_THRESHOLDS.detailedLodMaximum) reasons.push('fixture-density-fast-lod');
  if (!input.viewSettings.layers.fixtures) reasons.push('fixtures-layer-hidden');
  if (lowMemory) reasons.push('low-memory-cap');
  if (!input.viewSettings.showShadows) reasons.push('saved-shadows-disabled');

  const renderLod: RenderingLod = input.intent === 'editing'
    || requestedLod === 'fast'
    || visibleFixtureCount > RENDERING_FIXTURE_THRESHOLDS.detailedLodMaximum
    ? 'fast'
    : 'detailed';
  const detailedViewing = input.intent === 'viewing' && renderLod === 'detailed';
  const fixtureLayerVisible = input.viewSettings.layers.fixtures;
  const presentationTextureTier = viewTemplateAllowsVisualizationStaging(input.viewSettings.template);
  // Coordination views keep the physically based floor/shell response while omitting the
  // authored-material macro shader variants that dominate first-use compilation. Presentation and
  // walkthrough remain the explicit hero-render tiers and retain the complete material stack.
  const pbr: PbrQuality = input.intent === 'editing'
    ? 'off'
    : detailedViewing && presentationTextureTier
      ? 'full'
      : 'essential';
  const localLighting: LocalLightingQuality = detailedViewing ? 'full' : 'key-only';
  const shellShadows = input.intent === 'viewing' && input.viewSettings.showShadows;
  const contactShadows = detailedViewing && fixtureLayerVisible && input.viewSettings.showShadows;
  const decorativeDetails = detailedViewing
    && fixtureLayerVisible
    && viewTemplateAllowsVisualizationStaging(input.viewSettings.template);
  const importedModels = detailedViewing && fixtureLayerVisible;

  const pixelRatioCap = derivePixelRatioCap(input.intent, visibleFixtureCount, renderLod, lowMemory, veryLowMemory);
  const requestedPixelRatio = finitePositive(input.devicePixelRatio) ?? 1;
  const pixelRatio = clamp(requestedPixelRatio, 0.75, pixelRatioCap);
  const highDpr = input.intent === 'viewing' && pixelRatio > 1;
  const shadowMapSize = deriveShadowMapSize(shellShadows, renderLod, visibleFixtureCount, lowMemory, veryLowMemory);
  const features: RenderingFeatures = Object.freeze({
    pbr,
    localLighting,
    environmentReflections: input.intent === 'viewing',
    shellShadows,
    contactShadows,
    decorativeDetails,
    importedModels,
    highDpr,
  });
  const budgets: RenderingBudgets = Object.freeze({
    // Work/coordination retain the essential shell/floor PBR channels, real-world repeat and
    // trilinear mipmaps. Presentation/walkthrough add the complete authored-material stack while
    // keeping viewport texture transfer bounded; artifact scenes remain full-fidelity and are not
    // constrained by this transient policy.
    pbrTextureSize: input.intent === 'editing'
      ? 0
      : 128,
    floorPbrTextureSize: input.intent === 'editing'
      ? 0
      : 256,
    shadowMapSize,
    // Area lights are retired: LTC shading in every lit program doubled cold shader compilation.
    maxAreaLights: 0,
    maxContactShadowInstances: contactShadows ? Math.min(512, visibleFixtureCount * 4) : 0,
    maxDecorativeObjects: decorativeDetails ? Math.min(2400, visibleFixtureCount * 24) : 0,
    maxImportedModels: importedModels ? Math.min(80, visibleFixtureCount) : 0,
    maxSingleEnhancementBytes: input.intent === 'editing' ? 0 : renderLod === 'fast' ? 4 * MEBIBYTE : lowMemory ? 8 * MEBIBYTE : 32 * MEBIBYTE,
  });
  const effectiveViewSettings = cloneEffectiveViewSettings(input.viewSettings, shellShadows);
  const signature = JSON.stringify({
    intent: input.intent,
    renderLod,
    visibleFixtureCount,
    pixelRatio,
    pixelRatioCap,
    features,
    budgets,
    showShadows: effectiveViewSettings.showShadows,
  });
  return Object.freeze({
    intent: input.intent,
    renderLod,
    visibleFixtureCount,
    pixelRatio,
    pixelRatioCap,
    effectiveViewSettings,
    features,
    budgets,
    reasons: Object.freeze(reasons),
    signature,
  });
}

/**
 * First-frame tier for a fast→detailed transition. It preserves detailed geometry while postponing
 * procedural maps, PMREM, high-DPR, shadows, imports and presentation dressing until the core frame
 * has actually been rendered. Scalar physical-material response keeps the candidate legible without
 * doing synchronous pixel generation on the feedback-critical path.
 */
export function deriveProgressiveDetailedCorePolicy(policy: RenderingPolicy): RenderingPolicy {
  if (policy.intent !== 'viewing' || policy.renderLod !== 'detailed') return policy;
  const features: RenderingFeatures = Object.freeze({
    pbr: 'off',
    localLighting: 'key-only',
    environmentReflections: false,
    shellShadows: false,
    contactShadows: false,
    decorativeDetails: false,
    importedModels: false,
    highDpr: false,
  });
  const budgets: RenderingBudgets = Object.freeze({
    pbrTextureSize: 0,
    floorPbrTextureSize: 0,
    shadowMapSize: 0,
    maxAreaLights: 0,
    maxContactShadowInstances: 0,
    maxDecorativeObjects: 0,
    maxImportedModels: 0,
    maxSingleEnhancementBytes: 0,
  });
  const effectiveViewSettings = cloneEffectiveViewSettings(policy.effectiveViewSettings, false);
  const reasons = Object.freeze([...policy.reasons, 'progressive-detailed-core'] as const);
  const pixelRatio = Math.min(policy.pixelRatio, 1.25);
  return Object.freeze({
    ...policy,
    pixelRatio,
    pixelRatioCap: Math.min(policy.pixelRatioCap, 1.25),
    effectiveViewSettings,
    features,
    budgets,
    reasons,
    signature: JSON.stringify({ base: policy.signature, stage: 'progressive-detailed-core', pixelRatio, features, budgets }),
  });
}

/**
 * Gate this immediately before a texture, geometry, light, GLB clone, framebuffer or shadow map
 * factory. A false result means the resource must not be constructed and then merely hidden.
 */
export function renderingResourceDecision(
  policy: RenderingPolicy,
  request: RenderingResourceRequest,
): RenderingResourceDecision {
  if (request.kind === 'interaction-helper' || request.kind === 'key-light') {
    return Object.freeze({ create: true, reason: 'required-for-interaction' });
  }
  const importance = request.importance ?? 'enhancement';
  const ordinal = nonNegativeInteger(request.ordinal ?? 0);
  const estimatedBytes = Math.max(0, Number.isFinite(request.estimatedBytes) ? request.estimatedBytes ?? 0 : 0);
  if (importance === 'enhancement' && estimatedBytes > policy.budgets.maxSingleEnhancementBytes) {
    return Object.freeze({ create: false, reason: 'memory-budget-exceeded' });
  }

  if (request.kind === 'pbr-map') {
    if (policy.features.pbr === 'off') return disabled();
    if (policy.features.pbr === 'essential' && importance === 'enhancement') return excluded();
    return allowed();
  }
  if (request.kind === 'environment-map') return policy.features.environmentReflections ? allowed() : disabled();
  if (request.kind === 'local-area-light') {
    if (policy.features.localLighting !== 'full') return disabled();
    return ordinal < policy.budgets.maxAreaLights ? allowed() : exhausted();
  }
  if (request.kind === 'contact-shadow') {
    if (!policy.features.contactShadows) return disabled();
    return ordinal < policy.budgets.maxContactShadowInstances ? allowed() : exhausted();
  }
  if (request.kind === 'decorative-geometry') {
    if (!policy.features.decorativeDetails) return disabled();
    return ordinal < policy.budgets.maxDecorativeObjects ? allowed() : exhausted();
  }
  if (request.kind === 'imported-model') {
    if (!policy.features.importedModels) return disabled();
    return ordinal < policy.budgets.maxImportedModels ? allowed() : exhausted();
  }
  if (request.kind === 'shadow-map') return policy.features.shellShadows && policy.budgets.shadowMapSize > 0 ? allowed() : disabled();
  if (request.kind === 'high-resolution-shadow-map') {
    return policy.features.shellShadows && policy.budgets.shadowMapSize >= 2048 && policy.renderLod === 'detailed' ? allowed() : disabled();
  }
  return policy.intent === 'viewing' && policy.renderLod === 'detailed' ? allowed() : disabled();
}

export function shouldCreateRenderingResource(
  policy: RenderingPolicy,
  request: RenderingResourceRequest,
): boolean {
  return renderingResourceDecision(policy, request).create;
}

function derivePixelRatioCap(
  intent: RenderingIntent,
  fixtureCount: number,
  lod: RenderingLod,
  lowMemory: boolean,
  veryLowMemory: boolean,
): number {
  if (intent === 'editing') return 1;
  let cap = fixtureCount <= RENDERING_FIXTURE_THRESHOLDS.highDprMaximum
    ? 2
    : fixtureCount <= RENDERING_FIXTURE_THRESHOLDS.mediumDprMaximum
      ? 1.75
      : fixtureCount <= RENDERING_FIXTURE_THRESHOLDS.detailedLodMaximum
        ? 1.5
        : fixtureCount <= RENDERING_FIXTURE_THRESHOLDS.denseSceneMaximum
          ? 1.25
          : 1;
  if (lod === 'fast') cap = Math.min(cap, 1.25);
  if (lowMemory) cap = Math.min(cap, 1.5);
  if (veryLowMemory) cap = Math.min(cap, 1.25);
  return cap;
}

function deriveShadowMapSize(
  shellShadows: boolean,
  lod: RenderingLod,
  fixtureCount: number,
  lowMemory: boolean,
  veryLowMemory: boolean,
): 0 | 1024 | 2048 | 4096 {
  if (!shellShadows) return 0;
  if (veryLowMemory || lod === 'fast' || fixtureCount > RENDERING_FIXTURE_THRESHOLDS.detailedLodMaximum) return 1024;
  // The interactive viewport uses a 1K VSM atlas together with authored/contact shadows. At the
  // typical 20-30 m multi-storey framing this keeps soft architectural silhouettes stable while
  // avoiding the 4x fill/allocation spike of a 2K map on every camera or quality transition.
  // Artifact capture remains viewport-independent and owns its 2K/4K render target.
  void lowMemory;
  return 1024;
}

function cloneEffectiveViewSettings(settings: ViewSettings, showShadows: boolean): ViewSettings {
  const layers = Object.freeze({ ...settings.layers });
  const sectionBox = Object.freeze({ ...settings.sectionBox });
  return Object.freeze({ ...settings, layers, sectionBox, showShadows });
}

function finitePositive(value: number | undefined): number | undefined {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : undefined;
}

function nonNegativeInteger(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

function allowed(): RenderingResourceDecision {
  return Object.freeze({ create: true, reason: 'within-policy' });
}

function disabled(): RenderingResourceDecision {
  return Object.freeze({ create: false, reason: 'feature-disabled' });
}

function excluded(): RenderingResourceDecision {
  return Object.freeze({ create: false, reason: 'quality-tier-excludes-enhancement' });
}

function exhausted(): RenderingResourceDecision {
  return Object.freeze({ create: false, reason: 'count-budget-exhausted' });
}
