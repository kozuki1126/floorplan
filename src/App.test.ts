import type { AssetModel } from './types';
import { describe, expect, it } from 'vitest';
import { createFixtureFromPreset, findAssetPreset } from './data/fixtureAssets';
import type { VerifiedNativeAsset } from './lib/verifiedImportRegistry';
import { createFixture } from './data/fixtures';
import { createDefaultProject } from './data/templates';
import { authorFootprintRingForLevelV4 } from './lib/footprintAuthoring2D';
import type { VerticalConnectionPlacementResult } from './lib/verticalConnectionPlacement';
import {
  affectedLevelIdsForProjectGeometryChange,
  decideOwnedSceneSelection,
  decideVerticalConnectionPlacement,
  decideNewFixturePlacement,
  verifiedNativeFixtureMismatch,
  verifiedNativePlacementMismatch,
  decideBuiltinPresetAttachment,
  deriveInitialWorkspaceLayout,
  deriveWorkspaceSplitOrientation,
  deriveThreePreviewMountPolicy,
  nextLevelSelectionOwnership,
} from './App';
import type { LevelEntityCollections } from './lib/levels';

describe('ThreePreview mount policy', () => {
  it('mounts the viewport only when 3D is visible during normal interaction', () => {
    expect(deriveThreePreviewMountPolicy('plan', 0)).toEqual({ mount: false, visible: false, exportOnly: false });
    expect(deriveThreePreviewMountPolicy('split', 0)).toEqual({ mount: true, visible: true, exportOnly: false });
    expect(deriveThreePreviewMountPolicy('three', 0)).toEqual({ mount: true, visible: true, exportOnly: false });
  });

  it('temporarily mounts a hidden viewport while a plan-mode export owns a lease', () => {
    expect(deriveThreePreviewMountPolicy('plan', 1)).toEqual({ mount: true, visible: false, exportOnly: true });
    expect(deriveThreePreviewMountPolicy('plan', 2)).toEqual({ mount: true, visible: false, exportOnly: true });
    expect(deriveThreePreviewMountPolicy('plan', 0)).toEqual({ mount: false, visible: false, exportOnly: false });
  });

  it('treats malformed export counts as no active export', () => {
    expect(deriveThreePreviewMountPolicy('plan', -1).mount).toBe(false);
    expect(deriveThreePreviewMountPolicy('plan', Number.NaN).mount).toBe(false);
  });
});

describe('initial workspace layout policy', () => {
  it('uses split with both panels only when the viewport can sustain two decision-grade canvases', () => {
    expect(deriveInitialWorkspaceLayout(1680, 960)).toEqual({
      viewMode: 'split',
      leftPanelOpen: true,
      rightPanelOpen: true,
      compactLayout: false,
      mobileLayout: false,
    });
    expect(deriveInitialWorkspaceLayout(1680, 720).viewMode).toBe('plan');
  });

  it('turns the left panel into a drawer on laptop widths and keeps a full-width canvas on narrow layouts', () => {
    expect(deriveInitialWorkspaceLayout(1280, 720)).toEqual({
      viewMode: 'plan',
      leftPanelOpen: false,
      rightPanelOpen: true,
      compactLayout: true,
      mobileLayout: false,
    });
    expect(deriveInitialWorkspaceLayout(1024, 720)).toEqual({
      viewMode: 'plan',
      leftPanelOpen: false,
      rightPanelOpen: false,
      compactLayout: true,
      mobileLayout: true,
    });
  });

  it('falls back to a stable wide desktop policy for malformed dimensions', () => {
    expect(deriveInitialWorkspaceLayout(Number.NaN, -1)).toEqual({
      viewMode: 'split',
      leftPanelOpen: true,
      rightPanelOpen: true,
      compactLayout: false,
      mobileLayout: false,
    });
  });
});

describe('responsive workspace split orientation', () => {
  it('uses columns on a wide workstation and rows when either axis is constrained', () => {
    expect(deriveWorkspaceSplitOrientation(1680, 960)).toBe('columns');
    expect(deriveWorkspaceSplitOrientation(1440, 960)).toBe('rows');
    expect(deriveWorkspaceSplitOrientation(1680, 720)).toBe('rows');
  });

  it('falls back to the stable wide-workstation orientation for malformed dimensions', () => {
    expect(deriveWorkspaceSplitOrientation(Number.NaN, -1)).toBe('columns');
  });
});

