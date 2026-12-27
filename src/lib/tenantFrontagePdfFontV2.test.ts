import {it,expect,beforeAll,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {verifyTenantPdfFontPack,loadHostedTenantPdfFontPack,loadSelectedTenantPdfFontPack,type VerifiedTenantPdfFontPack} from './tenantFrontagePdfFontPack';
import {TENANT_PDF_FONT_PACK_V2_PATH} from './tenantFrontagePdfFontCoverageV2';
import {prepareTenantNativePdfAction,performTenantNativePdfAction} from './tenantFrontageNativePdfAction';
import {TENANT_PDF_FONT_PACK_PATH} from './tenantFrontagePdfFontCoverage';
import type {Level,TenantContextV1,TenantFrontageLayoutV1} from '../types';
import {buildTenantFrontageNativePdf} from './tenantFrontageElevationPdf';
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

const raw2=()=>Uint8Array.from(readFileSync('public/'+TENANT_PDF_FONT_PACK_V2_PATH)).buffer;
it('bounded V2 is selected only where five explicitly added characters are present; unsupported stays HOLD',async()=>{
 expect(prepareTenantNativePdfAction(input)).toMatchObject({ok:true,fontVersion:'v1'});
 const c=context();c.facilityName='架空駅';c.unitName='工事権利';const v2={...input,context:c};
 expect(prepareTenantNativePdfAction(v2)).toMatchObject({ok:true,fontVersion:'v2'});
 expect(prepareTenantNativePdfAction({...v2,context:{...c,unitName:'😀'}})).toMatchObject({ok:false,issue:'font-glyph-hold',missing:['😀']});
 const held=buildTenantFrontageNativePdf(v2,fonts);expect(held).toMatchObject({ok:false,issue:'font-glyph-hold'});
 const p=await verifyTenantPdfFontPack(raw2());if(!p.ok)throw Error(p.issue);
 expect(p.fonts.version).toBe('v2');
 const result=buildTenantFrontageNativePdf(v2,p.fonts);if(!result.ok)throw Error(JSON.stringify(result));
 expect(result.imageOps).toBe(0);expect(result.scale).toBe(50);
 const repeat=buildTenantFrontageNativePdf(v2,p.fonts);if(!repeat.ok)throw Error(repeat.issue);expect(bytes(result.buffer)).toEqual(bytes(repeat.buffer));
 const load=vi.fn(async()=>({ok:true as const,fonts})),engine=vi.fn(async()=>buildTenantFrontageNativePdf),save=vi.fn();
 expect(await performTenantNativePdfAction({getLive:()=>v2,loadFonts:load,loadEngine:engine,save})).toMatchObject({ok:false,issue:'font-hold',reason:'font-integrity-hold'});expect(load).toHaveBeenCalledExactlyOnceWith('v2');expect(engine).not.toHaveBeenCalled();expect(save).not.toHaveBeenCalled();
});
it('V2 hosted explicit same-origin and local chosen exact bytes; corruption rejected',async()=>{
 const fetcher=vi.fn(async()=>new Response(raw2()));
 const r=await loadHostedTenantPdfFontPack('https://example.invalid/','https://example.invalid/',undefined,fetcher,'v2');expect(r.ok&&r.fonts.version).toBe('v2');
 expect(fetcher).toHaveBeenCalledExactlyOnceWith('https://example.invalid/'+TENANT_PDF_FONT_PACK_V2_PATH,{credentials:'same-origin',cache:'no-cache',redirect:'error',signal:undefined});
 const raw=raw2();expect((await loadSelectedTenantPdfFontPack({size:raw.byteLength,arrayBuffer:async()=>raw})).ok).toBe(true);
 new Uint8Array(raw)[30]^=1;expect(await verifyTenantPdfFontPack(raw)).toMatchObject({ok:false,issue:'font-integrity-hold'});
});
