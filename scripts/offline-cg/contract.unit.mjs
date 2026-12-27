// Pure contract tests only; no scene creation, renderer or worker run.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,symlinkSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {ADMISSIONS} from './admissions.mjs';
import {SOURCE_INVENTORY,TOOL_PINS,BACKEND,BUDGET,SHA,parseManifestBytes,validateManifest,readPinned,assertFreshOutput,inventory,checkNativeRoster,workerEnv,validateWorkerInvocation,validateWorkerReceipt} from './contract.mjs';
const clone=x=>structuredClone(x);
const manifest=(id='historical-30-control')=>{
 const a=ADMISSIONS[id];return {schemaVersion:1,scope:'source-diagnostic-only',admissionId:id,sourceRoot:'/tmp/offline-cg-source-test',sourceInventory:clone(SOURCE_INVENTORY),toolPins:clone(TOOL_PINS),backend:clone(BACKEND),native:{path:'/tmp/native-test.json',sha256:a.nativeSha,canonicalSha256:a.canonicalSha,projectId:a.projectId,version:a.version},policy:{levelId:a.activeLevelId,ceilingPolicy:a.policy.ceilingPolicy,ceilingSurfacePolicy:a.policy.ceilingSurfacePolicy},controls:Object.fromEntries(Object.entries(a.controlRoles).map(([k,v])=>[k,{path:'/tmp/'+k+'-test.bin',sha256:v}])),budget:clone(BUDGET),outputDir:'/tmp/offline-cg-result-test'};
};
const bytes=x=>Buffer.from(JSON.stringify(x,null,2)+'\n');
const rejected=(edit,pattern,id)=>{const m=manifest(id);edit(m);assert.throws(()=>validateManifest(m),pattern)};
test('four exact sample manifest identities and explicit policies',()=>{for(const id of Object.keys(ADMISSIONS)){const m=manifest(id);assert.deepEqual(parseManifestBytes(bytes(m)),m);assert.equal(ADMISSIONS[id].fixtures.length,id.includes('40')?40:id.includes('31')?31:30)}});
test('reject arbitrary native, unapproved source ID, stale canonical or project',()=>{
 rejected(m=>m.admissionId='future-store',/unsupported native/);rejected(m=>m.native.sha256='a'.repeat(64),/native source identity/);rejected(m=>m.native.canonicalSha256='b'.repeat(64),/native source identity/);rejected(m=>m.native.projectId='other',/native source identity/);rejected(m=>m.native.version=3,/native source identity/);
});
test('reject policy mismatch; passive is only separately admitted 40 source',()=>{rejected(m=>m.policy.ceilingPolicy='omit-cutaway',/unsupported policy/);rejected(m=>m.policy.ceilingSurfacePolicy='passive-registered-white',/unsupported policy/,'historical-30-control');rejected(m=>m.policy.ceilingSurfacePolicy='none',/unsupported policy/,'alternate-40-passive');rejected(m=>m.policy.levelId='other',/unsupported policy/)});
test('reject unknown fields, duplicated JSON keys and noncanonical representation',()=>{
 rejected(m=>m.rendererAdmission=true,/invalid manifest keys/);
 const good=bytes(manifest()).toString();assert.throws(()=>parseManifestBytes(Buffer.from(good.replace('"schemaVersion": 1,','"schemaVersion": 1,\n  "schemaVersion": 1,'))),/canonical JSON/);
 assert.throws(()=>parseManifestBytes(Buffer.from(JSON.stringify(manifest()))),/canonical JSON/);
 assert.throws(()=>parseManifestBytes(Buffer.alloc(65537,32)),/manifest byte limit/);
 assert.throws(()=>parseManifestBytes(Buffer.from([0xff])),/encoded data|UTF-8/i);
});
test('reject old source pins, wrong backend, driver or altered budget',()=>{rejected(m=>m.sourceInventory.sha256='0'.repeat(64),/source inventory pin/);rejected(m=>m.toolPins.runnerSha256='0'.repeat(64),/tool source pin/);rejected(m=>m.backend.canvas='0.1.99',/backend pin/);rejected(m=>m.budget.maxImageCount=1024,/fixed diagnostic budget/);rejected(m=>m.budget.timeoutMs=1,/fixed diagnostic budget/)});
test('reject missing stale and unexpected control role; paths cannot alias',()=>{rejected(m=>delete m.controls.sameBackendV2,/invalid controls keys/);rejected(m=>m.controls.sameBackendV2.sha256='0'.repeat(64),/control identity/);rejected(m=>m.controls.extra={path:'/tmp/a',sha256:'0'.repeat(64)},/invalid controls keys/);rejected(m=>m.controls.sameBackendV2.path=m.native.path,/reused input path/)});
test('reject path traversal, relative, nonprivate output/source and unsupported scope',()=>{rejected(m=>m.native.path='../native',/native source identity/);rejected(m=>m.native.path='/tmp/../native',/native source identity/);rejected(m=>m.sourceRoot='/workspace/project',/private source root/);rejected(m=>m.outputDir='/tmp/other-result',/fresh output/);rejected(m=>m.scope='production',/scope\/version/)});
test('actual pinned file SHA,size and symlink behavior in temporary fixture',()=>{const d=mkdtempSync('/tmp/offline-cg-contract-test-');try{const p=join(d,'file'),l=join(d,'link');writeFileSync(p,'actual');assert.equal(readPinned(p,SHA(Buffer.from('actual')),6).toString(),'actual');assert.throws(()=>readPinned(p,'0'.repeat(64),6),/SHA mismatch/);assert.throws(()=>readPinned(p,SHA(Buffer.from('actual')),5),/byte budget/);symlinkSync(p,l);assert.throws(()=>readPinned(l,SHA(Buffer.from('actual')),6),/symlink/)}finally{rmSync(d,{recursive:true,force:true})}});
test('fresh output collision including broken symlink cannot be overwritten',()=>{const p='/tmp/offline-cg-result-test-'+randomUUID();try{assertFreshOutput(p);mkdirSync(p);assert.throws(()=>assertFreshOutput(p),/output exists/);rmSync(p,{recursive:true});symlinkSync('/tmp/does-not-exist-'+randomUUID(),p);assert.throws(()=>assertFreshOutput(p),/output entry exists/)}finally{rmSync(p,{recursive:true,force:true})}});
test('source inventory deterministic and symlink fail closed',()=>{const d=mkdtempSync('/tmp/offline-cg-contract-test-');try{mkdirSync(join(d,'src'));writeFileSync(join(d,'src','b'),'b');writeFileSync(join(d,'src','a'),'a');const c=inventory(d);assert.equal(c.files,2);assert.equal(c.sha256,SHA(Buffer.from('src/a\0'+1+'\0'+SHA(Buffer.from('a'))+'\nsrc/b\0'+1+'\0'+SHA(Buffer.from('b'))+'\n')));symlinkSync(join(d,'src','a'),join(d,'src','link'));assert.throws(()=>inventory(d),/source symlink/)}finally{rmSync(d,{recursive:true,force:true})}});
test('synthetic roster parser only; exact allowed fixture asset link and duplicate checks',()=>{
 const a=ADMISSIONS['p0-service-31-active'];
 const n={app:'floorplan',version:4,project:{id:a.projectId},assets:a.assets.map(x=>({id:x.id,byteLength:x.size,mimeType:'model/gltf-binary',storageKey:'builtin:'+x.id.slice(8)})),fixtureTypes:a.assets.map((x,i)=>({id:'type-'+i,assetModelId:x.id})),fixtures:a.fixtures.map(x=>({id:x.id,levelId:x.levelId,fixtureTypeId:'type-'+a.assets.findIndex(z=>z.id===x.assetId)})),ceilings:[]};
 assert.equal(checkNativeRoster(bytes(n),a).fixtureCount,31);
 const wrong=clone(n);wrong.fixtures[0].fixtureTypeId='unknown';assert.throws(()=>checkNativeRoster(bytes(wrong),a),/fixture asset identity/);
 const alias=clone(n);alias.assets[0].storageKey='builtin:unknown';assert.throws(()=>checkNativeRoster(bytes(alias),a),/builtin asset contract/);
 const dup=clone(n);dup.fixtures[1].id=dup.fixtures[0].id;assert.throws(()=>checkNativeRoster(bytes(dup),a),/duplicate source ids/);
 // This synthetic object cannot pass native SHA admission/preflight.
 assert.notEqual(SHA(bytes(n)),a.nativeSha);
});
test('explicit worker env uses only admitted controls and source path',()=>{const m=manifest('alternate-40-passive');const env=workerEnv(m,'/tmp/offline-cg-result-test.work-abc/worker');assert.equal(env.FP_OFFLINE_SERIAL_CASE,'alternate-passive-source');assert.equal(env.FP_OFFLINE_BROWSER_PASSIVE_40,m.controls.historicalBrowserPassive.path);assert.equal(env.FP_OFFLINE_SKIA_ACTIVE_40,m.controls.sameSourceActive.path);assert.throws(()=>workerEnv(m,'/tmp/other/worker'),/private worker/);});
function syntheticReceipt(id){const a=ADMISSIONS[id];return {admissionId:id,terminal:'OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY',nativeSha:a.nativeSha,canonicalSha:a.canonicalSha,rendererAdmission:false,videoAdmission:false,packageAdmission:false,output:{fileSha:a.expectedRawSha,size:a.expectedRawBytes,nodes:a.expectedSourceNodeCount,accessors:a.expectedNonImageAccessorCount,imageCount:a.expectedImageCount},serializedEncoder:{maxActive:1,active:0,enqueued:a.expectedImageCount,resolved:a.expectedImageCount,rejected:0,encodedRgbaBudget:90000000},fixtureRows:a.fixtures.map(f=>({id:f.id,asset:f.assetId,sha:f.assetSha,levelId:f.levelId})),assetRoster:a.assets,cgEvidence:{registeredCeilingIds:a.registeredCeilingIds,includedCeilingIds:a.registeredCeilingIds},sameBackendControl:{logicalEncodedExact:true,logicalPixelsExact:true,nonImageExact:true,exactFields:true},sameBackendControlPredecessor:{receiptSha:a.controlRoles.serialHistoricalReceipt},passiveCross:{activeCross:{nonImageExact:true,materialOnlyExpectedEmissionRemoved:true,nodeOnlyExpectedPassiveMetadata:true,logicalEncodedImagesExact:true},browserCross:{nonImageExact:true,materialsExact:true,nodesExact:true}}}};
test('synthetic terminal contract only, no generated artifact: all four pass exact fields',()=>{for(const id of Object.keys(ADMISSIONS)){let m=manifest(id),r=syntheticReceipt(id),a=ADMISSIONS[id];let x=validateWorkerReceipt(r,m,0,null,a.expectedRawSha,a.expectedRawBytes);assert.equal(x.terminal,'OFFLINE_CG_DIAGNOSTIC_PASS_ONLY');assert.equal(x.rendererAdmission,false);assert.equal(x.packageAdmission,false)}});
test('abrupt worker exit and incomplete/unverified receipt fail closed',()=>{const id='historical-30-control',m=manifest(id),r=syntheticReceipt(id),a=ADMISSIONS[id];assert.throws(()=>validateWorkerReceipt(r,m,1,null,a.expectedRawSha,a.expectedRawBytes),/terminal HOLD/);assert.throws(()=>validateWorkerReceipt(r,m,null,'SIGKILL',a.expectedRawSha,a.expectedRawBytes),/terminal HOLD/);assert.throws(()=>validateWorkerReceipt(null,m,0,null,a.expectedRawSha,a.expectedRawBytes),/terminal HOLD/);assert.throws(()=>validateWorkerReceipt({...r,terminal:'HOLD'},m,0,null,a.expectedRawSha,a.expectedRawBytes),/terminal HOLD/)});
test('reject altered output/queue/asset/ceiling/control or admission flags',()=>{const id='alternate-40-passive',m=manifest(id),a=ADMISSIONS[id];const f=(edit,p)=>{let r=syntheticReceipt(id);edit(r);assert.throws(()=>validateWorkerReceipt(r,m,0,null,a.expectedRawSha,a.expectedRawBytes),p)};f(r=>r.output.fileSha='0'.repeat(64),/raw artifact gate/);f(r=>r.serializedEncoder.maxActive=2,/serialized encoder gate/);f(r=>r.serializedEncoder.encodedRgbaBudget=BUDGET.maxEncodedRgbaBytes+1,/serialized encoder gate/);f(r=>r.fixtureRows[0].sha='0'.repeat(64),/fixture\/asset roster gate/);f(r=>r.cgEvidence.includedCeilingIds=[],/ceiling roster gate/);f(r=>r.sameBackendControlPredecessor.receiptSha='0'.repeat(64),/control predecessor/);f(r=>r.passiveCross.activeCross.logicalEncodedImagesExact=false,/passive source gate/);f(r=>r.packageAdmission=true,/source\/admission mismatch/)});