describe('level selection ownership', () => {
  const entities: LevelEntityCollections = {
    zones: [{
      id: 'kitchen-ground',
      name: '厨房',
      kind: 'kitchen',
      levelId: 'level_ground',
      x: 0,
      y: 0,
      width: 4,
      depth: 3,
      color: '#c76f5c',
      locked: false,
      required: true,
      notes: '',
    }],
    fixtures: [],
    obstacles: [],
    walls: [],
    openings: [],
    ceilings: [],
  };

  it('does not let the old validation-selection render reclaim 1F after an explicit 2F choice', () => {
    const validationOwnership = nextLevelSelectionOwnership('level_ground', 3);
    const explicitUpperOwnership = nextLevelSelectionOwnership('level_upper', validationOwnership.generation);
    const decision = decideOwnedSceneSelection(
      { type: 'zone', id: 'kitchen-ground' },
      entities,
      validationOwnership,
      explicitUpperOwnership,
    );

    expect(validationOwnership).toEqual({ levelId: 'level_ground', generation: 4 });
    expect(explicitUpperOwnership).toEqual({ levelId: 'level_upper', generation: 5 });
    expect(decision).toEqual({ accepted: false });
  });

  it('still accepts current-render selection and intentional 3D ghost-floor navigation', () => {
    const decision = decideOwnedSceneSelection(
      { type: 'zone', id: 'kitchen-ground' },
      entities,
      { levelId: 'level_upper', generation: 5 },
      { levelId: 'level_upper', generation: 5 },
    );

    expect(decision).toEqual({ accepted: true, targetLevelId: 'level_ground' });
    expect(decideOwnedSceneSelection(
      null,
      entities,
      { levelId: 'level_upper', generation: 5 },
      { levelId: 'level_upper', generation: 5 },
    )).toEqual({ accepted: true, targetLevelId: undefined });
  });
});

describe('project geometry level invalidation', () => {
  it('invalidates only the authored level for a copy-on-write footprint override', () => {
    const before = createDefaultProject('retail');
    const authored = authorFootprintRingForLevelV4(before, 'level_upper', 'outer', [
      { x: 14, y: 0 }, { x: 18, y: 0 }, { x: 18, y: 4 }, { x: 14, y: 4 },
    ], { knownLevelIds: ['level_ground', 'level_upper'] });
    expect(authored.ok).toBe(true);
    if (!authored.ok) return;
    const after = { ...before, footprint: authored.model };
    expect(affectedLevelIdsForProjectGeometryChange(before, after, ['level_upper', 'level_ground']))
      .toEqual(['level_upper']);
  });

  it('invalidates every known level for shared shell dimensions', () => {
    const before = createDefaultProject('retail');
    const after = { ...before, frontage: before.frontage + 1 };
    expect(affectedLevelIdsForProjectGeometryChange(before, after, ['level_upper', 'level_ground']))
      .toEqual(['level_ground', 'level_upper']);
  });
});

describe('vertical connection placement transaction', () => {
  const result = (overrides: Partial<VerticalConnectionPlacementResult>): VerticalConnectionPlacementResult => ({
    point: { x: 6, y: 5 },
    found: false,
    usedFallback: true,
    reason: 'no-valid-grid-candidate',
    inspectedCandidateCount: 10_000,
    clearanceMm: 300,
    gridStepMm: 100,
    ...overrides,
  });

  it.each([
    ['invalid-input', '対象階、実寸外形、または階高'],
    ['no-common-bounds', '全停止階の床外形'],
    ['no-valid-grid-candidate', '有効候補が見つかりません'],
  ] as const)('fails closed for %s without exposing the diagnostic fallback point', (reason, detail) => {
    const decision = decideVerticalConnectionPlacement(result({ reason }), {
      kind: 'elevator',
      fromLevelName: '1階',
      toLevelName: '3階',
    });

    expect(decision.accepted).toBe(false);
    expect(decision).not.toHaveProperty('point');
    if (decision.accepted) throw new Error('unsafe placement was accepted');
    expect(decision.alert).toMatchObject({
      title: 'EVを安全に配置できません',
      message: '1階と3階を結ぶEVは追加されませんでした。',
      impact: 'EVは追加されず、既存設計も変更していません。',
      tone: 'warning',
    });
    expect(decision.alert.detail).toContain(detail);
  });

  it('accepts only a non-fallback placed result', () => {
    const accepted = decideVerticalConnectionPlacement(result({ found: true, usedFallback: false, reason: 'placed' }), {
      kind: 'stair',
      fromLevelName: '1階',
      toLevelName: '2階',
    });
    const inconsistent = decideVerticalConnectionPlacement(result({ found: true, usedFallback: true, reason: 'placed' }), {
      kind: 'stair',
      fromLevelName: '1階',
      toLevelName: '2階',
    });

    expect(accepted).toEqual({ accepted: true, point: { x: 6, y: 5 } });
    expect(inconsistent.accepted).toBe(false);
  });
});

describe('new floor fixture placement transaction', () => {
  it.each([{ found: false, scope: 'fallback' }, { found: true, scope: 'fallback' }, { found: false, scope: 'plan' }] as const)('rejects an unavailable/inconsistent floor placement', (placement) => {
    const decision = decideNewFixturePlacement('floor', placement);
    expect(decision.accepted).toBe(false);
    if (decision.accepted) throw new Error('unexpected acceptance');
    expect(decision.alert).toMatchObject({ title: '床置き什器の配置先が見つかりません', tone: 'warning' });
    expect(decision.alert.impact).toContain('既存の図面は変更していません');
  });
  it.each(['zone', 'plan'] as const)('accepts successful floor placement in %s', (scope) => {
    expect(decideNewFixturePlacement('floor', { found: true, scope })).toEqual({ accepted: true });
  });
  it.each(['surface', 'wall', 'ceiling'] as const)('preserves existing %s fallback', (mode) => {
    expect(decideNewFixturePlacement(mode, { found: false, scope: 'fallback' })).toEqual({ accepted: true });
  });
});

