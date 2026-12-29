import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {builtinAssetForPreset,builtinManifestForPreset,getBuiltinAssetBlob} from './builtinAssets';
import {getAssetBlob} from './assetStore';
import {EXTERNAL_BUILTIN_PINS_V1,externalBuiltinPathV1} from './externalBuiltinDeliveryV1';
/** Runs only in the physically transformed, inverse-checked source stage.
 * Fetch is injected; it is not actual browser or network traffic. */
describe.runIf(process.env.FLOORPLAN_EXTERNAL_BUILTIN_TRANSFORMED_TEST==='1')('actual transformed delivery entrypoint',()=>{
 it('metadata/placement catalog never fetch, explicit source and assetStore read use exact fixed path, same source hash, unknown key no fetch',async()=>{const base='https://floorplan.invalid/design/index.html',p=EXTERNAL_BUILTIN_PINS_V1.find(x=>x.presetId==='tanico-tre-wt90nb'&&x.lod==='near')!,raw=readFileSync(new URL('../assets/builtin/'+p.file,import.meta.url));const fetcher=vi.fn(async(input:Parameters<typeof fetch>[0])=>{const u=String(input);expect(u).toBe(new URL('./'+externalBuiltinPathV1(p),base).href);const r=new Response(Uint8Array.from(raw).buffer,{headers:{'content-length':String(p.bytes)}});Object.defineProperty(r,'url',{value:u});return r;});vi.stubGlobal('window',{location:{href:base}});vi.stubGlobal('fetch',fetcher);try{const asset=builtinAssetForPreset(p.presetId,'near',p.revision)!;const manifest=builtinManifestForPreset(p.presetId,'near',p.revision);expect(manifest?.sha256).toBe(p.sha256);expect(fetcher).not.toHaveBeenCalled();expect(await getBuiltinAssetBlob('builtin:unknown')).toBeNull();expect(fetcher).not.toHaveBeenCalled();const b=await getBuiltinAssetBlob(asset.storageKey);expect(b?.size).toBe(p.bytes);expect(createHash('sha256').update(Buffer.from(await b!.arrayBuffer())).digest('hex')).toBe(p.sha256);expect(fetcher).toHaveBeenCalledTimes(1);const second=await getAssetBlob(asset.storageKey);expect(second?.size).toBe(p.bytes);expect(fetcher).toHaveBeenCalledTimes(2);}finally{vi.unstubAllGlobals();}});
});
