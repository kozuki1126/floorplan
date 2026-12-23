import * as THREE from 'three';
import { installRgba8MipChain } from './textureMipChain';

export type ProceduralPbrProfile = 'terrazzo' | 'timber' | 'fabric' | 'brushed-metal' | 'ceramic';

export type ProceduralMaterialPreset = Readonly<{
  tileMeters: readonly [number, number];
  roughnessRange: readonly [number, number];
  metalnessRange: readonly [number, number];
  normalScale: readonly [number, number];
  envMapIntensity: number;
  specularIntensity: number;
  anisotropy: number;
  sheen: number;
  sheenRoughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
}>;

function materialPreset(value: ProceduralMaterialPreset): ProceduralMaterialPreset {
  return Object.freeze(value);
}

/**
 * Real-world repeat and physically separated response targets for the five hero finishes.
 * Albedo values only describe pigment/aggregate/fibre variation; no light or shadow is baked in.
 */
export const PROCEDURAL_PBR_PRESETS: Readonly<Record<ProceduralPbrProfile, ProceduralMaterialPreset>> = Object.freeze({
  terrazzo: materialPreset({
    tileMeters: [1.2, 1.2],
    roughnessRange: [0.54, 0.76],
    metalnessRange: [0, 0],
    normalScale: [0.14, 0.14],
    envMapIntensity: 0.96,
    specularIntensity: 0.58,
    anisotropy: 0,
    sheen: 0,
    sheenRoughness: 1,
    clearcoat: 0.08,
    clearcoatRoughness: 0.42,
  }),
  timber: materialPreset({
    tileMeters: [1.2, 0.22],
    roughnessRange: [0.44, 0.62],
    metalnessRange: [0, 0.015],
    normalScale: [0.32, 0.21],
    envMapIntensity: 0.92,
    specularIntensity: 0.44,
    anisotropy: 0.72,
    sheen: 0,
    sheenRoughness: 1,
    clearcoat: 0.08,
    clearcoatRoughness: 0.4,
  }),
  fabric: materialPreset({
    tileMeters: [0.12, 0.12],
    roughnessRange: [0.9, 0.98],
    metalnessRange: [0, 0],
    normalScale: [0.42, 0.42],
    envMapIntensity: 0.28,
    specularIntensity: 0.18,
    anisotropy: 0.08,
    sheen: 0.62,
    sheenRoughness: 0.88,
    clearcoat: 0,
    clearcoatRoughness: 1,
  }),
  'brushed-metal': materialPreset({
    tileMeters: [0.32, 0.055],
    roughnessRange: [0.18, 0.3],
    metalnessRange: [0.88, 0.96],
    normalScale: [0.055, 0.16],
    envMapIntensity: 1.72,
    specularIntensity: 1,
    anisotropy: 1,
    sheen: 0,
    sheenRoughness: 1,
    clearcoat: 0,
    clearcoatRoughness: 1,
  }),
  ceramic: materialPreset({
    tileMeters: [0.3, 0.3],
    roughnessRange: [0.12, 0.22],
    metalnessRange: [0, 0],
    normalScale: [0.025, 0.025],
    envMapIntensity: 1.34,
    specularIntensity: 1,
    anisotropy: 0,
    sheen: 0,
    sheenRoughness: 1,
    clearcoat: 0.72,
    clearcoatRoughness: 0.11,
  }),
});

/** Final rendered-frame acceptance targets; evaluated at the reference close-up scale. */
export const PROCEDURAL_PBR_SCREEN_GATES = Object.freeze({
  referenceSurfacePixels: Object.freeze({ tabletop: [320, 420] as const, chair: [140, 210] as const }),
  highlightRatio95ToMedian: Object.freeze({
    'brushed-metal': [1.7, Number.POSITIVE_INFINITY] as const,
    ceramic: [1.3, 1.62] as const,
    timber: [1.08, 1.24] as const,
    fabric: [1, 1.08] as const,
  }),
  metalHighlightWidthPixels: [3, 10] as const,
  timberGrainCyclesPer100Pixels: [3, 8] as const,
  fabricMicroContrastPercent: [1.5, 4] as const,
  terrazzoSpeckDiameterPixels: [1, 3] as const,
  terrazzoSpecksPer100SquarePixels: [6, 14] as const,
  maximumWhiteClipFraction: 0.005,
});

