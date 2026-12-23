import { describe, expect, it } from 'vitest';
import { fixtureTypeFromFixture } from '../data/architecture';
import { createFixture } from '../data/fixtures';
import type { AssetModel, Underlay } from '../types';
import {
  assignModelAssetToFixture,
  collectFixtureTypeReferences,
  countAssetReferences,
  garbageCollectOrphanFixtureTypes,
  purgeAssetMetadata,
} from './assetLibrary';

const asset = (id: string): AssetModel => ({
  id,
  name: `${id}.glb`,
  mimeType: 'model/gltf-binary',
  storageKey: `blob-${id}`,
  byteLength: 1024,
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const underlay = (assetModelId: string): Underlay => ({
  id: 'underlay-1',
  name: 'reference.png',
  levelId: 'level_ground',
  assetModelId,
  x: 0,
  y: 0,
  scale: 1,
  rotation: 0,
  opacity: 0.5,
  visible: true,
  locked: false,
});

describe('asset library integrity', () => {
  it('counts fixture-type and underlay metadata references', () => {
    const fixture = createFixture('table4', 2, 2);
    const type = { ...fixtureTypeFromFixture(fixture), assetModelId: 'asset-a' };
    const typedFixture = { ...fixture, fixtureTypeId: type.id };

    expect(countAssetReferences({ fixtures: [typedFixture], fixtureTypes: [type], underlays: [underlay('asset-a')] }, 'asset-a')).toBe(2);
    expect(countAssetReferences({ fixtures: [typedFixture], fixtureTypes: [type], underlays: [underlay('asset-a')] }, 'asset-b')).toBe(0);
    expect(countAssetReferences({ fixtures: [], fixtureTypes: [type], underlays: [] }, 'asset-a')).toBe(0);
  });

  it('creates a fixture type when assigning a model to a legacy fixture', () => {
    const fixture = createFixture('table4', 2, 2);
    const next = assignModelAssetToFixture({ fixtures: [fixture], fixtureTypes: [], underlays: [] }, fixture.id, 'asset-a', fixture.levelId);

    expect(next).not.toBeNull();
    expect(next?.fixtures[0].fixtureTypeId).toBe(next?.fixtureTypes[0].id);
    expect(next?.fixtureTypes[0].assetModelId).toBe('asset-a');
  });

  it('clones a shared fixture type so assignment changes only the selected fixture', () => {
    const selected = createFixture('table4', 2, 2);
    const sibling = createFixture('table4', 4, 2);
    const sharedType = { ...fixtureTypeFromFixture(selected), id: 'type-shared', assetModelId: 'asset-old' };
    const fixtures = [selected, sibling].map((fixture) => ({ ...fixture, fixtureTypeId: sharedType.id }));
    const next = assignModelAssetToFixture({ fixtures, fixtureTypes: [sharedType], underlays: [] }, selected.id, 'asset-new', selected.levelId);

    expect(next).not.toBeNull();
    expect(next?.fixtures[0].fixtureTypeId).not.toBe(sharedType.id);
    expect(next?.fixtures[1].fixtureTypeId).toBe(sharedType.id);
    expect(next?.fixtureTypes.find((type) => type.id === sharedType.id)?.assetModelId).toBe('asset-old');
    expect(next?.fixtureTypes.find((type) => type.id === next.fixtures[0].fixtureTypeId)?.assetModelId).toBe('asset-new');
    const [collected] = garbageCollectOrphanFixtureTypes([next!]);
    expect(collected.fixtureTypes).toHaveLength(2);
  });

  it('collects orphan types only after every live and recovery reference disappears', () => {
    const fixture = createFixture('table4', 2, 2);
    const type = { ...fixtureTypeFromFixture(fixture), id: 'type-custom', assetModelId: 'asset-a' };
    const typedFixture = { ...fixture, fixtureTypeId: type.id };
    const orphanState = { fixtures: [], fixtureTypes: [type] };
    const recoveryState = { fixtures: [typedFixture], fixtureTypes: [type] };

    const protectedByHistory = garbageCollectOrphanFixtureTypes([orphanState, recoveryState]);
    expect(protectedByHistory[0]).toBe(orphanState);
    expect(protectedByHistory[1]).toBe(recoveryState);
    expect(collectFixtureTypeReferences([recoveryState])).toEqual(new Set([type.id]));

    const [collected] = garbageCollectOrphanFixtureTypes([orphanState]);
    expect(collected.fixtureTypes).toEqual([]);

    const [protectedBySnapshot] = garbageCollectOrphanFixtureTypes([orphanState], [type.id]);
    expect(protectedBySnapshot).toBe(orphanState);
  });

  it('refuses assignment to a locked or wrong-level fixture', () => {
    const fixture = { ...createFixture('table4', 2, 2), locked: true };
    const state = { fixtures: [fixture], fixtureTypes: [], underlays: [] };

    expect(assignModelAssetToFixture(state, fixture.id, 'asset-a', fixture.levelId)).toBeNull();
    expect(assignModelAssetToFixture({ ...state, fixtures: [{ ...fixture, locked: false }] }, fixture.id, 'asset-a', 'level_other')).toBeNull();
  });

  it('purges asset metadata and all defensive dangling references', () => {
    const fixture = createFixture('table4', 2, 2);
    const referencedType = { ...fixtureTypeFromFixture(fixture), assetModelId: 'asset-a' };
    const untouchedType = { ...fixtureTypeFromFixture(createFixture('shelf', 4, 2)), assetModelId: 'asset-b' };
    const next = purgeAssetMetadata({
      assets: [asset('asset-a'), asset('asset-b')],
      fixtures: [fixture],
      fixtureTypes: [referencedType, untouchedType],
      underlays: [underlay('asset-a')],
    }, 'asset-a');

    expect(next.assets.map((item) => item.id)).toEqual(['asset-b']);
    expect(next.fixtureTypes[0].assetModelId).toBeUndefined();
    expect(next.fixtureTypes[1].assetModelId).toBe('asset-b');
    expect(next.underlays).toHaveLength(0);
  });
});
