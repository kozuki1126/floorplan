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
describe('three exact-source trial; synthetic fixture data only (prior two-flow tests retained)',()=>{
 it('empty pending manifest never enables thumbnail or network; exact 3 IDs and bytes required',()=>{
  expect(validateThumbnailManifest(null)).toBeNull();expect(validateThumbnailManifest([])).toBeNull();expect(validateThumbnailManifest(manifest())).not.toBeNull();expect(validateThumbnailManifest(manifest(THUMBNAIL_BYTE_LIMIT))).not.toBeNull();expect(validateThumbnailManifest(manifest(THUMBNAIL_BYTE_LIMIT+1))).toBeNull();
  for(const change of [{presetId:'unlisted'},{nearSHA:'b'.repeat(64)},{imageSHA:'bad'},{filename:'../x.webp'},{bytes:0},{mime:'image/png'},{width:127},{height:129}]){const m=manifest();expect(validateThumbnailManifest([{...m[0],...change},m[1],m[2]])).toBeNull();}
  const m=manifest();expect(validateThumbnailManifest([m[0],m[0],m[2]])).toBeNull();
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

import {CATALOG_THUMBNAIL_MANIFEST,TRE_THUMBNAIL_SOURCE_EVIDENCE} from './catalogThumbnailManifest';
it('actual three source-image tuples retain existing two exact fields, new TRE S1 only',()=>{
 const entries=validateThumbnailManifest(CATALOG_THUMBNAIL_MANIFEST)!;
 expect([...entries.keys()]).toEqual(['storeexpress-61-830-18-1-white-smalltop-open-h1100','hoshizaki-hr120bt-handle683','tanico-tre-wt150nb']);
 expect(CATALOG_THUMBNAIL_MANIFEST[0]).toEqual({presetId:'storeexpress-61-830-18-1-white-smalltop-open-h1100',nearSHA:'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2',imageSHA:'dc153f1457c8bda4ad8355d7a0252b2c3463447cd0d3f2f4f26eff027bccd26d',filename:'storeexpress-61-830-18-1-white-smalltop-open-h1100-aa53d4ee19006db6-dc153f1457c8bda4.webp',bytes:9142,mime:'image/webp',width:128,height:128});
 expect(CATALOG_THUMBNAIL_MANIFEST[1]).toEqual({presetId:'hoshizaki-hr120bt-handle683',nearSHA:'53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64',imageSHA:'2eff2cfd87e240d2d98c3a88b8171828636abd7990a58895658d9b8b855f9502',filename:'hoshizaki-hr120bt-handle683-53735430e5395689-2eff2cfd87e240d2.webp',bytes:6706,mime:'image/webp',width:128,height:128});
 const tre=CATALOG_THUMBNAIL_MANIFEST[2];
 expect(tre).toEqual({presetId:'tanico-tre-wt150nb',nearSHA:'3e21cdca239a063934374af34548a76255cd2b9b78f5d02d0e74c90b1d24a8cd',imageSHA:'891cfac040b2338c476ac6c6f2ec218649d890e227a987c9bb13ea6030543a67',filename:'tanico-tre-wt150nb-3e21cdca239a0639-891cfac040b2338c.webp',bytes:6054,mime:'image/webp',width:128,height:128});
 expect([...entries.values()].map(x=>x.bytes)).toEqual([9142,6706,6054]);
 expect([...entries.values()].reduce((n,x)=>n+x.bytes,0)).toBe(21902);
 expect(validateThumbnailManifest(CATALOG_THUMBNAIL_MANIFEST.slice(0,2))).toBeNull(); // exact new manifest cardinality; old runtime proof independent.
 expect(validateThumbnailManifest([...CATALOG_THUMBNAIL_MANIFEST,tre])).toBeNull();
 for(const change of [{presetId:'tanico-tre-wt180nb'},{nearSHA:'b'.repeat(64)},{imageSHA:'bad'},{filename:'../x.webp'},{bytes:0},{mime:'image/png'},{width:127},{height:129}])expect(validateThumbnailManifest([CATALOG_THUMBNAIL_MANIFEST[0],CATALOG_THUMBNAIL_MANIFEST[1],{...tre,...change}])).toBeNull();
 expect(THUMBNAIL_CACHE_LIMIT).toBe(72*1024);expect(THUMBNAIL_BYTE_LIMIT).toBe(24*1024);
 expect(TRE_THUMBNAIL_SOURCE_EVIDENCE.originalUniversalAlphaStatus).toBe('HOLD');
 expect(TRE_THUMBNAIL_SOURCE_EVIDENCE.originalUniversalAlphaPct).toBe(19.232177734375);
 expect(TRE_THUMBNAIL_SOURCE_EVIDENCE.originalUniversalAlphaPct).toBeLessThan(TRE_THUMBNAIL_SOURCE_EVIDENCE.originalUniversalAlphaMinimumPct);
 expect(TRE_THUMBNAIL_SOURCE_EVIDENCE.sourceConditionedCoreIoU).toBe(0.9978548444762245);
 expect(TRE_THUMBNAIL_SOURCE_EVIDENCE.sourceConditionedChecksPassed).toBe(15);
 expect(TRE_THUMBNAIL_SOURCE_EVIDENCE.sourceConditionedScope).toBe('silhouette-only');
 expect(TRE_THUMBNAIL_SOURCE_EVIDENCE.appearanceVerified).toBe(false);
 expect(TRE_THUMBNAIL_SOURCE_EVIDENCE.installationVerified).toBe(false);
});
it('three eligible IDs: focus first, one active, no more than three encoded residents or 72KiB',async()=>{
 const f=fixture({},manifest(THUMBNAIL_BYTE_LIMIT)),c=f.controller;c.setCatalogOpen(true);
 c.updateRow('white',ids[0]!,true,false);c.updateRow('cold',ids[1]!,true,false);c.updateRow('tre',ids[2]!,false,true);
 expect(f.requests).toHaveLength(1);expect(c.snapshot().inFlight).toBe(1);
 await finish(f,0);expect(f.requests[1]!.url).toContain(ids[2]!);await finish(f,1);expect(f.requests[2]!.url).toContain(ids[1]!);await finish(f,2);
 expect(f.stats().max).toBe(1);expect(c.snapshot().cachedCount).toBe(3);expect(c.snapshot().cachedBytes).toBe(72*1024);expect(c.snapshot().inFlight).toBe(0);
 expect(f.rows.filter(x=>x.state.kind==='ready')).toHaveLength(3);
 c.dispose();expect(c.snapshot().cachedCount).toBe(0);expect(c.snapshot().cachedBytes).toBe(0);expect(f.revoked).toEqual(f.created);
});
it('wrong TRE SHA stays fallback and does not cancel or alter existing two accepted rows',async()=>{
 const raw=manifest();raw[2]!.bytes=34;
 const f=fixture({sha256Hex:async bytes=>bytes.byteLength===34?'b'.repeat(64):H},raw),c=f.controller;
 c.setCatalogOpen(true);c.updateRow('checkout',ids[0]!,true,true);await finish(f,0);
 const first=f.rows[0]!.state;expect(first).toMatchObject({kind:'ready',presetId:ids[0]});
 c.updateRow('tre',ids[2]!,true,false);await finish(f,1);
 expect(f.created).toHaveLength(1);expect(c.snapshot().failedCount).toBe(1);expect(f.rows).toHaveLength(1);expect(f.rows[0]!.state).toEqual(first);
 c.updateRow('hr',ids[1]!,false,true);await finish(f,2);
 expect(f.rows.map(x=>x.key)).toEqual(['checkout','hr']);expect(c.snapshot().cachedCount).toBe(2);expect(f.stats().max).toBe(1);
 c.updateRow('tre',ids[2]!,true,true);expect(f.requests).toHaveLength(3); // no same-epoch retry
 c.setCatalogOpen(false);expect(f.revoked).toEqual(f.created);
});
it('unknown width variant stays text-only even with a valid TRE Near digest',()=>{
 const f=fixture(),c=f.controller;c.setCatalogOpen(true);
 c.updateRow('other','tanico-tre-wt180nb',true,true);expect(f.requests).toHaveLength(0);expect(c.snapshot().eligibleRows).toBe(0);
});
