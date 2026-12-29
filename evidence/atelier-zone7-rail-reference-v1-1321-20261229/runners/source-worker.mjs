import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const STAGE='/tmp/atelier-zone7-rail-v1-private',OUT='/tmp/atelier-zone7-rail-v1-actual',UP='/tmp/atelier-schedule-panel-1319-v2-actual';
const DERIV=STAGE+'/src/lib/atelierZone7RailReferenceV1.ts',hash=v=>createHash('sha256').update(v).digest('hex'),read=p=>readFileSync(p);
assert.equal(hash(read(DERIV)),'0ca2a0816249cf1d75a653a5b58dbddac9daf9f58f89b4c4856106aa77b4db9c');
for(const role of ['stage','target','app-tsc','node-tsc']){
 const r=JSON.parse(read('/tmp/atelier-zone7-rail-v1-'+role+'.json'));
 assert.deepEqual(r.source,[1321,'8f506e20a03fce3a0521d8d7abc022aa52c5697da7135806f128c872e8cac6f9']);
 assert.equal(r.sourceExact,true);assert.equal(r.terminal,role==='stage'?'ATELIER_ZONE7_RAIL_1321_STAGE_EXACT_ONLY':role.toUpperCase()+'_PASS_ONLY');
 if(role!=='stage'){assert.equal(r.actualExit,0);assert.equal(r.logSHA,hash(read('/tmp/atelier-zone7-rail-v1-'+role+'.log')))}
}
registerHooks({resolve(spec,ctx,next){if(spec==='./a3RecoveryCanonicalSource'&&ctx.parentURL===pathToFileURL(DERIV).href)return next(spec+'.ts',ctx);return next(spec,ctx)}});
const {buildAtelierZone7RailReferenceV1:build}=await import(pathToFileURL(DERIV).href);
const a=['83d5158e6d3548fc90a8c9a6f4a8123fc1fff7d6974a97b9e1b4ce7be0db9212','e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4','efb0201dfd4797a36252cba765cb12e81a652cd9e7a094d0f7140584633f8eef'];
const b=['daa11650386f83be0fc093a07e4a0bfc1a93c38b3e0857bd84f3097bc6578c9a','b795da1d57931a9f42e73af5c2269717369b68c035d663d8372d731fb924e87d','1ce1bac3a345a6d7cd920c4da138cfa02f3c77f28dfbc559cc4553d89e5b8cc4'];
mkdirSync(OUT);
const result={terminal:'EXACT_ZONE7_SOURCE_ADAPTER_A0_B_A1_ONLY',sourceSHA:hash(read(DERIV)),actualRaster:false,sourceBytesChanged:false,physicalAdmission:false,publicExport:false,jisCertification:false,arms:{}};
for(const [arm,pin]of [['a0',a],['b',b],['a1',a]]){
 const ordinary=read(UP+'/'+arm+'-reference.svg'),canonical=read(UP+'/'+arm+'-canonical.json');
 assert.equal(hash(ordinary),pin[0]);assert.equal(hash(canonical),pin[1]);
 const r=await build(ordinary.toString('utf8'),canonical.toString('utf8'));assert.equal(r.ok,true,JSON.stringify(r));assert.equal(r.outputSHA256,pin[2]);
 let inverse=r.svg;for(const [old,newBlock]of [...r.edits].reverse()){assert.equal(inverse.indexOf(newBlock),inverse.lastIndexOf(newBlock));assert.notEqual(inverse.indexOf(newBlock),-1);inverse=inverse.replace(newBlock,()=>old)}
 assert.equal(hash(inverse),pin[0]);assert(Buffer.from(inverse).equals(ordinary));assert.equal(r.zone7CardProposedRelocation,arm==='b');
 assert.equal(r.p01LeaderCrossingHold,true);assert.equal(r.physicalAdmission,false);assert.equal(r.publicExport,false);assert.equal(r.jisCertification,false);
 for(const [name,val]of [['upstream.svg',ordinary],['reference.svg',r.svg],['inverse.svg',inverse],['canonical.json',canonical],['edits.json',JSON.stringify(r.edits,null,2)+'\n']])writeFileSync(OUT+'/'+arm+'-'+name,val,{flag:'wx'});
 const {svg,edits,...receipt}=r;result.arms[arm]={...receipt,inverseExact:true,sourceBytes:ordinary.length,outputBytes:Buffer.byteLength(r.svg)};
}
assert.equal(hash(read(DERIV)),result.sourceSHA);
writeFileSync(OUT+'/adapter-receipt.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(result.terminal);
