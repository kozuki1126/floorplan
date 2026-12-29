import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {loadA3NativeVectorFontV1} from './a3NativeVectorFontLoaderV1';
const raw=new Uint8Array(readFileSync('src/lib/a3NativeVectorFontPackV1.json'));
describe('explicit verified same-origin native continuation font loader',()=>{
 it('reads only exact local companion bytes at explicitly supplied origin',async()=>{
  const fetcher=vi.fn(async()=>new Response(raw,{headers:{'content-length':String(raw.length)}}));
  const v=await loadA3NativeVectorFontV1('https://example.test/app/','https://example.test/app/',new AbortController().signal,fetcher);
  expect(new Uint8Array(v)).toEqual(raw);expect(fetcher).toHaveBeenCalledTimes(1);expect(fetcher.mock.calls[0]).toBeDefined();
 });
 it('foreign origin, abort, oversized or same-size changed font fail closed',async()=>{
  const f=vi.fn(async()=>new Response(raw));await expect(loadA3NativeVectorFontV1('https://example.test/','https://other.test/',new AbortController().signal,f)).rejects.toThrow('font-origin-hold');expect(f).not.toHaveBeenCalled();
  const abort=new AbortController();abort.abort();await expect(loadA3NativeVectorFontV1('https://example.test/','https://example.test/',abort.signal,f)).rejects.toThrow('font-origin-hold');
  const bad=raw.slice();bad[0]^=1;
  await expect(loadA3NativeVectorFontV1('https://example.test/','https://example.test/',new AbortController().signal,async()=>new Response(bad))).rejects.toThrow('font-digest-or-cancel-hold');
  await expect(loadA3NativeVectorFontV1('https://example.test/','https://example.test/',new AbortController().signal,async()=>new Response(new Uint8Array(raw.length+1)))).rejects.toThrow('font-size');
 });
});
