import {readFileSync as r,writeFileSync as w} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const D='/tmp/atelier-schedule-panel-1319-diagnosis',S='/tmp/atelier-schedule-panel-1319-v2-payload/atelierSchedulePanelReferenceV2.ts';
const H=s=>createHash('sha256').update(s).digest('hex');
registerHooks({resolve(spec,ctx,next){if(ctx.parentURL===pathToFileURL(S).href&&spec==='./a3RecoveryCanonicalSource')return next(pathToFileURL('/tmp/a3-worker-raster-imagebitmap-1316-b/src/lib/a3RecoveryCanonicalSource.ts').href,ctx);return next(spec,ctx)}});
const {buildAtelierSchedulePanelReferenceV2:build}=await import(pathToFileURL(S).href);
const out={terminal:'V2_SOURCE_ONLY_MICRO_NOT_ADOPTED',sourceSHA:H(r(S)),actualRaster:false,unitRun:false,arms:{}};
for(const arm of ['a0','b','a1']){
 const p='/tmp/atelier-xfx6-native-1317-v1-'+arm+'-cad/';
 const old=r(p+'plan.svg','utf8'),c=r(p+'canonical.json','utf8');const q=await build(old,c);assert(q.ok,JSON.stringify(q));
 let inverse=q.svg;for(const [from,to]of [...q.edits].reverse()){assert.notEqual(inverse.indexOf(to),-1);assert.equal(inverse.indexOf(to),inverse.lastIndexOf(to));inverse=inverse.replace(to,()=>from)}assert.equal(inverse,old);
 const {svg,edits,...receipt}=q;out.arms[arm]={...receipt,inverseExact:true,outputBytes:Buffer.byteLength(svg)};w(D+'/v2-'+arm+'-reference.svg',svg,{flag:'wx'});
}
w(D+'/v2-source-micro.json',JSON.stringify(out,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(out,null,2))
