import {it,expect,vi} from 'vitest';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parseDocument} from '../../src/lib/storage';
import {getAssetBlob} from '../../src/lib/assetStore';
import {builtinAssetForPreset,builtinManifestForPreset} from '../../src/lib/builtinAssets';
import {authenticateVerifiedNativeAsset} from '../../src/lib/verifiedImportRegistry';
const native='/tmp/mugi-bl039-link-v1.floorplan.json';
const sha=(b:Uint8Array|ArrayBuffer)=>createHash('sha256').update(b instanceof ArrayBuffer?new Uint8Array(b):b).digest('hex');
it('MUGI exact sixteen builtin reads, no IndexedDB/network and exact authenticated bytes',async()=>{
 const out=process.env.ASSET_READ_BUILTIN16_RECEIPT!;expect(out.startsWith('/tmp/')).toBe(true);expect(existsSync(out)).toBe(false);
 const raw=readFileSync(native);expect(sha(raw)).toBe('fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b');
 const d=parseDocument(raw.toString('utf8'));if(!d)throw Error('exact MUGI native not parsed');
 expect(d.assets).toHaveLength(16);expect(d.fixtures).toHaveLength(30);expect(d.assets.every(a=>a.storageKey.startsWith('builtin:')&&a.mimeType==='model/gltf-binary')).toBe(true);
 expect(d.materials.every(m=>!m.baseColorAssetId&&!m.normalAssetId)).toBe(true);
 const before=JSON.stringify(d),open=vi.fn(()=>{throw Error('builtin tried to open IndexedDB');}),real=globalThis.fetch.bind(globalThis);
 vi.stubGlobal('indexedDB',{open});const fetch=vi.spyOn(globalThis,'fetch').mockImplementation(async(input,init)=>{if(typeof input!=='string'||!input.startsWith('data:'))throw Error('builtin attempted network');return real(input,init);});
 const receipts=[];
 try{
  for(const a of d.assets){
   const blob=await getAssetBlob(a.storageKey);expect(blob?.size).toBe(a.byteLength);expect(blob?.type).toBe(a.mimeType);if(!blob)throw Error('missing builtin');
   const bytes=await blob.arrayBuffer(),v=await authenticateVerifiedNativeAsset(bytes);if(!v)throw Error('builtin authentication lost');
   expect(v.sha256).toBe(sha(bytes));expect(v.byteLength).toBe(a.byteLength);expect(a.storageKey.endsWith(v.sha256.slice(0,12))).toBe(true);
   expect(builtinManifestForPreset(v.presetId,v.lod,v.revision)).toEqual(v);
   expect(builtinAssetForPreset(v.presetId,v.lod,v.revision)).toMatchObject({id:a.id,storageKey:a.storageKey,byteLength:a.byteLength,mimeType:a.mimeType});
   receipts.push({id:a.id,storageKey:a.storageKey,sha256:v.sha256,bytes:v.byteLength,revision:v.revision,lod:v.lod,presetId:v.presetId});
  }
  expect(open).not.toHaveBeenCalled();expect(fetch).toHaveBeenCalledTimes(16);expect(fetch.mock.calls.every(([input])=>typeof input==='string'&&input.startsWith('data:'))).toBe(true);
  expect(JSON.stringify(d)).toBe(before);expect(sha(readFileSync(native))).toBe(sha(raw));
  writeFileSync(out,JSON.stringify({terminal:'PASS_MUGI_BUILTIN16_EXACT_READ_ONLY',sourceSHA:sha(raw),fixtures:30,assets:16,dataURLFetches:16,networkFetches:0,IDBOpens:0,nativeUnchanged:true,receipts},null,2)+'\n',{flag:'wx'});
 }finally{fetch.mockRestore();vi.unstubAllGlobals();}
},30000);
