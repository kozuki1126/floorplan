import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { createGltfCompatibleMaterial, exportDrawableDataTexture } from './gltfMaterialCompatibility';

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

describe('export-only DataTexture drawable conversion', () => {
  it('preserves raw linear RGBA bytes, mapping and the original texture source', () => {
    const original = new THREE.DataTexture(new Uint8Array([7, 31, 99, 255, 11, 43, 127, 255]), 2, 1, THREE.RGBAFormat, THREE.UnsignedByteType);
    original.repeat.set(2,3); original.offset.set(.1,.2); original.colorSpace=THREE.NoColorSpace;
    let written: Uint8ClampedArray | undefined;
    const canvas = {width:0,height:0,getContext:()=>({
      createImageData:(w:number,h:number)=>({data:new Uint8ClampedArray(w*h*4)}),
      putImageData:(image:{data:Uint8ClampedArray})=>{written=image.data;}
    })} as unknown as HTMLCanvasElement;
    const clone = exportDrawableDataTexture(original, () => canvas);
    expect(written && Array.from(written)).toEqual([7,31,99,255,11,43,127,255]);
    expect(clone.image).toBe(canvas);
    expect(original.image.data).toEqual(new Uint8Array([7,31,99,255,11,43,127,255]));
    expect(clone.source).not.toBe(original.source);
    expect(clone.repeat.toArray()).toEqual([2,3]);
    expect(clone.offset.toArray()).toEqual([.1,.2]);
    expect(clone.colorSpace).toBe(original.colorSpace);
    expect(exportDrawableDataTexture(clone,()=>canvas)).toBe(clone);
    clone.dispose();original.dispose();
  });
});
