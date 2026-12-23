import type { AssetModel, Underlay } from '../types';

export function removeUnderlayReference(
  state: { underlays: Underlay[]; assets: AssetModel[] },
  underlayId: string,
  levelId?: string,
): { underlays: Underlay[]; assets: AssetModel[] } {
  return {
    underlays: state.underlays.filter((underlay) => underlay.id !== underlayId || (levelId !== undefined && underlay.levelId !== levelId)),
    assets: state.assets,
  };
}
