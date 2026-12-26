/** Synthetic pure contract tests ONLY. Fake bytes/hash/decoding are not actual render evidence.
 * No browser, network, GLB, real thumbnail manifest or app hook. Not executed yet. */
import {describe,it,expect} from 'vitest';
import {CatalogThumbnailAcquisition,THUMBNAIL_EXPECTED_NEAR,THUMBNAIL_CACHE_LIMIT,THUMBNAIL_BYTE_LIMIT,validateThumbnailManifest,thumbnailURL,type ThumbnailAdapters,type ThumbnailFetchRequest,type ThumbnailByteResult,type ThumbnailRowState} from './catalogThumbnailAcquisition';
const ids=Object.keys(THUMBNAIL_EXPECTED_NEAR) as (keyof typeof THUMBNAIL_EXPECTED_NEAR)[];
const H='a'.repeat(64),APP='http://localhost:4173/design/index.html';
const manifest=(bytes=32)=>ids.map(presetId=>({presetId,nearSHA:THUMBNAIL_EXPECTED_NEAR[presetId],imageSHA:H,filename:`${presetId}-${THUMBNAIL_EXPECTED_NEAR[presetId].slice(0,16)}-${H.slice(0,16)}.webp`,bytes,mime:'image/webp',width:128,height:128}));
function fakeWebp(n:number){const x=new Uint8Array(n);x.set([82,73,70,70]);new DataView(x.buffer).setUint32(4,n-8,true);x.set([87,69,66,80],8);return x;}
function response(q:ThumbnailFetchRequest):ThumbnailByteResult{return {status:200,redirected:false,finalURL:q.url,mime:'image/webp',contentLength:q.expectedBytes,bytes:fakeWebp(q.expectedBytes)};}
const defer=<T>()=>{let resolve!:(value:T)=>void;let reject!:(value:unknown)=>void;const promise=new Promise<T>((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
async function flush(){for(let i=0;i<18;i++)await Promise.resolve();}
function fixture(overrides:Partial<ThumbnailAdapters>={},raw:unknown=manifest(),href=APP){
 const requests:ThumbnailFetchRequest[]=[],rows:{key:string;state:ThumbnailRowState}[]=[],revoked:string[]=[],created:string[]=[];let active=0,max=0,decoded=0;
 const pending:{q:ThumbnailFetchRequest;d:ReturnType<typeof defer<ThumbnailByteResult>>}[]=[];
 const adapters:ThumbnailAdapters={fetchBytes:q=>{requests.push(q);active++;max=Math.max(max,active);const d=defer<ThumbnailByteResult>();pending.push({q,d});return d.promise.finally(()=>{active--;});},sha256Hex:async()=>H,decodeDimensions:async()=>{decoded++;return {width:128,height:128};},createObjectURL:()=>{const u='blob:http://localhost:4173/mock-'+created.length;created.push(u);return u;},revokeObjectURL:u=>{revoked.push(u);},publishRow:(key,state)=>rows.push({key,state}),...overrides};
 const controller=new CatalogThumbnailAcquisition(href,raw,adapters);
 return {controller,requests,rows,revoked,created,pending,stats:()=>({active,max,decoded})};
}
const finish=async(f:ReturnType<typeof fixture>,i:number)=>{const p=f.pending[i];p.d.resolve(response(p.q));await flush();};
describe('two accepted exact-source lazy acquisition; synthetic fixture data only',()=>{
 it('empty pending manifest never enables thumbnail or network; exact 2 IDs and bytes required',()=>{
  expect(validateThumbnailManifest(null)).toBeNull();expect(validateThumbnailManifest([])).toBeNull();expect(validateThumbnailManifest(manifest())).not.toBeNull();expect(validateThumbnailManifest(manifest(THUMBNAIL_BYTE_LIMIT))).not.toBeNull();expect(validateThumbnailManifest(manifest(THUMBNAIL_BYTE_LIMIT+1))).toBeNull();
  for(const change of [{presetId:'unlisted'},{nearSHA:'b'.repeat(64)},{imageSHA:'bad'},{filename:'../x.webp'},{bytes:0},{mime:'image/png'},{width:127},{height:129}]){const m=manifest();expect(validateThumbnailManifest([{...m[0],...change},m[1]])).toBeNull();}
  const m=manifest();expect(validateThumbnailManifest([m[0],m[0]])).toBeNull();
 });
 it('same origin fixed static URL; file and unsafe scheme/credentials fallback',()=>{
  const entry=validateThumbnailManifest(manifest())!.get(ids[0]!)!;
  expect(thumbnailURL(APP,entry)).toBe('http://localhost:4173/design/catalog-thumbnails/v1/'+entry.filename);
  for(const v of ['file:///tmp/index.html','data:text/html,x','javascript:alert(1)','http://a:b@localhost:4173/index.html','invalid'])expect(thumbnailURL(v,entry)).toBeNull();
  expect(thumbnailURL(APP,{...entry,filename:'https://third.example/x.webp'})).toBeNull();
 });
 it('constructor, closed update, opening, invisible row and invalid manifest/file produce 0 network',()=>{
  for(const f of [fixture(),fixture({},null),fixture({},manifest(),'file:///tmp/index.html')]){
   f.controller.updateRow('a',ids[0]!,true,true);expect(f.requests).toHaveLength(0);f.controller.setCatalogOpen(true);expect(f.requests).toHaveLength(0);f.controller.updateRow('a',ids[0]!,false,false);expect(f.requests).toHaveLength(0);
  }
  const no=fixture({},null);no.controller.setCatalogOpen(true);no.controller.updateRow('a',ids[0]!,true,true);expect(no.requests).toHaveLength(0);
  const file=fixture({},manifest(),'file:///tmp/index.html');file.controller.setCatalogOpen(true);file.controller.updateRow('a',ids[0]!,true,true);expect(file.requests).toHaveLength(0);
 });
 it('max one active; focus then intersection queue; same preset rows deduplicate; cache≤72KiB and release',async()=>{
  const f=fixture({},manifest(THUMBNAIL_BYTE_LIMIT)),c=f.controller;c.setCatalogOpen(true);c.updateRow('a',ids[0]!,true,false);c.updateRow('a2',ids[0]!,true,true);c.updateRow('b',ids[1]!,true,false);c.updateRow('b',ids[1]!,false,true);
  expect(f.requests).toHaveLength(1);expect(c.snapshot().inFlight).toBe(1);await finish(f,0);expect(f.requests[1]!.url).toContain(ids[1]!);await finish(f,1);
  expect(f.stats().max).toBe(1);expect(c.snapshot().cachedBytes).toBe(THUMBNAIL_BYTE_LIMIT*2);expect(c.snapshot().cachedBytes).toBeLessThanOrEqual(THUMBNAIL_CACHE_LIMIT);expect(c.snapshot().cachedCount).toBe(2);expect(f.rows.filter(x=>x.state.kind==='ready')).toHaveLength(3);
  c.releaseRow('a');expect(f.revoked).toHaveLength(0);c.releaseRow('a2');expect(f.revoked).toHaveLength(1);c.setCatalogOpen(false);expect(f.revoked).toHaveLength(2);expect(c.snapshot().cachedBytes).toBe(0);
 });
 it('abort on losing exposure holds active slot until old adapter settles, then loads only current row',async()=>{
  const f=fixture(),c=f.controller;c.setCatalogOpen(true);c.updateRow('a',ids[0]!,true,false);c.releaseRow('a');expect(f.requests[0]!.signal.aborted).toBe(true);c.updateRow('b',ids[1]!,false,true);expect(f.requests).toHaveLength(1);await finish(f,0);expect(f.created).toHaveLength(0);expect(f.requests).toHaveLength(2);await finish(f,1);expect(f.rows.map(x=>x.key)).toEqual(['b']);expect(f.stats().max).toBe(1);
 });
 it('close/reopen invalidates epoch, ignores stale completion and requires fresh row exposure',async()=>{
  const f=fixture(),c=f.controller;c.setCatalogOpen(true);c.updateRow('a',ids[0]!,true,false);c.setCatalogOpen(false);c.setCatalogOpen(true);expect(f.requests).toHaveLength(1);await finish(f,0);expect(f.created).toHaveLength(0);expect(f.requests).toHaveLength(1);c.updateRow('a',ids[0]!,false,true);await finish(f,1);expect(f.rows).toHaveLength(1);c.dispose();expect(f.revoked).toHaveLength(1);c.setCatalogOpen(true);c.updateRow('a',ids[0]!,true,true);expect(f.requests).toHaveLength(2);
 });
 it('row recycling while in flight does not publish stale preset',async()=>{
  const f=fixture(),c=f.controller;c.setCatalogOpen(true);c.updateRow('row',ids[0]!,true,false);c.updateRow('row',ids[1]!,true,false);expect(f.requests[0]!.signal.aborted).toBe(true);await finish(f,0);await finish(f,1);expect(f.rows).toHaveLength(1);expect(f.rows[0]!.state).toMatchObject({kind:'ready',presetId:ids[1]});
 });
 it.each(['status','redirect','url','mime','size','content-length','magic'] as const)('reject %s transfer, no decode or same-open retry',async field=>{
  const f=fixture(),c=f.controller;c.setCatalogOpen(true);c.updateRow('a',ids[0]!,true,false);const p=f.pending[0]!,x=response(p.q);const changed={...x,...(field==='status'?{status:404}:field==='redirect'?{redirected:true}:field==='url'?{finalURL:'https://third.example/x.webp'}:field==='mime'?{mime:'image/png'}:field==='size'?{bytes:new Uint8Array(x.bytes.length+1)}:field==='content-length'?{contentLength:x.bytes.length+1}:{bytes:new Uint8Array(x.bytes.length)})};p.d.resolve(changed);await flush();expect(f.stats().decoded).toBe(0);expect(f.created).toHaveLength(0);expect(c.snapshot().failedCount).toBe(1);c.updateRow('a',ids[0]!,true,true);expect(f.requests).toHaveLength(1);
 });
 it('SHA mismatch and decoded wrong dimensions each fail without URL or auto retry',async()=>{
  for(const f of [fixture({sha256Hex:async()=> 'b'.repeat(64)}),fixture({decodeDimensions:async()=>({width:129,height:128})})]){
   const c=f.controller;c.setCatalogOpen(true);c.updateRow('a',ids[0]!,true,false);await finish(f,0);expect(f.created).toHaveLength(0);expect(c.snapshot().failedCount).toBe(1);c.updateRow('a',ids[0]!,true,true);expect(f.requests).toHaveLength(1);
  }
 });
 it('dispose during decode cancels publication, retains slot until await completes, no leaked objectURL',async()=>{
  const d=defer<{width:number;height:number}>();const f=fixture({decodeDimensions:()=>d.promise}),c=f.controller;c.setCatalogOpen(true);c.updateRow('a',ids[0]!,true,false);await finish(f,0);expect(c.snapshot().inFlight).toBe(1);c.dispose();d.resolve({width:128,height:128});await flush();expect(c.snapshot().inFlight).toBe(0);expect(f.created).toHaveLength(0);expect(f.rows).toHaveLength(0);
 });
 it('non-blob/foreign-origin adapter URL never enters cache',async()=>{
  for(const url of ['https://third.example/x.webp','blob:https://third.example/x']){const f=fixture({createObjectURL:()=>url}),c=f.controller;c.setCatalogOpen(true);c.updateRow('a',ids[0]!,true,false);await finish(f,0);expect(c.snapshot().cachedCount).toBe(0);expect(f.revoked).toEqual([url]);expect(f.rows).toHaveLength(0);}
 });
});

import {CATALOG_THUMBNAIL_MANIFEST} from './catalogThumbnailManifest';
it('actual manifest is exactly two accepted source-image tuples; original TRE HOLD excluded',()=>{
 const entries=validateThumbnailManifest(CATALOG_THUMBNAIL_MANIFEST)!;
 expect([...entries.keys()]).toEqual(['storeexpress-61-830-18-1-white-smalltop-open-h1100','hoshizaki-hr120bt-handle683']);
 expect([...entries.values()].map(x=>x.bytes)).toEqual([9142,6706]);
 expect([...entries.values()].reduce((n,x)=>n+x.bytes,0)).toBe(15848);
 const tre={...CATALOG_THUMBNAIL_MANIFEST[0],presetId:'tanico-tre-wt150nb',nearSHA:'3e21cdca239a063934374af34548a76255cd2b9b78f5d02d0e74c90b1d24a8cd'};
 expect(validateThumbnailManifest([CATALOG_THUMBNAIL_MANIFEST[0],tre])).toBeNull();
 expect(validateThumbnailManifest([...CATALOG_THUMBNAIL_MANIFEST,tre])).toBeNull();
});
