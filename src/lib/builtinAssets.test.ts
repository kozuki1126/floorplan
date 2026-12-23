import { describe, expect, it } from 'vitest';
import { Box3, Mesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { builtinAssetForPreset, getBuiltinAssetBlob, isBuiltinAssetStorageKey, builtinManifestForPreset } from './builtinAssets';
import { getAssetBlob, putAssetBlob, deleteAssetBlob } from './assetStore';
import { authenticateVerifiedNativeAsset } from './verifiedImportRegistry';

describe('immutable offline original model catalogue',()=>{
  it.each([['hoshizaki-hr75bt3','near'],['hoshizaki-hr75bt3','far'],['maruzen-m822e','near'],['maruzen-m822e','far'],['hoshizaki-ssb48dt','near'],['tanico-tre-pr-150','near'],['tanico-tre-wt180nb','near'],['tanico-tre-pr-150','far'],['tanico-tre-wt180nb','far']] as const)('authenticates actual compiled model %s / %s',async(id,lod)=>{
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
    expect(builtinManifestForPreset('tanico-tre-wt180nb')?.dimensionsMm).toEqual({width:1800,depth:600,height:850});
  });
  it.each([
    ['hoshizaki-hr75bt3',[750,1910,650],300,4,4,25976],
    ['tanico-tre-pr-150',[1500,1850,600],432,36,2,57020],
    ['tanico-tre-wt180nb',[1800,850,600],392,22,2,41912],
  ] as const)('authenticates separate opaque compact geometry for %s without changing near attachment',async(id,dimensions,triangleCount,drawCount,materialCount,bytes)=>{
    const near=builtinAssetForPreset(id)!;
    const far=builtinAssetForPreset(id,'far')!;
    expect(near).toEqual(builtinAssetForPreset(id,'near'));
    expect(far.id).not.toBe(near.id);
    expect(far.storageKey).not.toBe(near.storageKey);
    expect(far.byteLength).toBe(bytes);
    const blob=await getBuiltinAssetBlob(far.storageKey);
    const gltf=await new GLTFLoader().parseAsync(await blob!.arrayBuffer(),'');
    gltf.scene.updateMatrixWorld(true);
    const box=new Box3().setFromObject(gltf.scene,true);
    const size=box.getSize(new Vector3()).multiplyScalar(1000);
    size.toArray().forEach((n,index)=>expect(n).toBeCloseTo(dimensions[index],3));
    expect(box.min.y).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).x).toBeCloseTo(0,6);
    expect(box.getCenter(new Vector3()).z).toBeCloseTo(0,6);
    let triangles=0,draws=0;
    const materials=new Set();
    gltf.scene.traverse(object=>{
      if(!(object instanceof Mesh))return;
      triangles+=(object.geometry.index?.count??object.geometry.getAttribute('position').count)/3;
      expect(Array.isArray(object.material)).toBe(false);
      const material=Array.isArray(object.material)?object.material[0]:object.material;
      expect(material.transparent).toBe(false);
      expect(material.opacity).toBe(1);
      materials.add(material);
      draws++;
    });
    expect(triangles).toBe(triangleCount);
    expect(draws).toBe(drawCount);
    expect(materials.size).toBe(materialCount);
    // Lightweight offline candidates do not substitute the near export asset.
  });
  it('preserves the original HR-75BT3 native export while authenticating the new compact revision separately',async()=>{
    const near=builtinAssetForPreset('hoshizaki-hr75bt3')!;
    const far=builtinAssetForPreset('hoshizaki-hr75bt3','far')!;
    const nearManifest=builtinManifestForPreset('hoshizaki-hr75bt3')!;
    const farManifest=builtinManifestForPreset('hoshizaki-hr75bt3','far')!;
    expect(nearManifest.revision).toBe('0.1.0');
    expect(nearManifest.sha256).toBe('705859afede9bd4b42c32b9048cc81c8ebddc19dcbd5c41d8772f8fe9fc181ff');
    expect(near.byteLength).toBe(268784);
    expect(farManifest.revision).toBe('0.1.1');
    expect(farManifest.derivedFromNearSha256).toBe(nearManifest.sha256);
    expect(farManifest.sha256).toBe('2c5518f1fd7fdb579bd5c69c69df6852b41cfbc248d5706be8d8937146665f97');
    expect(far.storageKey).not.toBe(near.storageKey);
  });
  it('does not resolve unregistered preset or keys to arbitrary sources',async()=>{
    expect(builtinAssetForPreset('unknown')).toBeNull();
    expect(builtinAssetForPreset('hoshizaki-ssb48dt','far')).toBeNull();
    expect(builtinManifestForPreset('tanico-tre-pr-150')?.dimensionsMm).toEqual({width:1500,depth:600,height:1850});
    expect(builtinManifestForPreset('hoshizaki-ssb48dt')?.dimensionsMm).toEqual({width:485,depth:450,height:1410});
    expect(await getAssetBlob('builtin:https://bad.invalid/')).toBeNull();
  });
});
