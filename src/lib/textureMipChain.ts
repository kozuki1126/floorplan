import * as THREE from 'three';

export type Rgba8MipFilter = 'linear-data' | 'srgb-color' | 'tangent-normal';

export type Rgba8MipLevel = Readonly<{
  data: Uint8Array;
  width: number;
  height: number;
}>;

type CachedMipChain = Readonly<{
  key: string;
  levels: readonly Rgba8MipLevel[];
}>;

const mipChainCache = new WeakMap<Uint8Array, CachedMipChain[]>();
const SRGB_TO_LINEAR = new Float64Array(256);

for (let value = 0; value < SRGB_TO_LINEAR.length; value += 1) {
  const encoded = value / 255;
  SRGB_TO_LINEAR[value] = encoded <= 0.04045
    ? encoded / 12.92
    : ((encoded + 0.055) / 1.055) ** 2.4;
}

function linearToSrgbByte(linear: number): number {
  const clamped = Math.max(0, Math.min(1, linear));
  const encoded = clamped <= 0.0031308
    ? clamped * 12.92
    : 1.055 * clamped ** (1 / 2.4) - 0.055;
  return Math.round(encoded * 255);
}

function averageByte(a: number, b: number, c: number, d: number): number {
  return Math.round((a + b + c + d) * 0.25);
}

function sealRgbaEdges(data: Uint8Array, width: number, height: number): void {
  if (width < 2 || height < 2) return;
  const lastX = width - 1;
  const lastY = height - 1;
  for (let y = 0; y < lastY; y += 1) {
    const source = y * width * 4;
    data.set(data.subarray(source, source + 4), (y * width + lastX) * 4);
  }
  for (let x = 0; x < width; x += 1) {
    const source = x * 4;
    data.set(data.subarray(source, source + 4), (lastY * width + x) * 4);
  }
}

function downsampleRgba8(
  source: Rgba8MipLevel,
  filter: Rgba8MipFilter,
  tileable: boolean,
): Rgba8MipLevel {
  const width = Math.max(1, Math.floor(source.width / 2));
  const height = Math.max(1, Math.floor(source.height / 2));
  const data = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y += 1) {
    const sourceY0 = Math.min(source.height - 1, y * 2);
    const sourceY1 = Math.min(source.height - 1, sourceY0 + 1);
    for (let x = 0; x < width; x += 1) {
      const sourceX0 = Math.min(source.width - 1, x * 2);
      const sourceX1 = Math.min(source.width - 1, sourceX0 + 1);
      const offsets = [
        (sourceY0 * source.width + sourceX0) * 4,
        (sourceY0 * source.width + sourceX1) * 4,
        (sourceY1 * source.width + sourceX0) * 4,
        (sourceY1 * source.width + sourceX1) * 4,
      ] as const;
      const target = (y * width + x) * 4;

      if (filter === 'tangent-normal') {
        let normalX = 0;
        let normalY = 0;
        let normalZ = 0;
        for (const offset of offsets) {
          normalX += source.data[offset] / 255 * 2 - 1;
          normalY += source.data[offset + 1] / 255 * 2 - 1;
          normalZ += source.data[offset + 2] / 255 * 2 - 1;
        }
        const inverseLength = 1 / Math.max(1e-8, Math.hypot(normalX, normalY, normalZ));
        data[target] = Math.round((normalX * inverseLength * 0.5 + 0.5) * 255);
        data[target + 1] = Math.round((normalY * inverseLength * 0.5 + 0.5) * 255);
        data[target + 2] = Math.round((normalZ * inverseLength * 0.5 + 0.5) * 255);
      } else if (filter === 'srgb-color') {
        for (let channel = 0; channel < 3; channel += 1) {
          const linear = offsets.reduce(
            (sum, offset) => sum + SRGB_TO_LINEAR[source.data[offset + channel]],
            0,
          ) * 0.25;
          data[target + channel] = linearToSrgbByte(linear);
        }
      } else {
        for (let channel = 0; channel < 3; channel += 1) {
          data[target + channel] = averageByte(
            source.data[offsets[0] + channel],
            source.data[offsets[1] + channel],
            source.data[offsets[2] + channel],
            source.data[offsets[3] + channel],
          );
        }
      }
      data[target + 3] = averageByte(
        source.data[offsets[0] + 3],
        source.data[offsets[1] + 3],
        source.data[offsets[2] + 3],
        source.data[offsets[3] + 3],
      );
    }
  }

  if (tileable) sealRgbaEdges(data, width, height);
  return Object.freeze({ data, width, height });
}

/**
 * Builds a complete deterministic RGBA8 mip pyramid, including level zero. Colour levels are
 * averaged in linear light and normal levels are renormalized. This keeps trilinear filtering
 * while avoiding synchronous driver-side gl.generateMipmap work on first presentation render.
 */
export function createRgba8MipChain(
  data: Uint8Array,
  width: number,
  height: number,
  filter: Rgba8MipFilter,
  tileable = false,
): readonly Rgba8MipLevel[] {
  const safeWidth = Math.max(1, Math.floor(width));
  const safeHeight = Math.max(1, Math.floor(height));
  if (data.length !== safeWidth * safeHeight * 4) {
    throw new Error(`RGBA8 mip source length ${data.length} does not match ${safeWidth}x${safeHeight}.`);
  }
  const key = `${safeWidth}:${safeHeight}:${filter}:${tileable ? 1 : 0}`;
  const cached = mipChainCache.get(data)?.find((entry) => entry.key === key);
  if (cached) return cached.levels;

  const levels: Rgba8MipLevel[] = [Object.freeze({ data, width: safeWidth, height: safeHeight })];
  while (levels.at(-1)!.width > 1 || levels.at(-1)!.height > 1) {
    levels.push(downsampleRgba8(levels.at(-1)!, filter, tileable));
  }
  const frozen = Object.freeze(levels);
  const entries = mipChainCache.get(data) ?? [];
  entries.push(Object.freeze({ key, levels: frozen }));
  mipChainCache.set(data, entries);
  return frozen;
}

/** Installs the CPU-authored full chain without changing the base texture's sampler semantics. */
export function installRgba8MipChain<T extends THREE.DataTexture>(
  texture: T,
  filter: Rgba8MipFilter,
  tileable = false,
): T {
  const image = texture.image as { data?: unknown; width?: unknown; height?: unknown };
  if (!(image.data instanceof Uint8Array)) {
    throw new Error('Only Uint8Array-backed DataTexture images support deterministic RGBA8 mip chains.');
  }
  const width = Number(image.width);
  const height = Number(image.height);
  const levels = createRgba8MipChain(image.data, width, height, filter, tileable);
  texture.mipmaps = [...levels] as THREE.CompressedTextureMipmap[];
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.userData = {
    ...texture.userData,
    deterministicCpuMipChain: true,
    deterministicCpuMipFilter: filter,
    deterministicCpuMipLevelCount: levels.length,
    driverMipmapGenerationSkipped: true,
  };
  texture.needsUpdate = true;
  return texture;
}
