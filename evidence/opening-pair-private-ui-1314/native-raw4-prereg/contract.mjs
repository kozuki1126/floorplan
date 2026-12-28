// Private offline CG source diagnostic contract. No application/runtime wiring.
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {lstatSync,realpathSync,readdirSync,readFileSync,existsSync} from 'node:fs';
import {isAbsolute,join,resolve,dirname,relative} from 'node:path';
import {ADMISSIONS} from './admissions.mjs';
export const SHA=(bytes)=>createHash('sha256').update(bytes).digest('hex');
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const keys=(x,expected,label)=>{check(obj(x)&&Object.keys(x).length===expected.length&&expected.every(k=>own(x,k)),'invalid '+label+' keys');};
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const pathExact=x=>typeof x==='string'&&x.length>0&&x.length<=4096&&!x.includes('\u0000')&&isAbsolute(x)&&resolve(x)===x;
export const SOURCE_PINS={
  "src/components/ThreePreview.tsx": "b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154",
  "src/lib/cgUdsAuthoredSupportV1.ts": "90b4a14fd9df8be6f01e28eae9a3e1bc226b1cc8dbddb2d691753e4ad6069968",
  "src/lib/threeMaterials.ts": "6660f1d71038fb67189fd12ccdcb01620e92cf29e240d77213d8e245bafc4bfb",
  "src/lib/gltfMaterialCompatibility.ts": "fa894dba15af510903c9d82fe39ae4cfdbaf67a201ec09cba80ad482c8f41587",
  "src/lib/builtinAssets.ts": "379bd089d9e70086f924d68a82351277479cddc68f0323b985f28848d2f1c733",
  "src/lib/verifiedImportRegistry.ts": "ac85554e046e645436c9800f9dfba11145546da1706b48897d4000a036ed6d8b",
  "src/lib/storage.ts": "8309b764476f6fa84c4b67c09d9d7e78d522e1a8960d750a69b63fd0df4d6d62",
  "src/lib/walkthroughPlanV1.ts": "4d2d0fe6537a09cb2057f70a00891c1065eea97ae86cfe1d9246ea22db1ee1e5",
  "src/lib/cgGlbExportContract.ts": "ae9e8c20852abeb7a4120647b6cb178d89ec8ff39767e51e5d28fce04eb480b1",
  "src/lib/glbImageDedup.ts": "48959829e50866710627396f807b38e1cb31b94e56731116265cfc92ed721c49",
  "src/lib/proceduralMaterialMaps.ts": "5f99743a18d6811fa6a8240dfd10bc2a6d09c157b17677e1070dcacc613567a6",
  "package-lock.json": "2fa1935afbdf4d32802e55b05903a842f7284c5221ff5027ba5d80be0291ef5d"
};
// Exact 9e6fa8affb0d4801c0b75251d6d46871436f00e4 source snapshot; previous private receipts (including prior compact 1226 inventory) remain independent.
export const SOURCE_INVENTORY={files:1314,sha256:'7ae3bca1eca9e040b35afdf223d2a33308995a6cd8805d91506fefa160df7eeb',algorithm:'sorted-src-path-NUL-size-NUL-sha256-LF-v1'};
export const TOOL_PINS={runnerSha256:'f68c9e1190e903507516ca48d62f0b245da86bc4af41e22f750cc2a91b36bc79',admissionsSha256:'e57091eeadde9a382cffa6b01ae72f4a41373a37c39f45cf6975d3c4c78ea980',offlineVitestConfigSha256:'077d182f903bda2805696e0a3ec1d7bc53514988d1a93f1e4b569da9d3bb1cfa',baseViteConfigSha256:'31d7906a13c69e2d25786fd27664b3b2bd9b7e16a1c0d8aca8e76795d87331f8'};
export const BACKEND={node:'24.24.0',three:'0.185.1',vitest:'4.1.10',canvas:'0.1.100',nativeBinarySha256:'059a0873c1114a8a59195f6c4bc76eab9c4e928251003cd501b59bc8aaaf3fa0'};
export const BUDGET={timeoutMs:120000,killGraceMs:5000,maxNativeBytes:2097152,maxControlBytes:33554432,maxAssetBytes:1048576,maxAssetTotalBytes:8388608,maxImageCount:512,maxImageSide:2048,maxEncodedRgbaBytes:134217728,maxGlbBytes:33554432,maxReceiptBytes:16777216};
export function parseManifestBytes(raw){
 check(Buffer.isBuffer(raw)&&raw.length>0&&raw.length<=65536,'manifest byte limit');
 const text=new TextDecoder('utf-8',{fatal:true}).decode(raw);
 const m=JSON.parse(text);
 // Exact canonical representation prevents duplicate keys/hidden whitespace/ambiguous escaping.
 check(raw.equals(Buffer.from(JSON.stringify(m,null,2)+'\n','utf8')),'manifest must be canonical JSON, exactly two-space indentation + LF');
 return validateManifest(m);
}
export function validateManifest(m){
 keys(m,['schemaVersion','scope','admissionId','sourceRoot','sourceInventory','toolPins','backend','native','policy','controls','budget','outputDir'],'manifest');
 check(m.schemaVersion===1&&m.scope==='source-diagnostic-only','scope/version');
 check(typeof m.admissionId==='string'&&own(ADMISSIONS,m.admissionId),'unsupported native admission');
 const a=ADMISSIONS[m.admissionId];
 check(pathExact(m.sourceRoot)&&m.sourceRoot.startsWith('/tmp/offline-cg-source-'),'private source root required');
 check(pathExact(m.outputDir)&&dirname(m.outputDir)==='/tmp'&&/^\/tmp\/offline-cg-result-[a-z0-9-]+$/.test(m.outputDir),'private fresh output path required');
 keys(m.sourceInventory,Object.keys(SOURCE_INVENTORY),'source inventory');check(exact(m.sourceInventory,SOURCE_INVENTORY),'source inventory pin');
 keys(m.toolPins,Object.keys(TOOL_PINS),'tool pins');check(exact(m.toolPins,TOOL_PINS),'tool source pin');
 keys(m.backend,Object.keys(BACKEND),'backend');check(exact(m.backend,BACKEND),'backend pin');
 keys(m.budget,Object.keys(BUDGET),'budget');check(exact(m.budget,BUDGET),'fixed diagnostic budget');
 keys(m.native,['path','sha256','canonicalSha256','projectId','version'],'native');
 check(pathExact(m.native.path)&&m.native.sha256===a.nativeSha&&m.native.canonicalSha256===a.canonicalSha&&m.native.projectId===a.projectId&&m.native.version===a.version,'native source identity');
 keys(m.policy,['levelId','ceilingPolicy','ceilingSurfacePolicy'],'policy');
 check(m.policy.levelId===a.activeLevelId&&m.policy.ceilingPolicy===a.policy.ceilingPolicy&&m.policy.ceilingSurfacePolicy===a.policy.ceilingSurfacePolicy,'unsupported policy for source admission');
 keys(m.controls,Object.keys(a.controlRoles),'controls');
 for(const [role,sha] of Object.entries(a.controlRoles)){keys(m.controls[role],['path','sha256'],'control '+role);check(pathExact(m.controls[role].path)&&m.controls[role].sha256===sha,'control identity '+role)}
 check(new Set([m.native.path,...Object.values(m.controls).map(x=>x.path)]).size===1+Object.keys(m.controls).length,'reused input path');
 return m;
}
export function readPinned(path,expectedSha,maxBytes){
 check(pathExact(path)&&hex(expectedSha)&&Number.isSafeInteger(maxBytes)&&maxBytes>0,'invalid pinned file input');
 const st=lstatSync(path);check(st.isFile()&&!st.isSymbolicLink()&&realpathSync(path)===path,'nonregular/symlink input');
 check(st.size>0&&st.size<=maxBytes,'input byte budget');
 const raw=readFileSync(path);check(raw.length===st.size&&SHA(raw)===expectedSha,'input SHA mismatch');
 return raw;
}
export function assertFreshOutput(path){
 check(pathExact(path)&&dirname(path)==='/tmp'&&/^\/tmp\/offline-cg-result-[a-z0-9-]+$/.test(path),'private fresh output path required');
 const parent=lstatSync(dirname(path));check(parent.isDirectory()&&!parent.isSymbolicLink()&&realpathSync(dirname(path))===dirname(path),'output parent symlink');
 check(!existsSync(path),'output exists');
 // existsSync returns false for a broken symlink, lstat distinguishes it.
 try{lstatSync(path);throw Error('output entry exists')}catch(e){if(e?.code!=='ENOENT')throw e}
}
export function inventory(root){
 check(pathExact(root)&&lstatSync(root).isDirectory()&&realpathSync(root)===root,'source root invalid');
 const all=[];
 function walk(dir){
  for(const entry of readdirSync(dir,{withFileTypes:true})){
   const p=join(dir,entry.name);check(!entry.isSymbolicLink(),'source symlink '+p);
   if(entry.isDirectory())walk(p);else if(entry.isFile())all.push(p);else throw Error('unsupported source file '+p);
  }
 }
 walk(join(root,'src'));
 all.sort((a,b)=>relative(root,a)<relative(root,b)?-1:relative(root,a)>relative(root,b)?1:0);
 const hash=createHash('sha256');for(const p of all){const raw=readFileSync(p),name=relative(root,p);check(!name.includes('\n')&&!name.includes('\u0000'),'source filename');hash.update(name+'\0'+raw.length+'\0'+SHA(raw)+'\n')}
 return {files:all.length,sha256:hash.digest('hex'),algorithm:SOURCE_INVENTORY.algorithm};
}
export function checkNativeRoster(raw,a){
 const n=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
 check(n.app==='floorplan'&&n.version===a.version&&n.project?.id===a.projectId,'raw project/version mismatch');
 check(Array.isArray(n.assets)&&Array.isArray(n.fixtures)&&Array.isArray(n.fixtureTypes)&&Array.isArray(n.ceilings),'raw roster fields');
 const known=new Map(a.assets.map(x=>[x.id,x]));
 check(n.assets.length===known.size&&n.fixtures.length===a.fixtures.length,'raw asset/fixture count mismatch');
 check(n.assets.every(x=>known.has(x.id)&&x.byteLength===known.get(x.id).size&&x.mimeType==='model/gltf-binary'&&x.storageKey==='builtin:'+x.id.slice(8)&&x.storageKey.endsWith(known.get(x.id).sha.slice(0,12))),'raw builtin asset contract');
 check(new Set(n.assets.map(x=>x.id)).size===n.assets.length&&new Set(n.fixtureTypes.map(x=>x.id)).size===n.fixtureTypes.length&&new Set(n.fixtures.map(x=>x.id)).size===n.fixtures.length,'duplicate source ids');
 const expected=new Map(a.fixtures.map(x=>[x.id,x])),types=new Map(n.fixtureTypes.map(x=>[x.id,x]));
 check(n.fixtures.every(f=>{const e=expected.get(f.id);return e&&e.levelId===f.levelId&&types.get(f.fixtureTypeId)?.assetModelId===e.assetId&&known.get(e.assetId)?.sha===e.assetSha}),'raw fixture asset identity');
 check(exact(n.ceilings.map(x=>x.id).sort(),[...a.registeredCeilingIds].sort()),'raw ceiling roster');
 const total=a.assets.reduce((s,x)=>s+x.size,0);
 check(a.assets.every(x=>x.size>0&&x.size<=BUDGET.maxAssetBytes)&&total<=BUDGET.maxAssetTotalBytes,'asset byte budget');
 return {projectId:n.project.id,version:n.version,fixtureCount:n.fixtures.length,assetCount:n.assets.length,ceilingIds:n.ceilings.map(x=>x.id),assetBytes:total};
}
export function verifyBackend(root){
 check(process.versions.node===BACKEND.node,'Node ABI version mismatch');
 const req=createRequire(join(root,'package.json'));
 check(JSON.parse(readFileSync(join(dirname(req.resolve('three')),'..','package.json'),'utf8')).version===BACKEND.three,'Three version mismatch');
 check(req('vitest/package.json').version===BACKEND.vitest,'Vitest version mismatch');
 check(req('@napi-rs/canvas/package.json').version===BACKEND.canvas,'Skia package version mismatch');
 const binary=req.resolve('@napi-rs/canvas-linux-x64-gnu');
 check(SHA(readFileSync(binary))===BACKEND.nativeBinarySha256,'Skia native binary SHA mismatch');
 return BACKEND;
}
export function verifySource(root){
 const actual=inventory(root);check(exact(actual,SOURCE_INVENTORY),'source inventory mismatch');
 for(const [p,h] of Object.entries(SOURCE_PINS))readPinned(join(root,p),h,64*1024*1024);
 readPinned(join(root,'scripts/offline-cg/officialSourceDiagnostic.worker.ts'),TOOL_PINS.runnerSha256,65536);
 readPinned(join(root,'scripts/offline-cg/admissions.mjs'),TOOL_PINS.admissionsSha256,65536);
 readPinned(join(root,'scripts/offline-cg/vitest.offline.config.ts'),TOOL_PINS.offlineVitestConfigSha256,65536);
 readPinned(join(root,'vite.config.ts'),TOOL_PINS.baseViteConfigSha256,65536);
 return actual;
}
export function preflight(m){
 validateManifest(m);assertFreshOutput(m.outputDir);
 const a=ADMISSIONS[m.admissionId],actualInventory=verifySource(m.sourceRoot),backend=verifyBackend(m.sourceRoot);
 const native=readPinned(m.native.path,m.native.sha256,BUDGET.maxNativeBytes),nativeRoster=checkNativeRoster(native,a);
 const controlHashes={};for(const [role,p] of Object.entries(m.controls))controlHashes[role]=SHA(readPinned(p.path,p.sha256,BUDGET.maxControlBytes));
 return {admissionId:m.admissionId,nativeSha:m.native.sha256,canonicalSha:m.native.canonicalSha256,sourceInventory:actualInventory,backend,nativeRoster,controlHashes,scope:'preflight-only; native parser/canonical and real exported evidence pending'};
}
export function workerEnv(m,out){
 validateManifest(m);
 check(pathExact(out)&&out.startsWith('/tmp/offline-cg-result-')&&out.endsWith('/worker'),'private worker path');
 const a=ADMISSIONS[m.admissionId],env={
 FP_OFFLINE_ADMISSION_ID:m.admissionId,FP_OFFLINE_OUT:out,FP_OFFLINE_NATIVE:m.native.path,FP_OFFLINE_NATIVE_SHA:m.native.sha256,FP_OFFLINE_CANONICAL_SHA:m.native.canonicalSha256,
 FP_OFFLINE_HISTORICAL:m.controls.historicalBrowser.path,FP_OFFLINE_HISTORICAL_SHA:m.controls.historicalBrowser.sha256,
 FP_OFFLINE_LEVEL:m.policy.levelId,FP_OFFLINE_CEILING:m.policy.ceilingPolicy,FP_OFFLINE_SERIAL_CASE:a.mode,FP_OFFLINE_SOURCE_PINS:JSON.stringify(SOURCE_PINS)};
 if(m.controls.sameBackendV2)env.FP_OFFLINE_SKIA_V2_CONTROL=m.controls.sameBackendV2.path;
 if(m.controls.serialHistoricalReceipt){env.FP_OFFLINE_SKIA_V3_CONTROL_RECEIPT=m.controls.serialHistoricalReceipt.path;env.FP_OFFLINE_SKIA_V3_CONTROL_RECEIPT_SHA=m.controls.serialHistoricalReceipt.sha256}
 if(m.controls.sameSourceActive)env.FP_OFFLINE_SKIA_ACTIVE_40=m.controls.sameSourceActive.path;
 if(m.controls.historicalBrowserPassive)env.FP_OFFLINE_BROWSER_PASSIVE_40=m.controls.historicalBrowserPassive.path;
 return env;
}
export function validateWorkerInvocation(m,manifestPath,manifestSha,out,cwd,actualEnv,supervisor){
 validateManifest(m);
 check(pathExact(manifestPath)&&hex(manifestSha)&&manifestPath.endsWith('/manifest.json')&&dirname(manifestPath).startsWith(m.outputDir+'.work-')&&dirname(dirname(manifestPath))==='/tmp'&&out===join(dirname(manifestPath),'worker')&&cwd===m.sourceRoot,'private supervisor path binding');
 check(actualEnv.FP_OFFLINE_SUPERVISOR_MANIFEST===manifestPath&&actualEnv.FP_OFFLINE_SUPERVISOR_MANIFEST_SHA===manifestSha,'manifest env binding');
 const expected=workerEnv(m,out);for(const [k,v] of Object.entries(expected))check(actualEnv[k]===v,'worker env mismatch '+k);
 const a=ADMISSIONS[m.admissionId];
 check(obj(supervisor)&&supervisor.terminal==='HOLD_WORKER_PENDING'&&supervisor.manifestSha===manifestSha&&supervisor.admissionId===m.admissionId&&supervisor.rendererAdmission===false&&supervisor.videoAdmission===false&&supervisor.packageAdmission===false,'private pending supervisor receipt');
 check(supervisor.preflight?.nativeSha===a.nativeSha&&supervisor.preflight.canonicalSha===a.canonicalSha&&exact(supervisor.preflight.sourceInventory,SOURCE_INVENTORY)&&exact(supervisor.preflight.backend,BACKEND)&&exact(supervisor.preflight.controlHashes,a.controlRoles),'supervisor preflight exact');
 return true;
}
export function validateWorkerReceipt(r,m,exitCode,signal,outputSha,outputBytes){
 validateManifest(m);const a=ADMISSIONS[m.admissionId];
 check(exitCode===0&&!signal&&obj(r)&&r.terminal==='OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY','worker terminal HOLD');
 check(r.admissionId===m.admissionId&&r.nativeSha===a.nativeSha&&r.canonicalSha===a.canonicalSha&&!r.rendererAdmission&&!r.videoAdmission&&!r.packageAdmission,'worker source/admission mismatch');
 check(r.rendererAdmission===false&&r.videoAdmission===false&&r.packageAdmission===false,'admission flags must be explicitly false');
 check(r.output?.fileSha===a.expectedRawSha&&r.output?.size===a.expectedRawBytes&&outputSha===a.expectedRawSha&&outputBytes===a.expectedRawBytes,'raw artifact gate');
 check(r.output.nodes===a.expectedSourceNodeCount&&r.output.accessors===a.expectedNonImageAccessorCount&&r.output.imageCount===a.expectedImageCount,'structural gate');
 check(r.serializedEncoder?.maxActive===1&&r.serializedEncoder.active===0&&r.serializedEncoder.enqueued===a.expectedImageCount&&r.serializedEncoder.resolved===a.expectedImageCount&&r.serializedEncoder.rejected===0&&r.serializedEncoder.encodedRgbaBudget>0&&r.serializedEncoder.encodedRgbaBudget<=BUDGET.maxEncodedRgbaBytes,'serialized encoder gate');
 check(Array.isArray(r.fixtureRows)&&Array.isArray(r.assetRoster)&&exact(r.fixtureRows.map(f=>({id:f.id,assetId:f.asset,assetSha:f.sha,levelId:f.levelId})),a.fixtures)&&exact([...r.assetRoster].sort((x,y)=>x.id.localeCompare(y.id)),a.assets),'fixture/asset roster gate');
 check(exact(r.cgEvidence?.registeredCeilingIds,a.registeredCeilingIds)&&exact(r.cgEvidence?.includedCeilingIds,a.registeredCeilingIds),'ceiling roster gate');
 if(a.mode==='historical-control')check(r.sameBackendControl?.logicalEncodedExact===true&&r.sameBackendControl.logicalPixelsExact===true&&r.sameBackendControl.nonImageExact===true&&r.sameBackendControl.exactFields===true,'historical control gate');
 else check(r.sameBackendControlPredecessor?.receiptSha===a.controlRoles.serialHistoricalReceipt,'serialized control predecessor gate');
 if(a.mode==='alternate-passive-source')check(r.passiveCross?.activeCross?.nonImageExact===true&&r.passiveCross.activeCross.materialOnlyExpectedEmissionRemoved===true&&r.passiveCross.activeCross.nodeOnlyExpectedPassiveMetadata===true&&r.passiveCross.activeCross.logicalEncodedImagesExact===true&&r.passiveCross.browserCross.nonImageExact===true&&r.passiveCross.browserCross.materialsExact===true&&r.passiveCross.browserCross.nodesExact===true,'passive source gate');
 return {terminal:'OFFLINE_CG_DIAGNOSTIC_PASS_ONLY',admissionId:m.admissionId,sourceSha:a.nativeSha,canonicalSha:a.canonicalSha,outputSha,outputBytes,fixtureCount:a.fixtures.length,assetCount:a.assets.length,rendererAdmission:false,videoAdmission:false,packageAdmission:false};
}
