import {readFile,stat,readdir} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const root=resolve(process.argv[2]??''),native=resolve(process.argv[3]??'');
assert(process.argv.length===4&&root.startsWith('/tmp/')&&native==='/tmp/cafe-P0-service-redesign-source.floorplan.json');
const dist=join(root,'checkout-adapter-proof-dist');
const sha=b=>createHash('sha256').update(b).digest('hex');
const pin=async p=>{const b=await readFile(p);return {bytes:b.length,sha256:sha(b)}};
const raw=await readFile(native),rawSha=sha(raw);
assert.equal(rawSha,'6d79768dc06785927d97f591312f07176808b032731319db66b648f87de9b244');
const hostId='fixture-fictional-cafe-service-redesign-bl005-reference';
const hostPreset='storeexpress-61-830-18-1-white-smalltop-open-h1100',devicePreset='toshibatec-qt300-15-white-max419';
const evidence=[
 {key:'host',preset:hostPreset,revision:'0.1.0',size:85952,sha:'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2',catalogBytes:15552,catalogSha:'1ced967b2bd9c422ff3a211cef5ce7a3a47de4b89379d34b77528d5d6a32f630'},
 {key:'device',preset:devicePreset,revision:'0.1.1',size:52540,sha:'d3bf40ddd50fe883c67517f370b6a185ecd5739d0d9b474795ac09681354d88c',catalogBytes:12890,catalogSha:'d8296ffa5fb91580c86f338f1786bb4d351765ff8ca84b36789d332e21490802'},
];
const calls=[],realFetch=globalThis.fetch.bind(globalThis);
globalThis.fetch=async(input,init)=>{
 assert(typeof input==='string'&&input.startsWith('data:'),'non-data network request prohibited');
 calls.push({scheme:'data:',urlChars:input.length});
 return realFetch(input,init);
};
let result;
try{
 const m=await import(pathToFileURL(join(dist,'adapter-proof.mjs')).href);
 assert.equal(calls.length,0,'import must not fetch');
 const d=m.parseDocument(raw.toString('utf8'));assert(d,'historical native parser admission');
 assert.equal(d.fixtures.length,31);assert.equal(d.fixtures.filter(f=>f.assetPresetId===hostPreset).length,1);assert.equal(d.fixtures.filter(f=>f.assetPresetId===devicePreset).length,0);
 const before=m.canonicalDocumentJson(d),rawBefore=JSON.stringify(d),currentCanonical=m.walkthroughSourceCanonicalV1(d),oldCanonical=m.walkthroughSourceCanonicalV1(JSON.parse(raw.toString('utf8')));
 assert(currentCanonical&&oldCanonical);assert.equal(sha(Buffer.from(oldCanonical)), '641ed633a374cdc409e2581ef3ec1819cd9811e68464cd37e5dd1c2f96a3826d');
 const originalAndCurrentCanonicalEqual=oldCanonical===currentCanonical;
 // This actual historical source is expected to be scene-preserving through the native parser.
 assert.equal(originalAndCurrentCanonicalEqual,true,'historical native parse changed scene; HOLD');
 const snapshotBytes=Buffer.from(before),snapSha=sha(snapshotBytes);
 assert.notEqual(snapSha,rawSha,'expected separately serialized current snapshot, not original imported bytes');
 const q={activeLevelId:'level_ground',selectedFixtureIds:[hostId],role:'staff-main-exposed'};
 const admission=m.admitCheckoutSupportSnapshotV1(d,q);assert.equal(admission.ok,true);assert.equal(calls.length,0,'pure admission must not fetch');
 const rawEvidence={};
 for(const e of evidence){
  const catalog=Buffer.from(e.key==='host'?m.hostCatalogText:m.deviceCatalogText,'utf8');
  const file=await readFile(join(root,'assets/catalog',e.preset+'.json'));
  assert.equal(catalog.length,e.catalogBytes);assert.equal(sha(catalog),e.catalogSha);assert(catalog.equals(file),'bundled catalog bytes mismatch');
  const a=m.builtinAssetForPreset(e.preset,'near',e.revision);assert(a&&a.byteLength===e.size&&a.storageKey.endsWith(e.sha.slice(0,12)));
  const blob=await m.getBuiltinAssetBlob(a.storageKey);assert(blob&&blob.size===e.size&&blob.type==='model/gltf-binary');
  const actual=Buffer.from(await blob.arrayBuffer());assert.equal(sha(actual),e.sha);
  const sourceGlb=await readFile(join(root,'src/assets/builtin',e.preset+'-v'+e.revision+'-near.glb'));
  assert(actual.equals(sourceGlb),'bundled built-in GLB bytes mismatch');
  rawEvidence[e.key]={catalog:{bytes:catalog.length,sha256:sha(catalog)},glb:{bytes:actual.length,sha256:sha(actual)},registeredKey:a.storageKey};
 }
 assert.equal(calls.length,2);
 const results={};
 for(const role of ['staff-main-exposed','customer-small-top']){
  const v=await m.inspectCheckoutSupportSnapshotV1(d,{...q,role},()=>true);
  assert.equal(v.state,'reference-result',JSON.stringify(v));assert.equal(v.source.kind,'current-in-memory-export-format-snapshot-not-import-original');assert.equal(v.source.label,'現在図面スナップショット（未保存）');assert.equal(v.source.rawNativeSha256,snapSha);assert.equal(v.source.byteLength,snapshotBytes.length);assert.equal(v.source.canonicalSha256,sha(Buffer.from(currentCanonical)));
  for(const k of ['nativeAdmission','supportAdmission','fixtureCreated','physicalAdmission','rendererAdmission','videoAdmission'])assert.equal(v[k],false);
  if(role==='staff-main-exposed'){assert.equal(v.inspection.ok,true);assert.equal(v.inspection.geometry.baseFlMm,900);assert.equal(v.inspection.geometry.topFlMm,1319);assert.equal(v.inspection.geometry.marginsMm.front,60);assert.equal(v.inspection.geometry.marginsMm.rear,60);assert(Math.abs(v.inspection.geometry.marginsMm.left-398.3)<1e-9);assert(Math.abs(v.inspection.geometry.marginsMm.right-398.3)<1e-9);}
  else{assert.equal(v.inspection.ok,false);assert.equal(v.inspection.issue,'overhang');assert.equal(v.inspection.geometry.baseFlMm,1100);assert.equal(v.inspection.geometry.topFlMm,1519);assert.equal(v.inspection.geometry.marginsMm.front,-40);assert.equal(v.inspection.geometry.marginsMm.rear,-40);}
  results[role]=v;
 }
 assert.equal(calls.length,6,'exact independent two reads + two per role');
 const stale=await m.inspectCheckoutSupportSnapshotV1(d,q,()=>false);assert.equal(stale.state,'hold');assert.equal(stale.issue,'stale-source');assert.equal(calls.length,6);
 assert.equal(m.canonicalDocumentJson(d),before);assert.equal(JSON.stringify(d),rawBefore);assert.equal(sha(await readFile(native)),rawSha);
 const distFiles={};
 async function scan(dir,prefix=''){for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name),key=prefix+e.name;if(e.isDirectory())await scan(p,key+'/');else if(e.isFile()&&(await stat(p)).isFile())distFiles[key]=await pin(p);else throw Error('unexpected output type');}}
 await scan(dist);
 result={terminal:'PRODUCTION_ENTRY_BYTE_PROOF_ONLY',scope:'Vite production-mode isolated ES entry in Node; no App mount/browser/renderer/video/package/physical admission',native:{bytes:raw.length,sha256:rawSha,originalCanonicalSha256:sha(Buffer.from(oldCanonical)),originalAndCurrentCanonicalEqual},currentSnapshot:{bytes:snapshotBytes.length,sha256:snapSha,canonicalSha256:sha(Buffer.from(currentCanonical)),label:'現在図面スナップショット（未保存）',notOriginalRaw:true},rawEvidence,results,stale,calls,originalAndCurrentSourceUnchanged:true,distFiles};
}catch(error){
 result={terminal:'HOLD_PRODUCTION_ENTRY_PROOF',scope:'isolated entry only',error:String(error),stack:error?.stack,calls};process.exitCode=2;
}finally{globalThis.fetch=realFetch;}
console.log(JSON.stringify(result,null,2));
