import {describe,it,expect,beforeAll} from 'vitest';
import {readFileSync} from 'node:fs';
import {verifyTenantPdfFontPack,type VerifiedTenantPdfFontPack} from './tenantFrontagePdfFontPack';
import {TENANT_PDF_FONT_PACK_PATH} from './tenantFrontagePdfFontCoverage';
import type {Level,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {buildTenantFrontageNativePdf} from './tenantFrontageElevationPdf';
import {buildTenantFrontageElevationSvg} from './tenantFrontageElevationSvg';
import type {TenantElevationDownloadInput} from './tenantFrontageElevationDownload';
const level:Level={id:'ground',name:'1階',height:3.5,elevation:1.2345,locked:false};
const source={state:'reference',label:'合成参考資料（承認なし）',documentRef:'図面 A & B',recordedOn:'2026-12-25'} as const;
const context=(w=8):TenantContextV1=>{
 const vertices=[{id:'a',x:0,y:0},{id:'b',x:w,y:0},{id:'c',x:w,y:12},{id:'d',x:0,y:12}];
 return {id:'qa-tenant',mode:'commercial-tenant',schemaVersion:1,coordinateUnit:'m',levelId:level.id,facilityName:'合成施設',unitName:'参考区画',evidence:source,vertices,edges:vertices.map((v,i)=>({id:'edge-'+i,startVertexId:v.id,endVertexId:vertices[(i+1)%4].id,role:i===2?'mall-front':'unknown',owner:'tenant',evidence:source})),primaryFrontEdgeId:'edge-2',commonAreas:[],fixedReferences:[],heightLimits:[],utilityHandoffs:[]};
};
const layout:TenantFrontageLayoutV1={id:'qa-front',tenantId:'qa-tenant',levelId:level.id,edgeId:'edge-2',schemaVersion:1,coordinateUnit:'mm',heightMm:2600,evidence:source,elements:[
{id:'glass',kind:'panel',panelKind:'glass',evidence:source,rect:{startStationMm:0,endStationMm:2000.1,bottomFlMm:0,topFlMm:2600}},
{id:'opening',kind:'entrance',evidence:source,rect:{startStationMm:2000.1,endStationMm:3600.1,bottomFlMm:0,topFlMm:2100}},
{id:'above',kind:'panel',panelKind:'opaque',evidence:source,rect:{startStationMm:2000.1,endStationMm:3600.1,bottomFlMm:2100,topFlMm:2600}},
{id:'right',kind:'panel',panelKind:'opaque',evidence:source,rect:{startStationMm:3600.1,endStationMm:8000,bottomFlMm:0,topFlMm:2600}},
{id:'sign',kind:'sign',evidence:source,rect:{startStationMm:2000.1,endStationMm:3600.1,bottomFlMm:2200,topFlMm:2490}},
{id:'shutter',kind:'security-shutter',entranceId:'opening',pose:'closed-reference',evidence:source,rect:{startStationMm:2000.1,endStationMm:3600.1,bottomFlMm:0,topFlMm:2100}},
{id:'unknown',kind:'unknown',evidence:{state:'unknown'},rect:null},
]};
const input:TenantElevationDownloadInput={context:context(),levels:[level],activeLevelId:'ground',selectedEdgeId:'edge-2',layouts:[layout]};
const bytes=(b:ArrayBuffer)=>new Uint8Array(b);
let fonts:VerifiedTenantPdfFontPack;
beforeAll(async()=>{const raw=Uint8Array.from(readFileSync('public/'+TENANT_PDF_FONT_PACK_PATH)).buffer;const result=await verifyTenantPdfFontPack(raw);if(!result.ok)throw Error(result.issue);fonts=result.fonts;});
describe('separate native tenant PDF with bounded CJK proof',()=>{
 it('1:50 exact SVG-derived vectors and embedded searchable text operators, no raster or source mutation',()=>{
  const before=JSON.stringify(input),r=buildTenantFrontageNativePdf(input,fonts);if(!r.ok)throw Error(JSON.stringify(r));
  expect(r.scale).toBe(50);expect(r.filename).toContain('概念・施工承認未確認');expect(r.filename).toContain('_native-text-preview.pdf');
  expect(r.vectorOps).toBeGreaterThan(20);expect(r.textOps).toBeGreaterThan(40);expect(r.imageOps).toBe(0);
  const raw=new TextDecoder().decode(r.buffer);
  expect(raw).toContain('%PDF-');expect(raw).toContain('/FontFile2');expect(raw).toContain('/ToUnicode');expect(raw).not.toContain('/Subtype /Image');
  expect(JSON.stringify(input)).toBe(before);
  const repeat=buildTenantFrontageNativePdf(input,fonts);if(!repeat.ok)throw Error(JSON.stringify(repeat));
  expect(bytes(r.buffer)).toEqual(bytes(repeat.buffer));
 });
 it('separate 1:20 physical page when 4m by 2600 reference fits; no scaling to fit font',()=>{
  const c=context(4),l={...layout,elements:[{id:'panel',kind:'panel' as const,panelKind:'opaque' as const,evidence:source,rect:{startStationMm:0,endStationMm:4000,bottomFlMm:0,topFlMm:2600}}]};
  const r=buildTenantFrontageNativePdf({...input,context:c,layouts:[l]},fonts);
  if(!r.ok)throw Error(JSON.stringify(r));
  expect(r.scale).toBe(20);expect(r.imageOps).toBe(0);
 });
 it('unselected, unknown owner or unknown height reject with no PDF bytes',()=>{
  const c=context();c.edges[2]!.owner='unknown';
  for(const delta of [{selectedEdgeId:null},{context:c},{layouts:[{...layout,heightMm:null}]}]){
   const r=buildTenantFrontageNativePdf({...input,...delta},fonts);expect(r).toMatchObject({ok:false,issue:'selected-layout-hold'});expect('buffer'in r).toBe(false);
  }
 });
 it('unsupported arbitrary glyph fails closed without broken text/raster or modifying the SVG route',()=>{
  const c=context();c.unitName='未対応😀髙';
  const r=buildTenantFrontageNativePdf({...input,context:c},fonts);expect(r).toMatchObject({ok:false,issue:'font-glyph-hold'});expect('buffer'in r).toBe(false);
 });
});

it('print witness uses existing supported native font and line dialect at both physical scales',()=>{
 for(const [w,scale] of [[4,20],[8,50]] as const){
  const c=context(w),one={...layout,elements:[{id:'panel',kind:'panel' as const,panelKind:'opaque' as const,evidence:source,rect:{startStationMm:0,endStationMm:w*1000,bottomFlMm:0,topFlMm:2600}}]};
  const sourceSvg=buildTenantFrontageElevationSvg(c,[level],[one],'edge-2');if(!sourceSvg.ok)throw Error(sourceSvg.issue);
  const expectTexts=[...sourceSvg.svg.matchAll(/<text\b/g)].length;
  const r=buildTenantFrontageNativePdf({...input,context:c,layouts:[one]},fonts);if(!r.ok)throw Error(JSON.stringify(r));
  expect(r.scale).toBe(scale);expect(r.textOps).toBe(expectTexts);expect(r.imageOps).toBe(0);
  expect(sourceSvg.svg).toContain('data-model-length-mm="'+(scale*50)+'"');
  expect(new TextDecoder().decode(r.buffer)).toContain('/ToUnicode');
 }
});

it('native PDF accepts the supplemental exact FL chain without new glyphs, image operators or source edits',()=>{
 const before=JSON.stringify(input);
 const svg=buildTenantFrontageElevationSvg(input.context,input.levels,input.layouts,'edge-2');if(!svg.ok)throw Error(svg.issue);
 expect(svg.svg).toContain('data-role="fl-level-chain"');
 expect(svg.svg.match(/data-role="fl-level-witness"/g)).toHaveLength(5);
 expect(svg.svg).toContain('>FL2490</text>');
 const r=buildTenantFrontageNativePdf(input,fonts);if(!r.ok)throw Error(JSON.stringify(r));
 expect(r.scale).toBe(50);expect(r.imageOps).toBe(0);expect(JSON.stringify(input)).toBe(before);
 const raw=new TextDecoder().decode(r.buffer);expect(raw).toContain('/FontFile2');expect(raw).toContain('/ToUnicode');expect(raw).not.toContain('/Subtype /Image');
});
