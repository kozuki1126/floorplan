// Private fixed CEIL1 source discovery only. Existing admitted CLI remains unchanged.
import {readPinned,verifySource,verifyBackend,SOURCE_PINS,SOURCE_INVENTORY,BACKEND,BUDGET,SHA,assertFreshOutput} from './contract.mjs';
import {ADMISSIONS} from './admissions.mjs';
import {readFileSync,lstatSync,realpathSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
const sorted=x=>Array.isArray(x)?x.map(sorted):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sorted(x[k])])):x;
const same=(a,b)=>JSON.stringify(sorted(a))===JSON.stringify(sorted(b)),check=(ok,m)=>{if(!ok)throw Error(m)};
export const DISCOVERY=Object.freeze({
 nativePath:'/tmp/cafe-p0-ceil1-native-source/cafe-P0-CEIL1-reference.floorplan.json',nativeSha:'4d0dd1d6a934772bc3e12a0e1ceab3adfb6924cdf2db97d2d3107f1dbe6d52cd',canonicalSha:'09ae84f3a1dafbdd5b93b13b7fb0739754805385fa7f62d481d30615c2f8a24d',
 sourceReceiptPath:'/tmp/cafe-p0-ceil1-native-source/source-receipt.json',sourceReceiptSha:'42f53cb37b805864a9eef3980f427489b1a3a77abc841e7832fb8d7daf3fdace',
 oldNativePath:'/tmp/cafe-P0-service-redesign-source.floorplan.json',oldNativeSha:'6d79768dc06785927d97f591312f07176808b032731319db66b648f87de9b244',
 oldReceiptPath:'/tmp/offline-cg-result-pack-1210-p0/worker/receipt.json',oldReceiptSha:'a25e2d791b48883922ea9a24685e6d5d6f8548fadff0549bafa6983150948bfb',
 oldSupervisorPath:'/tmp/offline-cg-result-pack-1210-p0/supervisor.json',oldSupervisorSha:'7d747ce5192f8db74c0a530a14780575eb951cc60c9aa2f9324a2b5576fcb89a',
 oldGlbPath:'/tmp/offline-cg-result-pack-1210-p0/worker/offline-diagnostic.glb',oldGlbSha:'e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d',ceilingId:'ceiling-fictional-cafe-P0-service-reference-v1'});
