#!/usr/bin/env node
// Read-only transition proposal; no source edits, approval, install, worker or automatic re-pin.
import {createHash} from 'node:crypto';
import {lstatSync,realpathSync,readdirSync,readFileSync} from 'node:fs';
import {isAbsolute,resolve,join,relative,posix} from 'node:path';
import {pathToFileURL} from 'node:url';
import {SOURCE_PINS,TOOL_PINS,BACKEND,SOURCE_INVENTORY,verifyBackend,readPinned,SHA} from './contract.mjs';
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const keys=(x,a,label)=>check(plain(x)&&Object.keys(x).length===a.length&&a.every(k=>own(x,k)),'invalid '+label+' keys');
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const ord=(a,b)=>a<b?-1:a>b?1:0;
const rootPath=x=>typeof x==='string'&&x.length>0&&x.length<=4096&&isAbsolute(x)&&resolve(x)===x&&!/[\u0000\r\n]/.test(x);
const srcPath=x=>typeof x==='string'&&x.startsWith('src/')&&x.length<=4096&&posix.normalize(x)===x&&!/[\\\u0000\r\n]/.test(x)&&x.split('/').every(k=>k&&k!=='.'&&k!=='..');
const MAX_FILES=10000,MAX_FILE=64*1024*1024,MAX_TOTAL=512*1024*1024,MAX_DIFF=256;
const ALGORITHM=SOURCE_INVENTORY.algorithm;
const CRITICAL=Object.freeze({...SOURCE_PINS,'vite.config.ts':TOOL_PINS.baseViteConfigSha256});
export function parseTransitionSpec(raw){
 check(Buffer.isBuffer(raw)&&raw.length>0&&raw.length<=262144,'transition spec byte limit');
 const value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(raw));
 check(raw.equals(Buffer.from(JSON.stringify(value,null,2)+'\n','utf8')),'canonical transition JSON required');
 return validateTransitionSpec(value);
}
function pin(v,label){
 keys(v,['size','sha256'],label);
 check(Number.isSafeInteger(v.size)&&v.size>=0&&v.size<=MAX_FILE&&hex(v.sha256),'invalid '+label+' file pin');
}
export function validateTransitionSpec(v){
 keys(v,['schemaVersion','scope','priorRoot','candidateRoot','priorInventory','approvedDiff'],'transition');
 check(v.schemaVersion===1&&v.scope==='offline-diagnostic-repin-proposal-only','transition version/scope');
 check(rootPath(v.priorRoot)&&rootPath(v.candidateRoot)&&v.priorRoot!==v.candidateRoot,'distinct explicit source roots');
 keys(v.priorInventory,['files','sha256','algorithm'],'prior inventory');
 check(Number.isSafeInteger(v.priorInventory.files)&&v.priorInventory.files>0&&v.priorInventory.files<=MAX_FILES&&hex(v.priorInventory.sha256)&&v.priorInventory.algorithm===ALGORITHM,'prior inventory invalid');
 check(Array.isArray(v.approvedDiff)&&v.approvedDiff.length<=MAX_DIFF,'approved diff limit');
 let previous='';
 for(const row of v.approvedDiff){
  keys(row,['path','change','before','after'],'approved diff row');
  check(srcPath(row.path)&&ord(previous,row.path)<0,'diff path invalid or not sorted unique');previous=row.path;
  check(['add','modify','remove'].includes(row.change),'diff operation');
  if(row.change==='add'){check(row.before===null,'add before must be null');pin(row.after,'after');}
  if(row.change==='remove'){pin(row.before,'before');check(row.after===null,'remove after must be null');}
  if(row.change==='modify'){pin(row.before,'before');pin(row.after,'after');check(!eq(row.before,row.after),'modify must change bytes');}
 }
 return v;
}
function regular(p,max=MAX_FILE){
 const s=lstatSync(p);check(s.isFile()&&!s.isSymbolicLink()&&realpathSync(p)===p,'nonregular/symlink file '+p);
 check(s.size>=0&&s.size<=max,'file byte limit '+p);
 const raw=readFileSync(p);check(raw.length===s.size,'file changed during read '+p);
 return {size:raw.length,sha256:SHA(raw)};
}
export function scanSourceRoot(root){
 check(rootPath(root)&&lstatSync(root).isDirectory()&&!lstatSync(root).isSymbolicLink()&&realpathSync(root)===root,'root directory not exact');
 const src=join(root,'src');check(lstatSync(src).isDirectory()&&!lstatSync(src).isSymbolicLink()&&realpathSync(src)===src,'src root symlink');
 const files=new Map();let bytes=0;
 function walk(dir){
  for(const e of readdirSync(dir,{withFileTypes:true})){
   const p=join(dir,e.name);
   check(!e.isSymbolicLink(),'source symlink '+p);
   if(e.isDirectory()){check(realpathSync(p)===p,'source directory changed '+p);walk(p);}
   else if(e.isFile()){
    const rel=relative(root,p);check(srcPath(rel)&&!files.has(rel),'invalid duplicate source path');
    check(files.size<MAX_FILES,'source file count budget');const value=regular(p);
    bytes+=value.size;check(bytes<=MAX_TOTAL,'source total byte limit');files.set(rel,value);
   }else throw Error('unsupported source entry '+p);
  }
 }
 walk(src);check(files.size>0,'empty source inventory');
 const sorted=[...files.entries()].sort(([a],[b])=>ord(a,b)),h=createHash('sha256');
 for(const [p,v] of sorted)h.update(p+'\0'+v.size+'\0'+v.sha256+'\n');
 return {inventory:{files:files.size,sha256:h.digest('hex'),algorithm:ALGORITHM},totalBytes:bytes,files};
}
export function compareSourceMaps(before,after){
 const paths=[...new Set([...before.keys(),...after.keys()])].sort(ord),diff=[];
 let unchanged=0;
 for(const path of paths){
  const a=before.get(path)??null,b=after.get(path)??null;
  if(eq(a,b)){unchanged++;continue;}
  diff.push({path,change:a===null?'add':b===null?'remove':'modify',before:a,after:b});
 }
 return {unchanged,diff,added:diff.filter(x=>x.change==='add').length,removed:diff.filter(x=>x.change==='remove').length,modified:diff.filter(x=>x.change==='modify').length};
}
export function reconcileApprovedDiff(actual,expected){
 const a=new Map(actual.map(x=>[x.path,x])),e=new Map(expected.map(x=>[x.path,x]));
 const unexpected=actual.filter(x=>!e.has(x.path)),missing=expected.filter(x=>!a.has(x.path)),mismatch=actual.filter(x=>e.has(x.path)&&!eq(x,e.get(x.path))).map(x=>({approved:e.get(x.path),actual:x}));
 return {exact:unexpected.length===0&&missing.length===0&&mismatch.length===0,unexpected,missing,mismatch};
}
function inspectCritical(root){
 const rows={};
 for(const [path,expected] of Object.entries(CRITICAL)){
  try{const pin=regular(join(root,path));rows[path]={expected,actual:pin.sha256,size:pin.size,exact:pin.sha256===expected};}
  catch(e){rows[path]={expected,actual:null,exact:false,error:String(e)};}
 }
 let backend;try{backend={exact:true,value:verifyBackend(root)}}catch(error){backend={exact:false,error:String(error)}}
 return {rows,backend,exact:Object.values(rows).every(r=>r.exact)&&backend.exact};
}
export function evaluateTransition(spec,before,after,criticalBefore,criticalAfter){
 validateTransitionSpec(spec);
 const comparison=compareSourceMaps(before.files,after.files),reconciled=reconcileApprovedDiff(comparison.diff,spec.approvedDiff);
 const priorExact=eq(before.inventory,spec.priorInventory);
 const criticalFilesExact=criticalBefore.exact===true&&criticalAfter.exact===true&&Object.keys(CRITICAL).every(path=>criticalBefore.rows?.[path]?.actual===CRITICAL[path]&&criticalAfter.rows?.[path]?.actual===CRITICAL[path]&&criticalBefore.rows[path].size===criticalAfter.rows[path].size);
 const backendExact=criticalBefore.backend?.exact===true&&criticalAfter.backend?.exact===true&&eq(criticalBefore.backend.value,BACKEND)&&eq(criticalAfter.backend.value,BACKEND);
 const ok=priorExact&&reconciled.exact&&criticalFilesExact&&backendExact;
 return {terminal:ok?'SOURCE_REPIN_PROPOSAL_ONLY':'HOLD_SOURCE_TRANSITION',scope:'read-only exact intended diff; never automatic approval/admission',
  priorRoot:spec.priorRoot,candidateRoot:spec.candidateRoot,priorExpected:spec.priorInventory,priorActual:before.inventory,newObserved:after.inventory,
  sourceBytes:{prior:before.totalBytes,candidate:after.totalBytes},priorExact,comparison,approvedDiff:spec.approvedDiff,reconciliation:reconciled,
  critical:{prior:criticalBefore,candidate:criticalAfter,filesExact:criticalFilesExact,backendExact},
  candidateInventory:ok?after.inventory:null,
  candidatePin:ok?{files:after.inventory.files,sha256:after.inventory.sha256,algorithm:after.inventory.algorithm}:null,
  sourceEdited:false,admissionApproved:false,rawExpectedHashesEdited:false,rendererAdmission:false,videoAdmission:false,packageAdmission:false,
  requiredNext:['explicit root review of candidate pin','fresh isolated source re-pin without raw expectation changes','17 pure opt-in tests','default discovery and regular full regression','all four fresh known-source supervisor raw gates','no production deployment']};
}
export function auditTransition(spec){
 validateTransitionSpec(spec);
 const oldRoot=realpathSync(spec.priorRoot),newRoot=realpathSync(spec.candidateRoot);check(oldRoot===spec.priorRoot&&newRoot===spec.candidateRoot&&oldRoot!==newRoot,'source roots identity');
 const before=scanSourceRoot(oldRoot),after=scanSourceRoot(newRoot),priorCritical=inspectCritical(oldRoot),candidateCritical=inspectCritical(newRoot);
 // Re-scan catches concurrent edits while computing the critical pins.
 check(eq(scanSourceRoot(oldRoot).inventory,before.inventory)&&eq(scanSourceRoot(newRoot).inventory,after.inventory),'source changed during transition audit');
 return evaluateTransition(spec,before,after,priorCritical,candidateCritical);
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 try{
  const a=process.argv.slice(2);check(a.length===4&&a[0]==='--spec'&&a[2]==='--sha256','usage: node repin-transition.mjs --spec /absolute/intent.json --sha256 <sha256>');
  const raw=readPinned(a[1],a[3],262144),report=auditTransition(parseTransitionSpec(raw));
  console.log(JSON.stringify({...report,specSha:SHA(raw)},null,2));process.exitCode=report.terminal==='SOURCE_REPIN_PROPOSAL_ONLY'?0:2;
 }catch(error){console.error(JSON.stringify({terminal:'HOLD_SOURCE_TRANSITION',error:String(error),sourceEdited:false,admissionApproved:false,rendererAdmission:false,videoAdmission:false,packageAdmission:false},null,2));process.exitCode=2;}
}