/** Macro response remains classifiable after mipmapping removes fine texture at hero distance. */
export const PROCEDURAL_PBR_MACRO_RESPONSE_GATES = Object.freeze({
  minimumEnvironmentRatio: Object.freeze({
    metalToFabric: 5.5,
    ceramicToTimber: 1.4,
    timberToFabric: 3.2,
  }),
  minimumMeanRoughnessGap: Object.freeze({
    fabricToTimber: 0.34,
    timberToMetal: 0.24,
    metalToCeramic: 0.045,
  }),
  minimumNormalScaleGap: Object.freeze({
    fabricToTimber: 0.09,
    timberToMetal: 0.14,
    metalToCeramic: 0.025,
  }),
});

export type ProceduralMaterialMapData = Readonly<{
  profile: ProceduralPbrProfile;
  size: number;
  albedo: Uint8Array;
  roughness: Uint8Array;
  normal: Uint8Array;
  metalness: Uint8Array;
  /** Standard ORM packing: R=AO(white), G=roughness, B=metalness. */
  surface: Uint8Array;
}>;

export type ProceduralMaterialTextureSet = Readonly<{
  profile: ProceduralPbrProfile;
  size: number;
  repeat: THREE.Vector2;
  albedo: THREE.DataTexture;
  roughness: THREE.DataTexture;
  normal: THREE.DataTexture;
  metalness: THREE.DataTexture;
  dispose: () => void;
}>;

export type ProceduralMaterialTextureSources = Readonly<{
  albedo: THREE.DataTexture;
  roughness: THREE.DataTexture;
  normal: THREE.DataTexture;
  metalness: THREE.DataTexture;
}>;

export type ProceduralMaterialTextureOptions = Readonly<{
  size?: number;
  maxAnisotropy?: number;
  repeat?: readonly [number, number];
  /** Canonical source textures; clones retain exact per-material UV transforms without reuploading pixels. */
  sourceTextures?: ProceduralMaterialTextureSources;
  /** Renderer-owned exact wrappers used by warm viewport rebuilds. */
  textures?: ProceduralMaterialTextureSources;
}>;

export type ProceduralMaterialBinding<T extends THREE.MeshStandardMaterial> = Readonly<{
  material: T;
  textures: ProceduralMaterialTextureSet;
  /** Detaches only maps owned by this binding, then releases their GPU resources. */
  dispose: () => void;
}>;

type Wave = Readonly<{ x: number; y: number; phase: number; amplitude: number }>;
type TerrazzoChip = Readonly<{
  u: number;
  v: number;
  radiusU: number;
  radiusV: number;
  cosine: number;
  sine: number;
  color: readonly [number, number, number];
  roughness: number;
  height: number;
}>;
type MutableSurfaceSample = {
  red: number;
  green: number;
  blue: number;
  roughness: number;
  metalness: number;
  height: number;
};

const MIN_TEXTURE_SIZE = 32;
const MAX_TEXTURE_SIZE = 512;
const TAU = Math.PI * 2;
const materialMapDataCache = new Map<string, ProceduralMaterialMapData>();
const materialTextureSourceCache = new Map<string, ProceduralMaterialTextureSources>();

const TERRAZZO_CHIP_PALETTE = Object.freeze([
  [211, 209, 204],
  [198, 201, 199],
  [224, 217, 209],
  [190, 190, 187],
  [229, 225, 217],
] as const);

export function proceduralMaterialRepeatForDimensions(
  profile: ProceduralPbrProfile,
  widthMeters: number,
  heightMeters: number,
): [number, number] {
  const [tileWidth, tileHeight] = PROCEDURAL_PBR_PRESETS[profile].tileMeters;
  return [
    Math.max(0.5, finiteMagnitude(widthMeters) / tileWidth),
    Math.max(0.5, finiteMagnitude(heightMeters) / tileHeight),
  ];
}

