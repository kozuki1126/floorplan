import {registerHooks} from 'node:module';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const source=new URL('./',import.meta.url);
const raw='/tmp/atelier-zone3-indexed-reference-v1-actual';
const oldURL=new URL('v1/atelierZone3IndexedReferenceV1.ts',source).href;
const newURL=new URL('v2/atelierZone3IndexedReferenceV1.ts',source).href;
// Node's native TS resolver needs only the existing extensionless import resolved.
// No module mocking, text rewrite, or application/Vite config involved.
registerHooks({resolve(specifier,context,next){
 if(specifier==='./a3RecoveryCanonicalSource'&&[oldURL,newURL].includes(context.parentURL))return next(specifier+'.ts',context);
 return next(specifier,context);
}});
const v1=(await import(oldURL)).buildAtelierZone3IndexedReferenceV1;
const v2=(await import(newURL)).buildAtelierZone3IndexedReferenceV1;
const sha=s=>createHash('sha256').update(s).digest('hex');
const read=(arm,name)=>readFileSync(`${raw}/${arm}-${name}`,'utf8');
for (const arm of ['a0','b','a1'])test(`${arm}: original HOLD reproduced, corrected helper exact existing reference`,async()=>{
 const canonical=read(arm,'canonical.json'),svg=read(arm,'source.svg'),expected=read(arm,'reference.svg');
 const source=JSON.parse(canonical);
 assert.equal(source.updatedAt,'1970-01-01T00:00:00.000Z');
 assert.match(svg,/data-document-revision="2026-12-27T09:40:00.000Z"/);
 assert.deepEqual(await v1(svg,canonical),{ok:false,issue:'source-row-or-geometry-hold',publicExport:false,physicalAdmission:false,jisCertification:false});
 const r=await v2(svg,canonical);
 assert.equal(r.ok,true,r.issue);
 assert.equal(r.svg,expected);
 assert.equal(r.outputSHA256,sha(expected));
 assert.equal(r.sourceCanonicalSHA256,sha(canonical));
 assert.equal(r.sourceJapaneseSHA256,sha(svg));
 assert.equal(r.sourceZoneId,'zone-fiction-atelier-3');
 for(const k of ['sourceNegativeRoutePreserved','sourceCardUntouched','ordinaryExportsUntouched'])assert.equal(r[k],true);
 for(const k of ['publicExport','physicalAdmission','jisCertification'])assert.equal(r[k],false);
 assert.equal(r.edits.length,2);
 let inverse=r.svg;for(const [a,b] of [...r.edits].reverse())inverse=inverse.replace(b,()=>a);
 assert.equal(inverse,svg);
 assert.equal((await v2(svg,canonical.replace('1970-01-01T00:00:00.000Z','2026-12-27T09:40:00.000Z'))).issue,'native-canonical-not-pinned');
 assert.equal((await v2(svg+' ',canonical)).issue,'japanese-source-not-pinned');
 assert.equal((await v2(svg,canonical+' ')).issue,'native-canonical-not-pinned');
 assert.equal((await v2(expected,canonical)).issue,'japanese-source-not-pinned');
});