// A synthetic pending receipt proves only invocation checks (no actual backend/scene).
function invocationFixture(){
 const m=manifest('alternate-40-passive'),manifestPath=m.outputDir+'.work-abc/manifest.json',out=m.outputDir+'.work-abc/worker',manifestSha=SHA(bytes(m)),a=ADMISSIONS[m.admissionId];
 const env={...workerEnv(m,out),FP_OFFLINE_SUPERVISOR_MANIFEST:manifestPath,FP_OFFLINE_SUPERVISOR_MANIFEST_SHA:manifestSha};
 const proof={terminal:'HOLD_WORKER_PENDING',manifestSha,admissionId:m.admissionId,rendererAdmission:false,videoAdmission:false,packageAdmission:false,preflight:{nativeSha:a.nativeSha,canonicalSha:a.canonicalSha,sourceInventory:clone(SOURCE_INVENTORY),backend:clone(BACKEND),controlHashes:clone(a.controlRoles)}};
 return {m,manifestPath,out,manifestSha,env,proof};
}
test('worker invocation requires exact explicit supervisor manifest/path/env/preflight',()=>{const x=invocationFixture();assert.equal(validateWorkerInvocation(x.m,x.manifestPath,x.manifestSha,x.out,x.m.sourceRoot,x.env,x.proof),true)});
test('worker invocation rejects absent/mismatched supervisor proof and direct/altered env',()=>{
 const run=(edit,expect)=>{const x=invocationFixture();edit(x);assert.throws(()=>validateWorkerInvocation(x.m,x.manifestPath,x.manifestSha,x.out,x.m.sourceRoot,x.env,x.proof),expect)};
 run(x=>delete x.env.FP_OFFLINE_SUPERVISOR_MANIFEST,/manifest env binding/);
 run(x=>x.env.FP_OFFLINE_NATIVE_SHA='0'.repeat(64),/worker env mismatch/);
 run(x=>x.manifestPath='/tmp/other/manifest.json',/private supervisor path binding/);
 run(x=>x.out='/tmp/offline-cg-result-wrong/worker',/private supervisor path binding/);
 run(x=>x.proof.terminal='PASS',/private pending supervisor receipt/);
 run(x=>x.proof.preflight.sourceInventory.files=1198,/supervisor preflight exact/);
 run(x=>x.proof.preflight.controlHashes.sameSourceActive='0'.repeat(64),/supervisor preflight exact/);
});
