import type { AssetModel, Level, Zone } from './types';
import { describe, expect, it, vi } from 'vitest';
import { createFixtureFromPreset, findAssetPreset } from './data/fixtureAssets';
import type { VerifiedNativeAsset } from './lib/verifiedImportRegistry';
import { createFixture } from './data/fixtures';
import { createDefaultProject } from './data/templates';
import { fixturePolygon, polygonIntersectionArea } from './lib/geometry';
import type { FixturePlacementContext } from './lib/fixtureAutoPlacement';
import { authorFootprintRingForLevelV4 } from './lib/footprintAuthoring2D';
import type { VerticalConnectionPlacementResult } from './lib/verticalConnectionPlacement';
import {
  affectedLevelIdsForProjectGeometryChange,
  decideOwnedSceneSelection,
  decideVerticalConnectionPlacement,
  decideNewFixturePlacement,
  planRepeatedFurniture,
  planSurfaceFixtureOnSupport,
  planExistingSurfaceSupportChange,
  verifiedNativeFixtureMismatch,
  verifiedNativePlacementMismatch,
  decideBuiltinPresetAttachment,
  deriveInitialWorkspaceLayout,
  inspectorEnvelopeOwnsDrawerEscape,
  inspectorPrecisionDuplicateOwnsDrawerEscape,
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

describe('Inspector envelope Escape ownership inside the responsive drawer', () => {
  const selector='details.fixture-envelope-disclosure[open]';
  function nodes(openExact=true,targetInside=true,disclosureInside=true) {
    const disclosure={} as Element;
    const closest=vi.fn((value:string)=>openExact&&value===selector?disclosure:null);
    const target={closest} as unknown as Element;
    const contains=vi.fn((node:Node|null)=>(node===target&&targetInside)||(node===disclosure&&disclosureInside));
    return {target,disclosure,closest,contains,panel:{contains}};
  }
  it('delegates Escape only to the exact open envelope containing the real focused target inside the right drawer',()=>{
    const n=nodes();
    expect(inspectorEnvelopeOwnsDrawerEscape('right','Escape',n.panel,n.target)).toBe(true);
    expect(n.closest).toHaveBeenCalledTimes(1);
    expect(n.closest).toHaveBeenCalledWith(selector);
    expect(n.contains.mock.calls.map(row=>row[0])).toEqual([n.target,n.disclosure]);
  });
  it('does not delegate Tab or left drawer Escape, even for an open envelope',()=>{
    const n=nodes();
    expect(inspectorEnvelopeOwnsDrawerEscape('right','Tab',n.panel,n.target)).toBe(false);
    expect(inspectorEnvelopeOwnsDrawerEscape('left','Escape',n.panel,n.target)).toBe(false);
    expect(n.closest).not.toHaveBeenCalled();
    expect(n.contains).not.toHaveBeenCalled();
  });
  it.each([[false,true,true],[true,false,true],[true,true,false]] as const)('retains normal drawer Escape when exact open=%s, target inside=%s, disclosure inside=%s',(openExact,targetInside,disclosureInside)=>{
    const n=nodes(openExact,targetInside,disclosureInside);
    expect(inspectorEnvelopeOwnsDrawerEscape('right','Escape',n.panel,n.target)).toBe(false);
  });
  it('retains normal drawer Escape without an Element event target',()=>{
    const n=nodes();
    expect(inspectorEnvelopeOwnsDrawerEscape('right','Escape',n.panel,null)).toBe(false);
    expect(n.contains).not.toHaveBeenCalled();
  });
});

describe('Inspector precision duplicate Escape ownership inside the responsive drawer', () => {
  const selector='details[data-role="selected-fixture-precision-duplicate"][open]';
  function nodes(openExact=true,targetIsSummary=true,targetInside=true,disclosureInside=true) {
    const summary={} as Element;
    const querySelector=vi.fn((value:string)=>value===':scope > summary'?summary:null);
    const disclosure={querySelector} as unknown as Element;
    const closest=vi.fn((value:string)=>openExact&&value===selector?disclosure:null);
    const target=targetIsSummary?Object.assign(summary,{closest}):{closest} as unknown as Element;
    const contains=vi.fn((node:Node|null)=>(node===target&&targetInside)||(node===disclosure&&disclosureInside));
    return {summary,target,disclosure,closest,querySelector,contains,panel:{contains}};
  }
  it('delegates only the exact open precision summary within the active right drawer',()=>{
    const n=nodes();
    expect(inspectorPrecisionDuplicateOwnsDrawerEscape('right','Escape',n.panel,n.target)).toBe(true);
    expect(n.closest).toHaveBeenCalledTimes(1);expect(n.closest).toHaveBeenCalledWith(selector);
    expect(n.querySelector).toHaveBeenCalledTimes(1);expect(n.querySelector).toHaveBeenCalledWith(':scope > summary');
    expect(n.contains.mock.calls.map(row=>row[0])).toEqual([n.target,n.disclosure]);
  });
  it.each([[false,true,true,true],[true,false,true,true],[true,true,false,true],[true,true,true,false]] as const)(
    'retains parent Escape for open=%s, exact summary=%s, target inside=%s, detail inside=%s',(openExact,targetIsSummary,targetInside,disclosureInside)=>{
      const n=nodes(openExact,targetIsSummary,targetInside,disclosureInside);
      expect(inspectorPrecisionDuplicateOwnsDrawerEscape('right','Escape',n.panel,n.target)).toBe(false);
    });
  it('does not delegate closed/unrelated details, duplicate field targets, Tab, left drawer or a null event target',()=>{
    const n=nodes();
    expect(inspectorPrecisionDuplicateOwnsDrawerEscape('right','Tab',n.panel,n.target)).toBe(false);
    expect(inspectorPrecisionDuplicateOwnsDrawerEscape('left','Escape',n.panel,n.target)).toBe(false);
    expect(inspectorPrecisionDuplicateOwnsDrawerEscape('right','Escape',n.panel,null)).toBe(false);
    expect(n.closest).not.toHaveBeenCalled();expect(n.contains).not.toHaveBeenCalled();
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


describe('bounded repeated furniture placement', () => {
  const level: Level = { id:'level_ground', name:'1階', elevation:0, height:3.5, locked:false };
  const source={...createFixture('chair',3,3),id:'source',fixtureTypeId:'shared-model-type',assetPresetId:'precise-chair',width:.39,depth:.47,height:.77,manufacturer:'IKEA',model:'806.054.30'};
  function context(overrides: Partial<FixturePlacementContext> = {}): FixturePlacementContext {
    return { project:{...createDefaultProject('restaurant'),frontage:8,depth:8,shellPolygon:undefined}, levelId:level.id,
      levels:[level], fixtures:[source], walls:[], obstacles:[], verticalConnections:[], ...overrides };
  }
  function ids(){ let n=0; return ()=>`copy-${++n}`; }
  it('creates three distinct positioned copies reusing exact model type and dimensions',()=>{
    const ctx=context();
    const before=JSON.stringify(ctx);
    const result=planRepeatedFurniture(source,3,ctx,ids());
    expect(result.ok).toBe(true);
    if(!result.ok) throw new Error('expected copies');
    expect(result.copies).toHaveLength(3);
    expect(result.copies.map(copy=>copy.id)).toEqual(['copy-1','copy-2','copy-3']);
    expect(result.copies.map(copy=>[copy.fixtureTypeId,copy.assetPresetId,copy.width,copy.depth,copy.height])).toEqual(Array.from({length:3},()=>['shared-model-type','precise-chair',.39,.47,.77]));
    const placed=[source,...result.copies];
    for(let i=0;i<placed.length;i++)for(let j=i+1;j<placed.length;j++)
      expect(polygonIntersectionArea(fixturePolygon(placed[i]),fixturePolygon(placed[j]))).toBeLessThanOrEqual(1e-5);
    expect(planRepeatedFurniture(source,3,ctx,ids())).toEqual(result);
    expect(JSON.stringify(ctx)).toBe(before);
  });
  it('abandons the complete batch when the source zone cannot hold every new copy',()=>{
    const hostZone:Zone={id:'small',name:'小さな客席',kind:'dining',levelId:level.id,x:source.x,y:source.y,width:.40,depth:.48,color:'#ccc',locked:false,required:false,notes:''};
    const ctx=context({hostZone,maxCandidates:100});
    const before=JSON.stringify(ctx);
    expect(planRepeatedFurniture(source,2,ctx,ids())).toEqual({ok:false});
    expect(JSON.stringify(ctx)).toBe(before);
  });
  it('rejects unsafe or unbounded repeat requests before creating copies',()=>{
    for(const count of [0,1,5,2.5,Infinity])
      expect(planRepeatedFurniture(source,count,context(),ids())).toEqual({ok:false});
    expect(planRepeatedFurniture({...source,locked:true},2,context(),ids())).toEqual({ok:false});
    expect(planRepeatedFurniture({...source,placementMode:'surface'},2,context(),ids())).toEqual({ok:false});
    expect(planRepeatedFurniture(source,2,context(),()=>source.id)).toEqual({ok:false});
  });
});


describe('explicit countertop placement', () => {
  const support=createFixtureFromPreset(findAssetPreset('tanico-tre-wt180nb')!,3,3);
  const stove=createFixtureFromPreset(findAssetPreset('maruzen-m822e')!,3,3);
  const pos={...createFixture('custom',3,3),width:.30,depth:.25,height:.30,placementMode:'surface' as const};
  it('keeps two surface models contained on the selected table without assuming installation certification',()=>{
    const first=planSurfaceFixtureOnSupport(stove,support,[support]);
    expect(first?.supportFixtureId).toBe(support.id);
    const context=[support,first!];
    const before=JSON.stringify(context);
    const second=planSurfaceFixtureOnSupport(pos,support,context);
    expect(second?.supportFixtureId).toBe(support.id);
    expect(second).toMatchObject({width:.30,depth:.25,height:.30});
    expect(polygonIntersectionArea(fixturePolygon(first!),fixturePolygon(second!))).toBeLessThanOrEqual(1e-5);
    expect(planSurfaceFixtureOnSupport(pos,support,context)).toEqual(second);
    expect(JSON.stringify(context)).toBe(before);
  });
  it('returns no candidate for a full, missing-chain, demolished or cross-floor table',()=>{
    const small={...support,width:stove.width,depth:stove.depth,rotation:0};
    const first=planSurfaceFixtureOnSupport(stove,small,[small]);
    expect(first?.supportFixtureId).toBe(small.id);
    expect(planSurfaceFixtureOnSupport(pos,small,[small,first!])).toBeUndefined();
    for(const invalid of [{...support,phase:'demolish' as const},{...support,levelId:'different'},{...support,placementMode:'surface' as const}]){
      expect(planSurfaceFixtureOnSupport(pos,invalid,[invalid])).toBeUndefined();
    }
  });
});


describe('existing surface fixture support transaction',()=>{
  const tableA={...createFixtureFromPreset(findAssetPreset('tanico-tre-wt180nb')!,3,3),id:'table-a',name:'同型作業台'};
  const tableB={...createFixtureFromPreset(findAssetPreset('tanico-tre-wt180nb')!,6,3),id:'table-b',name:'同型作業台'};
  const stove={...createFixtureFromPreset(findAssetPreset('maruzen-m822e')!,3,3),id:'child',fixtureTypeId:'native-stove-type'};
  const placed=planSurfaceFixtureOnSupport(stove,tableA,[tableA])!;
  const sibling=planSurfaceFixtureOnSupport({...createFixture('custom',6,3),id:'pos',width:.30,depth:.25,height:.30,placementMode:'surface'},tableB,[tableB])!;
  it('repositions onto the exact target ID without overlap or physical/model mutation',()=>{
    const fixtures=[tableA,tableB,placed,sibling];
    const before=JSON.stringify(fixtures);
    const result=planExistingSurfaceSupportChange(fixtures,stove.id,tableB.id,'level_ground');
    expect(result.ok).toBe(true);
    if(!result.ok)throw new Error('expected support change');
    expect(result.changed).toBe(true);
    const moved=result.fixtures.find(item=>item.id==='child')!;
    expect(moved).toMatchObject({supportFixtureId:'table-b',width:stove.width,depth:stove.depth,height:stove.height,fixtureTypeId:'native-stove-type',assetPresetId:stove.assetPresetId});
    expect(polygonIntersectionArea(fixturePolygon(moved),fixturePolygon(sibling))).toBeLessThanOrEqual(1e-5);
    expect(JSON.stringify(fixtures)).toBe(before);
    expect(planExistingSurfaceSupportChange(fixtures,stove.id,tableB.id,'level_ground')).toEqual(result);
  });
  it('does not commit a no-op or expose any partially detached result on failure',()=>{
    const fixtures=[tableA,tableB,placed];
    expect(planExistingSurfaceSupportChange(fixtures,stove.id,tableA.id,'level_ground')).toEqual({ok:true,changed:false,fixtures});
    const failedBefore=JSON.stringify(fixtures);
    for(const targetId of ['missing','child'])
      expect(planExistingSurfaceSupportChange(fixtures,stove.id,targetId,'level_ground')).toEqual({ok:false});
    const tiny={...tableB,width:stove.width,depth:stove.depth};
    const blocker=planSurfaceFixtureOnSupport({...stove,id:'other-stove'},tiny,[tiny])!;
    expect(planExistingSurfaceSupportChange([tableA,tiny,placed,blocker],stove.id,tiny.id,'level_ground')).toEqual({ok:false});
    expect(planExistingSurfaceSupportChange([tableA,{...tableB,levelId:'other'},placed],stove.id,tableB.id,'level_ground')).toEqual({ok:false});
    expect(JSON.stringify(fixtures)).toBe(failedBefore);
  });
  it('permits explicit detach without changing the existing native fixture dimensions or type',()=>{
    const fixtures=[tableA,placed];
    const result=planExistingSurfaceSupportChange(fixtures,stove.id,null,'level_ground');
    expect(result.ok).toBe(true);
    if(!result.ok)throw new Error('expected explicit detach');
    expect(result.fixtures.find(item=>item.id==='child')).toEqual({...placed,supportFixtureId:undefined});
    expect(planExistingSurfaceSupportChange(result.fixtures,stove.id,null,'level_ground')).toMatchObject({ok:true,changed:false});
  });
});


describe('RT-120MNCG-ML deck auto placement contract',()=>{
  it('centers exactly on the rotated actual D600 deck and refuses handle-only fit',()=>{
    const support={...createFixture('custom',1,1),assetPresetId:'hoshizaki-rt120mncgml',placementMode:'floor' as const,width:1.2,depth:.626,height:.8,rotation:30};
    const child={...createFixture('custom',2,2),placementMode:'surface' as const,width:.3,depth:.3,height:.2,rotation:30,levelId:support.levelId};
    const placed=planSurfaceFixtureOnSupport(child,support,[support]);expect(placed).toBeDefined();
    expect(placed!.x+child.width/2).toBeCloseTo(support.x+.6-.013*.5,12);
    expect(placed!.y+child.depth/2).toBeCloseTo(support.y+.313+.013*Math.cos(Math.PI/6),12);
    const over={...child,width:1.2,depth:.626};expect(planSurfaceFixtureOnSupport(over,support,[support])).toBeUndefined();
  });
});
