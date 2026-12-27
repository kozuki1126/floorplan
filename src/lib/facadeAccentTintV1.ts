import type { FacadeMaterialProfile } from './facadeMaterialProfiles';
import type { FacadeAccentTintAuthorityV1, StoreProject } from '../types';
export const FACADE_ACCENT_TINT_AUTHORITY_V1 = Object.freeze({
  schemaVersion: 1,
  mode: 'authored-accent-color',
} as const);

type AccentTintSourceResult =
  | Readonly<{ ok: true; authority?: FacadeAccentTintAuthorityV1; tint?: string }>
  | Readonly<{ ok: false; reason: 'invalid-accent-authority' | 'invalid-accent-color' }>;

/** Deliberately does not invent a default tint if explicit authority is malformed. */
export function validateFacadeAccentTintSourceV1(authority: unknown, tint: unknown): AccentTintSourceResult {
  if (authority === undefined) return { ok: true };
  if (!authority || typeof authority !== 'object' || Array.isArray(authority)) {
    return { ok: false, reason: 'invalid-accent-authority' };
  }
  const value = authority as Record<string, unknown>;
  if (Object.keys(value).sort().join('|') !== 'mode|schemaVersion' || value.schemaVersion !== 1 || value.mode !== 'authored-accent-color') {
    return { ok: false, reason: 'invalid-accent-authority' };
  }
  if (typeof tint !== 'string' || !/^#[0-9a-f]{6}$/i.test(tint)) {
    return { ok: false, reason: 'invalid-accent-color' };
  }
  return { ok: true, authority: FACADE_ACCENT_TINT_AUTHORITY_V1, tint: tint.toLowerCase() };
}

/** Profile ID/scalars/maps stay authoritative; only accent base factor uses explicit authored tint. */
export function resolveFacadeAccentRenderTintV1(
  profile: Readonly<FacadeMaterialProfile>,
  source: Extract<AccentTintSourceResult, { ok: true }>,
): Readonly<{
  effectiveTint: string;
  metadata?: Readonly<{
    facadeMaterialTintAuthority: 'authored-accent-v1';
    facadeMaterialAuthoredTint: string;
    facadeMaterialEffectiveTint: string;
  }>;
}> {
  if (profile.role !== 'accent' || source.authority === undefined) {
    return { effectiveTint: profile.baseTint };
  }
  if (source.tint === undefined) throw new Error('Invalid resolved accent authority');
  return {
    effectiveTint: source.tint,
    metadata: {
      facadeMaterialTintAuthority: 'authored-accent-v1',
      facadeMaterialAuthoredTint: source.tint,
      facadeMaterialEffectiveTint: source.tint,
    },
  };
}

/**
 * Explicit authority ON/OFF is a separate discrete design action. Only that
 * transition receives a keyless history commit; ordinary facade color drags
 * and every non-target project patch keep the existing coalescing identity.
 */
export function projectCommitKeyForFacadeAccentV1(
  previous: Pick<StoreProject, 'facade'>,
  patch: Partial<StoreProject>,
): string | undefined {
  const key = `project:${Object.keys(patch).join(',')}`;
  if (!Object.hasOwn(patch, 'facade')) return key;
  const enabled = (facade: StoreProject['facade']): boolean => {
    const source = validateFacadeAccentTintSourceV1(facade?.authoredAccentTintV1, facade?.accentColor);
    return source.ok && source.authority !== undefined;
  };
  return enabled(previous.facade) !== enabled(patch.facade) ? undefined : key;
}
