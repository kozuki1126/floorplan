import {readPinned,verifySource,verifyBackend,SOURCE_PINS,SOURCE_INVENTORY,BUDGET} from './contract.mjs';
import {join,dirname} from 'node:path';
import {readFileSync,lstatSync,realpathSync,existsSync} from 'node:fs';
const check=(x,m)=>{if(!x)throw Error(m)};
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const same=(x,y)=>JSON.stringify(stable(x))===JSON.stringify(stable(y));
const HEX=/^[a-f0-9]{64}$/;
export const NATIVE='/tmp/mugi-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json',NATIVE_SHA='1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858';
const STATIC='/tmp/mugi-industry-audit-1255-source/static.json',STATIC_SHA='a68c6f42be8dec566da132e867eda06ead2bec46b540192269ee5de3a991cd6a';
const HIST='/tmp/mugi-xfx-reference-actual/B/passive-direct-raw.json',HIST_SHA='ee1c5738ae9374f6bc4afdf54ece1a3710adb1078ea6c3e2592c0d0a982bc80d';
export function assertMugiNative(doc,d){
 check(doc?.version===4&&doc.project.id==='fictional-bakery-mugi-20261227'&&doc.project.id===d.projectId&&doc.fixtures.length===29&&doc.assets.length===15&&doc.fixtureTypes.length===18,'strict MUGI source roster');
 check(doc.walls.length===5&&doc.openings.length===6&&doc.ceilings.length===1&&doc.ceilings[0].id===d.ceilingId&&doc.ceilings[0].elevation===2.94&&doc.ceilings[0].thickness===.06,'exact authored ceiling');
 check(doc.fixtures.filter(f=>f.placementMode==='ceiling').length===12&&doc.fixtures.filter(f=>f.placementMode==='floor').length===17,'original 17 floor +12 ceiling native fixtures');
}
export function assertMugiFixtureRows(rows,d){
 check(Array.isArray(rows)&&rows.length===29,'29 actual fixture roots');for(let i=0;i<rows.length;i++){
  const r=rows[i],f=d.fixtureRows[i];check(r.id===f.id&&r.asset===f.assetId&&r.sha===f.assetSha&&r.levelId===f.levelId&&same(r.authored,f.authored),'fixture exact identity/authored source '+f.id);
  check(r.triangleCount===f.triangleCount,'exact previous source triangle count '+f.id);
  check(r.worldAabbM.min.every((v,k)=>Math.abs(v-f.worldAabbM[0][k])<=.001000001)&&r.worldAabbM.max.every((v,k)=>Math.abs(v-f.worldAabbM[1][k])<=.001000001),'historical source bbox within1mm '+f.id);
  check(r.position.every((v,k)=>Math.abs(v-f.position[k])<=1e-7)&&Math.abs(r.rotationY+f.authored.rotation*Math.PI/180)<=1e-7,'actual source center/orientation including mount FL '+f.id);
 }
}
export function preflightMugi(m){
 const {sourceRoot:root,pins,controls}=m;check(m.scope==='MUGI_CURRENT1255_RAW_DISCOVERY_ONLY'&&m.schemaVersion===1&&m.mode==='candidate-passive'&&m.rawExpectedSha===null&&!m.rendererAdmission&&!m.videoAdmission&&!m.packageAdmission,'manifest scope');
 check(realpathSync(root)===root&&root!=='/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo','isolated source');check(SOURCE_INVENTORY.files===1255&&SOURCE_INVENTORY.sha256==='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb'&&SOURCE_PINS['src/lib/storage.ts']==='8309b764476f6fa84c4b67c09d9d7e78d522e1a8960d750a69b63fd0df4d6d62','exact current1255+critical storage');
 check(Object.keys(pins).join(',')==='contract,worker,config'&&Object.values(pins).every(x=>HEX.test(x)),'script pins');
 for(const [k,p]of Object.entries({contract:'mugiDiscoveryContract.mjs',worker:'mugiDiscovery.worker.ts',config:'mugiDiscovery.config.ts'}))readPinned(join(root,'scripts/offline-cg',p),pins[k],65536);
 const sourceInventory=verifySource(root),backend=verifyBackend(root),native=JSON.parse(readPinned(NATIVE,NATIVE_SHA,BUDGET.maxNativeBytes)),st=JSON.parse(readPinned(STATIC,STATIC_SHA,BUDGET.maxReceiptBytes)),hist=JSON.parse(readPinned(HIST,HIST_SHA,BUDGET.maxReceiptBytes));check(st.terminal==='PASS_MUGI_D_CURRENT1255_ASSET_BYTE_PARITY_AND_SOURCE_COMPOSITIONS_ONLY'&&hist.projectSha256===NATIVE_SHA&&hist.fixtureCount===29&&hist.uniqueSourceAssets===15,'historical source lineage');
 check(Object.keys(controls).join(',')==='cadReceipt'&&HEX.test(controls.cadReceipt.sha),'actual current CAD control pin');const cad=JSON.parse(readPinned(controls.cadReceipt.path,controls.cadReceipt.sha,BUDGET.maxReceiptBytes));check(cad.terminal==='MUGI_CURRENT1255_NATIVE_CAD_DISCOVERY_PASS_ONLY'&&cad.nativeSha===NATIVE_SHA&&cad.semanticSourceExact&&cad.criticalStorageParseDiff.length===0&&cad.nativeUnchanged&&cad.repeatedCadBytesExact&&HEX.test(cad.canonicalSha),'fresh current CAD/critical storage actual no-delta');readPinned(join(dirname(controls.cadReceipt.path),'canonical.json'),cad.canonicalSha,BUDGET.maxNativeBytes);
 const type=new Map(native.fixtureTypes.map(x=>[x.id,x])),hm=new Map(hist.rows.map(x=>[x.fixtureId,x]));const assets=native.assets.map(a=>{const h=hist.rows.find(x=>x.assetId===a.id);check(h,'historical selected asset');readPinned(join(root,h.sourcePath),h.sourceSha256,1048576);return {id:a.id,sha:h.sourceSha256,size:a.byteLength}}).sort((a,b)=>a.id.localeCompare(b.id));
 const fixtureRows=[...native.fixtures].sort((a,b)=>a.id.localeCompare(b.id)).map(f=>{const h=hm.get(f.id),assetId=type.get(f.fixtureTypeId).assetModelId;check(h&&h.assetId===assetId,'historical fixture exact asset');return {id:f.id,assetId,assetSha:h.sourceSha256,levelId:f.levelId,authored:{x:f.x,y:f.y,width:f.width,depth:f.depth,height:f.height,rotation:f.rotation},position:[f.x+f.width/2-4.8,f.placementMode==='ceiling'?2.89:0,f.y+f.depth/2-6.4],worldAabbM:h.rawWorldBboxMeters,triangleCount:h.sourceTriangles}});
 const fixtures=fixtureRows.map(({id,assetId,assetSha,levelId})=>({id,assetId,assetSha,levelId}));const discovery={mode:m.mode,nativePath:NATIVE,nativeSha:NATIVE_SHA,canonicalSha:cad.canonicalSha,cadReceiptSha:controls.cadReceipt.sha,projectId:native.project.id,ceilingId:native.ceilings[0].id,fixtureRows};assertMugiNative(native,discovery);
 return {sourceInventory,backend,discovery,admission:{projectId:native.project.id,version:4,registeredCeilingIds:[discovery.ceilingId],fixtures,assets}};
}
export function beginMugiDiscovery(root,env){
 const p=env.FP_CEIL1_MANIFEST,s=env.FP_CEIL1_MANIFEST_SHA;check(typeof p==='string'&&p.startsWith('/tmp/offline-cg-result-mugi-current1255-')&&p.endsWith('/manifest.json')&&HEX.test(s),'private manifest pin');
 const m=JSON.parse(readPinned(p,s,65536));check(m.sourceRoot===root,'source root identity');const prefix=dirname(p),pending=join(prefix,'supervisor.json'),st=lstatSync(pending);check(st.isFile()&&!st.isSymbolicLink()&&realpathSync(pending)===pending&&st.size<=65536,'supervisor pending');
 const r=JSON.parse(readFileSync(pending,'utf8')),out=join(prefix,'worker');check(r.terminal==='HOLD_MUGI_DISCOVERY_PENDING'&&r.manifestSha===s&&r.mode===m.mode&&prefix.startsWith(m.outputDir+'.work-')&&env.FP_CEIL1_OUT===out&&!existsSync(out),'private pending identity');
 const pre=preflightMugi(m);check(same(pre.sourceInventory,r.sourceInventory)&&env.FP_OFFLINE_SOURCE_PINS===JSON.stringify(SOURCE_PINS)&&env.FP_OFFLINE_LEVEL==='level_ground'&&env.FP_OFFLINE_CEILING==='include-registered','source policy pinned');
 return {...pre,mode:m.mode,out,admissionId:'private-mugi-current1255-candidate-passive'};
}
