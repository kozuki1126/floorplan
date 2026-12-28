import {readPinned,verifySource,verifyBackend,SOURCE_PINS,SOURCE_INVENTORY,BUDGET} from './contract.mjs';
import {join,dirname} from 'node:path';
import {readFileSync,lstatSync,realpathSync,existsSync} from 'node:fs';
const check=(ok,m)=>{if(!ok)throw Error(m)};
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
export const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
const HEX=/^[a-f0-9]{64}$/;
const ORIGINAL='/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json';
const ORIGINAL_SHA='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8';
const VARIANT='/tmp/cafe-CEIL1-N180-private.floorplan.json', VARIANT_SHA='49a4ae97f3f40208e4baf7576244131e7f31b5a6d223996d483fed9e6eece27c';
const OLD_RECEIPT='/tmp/offline-cg-result-xfx3-off-passive-v1/worker/receipt.json',OLD_RECEIPT_SHA='167c66a2bf38c6f3beb5cdaacd6a4c92dc7ceba19e9429643035625a9bcb5133';
const OLD_GLBSHA='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0';
const OLD_CANONICAL='34112629de16ea6b2b13cc4579c015299db88a5d322f2cb176e4c9645399cb61';
export const TARGETS=['fridge','sink','dish','wash','display','cold-table-reference'].map(k=>'fixture-fictional-cafe-morning-light-'+k).sort();
const fixtureIds=[1,2,3].map(n=>'fixture-cafe-P0-CEIL1-kitchen-XFX-off-reference-'+n),ceilingId='ceiling-fictional-cafe-P0-service-reference-v1';
const TARGETSET=new Set(TARGETS);
export function assertN180Native(doc,d){
 check(doc?.version===4&&doc.project.id==='business-sample-fictional-cafe-morning-light'&&doc.project.id===d.projectId&&doc.fixtures.length===34&&doc.assets.length===14&&doc.fixtureTypes.length===32&&doc.ceilings.length===1&&doc.ceilings[0].id===ceilingId&&doc.ceilings[0].elevation===2.74&&doc.ceilings[0].thickness===.06&&doc.viewSettings.layers.ceilings===true,'source native/ceiling');
 check(doc.walls.length===2&&doc.openings.length===4&&doc.project.planningReference.gaps.length===4,'CEIL1 independent original wall/openings/gaps');
 check(TARGETS.every(id=>doc.fixtures.filter(f=>f.id===id&&f.rotation===(d.mode==='b-passive'?180:0)).length===1),'exact six native rotations');
}
export function assertExactFixtureRows(rows,old,mode){
 check(Array.isArray(rows)&&rows.length===34&&Array.isArray(old)&&old.length===34,'34 fixtures');
 if(mode!=='b-passive'){check(same(rows,old),'A current exact all34 fixture rows');return}
 let n=0;const eps=1e-7,near=(a,b)=>Math.abs(a-b)<=eps;
 for(let i=0;i<rows.length;i++){
  const a=old[i],b=rows[i];check(a.id===b.id,'fixture order/identity');
  if(!TARGETSET.has(a.id)){check(same(a,b),'non-target row exact '+a.id);continue}
  n++;check(a.authored.rotation===0&&b.authored.rotation===180&&near(a.rotationY,0)&&near(b.rotationY,-Math.PI),'six root actual angle '+a.id);
  const x=structuredClone(b);x.authored.rotation=a.authored.rotation;x.rotationY=a.rotationY;x.worldAabbM=a.worldAabbM;x.worldAabbSizeM=a.worldAabbSizeM;
  check(same(a,x),'only expected angle and computed bbox fields '+a.id);
  const c=a.position,am=a.worldAabbM,bm=b.worldAabbM;
  for(const k of [0,2])check(near(bm.min[k],2*c[k]-am.max[k])&&near(bm.max[k],2*c[k]-am.min[k]),'rotated bbox around exact center '+a.id);
  check(near(bm.min[1],am.min[1])&&near(bm.max[1],am.max[1])&&a.worldAabbSizeM.every((v,k)=>near(v,b.worldAabbSizeM[k])),'unchanged FL and size '+a.id);
 }
 check(n===6,'exact six targeted rows only');
}
export function preflightN180(m){
 const {sourceRoot:root,mode,pins,controls}=m;
 check(m.scope==='CEIL1_N180_FICTIONAL_ORIENTATION_RAW_DISCOVERY_ONLY'&&m.schemaVersion===1&&m.rawExpectedSha===null&&!m.rendererAdmission&&!m.videoAdmission&&!m.packageAdmission,'manifest scope');
 check(['a0-passive','b-passive','a1-passive'].includes(mode)&&realpathSync(root)===root&&root!=='/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo','isolated source root');
 check(SOURCE_INVENTORY.files===1242&&SOURCE_INVENTORY.sha256==='28c9463654056c085318c6dd892144c0e16e12dbfe476c752fe1d7b79c7dedc6','exact frozen adopted1242 source: re-pin explicitly if newer');
 check(Object.keys(pins).join(',')==='contract,worker,config'&&Object.values(pins).every(x=>HEX.test(x)),'source script pins');
 for(const [k,p]of Object.entries({contract:'n180DiscoveryContract.mjs',worker:'n180Discovery.worker.ts',config:'n180Discovery.config.ts'}))readPinned(join(root,'scripts/offline-cg',p),pins[k],65536);
 const sourceInventory=verifySource(root),backend=verifyBackend(root);
 const original=JSON.parse(readPinned(ORIGINAL,ORIGINAL_SHA,BUDGET.maxNativeBytes)),variant=JSON.parse(readPinned(VARIANT,VARIANT_SHA,BUDGET.maxNativeBytes));
 const reverse=structuredClone(variant);for(const f of reverse.fixtures)if(TARGETSET.has(f.id))f.rotation=0;check(same(reverse,original),'native only six rotation values');
 const baseReceipt=JSON.parse(readPinned(OLD_RECEIPT,OLD_RECEIPT_SHA,BUDGET.maxReceiptBytes));
 check(baseReceipt.terminal==='CEIL1_XFX3_OFF_RAW_DISCOVERY_ONLY_NOT_ADMITTED'&&baseReceipt.nativeSha===ORIGINAL_SHA&&baseReceipt.canonicalSha===OLD_CANONICAL&&baseReceipt.output.fileSha===OLD_GLBSHA&&baseReceipt.fixtureRows.length===34&&baseReceipt.assetRoster.length===14,'old independently retained exact reference');
 readPinned(join(dirname(OLD_RECEIPT),'offline-diagnostic.glb'),OLD_GLBSHA,BUDGET.maxGlbBytes);
 let n=original,oldReceipt=baseReceipt,nativePath=ORIGINAL,nativeSha=ORIGINAL_SHA,canonicalSha=OLD_CANONICAL,oldReceiptSha=OLD_RECEIPT_SHA;
 const readControl=k=>{const x=controls[k];check(x&&HEX.test(x.sha),'control pin '+k);return JSON.parse(readPinned(x.path,x.sha,BUDGET.maxReceiptBytes))};
 const prior=(arm,rk,sk)=>{const r=readControl(rk),s=readControl(sk);check(s.terminal==='CEIL1_N180_RAW_DISCOVERY_ONLY_NOT_ADMITTED'&&s.mode===arm&&s.workerExit.code===0&&same(s.sourceInventory,sourceInventory)&&same(s.sourceAfter,sourceInventory)&&s.workerReceiptSha===controls[rk].sha&&s.outputSha===r.output.fileSha,'fresh current '+arm+' supervisor source');check(r.terminal===s.terminal&&!r.rendererAdmission&&!r.videoAdmission&&!r.packageAdmission,'fresh worker lineage');readPinned(join(dirname(controls[rk].path),'offline-diagnostic.glb'),r.output.fileSha,BUDGET.maxGlbBytes);return r};
 if(mode==='a0-passive')check(Object.keys(controls).length===0,'A0 controls exact');
 else{
  check(Object.keys(controls).sort().join(',')===(mode==='b-passive'?'a0Receipt,a0Supervisor,cadReceipt':'a0Receipt,a0Supervisor,bReceipt,bSupervisor,cadReceipt'),'required prior controls');
  oldReceipt=prior('a0-passive','a0Receipt','a0Supervisor');check(oldReceipt.nativeSha===ORIGINAL_SHA&&oldReceipt.canonicalSha===OLD_CANONICAL&&oldReceipt.output.fileSha===OLD_GLBSHA,'fresh A0 strict original raw byte exact');assertExactFixtureRows(oldReceipt.fixtureRows,baseReceipt.fixtureRows,'a0-passive');oldReceiptSha=controls.a0Receipt.sha;
  const cad=readControl('cadReceipt');check(cad.terminal==='CEIL1_N180_NATIVE_CAD_ORIENTATION_ONLY_PASS'&&cad.originalSha===ORIGINAL_SHA&&cad.variantSha===VARIANT_SHA&&same(cad.targets,TARGETS)&&cad.sourceUnchanged&&HEX.test(cad.canonicalB),'actual native CAD source receipt');readPinned(join(dirname(controls.cadReceipt.path),'canonical-B.json'),cad.canonicalB,BUDGET.maxNativeBytes);
  if(mode==='b-passive'){n=variant;nativePath=VARIANT;nativeSha=VARIANT_SHA;canonicalSha=cad.canonicalB}
  else{const b=prior('b-passive','bReceipt','bSupervisor');check(b.nativeSha===VARIANT_SHA&&b.canonicalSha===cad.canonicalB,'fresh B source exact');assertExactFixtureRows(b.fixtureRows,oldReceipt.fixtureRows,'b-passive')}
 }
 const discovery={mode,nativePath,nativeSha,canonicalSha,oldReceiptSha,projectId:n.project.id,fixtureIds,ceilingId};assertN180Native(n,discovery);
 const assets=[...oldReceipt.assetRoster].sort((a,b)=>a.id.localeCompare(b.id)),fixtures=oldReceipt.fixtureRows.map(f=>({id:f.id,assetId:f.asset,assetSha:f.sha,levelId:f.levelId}));
 return {sourceInventory,backend,discovery,admission:{projectId:n.project.id,version:4,registeredCeilingIds:[ceilingId],fixtures,assets},oldReceipt,expectedA0RawSHA:OLD_GLBSHA};
}
export function beginN180Discovery(root,env){
 const p=env.FP_CEIL1_MANIFEST,s=env.FP_CEIL1_MANIFEST_SHA;check(typeof p==='string'&&p.startsWith('/tmp/offline-cg-result-ceil1-n180-')&&p.endsWith('/manifest.json')&&HEX.test(s),'private manifest pin');
 const m=JSON.parse(readPinned(p,s,65536));check(m.sourceRoot===root,'source root identity');const prefix=dirname(p),pending=join(prefix,'supervisor.json'),st=lstatSync(pending);check(st.isFile()&&!st.isSymbolicLink()&&realpathSync(pending)===pending&&st.size<=65536,'supervisor pending receipt');
 const r=JSON.parse(readFileSync(pending,'utf8')),out=join(prefix,'worker');check(r.terminal==='HOLD_N180_DISCOVERY_PENDING'&&r.manifestSha===s&&r.mode===m.mode&&prefix.startsWith(m.outputDir+'.work-')&&env.FP_CEIL1_OUT===out&&!existsSync(out),'private pending identity');
 const pre=preflightN180(m);check(same(pre.sourceInventory,r.sourceInventory)&&env.FP_OFFLINE_SOURCE_PINS===JSON.stringify(SOURCE_PINS)&&env.FP_OFFLINE_LEVEL==='level_ground'&&env.FP_OFFLINE_CEILING==='include-registered','policy/source pinned');
 return {...pre,mode:m.mode,out,admissionId:'private-ceil1-n180-'+m.mode};
}
