import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { createRgba8MipChain, installRgba8MipChain } from './textureMipChain';

function pixel(level: { data: Uint8Array; width: number }, x: number, y: number): number[] {
  const offset = (y * level.width + x) * 4;
  return Array.from(level.data.slice(offset, offset + 4));
}

describe('deterministic RGBA8 mip chains', () => {
  it('includes every level through 1x1 and memoizes immutable source data', () => {
    const data = new Uint8Array(8 * 4 * 4).fill(255);
    const first = createRgba8MipChain(data, 8, 4, 'linear-data');
    const second = createRgba8MipChain(data, 8, 4, 'linear-data');
    expect(first.map(({ width, height }) => [width, height])).toEqual([
      [8, 4], [4, 2], [2, 1], [1, 1],
    ]);
    expect(first[0].data).toBe(data);
    expect(second).toBe(first);
  });

  it('averages colour in linear light instead of darkening an sRGB mip', () => {
    const data = new Uint8Array([
      0, 0, 0, 255, 255, 255, 255, 255,
      0, 0, 0, 255, 255, 255, 255, 255,
    ]);
    const linearData = createRgba8MipChain(data, 2, 2, 'linear-data');
    const srgb = createRgba8MipChain(data, 2, 2, 'srgb-color');
    expect(pixel(linearData[1], 0, 0).slice(0, 3)).toEqual([128, 128, 128]);
    expect(pixel(srgb[1], 0, 0).slice(0, 3)).toEqual([188, 188, 188]);
  });

  it('renormalizes tangent normals and preserves tile seams at every nondegenerate level', () => {
    const size = 8;
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) {
      const offset = (y * size + x) * 4;
      data[offset] = x % 2 ? 164 : 91;
      data[offset + 1] = y % 2 ? 154 : 101;
      data[offset + 2] = 244;
      data[offset + 3] = 255;
    }
    for (let y = 0; y < size; y += 1) data.set(data.subarray(y * size * 4, y * size * 4 + 4), (y * size + size - 1) * 4);
    for (let x = 0; x < size; x += 1) data.set(data.subarray(x * 4, x * 4 + 4), ((size - 1) * size + x) * 4);
    const levels = createRgba8MipChain(data, size, size, 'tangent-normal', true);
    for (const level of levels.filter(({ width, height }) => width > 1 && height > 1)) {
      for (let y = 0; y < level.height; y += 1) {
        expect(pixel(level, 0, y)).toEqual(pixel(level, level.width - 1, y));
      }
      for (let x = 0; x < level.width; x += 1) {
        expect(pixel(level, x, 0)).toEqual(pixel(level, x, level.height - 1));
      }
    }
    const [red, green, blue] = pixel(levels.at(-1)!, 0, 0);
    const length = Math.hypot(red / 255 * 2 - 1, green / 255 * 2 - 1, blue / 255 * 2 - 1);
    expect(length).toBeGreaterThan(0.99);
    expect(length).toBeLessThan(1.01);
  });

  it('installs manual levels while retaining trilinear filtering and clone sharing', () => {
    const texture = new THREE.DataTexture(new Uint8Array(16 * 16 * 4).fill(128), 16, 16);
    installRgba8MipChain(texture, 'linear-data', true);
    const clone = texture.clone();
    expect(texture.generateMipmaps).toBe(false);
    expect(texture.minFilter).toBe(THREE.LinearMipmapLinearFilter);
    expect(texture.mipmaps).toHaveLength(5);
    expect(texture.userData.driverMipmapGenerationSkipped).toBe(true);
    expect(clone.source).toBe(texture.source);
    expect(clone.mipmaps[1]).toBe(texture.mipmaps[1]);
    texture.dispose();
    clone.dispose();
  });
});
