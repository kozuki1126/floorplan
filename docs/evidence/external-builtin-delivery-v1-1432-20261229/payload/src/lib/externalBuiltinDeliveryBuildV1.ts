/** Exact source-only transport transform; default offline source untouched. */
import pinsJson from './externalBuiltinDeliveryPinsV1.json';
import {ARCHIVE_GENERATED_PRIVATE_CONFLICTS_V2,ARCHIVE_GENERATED_PRIVATE_FLAG_V2} from './archiveGeneratedPrivateBuildTransformV2';
import {ARCHIVE_GENERATED_PRIVATE_FLAG_V1} from './archiveGeneratedPrivateBuildTransformV1';
export const EXTERNAL_BUILTIN_DELIVERY_FLAG_V1='VITE_BUILTIN_EXTERNAL_DELIVERY_V1';
export const EXTERNAL_BUILTIN_DELIVERY_CONFLICTS_V1=[...ARCHIVE_GENERATED_PRIVATE_CONFLICTS_V2,ARCHIVE_GENERATED_PRIVATE_FLAG_V1,ARCHIVE_GENERATED_PRIVATE_FLAG_V2,'VITE_HIBIKI_NATIVE_CONTINUATION_PDF_V1']as const;
export const EXTERNAL_BUILTIN_DELIVERY_PINS_V1=Object.freeze(pinsJson.map(p=>Object.freeze(p)));
export const externalBuiltinFileV1=(p:(typeof EXTERNAL_BUILTIN_DELIVERY_PINS_V1)[number])=>'builtin-models/'+p.sha256+'/'+p.file;
export function resolveExternalBuiltinDeliveryPrivateV1(env:Readonly<Record<string,string|undefined>>){const on=env[EXTERNAL_BUILTIN_DELIVERY_FLAG_V1]==='1';if(on&&EXTERNAL_BUILTIN_DELIVERY_CONFLICTS_V1.some(k=>env[k]==='1'))throw Error('External builtin delivery V1 cannot combine with another pilot.');return on;}
const oldBody="export async function getBuiltinAssetBlob(key:string):Promise<Blob|null> {\n  const entry=records.find(r=>r.asset.storageKey===key);\n  if(!entry)return null;\n  // Vite must produce a data URL; do not allow an arbitrary network source here.\n  if(!entry.url.startsWith('data:'))throw new Error('組込GLBがオフライン形式ではありません');\n  const response=await fetch(entry.url);\n  const buffer=await response.arrayBuffer();\n  const verified=await authenticateVerifiedNativeAsset(buffer);\n  if(!verified||verified.sha256!==entry.manifest.sha256||verified.byteLength!==entry.manifest.byteLength)throw new Error('組込GLBのSHA256照合に失敗しました');\n  return new Blob([buffer],{type:'model/gltf-binary'});\n}";
const newBody="export async function getBuiltinAssetBlob(key:string,scope:ExternalBuiltinReadScopeV1={}):Promise<Blob|null> {\n  const entry=records.find(r=>r.asset.storageKey===key);\n  if(!entry)return null;\n  return readExternalBuiltinAssetV1(entry.url,window.location.href,entry.manifest,scope);\n}";
const insertion="import {readExternalBuiltinAssetV1,type ExternalBuiltinReadScopeV1} from './externalBuiltinDeliveryV1';\n";
export const EXTERNAL_BUILTIN_TRANSFORM_SHA_V1=Object.freeze({'builtinAssets.ts':'379bd089d9e70086f924d68a82351277479cddc68f0323b985f28848d2f1c733','fixtureGeometryInspection.ts':'d30afd5d03aaf02a131b65e7f788d136c2601488802df0cfab24ad6bd32b4e9d','tenantDepthFixturePreflight.ts':'a7260130b6b72551cb5159df50a8834b2a230fbed104b470bebeeefcc1323c0e','tenantDepthFixtureRosterScene.ts':'7e889b64c7f4f74375709f6a5aebb639910a7fc91697bcfee00abac22f0c1e9e'});
type K=keyof typeof EXTERNAL_BUILTIN_TRANSFORM_SHA_V1;
const exactReplace=(s:string,a:string,b:string)=>{if(s.split(a).length!==2||s.includes(b))throw Error('External builtin delivery source anchor mismatch.');return s.replace(a,()=>b);};
export function transformExternalBuiltinDeliveryV1(key:K,source:string,sha:string){if(sha!==EXTERNAL_BUILTIN_TRANSFORM_SHA_V1[key])throw Error('External builtin delivery source differs; requalification required.');let s=source;const edits:Array<readonly[string,string]>=[];
 if(key==='builtinAssets.ts'){
  for(const p of EXTERNAL_BUILTIN_DELIVERY_PINS_V1)edits.push([`import ${p.var} from '../assets/builtin/${p.file}?inline';`,`const ${p.var}='./${externalBuiltinFileV1(p)}';`]);
  edits.push(["import { authenticateVerifiedNativeAsset, verifiedNativeManifestForPreset, type VerifiedNativeAsset } from './verifiedImportRegistry';",insertion+"import { verifiedNativeManifestForPreset, type VerifiedNativeAsset } from './verifiedImportRegistry';"],[oldBody,newBody]);
 }else if(key==='fixtureGeometryInspection.ts')edits.push(['getBuiltinAssetBlob(fresh.asset.storageKey)','getBuiltinAssetBlob(fresh.asset.storageKey,{signal,current:()=>!signal.aborted&&isCurrent()})']);
 else if(key==='tenantDepthFixturePreflight.ts')edits.push(['getBuiltinAssetBlob(asset.storageKey)','getBuiltinAssetBlob(asset.storageKey,{signal,current:valid})']);
 else if(key==='tenantDepthFixtureRosterScene.ts')edits.push(['getBuiltinAssetBlob(asset.storageKey)','getBuiltinAssetBlob(asset.storageKey,{signal,current:valid})']);
 for(const [a,b]of edits)s=exactReplace(s,a,b);let inverse=s;for(const [a,b]of [...edits].reverse())inverse=exactReplace(inverse,b,a);if(inverse!==source)throw Error('External builtin delivery inverse mismatch.');return s;
}
