import type { FacadeGlassType, FacadeMaterialPreset } from '../types';

/** Stable role order shared by future realtime rendering and offline exporters. */
export const FACADE_MATERIAL_ROLES = [
  'panel',
  'frame',
  'accent',
  'glass',
  'gasket',
  'metal',
  'soffit',
] as const;

export type FacadeMaterialRole = typeof FACADE_MATERIAL_ROLES[number];

export interface FacadeMaterialProfile {
  /** Versioned, deterministic identifier suitable for GLB material extras. */
  id: string;
  preset: FacadeMaterialPreset;
  role: FacadeMaterialRole;
  glassType?: FacadeGlassType;
  baseTint: string;
  roughness: number;
  metalness: number;
  clearcoat: number;
  environmentIntensity: number;
  microstructureProfile: string;
  microstructureSeed: number;
}

type ProfileScalars = Pick<
  FacadeMaterialProfile,
  'baseTint' | 'roughness' | 'metalness' | 'clearcoat' | 'environmentIntensity' | 'microstructureProfile'
>;

type OpaqueFacadeRole = Exclude<FacadeMaterialRole, 'glass'>;

const PRESET_PROFILES: Record<FacadeMaterialPreset, Record<OpaqueFacadeRole, ProfileScalars>> = {
  'warm-stone': {
    panel: profile('#cbbda7', 0.78, 0.02, 0.08, 0.72, 'fine-honed-stone'),
    frame: profile('#4a4640', 0.34, 0.72, 0.18, 0.92, 'powder-coat-fine'),
    accent: profile('#aa7850', 0.42, 0.28, 0.24, 0.96, 'patinated-bronze'),
    gasket: profile('#171817', 0.88, 0.02, 0.02, 0.38, 'epdm-matte'),
    metal: profile('#8c8982', 0.27, 0.91, 0.22, 1.04, 'brushed-linear'),
    soffit: profile('#b7aa94', 0.7, 0.02, 0.06, 0.68, 'mineral-fine'),
  },
  porcelain: {
    panel: profile('#ddd9d0', 0.32, 0.01, 0.3, 0.92, 'porcelain-speckle'),
    frame: profile('#343a3b', 0.3, 0.76, 0.2, 0.98, 'anodized-satin'),
    accent: profile('#879392', 0.28, 0.68, 0.26, 1.02, 'anodized-satin'),
    gasket: profile('#171a1a', 0.9, 0.01, 0.01, 0.36, 'epdm-matte'),
    metal: profile('#a5aaa9', 0.22, 0.94, 0.28, 1.08, 'brushed-linear'),
    soffit: profile('#ece8de', 0.4, 0.01, 0.18, 0.84, 'porcelain-fine'),
  },
  'brushed-metal': {
    panel: profile('#8f9798', 0.24, 0.86, 0.24, 1.12, 'brushed-linear-wide'),
    frame: profile('#2f3536', 0.22, 0.9, 0.2, 1.06, 'brushed-linear-fine'),
    accent: profile('#b28b55', 0.25, 0.84, 0.3, 1.14, 'brushed-linear-cross'),
    gasket: profile('#131616', 0.92, 0.01, 0.01, 0.34, 'epdm-matte'),
    metal: profile('#b2b8b8', 0.18, 0.96, 0.32, 1.18, 'brushed-linear-fine'),
    soffit: profile('#747d7e', 0.3, 0.76, 0.18, 0.96, 'micro-perforated-metal'),
  },
  timber: {
    panel: profile('#a36f42', 0.58, 0.01, 0.2, 0.78, 'quarter-sawn-timber'),
    frame: profile('#34302b', 0.4, 0.56, 0.16, 0.88, 'powder-coat-fine'),
    accent: profile('#c18b54', 0.46, 0.03, 0.28, 0.86, 'end-grain-timber'),
    gasket: profile('#171614', 0.9, 0.01, 0.01, 0.34, 'epdm-matte'),
    metal: profile('#77746e', 0.3, 0.88, 0.2, 1, 'brushed-linear'),
    soffit: profile('#c49767', 0.62, 0.01, 0.16, 0.76, 'slatted-timber'),
  },
};

const GLASS_PROFILES: Record<FacadeGlassType, ProfileScalars> = {
  'clear-low-e': profile('#c5e3e4', 0.055, 0, 0.92, 1.28, 'low-e-subtle-wave'),
  neutral: profile('#9fb4b5', 0.075, 0, 0.88, 1.18, 'neutral-float-wave'),
  bronze: profile('#8f7864', 0.085, 0, 0.86, 1.12, 'bronze-float-wave'),
};

function profile(
  baseTint: string,
  roughness: number,
  metalness: number,
  clearcoat: number,
  environmentIntensity: number,
  microstructureProfile: string,
): ProfileScalars {
  return { baseTint, roughness, metalness, clearcoat, environmentIntensity, microstructureProfile };
}

/** Returns the same ID for the same semantic material, independent of source-array order. */
export function facadeMaterialProfileId(
  preset: FacadeMaterialPreset,
  role: FacadeMaterialRole,
  glassType: FacadeGlassType = 'clear-low-e',
): string {
  return `facade-pbr-v1:${preset}:${role}${role === 'glass' ? `:${glassType}` : ''}`;
}

export function resolveFacadeMaterialProfile(
  preset: FacadeMaterialPreset,
  role: FacadeMaterialRole,
  glassType: FacadeGlassType = 'clear-low-e',
): Readonly<FacadeMaterialProfile> {
  const id = facadeMaterialProfileId(preset, role, glassType);
  const scalars = role === 'glass' ? GLASS_PROFILES[glassType] : PRESET_PROFILES[preset][role];
  return Object.freeze({
    id,
    preset,
    role,
    ...(role === 'glass' ? { glassType } : {}),
    ...scalars,
    microstructureSeed: stableSeed(id),
  });
}

/** Complete role schedule in a fixed order for deterministic render/export integration. */
export function resolveFacadeMaterialProfiles(
  preset: FacadeMaterialPreset,
  glassType: FacadeGlassType = 'clear-low-e',
): Readonly<Record<FacadeMaterialRole, Readonly<FacadeMaterialProfile>>> {
  return Object.freeze(Object.fromEntries(FACADE_MATERIAL_ROLES.map((role) => [
    role,
    resolveFacadeMaterialProfile(preset, role, glassType),
  ])) as Record<FacadeMaterialRole, Readonly<FacadeMaterialProfile>>);
}

function stableSeed(value: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}