/** Generates fresh, deterministic CPU maps. Callers may safely mutate the returned arrays. */
export function generateProceduralMaterialMapData(
  profile: ProceduralPbrProfile,
  requestedSize = 256,
): ProceduralMaterialMapData {
  const size = normalizeTextureSize(requestedSize);
  const period = size - 1;
  const pixelCount = size * size;
  const albedo = new Uint8Array(pixelCount * 4);
  const roughness = new Uint8Array(pixelCount * 4);
  const metalness = new Uint8Array(pixelCount * 4);
  const surface = new Uint8Array(pixelCount * 4);
  const normal = new Uint8Array(pixelCount * 4);
  const heights = new Float32Array(pixelCount);
  const broadWaves = makePeriodicWaves(hashString(`${profile}:broad`), 4, 1, 5);
  const fineWaves = makePeriodicWaves(hashString(`${profile}:fine`), 5, 4, 17);
  const chips = profile === 'terrazzo' ? makeTerrazzoChips(hashString('floorplan:terrazzo:aggregate'), 11) : [];
  // Reuse one scalar record for the whole tile. A 512px floor contains 261k logical samples;
  // allocating an object plus RGB tuple for each one caused long GC pauses during quality-mode
  // switches even though the generated bytes themselves are deterministic and cacheable.
  const sample: MutableSurfaceSample = { red: 0, green: 0, blue: 0, roughness: 0, metalness: 0, height: 0 };

  for (let y = 0; y < period; y += 1) {
    const v = y / period;
    for (let x = 0; x < period; x += 1) {
      const u = x / period;
      const broad = periodicField(u, v, broadWaves);
      const fine = periodicField(u, v, fineWaves);
      writeSurfaceSample(profile, u, v, broad, fine, chips, period, sample);
      const offset = (y * size + x) * 4;
      writeColor(albedo, offset, sample.red, sample.green, sample.blue);
      writeScalar(roughness, offset, sample.roughness * 255);
      writeScalar(metalness, offset, sample.metalness * 255);
      writePackedSurface(surface, offset, sample.roughness * 255, sample.metalness * 255);
      heights[y * size + x] = sample.height;
    }
  }

  sealScalarTileEdges(heights, size);
  sealRgbaTileEdges(albedo, size);
  sealRgbaTileEdges(roughness, size);
  sealRgbaTileEdges(metalness, size);
  sealRgbaTileEdges(surface, size);
  createNormalMap(profile, heights, normal, size);
  sealRgbaTileEdges(normal, size);

  return { profile, size, albedo, roughness, normal, metalness, surface };
}

/**
 * Creates independently disposable texture wrappers over immutable canonical Sources. Three.js
 * reference-counts one WebGL texture per Source/sampler key, so identical viewport, floor and
 * export maps upload once per renderer while each scene can still release its own wrapper.
 */
export function createProceduralMaterialTextureSet(
  profile: ProceduralPbrProfile,
  options: ProceduralMaterialTextureOptions = {},
): ProceduralMaterialTextureSet {
  const size = normalizeTextureSize(options.size ?? 256);
  const repeat = new THREE.Vector2(
    Math.max(0.25, finiteMagnitude(options.repeat?.[0] ?? 1)),
    Math.max(0.25, finiteMagnitude(options.repeat?.[1] ?? 1)),
  );
  const anisotropy = THREE.MathUtils.clamp(Math.round(options.maxAnisotropy ?? 1), 1, 16);
  const canonicalSources = options.sourceTextures ?? canonicalMaterialTextureSources(profile, size);
  const textureFor = (
    role: 'albedo' | 'normal',
  ): THREE.DataTexture => {
    const exact = options.textures?.[role];
    if (exact) return exact;
    const texture = canonicalSources[role].clone();
    texture.repeat.copy(repeat);
    texture.anisotropy = anisotropy;
    return texture;
  };
  const albedo = textureFor('albedo');
  const normal = textureFor('normal');
  let roughness: THREE.DataTexture;
  let metalness: THREE.DataTexture;
  if (options.textures) {
    // Exact warm-pool wrappers are authoritative even for a legacy caller that supplies separate
    // roughness and metalness Sources. Substituting packed canonical bytes would alter the asset.
    roughness = options.textures.roughness;
    metalness = options.textures.metalness;
  } else if (options.sourceTextures && options.sourceTextures.roughness !== options.sourceTextures.metalness) {
    roughness = options.sourceTextures.roughness.clone();
    metalness = options.sourceTextures.metalness.clone();
  } else {
    const surface = canonicalSources.roughness.clone();
    roughness = surface;
    metalness = surface;
  }
  new Set([roughness, metalness]).forEach((texture) => {
    texture.repeat.copy(repeat);
    texture.anisotropy = anisotropy;
  });
  let disposed = false;
  return Object.freeze({
    profile,
    size,
    repeat,
    albedo,
    roughness,
    normal,
    metalness,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      new Set([albedo, roughness, normal, metalness]).forEach((texture) => {
        if (!texture.userData.sharedResource) texture.dispose();
      });
    },
  });
}

