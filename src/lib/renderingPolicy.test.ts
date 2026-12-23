import { describe, expect, it } from 'vitest';
import { DEFAULT_VIEW_SETTINGS } from '../data/architecture';
import type { ViewSettings } from '../types';
import {
  RENDERING_FIXTURE_THRESHOLDS,
  deriveRenderingPolicy,
  deriveProgressiveDetailedCorePolicy,
  renderingIntentFromReadOnly,
  renderingResourceDecision,
  shouldCreateRenderingResource,
  viewTemplateAllowsVisualizationStaging,
} from './renderingPolicy';

function settings(overrides: Partial<ViewSettings> = {}): ViewSettings {
  return {
    ...DEFAULT_VIEW_SETTINGS,
    ...overrides,
    layers: { ...DEFAULT_VIEW_SETTINGS.layers, ...overrides.layers },
    sectionBox: { ...DEFAULT_VIEW_SETTINGS.sectionBox, ...overrides.sectionBox },
  };
}

describe('rendering policy', () => {
  it('derives a zero-allocation editing tier without mutating saved ViewSettings', () => {
    const saved = settings({ template: 'presentation', showShadows: true, exposure: 1.23 });
    const before = structuredClone(saved);
    const policy = deriveRenderingPolicy({
      intent: 'editing',
      viewSettings: saved,
      fixtureCount: 12,
      requestedLod: 'detailed',
      devicePixelRatio: 2.75,
      deviceMemoryGb: 16,
    });

    expect(saved).toEqual(before);
    expect(saved.showShadows).toBe(true);
    expect(policy.effectiveViewSettings).not.toBe(saved);
    expect(policy.effectiveViewSettings.layers).not.toBe(saved.layers);
    expect(policy.effectiveViewSettings.sectionBox).not.toBe(saved.sectionBox);
    expect(policy.effectiveViewSettings.template).toBe('presentation');
    expect(policy.effectiveViewSettings.exposure).toBe(1.23);
    expect(policy.effectiveViewSettings.showShadows).toBe(false);
    expect(policy.renderLod).toBe('fast');
    expect(policy.pixelRatio).toBe(1);
    expect(policy.pixelRatioCap).toBe(1);
    expect(policy.features).toEqual({
      pbr: 'off',
      localLighting: 'key-only',
      environmentReflections: false,
      shellShadows: false,
      contactShadows: false,
      decorativeDetails: false,
      importedModels: false,
      highDpr: false,
    });
    expect(policy.budgets).toEqual({
      pbrTextureSize: 0,
      floorPbrTextureSize: 0,
      shadowMapSize: 0,
      maxAreaLights: 0,
      maxContactShadowInstances: 0,
      maxDecorativeObjects: 0,
      maxImportedModels: 0,
      maxSingleEnhancementBytes: 0,
    });
    expect(policy.reasons).toContain('editing-interactive-policy');

    for (const kind of [
      'pbr-map',
      'environment-map',
      'local-area-light',
      'contact-shadow',
      'decorative-geometry',
      'imported-model',
      'shadow-map',
      'high-resolution-shadow-map',
      'post-processing-buffer',
    ] as const) expect(shouldCreateRenderingResource(policy, { kind, importance: 'essential' })).toBe(false);
    expect(renderingResourceDecision(policy, { kind: 'interaction-helper' })).toEqual({ create: true, reason: 'required-for-interaction' });
    expect(renderingResourceDecision(policy, { kind: 'key-light' })).toEqual({ create: true, reason: 'required-for-interaction' });
  });

  it('enables the full viewing tier and enforces count and byte budgets before allocation', () => {
    const saved = settings({ template: 'presentation', showShadows: true });
    const policy = deriveRenderingPolicy({
      intent: 'viewing',
      viewSettings: saved,
      fixtureCount: 40,
      requestedLod: 'detailed',
      devicePixelRatio: 3,
      deviceMemoryGb: 8,
    });

    expect(policy.renderLod).toBe('detailed');
    expect(policy.pixelRatio).toBe(2);
    expect(policy.pixelRatioCap).toBe(2);
    expect(policy.features.pbr).toBe('full');
    expect(policy.features.localLighting).toBe('full');
    expect(policy.features.environmentReflections).toBe(true);
    expect(policy.features.shellShadows).toBe(true);
    expect(policy.features.contactShadows).toBe(true);
    expect(policy.features.decorativeDetails).toBe(true);
    expect(policy.features.importedModels).toBe(true);
    expect(policy.features.highDpr).toBe(true);
    expect(policy.budgets.pbrTextureSize).toBe(128);
    expect(policy.budgets.floorPbrTextureSize).toBe(256);
    expect(policy.budgets.shadowMapSize).toBe(1024);
    expect(policy.budgets.maxAreaLights).toBe(0);
    expect(policy.budgets.maxContactShadowInstances).toBe(160);
    expect(policy.budgets.maxDecorativeObjects).toBe(960);
    expect(policy.budgets.maxImportedModels).toBe(40);
    expect(policy.effectiveViewSettings).toEqual(saved);
    expect(policy.effectiveViewSettings).not.toBe(saved);

    expect(renderingResourceDecision(policy, { kind: 'pbr-map', estimatedBytes: 2_000_000 })).toEqual({ create: true, reason: 'within-policy' });
    expect(shouldCreateRenderingResource(policy, { kind: 'environment-map' })).toBe(true);
    expect(renderingResourceDecision(policy, { kind: 'local-area-light', ordinal: 0 })).toEqual({ create: false, reason: 'count-budget-exhausted' });
    expect(shouldCreateRenderingResource(policy, { kind: 'contact-shadow', ordinal: 159 })).toBe(true);
    expect(renderingResourceDecision(policy, { kind: 'contact-shadow', ordinal: 160 })).toEqual({ create: false, reason: 'count-budget-exhausted' });
    expect(shouldCreateRenderingResource(policy, { kind: 'imported-model', ordinal: 39 })).toBe(true);
    expect(renderingResourceDecision(policy, { kind: 'imported-model', ordinal: 0, estimatedBytes: 33 * 1024 * 1024 }))
      .toEqual({ create: false, reason: 'memory-budget-exceeded' });
    expect(shouldCreateRenderingResource(policy, { kind: 'high-resolution-shadow-map' })).toBe(false);
    expect(shouldCreateRenderingResource(policy, { kind: 'post-processing-buffer' })).toBe(true);
    expect(renderingResourceDecision(policy, { kind: 'post-processing-buffer', estimatedBytes: 33 * 1024 * 1024 })).toEqual({ create: false, reason: 'memory-budget-exceeded' });
  });

  it('permits non-authored staging only in explicit presentation templates', () => {
    expect(viewTemplateAllowsVisualizationStaging('work')).toBe(false);
    expect(viewTemplateAllowsVisualizationStaging('coordination')).toBe(false);
    expect(viewTemplateAllowsVisualizationStaging('presentation')).toBe(true);
    expect(viewTemplateAllowsVisualizationStaging('walkthrough')).toBe(true);

    for (const template of ['work', 'coordination'] as const) {
      const policy = deriveRenderingPolicy({
        intent: 'viewing',
        viewSettings: settings({ template, showShadows: true }),
        fixtureCount: 12,
        requestedLod: 'detailed',
        devicePixelRatio: 2,
        deviceMemoryGb: 16,
      });
      expect(policy.renderLod).toBe('detailed');
      expect(policy.features.pbr).toBe('essential');
      expect(policy.features.decorativeDetails).toBe(false);
      expect(policy.budgets.maxDecorativeObjects).toBe(0);
      expect(policy.budgets.pbrTextureSize).toBe(128);
      expect(policy.budgets.floorPbrTextureSize).toBe(256);
      expect(shouldCreateRenderingResource(policy, { kind: 'pbr-map', importance: 'essential' })).toBe(true);
      expect(renderingResourceDecision(policy, { kind: 'pbr-map', importance: 'enhancement' }))
        .toEqual({ create: false, reason: 'quality-tier-excludes-enhancement' });
      // Authored vendor assets remain part of source truth in coordination views.
      expect(policy.features.importedModels).toBe(true);
      expect(shouldCreateRenderingResource(policy, { kind: 'decorative-geometry' })).toBe(false);
      expect(shouldCreateRenderingResource(policy, { kind: 'imported-model' })).toBe(true);
    }

    for (const template of ['presentation', 'walkthrough'] as const) {
      const policy = deriveRenderingPolicy({
        intent: 'viewing',
        viewSettings: settings({ template, showShadows: true }),
        fixtureCount: 12,
        requestedLod: 'detailed',
      });
      expect(policy.features.decorativeDetails).toBe(true);
      expect(policy.budgets.maxDecorativeObjects).toBeGreaterThan(0);
      expect(policy.budgets.pbrTextureSize).toBe(128);
      expect(policy.budgets.floorPbrTextureSize).toBe(256);
    }
  });

  it('derives a bounded detailed core frame before enhancement allocation', () => {
    const full = deriveRenderingPolicy({
      intent: 'viewing',
      viewSettings: settings({ template: 'presentation', showShadows: true }),
      fixtureCount: 24,
      requestedLod: 'detailed',
      devicePixelRatio: 2,
      deviceMemoryGb: 16,
    });
    const core = deriveProgressiveDetailedCorePolicy(full);
    expect(core).not.toBe(full);
    expect(core.renderLod).toBe('detailed');
    expect(core.pixelRatio).toBeLessThanOrEqual(1.25);
    expect(core.effectiveViewSettings.showShadows).toBe(false);
    expect(core.features).toEqual({
      pbr: 'off',
      localLighting: 'key-only',
      environmentReflections: false,
      shellShadows: false,
      contactShadows: false,
      decorativeDetails: false,
      importedModels: false,
      highDpr: false,
    });
    expect(core.budgets.pbrTextureSize).toBe(0);
    expect(core.budgets.floorPbrTextureSize).toBe(0);
    expect(core.budgets.shadowMapSize).toBe(0);
    expect(core.reasons).toContain('progressive-detailed-core');
    expect(shouldCreateRenderingResource(core, { kind: 'pbr-map', importance: 'essential' })).toBe(false);
    expect(shouldCreateRenderingResource(core, { kind: 'pbr-map', importance: 'enhancement' })).toBe(false);
    expect(shouldCreateRenderingResource(core, { kind: 'environment-map' })).toBe(false);
    expect(shouldCreateRenderingResource(core, { kind: 'imported-model' })).toBe(false);
    expect(full.features.decorativeDetails).toBe(true);
    expect(full.effectiveViewSettings.showShadows).toBe(true);

    const fast = deriveRenderingPolicy({
      intent: 'editing', viewSettings: settings(), fixtureCount: 24, requestedLod: 'detailed',
    });
    expect(deriveProgressiveDetailedCorePolicy(fast)).toBe(fast);
  });

  it('caps DPR and LOD at every fixture-density boundary', () => {
    const saved = settings({ showShadows: true });
    const cases = [
      { count: 48, lod: 'detailed', cap: 2 },
      { count: 49, lod: 'detailed', cap: 1.75 },
      { count: 96, lod: 'detailed', cap: 1.75 },
      { count: 97, lod: 'detailed', cap: 1.5 },
      { count: 160, lod: 'detailed', cap: 1.5 },
      { count: 161, lod: 'fast', cap: 1.25 },
      { count: 320, lod: 'fast', cap: 1.25 },
      { count: 321, lod: 'fast', cap: 1 },
    ] as const;
    for (const expected of cases) {
      const policy = deriveRenderingPolicy({
        intent: 'viewing',
        viewSettings: saved,
        fixtureCount: expected.count,
        requestedLod: 'detailed',
        devicePixelRatio: 4,
        deviceMemoryGb: 16,
      });
      expect(policy.renderLod, `${expected.count} fixtures LOD`).toBe(expected.lod);
      expect(policy.pixelRatioCap, `${expected.count} fixtures DPR`).toBe(expected.cap);
    }
    expect(RENDERING_FIXTURE_THRESHOLDS.detailedLodMaximum).toBe(160);

    const dense = deriveRenderingPolicy({ intent: 'viewing', viewSettings: saved, fixtureCount: 161, devicePixelRatio: 2 });
    expect(dense.features.pbr).toBe('essential');
    expect(dense.features.localLighting).toBe('key-only');
    expect(dense.features.contactShadows).toBe(false);
    expect(dense.features.decorativeDetails).toBe(false);
    expect(dense.features.importedModels).toBe(false);
    expect(dense.budgets.floorPbrTextureSize).toBe(256);
    expect(dense.budgets.shadowMapSize).toBe(1024);
    expect(shouldCreateRenderingResource(dense, { kind: 'pbr-map', importance: 'essential' })).toBe(true);
    expect(renderingResourceDecision(dense, { kind: 'pbr-map', importance: 'enhancement' })).toEqual({ create: false, reason: 'quality-tier-excludes-enhancement' });
    expect(shouldCreateRenderingResource(dense, { kind: 'imported-model', importance: 'essential' })).toBe(false);
  });

  it('treats an explicit fast request as a ceiling and never upgrades it', () => {
    const policy = deriveRenderingPolicy({
      intent: 'viewing',
      viewSettings: settings({ showShadows: true }),
      fixtureCount: 8,
      requestedLod: 'fast',
      devicePixelRatio: 2,
      deviceMemoryGb: 16,
    });
    expect(policy.renderLod).toBe('fast');
    expect(policy.pixelRatioCap).toBe(1.25);
    expect(policy.features.pbr).toBe('essential');
    expect(policy.features.localLighting).toBe('key-only');
    expect(policy.features.contactShadows).toBe(false);
    expect(policy.features.decorativeDetails).toBe(false);
    expect(policy.features.importedModels).toBe(false);
    expect(policy.reasons).toContain('requested-fast-lod');
  });

  it('adds deterministic low-memory caps independently of fixture count', () => {
    const saved = settings({ showShadows: true });
    const low = deriveRenderingPolicy({ intent: 'viewing', viewSettings: saved, fixtureCount: 20, devicePixelRatio: 3, deviceMemoryGb: 4 });
    expect(low.renderLod).toBe('detailed');
    expect(low.pixelRatioCap).toBe(1.5);
    expect(low.budgets.shadowMapSize).toBe(1024);
    expect(low.budgets.pbrTextureSize).toBe(128);
    expect(low.budgets.floorPbrTextureSize).toBe(256);
    expect(low.budgets.maxSingleEnhancementBytes).toBe(8 * 1024 * 1024);
    expect(low.reasons).toContain('low-memory-cap');

    const veryLow = deriveRenderingPolicy({ intent: 'viewing', viewSettings: saved, fixtureCount: 20, devicePixelRatio: 3, deviceMemoryGb: 2 });
    expect(veryLow.pixelRatioCap).toBe(1.25);
    expect(veryLow.budgets.shadowMapSize).toBe(1024);
    expect(veryLow.budgets.pbrTextureSize).toBe(128);
    expect(veryLow.budgets.floorPbrTextureSize).toBe(256);
  });

  it('ignores hidden fixtures for scene density while preventing fixture resource creation', () => {
    const saved = settings({ layers: { ...DEFAULT_VIEW_SETTINGS.layers, fixtures: false }, showShadows: true });
    const policy = deriveRenderingPolicy({ intent: 'viewing', viewSettings: saved, fixtureCount: 5_000, devicePixelRatio: 2 });
    expect(policy.visibleFixtureCount).toBe(0);
    expect(policy.renderLod).toBe('detailed');
    expect(policy.pixelRatioCap).toBe(2);
    expect(policy.features.pbr).toBe('essential');
    expect(policy.features.shellShadows).toBe(true);
    expect(policy.features.contactShadows).toBe(false);
    expect(policy.features.decorativeDetails).toBe(false);
    expect(policy.features.importedModels).toBe(false);
    expect(policy.reasons).toContain('fixtures-layer-hidden');
    expect(shouldCreateRenderingResource(policy, { kind: 'imported-model', importance: 'essential' })).toBe(false);
  });

  it('honours saved shadow preference and produces stable signatures for equivalent inputs', () => {
    const saved = settings({ showShadows: false, exposure: 0.97 });
    const input = { intent: 'viewing' as const, viewSettings: saved, fixtureCount: 10, devicePixelRatio: 1.5, deviceMemoryGb: 8 };
    const first = deriveRenderingPolicy(input);
    const second = deriveRenderingPolicy({ ...input, viewSettings: settings({ showShadows: false, exposure: 0.97 }) });
    expect(first.features.shellShadows).toBe(false);
    expect(first.features.contactShadows).toBe(false);
    expect(first.budgets.shadowMapSize).toBe(0);
    expect(first.effectiveViewSettings.showShadows).toBe(false);
    expect(first.reasons).toContain('saved-shadows-disabled');
    expect(shouldCreateRenderingResource(first, { kind: 'shadow-map', importance: 'essential' })).toBe(false);
    expect(first.signature).toBe(second.signature);
  });

  it('sanitizes invalid runtime hints and maps readOnly to intent', () => {
    expect(renderingIntentFromReadOnly(false)).toBe('editing');
    expect(renderingIntentFromReadOnly(true)).toBe('viewing');
    const policy = deriveRenderingPolicy({
      intent: 'viewing',
      viewSettings: settings(),
      fixtureCount: Number.NaN,
      devicePixelRatio: Number.POSITIVE_INFINITY,
      deviceMemoryGb: -1,
    });
    expect(policy.visibleFixtureCount).toBe(0);
    expect(policy.pixelRatio).toBe(1);
    expect(policy.reasons).not.toContain('low-memory-cap');
  });
});
