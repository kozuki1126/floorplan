import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {OPENING_FONT_PACK_BYTES} from './architecturalOpeningFontIntegrity';
import {loadSelectedOpeningFont,loadHostedOpeningFont,ARCHITECTURAL_OPENING_FONT_PACK_PATH} from './architecturalOpeningFontLoader';
const pack=()=>Uint8Array.from(readFileSync(new URL('../../public/'+ARCHITECTURAL_OPENING_FONT_PACK_PATH,import.meta.url))).buffer;
describe('bounded separate opening font',()=>{
 it('explicit same-origin pack exact and no redirect',async()=>{
  const raw=pack(),f=vi.fn(async()=>new Response(raw,{headers:{'content-length':String(raw.byteLength)}}));
  expect((await loadHostedOpeningFont('https://example.test/app/index.html','https://example.test/app/',new AbortController().signal,f)).byteLength).toBe(OPENING_FONT_PACK_BYTES);
  expect(f).toHaveBeenCalledWith('https://example.test/app/'+ARCHITECTURAL_OPENING_FONT_PACK_PATH,expect.objectContaining({redirect:'error',credentials:'same-origin'}));
  await expect(loadHostedOpeningFont('https://example.test/','https://other.test/',new AbortController().signal,f)).rejects.toThrow();expect(f).toHaveBeenCalledTimes(1);
  await expect(loadHostedOpeningFont('file:///tmp/index.html','file:///tmp/',new AbortController().signal,f)).rejects.toThrow();expect(f).toHaveBeenCalledTimes(1);
 });
 it('offline exact, same-size tampered, oversized, aborted reject before output',async()=>{
  const raw=pack(),ctl=new AbortController();
  expect((await loadSelectedOpeningFont({size:raw.byteLength,arrayBuffer:async()=>raw},ctl.signal)).byteLength).toBe(OPENING_FONT_PACK_BYTES);
  const tampered=raw.slice(0);new Uint8Array(tampered)[10]^=1;
  await expect(loadSelectedOpeningFont({size:tampered.byteLength,arrayBuffer:async()=>tampered},ctl.signal)).rejects.toThrow();
  const f=vi.fn(async()=>raw);await expect(loadSelectedOpeningFont({size:raw.byteLength+1,arrayBuffer:f},ctl.signal)).rejects.toThrow();expect(f).not.toHaveBeenCalled();
  ctl.abort();await expect(loadSelectedOpeningFont({size:raw.byteLength,arrayBuffer:f},ctl.signal)).rejects.toThrow();expect(f).not.toHaveBeenCalled();
 });
});