/**
 * Applies a complete PBR response without disposing pre-existing maps, which may be shared.
 * The returned binding owns three wrappers (albedo, normal and packed surface) and can
 * detach/dispose them safely. Roughness and metalness deliberately alias the packed surface map.
 */
export function bindProceduralMaterialMaps<T extends THREE.MeshStandardMaterial>(
  material: T,
  profile: ProceduralPbrProfile,
  widthMeters: number,
  heightMeters: number,
  options: Omit<ProceduralMaterialTextureOptions, 'repeat'> = {},
): ProceduralMaterialBinding<T> {
  const preset = PROCEDURAL_PBR_PRESETS[profile];
  const repeat = proceduralMaterialRepeatForDimensions(profile, widthMeters, heightMeters);
  const textures = createProceduralMaterialTextureSet(profile, { ...options, repeat });
  material.map = textures.albedo;
  material.roughnessMap = textures.roughness;
  material.normalMap = textures.normal;
  material.metalnessMap = textures.metalness;
  material.roughness = 1;
  material.metalness = profile === 'brushed-metal' ? 1 : preset.metalnessRange[1];
  material.normalScale.set(preset.normalScale[0], preset.normalScale[1]);
  material.envMapIntensity = preset.envMapIntensity;
  if (material instanceof THREE.MeshPhysicalMaterial) {
    material.specularIntensity = preset.specularIntensity;
    material.anisotropy = preset.anisotropy;
    material.anisotropyRotation = 0;
    material.sheen = preset.sheen;
    material.sheenRoughness = preset.sheenRoughness;
    material.clearcoat = preset.clearcoat;
    material.clearcoatRoughness = preset.clearcoatRoughness;
    if (profile === 'ceramic') material.ior = 1.52;
  }
  material.userData = {
    ...material.userData,
    proceduralPbrProfile: profile,
    proceduralPbrResolution: textures.size,
    proceduralPbrTileMeters: preset.tileMeters,
    proceduralPbrRepeat: repeat,
    albedoContainsLighting: false,
    proceduralPbrResourceOwnership: 'binding',
    proceduralPbrScreenGate: PROCEDURAL_PBR_SCREEN_GATES,
    proceduralPbrMacroResponseGate: PROCEDURAL_PBR_MACRO_RESPONSE_GATES,
  };
  material.needsUpdate = true;
  let disposed = false;
  return Object.freeze({
    material,
    textures,
    dispose: () => {
      if (disposed) return;
      disposed = true;
      if (material.map === textures.albedo) material.map = null;
      if (material.roughnessMap === textures.roughness) material.roughnessMap = null;
      if (material.normalMap === textures.normal) material.normalMap = null;
      if (material.metalnessMap === textures.metalness) material.metalnessMap = null;
      material.needsUpdate = true;
      textures.dispose();
    },
  });
}

export function clearProceduralMaterialMapCache(): void {
  materialMapDataCache.clear();
  const sources = new Set<THREE.DataTexture>();
  materialTextureSourceCache.forEach((set) => {
    sources.add(set.albedo);
    sources.add(set.roughness);
    sources.add(set.normal);
    sources.add(set.metalness);
  });
  sources.forEach((texture) => texture.dispose());
  materialTextureSourceCache.clear();
}

export function proceduralMaterialMapCacheSize(): number {
  return materialMapDataCache.size;
}

/**
 * Warms only immutable CPU source bytes; no Texture/WebGL resource is created. Viewports can call
 * this from an idle slice so the first detailed render does not generate a full PBR tile inside the
 * quality-toggle interaction.
 */
export function prewarmProceduralMaterialMapData(
  profile: ProceduralPbrProfile,
  requestedSize = 256,
): number {
  const size = normalizeTextureSize(requestedSize);
  cachedMaterialMapData(profile, size);
  return size;
}

