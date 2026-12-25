import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {TENANT_PDF_FONT_PACK_BYTES,TENANT_PDF_FONT_PACK_PATH} from './tenantFrontagePdfFontCoverage';
import {verifyTenantPdfFontPack,isVerifiedTenantPdfFontPack,loadSelectedTenantPdfFontPack,loadHostedTenantPdfFontPack} from './tenantFrontagePdfFontPack';
const raw=()=>Uint8Array.from(readFileSync('public/'+TENANT_PDF_FONT_PACK_PATH)).buffer;
describe('explicit optional licensed PDF font package',()=>{
 it('exact byte digest + licensed schema returns nonserializable verified brand; wrong pack never admitted',async()=>{
  const bytes=raw();expect(bytes.byteLength).toBe(TENANT_PDF_FONT_PACK_BYTES);
  const r=await verifyTenantPdfFontPack(bytes);if(!r.ok)throw Error(r.issue);
  expect(isVerifiedTenantPdfFontPack(r.fonts)).toBe(true);
  expect(isVerifiedTenantPdfFontPack({regularBase64:r.fonts.regularBase64,boldBase64:r.fonts.boldBase64})).toBe(false);
  new Uint8Array(bytes)[30]^=1;
  expect(await verifyTenantPdfFontPack(bytes)).toMatchObject({ok:false,issue:'font-integrity-hold'});
  expect(await verifyTenantPdfFontPack(new ArrayBuffer(2))).toMatchObject({ok:false,issue:'font-integrity-hold'});
 });
 it('explicit selected local file only; reject wrong size before any read',async()=>{
  const read=vi.fn(async()=>raw());
  expect(await loadSelectedTenantPdfFontPack({size:1,arrayBuffer:read})).toMatchObject({ok:false,issue:'font-integrity-hold'});expect(read).not.toHaveBeenCalled();
  const r=await loadSelectedTenantPdfFontPack({size:TENANT_PDF_FONT_PACK_BYTES,arrayBuffer:read});expect(r.ok).toBe(true);expect(read).toHaveBeenCalledTimes(1);
 });
 it('hosted explicit same-origin read, supports gzip content-length, rejects file or foreign base without fetch',async()=>{
  const fetcher=vi.fn(async()=>new Response(raw(),{headers:{'content-length':'1000','content-encoding':'gzip'}}));
  expect(await loadHostedTenantPdfFontPack('file:///index.html','file:///index.html',undefined,fetcher)).toMatchObject({ok:false,issue:'font-origin-hold'});
  expect(await loadHostedTenantPdfFontPack('https://example.invalid/app/','https://another.invalid/',undefined,fetcher)).toMatchObject({ok:false,issue:'font-origin-hold'});
  expect(fetcher).not.toHaveBeenCalled();
  const r=await loadHostedTenantPdfFontPack('https://example.invalid/app/index.html','https://example.invalid/app/index.html',undefined,fetcher);
  expect(r.ok).toBe(true);expect(fetcher).toHaveBeenCalledExactlyOnceWith('https://example.invalid/app/'+TENANT_PDF_FONT_PACK_PATH,{credentials:'same-origin',cache:'no-cache',redirect:'error',signal:undefined});
 });
 it('oversized or corrupted hosted response fails closed and returns no font bytes',async()=>{
  const large=vi.fn(async()=>new Response(new Uint8Array(TENANT_PDF_FONT_PACK_BYTES+1)));
  expect(await loadHostedTenantPdfFontPack('https://example.invalid/','https://example.invalid/',undefined,large)).toMatchObject({ok:false,issue:'font-integrity-hold'});
  const bad=raw();new Uint8Array(bad)[20]^=1;
  expect(await loadHostedTenantPdfFontPack('https://example.invalid/','https://example.invalid/',undefined,vi.fn(async()=>new Response(bad)))).toMatchObject({ok:false,issue:'font-integrity-hold'});
 });
});
