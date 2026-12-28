// Private exact CEIL1+XFX3 OFF source discovery, not normal allowlist admission.
import {readPinned,verifySource,verifyBackend,SOURCE_PINS,SOURCE_INVENTORY,BACKEND,BUDGET,SHA} from './contract.mjs';
import {ADMISSIONS} from './admissions.mjs';
import {readFileSync,lstatSync,realpathSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
const sorted=x=>Array.isArray(x)?x.map(sorted):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sorted(x[k])])):x;
const same=(a,b)=>JSON.stringify(sorted(a))===JSON.stringify(sorted(b)),check=(ok,m)=>{if(!ok)throw Error(m)};
const fixtureIds=[1,2,3].map(n=>'fixture-cafe-P0-CEIL1-kitchen-XFX-off-reference-'+n);
export const DISCOVERY=Object.freeze({
 nativePath:'/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json',nativeSha:'c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8',canonicalSha:'34112629de16ea6b2b13cc4579c015299db88a5d322f2cb176e4c9645399cb61',
 sourceReceiptPath:'/tmp/cafe-p0-ceil1-xfx3-native-source/source-only-ceil1-xfx-off-receipt.json',sourceReceiptSha:'42eccb53ad47eb6d8eae6f95b139cf488271b8e55a7208e9dafb8e5934aa0ff9',
 oldNativePath:'/tmp/cafe-p0-ceil1-native-source/cafe-P0-CEIL1-reference.floorplan.json',oldNativeSha:'4d0dd1d6a934772bc3e12a0e1ceab3adfb6924cdf2db97d2d3107f1dbe6d52cd',
 oldReceiptPath:'/tmp/offline-cg-result-ceil1-passive-v1/worker/receipt.json',oldReceiptSha:'05527d3af487307b64d25d01b54b59d793b7b7ecf29b6d07efce387185823765',
 oldSupervisorPath:'/tmp/offline-cg-result-ceil1-passive-v1/supervisor.json',oldSupervisorSha:'3f44f2f1e7e6a02041a8f84f5f108c5c2d53cb4c446308f96c67abb2cbb98a38',
 oldGlbPath:'/tmp/offline-cg-result-ceil1-passive-v1/worker/offline-diagnostic.glb',oldGlbSha:'1ba6f541eaaf45934f048159f2e200b82815e351b2e9aade6b12bc3ff09a28d4',
 rawComparePath:'/tmp/p0-ceil1-raw-compare-actual.json',rawCompareSha:'173d8839240e751776d1b121c96e25923455a0592615ef1f0082e6784bb35892',
 ceilingId:'ceiling-fictional-cafe-P0-service-reference-v1',fixtureIds,assetId:'builtin-panasonic-xfx450denle9-0.1.1-near-319c2fe0d1eb',assetSha:'319c2fe0d1ebf6a4c6948d4c68686574d453a00af76851fa527bd85914b2919e',assetBytes:71212,typeId:'type-cafe-P0-CEIL1-kitchen-XFX-off-reference-v1'});
