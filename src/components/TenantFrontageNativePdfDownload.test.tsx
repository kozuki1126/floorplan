import {describe,it,expect,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {Level,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {TenantFrontageNativePdfDownload} from './TenantFrontageNativePdfDownload';
import {TenantFrontageElevationDownload} from './TenantFrontageElevationDownload';
import {prepareTenantNativePdfAction,performTenantNativePdfAction} from '../lib/tenantFrontageNativePdfAction';
import {prepareTenantElevationDownload,type TenantElevationDownloadInput} from '../lib/tenantFrontageElevationDownload';
import {verifyTenantPdfFontPack} from '../lib/tenantFrontagePdfFontPack';
import {TENANT_PDF_FONT_PACK_PATH} from '../lib/tenantFrontagePdfFontCoverage';
import {readFileSync} from 'node:fs';
const level:Level={id:'ground',name:'1階',height:3.5,elevation:1.2345,locked:false};
const src={state:'reference',label:'合成参考'} as const;
const vertices=[{id:'a',x:0,y:0},{id:'b',x:8,y:0},{id:'c',x:8,y:12},{id:'d',x:0,y:12}];
const context:TenantContextV1={id:'qa-tenant',mode:'commercial-tenant',schemaVersion:1,coordinateUnit:'m',levelId:level.id,facilityName:'合成施設',unitName:'参考区画',evidence:src,vertices,edges:vertices.map((v,i)=>({id:'edge-'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===2?'mall-front':'unknown',owner:'tenant',evidence:src})),primaryFrontEdgeId:'edge-2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
const layout:TenantFrontageLayoutV1={id:'qa-front',tenantId:context.id,levelId:level.id,edgeId:'edge-2',schemaVersion:1,coordinateUnit:'mm',heightMm:2600,evidence:src,elements:[{id:'glass',kind:'panel',panelKind:'glass',evidence:src,rect:{startStationMm:0,endStationMm:2000.1,bottomFlMm:0,topFlMm:2600}},{id:'unknown',kind:'unknown',evidence:{state:'unknown'},rect:null}]};
const base:TenantElevationDownloadInput={context,levels:[level],activeLevelId:level.id,selectedEdgeId:'edge-2',layouts:[layout]};
const pack=()=>verifyTenantPdfFontPack(Uint8Array.from(readFileSync('public/'+TENANT_PDF_FONT_PACK_PATH)).buffer);
describe('native PDF explicit lazy action',()=>{
 it('coverage ready card uses no font/network on server render; unsupported name holds PDF only, SVG stays ready',()=>{
  const before=JSON.stringify(base),html=renderToStaticMarkup(<TenantFrontageElevationDownload {...base}/>);
  expect(html).toContain('data-output-state="ready"');expect(html).toContain('data-state="coverage-ready"');
  expect(html).toContain('A3概念PDFを保存（試作）');expect(html).toContain('PDF専用フォントは保存時だけ読み込みます');
  expect(html).not.toContain('AAEAAAA');expect(JSON.stringify(base)).toBe(before);
  const bad={...base,context:{...context,unitName:'未知😀'}};
  expect(prepareTenantNativePdfAction(bad)).toMatchObject({ok:false,issue:'font-glyph-hold'});
  expect(prepareTenantElevationDownload(bad).ok).toBe(true);
  const badHtml=renderToStaticMarkup(<TenantFrontageElevationDownload {...bad}/>);
  expect(badHtml).toContain('data-output-state="ready"');expect(badHtml).toContain('data-state="hold"');
  expect(badHtml).toMatch(/<button[^>]*disabled=""[^>]*>A3概念PDFを保存（試作）<\/button>/);
 });
 it('explicit fresh click fetches/loads engine exactly once, saves only verified native PDF, no mutation',async()=>{
  const before=JSON.stringify(base),loadFonts=vi.fn(pack),loadEngine=vi.fn(async()=>(await import('../lib/tenantFrontageElevationPdf')).buildTenantFrontageNativePdf),save=vi.fn<(blob:Blob,name:string)=>void>();
  const r=await performTenantNativePdfAction({getLive:()=>base,loadFonts,loadEngine,save});
  expect(r.ok).toBe(true);expect(loadFonts).toHaveBeenCalledTimes(1);expect(loadEngine).toHaveBeenCalledTimes(1);expect(save).toHaveBeenCalledTimes(1);
  const [blob,name]=save.mock.calls[0]!;expect(blob.type).toBe('application/pdf');expect(name).toContain('概念・施工承認未確認_native-text-preview.pdf');
  const pdf=new TextDecoder().decode(await blob.arrayBuffer());expect(pdf).toContain('/ToUnicode');expect(pdf).not.toContain('/Subtype /Image');
  expect(JSON.stringify(base)).toBe(before);
 });
 it('HOLD before any lazy loading; stale during font await and engine await never save old PDF',async()=>{
  const loadFonts=vi.fn(pack),loadEngine=vi.fn(async()=>(await import('../lib/tenantFrontageElevationPdf')).buildTenantFrontageNativePdf),save=vi.fn();
  const invalid={...base,selectedEdgeId:null};
  expect(await performTenantNativePdfAction({getLive:()=>invalid,loadFonts,loadEngine,save})).toMatchObject({ok:false,issue:'preflight-hold'});
  expect(loadFonts).not.toHaveBeenCalled();expect(loadEngine).not.toHaveBeenCalled();
  let live:TenantElevationDownloadInput=base;
  const fontChanging=vi.fn(async()=>{live=invalid;return pack();});
  expect(await performTenantNativePdfAction({getLive:()=>live,loadFonts:fontChanging,loadEngine,save})).toMatchObject({ok:false,issue:'selection-changed'});
  expect(loadEngine).not.toHaveBeenCalled();live=base;
  const engineChanging=vi.fn(async()=>{live=invalid;return (await import('../lib/tenantFrontageElevationPdf')).buildTenantFrontageNativePdf;});
  expect(await performTenantNativePdfAction({getLive:()=>live,loadFonts,loadEngine:engineChanging,save})).toMatchObject({ok:false,issue:'selection-changed'});
  expect(save).not.toHaveBeenCalled();
 });
 it('failed optional resource never loads renderer or triggers fallback; local-pack chooser is explicit',async()=>{
  const loadEngine=vi.fn(),save=vi.fn();
  expect(await performTenantNativePdfAction({getLive:()=>base,loadFonts:async()=>({ok:false,issue:'font-integrity-hold'}),loadEngine,save})).toMatchObject({ok:false,issue:'font-hold',reason:'font-integrity-hold'});
  expect(loadEngine).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();
  const html=renderToStaticMarkup(<TenantFrontageNativePdfDownload {...base}/>);
  expect(html).toContain('data-role="tenant-pdf-font-pack-input"');expect(html).toContain('オフライン用・任意');
  expect(html).toContain('aria-label="PDF専用フォントパックを選択"');
  expect(html).toContain('フォントパックを選択');
  const native=html.match(/<input[^>]+data-role="tenant-pdf-font-pack-input"[^>]*>/)?.[0];
  expect(native).toContain('type="file"');expect(native).not.toContain('tabindex="-1"');expect(native).not.toContain('hidden');
  const hold=renderToStaticMarkup(<TenantFrontageNativePdfDownload {...base} context={{...context,unitName:'未知😀'}}/>);
  expect(hold).toContain('role="status" class="tenant-native-pdf-hold-message"');
 });
});

it('compact native PDF card keeps all essential warnings and original accessible control names; resource detail is progressive',()=>{
 const before=JSON.stringify(base),html=renderToStaticMarkup(<TenantFrontageNativePdfDownload {...base}/>);
 // The existing button remains native and names/description are unchanged.
 const id=html.match(/<p id="([^"]+)">/)?.[1];expect(id).toBeTruthy();
 const paragraph=html.match(/<p id="[^"]+">([\s\S]*?)<\/p>/)?.[1]??'';
 expect(paragraph).toContain('A3概念PDF（ネイティブ文字・試作）');
 expect(paragraph).toContain('対応文字のみ・施工承認未確認。通常PDFとは別。');
 expect(paragraph).not.toContain('PDF専用フォントは保存時だけ読み込みます');
 expect(html).toContain('aria-describedby="'+id+'"');
 expect(html).toContain('>A3概念PDFを保存（試作）</button>');
 // Native closed details remains keyboard-operable; accessible name exact.
 expect(html).toContain('<details><summary aria-label="PDFフォントパック（オフライン用・任意）">フォント（オフライン）</summary>');
 const details=html.match(/<details>([\s\S]*?)<\/details>/)?.[1]??'';
 expect(details).toContain('PDF専用フォントは保存時だけ読み込みます。');
 expect(details).toContain('同じライセンス済み専用パックのみ利用できます。通常アプリの起動には不要です。');
 expect(details).toContain('aria-label="PDF専用フォントパックを選択"');
 expect(html).not.toContain('AAEAAAA');
 expect(JSON.stringify(base)).toBe(before);
 const held=renderToStaticMarkup(<TenantFrontageNativePdfDownload {...base} context={{...context,unitName:'未知😀'}}/>);
 expect(held).toContain('data-state="hold"');expect(held).toContain('PDF未対応文字：');
 expect(held).toMatch(/<button[^>]*disabled=""[^>]*>A3概念PDFを保存（試作）<\/button>/);
});
