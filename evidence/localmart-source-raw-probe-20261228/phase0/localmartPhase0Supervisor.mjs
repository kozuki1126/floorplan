#!/usr/bin/env node
// LOCAL MART phase0 private process supervisor. No standard admission, browser, scene export, renderer or video.
import {spawn} from 'node:child_process';
import {mkdtempSync,openSync,closeSync,writeFileSync,readFileSync,renameSync,lstatSync,existsSync,realpathSync} from 'node:fs';
import {join,basename,dirname,isAbsolute} from 'node:path';
import {readPinned,verifySource,verifyBackend,assertFreshOutput,SHA,BUDGET} from './contract.mjs';
const SOURCE_ROOT='/tmp/offline-cg-source-localmart-1226-compact',SOURCE_SHA='7e1015248c99e6cfac7ca9e8b62042c447e33e1e5d850673be0eeea2a579aa07',NATIVE_SHA='c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0';
const WORKER='scripts/offline-cg/localmartPhase0Import.worker.ts',CONFIG='scripts/offline-cg/vitest.localmart-phase0.config.ts',WORKER_SHA='bb6dce178062060785ebc607b6bc5274ce6738a193cbabb272881497790dd162',CONFIG_SHA='3e2db8c328b31e04e37a80d1046b99e8621a3716cc1c1a703fa95272b09d398a';
const check=(ok,msg)=>{if(!ok)throw Error(msg)};const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const atomic=(path,obj)=>{const tmp=path+'.tmp';writeFileSync(tmp,JSON.stringify(obj,null,2)+'\n',{flag:'wx'});renameSync(tmp,path);};
const flags={rendererAdmission:false,videoAdmission:false,packageAdmission:false};
let work=null,child=null,timer=null,killer=null,interrupted=null,receipt;
function kill(signal){if(child?.pid){try{process.kill(-child.pid,signal)}catch(e){if(e.code!=='ESRCH')throw e;}}}
function interrupt(reason){if(interrupted!==null)return;interrupted=reason;kill('SIGTERM');killer=setTimeout(()=>kill('SIGKILL'),BUDGET.killGraceMs);}
const onInt=()=>interrupt('SIGINT'),onTerm=()=>interrupt('SIGTERM');
const [native,outputDir,...extra]=process.argv.slice(2);
try{
 check(extra.length===0&&isAbsolute(native??'')&&typeof outputDir==='string'&&/^\/tmp\/offline-cg-result-localmart-phase0-[a-z0-9-]+$/.test(outputDir),'usage: node localmartPhase0Supervisor.mjs /absolute/exact-native /tmp/offline-cg-result-localmart-phase0-<new>');
 check(process.cwd()===SOURCE_ROOT&&realpathSync(SOURCE_ROOT)===SOURCE_ROOT,'exact fresh private source root');
 assertFreshOutput(outputDir);
 const sourceInventory=verifySource(SOURCE_ROOT);check(sourceInventory.files===1226&&sourceInventory.sha256===SOURCE_SHA,'exact current compact source');
 const backend=verifyBackend(SOURCE_ROOT),raw=readPinned(native,NATIVE_SHA,BUDGET.maxNativeBytes);check(raw.length===40326,'native bytes');
 readPinned(join(SOURCE_ROOT,WORKER),WORKER_SHA,65536);readPinned(join(SOURCE_ROOT,CONFIG),CONFIG_SHA,65536);
 const manifest={schemaVersion:1,scope:'localmart-phase0-parser-import-only',sourceRoot:SOURCE_ROOT,sourceInventory,native,nativeSha:NATIVE_SHA,nativeBytes:40326,workerSha:WORKER_SHA,configSha:CONFIG_SHA,outputDir};
 const mraw=Buffer.from(JSON.stringify(manifest,null,2)+'\n'),manifestSha=SHA(mraw);
 work=mkdtempSync(join(dirname(outputDir),basename(outputDir)+'.work-'));const mp=join(work,'manifest.json'),sp=join(work,'supervisor.json');writeFileSync(mp,mraw,{flag:'wx'});
 receipt={terminal:'HOLD_WORKER_PENDING',scope:'exact source parse and individual imported fixture roots only; no scene export or automatic admission',manifestSha,sourceInventory,backend,...flags,startedAt:new Date().toISOString()};atomic(sp,receipt);
 try{
  const env={...process.env};for(const k of Object.keys(env))if(k.startsWith('FP_OFFLINE_')||k.startsWith('FP_ATELIER_')||k.startsWith('FP_LOCALMART_')||k==='NODE_OPTIONS'||k.startsWith('VITEST_'))delete env[k];
  Object.assign(env,{CI:'true',FP_LOCALMART_MANIFEST:mp,FP_LOCALMART_MANIFEST_SHA:manifestSha,FP_LOCALMART_OUT:join(work,'worker')});
  const fd=openSync(join(work,'worker.log'),'wx');process.on('SIGINT',onInt);process.on('SIGTERM',onTerm);
  let result;
  try{child=spawn(process.execPath,[join(SOURCE_ROOT,'node_modules/vitest/vitest.mjs'),'run','--config',CONFIG,WORKER,'--exclude','evidence/**','--maxWorkers=1'],{cwd:SOURCE_ROOT,env,stdio:['ignore',fd,fd],detached:true});result=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',(code,signal)=>resolve({code,signal}));timer=setTimeout(()=>interrupt('TIMEOUT'),BUDGET.timeoutMs);});}
  finally{closeSync(fd);if(timer)clearTimeout(timer);if(killer)clearTimeout(killer);process.off('SIGINT',onInt);process.off('SIGTERM',onTerm);}
  receipt.workerExit={...result,interrupted};atomic(sp,receipt);check(interrupted===null&&result.code===0&&!result.signal,'worker exit/interruption');
  const wp=join(work,'worker','receipt.json'),st=lstatSync(wp);check(st.isFile()&&!st.isSymbolicLink()&&st.size>0&&st.size<=BUDGET.maxReceiptBytes,'worker receipt type/size');
  const rb=readFileSync(wp),r=JSON.parse(rb.toString('utf8'));receipt.workerReceiptSha=SHA(rb);
  check(r.terminal==='LOCALMART_PHASE0_NATIVE_IMPORT_PASS_ONLY'&&r.manifestSha===manifestSha&&r.nativeSha===NATIVE_SHA&&same(r.sourceInventory,sourceInventory)&&same(r.backend,backend),'worker source terminal');
  check(r.rendererAdmission===false&&r.videoAdmission===false&&r.packageAdmission===false&&r.importPass===21&&r.importHold===0&&r.fixtureTriangles===46066&&r.assetRoster?.length===10&&r.importRows?.length===21&&new Set(r.importRows.map(x=>x.id)).size===21&&r.importRows.every(x=>x.status==='SOURCE_IMPORTED_REFERENCE_ONLY'&&x.rootEvidence?.scale===1000000),'all fixture source import gate');
  const cb=readPinned(join(work,'worker','canonical-source.json'),r.canonicalSha,BUDGET.maxNativeBytes);check(cb.length===r.canonicalBytes&&r.canonicalStatus==='actual observed discovery, no pre-existing canonical admission','actual official canonical receipt');receipt.canonicalObserved={sha256:r.canonicalSha,bytes:cb.length,scope:'actual parser discovery, not an approved source admission'};
  check(r.assetImageRoster?.length===10&&r.assetImageRoster.every(x=>x.images===0&&x.textures===0)&&r.queue?.active===0&&r.queue?.rejected===0&&r.queue?.enqueued===r.queue?.resolved,'source asset texture/serial queue');
  receipt.sourceAfter=verifySource(SOURCE_ROOT);check(same(receipt.sourceAfter,sourceInventory),'source unchanged');readPinned(native,NATIVE_SHA,BUDGET.maxNativeBytes);readPinned(join(SOURCE_ROOT,WORKER),WORKER_SHA,65536);readPinned(join(SOURCE_ROOT,CONFIG),CONFIG_SHA,65536);
  receipt.verified={fixtures:21,assets:10,fixtureTriangles:46066,scope:'source parser and per-fixture native roots only',...flags};receipt.terminal='LOCALMART_PHASE0_SUPERVISOR_PASS_ONLY';
 }catch(e){receipt.terminal='HOLD_LOCALMART_PHASE0';receipt.error=String(e);}finally{receipt.finishedAt=new Date().toISOString();atomic(sp,receipt);}
 assertFreshOutput(outputDir);renameSync(work,outputDir);work=null;console.log(JSON.stringify({terminal:receipt.terminal,outputDir,...flags,...(receipt.error?{error:receipt.error}:{})}));process.exitCode=receipt.terminal==='LOCALMART_PHASE0_SUPERVISOR_PASS_ONLY'?0:2;
}catch(e){console.error(JSON.stringify({terminal:'HOLD_LOCALMART_PRECHECK_OR_UNFINALIZED',error:String(e),...(work?{partialWork:work}:{}),...flags}));process.exitCode=2;}
