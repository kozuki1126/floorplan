import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const STAGE='/tmp/atelier-p01-nearby-tag-v1-private',OUT='/tmp/atelier-p01-nearby-tag-v1-actual',UP='/tmp/atelier-zone7-rail-v1-actual';
const DERIV=STAGE+'/src/lib/atelierP01NearbyTagReferenceV1.ts',hash=v=>createHash('sha256').update(v).digest('hex'),read=p=>readFileSync(p);
assert.equal(hash(read(DERIV)),'675da33fd1b8ac3cd121a61d7602940d9d99cb2bcf6033292d60a78e863fdcc5');
for(const role of ['stage','target','app-tsc','node-tsc']){
 const r=JSON.parse(read('/tmp/atelier-p01-nearby-tag-v1-'+role+'.json'));
 assert.deepEqual(r.source,[1323,'521a9e8ae710f658f1bdccc1daed59b57e71cbf2c5d10b5abff2351d654cd405']);
 assert.equal(r.sourceExact,true);assert.equal(r.terminal,role==='stage'?'ATELIER_P01_NEARBY_TAG_1323_STAGE_EXACT_ONLY':role.toUpperCase()+'_PASS_ONLY');
 if(role!=='stage'){assert.equal(r.actualExit,0);assert.equal(r.logSHA,hash(read('/tmp/atelier-p01-nearby-tag-v1-'+role+'.log')))}
}
registerHooks({resolve(spec,ctx,next){if(spec==='./a3RecoveryCanonicalSource'&&ctx.parentURL===pathToFileURL(DERIV).href)return next(spec+'.ts',ctx);return next(spec,ctx)}});
const {buildAtelierP01NearbyTagReferenceV1:build}=await import(pathToFileURL(DERIV).href);
const a=['efb0201dfd4797a36252cba765cb12e81a652cd9e7a094d0f7140584633f8eef','e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4','cc88ee38f639fc1f1798b05644c6cefa9bc9763c55dd86b743c7ca940a7e8ba0','45f457fb1c44eee0d32957a06cbe0b9dc68918ad340b562333c6720e0df5a3eb'];
const b=['1ce1bac3a345a6d7cd920c4da138cfa02f3c77f28dfbc559cc4553d89e5b8cc4','b795da1d57931a9f42e73af5c2269717369b68c035d663d8372d731fb924e87d','c3f6519cdd5099ff7f9fb04070752c06c60aa453eadd72db135e2f5d42ab6469','e0fd876ab4737e4e46ef13420a6a8272e42d362930f50c2502395b7ed7b0ae15'];
mkdirSync(OUT);
const result={terminal:'EXACT_P01_NEARBY_TAG_SOURCE_ADAPTER_A0_B_A1_ONLY',sourceSHA:hash(read(DERIV)),actualRaster:false,sourceBytesChanged:false,physicalAdmission:false,publicExport:false,jisCertification:false,arms:{}};
for(const [arm,pin]of [['a0',a],['b',b],['a1',a]]){
 const ordinary=read(UP+'/'+arm+'-reference.svg'),canonical=read(UP+'/'+arm+'-canonical.json');
 assert.equal(hash(ordinary),pin[0]);assert.equal(hash(canonical),pin[1]);
 const r=await build(ordinary.toString('utf8'),canonical.toString('utf8'));assert.equal(r.ok,true,JSON.stringify(r));assert.equal(r.outputSHA256,pin[2]);
 let inverse=r.svg;for(const [old,newBlock]of [...r.edits].reverse()){assert.equal(inverse.indexOf(newBlock),inverse.lastIndexOf(newBlock));assert.notEqual(inverse.indexOf(newBlock),-1);inverse=inverse.replace(newBlock,()=>old)}
 assert.equal(hash(inverse),pin[0]);assert(Buffer.from(inverse).equals(ordinary));assert.equal(r.tagTextAndAnchorUnchanged,true);
 assert.equal(r.wholeVisualReviewRequired,true);assert.equal(r.physicalAdmission,false);assert.equal(r.publicExport,false);assert.equal(r.jisCertification,false);
 const text=ordinary.toString('utf8');const paths=text.split('\n').filter(l=>l.includes('M 447 584 L 448.3214285714286 745.0000000000001'));assert.equal(paths.length,2);assert(paths[0].includes('opening-tag-leader-knockout')&&paths[1].includes('data-opening-tag-leader="P01"'));const block=paths.join('\n')+'\n';const control=text.replace(block,'');assert.equal(hash(control),pin[3]);
 for(const [name,val]of [['diagnostic-leader-off-control.svg',control],['upstream.svg',ordinary],['reference.svg',r.svg],['inverse.svg',inverse],['canonical.json',canonical],['edits.json',JSON.stringify(r.edits,null,2)+'\n']])writeFileSync(OUT+'/'+arm+'-'+name,val,{flag:'wx'});
 const {svg,edits,...receipt}=r;result.arms[arm]={...receipt,inverseExact:true,sourceBytes:ordinary.length,outputBytes:Buffer.byteLength(r.svg),diagnosticLeaderOffControlSHA256:hash(control),controlNotProductOutput:true};
}
assert.equal(hash(read(DERIV)),result.sourceSHA);
writeFileSync(OUT+'/adapter-receipt.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(result.terminal);
