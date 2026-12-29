import {describe,it,expect,vi} from 'vitest';
import {resolvePrivateArchiveAssetUrl,fetchPrivateArchiveBytes} from './archiveGeneratedPrivateLoaderV1';
const BASE='https://test.example/private/index.html',ASSET='./model.zip',URL='https://test.example/private/model.zip';
const response=(chunks:number[][],url=URL,headers:Record<string,string>={})=>{
 const body=new ReadableStream<Uint8Array>({start(c){for(const x of chunks)c.enqueue(Uint8Array.from(x));c.close();}});
 const r=new Response(body,{status:200,headers});Object.defineProperty(r,'url',{value:url});return r;
};
describe('private generated archive same-origin bounded retrieval',()=>{
 it('allow only resolved local same-origin HTTP zip source, no schemes/query/credentials/redirect origin',()=>{
  expect(resolvePrivateArchiveAssetUrl(ASSET,BASE)?.href).toBe(URL);
  for(const x of ['https://other.example/model.zip','http://test.example/model.zip','https://user:test@test.example/model.zip','file:///model.zip','data:application/zip;base64,x','./model.zip?q=1','./model.zip#x','./model.glb'])expect(resolvePrivateArchiveAssetUrl(x,BASE)).toBeNull();
  expect(resolvePrivateArchiveAssetUrl(ASSET,'file:///test/index.html')).toBeNull();
 });
 it('exact stream length and explicit same-origin/no redirects/signal parameters',async()=>{
  const signal=new AbortController().signal,f=vi.fn(async()=>response([[1,2],[3,4]],URL,{'content-length':'4'}));
  expect(await fetchPrivateArchiveBytes(ASSET,BASE,4,signal,f)).toEqual(Uint8Array.from([1,2,3,4]));
  expect(f).toHaveBeenCalledWith(URL,{method:'GET',mode:'same-origin',credentials:'same-origin',redirect:'error',cache:'no-store',signal});
 });
 it('short/overlong, wrong response URL, invalid declared length and abort fail closed',async()=>{
  const signal=new AbortController().signal;
  for(const r of [response([[1]]),response([[1,2,3,4,5]]),response([[1,2,3,4]],'https://other.example/model.zip'),response([[1,2,3,4]],URL,{'content-length':'5'})])await expect(fetchPrivateArchiveBytes(ASSET,BASE,4,signal,async()=>r)).rejects.toThrow();
  const cancelled=vi.fn(),open=new Response(new ReadableStream<Uint8Array>({cancel:cancelled}),{status:200,headers:{'content-length':'9'}});Object.defineProperty(open,'url',{value:URL});
  await expect(fetchPrivateArchiveBytes(ASSET,BASE,4,signal,async()=>open)).rejects.toThrow();expect(cancelled).toHaveBeenCalledTimes(1);
  const c=new AbortController();c.abort();const f=vi.fn(async()=>response([[1,2,3,4]]));await expect(fetchPrivateArchiveBytes(ASSET,BASE,4,c.signal,f)).rejects.toThrow();expect(f).not.toHaveBeenCalled();
  await expect(fetchPrivateArchiveBytes('https://other.example/model.zip',BASE,4,signal,f)).rejects.toThrow();expect(f).not.toHaveBeenCalled();
 });
});
