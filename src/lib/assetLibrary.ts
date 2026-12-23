import { fixtureTypeFromFixture } from '../data/architecture';
import type { AssetModel, Fixture, FixtureTypeDefinition, Underlay } from '../types';
import { uid } from '../types';

export interface AssetReferenceState {
  fixtures: Fixture[];
  fixtureTypes: FixtureTypeDefinition[];
  underlays: Underlay[];
}

export type AssetAssignableState = AssetReferenceState;

export function countAssetReferences(state: AssetReferenceState, assetId: string): number {
  const fixtureTypeIds = new Set(state.fixtureTypes
    .filter((type) => type.assetModelId === assetId)
    .map((type) => type.id));
  return state.fixtures.filter((fixture) => fixture.fixtureTypeId && fixtureTypeIds.has(fixture.fixtureTypeId)).length
    + state.underlays.filter((underlay) => underlay.assetModelId === assetId).length;
}

export function collectFixtureTypeReferences(
  states: readonly Pick<AssetReferenceState, 'fixtures'>[],
): Set<string> {
  const references = new Set<string>();
  states.forEach((state) => state.fixtures.forEach((fixture) => {
    if (fixture.fixtureTypeId) references.add(fixture.fixtureTypeId);
  }));
  return references;
}

/**
 * Remove type definitions only when no live, undo/redo, or externally protected
 * document can recover a fixture that points at them.
 */
export function garbageCollectOrphanFixtureTypes<T extends Pick<AssetReferenceState, 'fixtures' | 'fixtureTypes'>>(
  states: readonly T[],
  protectedTypeIds: Iterable<string> = [],
): T[] {
  const referencedTypeIds = collectFixtureTypeReferences(states);
  for (const id of protectedTypeIds) referencedTypeIds.add(id);
  return states.map((state) => {
    const fixtureTypes = state.fixtureTypes.filter((type) => referencedTypeIds.has(type.id));
    return fixtureTypes.length === state.fixtureTypes.length ? state : { ...state, fixtureTypes };
  });
}

export function assignModelAssetToFixture(
  state: AssetAssignableState,
  fixtureId: string,
  assetId: string,
  levelId?: string,
): AssetAssignableState | null {
  const fixture = state.fixtures.find((item) => item.id === fixtureId && (levelId === undefined || item.levelId === levelId));
  if (!fixture || fixture.locked) return null;
  const existingType = fixture.fixtureTypeId
    ? state.fixtureTypes.find((type) => type.id === fixture.fixtureTypeId)
    : undefined;
  if (existingType?.assetModelId === assetId) return state;

  const typeUsers = existingType
    ? state.fixtures.filter((item) => item.fixtureTypeId === existingType.id).length
    : 0;
  if (existingType && typeUsers <= 1) {
    return {
      ...state,
      fixtureTypes: state.fixtureTypes.map((type) => type.id === existingType.id ? { ...type, assetModelId: assetId } : type),
    };
  }

  // Shared types are cloned so "selected fixture" assignment never changes sibling fixtures.
  const createdType: FixtureTypeDefinition = existingType
    ? { ...existingType, id: uid('fixture_type'), assetModelId: assetId }
    : { ...fixtureTypeFromFixture(fixture), assetModelId: assetId };
  return {
    ...state,
    fixtureTypes: [...state.fixtureTypes, createdType],
    fixtures: state.fixtures.map((item) => item.id === fixture.id ? { ...item, fixtureTypeId: createdType.id } : item),
  };
}

/** Purge metadata and defensive dangling references after external blob deletion. */
export function purgeAssetMetadata<T extends AssetReferenceState & { assets: AssetModel[] }>(state: T, assetId: string): T {
  return {
    ...state,
    assets: state.assets.filter((asset) => asset.id !== assetId),
    fixtureTypes: state.fixtureTypes.map((type) => {
      if (type.assetModelId !== assetId) return type;
      const next = { ...type };
      delete next.assetModelId;
      return next;
    }),
    underlays: state.underlays.filter((underlay) => underlay.assetModelId !== assetId),
  };
}