const ceiling={id:DISCOVERY.ceilingId,name:'主天井（架空意匠参考・FL2740）',levelId:'level_ground',x:0,y:0,width:9,depth:11.5,elevation:2.74,thickness:0.06,materialId:'mat_ceiling_white',locked:false};
const hex=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
export function assertCeil1Native(doc){
 check(doc.project?.id==='business-sample-fictional-cafe-morning-light'&&doc.version===4&&doc.fixtures.length===31&&doc.assets.length===13&&doc.ceilings.length===1&&same(doc.ceilings[0],ceiling),'parsed exact CEIL1 roster / ceiling');
 // JSON serialization omits the known optional undefined polygon; callers compare via JSON string.
 check(doc.viewSettings.layers.ceilings===true,'ceiling explicit visibility');
}
export function preflightDiscovery(root,mode,pins){
 check(['/tmp/offline-cg-source-package-1210','/tmp/offline-cg-source-ceil1-1210'].includes(root)&&['active','passive'].includes(mode),'exact private source root/mode');
 check(same(Object.keys(pins),['contract','worker','config'])&&Object.values(pins).every(hex),'exact discovery tool pins');
 for(const [k,p] of Object.entries({contract:'p0Ceil1DiscoveryContract.mjs',worker:'p0Ceil1Discovery.worker.ts',config:'p0Ceil1Discovery.config.ts'}))readPinned(join(root,'scripts/offline-cg',p),pins[k],65536);
 const sourceInventory=verifySource(root),backend=verifyBackend(root);
 check(sourceInventory.files===1210&&sourceInventory.sha256==='6f8bdbfa82d8b67f1b6a8aa973a321be4012dd2985a5296546cb88c34a196709'&&same(sourceInventory,SOURCE_INVENTORY)&&same(backend,BACKEND),'exact 1210 source and backend');
 const n=JSON.parse(readPinned(DISCOVERY.nativePath,DISCOVERY.nativeSha,BUDGET.maxNativeBytes)),old=JSON.parse(readPinned(DISCOVERY.oldNativePath,DISCOVERY.oldNativeSha,BUDGET.maxNativeBytes));
 const sr=JSON.parse(readPinned(DISCOVERY.sourceReceiptPath,DISCOVERY.sourceReceiptSha,BUDGET.maxControlBytes));
 check(sr.terminal==='PASS_SOURCE_ONLY_NATIVE_CEILING_VARIANT_NOT_ACCEPTED'&&sr.candidate.native===DISCOVERY.nativeSha&&sr.candidate.canonical===DISCOVERY.canonicalSha&&sr.candidate.parsedNativeNonTargetExact&&sr.candidate.shotsExact&&!sr.rendererAdmission&&!sr.videoAdmission&&!sr.packageAdmission,'source-owner receipt exact');
 assertCeil1Native(n);check(old.ceilings.length===0&&old.viewSettings.layers.ceilings===false,'original floor source');
 const reverted=structuredClone(n);reverted.ceilings=[];reverted.viewSettings.layers.ceilings=false;check(same(reverted,old),'only authored single ceiling and visibility flag changed');
 const oldReceipt=JSON.parse(readPinned(DISCOVERY.oldReceiptPath,DISCOVERY.oldReceiptSha,BUDGET.maxReceiptBytes));
 const sup=JSON.parse(readPinned(DISCOVERY.oldSupervisorPath,DISCOVERY.oldSupervisorSha,65536));
 readPinned(DISCOVERY.oldGlbPath,DISCOVERY.oldGlbSha,BUDGET.maxGlbBytes);
 check(sup.terminal==='OFFLINE_CG_DIAGNOSTIC_PASS_ONLY'&&sup.workerExit.code===0&&!sup.workerExit.signal&&same(sup.preflight.sourceInventory,sourceInventory)&&same(sup.sourceAfter,sourceInventory)&&sup.workerReceiptSha===DISCOVERY.oldReceiptSha&&sup.verified.outputSha===DISCOVERY.oldGlbSha&&oldReceipt.nativeSha===DISCOVERY.oldNativeSha&&oldReceipt.output.fileSha===DISCOVERY.oldGlbSha&&oldReceipt.terminal==='OFFLINE_NODE_SKIA_SOURCE_EXPORT_DIAGNOSTIC_ONLY'&&oldReceipt.fixtureRows.length===31&&oldReceipt.assetRoster.length===13,'fresh 1210 P0 exact positive baseline');
 const original=ADMISSIONS['p0-service-31-active'];check(original.nativeSha===DISCOVERY.oldNativeSha&&original.expectedRawSha===DISCOVERY.oldGlbSha&&original.registeredCeilingIds.length===0,'original known admission untouched');
 const admission={...original,nativeSha:DISCOVERY.nativeSha,canonicalSha:DISCOVERY.canonicalSha,registeredCeilingIds:[DISCOVERY.ceilingId]};
 // This object is only a private roster witness, not an ADMISSIONS entry or expected raw acceptance.
 delete admission.expectedRawSha;delete admission.expectedRawBytes;delete admission.expectedSourceNodeCount;delete admission.expectedImageCount;delete admission.expectedNonImageAccessorCount;
 return {mode,sourceInventory,backend,admission,oldReceipt,scope:'discovery only; no new expected raw SHA or admission'};
}
export function beginCeil1Discovery(root,env){
 const manifestPath=env.FP_CEIL1_MANIFEST,manifestSha=env.FP_CEIL1_MANIFEST_SHA;
 check(typeof manifestPath==='string'&&manifestPath.startsWith('/tmp/offline-cg-result-ceil1-')&&manifestPath.endsWith('/manifest.json')&&hex(manifestSha),'private manifest');
 const m=JSON.parse(readPinned(manifestPath,manifestSha,65536));
 check(m.schemaVersion===1&&m.scope==='CEIL1_RAW_DISCOVERY_ONLY'&&m.sourceRoot===root&&m.rendererAdmission===false&&m.videoAdmission===false&&m.packageAdmission===false&&m.rawExpectedSha===null,'manifest scope/identity');
 const prefix=dirname(manifestPath),p=join(prefix,'supervisor.json'),s=lstatSync(p);
 check(s.isFile()&&!s.isSymbolicLink()&&realpathSync(p)===p&&s.size<65536,'private pending supervisor receipt');
 const receipt=JSON.parse(readFileSync(p,'utf8'));
 const out=join(prefix,'worker');
 check(receipt.terminal==='HOLD_CEIL1_DISCOVERY_PENDING'&&receipt.manifestSha===manifestSha&&receipt.mode===m.mode&&prefix.startsWith(m.outputDir+'.work-')&&env.FP_CEIL1_OUT===out&&!existsSync(out),'exact pending receipt / fresh worker');
 const pflight=preflightDiscovery(root,m.mode,m.pins);
 check(same(pflight.sourceInventory,receipt.sourceInventory)&&env.FP_OFFLINE_SOURCE_PINS===JSON.stringify(SOURCE_PINS)&&env.FP_OFFLINE_LEVEL==='level_ground'&&env.FP_OFFLINE_CEILING==='include-registered','exact worker source/policy');
 return {...pflight,out,admissionId:'private-ceil1-'+m.mode};
}
