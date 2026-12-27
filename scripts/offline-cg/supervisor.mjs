#!/usr/bin/env node
// Private bounded diagnostic process supervisor. No app mount, runtime changes, external network, render or publication.
import {spawn} from 'node:child_process';
import {mkdtempSync,openSync,closeSync,writeFileSync,readFileSync,renameSync,lstatSync,existsSync} from 'node:fs';
import {join,basename,dirname} from 'node:path';
import {parseManifestBytes,readPinned,preflight,verifySource,assertFreshOutput,workerEnv,validateWorkerReceipt,SHA,BUDGET} from './contract.mjs';
import {ADMISSIONS} from './admissions.mjs';
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const appendAtomic=(path,record)=>{const tmp=path+'.tmp';writeFileSync(tmp,JSON.stringify(record,null,2)+'\n',{flag:'wx'});renameSync(tmp,path)};
const args=process.argv.slice(2);
let manifest,work,supervisor,workerProcess=null,timer=null,killTimer=null,interrupted=null;
function killOwned(signal){
 if(!workerProcess?.pid)return;
 try{process.kill(-workerProcess.pid,signal)}catch(e){if(e?.code!=='ESRCH')throw e}
}
function terminate(reason){
 if(interrupted!==null)return;interrupted=reason;
 killOwned('SIGTERM');killTimer=setTimeout(()=>killOwned('SIGKILL'),BUDGET.killGraceMs);
}
const onInt=()=>terminate('SIGINT'),onTerm=()=>terminate('SIGTERM');
try{
 check(args.length===4&&args[0]==='--manifest'&&args[2]==='--sha256','usage: node supervisor.mjs --manifest /absolute/file.json --sha256 <sha256>');
 const mraw=readPinned(args[1],args[3],65536);manifest=parseManifestBytes(mraw);
 assertFreshOutput(manifest.outputDir);
 work=mkdtempSync(join(dirname(manifest.outputDir),basename(manifest.outputDir)+'.work-'));
 const mp=join(work,'manifest.json'),sp=join(work,'supervisor.json');
 writeFileSync(mp,mraw,{flag:'wx'});
 supervisor={terminal:'HOLD_RUNNING_NOT_ADMITTED',scope:'private source diagnostic, no app/browser/package/render/video admission',manifestSha:SHA(mraw),admissionId:manifest.admissionId,rendererAdmission:false,videoAdmission:false,packageAdmission:false,startedAt:new Date().toISOString()};
 appendAtomic(sp,supervisor);
 try{
  supervisor.preflight=preflight(manifest);supervisor.terminal='HOLD_WORKER_PENDING';appendAtomic(sp,supervisor);
  const env={...process.env};
  for(const k of Object.keys(env))if(k.startsWith('FP_OFFLINE_')||k==='NODE_OPTIONS'||k.startsWith('VITEST_'))delete env[k];
  Object.assign(env,workerEnv(manifest,join(work,'worker')),{CI:'true',FP_OFFLINE_SUPERVISOR_MANIFEST:mp,FP_OFFLINE_SUPERVISOR_MANIFEST_SHA:SHA(mraw)});
  // Only this exact locally installed test runner, no npx/download/shell.
  const runner=join(manifest.sourceRoot,'node_modules/vitest/vitest.mjs'),logPath=join(work,'worker.log');
  const fd=openSync(logPath,'wx');
  process.on('SIGINT',onInt);process.on('SIGTERM',onTerm);
  let result;
  try{
   workerProcess=spawn(process.execPath,[runner,'run','--config','scripts/offline-cg/vitest.offline.config.ts','scripts/offline-cg/officialSourceDiagnostic.worker.ts','--exclude','evidence/**','--maxWorkers=1'],{cwd:manifest.sourceRoot,env,stdio:['ignore',fd,fd],detached:true});
   result=await new Promise((resolve,reject)=>{
    workerProcess.once('error',reject);
    workerProcess.once('close',(code,signal)=>resolve({code,signal}));
    timer=setTimeout(()=>terminate('TIMEOUT'),BUDGET.timeoutMs);
   });
  }finally{
   closeSync(fd);if(timer)clearTimeout(timer);if(killTimer)clearTimeout(killTimer);
   process.off('SIGINT',onInt);process.off('SIGTERM',onTerm);
  }
  supervisor.workerExit={...result,interrupted};appendAtomic(sp,supervisor);
  check(interrupted===null,'worker interrupted '+interrupted);
  check(result.code===0&&!result.signal,'worker exited before admitted terminal');
  const wp=join(work,'worker','receipt.json'),glb=join(work,'worker','offline-diagnostic.glb');
  const st=lstatSync(wp);check(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=BUDGET.maxReceiptBytes,'worker receipt size/type');
  const rb=readFileSync(wp),r=JSON.parse(rb.toString('utf8')),a=ADMISSIONS[manifest.admissionId];
  supervisor.workerReceiptSha=SHA(rb);
  const raw=readPinned(glb,a.expectedRawSha,BUDGET.maxGlbBytes);
  supervisor.verified=validateWorkerReceipt(r,manifest,result.code,result.signal,SHA(raw),raw.length);
  // Source and exact input bytes unchanged across worker execution.
  supervisor.sourceAfter=verifySource(manifest.sourceRoot);
  readPinned(manifest.native.path,manifest.native.sha256,BUDGET.maxNativeBytes);
  for(const c of Object.values(manifest.controls))readPinned(c.path,c.sha256,BUDGET.maxControlBytes);
  supervisor.terminal='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY';
 }catch(e){
  supervisor.terminal='HOLD_OFFLINE_CG_DIAGNOSTIC';
  supervisor.error=String(e);
 }finally{
  supervisor.finishedAt=new Date().toISOString();appendAtomic(sp,supervisor);
 }
 // Keep partial HOLD evidence as-is; atomically publish a fresh directory only.
 assertFreshOutput(manifest.outputDir);
 renameSync(work,manifest.outputDir);work=null;
 console.log(JSON.stringify({terminal:supervisor.terminal,admissionId:manifest.admissionId,outputDir:manifest.outputDir,rendererAdmission:false,videoAdmission:false,packageAdmission:false,...(supervisor.error?{error:supervisor.error}:{})}));
 process.exitCode=supervisor.terminal==='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'?0:2;
}catch(e){
 // Invalid manifest cannot select an output path. A failed final rename keeps private partial work;
 // an unfinalized .work-* folder is never accepted as PASS by this supervisor.
 console.error(JSON.stringify({terminal:'HOLD_PRECHECK_OR_UNFINALIZED',error:String(e),...(work?{partialWork:work}:{}),rendererAdmission:false,videoAdmission:false,packageAdmission:false}));
 process.exitCode=2;
}
