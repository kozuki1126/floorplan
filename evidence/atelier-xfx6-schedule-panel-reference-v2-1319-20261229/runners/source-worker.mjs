import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const STAGE='/tmp/atelier-schedule-panel-1319-v2-private';
const OUT='/tmp/atelier-schedule-panel-1319-v2-actual';
const DERIV=STAGE+'/src/lib/atelierSchedulePanelReferenceV2.ts';
const hash=v=>createHash('sha256').update(v).digest('hex');
const read=p=>readFileSync(p);
assert.equal(hash(read(DERIV)),'4ea541760c65d381520868c020864b2950acba891fa36762fe96658896521abb');
for(const role of ['stage','target','app-tsc','node-tsc']){
 const receipt=JSON.parse(read('/tmp/atelier-schedule-panel-1319-v2-'+role+'.json'));
 assert.deepEqual(receipt.source,[1319,'478da6383ab3fc40387c8db8ce0a4dc5d9a2cf41f269a265406f67400630a601']);
 assert.equal(receipt.sourceExact,true);
 assert.equal(receipt.terminal,role==='stage'?'ATELIER_SCHEDULE_PANEL_1319_V2_STAGE_EXACT_ONLY':role.toUpperCase()+'_PASS_ONLY');
 if(role!=='stage'){assert.equal(receipt.actualExit,0);assert.equal(receipt.logSHA,hash(read('/tmp/atelier-schedule-panel-1319-v2-'+role+'.log')))}
}
// Narrow Node hook resolves the literal extensionless source import; source bytes are NOT modified.
registerHooks({resolve(spec,ctx,next){
 if(spec==='./a3RecoveryCanonicalSource'&&ctx.parentURL===pathToFileURL(DERIV).href) return next(spec+'.ts',ctx);
 return next(spec,ctx);
}});
const {buildAtelierSchedulePanelReferenceV2}=await import(pathToFileURL(DERIV).href);
mkdirSync(OUT);
const result={terminal:'EXACT_SOURCE_ADAPTER_A0_B_A1_ONLY',sourceSHA:hash(read(DERIV)),actualRaster:false,sourceBytesChanged:false,physicalAdmission:false,publicExport:false,jisCertification:false,arms:{}};
const a=['0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42','e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4','83d5158e6d3548fc90a8c9a6f4a8123fc1fff7d6974a97b9e1b4ce7be0db9212'];
const b=['6e08152d646db5d6b184a8ec411ebae32bb7a1c2af08b8ce9c3819616ebfcb9a','b795da1d57931a9f42e73af5c2269717369b68c035d663d8372d731fb924e87d','daa11650386f83be0fc093a07e4a0bfc1a93c38b3e0857bd84f3097bc6578c9a'];
for(const [arm,pin] of [['a0',a],['b',b],['a1',a]]){
 const native='/tmp/atelier-xfx6-native-1317-v1-'+arm+'-cad';
 const ordinary=read(native+'/plan.svg'),canonical=read(native+'/canonical.json');
 assert.equal(hash(ordinary),pin[0]);assert.equal(hash(canonical),pin[1]);
 const r=await buildAtelierSchedulePanelReferenceV2(ordinary.toString('utf8'),canonical.toString('utf8'));
 assert.equal(r.ok,true,JSON.stringify(r));assert.equal(r.outputSHA256,pin[2]);
 let inverse=r.svg;for(const [old,newBlock] of [...r.edits].reverse()){assert.equal(inverse.indexOf(newBlock),inverse.lastIndexOf(newBlock));assert.notEqual(inverse.indexOf(newBlock),-1);inverse=inverse.replace(newBlock,()=>old)}
 assert.equal(hash(inverse),pin[0]);assert(Buffer.from(inverse).equals(ordinary));
 assert.equal(r.entranceRailHold,arm==='b');assert.equal(r.physicalAdmission,false);assert.equal(r.publicExport,false);assert.equal(r.jisCertification,false);
 for(const [name,val] of [['ordinary.svg',ordinary],['reference.svg',r.svg],['inverse.svg',inverse],['canonical.json',canonical],['edits.json',JSON.stringify(r.edits,null,2)+'\n']])writeFileSync(OUT+'/'+arm+'-'+name,val,{flag:'wx'});
 const {svg,edits,...receipt}=r;result.arms[arm]={...receipt,inverseExact:true,sourceBytes:ordinary.length,outputBytes:Buffer.byteLength(r.svg)};
}
assert.equal(hash(read(DERIV)),result.sourceSHA);
writeFileSync(OUT+'/adapter-receipt.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log('EXACT_SOURCE_ADAPTER_A0_B_A1_ONLY');
