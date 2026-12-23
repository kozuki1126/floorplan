import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  applyArchitecturalMacroResponse,
  ARCHITECTURAL_MACRO_RESPONSE_PROFILES,
  blendTileEdges,
  FIXTURE_CONTACT_SHADOW_VISUAL_PROFILE,
} from './threeMaterials';

function pixel(data: Uint8ClampedArray, width: number, x: number, y: number): number[] {
  const start = (y * width + x) * 4;
  return Array.from(data.slice(start, start + 4));
}

describe('procedural texture tiling', () => {
  it('injects zero-texture macro albedo and directional roughness after map sampling', () => {
    const material = new THREE.MeshPhysicalMaterial();
    const enhanced = applyArchitecturalMacroResponse(material, 'brushed-metal');
    const handler = enhanced.onBeforeCompile;
    expect(applyArchitecturalMacroResponse(enhanced, 'brushed-metal').onBeforeCompile).toBe(handler);
    const shader = {
      uniforms: {},
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <map_fragment>\n#include <roughnessmap_fragment>',
    } as Parameters<typeof material.onBeforeCompile>[0];
    handler(shader, {} as THREE.WebGLRenderer);
    expect(shader.vertexShader).toContain('vArchitecturalMacroPosition = position');
    expect(shader.fragmentShader).toContain('architecturalMacroResponse');
    expect(shader.fragmentShader).toContain('uArchitecturalMacroPrimaryCycles');
    expect(shader.fragmentShader).toContain('uArchitecturalMacroResponse.y');
    expect(shader.fragmentShader.indexOf('architecturalMacroResponse')).toBeGreaterThan(shader.fragmentShader.indexOf('#include <map_fragment>'));
    expect(shader.fragmentShader).toContain('roughnessFactor = clamp');
    expect(shader.uniforms.uArchitecturalMacroPrimaryCycles.value.toArray()).toEqual(
      ARCHITECTURAL_MACRO_RESPONSE_PROFILES['brushed-metal'].primaryCyclesPerMeter,
    );
    expect(shader.uniforms.uArchitecturalMacroResponse.value.toArray()).toEqual([
      ARCHITECTURAL_MACRO_RESPONSE_PROFILES['brushed-metal'].phase,
      ARCHITECTURAL_MACRO_RESPONSE_PROFILES['brushed-metal'].albedoAmplitude,
      ARCHITECTURAL_MACRO_RESPONSE_PROFILES['brushed-metal'].roughnessAmplitude,
    ]);
    expect(material.userData.architecturalMacroResponseTextureCost).toBe(0);
    expect(ARCHITECTURAL_MACRO_RESPONSE_PROFILES['brushed-metal'].roughnessAmplitude).toBeGreaterThanOrEqual(0.15);
    expect(ARCHITECTURAL_MACRO_RESPONSE_PROFILES['wall-eggshell'].albedoAmplitude).toBeGreaterThanOrEqual(0.04);
    expect(ARCHITECTURAL_MACRO_RESPONSE_PROFILES['floor-mineral'].albedoAmplitude).toBeGreaterThanOrEqual(0.05);
    material.dispose();
  });

  it('shares one shader program shape across macro profiles while keeping profile uniforms distinct', () => {
    const timber = applyArchitecturalMacroResponse(new THREE.MeshStandardMaterial(), 'timber');
    const ceramic = applyArchitecturalMacroResponse(new THREE.MeshStandardMaterial(), 'ceramic');
    expect(timber.customProgramCacheKey()).toBe(ceramic.customProgramCacheKey());

    const timberShader = {
      uniforms: {},
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <map_fragment>\n#include <roughnessmap_fragment>',
    } as unknown as Parameters<typeof timber.onBeforeCompile>[0];
    const ceramicShader = {
      uniforms: {},
      vertexShader: '#include <common>\n#include <begin_vertex>',
      fragmentShader: '#include <common>\n#include <map_fragment>\n#include <roughnessmap_fragment>',
    } as unknown as Parameters<typeof ceramic.onBeforeCompile>[0];
    timber.onBeforeCompile(timberShader, {} as THREE.WebGLRenderer);
    ceramic.onBeforeCompile(ceramicShader, {} as THREE.WebGLRenderer);
    expect(timberShader.fragmentShader).toBe(ceramicShader.fragmentShader);
    expect(timberShader.uniforms.uArchitecturalMacroPrimaryCycles.value.toArray())
      .not.toEqual(ceramicShader.uniforms.uArchitecturalMacroPrimaryCycles.value.toArray());
    timber.dispose();
    ceramic.dispose();
  });

  it('keeps the one-pass fixture contact core dense and the penumbra independently light', () => {
    const profile = FIXTURE_CONTACT_SHADOW_VISUAL_PROFILE;
    expect(profile.coreWeight + profile.penumbraWeight).toBeCloseTo(1);
    expect(profile.coreWeight).toBeGreaterThanOrEqual(0.75);
    expect(profile.penumbraWeight).toBeLessThanOrEqual(0.25);
    expect(profile.minimumCoreOpacity).toBeGreaterThanOrEqual(0.22);
    expect(profile.maximumPenumbraDiameterScale).toBeLessThan(profile.patchScale);
    expect(profile.circleSegments).toBeGreaterThanOrEqual(20);
    expect(profile.minimumCoreDiameterMeters).toBeGreaterThanOrEqual(0.06);
    expect(profile.minimumCoreDiameterMeters).toBeLessThanOrEqual(0.07);
  });

  it('makes opposite pixel borders byte-identical without changing the buffer shape', () => {
    const width = 8;
    const height = 6;
    const data = new Uint8ClampedArray(width * height * 4);
    for (let index = 0; index < data.length; index += 4) {
      const sample = index / 4;
      data[index] = sample * 7;
      data[index + 1] = 255 - sample * 3;
      data[index + 2] = sample * 5;
      data[index + 3] = 255;
    }

    blendTileEdges(data, width, height, 2);

    for (let y = 0; y < height; y += 1) expect(pixel(data, width, 0, y)).toEqual(pixel(data, width, width - 1, y));
    for (let x = 0; x < width; x += 1) expect(pixel(data, width, x, 0)).toEqual(pixel(data, width, x, height - 1));
    expect(data).toHaveLength(width * height * 4);
  });

  it('is a safe no-op for malformed or degenerate buffers', () => {
    const data = new Uint8ClampedArray([1, 2, 3, 255]);
    blendTileEdges(data, 1, 1, 8);
    expect(Array.from(data)).toEqual([1, 2, 3, 255]);
  });
});
