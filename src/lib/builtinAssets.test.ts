import { describe, expect, it } from 'vitest';
import { Box3, Mesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { builtinAssetForPreset, getBuiltinAssetBlob, isBuiltinAssetStorageKey, builtinManifestForPreset } from './builtinAssets';
import { getAssetBlob, putAssetBlob, deleteAssetBlob } from './assetStore';
import { authenticateVerifiedNativeAsset } from './verifiedImportRegistry';

describe('immutable offline original model catalogue',()=>{
  it.each([['hoshizaki-hr75bt3','near'],['maruzen-m822e','near'],['maruzen-m822e','far'],['hoshizaki-ssb48dt','near']] as const)('authenticates actual compiled model %s / %s',async(id,lod)=>{
    const asset=builtinAssetForPreset(id,lod)!;
    expect(asset).not.toBeNull();
    expect(builtinAssetForPreset(id,lod)).toEqual(asset);
    expect(Object.isFrozen(asset)).toBe(true);
    const blob=await getAssetBlob(asset.storageKey);
    expect(blob?.size).toBe(asset.byteLength);
    expect(await authenticateVerifiedNativeAsset(await blob!.arrayBuffer())).toEqual(builtinManifestForPreset(id,lod));
    expect(isBuiltinAssetStorageKey(asset.storageKey)).toBe(true);
    await expect(putAssetBlob(asset.storageKey,new Blob(['bad']))).rejects.toThrow('読み取り専用');
    await deleteAssetBlob(asset.storageKey);
    expect((await getBuiltinAssetBlob(asset.storageKey))?.size).toBe(asset.byteLength);
  });
  it('retains the SSB-48DT support-centered envelope and forward transparent planes',async()=>{
    const asset=builtinAssetForPreset('hoshizaki-ssb48dt')!;
    const blob=await getBuiltinAssetBlob(asset.storageKey);
    const gltf=await new GLTFLoader().parseAsync(await blob!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true);
    const size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(485,3);
    expect(size.z).toBeCloseTo(450,3);
    expect(size.y).toBeCloseTo(1410,3);
    expect(box.min.y).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    const glazing: Mesh[]=[];
    gltf.scene.traverse(object=>{
      if(object instanceof Mesh && !Array.isArray(object.material) && object.material.transparent) glazing.push(object);
    });
    expect(glazing).toHaveLength(2);
    for(const panel of glazing){
      expect(new Box3().setFromObject(panel,true).getCenter(new Vector3()).z).toBeGreaterThan(0);
    }
    // Geometry/material representation only: WebGL sorting and installation remain unverified.
  });
  it('does not resolve unregistered preset or keys to arbitrary sources',async()=>{
    expect(builtinAssetForPreset('unknown')).toBeNull();
    expect(builtinAssetForPreset('hoshizaki-ssb48dt','far')).toBeNull();
    expect(builtinManifestForPreset('hoshizaki-ssb48dt')?.dimensionsMm).toEqual({width:485,depth:450,height:1410});
    expect(await getAssetBlob('builtin:https://bad.invalid/')).toBeNull();
  });
});
