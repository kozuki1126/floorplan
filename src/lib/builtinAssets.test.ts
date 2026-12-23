import { describe, expect, it } from 'vitest';
import { builtinAssetForPreset, getBuiltinAssetBlob, isBuiltinAssetStorageKey, builtinManifestForPreset } from './builtinAssets';
import { getAssetBlob, putAssetBlob, deleteAssetBlob } from './assetStore';
import { authenticateVerifiedNativeAsset } from './verifiedImportRegistry';

describe('immutable offline original model catalogue',()=>{
  it.each([['hoshizaki-hr75bt3','near'],['maruzen-m822e','near'],['maruzen-m822e','far']] as const)('authenticates actual compiled model %s / %s',async(id,lod)=>{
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
  it('does not resolve unregistered preset or keys to arbitrary sources',async()=>{
    expect(builtinAssetForPreset('unknown')).toBeNull();
    expect(await getAssetBlob('builtin:https://bad.invalid/')).toBeNull();
  });
});
