import { describe, expect, it } from 'vitest';
import type { AssetModel, Underlay } from '../types';
import { removeUnderlayReference } from './underlays';

describe('underlay history safety', () => {
  it('removes only the underlay reference and preserves reusable asset metadata', () => {
    const asset: AssetModel = {
      id: 'asset_shared',
      name: 'shared.png',
      mimeType: 'image/png',
      storageKey: 'blob_shared',
      byteLength: 10,
      updatedAt: '2026-01-01T00:00:00.000Z',
    };
    const underlay: Underlay = {
      id: 'underlay_1',
      name: '下図',
      levelId: 'level_ground',
      assetModelId: asset.id,
      x: 0,
      y: 0,
      scale: 1,
      rotation: 0,
      opacity: 0.5,
      visible: true,
      locked: false,
    };

    const assets = [asset];
    const next = removeUnderlayReference({ underlays: [underlay], assets }, underlay.id);
    expect(next.underlays).toEqual([]);
    expect(next.assets).toBe(assets);
    expect(next.assets).toEqual([asset]);
  });

  it('does not remove a same-id underlay from another level', () => {
    const asset: AssetModel = { id: 'asset', name: 'x.png', mimeType: 'image/png', storageKey: 'blob', byteLength: 1, updatedAt: '2026-01-01T00:00:00.000Z' };
    const base: Underlay = { id: 'duplicate', name: '下図', levelId: 'level_first', assetModelId: asset.id, x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, visible: true, locked: false };
    const other = { ...base, levelId: 'level_second' };

    expect(removeUnderlayReference({ underlays: [base, other], assets: [asset] }, 'duplicate', 'level_second').underlays).toEqual([base]);
  });
});
