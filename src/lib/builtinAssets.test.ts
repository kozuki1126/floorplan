import { describe, expect, it } from 'vitest';
import { Box3, Mesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { builtinAssetForPreset, getBuiltinAssetBlob, isBuiltinAssetStorageKey, builtinManifestForPreset } from './builtinAssets';
import { getAssetBlob, putAssetBlob, deleteAssetBlob } from './assetStore';
import { authenticateVerifiedNativeAsset } from './verifiedImportRegistry';

describe('immutable offline original model catalogue',()=>{
  it.each([['hoshizaki-hr75bt3','near'],['maruzen-m822e','near'],['maruzen-m822e','far'],['hoshizaki-ssb48dt','near'],['tanico-tre-pr-150','near'],['tanico-tre-wt180nb','near']] as const)('authenticates actual compiled model %s / %s',async(id,lod)=>{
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
  it('retains the TRE-PR-150 support-centered envelope, four shelves and front/back symmetry',async()=>{
    const asset=builtinAssetForPreset('tanico-tre-pr-150')!;
    const blob=await getBuiltinAssetBlob(asset.storageKey);
    const gltf=await new GLTFLoader().parseAsync(await blob!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true);
    const size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(1500,3);
    expect(size.z).toBeCloseTo(600,3);
    expect(size.y).toBeCloseTo(1850,3);
    expect(box.min.y).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    const keys=new Set<string>();
    const shelfLevels=new Set<number>();
    let triangles=0;
    const key=(p:Vector3)=>[p.x,p.y,p.z].map(v=>Math.round(v*1e5)).join(',');
    gltf.scene.traverse(object=>{
      if(!(object instanceof Mesh))return;
      const positions=object.geometry.getAttribute('position');
      triangles+=(object.geometry.index?.count??positions.count)/3;
      for(let i=0;i<positions.count;i++){
        const position=new Vector3().fromBufferAttribute(positions,i).applyMatrix4(object.matrixWorld);
        keys.add(key(position));
      }
      if(object.name.startsWith('Shelf_end_rim')) shelfLevels.add(Math.round(new Box3().setFromObject(object,true).getCenter(new Vector3()).y*1000));
    });
    expect(triangles).toBe(5232);
    expect(shelfLevels.size).toBe(4);
    for(const vertex of keys){
      const [x,y,z]=vertex.split(',').map(Number);
      expect(keys.has([x,y,-z].join(','))).toBe(true);
    }
    // Symmetric authored geometry, not a structural/load or hardware certification.
  });
  it('retains the backguard-free TRE-WT-180NB envelope and actual 850mm top surface',async()=>{
    const asset=builtinAssetForPreset('tanico-tre-wt180nb')!;
    const blob=await getBuiltinAssetBlob(asset.storageKey);
    const gltf=await new GLTFLoader().parseAsync(await blob!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true);
    const size=box.getSize(new Vector3()).multiplyScalar(1000);
    expect(size.x).toBeCloseTo(1800,3);
    expect(size.z).toBeCloseTo(600,3);
    expect(size.y).toBeCloseTo(850,3);
    expect(box.min.y).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    const worktop=gltf.scene.getObjectByName('Worktop_sheet')!;
    expect(worktop).toBeDefined();
    const topBounds=new Box3().setFromObject(worktop,true);
    expect(topBounds.max.y).toBeCloseTo(box.max.y,6);
    expect(topBounds.max.y*1000).toBeCloseTo(850,3);
    expect((topBounds.max.y-topBounds.min.y)*1000).toBeCloseTo(1.2,3);
    const topSize=topBounds.getSize(new Vector3()).multiplyScalar(1000);
    expect(topSize.x).toBeCloseTo(1800,3);
    expect(topSize.z).toBeCloseTo(600,3);
    // This only verifies the modeled flat support plane, not its load or installation safety.
    expect(builtinAssetForPreset('tanico-tre-wt180')).toBeNull();
    expect(builtinAssetForPreset('tanico-tre-wt180nb','far')).toBeNull();
    expect(builtinManifestForPreset('tanico-tre-wt180nb')?.dimensionsMm).toEqual({width:1800,depth:600,height:850});
  });
  it('does not resolve unregistered preset or keys to arbitrary sources',async()=>{
    expect(builtinAssetForPreset('unknown')).toBeNull();
    expect(builtinAssetForPreset('hoshizaki-ssb48dt','far')).toBeNull();
    expect(builtinAssetForPreset('tanico-tre-pr-150','far')).toBeNull();
    expect(builtinManifestForPreset('tanico-tre-pr-150')?.dimensionsMm).toEqual({width:1500,depth:600,height:1850});
    expect(builtinManifestForPreset('hoshizaki-ssb48dt')?.dimensionsMm).toEqual({width:485,depth:450,height:1410});
    expect(await getAssetBlob('builtin:https://bad.invalid/')).toBeNull();
  });
});
