import {verifyFont} from './architecturalOpeningFontPack';
import {inspectOpeningMarkDiagnostic} from './architecturalOpeningMarkDiagnostic';
import {buildOpeningMarkDiagnosticPdf} from './architecturalOpeningMarkDiagnosticPdf';
import {OPENING_MARK_NATIVE_PROFILE,type OpeningMarkWorkerRequest,type OpeningMarkWorkerResult} from './architecturalOpeningMarkWorkerProtocol';
import {parseSvg} from './svgCanvasRenderer';
const scope=self as unknown as {onmessage:((e:MessageEvent<OpeningMarkWorkerRequest>)=>void)|null;postMessage:(data:OpeningMarkWorkerResult,transfer?:Transferable[])=>void};
let used=false;
scope.onmessage=async(e)=>{
 if(used)return;used=true;
 try{
  const r=e.data;
  if(!r||r.kind!=='opening-marks-native'||!r.document||!r.levelId||!(r.fontRaw instanceof ArrayBuffer)||typeof OffscreenCanvas==='undefined'||typeof CompressionStream==='undefined')throw Error('worker unavailable');
  const fonts=await verifyFont(r.fontRaw),s=inspectOpeningMarkDiagnostic(r.document,r.levelId);
  if(!s.ok)throw Error(s.reason);
  // Frozen writer repeats strict admission, actual font metrics, late-alpha
  // isolation and all changed-pixel checks. Compare complete source lineage.
  const pdf=await buildOpeningMarkDiagnosticPdf(r.document,r.levelId,fonts);
  const scale=Number(parseSvg(s.sourceSvg).attributes['data-scale-denominator']);
  if((scale!==50&&scale!==100)||pdf.profile!==OPENING_MARK_NATIVE_PROFILE||pdf.sourceSvg!==s.sourceSvg||pdf.rows.length!==s.admitted.rows.length||pdf.marks.length!==s.marks.length||pdf.marks.length!==pdf.rows.length||
   !pdf.rows.every((row,i)=>row.sourceText===s.admitted.rows[i]?.sourceText&&row.mark===s.admitted.rows[i]?.mark)||
   !pdf.marks.every((m,i)=>m.mark===s.marks[i]?.mark&&m.openingId===s.marks[i]?.openingId&&m.hostWallId===s.marks[i]?.hostWallId&&m.origin===s.marks[i]?.origin))throw Error('source identity HOLD');
  scope.postMessage({ok:true,profile:OPENING_MARK_NATIVE_PROFILE,projectId:s.admitted.observation.projectId,levelId:r.levelId,revision:s.admitted.observation.revision,rowCount:pdf.rows.length,markCount:pdf.marks.length,scale,fileId:pdf.id,buffer:pdf.buffer},[pdf.buffer]);
 }catch(e){scope.postMessage({ok:false,reason:String(e)});}
};
export {};
