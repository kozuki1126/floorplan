import {readPinned,verifySource,verifyBackend,SOURCE_PINS,BUDGET,SHA} from './contract.mjs';
import {join,dirname,resolve} from 'node:path';
import {readFileSync,lstatSync,realpathSync,existsSync} from 'node:fs';
const check=(ok,m)=>{if(!ok)throw Error(m)};
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
const HEX=/^[a-f0-9]{64}$/;
const ORIGINAL='/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json';
const ORIGINAL_SHA='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8';
const VARIANT='/tmp/cafe-east-court-v1.floorplan.json',VARIANT_SHA='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c';
const OLD_RECEIPT='/tmp/offline-cg-result-xfx3-off-passive-v1/worker/receipt.json',OLD_RECEIPT_SHA='167c66a2bf38c6f3beb5cdaacd6a4c92dc7ceba19e9429643035625a9bcb5133';
const OLD_GLBSHA='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0';
const HOST='wall-fictional-cafe-east-court-v1-fixed-window-host',centers=[3800,5031,6469,7906,9344,10781],ids=centers.map((_,i)=>'opening-fictional-cafe-east-court-v1-fixed-'+String(i+1).padStart(2,'0'));
const fixtureIds=[1,2,3].map(n=>'fixture-cafe-P0-CEIL1-kitchen-XFX-off-reference-'+n),ceilingId='ceiling-fictional-cafe-P0-service-reference-v1';
export function assertEastNative(doc,d){
 check(doc?.version===4&&doc.project.id===d.projectId&&doc.fixtures.length===34&&doc.assets.length===14&&doc.fixtureTypes.length===32&&doc.ceilings.length===1&&doc.ceilings[0].id===ceilingId&&doc.ceilings[0].elevation===2.74&&doc.ceilings[0].thickness===.06&&doc.viewSettings.layers.ceilings===true,'source native/ceiling');
 if(d.mode==='b-passive'){
   check(doc.walls.length===3&&doc.openings.length===10,'native variant counts');
   for(const [i,id]of ids.entries())check(doc.openings.filter(o=>o.id===id&&o.hostWallId===HOST&&o.kind==='window'&&o.operation==='fixed'&&o.width===.9&&o.height===1.4&&o.sillHeight===.65&&o.offset===centers[i]/1000).length===1,'native source opening '+id);
 }else check(doc.walls.length===2&&doc.openings.length===4,'A0 source counts');
}
export function assertExactFixtureRows(rows,old){check(Array.isArray(rows)&&rows.length===34&&same(rows,old),'all34 fixture rows exact predecessor')}
export function preflightEast(m){
 const {sourceRoot:root,mode,pins,controls}=m;
 check(m.scope==='EAST_COURT_FICTIONAL_RAW_DISCOVERY_ONLY'&&m.schemaVersion===1&&m.rawExpectedSha===null&&!m.rendererAdmission&&!m.videoAdmission&&!m.packageAdmission,'manifest scope');
 check(['a0-passive','b-passive'].includes(mode)&&realpathSync(root)===root&&root!=='/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo','isolated source root');
 check(Object.keys(pins).join(',')==='contract,worker,config'&&Object.values(pins).every(x=>HEX.test(x)),'source script pins');
 for(const [k,p]of Object.entries({contract:'eastCourtDiscoveryContract.mjs',worker:'eastCourtDiscovery.worker.ts',config:'eastCourtDiscovery.config.ts'}))readPinned(join(root,'scripts/offline-cg',p),pins[k],65536);
 const sourceInventory=verifySource(root),backend=verifyBackend(root);
 const original=JSON.parse(readPinned(ORIGINAL,ORIGINAL_SHA,BUDGET.maxNativeBytes));
 const baseReceipt=JSON.parse(readPinned(OLD_RECEIPT,OLD_RECEIPT_SHA,BUDGET.maxReceiptBytes));
 check(baseReceipt.terminal==='CEIL1_XFX3_OFF_RAW_DISCOVERY_ONLY_NOT_ADMITTED'&&baseReceipt.nativeSha===ORIGINAL_SHA&&baseReceipt.output.fileSha===OLD_GLBSHA&&baseReceipt.fixtureRows.length===34&&baseReceipt.assetRoster.length===14,'old independently retained reference');
 let n=original,oldReceipt=baseReceipt,canonicalSha='34112629de16ea6b2b13cc4579c015299db88a5d322f2cb176e4c9645399cb61',nativePath=ORIGINAL,nativeSha=ORIGINAL_SHA,oldReceiptSha=OLD_RECEIPT_SHA;
 if(mode==='b-passive'){
  check(Object.keys(controls).sort().join(',')==='a0Receipt,a0Supervisor,cadReceipt','required three exact prior controls');
  const readControl=k=>{const x=controls[k];check(x&&HEX.test(x.sha),'control pin '+k);return JSON.parse(readPinned(x.path,x.sha,BUDGET.maxReceiptBytes))};
  oldReceipt=readControl('a0Receipt');const sup=readControl('a0Supervisor'),cad=readControl('cadReceipt');
  check(sup.terminal==='EAST_COURT_RAW_DISCOVERY_ONLY_NOT_ADMITTED'&&sup.mode==='a0-passive'&&sup.workerExit.code===0&&same(sup.sourceInventory,sourceInventory)&&same(sup.sourceAfter,sourceInventory)&&sup.workerReceiptSha===controls.a0Receipt.sha&&sup.outputSha===oldReceipt.output.fileSha,'fresh current A0 supervisor source');
  check(oldReceipt.terminal===sup.terminal&&oldReceipt.nativeSha===ORIGINAL_SHA&&!oldReceipt.rendererAdmission&&!oldReceipt.videoAdmission&&!oldReceipt.packageAdmission,'fresh A0 worker lineage');
  readPinned(join(dirname(controls.a0Receipt.path),'offline-diagnostic.glb'),oldReceipt.output.fileSha,BUDGET.maxGlbBytes);assertExactFixtureRows(oldReceipt.fixtureRows,baseReceipt.fixtureRows);
  check(cad.terminal==='EAST_COURT_NATIVE_PARSE_CAD_FACADE_PASS_ONLY'&&cad.originalSha===ORIGINAL_SHA&&cad.variantSha===VARIANT_SHA&&same(cad.sixSourceIds,ids)&&cad.addedDxfOpeningWindowLines===30&&cad.sourceUnchanged&&HEX.test(cad.canonicalSha),'actual native CAD source receipt');
  readPinned(join(dirname(controls.cadReceipt.path),'canonical-native.json'),cad.canonicalSha,BUDGET.maxNativeBytes);canonicalSha=cad.canonicalSha;nativePath=VARIANT;nativeSha=VARIANT_SHA;oldReceiptSha=controls.a0Receipt.sha;
  n=JSON.parse(readPinned(nativePath,nativeSha,BUDGET.maxNativeBytes));
  const reverse=structuredClone(n);reverse.walls=reverse.walls.filter(w=>w.id!==HOST);reverse.openings=reverse.openings.filter(o=>!ids.includes(o.id));for(const k of ['id','name','notes'])reverse.project[k]=original.project[k];
  check(same(reverse,original),'variant reverse exact original fixture/source/plan scope');
 }else check(Object.keys(controls).length===0,'A0 controls exact');
 const discovery={mode,nativePath,nativeSha,canonicalSha,oldReceiptSha,projectId:n.project.id,fixtureIds,ceilingId};
 assertEastNative(n,discovery);
 const assets=[...oldReceipt.assetRoster].sort((a,b)=>a.id.localeCompare(b.id));
 const fixtures=oldReceipt.fixtureRows.map(f=>({id:f.id,assetId:f.asset,assetSha:f.sha,levelId:f.levelId}));
 const admission={projectId:n.project.id,version:4,registeredCeilingIds:[ceilingId],fixtures,assets};
 return {sourceInventory,backend,discovery,admission,oldReceipt};
}
export function beginEastDiscovery(root,env){
 const p=env.FP_CEIL1_MANIFEST,s=env.FP_CEIL1_MANIFEST_SHA;check(typeof p==='string'&&p.startsWith('/tmp/offline-cg-result-east-court-')&&p.endsWith('/manifest.json')&&HEX.test(s),'private manifest pin');
 const m=JSON.parse(readPinned(p,s,65536));check(m.sourceRoot===root,'source root identity');
 const prefix=dirname(p),pending=join(prefix,'supervisor.json'),st=lstatSync(pending);check(st.isFile()&&!st.isSymbolicLink()&&realpathSync(pending)===pending&&st.size<=65536,'supervisor pending receipt');
 const r=JSON.parse(readFileSync(pending,'utf8')),out=join(prefix,'worker');check(r.terminal==='HOLD_EAST_DISCOVERY_PENDING'&&r.manifestSha===s&&r.mode===m.mode&&prefix.startsWith(m.outputDir+'.work-')&&env.FP_CEIL1_OUT===out&&!existsSync(out),'private pending identity');
 const pre=preflightEast(m);check(same(pre.sourceInventory,r.sourceInventory)&&env.FP_OFFLINE_SOURCE_PINS===JSON.stringify(SOURCE_PINS)&&env.FP_OFFLINE_LEVEL==='level_ground'&&env.FP_OFFLINE_CEILING==='include-registered','policy/source pinned');
 return {...pre,mode:m.mode,out,admissionId:'private-east-court-'+m.mode};
}
