#!/usr/bin/env node
// LOCAL MART phase1 independent raw discovery supervisor. No standard admission, browser, renderer or video.
import {spawn} from 'node:child_process';
import {mkdtempSync,openSync,closeSync,writeFileSync,readFileSync,renameSync,lstatSync,existsSync,realpathSync} from 'node:fs';
import {join,basename,dirname,isAbsolute} from 'node:path';
import {readPinned,verifySource,verifyBackend,assertFreshOutput,SHA,BUDGET} from './contract.mjs';
const SOURCE_ROOT='/tmp/offline-cg-source-localmart-1226-raw',SOURCE_SHA='7e1015248c99e6cfac7ca9e8b62042c447e33e1e5d850673be0eeea2a579aa07',NATIVE_SHA='c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0';
const WORKER='scripts/offline-cg/localmartRawDiscovery.worker.ts',CONFIG='scripts/offline-cg/vitest.localmart-raw.config.ts',WORKER_SHA='0537e58b2c86c8ba32bbbf85dc6146496bf0578f5dfce71791a7cdbaf8a77781',CONFIG_SHA='e583a2067dab396a0dcc5394338aa35448099b51eb4ce73ffb2171195c013353';
const check=(ok,msg)=>{if(!ok)throw Error(msg)};const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const atomic=(path,obj)=>{const tmp=path+'.tmp';writeFileSync(tmp,JSON.stringify(obj,null,2)+'\n',{flag:'wx'});renameSync(tmp,path);};
const flags={rendererAdmission:false,videoAdmission:false,packageAdmission:false};
let work=null,child=null,timer=null,killer=null,interrupted=null,receipt;
function kill(signal){if(child?.pid){try{process.kill(-child.pid,signal)}catch(e){if(e.code!=='ESRCH')throw e;}}}
function interrupt(reason){if(interrupted!==null)return;interrupted=reason;kill('SIGTERM');killer=setTimeout(()=>kill('SIGKILL'),BUDGET.killGraceMs);}
const onInt=()=>interrupt('SIGINT'),onTerm=()=>interrupt('SIGTERM');
const PHASE0='/tmp/offline-cg-result-localmart-phase0-v1',CANONICAL_SHA='71c0b53f8dfe0a62960cdffbc367381b9b32fcc7e16e83951a697e21097ac068',PHASE0_RECEIPT_SHA='217cb93ad25025d2dd92f4b1b40bce816b8939ef67a0d78343ea878124a68e34',PHASE0_SUPERVISOR_SHA='21d04e8b322a5b0fd556e1d8ab2bee03c2331a25eac4f327f88a5b52e4fecac0';
const phase0Receipt=join(PHASE0,'worker','receipt.json'),phase0Supervisor=join(PHASE0,'supervisor.json'),phase0Canonical=join(PHASE0,'worker','canonical-source.json');
const [native,arm,outputDir,...extra]=process.argv.slice(2);
try{
 check(extra.length===0&&isAbsolute(native??'')&&(arm==='A0'||arm==='A1')&&typeof outputDir==='string'&&/^\/tmp\/offline-cg-result-localmart-raw-[a-z0-9-]+$/.test(outputDir),'usage: node localmartRawSupervisor.mjs /absolute/exact-native A0|A1 /tmp/offline-cg-result-localmart-raw-<new>');
 check(process.cwd()===SOURCE_ROOT&&realpathSync(SOURCE_ROOT)===SOURCE_ROOT,'exact fresh private source root');
 assertFreshOutput(outputDir);
 const sourceInventory=verifySource(SOURCE_ROOT);check(sourceInventory.files===1226&&sourceInventory.sha256===SOURCE_SHA,'exact current compact source');
 const backend=verifyBackend(SOURCE_ROOT),raw=readPinned(native,NATIVE_SHA,BUDGET.maxNativeBytes);check(raw.length===40326,'native bytes');
 readPinned(join(SOURCE_ROOT,WORKER),WORKER_SHA,65536);readPinned(join(SOURCE_ROOT,CONFIG),CONFIG_SHA,65536);
 const p0=JSON.parse(readPinned(phase0Receipt,PHASE0_RECEIPT_SHA,2*1024*1024).toString('utf8')),s0=JSON.parse(readPinned(phase0Supervisor,PHASE0_SUPERVISOR_SHA,65536).toString('utf8'));readPinned(phase0Canonical,CANONICAL_SHA,2*1024*1024);check(p0.terminal==='LOCALMART_PHASE0_NATIVE_IMPORT_PASS_ONLY'&&s0.terminal==='LOCALMART_PHASE0_SUPERVISOR_PASS_ONLY'&&s0.workerReceiptSha===PHASE0_RECEIPT_SHA&&same(p0.sourceInventory,sourceInventory)&&p0.canonicalSha===CANONICAL_SHA&&p0.importPass===21&&p0.importHold===0,'actual exact phase0 lineage');
 const manifest={schemaVersion:1,scope:'localmart-phase1-independent-raw-discovery-only',arm,sourceRoot:SOURCE_ROOT,sourceInventory,native,nativeSha:NATIVE_SHA,nativeBytes:40326,canonicalSha:CANONICAL_SHA,phase0Receipt,phase0ReceiptSha:PHASE0_RECEIPT_SHA,phase0Supervisor,phase0SupervisorSha:PHASE0_SUPERVISOR_SHA,phase0Canonical,workerSha:WORKER_SHA,configSha:CONFIG_SHA,outputDir};
 const mraw=Buffer.from(JSON.stringify(manifest,null,2)+'\n'),manifestSha=SHA(mraw);
 work=mkdtempSync(join(dirname(outputDir),basename(outputDir)+'.work-'));const mp=join(work,'manifest.json'),sp=join(work,'supervisor.json');writeFileSync(mp,mraw,{flag:'wx'});
 receipt={terminal:'HOLD_WORKER_PENDING',scope:'independent full CG raw discovery; no prior whole raw expected SHA; no renderer or automatic admission',arm,manifestSha,sourceInventory,backend,...flags,startedAt:new Date().toISOString()};atomic(sp,receipt);
 try{
  const env={...process.env};for(const k of Object.keys(env))if(k.startsWith('FP_OFFLINE_')||k.startsWith('FP_ATELIER_')||k.startsWith('FP_LOCALMART_')||k==='NODE_OPTIONS'||k.startsWith('VITEST_'))delete env[k];
  Object.assign(env,{CI:'true',FP_LOCALMART_RAW_MANIFEST:mp,FP_LOCALMART_RAW_MANIFEST_SHA:manifestSha,FP_LOCALMART_RAW_OUT:join(work,'worker')});
  const fd=openSync(join(work,'worker.log'),'wx');process.on('SIGINT',onInt);process.on('SIGTERM',onTerm);
  let result;
  try{child=spawn(process.execPath,[join(SOURCE_ROOT,'node_modules/vitest/vitest.mjs'),'run','--config',CONFIG,WORKER,'--exclude','evidence/**','--maxWorkers=1'],{cwd:SOURCE_ROOT,env,stdio:['ignore',fd,fd],detached:true});result=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',(code,signal)=>resolve({code,signal}));timer=setTimeout(()=>interrupt('TIMEOUT'),BUDGET.timeoutMs);});}
  finally{closeSync(fd);if(timer)clearTimeout(timer);if(killer)clearTimeout(killer);process.off('SIGINT',onInt);process.off('SIGTERM',onTerm);}
  receipt.workerExit={...result,interrupted};atomic(sp,receipt);check(interrupted===null&&result.code===0&&!result.signal,'worker exit/interruption');
  const wp=join(work,'worker','receipt.json'),st=lstatSync(wp);check(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=BUDGET.maxReceiptBytes,'worker receipt type/size');
  const rb=readFileSync(wp),r=JSON.parse(rb.toString('utf8'));receipt.workerReceiptSha=SHA(rb);
  check(r.terminal==='LOCALMART_PHASE1_RAW_DISCOVERY_ONLY_NOT_ADMITTED'&&r.arm===arm&&r.manifestSha===manifestSha&&r.nativeSha===NATIVE_SHA&&r.canonicalSha===CANONICAL_SHA&&r.phase0ReceiptSha===PHASE0_RECEIPT_SHA&&same(r.sourceInventory,sourceInventory)&&same(r.backend,backend),'worker source terminal');
  check(r.rendererAdmission===false&&r.videoAdmission===false&&r.packageAdmission===false&&r.fixtureRows?.length===21&&new Set(r.fixtureRows.map(x=>x.id)).size===21&&r.fixtureRows.reduce((n,x)=>n+x.triangleCount,0)===46066&&r.assetRoster?.length===10&&r.rawRoles?.rawFixtures?.length===21&&r.rawRoles?.openingGroups?.length===5&&r.rawRoles?.proxyNodes?.length===0,'whole-source fixture and opening roster');
  check(r.serializedEncoder?.maxActive===1&&r.serializedEncoder.active===0&&r.serializedEncoder.rejected===0&&r.serializedEncoder.enqueued===r.serializedEncoder.resolved&&r.output?.imageCount>0&&r.output.imageCount===r.serializedEncoder.resolved,'actual serial procedural image gate');
  const rawOut=readPinned(join(work,'worker','offline-diagnostic.glb'),r.output.fileSha,BUDGET.maxGlbBytes);check(rawOut.length===r.output.size,'actual GLB raw size');receipt.rawObserved={sha256:r.output.fileSha,bytes:rawOut.length,scope:'discovery only, no prior expected hash or normal sample admission'};
  receipt.sourceAfter=verifySource(SOURCE_ROOT);check(same(receipt.sourceAfter,sourceInventory),'source unchanged');readPinned(native,NATIVE_SHA,BUDGET.maxNativeBytes);readPinned(phase0Receipt,PHASE0_RECEIPT_SHA,2*1024*1024);readPinned(phase0Supervisor,PHASE0_SUPERVISOR_SHA,65536);readPinned(phase0Canonical,CANONICAL_SHA,2*1024*1024);readPinned(join(SOURCE_ROOT,WORKER),WORKER_SHA,65536);readPinned(join(SOURCE_ROOT,CONFIG),CONFIG_SHA,65536);
  receipt.verified={fixtures:21,assets:10,fixtureTriangles:46066,scope:'one whole source raw arm only; A0/A1 byte equality pending independent comparison',...flags};receipt.terminal='LOCALMART_PHASE1_SUPERVISOR_RAW_DISCOVERY_ONLY';
 }catch(e){receipt.terminal='HOLD_LOCALMART_PHASE1';receipt.error=String(e);}finally{receipt.finishedAt=new Date().toISOString();atomic(sp,receipt);}
 assertFreshOutput(outputDir);renameSync(work,outputDir);work=null;console.log(JSON.stringify({terminal:receipt.terminal,outputDir,...flags,...(receipt.error?{error:receipt.error}:{})}));process.exitCode=receipt.terminal==='LOCALMART_PHASE1_SUPERVISOR_RAW_DISCOVERY_ONLY'?0:2;
}catch(e){console.error(JSON.stringify({terminal:'HOLD_LOCALMART_PRECHECK_OR_UNFINALIZED',error:String(e),...(work?{partialWork:work}:{}),...flags}));process.exitCode=2;}
