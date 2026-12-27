import type {
  FacadeGlassType,
  FacadeMaterialPreset,
  FacadeSignIllumination,
  FacadeSpecification,
  FacadeStyle,
} from '../types';
import { validateFacadeAccentTintSourceV1 } from './facadeAccentTintV1';

export const FACADE_MATERIAL_PRESETS = ['warm-stone', 'porcelain', 'brushed-metal', 'timber'] as const satisfies readonly FacadeMaterialPreset[];
export const FACADE_GLASS_TYPES = ['clear-low-e', 'neutral', 'bronze'] as const satisfies readonly FacadeGlassType[];
export const FACADE_SIGN_ILLUMINATIONS = ['none', 'backlit', 'halo', 'projected'] as const satisfies readonly FacadeSignIllumination[];
export const MAX_FACADE_SIGN_CHARACTERS = 48;

export const DEFAULT_FACADE_SPECIFICATION: FacadeSpecification = Object.freeze({
  style: 'contemporary',
  materialPreset: 'warm-stone',
  glassType: 'clear-low-e',
  preferredBayWidth: 1.5,
  maximumBayWidth: 1.8,
  awningProjection: 0.9,
  signBandHeight: 0.62,
  signText: 'STORE',
  signIllumination: 'halo',
  signLetterHeight: 0.42,
  plinthHeight: 0.32,
  targetGlazingRatio: 0.62,
  frameColor: '#24322f',
  panelColor: '#ddd8cc',
  accentColor: '#b9874e',
  glassTint: '#9fc8c8',
});

const FACADE_STYLES = new Set<FacadeStyle>(['contemporary', 'minimal', 'heritage', 'industrial']);
const MATERIAL_PRESETS = new Set<FacadeMaterialPreset>(FACADE_MATERIAL_PRESETS);
const GLASS_TYPES = new Set<FacadeGlassType>(FACADE_GLASS_TYPES);
const SIGN_ILLUMINATIONS = new Set<FacadeSignIllumination>(FACADE_SIGN_ILLUMINATIONS);

function quantized(value: unknown, fallback: number, min: number, max: number): number {
  const finite = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.round(Math.min(max, Math.max(min, finite)) * 1_000) / 1_000;
}

function color(value: unknown, fallback: string): string {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : fallback;
}

function signText(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback;
  const singleLine = value
    .replace(/[\r\n\t]/g, ' ')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
    .trim();
  return [...singleLine].slice(0, MAX_FACADE_SIGN_CHARACTERS).join('');
}

/** Normalizes both persisted input and UI patches to millimetre precision. */
export function normalizeFacadeSpecification(value?: Partial<FacadeSpecification> | null): FacadeSpecification {
  const defaults = DEFAULT_FACADE_SPECIFICATION;
  const authoredAccent = validateFacadeAccentTintSourceV1(value?.authoredAccentTintV1, value?.accentColor);
  const preferredBayWidth = quantized(value?.preferredBayWidth, defaults.preferredBayWidth, 0.6, 6);
  const maximumBayWidth = Math.max(
    preferredBayWidth,
    quantized(value?.maximumBayWidth, defaults.maximumBayWidth, 0.6, 8),
  );
  return {
    style: FACADE_STYLES.has(value?.style as FacadeStyle) ? value!.style! : defaults.style,
    materialPreset: MATERIAL_PRESETS.has(value?.materialPreset as FacadeMaterialPreset)
      ? value!.materialPreset!
      : defaults.materialPreset,
    glassType: GLASS_TYPES.has(value?.glassType as FacadeGlassType) ? value!.glassType! : defaults.glassType,
    preferredBayWidth,
    maximumBayWidth: Math.round(maximumBayWidth * 1_000) / 1_000,
    awningProjection: quantized(value?.awningProjection, defaults.awningProjection, 0, 3.5),
    signBandHeight: quantized(value?.signBandHeight, defaults.signBandHeight, 0.2, 2.4),
    signText: signText(value?.signText, defaults.signText),
    signIllumination: SIGN_ILLUMINATIONS.has(value?.signIllumination as FacadeSignIllumination)
      ? value!.signIllumination!
      : defaults.signIllumination,
    signLetterHeight: quantized(value?.signLetterHeight, defaults.signLetterHeight, 0.15, 1.2),
    plinthHeight: quantized(value?.plinthHeight, defaults.plinthHeight, 0.08, 1.5),
    targetGlazingRatio: quantized(value?.targetGlazingRatio, defaults.targetGlazingRatio, 0.15, 0.92),
    primaryEdgeId: typeof value?.primaryEdgeId === 'string' && value.primaryEdgeId.trim()
      ? value.primaryEdgeId.trim()
      : undefined,
    frameColor: color(value?.frameColor, defaults.frameColor),
    panelColor: color(value?.panelColor, defaults.panelColor),
    accentColor: color(value?.accentColor, defaults.accentColor),
    ...(authoredAccent.ok && authoredAccent.authority ? { authoredAccentTintV1: authoredAccent.authority } : {}),
    glassTint: color(value?.glassTint, defaults.glassTint),
  };
}

export function facadeStyleLabel(style: FacadeStyle): string {
  return ({
    contemporary: 'コンテンポラリー',
    minimal: 'ミニマル',
    heritage: 'クラシック',
    industrial: 'インダストリアル',
  } as const)[style];
}

export function facadeMaterialPresetLabel(preset: FacadeMaterialPreset): string {
  return ({
    'warm-stone': 'ウォームストーン',
    porcelain: '磁器質パネル',
    'brushed-metal': 'ヘアライン金属',
    timber: '木質ルーバー',
  } as const)[preset];
}

export function facadeGlassTypeLabel(glassType: FacadeGlassType): string {
  return ({
    'clear-low-e': '高透過Low-E',
    neutral: 'ニュートラル',
    bronze: 'ブロンズ',
  } as const)[glassType];
}

export function facadeSignIlluminationLabel(illumination: FacadeSignIllumination): string {
  return ({
    none: '照明なし',
    backlit: '内照式',
    halo: 'ハロー発光',
    projected: '投光式',
  } as const)[illumination];
}