function normalizeTextureSize(requestedSize: number): number {
  if (!Number.isFinite(requestedSize)) return 256;
  return THREE.MathUtils.clamp(Math.round(requestedSize), MIN_TEXTURE_SIZE, MAX_TEXTURE_SIZE);
}

function cachedMaterialMapData(profile: ProceduralPbrProfile, size: number): ProceduralMaterialMapData {
  const key = `${profile}:${size}`;
  const cached = materialMapDataCache.get(key);
  if (cached) return cached;
  const generated = generateProceduralMaterialMapData(profile, size);
  materialMapDataCache.set(key, generated);
  return generated;
}

function canonicalMaterialTextureSources(
  profile: ProceduralPbrProfile,
  size: number,
): ProceduralMaterialTextureSources {
  const key = `${profile}:${size}`;
  const cached = materialTextureSourceCache.get(key);
  if (cached) return cached;
  const source = cachedMaterialMapData(profile, size);
  const repeat = new THREE.Vector2(1, 1);
  const albedo = dataTexture(source.albedo, size, profile, 'albedo', THREE.SRGBColorSpace, repeat, 1);
  const normal = dataTexture(source.normal, size, profile, 'normal', THREE.NoColorSpace, repeat, 1);
  const surface = dataTexture(source.surface, size, profile, 'surface', THREE.NoColorSpace, repeat, 1);
  [albedo, normal, surface].forEach((texture) => {
    texture.userData = { ...texture.userData, proceduralCanonicalTextureSource: true };
  });
  const result = Object.freeze({ albedo, roughness: surface, normal, metalness: surface });
  materialTextureSourceCache.set(key, result);
  return result;
}

function dataTexture(
  data: Uint8Array,
  size: number,
  profile: ProceduralPbrProfile,
  role: 'albedo' | 'normal' | 'surface',
  colorSpace: THREE.ColorSpace,
  repeat: THREE.Vector2,
  anisotropy: number,
): THREE.DataTexture {
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.name = `ProceduralPBR_${profile}_${role}`;
  texture.colorSpace = colorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.copy(repeat);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  texture.userData = {
    proceduralPbrProfile: profile,
    proceduralPbrMapRole: role,
    proceduralPbrResolution: size,
    deterministic: true,
    tileable: true,
    albedoContainsLighting: role === 'albedo' ? false : undefined,
    proceduralPbrPackedChannels: role === 'surface'
      ? Object.freeze({ red: 'ambient-occlusion-white', green: 'roughness', blue: 'metalness' })
      : undefined,
  };
  return installRgba8MipChain(
    texture,
    role === 'albedo' ? 'srgb-color' : role === 'normal' ? 'tangent-normal' : 'linear-data',
    true,
  );
}

