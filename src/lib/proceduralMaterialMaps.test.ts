import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import {
  PROCEDURAL_PBR_MACRO_RESPONSE_GATES,
  PROCEDURAL_PBR_PRESETS,
  PROCEDURAL_PBR_SCREEN_GATES,
  bindProceduralMaterialMaps,
  clearProceduralMaterialMapCache,
  createProceduralMaterialTextureSet,
  generateProceduralMaterialMapData,
  proceduralMaterialMapCacheSize,
  proceduralMaterialRepeatForDimensions,
  type ProceduralPbrProfile,
} from './proceduralMaterialMaps';

const PROFILES: readonly ProceduralPbrProfile[] = ['terrazzo', 'timber', 'fabric', 'brushed-metal', 'ceramic'];

afterEach(() => clearProceduralMaterialMapCache());

function rgba(data: Uint8Array, size: number, x: number, y: number): number[] {
  const offset = (y * size + x) * 4;
  return Array.from(data.slice(offset, offset + 4));
}

function scalarStats(data: Uint8Array): { minimum: number; maximum: number; mean: number } {
  let minimum = 255;
  let maximum = 0;
  let sum = 0;
  let count = 0;
  for (let index = 0; index < data.length; index += 4) {
    minimum = Math.min(minimum, data[index]);
    maximum = Math.max(maximum, data[index]);
    sum += data[index];
    count += 1;
  }
  return { minimum: minimum / 255, maximum: maximum / 255, mean: sum / count / 255 };
}

function luminanceHalves(data: Uint8Array, size: number): [number, number, number, number] {
  const sums = [0, 0, 0, 0];
  const counts = [0, 0, 0, 0];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 4;
      const value = data[offset] * 0.2126 + data[offset + 1] * 0.7152 + data[offset + 2] * 0.0722;
      const horizontal = x < size / 2 ? 0 : 1;
      const vertical = y < size / 2 ? 2 : 3;
      sums[horizontal] += value;
      sums[vertical] += value;
      counts[horizontal] += 1;
      counts[vertical] += 1;
    }
  }
  return [sums[0] / counts[0], sums[1] / counts[1], sums[2] / counts[2], sums[3] / counts[3]];
}

function terrazzoSpeckAreas(data: Uint8Array, size: number): number[] {
  const period = size - 1;
  const mask = new Uint8Array(period * period);
  const visited = new Uint8Array(period * period);
  for (let y = 0; y < period; y += 1) for (let x = 0; x < period; x += 1) {
    const offset = (y * size + x) * 4;
    const luminance = data[offset] * 0.2126 + data[offset + 1] * 0.7152 + data[offset + 2] * 0.0722;
    if (luminance < 230) mask[y * period + x] = 1;
  }
  const areas: number[] = [];
  for (let start = 0; start < mask.length; start += 1) {
    if (!mask[start] || visited[start]) continue;
    const queue = [start];
    visited[start] = 1;
    let area = 0;
    for (let cursor = 0; cursor < queue.length; cursor += 1) {
      const pixel = queue[cursor];
      const x = pixel % period;
      const y = Math.floor(pixel / period);
      area += 1;
      const neighbours = [
        y * period + ((x + 1) % period),
        y * period + ((x - 1 + period) % period),
        ((y + 1) % period) * period + x,
        ((y - 1 + period) % period) * period + x,
      ];
      for (const neighbour of neighbours) if (mask[neighbour] && !visited[neighbour]) {
        visited[neighbour] = 1;
        queue.push(neighbour);
      }
    }
    areas.push(area);
  }
  return areas;
}

