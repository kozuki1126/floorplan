import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {prepareTenantElevationDownload,type TenantElevationDownloadInput,type TenantElevationDownloadResult} from './tenantFrontageElevationDownload';
import {TENANT_PDF_JP_CODEPOINTS} from './tenantFrontagePdfFontCoverage';
import {TENANT_PDF_JP_ADDED_CODEPOINTS} from './tenantFrontagePdfFontCoverageV2';
import type {TenantPdfFontPackResult,VerifiedTenantPdfFontPack,TenantPdfFontVersion} from './tenantFrontagePdfFontPack';
import type {TenantNativePdfResult} from './tenantFrontageElevationPdf';

type Ready={ok:true;svg:string;filename:string;edgeId:string;scale:20|50;omittedUnknownCount:number;fontVersion:TenantPdfFontVersion};
type Held={ok:false;issue:'selected-layout-hold'|'font-glyph-hold'|'svg-hold';reason:string;missing?:readonly string[]};
export type TenantNativePdfPreflight=Ready|Held;
const covered=new Set<number>(TENANT_PDF_JP_CODEPOINTS);
const added=new Set<number>(TENANT_PDF_JP_ADDED_CODEPOINTS);
/** Pure lightweight coverage preflight. No font data, network, PDF object,
 * browser storage, or document mutation. P2b SVG remains the only source. */
export function prepareTenantNativePdfAction(input:TenantElevationDownloadInput):TenantNativePdfPreflight{
 return inspectPreparedTenantNativePdf(prepareTenantElevationDownload(input));
}
/** Reuse the parent SVG card's already validated result for display only.
 * The explicit action independently reconstructs and rechecks live input. */
export function inspectPreparedTenantNativePdf(r:TenantElevationDownloadResult):TenantNativePdfPreflight{
 if(!r.ok)return {ok:false,issue:'selected-layout-hold',reason:r.reason??r.issue};
 try{
  const root=parseSvg(r.svg);const missing=new Set<string>();let fontVersion:TenantPdfFontVersion='v1';
  function walk(n:SvgNode){
   if(n.name==='text')for(const child of n.children)for(const c of child.text)if(!covered.has(c.codePointAt(0)!)){if(added.has(c.codePointAt(0)!))fontVersion='v2';else missing.add(c);}
   n.children.forEach(walk);
  }
  walk(root);
  if(missing.size)return {ok:false,issue:'font-glyph-hold',reason:'uncovered-font-codepoint',missing:[...missing]};
  return {ok:true,svg:r.svg,filename:r.filename,edgeId:r.edgeId,scale:r.scale,omittedUnknownCount:r.omittedUnknownCount,fontVersion};
 }catch{return {ok:false,issue:'svg-hold',reason:'generated-svg-unavailable'};}
}
type ExportResult={ok:true;filename:string}|{ok:false;issue:'preflight-hold'|'font-hold'|'selection-changed'|'native-pdf-hold'|'save-hold';reason:string};
type Dependencies={
 getLive:()=>TenantElevationDownloadInput|null;
 loadFonts:(version:TenantPdfFontVersion)=>Promise<TenantPdfFontPackResult>;
 loadEngine:()=>Promise<(input:TenantElevationDownloadInput,fonts:VerifiedTenantPdfFontPack)=>TenantNativePdfResult>;
 save:(blob:Blob,filename:string)=>void;
};
/** Single explicit click. Re-check identity after each await; neither the
 * previously prepared SVG nor an old selected edge may be saved after changes.
 * Verified font bytes are ephemeral to this action, and no fallback output. */
export async function performTenantNativePdfAction(deps:Dependencies):Promise<ExportResult>{
 const initial=deps.getLive();if(!initial)return {ok:false,issue:'preflight-hold',reason:'no-current-selection'};
 const current=prepareTenantNativePdfAction(initial);
 if(!current.ok)return {ok:false,issue:'preflight-hold',reason:current.issue};
 const recheck=()=>{
  const input=deps.getLive();if(!input)return null;
  const next=prepareTenantNativePdfAction(input);
  return next.ok&&next.svg===current.svg&&next.filename===current.filename?input:null;
 };
 let loaded:TenantPdfFontPackResult;
 try{loaded=await deps.loadFonts(current.fontVersion);}catch{return {ok:false,issue:'font-hold',reason:'font-unavailable'};}
 if(!recheck())return {ok:false,issue:'selection-changed',reason:'selection-changed'};
 if(!loaded.ok)return {ok:false,issue:'font-hold',reason:loaded.issue};
 if(loaded.fonts.version!==current.fontVersion)return {ok:false,issue:'font-hold',reason:'font-integrity-hold'};
 let render:Awaited<ReturnType<Dependencies['loadEngine']>>;
 try{render=await deps.loadEngine();}catch{return {ok:false,issue:'native-pdf-hold',reason:'native-engine-unavailable'};}
 const live=recheck();if(!live)return {ok:false,issue:'selection-changed',reason:'selection-changed'};
 try{
  const result=render(live,loaded.fonts);
  if(!result.ok)return {ok:false,issue:'native-pdf-hold',reason:result.issue+':'+result.reason};
  if(result.scale!==current.scale||result.filename!==current.filename.replace(/\.svg$/,'_native-text-preview.pdf')||result.imageOps!==0)return {ok:false,issue:'native-pdf-hold',reason:'native-contract-mismatch'};
  if(!recheck())return {ok:false,issue:'selection-changed',reason:'selection-changed'};
  try{deps.save(new Blob([result.buffer],{type:'application/pdf'}),result.filename);}catch{return {ok:false,issue:'save-hold',reason:'download-failed'};}
  return {ok:true,filename:result.filename};
 }catch{return {ok:false,issue:'native-pdf-hold',reason:'native-generation-failed'};}
}
