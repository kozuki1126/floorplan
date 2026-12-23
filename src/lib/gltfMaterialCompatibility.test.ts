import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createGltfCompatibleMaterial } from './gltfMaterialCompatibility';

describe('GLB export material compatibility', () => {
  it('keeps physical PBR semantics on an independent clone', () => {
    const source = new THREE.MeshPhysicalMaterial({
      color: '#8ab4b2', roughness: 0.17, metalness: 0.03,
      transmission: 0.72, clearcoat: 0.48, opacity: 0.84, transparent: true,
    });
    const exported = createGltfCompatibleMaterial(source);

    expect(exported).toBeInstanceOf(THREE.MeshPhysicalMaterial);
    expect(exported).not.toBe(source);
    expect(exported).toMatchObject({
      roughness: 0.17,
      metalness: 0.03,
      transmission: 0.72,
      clearcoat: 0.48,
      opacity: 0.84,
      transparent: true,
    });
    exported.dispose();
    source.dispose();
  });

  it('converts authored line material to an unlit GLTF-compatible material without losing visible channels', () => {
    const source = new THREE.LineBasicMaterial({
      color: '#345f59', opacity: 0.42, transparent: true, vertexColors: true,
      depthTest: false, depthWrite: false, toneMapped: false,
    });
    source.name = 'Authored outline';
    source.userData = { sourceGeometryUnit: 'mm' };
    const exported = createGltfCompatibleMaterial(source);

    expect(exported).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect(exported).toMatchObject({
      name: 'Authored outline',
      opacity: 0.42,
      transparent: true,
      vertexColors: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    expect((exported as THREE.MeshBasicMaterial).color.getHexString()).toBe('345f59');
    expect(exported.userData).toMatchObject({
      sourceGeometryUnit: 'mm',
      gltfCompatibilitySourceMaterialType: 'LineBasicMaterial',
      gltfCompatibilityApproximation: 'unlit-basic',
    });
    exported.dispose();
    source.dispose();
  });

  it('uses an explicit deterministic fallback for unsupported shader material', () => {
    const source = new THREE.ShaderMaterial({ transparent: true, opacity: 0.65 });
    const exported = createGltfCompatibleMaterial(source);

    expect(exported).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect(exported.userData).toMatchObject({
      gltfCompatibilitySourceMaterialType: 'ShaderMaterial',
      gltfCompatibilityApproximation: 'unlit-basic',
    });
    expect(exported.opacity).toBe(0.65);
    exported.dispose();
    source.dispose();
  });
});
