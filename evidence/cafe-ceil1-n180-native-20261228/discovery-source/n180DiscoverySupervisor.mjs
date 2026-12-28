#!/usr/bin/env node
import {spawn} from 'node:child_process';
import {mkdtempSync,writeFileSync,renameSync,readFileSync,lstatSync,openSync,closeSync} from 'node:fs';
import {dirname,join,basename} from 'node:path';
import {assertFreshOutput,BUDGET,SOURCE_PINS,SHA,readPinned} from './contract.mjs';
import {preflightN180,assertExactFixtureRows} from './n180DiscoveryContract.mjs';
const check=(ok,m)=>{if(!ok)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const [root,mode,outputDir,contract,worker,config,...args]=process.argv.slice(2);
let work,receipt,child=null,timer=null,killTimer=null,interrupted=null;
const atom=(path,v)=>{const tmp=path+'.tmp';writeFileSync(tmp,JSON.stringify(v,null,2)+'\n',{flag:'wx'});renameSync(tmp,path)};
const kill=s=>{if(child?.pid)try{process.kill(-child.pid,s)}catch(e){if(e.code!=='ESRCH')throw e}};
const stop=why=>{if(interrupted===null){interrupted=why;kill('SIGTERM');killTimer=setTimeout(()=>kill('SIGKILL'),BUDGET.killGraceMs)}};
const sigint=()=>stop('SIGINT'),sigterm=()=>stop('SIGTERM');
try{
 check(/^\/tmp\/offline-cg-result-ceil1-n180-(a0|b|a1)-[a-z0-9-]+$/.test(outputDir)&&outputDir.includes('-'+mode.split('-')[0]+'-'),'explicit private stage output');
 check(mode==='a0-passive'?args.length===0:mode==='b-passive'?args.length===6:mode==='a1-passive'&&args.length===10,'explicit current B control receipts + SHA');
 const controls=mode==='a0-passive'?{}:{a0Receipt:{path:args[0],sha:args[1]},a0Supervisor:{path:args[2],sha:args[3]},cadReceipt:{path:args[4],sha:args[5]},...(mode==='a1-passive'?{bReceipt:{path:args[6],sha:args[7]},bSupervisor:{path:args[8],sha:args[9]}}:{})};
 assertFreshOutput(outputDir);
 const m={schemaVersion:1,scope:'CEIL1_N180_FICTIONAL_ORIENTATION_RAW_DISCOVERY_ONLY',sourceRoot:root,mode,outputDir,pins:{contract,worker,config},controls,rawExpectedSha:null,rendererAdmission:false,videoAdmission:false,packageAdmission:false};
 const initial=preflightN180(m),d=initial.discovery,raw=Buffer.from(JSON.stringify(m,null,2)+'\n'),manifestSha=SHA(raw);
 work=mkdtempSync(join(dirname(outputDir),basename(outputDir)+'.work-'));
 const mp=join(work,'manifest.json'),sp=join(work,'supervisor.json');writeFileSync(mp,raw,{flag:'wx'});
 receipt={terminal:'HOLD_N180_DISCOVERY_PENDING',scope:'new private fictional source raw discovery only, explicit physical/CAD/optical/quality admission separate',manifestSha,mode,sourceInventory:initial.sourceInventory,backend:initial.backend,nativeSha:d.nativeSha,canonicalSha:d.canonicalSha,priorReceiptSha:d.oldReceiptSha,rawExpectedSha:null,rendererAdmission:false,videoAdmission:false,packageAdmission:false,startedAt:new Date().toISOString()};atom(sp,receipt);
 try{
  const env={...process.env};for(const k of Object.keys(env))if(k.startsWith('FP_OFFLINE_')||k.startsWith('FP_CEIL1_')||k.startsWith('VITEST_')||k==='NODE_OPTIONS')delete env[k];
  Object.assign(env,{CI:'true',FP_CEIL1_MANIFEST:mp,FP_CEIL1_MANIFEST_SHA:manifestSha,FP_CEIL1_OUT:join(work,'worker'),FP_OFFLINE_SOURCE_PINS:JSON.stringify(SOURCE_PINS),FP_OFFLINE_LEVEL:'level_ground',FP_OFFLINE_CEILING:'include-registered'});
  const fd=openSync(join(work,'worker.log'),'wx');process.on('SIGINT',sigint);process.on('SIGTERM',sigterm);
  let result;try{
   child=spawn(process.execPath,[join(root,'node_modules/vitest/vitest.mjs'),'run','--config','scripts/offline-cg/n180Discovery.config.ts','scripts/offline-cg/n180Discovery.worker.ts','--exclude','evidence/**','--maxWorkers=1'],{cwd:root,env,stdio:['ignore',fd,fd],detached:true});
   result=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',(code,signal)=>resolve({code,signal}));timer=setTimeout(()=>stop('TIMEOUT'),BUDGET.timeoutMs)});
  }finally{closeSync(fd);if(timer)clearTimeout(timer);if(killTimer)clearTimeout(killTimer);process.off('SIGINT',sigint);process.off('SIGTERM',sigterm)}
  receipt.workerExit={...result,interrupted};check(interrupted===null&&result.code===0&&!result.signal,'worker did not complete');
  const rp=join(work,'worker','receipt.json'),gp=join(work,'worker','offline-diagnostic.glb');
  for(const [p,max]of [[rp,BUDGET.maxReceiptBytes],[gp,BUDGET.maxGlbBytes]]){const s=lstatSync(p);check(s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=max,'actual output bound')}
  const rb=readFileSync(rp),r=JSON.parse(rb),glb=readFileSync(gp),outputSha=SHA(glb);
  check(r.terminal==='CEIL1_N180_RAW_DISCOVERY_ONLY_NOT_ADMITTED'&&r.nativeSha===d.nativeSha&&r.canonicalSha===d.canonicalSha&&r.discovery.mode===mode&&r.discovery.rawExpectation===null&&!r.rendererAdmission&&!r.videoAdmission&&!r.packageAdmission,'discovery terminal only');
  check(r.output.fileSha===outputSha&&r.output.size===glb.length&&glb.readUInt32LE(0)===0x46546c67&&glb.readUInt32LE(4)===2&&glb.readUInt32LE(8)===glb.length,'raw GLB integrity');
  assertExactFixtureRows(r.fixtureRows,initial.oldReceipt.fixtureRows,mode);if(mode!=='b-passive')check(outputSha===initial.expectedA0RawSHA,'strict old A0/A1 raw bytes');check(same([...r.assetRoster].sort((a,b)=>a.id.localeCompare(b.id)),initial.admission.assets),'asset roster');
  check(r.xfxHostWitness?.length===3&&r.xfxHostWitness.every(x=>d.fixtureIds.includes(x.id)&&x.hostVerified===true&&x.baseMm===2690&&x.topMm===2740&&x.state==='off'),'3 XFX OFF exact');
  const pass={policy:'passive-registered-white',changedCeilingIds:[d.ceilingId],untouchedCeilingIds:[]};
  check(same(r.cgEvidence.registeredCeilingIds,[d.ceilingId])&&same(r.cgEvidence.includedCeilingIds,[d.ceilingId])&&same(r.cgEvidence.passiveCeiling,pass),'passive source ceiling');
  check(r.serializedEncoder.maxActive===1&&r.serializedEncoder.active===0&&r.serializedEncoder.rejected===0&&r.serializedEncoder.enqueued===r.output.imageCount&&r.serializedEncoder.resolved===r.output.imageCount,'serial real encoder');
  receipt.sourceAfter=preflightN180(m).sourceInventory;receipt.workerReceiptSha=SHA(rb);receipt.outputSha=outputSha;receipt.outputBytes=glb.length;receipt.terminal='CEIL1_N180_RAW_DISCOVERY_ONLY_NOT_ADMITTED';
 }catch(e){receipt.terminal='HOLD_N180_DISCOVERY';receipt.error=String(e)}finally{receipt.finishedAt=new Date().toISOString();atom(sp,receipt)}
 assertFreshOutput(outputDir);renameSync(work,outputDir);work=null;console.log(JSON.stringify(receipt));process.exitCode=receipt.terminal==='CEIL1_N180_RAW_DISCOVERY_ONLY_NOT_ADMITTED'?0:2;
}catch(e){console.error(JSON.stringify({terminal:'HOLD_N180_PRECHECK_OR_UNFINALIZED',error:String(e),partialWork:work??null,rendererAdmission:false,videoAdmission:false,packageAdmission:false}));process.exitCode=2;}