function writeSurfaceSample(
  profile: ProceduralPbrProfile,
  u: number,
  v: number,
  broad: number,
  fine: number,
  chips: readonly TerrazzoChip[],
  period: number,
  target: MutableSurfaceSample,
): void {
  if (profile === 'terrazzo') {
    let chipStrength = 0;
    let chip: TerrazzoChip | undefined;
    for (const candidate of chips) {
      const deltaU = toroidalDelta(u, candidate.u);
      const deltaV = toroidalDelta(v, candidate.v);
      const rotatedU = deltaU * candidate.cosine - deltaV * candidate.sine;
      const rotatedV = deltaU * candidate.sine + deltaV * candidate.cosine;
      const distance = (rotatedU / candidate.radiusU) ** 2 + (rotatedV / candidate.radiusV) ** 2;
      const strength = 1 - smoothstep(0.58, 1, distance);
      if (strength > chipStrength) {
        chipStrength = strength;
        chip = candidate;
      }
    }
    const matrixRed = 239 + broad * 2.4 + fine * 0.8;
    const matrixGreen = 237 + broad * 2.2 + fine * 0.7;
    const matrixBlue = 232 + broad * 1.9 + fine * 0.6;
    target.red = lerp(matrixRed, chip?.color[0] ?? matrixRed, chipStrength);
    target.green = lerp(matrixGreen, chip?.color[1] ?? matrixGreen, chipStrength);
    target.blue = lerp(matrixBlue, chip?.color[2] ?? matrixBlue, chipStrength);
    target.roughness = clamp(0.68 + broad * 0.025 + fine * 0.012 + ((chip?.roughness ?? 0.68) - 0.68) * chipStrength, 0.54, 0.76);
    target.metalness = 0;
    target.height = 0.5 + broad * 0.008 + fine * 0.003 + (chip?.height ?? 0) * chipStrength;
    return;
  }

  if (profile === 'timber') {
    const grainCoordinate = v * 3 + Math.sin(TAU * u) * 0.22 + Math.sin(TAU * u * 3 + 0.7) * 0.055;
    const grain = Math.sin(TAU * grainCoordinate);
    const pore = Math.sin(TAU * (v * 7 + u * 2) + broad * 0.8);
    const curl = Math.sin(TAU * (v * 4 - u) + Math.sin(TAU * u * 2) * 0.7);
    const pigment = grain * 8 + pore * 2 + curl * 1.8 + broad * 1.8;
    target.red = 224 + pigment;
    target.green = 203 + pigment * 0.82;
    target.blue = 177 + pigment * 0.62;
    target.roughness = clamp(0.53 + broad * 0.04 + Math.abs(pore) * 0.032 - grain * 0.014, 0.44, 0.62);
    target.metalness = 0;
    target.height = 0.5 + grain * 0.045 + pore * 0.012 + curl * 0.01;
    return;
  }

  if (profile === 'fabric') {
    const weaveFrequency = Math.max(8, Math.min(28, Math.floor(period / 5)));
    const warp = Math.sin(TAU * u * weaveFrequency);
    const weft = Math.sin(TAU * v * weaveFrequency);
    const overUnder = warp * weft;
    const fibre = Math.sin(TAU * (u + v) * weaveFrequency * 0.5);
    const pigment = overUnder * 2.4 + fibre * 1.2 + broad * 0.8;
    target.red = 242 + pigment;
    target.green = 243 + pigment;
    target.blue = 240 + pigment * 0.92;
    target.roughness = clamp(0.94 + Math.abs(overUnder) * 0.028 + fine * 0.012, 0.9, 0.98);
    target.metalness = 0;
    target.height = 0.5 + warp * 0.045 + weft * 0.045 + overUnder * 0.018;
    return;
  }

  if (profile === 'brushed-metal') {
    const brushFrequency = Math.max(12, Math.min(52, Math.floor(period / 4)));
    const brush = Math.sin(TAU * v * brushFrequency + broad * 0.18);
    const hairline = Math.sin(TAU * v * Math.max(5, brushFrequency - 3) + 1.1);
    const pigment = brush * 1.9 + hairline * 0.8 + fine * 0.7;
    target.red = 229 + pigment;
    target.green = 231 + pigment;
    target.blue = 232 + pigment;
    target.roughness = clamp(0.24 + brush * 0.04 + hairline * 0.015 + fine * 0.01, 0.18, 0.3);
    target.metalness = clamp(0.925 + broad * 0.018 + fine * 0.008, 0.88, 0.96);
    target.height = 0.5 + brush * 0.022 + hairline * 0.008;
    return;
  }

  const glaze = Math.sin(TAU * (u * 2 + v * 2) + 0.4) * 0.55 + broad * 0.45;
  target.red = 249 + glaze;
  target.green = 248 + glaze;
  target.blue = 245 + glaze * 0.9;
  target.roughness = clamp(0.17 + broad * 0.035 + fine * 0.014, 0.12, 0.22);
  target.metalness = 0;
  target.height = 0.5 + glaze * 0.004;
}

function createNormalMap(
  profile: ProceduralPbrProfile,
  heights: Float32Array,
  target: Uint8Array,
  size: number,
): void {
  const period = size - 1;
  const strength = profile === 'terrazzo' ? 0.2
    : profile === 'timber' ? 0.15
      : profile === 'fabric' ? 0.07
        : profile === 'brushed-metal' ? 0.012
          : 0.04;
  const sample = (x: number, y: number) => {
    const wrappedX = ((x % period) + period) % period;
    const wrappedY = ((y % period) + period) % period;
    return heights[wrappedY * size + wrappedX];
  };
  for (let y = 0; y < period; y += 1) {
    for (let x = 0; x < period; x += 1) {
      const slopeX = (sample(x + 1, y) - sample(x - 1, y)) * period * 0.5 * strength;
      const slopeY = (sample(x, y + 1) - sample(x, y - 1)) * period * 0.5 * strength;
      const inverseLength = 1 / Math.hypot(slopeX, slopeY, 1);
      const offset = (y * size + x) * 4;
      target[offset] = byte((-slopeX * inverseLength * 0.5 + 0.5) * 255);
      target[offset + 1] = byte((-slopeY * inverseLength * 0.5 + 0.5) * 255);
      target[offset + 2] = byte((inverseLength * 0.5 + 0.5) * 255);
      target[offset + 3] = 255;
    }
  }
}