describe('verified native asset authoring constraints',()=>{
  it('admits dimensions within one millimeter and rejects resize or mounting mismatch before storing',()=>{
    const manifest:VerifiedNativeAsset={presetId:'hoshizaki-hr75bt3',revision:'0.1.0',lod:'near',byteLength:268784,sha256:'705859afede9bd4b42c32b9048cc81c8ebddc19dcbd5c41d8772f8fe9fc181ff',placementMode:'floor',dimensionsMm:{width:750,depth:650,height:1910},fidelity:{dimensions:'manufacturer-listing-verified'},coordinateSystem:{anchor:'support-plane-centered'}};
    const fixture=createFixtureFromPreset(findAssetPreset(manifest.presetId)!,2,2);
    expect(verifiedNativeFixtureMismatch(manifest,fixture)).toBeNull();
    expect(verifiedNativeFixtureMismatch(manifest,{...fixture,width:.751})).toBeNull();
    expect(verifiedNativeFixtureMismatch(manifest,{...fixture,width:.752})).toContain('一致しません');
    expect(verifiedNativeFixtureMismatch(manifest,{...fixture,placementMode:'surface'})).toContain('一致しません');
    expect(fixture.width).toBe(.75);
  });
});

describe('verified surface native asset support',()=>{
  const asset:VerifiedNativeAsset={presetId:'maruzen-m822e',revision:'0.1.1',lod:'near',sha256:'b20ac86e93711d9b4f05482e83f007770b82209912afe699adfd6037ad17579f',byteLength:247904,placementMode:'surface',dimensionsMm:{width:600,depth:320,height:164},fidelity:{dimensions:'manufacturer-listing-verified'},coordinateSystem:{anchor:'support-plane-centered'}};
  const parent={...createFixture('table4',2,2),id:'support',x:1.5,y:1.5,width:1,depth:1,height:.85,rotation:0};
  const child={...createFixtureFromPreset(findAssetPreset(asset.presetId)!,2,2),supportFixtureId:parent.id};
  it('admits an unchanged supported preset',()=>{
    expect(verifiedNativePlacementMismatch(asset,child,[parent,child])).toBeNull();
    expect(child.supportFixtureId).toBe(parent.id);
  });
  it('rejects missing, non-existent or overhanging supports',()=>{
    for(const altered of [{...child,supportFixtureId:undefined},{...child,supportFixtureId:'missing'},{...child,x:2.4}]){
      expect(verifiedNativePlacementMismatch(asset,altered,[parent,altered])).toContain('有効な支持面');
    }
  });
  it('rejects other-level, demolished, zero-height or ungrounded supports',()=>{
    for(const altered of [{...parent,levelId:'level_upper'},{...parent,phase:'demolish' as const},{...parent,height:0},{...parent,placementMode:'surface' as const}]){
      expect(verifiedNativePlacementMismatch(asset,child,[altered,child])).toContain('有効な支持面');
    }
  });
});

describe('built-in preset asset attachment',()=>{
  const model:AssetModel={id:'builtin:test-v1',storageKey:'builtin:test-v1',name:'built-in.glb',mimeType:'model/gltf-binary',byteLength:123,updatedAt:'2026-12-23T00:00:00Z'};
  const floor=createFixtureFromPreset(findAssetPreset('hoshizaki-hr75bt3')!,2,2);
  const surface=createFixtureFromPreset(findAssetPreset('maruzen-m822e')!,2,2);
  const support={...createFixture('table4',2,2),x:1.5,y:1.5,width:1,depth:1,height:.85};
  it('links floor fixtures and reuses metadata exactly once',()=>{
    const first=decideBuiltinPresetAttachment(model,floor,[],[]);
    expect(first).toEqual({status:'linked',assets:[model],assetModelId:model.id});
    const second=decideBuiltinPresetAttachment(model,floor,[],first.assets);
    expect(second.assets).toBe(first.assets);
    expect(second.assetModelId).toBe(model.id);
  });
  it('leaves unsupported surface generic and accepts grounded support only',()=>{
    expect(decideBuiltinPresetAttachment(model,surface,[],[])).toEqual({status:'unsupported',assets:[]});
    expect(decideBuiltinPresetAttachment(model,{...surface,supportFixtureId:support.id},[support],[]).status).toBe('linked');
  });
  it('leaves arbitrary presets and collisions unchanged',()=>{
    const existing=[{...model,storageKey:'other-blob'}];
    expect(decideBuiltinPresetAttachment(null,floor,[],existing)).toEqual({status:'none',assets:existing});
    expect(decideBuiltinPresetAttachment(model,floor,[],existing)).toEqual({status:'conflict',assets:existing});
  });
});
