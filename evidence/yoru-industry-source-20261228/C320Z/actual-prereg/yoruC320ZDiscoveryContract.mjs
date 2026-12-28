import {readPinned,verifySource,verifyBackend,SOURCE_PINS,SOURCE_INVENTORY,BUDGET} from './contract.mjs';
import {join,dirname} from 'node:path';
import {readFileSync,lstatSync,realpathSync,existsSync} from 'node:fs';
const check=(x,m)=>{if(!x)throw Error(m)};
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const same=(x,y)=>JSON.stringify(stable(x))===JSON.stringify(stable(y));
const HEX=/^[a-f0-9]{64}$/;
export const A='/tmp/yoru-B1-authority.floorplan.json',AS='c8e4ed06dac2d9359ba38334a6ed7566be57b48a7025e56abf874b447a6d6bd7';
export const B='/tmp/yoru-B1-C320Z-private.floorplan.json',BS='5c2c65b3460bf744fcb75ca1079c71e564c68bc832960e2148cadee1feffb53c';
const R='/tmp/yoru-source-receipt.json',RS='20ca38d44fbf9861d7e73d3ddcaaea0c89f71f39df055a6a805ff42ef52f91d1';
const P='/tmp/yoru-B1-cad-exact/receipt.json',PS='237d54c63158818614c9767bf647c257ad2f9a8967ea0ceede854819418c4ee6';
const Q='/tmp/yoru-B1-raw-independent.json',QS='56d7e48de2d56553f91e46334a90ecaf749b74a0ea713717a2da914124b2c383';
const W='wall-fictional-ramen-yoru-b1-kitchen-front',O='opening-fictional-ramen-yoru-b1-kitchen-passage',Z='zone-fictional-ramen-yoru-kitchen',S='zone-fictional-ramen-yoru-service';
const isStool=f=>f.id.startsWith('fixture-fictional-ramen-yoru-stool');
const fixedWall={id:W,name:'B1 厨房正面・架空明示壁（取付施工未確認）',levelId:'level_ground',start:{x:0,y:3.8},end:{x:8,y:3.8},thickness:.09,height:2.8,baseOffset:0,phase:'new',locked:false};
const fixedOpening={id:O,name:'B1 厨房通路・公称参考（実有効幅・施工未確認）',kind:'passage',hostWallId:W,offset:4,width:2.88,height:2.12,sillHeight:0,handing:'left',operation:'none',locked:false};
export function assertYoruNative(doc,d){
 check(doc?.version===4&&doc.project.id==='business-sample-fictional-ramen-yoru'&&doc.project.id===d.projectId&&doc.fixtures.length===24&&doc.assets.length===12&&doc.fixtureTypes.length===24,'strict YORU roster');
 check(doc.ceilings.length===0&&doc.viewSettings.layers.ceilings===false&&doc.walls.length===2&&doc.openings.length===4,'B1 no-ceiling wall opening counts');
 const z=doc.zones.find(x=>x.id===Z),s=doc.zones.find(x=>x.id===S),b=d.arm==='B';
 check(z&&z.kind==='kitchen'&&same([z.x,z.y,z.width,z.depth],[0,0,8,3.8])&&same(z.frontWallAuthorityV1,{wallId:W,openingIds:[O]}),'exact B1 zone authority');
 check(s&&s.kind==='service'&&same([s.x,s.y,s.width,s.depth],[0,3.8,3.7,b?2.44:2.1]),'exact service zone depth');
 const w=doc.walls.find(x=>x.id===W),o=doc.openings.find(x=>x.id===O);check(w&&o&&Object.entries(fixedWall).every(([k,v])=>same(w[k],v))&&Object.entries(fixedOpening).every(([k,v])=>same(o[k],v)),'exact wall/opening native');
 const stools=doc.fixtures.filter(isStool);check(stools.length===5&&stools.every(f=>f.y===(b?5.82:5.5)&&f.model==='STIG 104.984.19'&&f.rotation===0),'only five moved chairs');
 check(doc.project.planningReference.gaps.length===5&&doc.project.planningReference.gaps.every(g=>g.state==='unplaced-reference')&&same(doc.project.planningReference.gaps.find(g=>g.key==='counter').rectMm,[300,4800,3300,600]),'five unplaced gaps retained; counter absent');
}
export function assertYoruFixtureRows(rows,d){
 check(Array.isArray(rows)&&rows.length===24,'24 imported fixtures actual');const original=d.fixtureRows;
 for(let i=0;i<rows.length;i++){
  const r=rows[i],f=original[i];check(r.id===f.id&&r.asset===f.assetId&&r.sha===f.assetSha&&r.levelId===f.levelId,'fixture exact identity '+f.id);
  check(same(r.authored,f.authored),'authored fixture exact '+f.id);
  const expected=[f.authored.width,f.authored.height,f.authored.depth];check(r.worldAabbSizeM.every((v,k)=>Math.abs(v-expected[k])<=.001000001),'actual occupied raw bbox within1mm '+f.id);
  check(Math.abs(r.rotationY+f.authored.rotation*Math.PI/180)<=1e-7,'actual root angle '+f.id);
  check(r.position.every((v,k)=>Math.abs(v-f.position[k])<=1e-7),'actual root center '+f.id);
  check(Number.isInteger(r.triangleCount)&&r.triangleCount>0,'actual triangle count');
 }
}
export function preflightYoru(m){
 const {sourceRoot:root,pins,controls}=m;
 check(m.scope==='YORU_B1_C320Z_NO_CEILING_RAW_DISCOVERY_ONLY'&&m.schemaVersion===1&&m.mode==='candidate-cg'&&['A0','B','A1'].includes(m.arm)&&m.rawExpectedSha===null&&!m.rendererAdmission&&!m.videoAdmission&&!m.packageAdmission,'manifest scope');
 check(realpathSync(root)===root&&root!=='/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo','isolated source');
 check(SOURCE_INVENTORY.files===1255&&SOURCE_INVENTORY.sha256==='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb','exact frozen1255');
 check(Object.keys(pins).join(',')==='contract,worker,config'&&Object.values(pins).every(x=>HEX.test(x)),'script pins');
 for(const [k,p]of Object.entries({contract:'yoruC320ZDiscoveryContract.mjs',worker:'yoruC320ZDiscovery.worker.ts',config:'yoruC320ZDiscovery.config.ts'}))readPinned(join(root,'scripts/offline-cg',p),pins[k],65536);
 const sourceInventory=verifySource(root),backend=verifyBackend(root),a=JSON.parse(readPinned(A,AS,BUDGET.maxNativeBytes)),b=JSON.parse(readPinned(B,BS,BUDGET.maxNativeBytes)),st=JSON.parse(readPinned(R,RS,BUDGET.maxReceiptBytes));
 const rev=structuredClone(b);rev.fixtures.filter(isStool).forEach(f=>f.y=5.5);rev.zones.find(z=>z.id===S).depth=2.1;check(same(rev,a),'exact native inverse five y and one zone depth');
 assertYoruNative(a,{projectId:a.project.id,arm:'A0'});assertYoruNative(b,{projectId:b.project.id,arm:'B'});
 check(st.originalSha256==='c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8'&&st.assetCount===12&&st.fixtureCount===24,'prior source-pinned fixture roster');
 const prior=JSON.parse(readPinned(P,PS,BUDGET.maxReceiptBytes)),raw=JSON.parse(readPinned(Q,QS,BUDGET.maxReceiptBytes));
 check(prior.terminal==='YORU_B1_NATIVE_CAD_PASS_ONLY'&&prior.candidateSha===AS&&prior.canonicalB==='42aab78e7dff1e0b136af9d234eeb862b32121c1962212031da5e120ac4c03d6'&&raw.terminal==='YORU_B1_CG_RAW_TARGET_ONLY_PASS_DIAGNOSTIC'&&raw.nativeSha[1]===AS&&raw.rawSha[1]==='8f75858bdbfe1bc4deebf58dc781d4f38b1b8b11e21a85008287283a35cffcd6'&&raw.restorationByteExact,'prior actual B1 source controls');
 check(Object.keys(controls).join(',')==='cadReceipt'&&HEX.test(controls.cadReceipt.sha)&&controls.cadReceipt.path==='/tmp/yoru-C320Z-cad-exact/receipt.json','CAD control pin');
 const cad=JSON.parse(readPinned(controls.cadReceipt.path,controls.cadReceipt.sha,BUDGET.maxReceiptBytes));
 check(cad.terminal==='YORU_C320Z_NATIVE_CAD_PASS_ONLY'&&cad.originalSha===AS&&cad.candidateSha===BS&&cad.sourceUnchanged&&cad.fixtureRowsExactExceptFiveY&&cad.zoneCsvExactExceptServiceDepthAreaRatio&&cad.ceilingCount===0&&cad.canonicalA0===prior.canonicalB&&HEX.test(cad.canonicalB)&&same(cad.sourceInventory,SOURCE_INVENTORY),'independent actual CAD source');
 for(const arm of ['A0','B'])readPinned(join(dirname(controls.cadReceipt.path),'canonical-'+arm+'.json'),cad['canonical'+arm],BUDGET.maxNativeBytes);
 const native=m.arm==='B'?b:a,nativePath=m.arm==='B'?B:A,nativeSha=m.arm==='B'?BS:AS,canonicalSha=m.arm==='B'?cad.canonicalB:cad.canonicalA0;
 const type=new Map(native.fixtureTypes.map(x=>[x.id,x])),assets=st.assets.map(({relativePath,...x})=>x),as=new Map(assets.map(x=>[x.id,x]));
 const fixtureRows=[...native.fixtures].sort((a,b)=>a.id.localeCompare(b.id)).map(f=>{
  const assetId=type.get(f.fixtureTypeId).assetModelId,assetSha=as.get(assetId).sha;return {id:f.id,assetId,assetSha,levelId:f.levelId,authored:{x:f.x,y:f.y,width:f.width,depth:f.depth,height:f.height,rotation:f.rotation},position:[f.x+f.width/2-4,0,f.y+f.depth/2-5.75]}});
 const fixtures=fixtureRows.map(({id,assetId,assetSha,levelId})=>({id,assetId,assetSha,levelId}));check(same(fixtures,st.fixtures),'static exact roster');
 const discovery={arm:m.arm,mode:m.mode,nativePath,nativeSha,canonicalSha,cadReceiptSha:controls.cadReceipt.sha,projectId:native.project.id,fixtureRows};
 return {sourceInventory,backend,discovery,admission:{projectId:native.project.id,version:4,registeredCeilingIds:[],fixtures,assets}};
}
export function beginYoruDiscovery(root,env){
 const p=env.FP_CEIL1_MANIFEST,s=env.FP_CEIL1_MANIFEST_SHA;check(typeof p==='string'&&p.startsWith('/tmp/offline-cg-result-yoru-c320z-')&&p.endsWith('/manifest.json')&&HEX.test(s),'private manifest pin');
 const m=JSON.parse(readPinned(p,s,65536));check(m.sourceRoot===root,'source root identity');const prefix=dirname(p),pending=join(prefix,'supervisor.json'),st=lstatSync(pending);check(st.isFile()&&!st.isSymbolicLink()&&realpathSync(pending)===pending&&st.size<=65536,'supervisor pending receipt');
 const r=JSON.parse(readFileSync(pending,'utf8')),out=join(prefix,'worker');check(r.terminal==='HOLD_YORU_C320Z_DISCOVERY_PENDING'&&r.manifestSha===s&&r.mode===m.mode&&r.arm===m.arm&&prefix.startsWith(m.outputDir+'.work-')&&env.FP_CEIL1_OUT===out&&!existsSync(out),'private pending identity');
 const pre=preflightYoru(m);check(same(pre.sourceInventory,r.sourceInventory)&&env.FP_OFFLINE_SOURCE_PINS===JSON.stringify(SOURCE_PINS)&&env.FP_OFFLINE_LEVEL==='level_ground'&&env.FP_OFFLINE_CEILING==='include-registered','policy source pinned');
 return {...pre,mode:m.mode,out,admissionId:'private-yoru-C320Z-no-ceiling-'+m.arm};
}