function makePeriodicWaves(seed: number, count: number, minimumFrequency: number, maximumFrequency: number): Wave[] {
  const random = seededRandom(seed);
  const waves: Wave[] = [];
  for (let index = 0; index < count; index += 1) {
    waves.push({
      x: minimumFrequency + Math.floor(random() * (maximumFrequency - minimumFrequency + 1)),
      y: minimumFrequency + Math.floor(random() * (maximumFrequency - minimumFrequency + 1)),
      phase: random() * TAU,
      amplitude: 0.45 + random() * 0.55,
    });
  }
  return waves;
}

function periodicField(u: number, v: number, waves: readonly Wave[]): number {
  let value = 0;
  let weight = 0;
  for (const wave of waves) {
    value += Math.sin(TAU * (u * wave.x + v * wave.y) + wave.phase) * wave.amplitude;
    weight += wave.amplitude;
  }
  return weight > 0 ? value / weight : 0;
}

function makeTerrazzoChips(seed: number, count: number): TerrazzoChip[] {
  const random = seededRandom(seed);
  const chips: TerrazzoChip[] = [];
  for (let index = 0; index < count; index += 1) {
    const angle = random() * Math.PI;
    chips.push({
      u: random(),
      v: random(),
      radiusU: 0.006 + random() * 0.008,
      radiusV: 0.005 + random() * 0.007,
      cosine: Math.cos(angle),
      sine: Math.sin(angle),
      color: TERRAZZO_CHIP_PALETTE[Math.floor(random() * TERRAZZO_CHIP_PALETTE.length)],
      roughness: 0.54 + random() * 0.08,
      height: (random() - 0.5) * 0.032,
    });
  }
  return chips;
}

function sealRgbaTileEdges(data: Uint8Array, size: number): void {
  const last = size - 1;
  for (let y = 0; y < last; y += 1) copyRgba(data, (y * size) * 4, (y * size + last) * 4);
  for (let x = 0; x < size; x += 1) copyRgba(data, x * 4, (last * size + x) * 4);
}

function sealScalarTileEdges(data: Float32Array, size: number): void {
  const last = size - 1;
  for (let y = 0; y < last; y += 1) data[y * size + last] = data[y * size];
  for (let x = 0; x < size; x += 1) data[last * size + x] = data[x];
}

function copyRgba(data: Uint8Array, source: number, target: number): void {
  data[target] = data[source];
  data[target + 1] = data[source + 1];
  data[target + 2] = data[source + 2];
  data[target + 3] = data[source + 3];
}

function writeColor(data: Uint8Array, offset: number, red: number, green: number, blue: number): void {
  data[offset] = byte(red);
  data[offset + 1] = byte(green);
  data[offset + 2] = byte(blue);
  data[offset + 3] = 255;
}

function writeScalar(data: Uint8Array, offset: number, value: number): void {
  const channel = byte(value);
  data[offset] = channel;
  data[offset + 1] = channel;
  data[offset + 2] = channel;
  data[offset + 3] = 255;
}

function writePackedSurface(data: Uint8Array, offset: number, roughness: number, metalness: number): void {
  data[offset] = 255;
  data[offset + 1] = byte(roughness);
  data[offset + 2] = byte(metalness);
  data[offset + 3] = 255;
}

function finiteMagnitude(value: number): number {
  return Number.isFinite(value) ? Math.abs(value) : 0;
}

function toroidalDelta(value: number, center: number): number {
  const delta = value - center;
  return delta - Math.round(delta);
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

function byte(value: number): number {
  return Math.round(clamp(value, 0, 255));
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededRandom(seed: number): () => number {
  let state = seed || 1;
  return () => {
    state = Math.imul(state ^ (state >>> 15), 1 | state);
    state ^= state + Math.imul(state ^ (state >>> 7), 61 | state);
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };
}