const ceiling={id:DISCOVERY.ceilingId,name:'主天井（架空意匠参考・FL2740）',levelId:'level_ground',x:0,y:0,width:9,depth:11.5,elevation:2.74,thickness:0.06,materialId:'mat_ceiling_white',locked:false};
const xs=[.875,3.875,6.875],hex=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
export function assertXfx3Native(doc){
 check(doc.project?.id==='business-sample-fictional-cafe-morning-light'&&doc.version===4&&doc.fixtures.length===34&&doc.assets.length===14&&doc.fixtureTypes.length===32&&doc.ceilings.length===1&&same(doc.ceilings[0],ceiling)&&doc.viewSettings.layers.ceilings===true,'parsed native/ceiling exact');
 for(const [i,id] of fixtureIds.entries()){
  const f=doc.fixtures.filter(x=>x.id===id);check(f.length===1,'unique XFX source');const x=f[0];
  check(x.assetPresetId==='panasonic-xfx450denle9'&&x.fixtureTypeId===DISCOVERY.typeId&&x.levelId==='level_ground'&&x.kind==='custom'&&x.manufacturer==='パナソニック エレクトリックワークス'&&x.model==='XFX450DEN LE9'&&x.placementMode==='ceiling'&&x.shapeKey==='linear-led-base-light-surface'&&x.x===xs[i]&&x.y===1.51&&x.width===1.25&&x.depth===.23&&x.height===.05&&x.rotation===0&&x.phase==='new'&&x.supportFixtureId===undefined&&x.hostWallId===undefined&&x.unitCostYen===undefined,'exact authored XFX reference '+id);
 }
 check(doc.fixtureTypes.filter(x=>x.id===DISCOVERY.typeId&&x.assetModelId===DISCOVERY.assetId).length===1&&doc.assets.filter(x=>x.id===DISCOVERY.assetId&&x.byteLength===DISCOVERY.assetBytes&&x.storageKey==='builtin:'+DISCOVERY.assetId.slice(8)).length===1,'exact XFX type/asset');
}
export function assertXfxRows(rows,old){
 check(Array.isArray(rows)&&rows.length===34&&same(rows.filter(r=>!fixtureIds.includes(r.id)),old),'old31 actual fixture rows exact');
 for(const [i,id] of fixtureIds.entries()){
  const r=rows.filter(x=>x.id===id);check(r.length===1,'unique actual XFX row');const x=r[0],d={width:1250,height:50,depth:230};
  check(x.asset===DISCOVERY.assetId&&x.sha===DISCOVERY.assetSha&&x.levelId==='level_ground'&&same(x.sourceMm,d)&&same(x.targetMm,d)&&same(x.fittedMm,d)&&x.triangleCount===1392&&x.rotationY===0&&same(x.authored,{x:xs[i],y:1.51,width:1.25,depth:.23,height:.05,rotation:0}),'exact XFX near geometry identity '+id);
  const exp=[xs[i]-4.5,2.69,1.51-5.75,xs[i]+1.25-4.5,2.74,1.74-5.75],actual=[...x.worldAabbM.min,...x.worldAabbM.max];
  check(actual.every((n,j)=>Number.isFinite(n)&&Math.abs(n-exp[j])<=1e-6),'XFX exact world bbox float1e-6m '+id);
 }
}
export function preflightDiscovery(root,mode,pins){
 check(['/tmp/offline-cg-source-package-1210','/tmp/offline-cg-source-xfx3-1210'].includes(root)&&mode==='off-passive','exact private root and policy');
 check(same(Object.keys(pins),['contract','worker','config'])&&Object.values(pins).every(hex),'discovery tool pins');
 for(const [k,p] of Object.entries({contract:'p0Ceil1Xfx3DiscoveryContract.mjs',worker:'p0Ceil1Xfx3Discovery.worker.ts',config:'p0Ceil1Xfx3Discovery.config.ts'}))readPinned(join(root,'scripts/offline-cg',p),pins[k],65536);
 const sourceInventory=verifySource(root),backend=verifyBackend(root);check(sourceInventory.files===1210&&sourceInventory.sha256==='6f8bdbfa82d8b67f1b6a8aa973a321be4012dd2985a5296546cb88c34a196709'&&same(sourceInventory,SOURCE_INVENTORY)&&same(backend,BACKEND),'exact source/backend');
 const n=JSON.parse(readPinned(DISCOVERY.nativePath,DISCOVERY.nativeSha,BUDGET.maxNativeBytes)),old=JSON.parse(readPinned(DISCOVERY.oldNativePath,DISCOVERY.oldNativeSha,BUDGET.maxNativeBytes));
 const sr=JSON.parse(readPinned(DISCOVERY.sourceReceiptPath,DISCOVERY.sourceReceiptSha,65536));
 check(sr.terminal==='SOURCE_ONLY_CEIL1_THREE_XFX_OFF_VARIANT_PARSE_AND_HOST_REFERENCE_PASS_NOT_ACCEPTED'&&sr.newNativeSha===DISCOVERY.nativeSha&&sr.newCanonical===DISCOVERY.canonicalSha&&sr.baseNativeSha===DISCOVERY.oldNativeSha&&sr.reverseDiffExact&&sr.parsedReverseDiffExact&&same(sr.rows.map(x=>x.id),fixtureIds)&&sr.assetId===DISCOVERY.assetId&&sr.rows.every(x=>x.missingHostRejected&&x.duplicateHostRejected&&x.editedNominalRejected)&&!sr.rendererAdmission&&!sr.videoAdmission&&!sr.packageAdmission,'exact source-owner host receipt');
 for(const [p,h] of Object.entries(sr.sourcePins)){const path=join(root,p);if(p==='assets/catalog/panasonic-xfx450denle9.json'){const resolved=realpathSync(path);check(resolved===path||resolved==='/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/'+p,'exact catalog source path');readPinned(resolved,h,65536);}else readPinned(path,h,64*1024*1024);}
 assertXfx3Native(n);check(old.fixtures.length===31&&old.assets.length===13&&old.fixtureTypes.length===31,'old source roster');
 const reverted=structuredClone(n);reverted.fixtures=reverted.fixtures.slice(0,31);reverted.fixtureTypes=reverted.fixtureTypes.slice(0,31);reverted.assets=reverted.assets.slice(0,13);check(same(reverted,old),'append-only exact source diff');
 const oldReceipt=JSON.parse(readPinned(DISCOVERY.oldReceiptPath,DISCOVERY.oldReceiptSha,BUDGET.maxReceiptBytes)),sup=JSON.parse(readPinned(DISCOVERY.oldSupervisorPath,DISCOVERY.oldSupervisorSha,65536)),comp=JSON.parse(readPinned(DISCOVERY.rawComparePath,DISCOVERY.rawCompareSha,65536));
 readPinned(DISCOVERY.oldGlbPath,DISCOVERY.oldGlbSha,BUDGET.maxGlbBytes);
 check(sup.terminal===oldReceipt.terminal&&sup.terminal==='CEIL1_RAW_DISCOVERY_ONLY_NOT_ADMITTED'&&sup.mode==='passive'&&sup.workerExit.code===0&&same(sup.sourceInventory,sourceInventory)&&same(sup.sourceAfter,sourceInventory)&&sup.workerReceiptSha===DISCOVERY.oldReceiptSha&&sup.outputSha===DISCOVERY.oldGlbSha&&oldReceipt.output.fileSha===DISCOVERY.oldGlbSha&&oldReceipt.fixtureRows.length===31&&oldReceipt.assetRoster.length===13&&comp.terminal==='CEIL1_RAW_GEOMETRY_MATERIAL_REFERENCE_PASS_ONLY'&&comp.passiveSha===DISCOVERY.oldGlbSha&&comp.passiveEmission===0,'exact prior CEIL1 passive raw reference');
 const orig=ADMISSIONS['p0-service-31-active'];check(orig.nativeSha==='6d79768dc06785927d97f591312f07176808b032731319db66b648f87de9b244'&&orig.expectedRawSha==='e77fedb4f4006d9e1fbc4d0bef5c45f73d8b9591c65eb5cfd9bb57f6ebc2aa9d','original admissions untouched');
 const admission={...orig,nativeSha:DISCOVERY.nativeSha,canonicalSha:DISCOVERY.canonicalSha,registeredCeilingIds:[DISCOVERY.ceilingId],fixtures:[...orig.fixtures,...fixtureIds.map(id=>({id,assetId:DISCOVERY.assetId,assetSha:DISCOVERY.assetSha,levelId:'level_ground'}))].sort((a,b)=>a.id.localeCompare(b.id)),assets:[...orig.assets,{id:DISCOVERY.assetId,sha:DISCOVERY.assetSha,size:DISCOVERY.assetBytes}].sort((a,b)=>a.id.localeCompare(b.id))};
 for(const k of ['expectedRawSha','expectedRawBytes','expectedSourceNodeCount','expectedImageCount','expectedNonImageAccessorCount'])delete admission[k];
 return {mode,sourceInventory,backend,admission,oldReceipt,scope:'OFF private discovery only; no new expected raw SHA or admission'};
}
export function beginXfx3Discovery(root,env){
 const manifestPath=env.FP_CEIL1_MANIFEST,manifestSha=env.FP_CEIL1_MANIFEST_SHA;
 check(typeof manifestPath==='string'&&manifestPath.startsWith('/tmp/offline-cg-result-xfx3-')&&manifestPath.endsWith('/manifest.json')&&hex(manifestSha),'private manifest');
 const m=JSON.parse(readPinned(manifestPath,manifestSha,65536));check(m.schemaVersion===1&&m.scope==='CEIL1_XFX3_OFF_RAW_DISCOVERY_ONLY'&&m.sourceRoot===root&&m.mode==='off-passive'&&m.rendererAdmission===false&&m.videoAdmission===false&&m.packageAdmission===false&&m.rawExpectedSha===null,'manifest identity');
 const prefix=dirname(manifestPath),p=join(prefix,'supervisor.json'),s=lstatSync(p);check(s.isFile()&&!s.isSymbolicLink()&&realpathSync(p)===p&&s.size<65536,'private pending receipt');
 const r=JSON.parse(readFileSync(p,'utf8')),out=join(prefix,'worker');check(r.terminal==='HOLD_XFX3_DISCOVERY_PENDING'&&r.manifestSha===manifestSha&&r.mode===m.mode&&prefix.startsWith(m.outputDir+'.work-')&&env.FP_CEIL1_OUT===out&&!existsSync(out),'exact fresh worker/pending receipt');
 const pre=preflightDiscovery(root,m.mode,m.pins);check(same(pre.sourceInventory,r.sourceInventory)&&env.FP_OFFLINE_SOURCE_PINS===JSON.stringify(SOURCE_PINS)&&env.FP_OFFLINE_LEVEL==='level_ground'&&env.FP_OFFLINE_CEILING==='include-registered','source/policy');
 return {...pre,out,admissionId:'private-ceil1-xfx3-off'};
}
