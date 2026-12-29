import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const STAGE='/tmp/atelier-japanese-label-v1-private',OUT='/tmp/atelier-japanese-label-v1-actual',UP='/tmp/atelier-p01-nearby-tag-v1-actual';
const DERIV=STAGE+'/src/lib/atelierJapaneseLabelReferenceV1.ts',hash=v=>createHash('sha256').update(v).digest('hex'),read=p=>readFileSync(p);
assert.equal(hash(read(DERIV)),'cdd259ac313a21d5e564963a7cab8cfa79fa18b97a5e10dcf59b6ebf3d1e5e09');
for(const role of ['stage','target','app-tsc','node-tsc']){
 const r=JSON.parse(read('/tmp/atelier-japanese-label-v1-'+role+'.json'));
 assert.deepEqual(r.source,[1325,'d6d5c07ea36745c7ffbc828ace7c4c3c049cf967323b96c2cdc2f065b0330395']);
 assert.equal(r.sourceExact,true);assert.equal(r.terminal,role==='stage'?'ATELIER_JAPANESE_LABEL_1325_STAGE_EXACT_ONLY':role.toUpperCase()+'_PASS_ONLY');
 if(role!=='stage'){assert.equal(r.actualExit,0);assert.equal(r.logSHA,hash(read('/tmp/atelier-japanese-label-v1-'+role+'.log')))}
}
registerHooks({resolve(spec,ctx,next){if(spec==='./a3RecoveryCanonicalSource'&&ctx.parentURL===pathToFileURL(DERIV).href)return next(spec+'.ts',ctx);return next(spec,ctx)}});
const {buildAtelierJapaneseLabelReferenceV1:build}=await import(pathToFileURL(DERIV).href);
const a=['cc88ee38f639fc1f1798b05644c6cefa9bc9763c55dd86b743c7ca940a7e8ba0','e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4','3640ec989e3d82aa79739a3edc831e9009d3186091c91bd30609796cb5cacb15'];
const b=['c3f6519cdd5099ff7f9fb04070752c06c60aa453eadd72db135e2f5d42ab6469','b795da1d57931a9f42e73af5c2269717369b68c035d663d8372d731fb924e87d','9544cdbfabd8c8acb53b452b2de9501005c65b5ffef72b9f47ac11b48680936b'];
mkdirSync(OUT);
const result={terminal:'EXACT_JAPANESE_LABEL_SOURCE_ADAPTER_A0_B_A1_ONLY',sourceSHA:hash(read(DERIV)),actualRaster:false,sourceBytesChanged:false,physicalAdmission:false,publicExport:false,jisCertification:false,arms:{}};
for(const [arm,pin]of [['a0',a],['b',b],['a1',a]]){
 const ordinary=read(UP+'/'+arm+'-reference.svg'),canonical=read(UP+'/'+arm+'-canonical.json');
 assert.equal(hash(ordinary),pin[0]);assert.equal(hash(canonical),pin[1]);
 const r=await build(ordinary.toString('utf8'),canonical.toString('utf8'));assert.equal(r.ok,true,JSON.stringify(r));assert.equal(r.outputSHA256,pin[2]);
 let inverse=r.svg;for(const [old,newBlock]of [...r.edits].reverse()){assert.equal(inverse.indexOf(newBlock),inverse.lastIndexOf(newBlock));assert.notEqual(inverse.indexOf(newBlock),-1);inverse=inverse.replace(newBlock,()=>old)}
 assert.equal(hash(inverse),pin[0]);assert(Buffer.from(inverse).equals(ordinary));assert.equal(r.sourceNumbersAndIdentifiersUnchanged,true);
 assert.equal(r.wholeVisualReviewRequired,true);assert.equal(r.physicalAdmission,false);assert.equal(r.publicExport,false);assert.equal(r.jisCertification,false);
 for(const [name,val]of [['localization-source-map.json',JSON.stringify(r.manifest,null,2)+'\n'],['upstream.svg',ordinary],['reference.svg',r.svg],['inverse.svg',inverse],['canonical.json',canonical],['edits.json',JSON.stringify(r.edits,null,2)+'\n']])writeFileSync(OUT+'/'+arm+'-'+name,val,{flag:'wx'});
 const {svg,edits,...receipt}=r;result.arms[arm]={...receipt,inverseExact:true,sourceBytes:ordinary.length,outputBytes:Buffer.byteLength(r.svg)};
}
assert.equal(hash(read(DERIV)),result.sourceSHA);
writeFileSync(OUT+'/adapter-receipt.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(result.terminal);