describe('procedural architectural PBR maps', () => {
  it('is deterministic, profile-distinct and keeps cache ownership separate from generated data', () => {
    const first = generateProceduralMaterialMapData('timber', 64);
    const second = generateProceduralMaterialMapData('timber', 64);
    expect(first.size).toBe(64);
    expect(first.albedo).not.toBe(second.albedo);
    expect(Array.from(first.albedo)).toEqual(Array.from(second.albedo));
    expect(Array.from(first.roughness)).toEqual(Array.from(second.roughness));
    expect(Array.from(first.normal)).toEqual(Array.from(second.normal));
    expect(proceduralMaterialMapCacheSize()).toBe(0);

    const signatures = PROFILES.map((profile) => {
      const set = createProceduralMaterialTextureSet(profile, { size: 64 });
      const bytes = set.albedo.image.data as Uint8Array;
      let checksum = 0;
      for (let index = 0; index < bytes.length; index += 4) checksum = (checksum + bytes[index] * (index + 17)) % 2_147_483_647;
      set.dispose();
      return checksum;
    });
    expect(new Set(signatures).size).toBe(PROFILES.length);
    expect(proceduralMaterialMapCacheSize()).toBe(PROFILES.length);
    clearProceduralMaterialMapCache();
    expect(proceduralMaterialMapCacheSize()).toBe(0);
  });

  it('makes every map exactly tileable on both axes', () => {
    for (const profile of PROFILES) {
      const maps = generateProceduralMaterialMapData(profile, 64);
      for (const data of [maps.albedo, maps.roughness, maps.normal, maps.metalness, maps.surface]) {
        for (let y = 0; y < maps.size; y += 1) expect(rgba(data, maps.size, 0, y)).toEqual(rgba(data, maps.size, maps.size - 1, y));
        for (let x = 0; x < maps.size; x += 1) expect(rgba(data, maps.size, x, 0)).toEqual(rgba(data, maps.size, x, maps.size - 1));
      }
    }
  });

  it('keeps physical ranges valid and visibly separates finish response', () => {
    const roughnessMeans = new Map<ProceduralPbrProfile, number>();
    for (const profile of PROFILES) {
      const maps = generateProceduralMaterialMapData(profile, 96);
      const preset = PROCEDURAL_PBR_PRESETS[profile];
      const roughness = scalarStats(maps.roughness);
      const metalness = scalarStats(maps.metalness);
      roughnessMeans.set(profile, roughness.mean);
      expect(roughness.minimum).toBeGreaterThanOrEqual(preset.roughnessRange[0] - 1 / 255);
      expect(roughness.maximum).toBeLessThanOrEqual(preset.roughnessRange[1] + 1 / 255);
      expect(metalness.minimum).toBeGreaterThanOrEqual(preset.metalnessRange[0] - 1 / 255);
      expect(metalness.maximum).toBeLessThanOrEqual(preset.metalnessRange[1] + 1 / 255);
      let packedChannelsExact = true;
      for (let index = 0; index < maps.surface.length; index += 4) {
        if (maps.surface[index] !== 255
          || maps.surface[index + 1] !== maps.roughness[index]
          || maps.surface[index + 2] !== maps.metalness[index]
          || maps.surface[index + 3] !== 255) {
          packedChannelsExact = false;
          break;
        }
      }
      expect(packedChannelsExact, `${profile} packed ORM channel semantics`).toBe(true);

      let maximumRelativeChroma = 0;
      let averageNormalDeviation = 0;
      let minimumNormalLength = Number.POSITIVE_INFINITY;
      let maximumNormalLength = Number.NEGATIVE_INFINITY;
      let minimumNormalZ = Number.POSITIVE_INFINITY;
      let allAlphasOpaque = true;
      for (let index = 0; index < maps.albedo.length; index += 4) {
        const high = Math.max(maps.albedo[index], maps.albedo[index + 1], maps.albedo[index + 2]);
        const low = Math.min(maps.albedo[index], maps.albedo[index + 1], maps.albedo[index + 2]);
        maximumRelativeChroma = Math.max(maximumRelativeChroma, (high - low) / Math.max(1, high));
        allAlphasOpaque = allAlphasOpaque && maps.albedo[index + 3] === 255;

        const nx = maps.normal[index] / 255 * 2 - 1;
        const ny = maps.normal[index + 1] / 255 * 2 - 1;
        const nz = maps.normal[index + 2] / 255 * 2 - 1;
        const normalLength = Math.hypot(nx, ny, nz);
        minimumNormalLength = Math.min(minimumNormalLength, normalLength);
        maximumNormalLength = Math.max(maximumNormalLength, normalLength);
        minimumNormalZ = Math.min(minimumNormalZ, nz);
        averageNormalDeviation += Math.hypot(nx, ny);
      }
      averageNormalDeviation /= maps.size * maps.size;
      expect(allAlphasOpaque).toBe(true);
      expect(minimumNormalLength).toBeGreaterThan(0.985);
      expect(maximumNormalLength).toBeLessThan(1.015);
      expect(minimumNormalZ).toBeGreaterThan(0);
      expect(maximumRelativeChroma).toBeLessThan(0.35);
      expect(averageNormalDeviation, `${profile} normal response`).toBeGreaterThan(profile === 'ceramic' ? 0.001 : 0.015);

      const [left, right, top, bottom] = luminanceHalves(maps.albedo, maps.size);
      expect(Math.abs(left - right)).toBeLessThan(7);
      expect(Math.abs(top - bottom)).toBeLessThan(7);
    }

    expect(roughnessMeans.get('ceramic')!).toBeLessThan(roughnessMeans.get('brushed-metal')!);
    expect(roughnessMeans.get('brushed-metal')!).toBeLessThan(roughnessMeans.get('timber')!);
    expect(roughnessMeans.get('timber')!).toBeLessThan(roughnessMeans.get('terrazzo')!);
    expect(roughnessMeans.get('terrazzo')!).toBeLessThan(roughnessMeans.get('fabric')!);

    const macro = PROCEDURAL_PBR_MACRO_RESPONSE_GATES;
    const timber = PROCEDURAL_PBR_PRESETS.timber;
    const fabric = PROCEDURAL_PBR_PRESETS.fabric;
    const metal = PROCEDURAL_PBR_PRESETS['brushed-metal'];
    const ceramic = PROCEDURAL_PBR_PRESETS.ceramic;
    expect(metal.envMapIntensity / fabric.envMapIntensity).toBeGreaterThanOrEqual(macro.minimumEnvironmentRatio.metalToFabric);
    expect(ceramic.envMapIntensity / timber.envMapIntensity).toBeGreaterThanOrEqual(macro.minimumEnvironmentRatio.ceramicToTimber);
    expect(timber.envMapIntensity / fabric.envMapIntensity).toBeGreaterThanOrEqual(macro.minimumEnvironmentRatio.timberToFabric);
    expect(roughnessMeans.get('fabric')! - roughnessMeans.get('timber')!).toBeGreaterThanOrEqual(macro.minimumMeanRoughnessGap.fabricToTimber);
    expect(roughnessMeans.get('timber')! - roughnessMeans.get('brushed-metal')!).toBeGreaterThanOrEqual(macro.minimumMeanRoughnessGap.timberToMetal);
    expect(roughnessMeans.get('brushed-metal')! - roughnessMeans.get('ceramic')!).toBeGreaterThanOrEqual(macro.minimumMeanRoughnessGap.metalToCeramic);
    const normalAmplitude = (profile: ProceduralPbrProfile) => Math.max(...PROCEDURAL_PBR_PRESETS[profile].normalScale);
    expect(normalAmplitude('fabric') - normalAmplitude('timber')).toBeGreaterThanOrEqual(macro.minimumNormalScaleGap.fabricToTimber);
    expect(normalAmplitude('timber') - normalAmplitude('brushed-metal')).toBeGreaterThanOrEqual(macro.minimumNormalScaleGap.timberToMetal);
    expect(normalAmplitude('brushed-metal') - normalAmplitude('ceramic')).toBeGreaterThanOrEqual(macro.minimumNormalScaleGap.metalToCeramic);
  });

  it('uses real-world repeat dimensions with finite lower bounds', () => {
    expect(proceduralMaterialRepeatForDimensions('timber', 2.4, 0.44)).toEqual([2, 2]);
    expect(proceduralMaterialRepeatForDimensions('fabric', 0.24, 0.36)).toEqual([2, 3]);
    expect(proceduralMaterialRepeatForDimensions('brushed-metal', 0.64, 0.11)).toEqual([2, 2]);
    expect(proceduralMaterialRepeatForDimensions('ceramic', 0, Number.NaN)).toEqual([0.5, 0.5]);
  });

  it('creates independent wrappers over canonical Sources with packed surface channels and manual mips', () => {
    const first = createProceduralMaterialTextureSet('terrazzo', { size: 64, repeat: [3, 5], maxAnisotropy: 99 });
    const second = createProceduralMaterialTextureSet('terrazzo', { size: 64, repeat: [3, 5] });
    expect(first.albedo.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(first.roughness.colorSpace).toBe(THREE.NoColorSpace);
    expect(first.normal.colorSpace).toBe(THREE.NoColorSpace);
    expect(first.metalness.colorSpace).toBe(THREE.NoColorSpace);
    expect(first.roughness).toBe(first.metalness);
    expect(first.roughness.userData.proceduralPbrPackedChannels).toEqual({
      red: 'ambient-occlusion-white', green: 'roughness', blue: 'metalness',
    });
    expect(first.albedo.wrapS).toBe(THREE.RepeatWrapping);
    expect(first.albedo.wrapT).toBe(THREE.RepeatWrapping);
    expect(first.albedo.repeat.toArray()).toEqual([3, 5]);
    expect(first.albedo.anisotropy).toBe(16);
    expect(first.albedo).not.toBe(second.albedo);
    expect(first.albedo.source).toBe(second.albedo.source);
    expect(first.normal.source).toBe(second.normal.source);
    expect(first.roughness.source).toBe(second.roughness.source);
    expect(first.albedo.generateMipmaps).toBe(false);
    expect(first.albedo.mipmaps).toHaveLength(7);
    expect(first.normal.userData.deterministicCpuMipFilter).toBe('tangent-normal');
    let disposeEvents = 0;
    for (const texture of new Set([first.albedo, first.roughness, first.normal, first.metalness])) {
      texture.addEventListener('dispose', () => { disposeEvents += 1; });
    }
    first.dispose();
    first.dispose();
    expect(disposeEvents).toBe(3);
    expect(second.albedo.source).toBeDefined();
    expect(second.albedo.mipmaps).toHaveLength(7);
    expect((second.albedo.image as { data: Uint8Array }).data.byteLength).toBe(64 * 64 * 4);
    second.dispose();
  });

  it('preserves caller-authored separate roughness and metalness Sources without repacking bytes', () => {
    const makeSource = (value: number) => {
      const texture = new THREE.DataTexture(new Uint8Array(32 * 32 * 4).fill(value), 32, 32);
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.needsUpdate = true;
      return texture;
    };
    const albedo = makeSource(211);
    albedo.colorSpace = THREE.SRGBColorSpace;
    const normal = makeSource(127);
    const roughness = makeSource(83);
    const metalness = makeSource(197);
    const set = createProceduralMaterialTextureSet('timber', {
      size: 32,
      repeat: [4, 6],
      sourceTextures: { albedo, normal, roughness, metalness },
    });
    expect(set.roughness).not.toBe(set.metalness);
    expect(set.roughness.source).toBe(roughness.source);
    expect(set.metalness.source).toBe(metalness.source);
    expect((set.roughness.image as { data: Uint8Array }).data[0]).toBe(83);
    expect((set.metalness.image as { data: Uint8Array }).data[0]).toBe(197);
    expect(set.roughness.repeat.toArray()).toEqual([4, 6]);
    expect(set.metalness.repeat.toArray()).toEqual([4, 6]);
    set.dispose();
    [albedo, normal, roughness, metalness].forEach((texture) => texture.dispose());
  });

  it('shares canonical pixel Sources while preserving exact per-wrapper UV transforms', () => {
    const canonical = createProceduralMaterialTextureSet('timber', { size: 64, repeat: [1, 1], maxAnisotropy: 8 });
    const first = createProceduralMaterialTextureSet('timber', {
      size: 64, repeat: [2, 3], maxAnisotropy: 8, sourceTextures: canonical,
    });
    const second = createProceduralMaterialTextureSet('timber', {
      size: 64, repeat: [5, 7], maxAnisotropy: 8, sourceTextures: canonical,
    });

    expect(first.albedo).not.toBe(second.albedo);
    expect(first.albedo.source).toBe(canonical.albedo.source);
    expect(second.albedo.source).toBe(canonical.albedo.source);
    expect(first.normal.source).toBe(second.normal.source);
    expect(first.roughness).toBe(first.metalness);
    expect(second.roughness).toBe(second.metalness);
    expect(first.roughness.source).toBe(canonical.roughness.source);
    expect(first.albedo.repeat.toArray()).toEqual([2, 3]);
    expect(second.albedo.repeat.toArray()).toEqual([5, 7]);
    expect(first.albedo.minFilter).toBe(THREE.LinearMipmapLinearFilter);
    expect(first.albedo.generateMipmaps).toBe(false);
    expect(first.albedo.userData.driverMipmapGenerationSkipped).toBe(true);

    first.dispose();
    second.dispose();
    canonical.dispose();
  });

  it('binds distinct PhysicalMaterial response and safely detaches only owned maps', () => {
    const fabricMaterial = new THREE.MeshPhysicalMaterial({ color: '#7c8f87' });
    const fabric = bindProceduralMaterialMaps(fabricMaterial, 'fabric', 0.24, 0.36, { size: 64 });
    expect(fabric.material.map).toBe(fabric.textures.albedo);
    expect(fabric.material.roughnessMap).toBe(fabric.textures.roughness);
    expect(fabric.material.normalMap).toBe(fabric.textures.normal);
    expect(fabric.material.metalnessMap).toBe(fabric.textures.metalness);
    expect(fabric.textures.repeat.toArray()).toEqual([2, 3]);
    expect(fabric.material.sheen).toBeGreaterThanOrEqual(0.4);
    expect(fabric.material.roughness).toBe(1);
    expect(fabric.material.metalness).toBe(0);
    expect(fabric.material.userData.albedoContainsLighting).toBe(false);

    const metalMaterial = new THREE.MeshPhysicalMaterial();
    const metal = bindProceduralMaterialMaps(metalMaterial, 'brushed-metal', 0.64, 0.11, { size: 64 });
    const ceramicMaterial = new THREE.MeshPhysicalMaterial();
    const ceramic = bindProceduralMaterialMaps(ceramicMaterial, 'ceramic', 0.3, 0.3, { size: 64 });
    expect(metal.material.anisotropy).toBeGreaterThan(fabric.material.anisotropy);
    expect(metal.material.envMapIntensity).toBeGreaterThan(ceramic.material.envMapIntensity);
    expect(ceramic.material.clearcoat).toBeGreaterThan(0.5);
    expect(ceramic.material.clearcoatRoughness).toBeGreaterThanOrEqual(0.1);
    expect(ceramic.material.clearcoatRoughness).toBeLessThanOrEqual(0.13);
    expect(ceramic.material.ior).toBeCloseTo(1.52);

    const replacement = new THREE.Texture();
    fabric.material.map = replacement;
    fabric.dispose();
    fabric.dispose();
    expect(fabric.material.map).toBe(replacement);
    expect(fabric.material.normalMap).toBeNull();
    metal.dispose();
    ceramic.dispose();
    replacement.dispose();
    fabricMaterial.dispose();
    metalMaterial.dispose();
    ceramicMaterial.dispose();
  });

  it('encodes the close-up art gate without clipped albedo or over-contrasted fabric', () => {
    expect(PROCEDURAL_PBR_SCREEN_GATES.referenceSurfacePixels.tabletop).toEqual([320, 420]);
    expect(PROCEDURAL_PBR_SCREEN_GATES.highlightRatio95ToMedian['brushed-metal'][0]).toBe(1.7);
    expect(PROCEDURAL_PBR_SCREEN_GATES.highlightRatio95ToMedian.fabric[1]).toBe(1.08);
    expect(PROCEDURAL_PBR_SCREEN_GATES.terrazzoSpecksPer100SquarePixels).toEqual([6, 14]);

    const fabric = generateProceduralMaterialMapData('fabric', 101);
    const luminance: number[] = [];
    for (let y = 0; y < 100; y += 1) for (let x = 0; x < 100; x += 1) {
      const offset = (y * fabric.size + x) * 4;
      luminance.push(fabric.albedo[offset] * 0.2126 + fabric.albedo[offset + 1] * 0.7152 + fabric.albedo[offset + 2] * 0.0722);
    }
    luminance.sort((a, b) => a - b);
    const median = luminance[Math.floor(luminance.length * 0.5)];
    const microContrast = (luminance[Math.floor(luminance.length * 0.95)] - luminance[Math.floor(luminance.length * 0.05)]) / median * 100;
    expect(microContrast).toBeGreaterThanOrEqual(PROCEDURAL_PBR_SCREEN_GATES.fabricMicroContrastPercent[0]);
    expect(microContrast).toBeLessThanOrEqual(PROCEDURAL_PBR_SCREEN_GATES.fabricMicroContrastPercent[1]);

    const terrazzo = generateProceduralMaterialMapData('terrazzo', 101);
    const speckAreas = terrazzoSpeckAreas(terrazzo.albedo, terrazzo.size);
    expect(speckAreas.length).toBeGreaterThanOrEqual(PROCEDURAL_PBR_SCREEN_GATES.terrazzoSpecksPer100SquarePixels[0]);
    expect(speckAreas.length).toBeLessThanOrEqual(PROCEDURAL_PBR_SCREEN_GATES.terrazzoSpecksPer100SquarePixels[1]);
    const meanEquivalentDiameter = speckAreas.reduce((sum, area) => sum + 2 * Math.sqrt(area / Math.PI), 0) / speckAreas.length;
    expect(meanEquivalentDiameter).toBeGreaterThanOrEqual(PROCEDURAL_PBR_SCREEN_GATES.terrazzoSpeckDiameterPixels[0]);
    expect(meanEquivalentDiameter).toBeLessThanOrEqual(PROCEDURAL_PBR_SCREEN_GATES.terrazzoSpeckDiameterPixels[1]);

    for (const profile of PROFILES) {
      const data = generateProceduralMaterialMapData(profile, 64).albedo;
      let clipped = 0;
      for (let index = 0; index < data.length; index += 4) {
        if (Math.max(data[index], data[index + 1], data[index + 2]) > 250) clipped += 1;
      }
      expect(clipped / (data.length / 4), `${profile} source white clip`).toBeLessThanOrEqual(PROCEDURAL_PBR_SCREEN_GATES.maximumWhiteClipFraction);
    }
  });
});
