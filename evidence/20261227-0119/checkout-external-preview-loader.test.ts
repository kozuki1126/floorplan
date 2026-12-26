import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {CHECKOUT1675_PREVIEW,checkout1675PngHeader,checkout1675PreviewURL} from './checkout1675ReferencePreview';

describe('external optional 61-142-6-3 exact actual evidence',()=>{
 it('no file://, no external protocols, no userinfo, stable subpath',()=>{
  expect(checkout1675PreviewURL('file:///a/index.html')).toBeNull();
  expect(checkout1675PreviewURL('ftp://x/a/index.html')).toBeNull();
  expect(checkout1675PreviewURL('https://u:p@example.com/a/index.html')).toBeNull();
  expect(checkout1675PreviewURL('https://example.com/a/index.html?x=2#hash')).toBe('https://example.com/a/reference-previews/v1/'+CHECKOUT1675_PREVIEW.filename);
 });
 it('actual immutable public PNG exact hash and source header; reject malformed or resized',()=>{
  const bytes=new Uint8Array(readFileSync(new URL('../../public/reference-previews/v1/'+CHECKOUT1675_PREVIEW.filename,import.meta.url)));
  expect(bytes.length).toBe(21088);expect(createHash('sha256').update(bytes).digest('hex')).toBe(CHECKOUT1675_PREVIEW.sha256);
  expect(checkout1675PngHeader(bytes)).toBe(true);expect(checkout1675PngHeader(bytes.slice(0,-1))).toBe(false);
  const x=bytes.slice();x[19]=0;expect(checkout1675PngHeader(x)).toBe(false);
  x.set(bytes);x[0]=0;expect(checkout1675PngHeader(x)).toBe(false);
 });
});
