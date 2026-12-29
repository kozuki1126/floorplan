import assert from 'node:assert/strict';
import fs from 'node:fs';
import {listRows,readout} from './panel-readout-v3.mjs';
import JSZip from 'jszip';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {ids,metadata,openLease,closeLease,leaseCurrent,copyNear,copyLod,verifyRoleGlb,fetchPrivate,privateTransportPath} from './reference-equipment-v3.mjs';
import {verifyDecoded,disposeReferenceScene} from './decoded-equipment-v3.mjs';
const paths=['/tmp/opticon-m10-ledger-candidate/postcommit-transport.zip','/tmp/mbk4m-ledger-candidate/postcommit-transport.zip'];
const archive=paths.map(p=>Uint8Array.from(fs.readFileSync(p)));
const lods=['near','mid','far'];const results=[];
const mark=n=>results.push(n);
const fresh=()=>({owner:{},present:{},levelId:'floor',enabled:true,mode:'viewing',replacementEpoch:0,levelGeneration:0,modeGeneration:0,selectionGeneration:0});
const parse=b=>new Promise((ok,no)=>new GLTFLoader().parse(b,'',ok,no));
const sameBytes=(a,b)=>Buffer.from(a).equals(Buffer.from(b));
assert.equal(ids.length,2);assert.equal(metadata('BL-065'),null);assert.equal(metadata('archive-rcs512n-cart-in-v001'),null);mark('only two distinct selection IDs; no legacy/normal IDs');
assert.equal(listRows().length,2);assert(listRows().every(r=>r.verification==='未照合'&&!Object.hasOwn(r,'lods')));mark('closed disclosure no current proof claim');
for(const [i,id]of ids.entries()){
 const p=metadata(id),s=fresh(),read=()=>s,r=await openLease(id,archive[i],s,read);
 assert(r.ok);const l=r.lease;assert(Object.isFrozen(l)&&Object.isFrozen(l.metadata)&&Object.isFrozen(l.metadata.authority));
 assert(l.metadata.reservation===(i?'BL-066':'BL-065')&&l.metadata.sku===(i?'MBK-4M':'M-10-USB-WHT'));
 assert(Object.values(l.metadata.authority).every(x=>x===null||x===false||x==='HOLD'||x==='生成済・未登録／寸法外形参考'));assert.equal(l.metadata.authority.modelDownloadEnabled,false);mark(id+' exact lease + sealed no authority');
 const v=readout(id,l,read);assert(v&&v.lods.length===3&&v.visual==='HOLD'&&v.physical==='HOLD'&&v.operation==='HOLD'&&v.native==='未登録'&&v.pricing==='未計上'&&!v.normalPlacementEnabled&&!v.downloadEnabled&&!v.estimateEnabled&&v.actualFit===null);assert.equal(readout(ids[1-i],l,read),null);assert.equal(readout(id,l,()=>null),null);mark(id+' exact selected panel readout / no unverified authority');
 const z=await JSZip.loadAsync(archive[i]);
 for(const lod of lods){
  const original=await z.file(lod+'.glb').async('uint8array'),copy=copyLod(l,lod,read);
  assert(copy&&sameBytes(original,copy));assert(l.receipts[lod].actualBINVerified&&l.receipts[lod].triangles===p.lods[lod].triangles);mark(id+' '+lod+' exact original BIN & envelope');
  const g=await parse(copy);assert(verifyDecoded(id,lod,g));mark(id+' '+lod+' actual Three r185 CPU parser profile');
  const children=i?g.scene.children:g.scene.children[0].children;
  children[0].position.x+=.00001;assert(!verifyDecoded(id,lod,g));children[0].position.x-=.00001;mark(id+' '+lod+' decoded transform tamper HOLD');
  const old=children[0].material.name;children[0].material.name='wrong';assert(!verifyDecoded(id,lod,g));children[0].material.name=old;mark(id+' '+lod+' decoded material tamper HOLD');
  // Keep independent role diagnostics after restoring the exact original transform.
  children[0].position.fromArray(p.lods[lod].roles[0].node.translation??[0,0,0]);assert(verifyDecoded(id,lod,g));
  const pos=children[0].geometry.getAttribute('position'),v=pos.getX(0);pos.setX(0,2);assert(!verifyDecoded(id,lod,g));pos.setX(0,v);mark(id+' '+lod+' decoded geometry tamper HOLD');
  if(i){const uv=children[1].geometry.getAttribute('uv');assert(uv);const u=uv.getX(0);uv.setX(0,NaN);assert(!verifyDecoded(id,lod,g));uv.setX(0,u);mark(id+' '+lod+' decoded legacy finite UV check');}
  disposeReferenceScene(g.scene);assert.equal(g.scene.children.length,0);mark(id+' '+lod+' viewer disposal');
  const bad=Uint8Array.from(original);bad[bad.length-1]^=1;assert.equal(await verifyRoleGlb(id,lod,bad),null);mark(id+' '+lod+' original-byte mutation HOLD');
  assert.equal(await verifyRoleGlb(ids[1-i],lod,original),null);mark(id+' '+lod+' wrong SKU HOLD');
 }
 assert(sameBytes(copyNear(l,read),copyLod(l,'near',read)));assert.equal(copyLod(l,'__proto__',read),null);mark(id+' only explicit LOD copy');
 const mutable=new Uint8Array(copyNear(l,read));mutable[0]=0;assert.notEqual(new Uint8Array(copyNear(l,read))[0],0);mark(id+' copy nonalias');
 for(const [k,v]of Object.entries({owner:{},present:{},levelId:'other',enabled:false,mode:'editing',replacementEpoch:1,levelGeneration:1,modeGeneration:1,selectionGeneration:1})){
  const stale=()=>({...s,[k]:v});assert(!leaseCurrent(l,stale));assert.equal(copyLod(l,'mid',stale),null);mark(id+' invalidated '+k);
 }
 assert.equal(copyNear({},read),null);mark(id+' fake lease rejected');
 closeLease(l);assert.equal(copyNear(l,read),null);assert(!leaseCurrent(l,read));assert.equal(readout(id,l,read),null);mark(id+' close lease revokes all LOD and readout');
 assert.deepEqual(await openLease(id,archive[1-i],s,read),{ok:false,reason:'source-hold'});mark(id+' wrong archive HOLD');
 const bad=Uint8Array.from(archive[i]);bad[10]^=1;assert.deepEqual(await openLease(id,bad,s,read),{ok:false,reason:'source-hold'});mark(id+' mutated transport HOLD');
 let live=true;const race=await openLease(id,archive[i],s,()=>live?s:null,()=>false);assert.deepEqual(race,{ok:false,reason:'stale'});mark(id+' stale request no read');
 const before=Uint8Array.from(archive[i]);const owned=openLease(id,before,s,read);before.fill(0);const rr=await owned;assert(rr.ok);closeLease(rr.lease);mark(id+' input snapshot before await');
 let n=0;const slow=openLease(id,archive[i],s,()=>++n>1?null:s);const stale=await slow;assert.deepEqual(stale,{ok:false,reason:'stale'});mark(id+' scope changes during async digest');
 // Mock fetch only: no network. Ensure strict path and length.
 const url='https://example.invalid/app/'+privateTransportPath(id),base='https://example.invalid/app/index.html';const ac=new AbortController();
 const mock=async(u,opt)=>{assert.equal(u,url);assert.equal(opt.redirect,'error');return{ok:true,redirected:false,url:u,headers:new Headers({'content-length':String(archive[i].length)}),body:new ReadableStream({start(c){c.enqueue(archive[i]);c.close()}})}};
 assert(sameBytes(await fetchPrivate(id,'./'+privateTransportPath(id),base,ac.signal,mock),archive[i]));mark(id+' mock same-origin bounded transport');
 for(const badUrl of ['https://other.invalid/'+privateTransportPath(id),'./'+privateTransportPath(id)+'?x=1','./private-archive/'+ids[1-i]+'.zip']){await assert.rejects(fetchPrivate(id,badUrl,base,ac.signal,mock));mark(id+' mock invalid URL rejected '+badUrl)}
 const badLength=async(u)=>({ok:true,redirected:false,url:u,headers:new Headers({'content-length':'1'}),body:new ReadableStream({start(c){c.enqueue(archive[i]);c.close()}})});await assert.rejects(fetchPrivate(id,'./'+privateTransportPath(id),base,ac.signal,badLength));mark(id+' mock short length HOLD');
}
console.log(JSON.stringify({status:'PASS_ISOLATED_EXACT_REFERENCE_PROVIDER_AND_CPU_THREE_DECODE_ONLY',checks:results.length,rows:results,ids,actualBrowser:false,actualWebGL:false,actualAppIntegration:false,normalRegistryMutation:false,nativeAdmission:false,visual:'HOLD'},null,2));
