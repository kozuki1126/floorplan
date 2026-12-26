import { describe, expect, it } from 'vitest';
import { decodeDocumentationMarkdown } from './decode-documentation-markdown.mjs';
const utf8 = (s) => Buffer.from(s, 'utf8');
describe('documentation Markdown binary and encoding admission', () => {
  it.each(['', '# 図面資料\n[根拠](./source.pdf#page=1)\n', '\ufeff# BOM\r\n', 'literal U+FFFD: \ufffd', 'PK text, not a ZIP'])('preserves valid UTF-8 exactly', (source) => {
    expect(decodeDocumentationMarkdown(utf8(source))).toBe(source);
  });
  it.each([[0x50,0x4b,0x03,0x04],[0x50,0x4b,0x05,0x06],[0x50,0x4b,0x07,0x08]].map(magic => ({ magic })))('rejects ZIP header $magic before text link scan', ({ magic }) => {
    expect(() => decodeDocumentationMarkdown(Buffer.from([...magic, 0x41]))).toThrow('ZIP content under a Markdown extension');
  });
  it('rejects NUL even when all other bytes are UTF-8', () => {
    expect(() => decodeDocumentationMarkdown(utf8('# evidence\0[link](./ok.md)'))).toThrow('NUL in Markdown source');
  });
  it.each([[0xff],[0xc3,0x28],[0xe3,0x81],[0xc0,0xaf]].map(bytes => ({ bytes })))('rejects malformed UTF-8 $bytes instead of replacement decoding', ({ bytes }) => {
    expect(() => decodeDocumentationMarkdown(Buffer.from(bytes))).toThrow('invalid UTF-8 Markdown source');
  });
});
