import JSZip from 'jszip';
import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {prepareHibikiLinkedPrimaryReferenceZipV4,HIBIKI_LINKED_PRIMARY_V4_PINS as oldPin} from './hibikiLinkedPrimaryReferenceV4';
import type {HibikiLinkedPrimaryEvidenceV3,HibikiLinkedPrimaryRendererV3} from './hibikiLinkedPrimaryReferenceV3';
import {buildA3ContinuationNativeVectorPdfV1} from './a3ContinuationVectorReferenceV1';
import {A3_NATIVE_VECTOR_FONT_SPEC_V1 as FONT} from './a3NativeVectorFontSpecV1';
export const HIBIKI_V4_NATIVE_CONTINUATION_PDF_PACKAGE_V1_PINS=Object.freeze({archiveSHA256:'a82789ed5a067ea51e4aa25588fcbeda0324084e5a928cf96065ed2bc41a26d8',archiveBytes:346090,filename:'FP-01-平面図SVG・続き表PDF付き-参考.zip',fontSHA256:FONT.sha256,scopeReceiptSHA256:'4cf05c165a9eb9feb9dddd5647cce8973774ce77db51963a4a5e50b005f31554',licenseSHA256:'21ab11429ef1a3d58653fced1cf687ad2837935cb4fd644e77126c27e33142fa'});
const g=HIBIKI_V4_NATIVE_CONTINUATION_PDF_PACKAGE_V1_PINS;
export const HIBIKI_V4_NATIVE_CONTINUATION_MEMBER_PINS_V1=[
 ['README.txt',656,'b2f06128bc2d465fce1f9770b9783c6f28c2d3114aa3d553f29671e5f2cfffa0','23ca6582'],
 ['manifest.json',57045,'d1f282e83e5f5a887960224536f1c1c786566e74ac248a689cff11f4680f3655','4aae3a3e'],
 ['sheets/FP-01.svg',136508,'0aa105ca44df405358f8ae1cad49d06c0f9fe1eb98e3b1ac2a69841b8b76ac0d','4e5f5b86'],
 ['sheets/FP-01-Z01.svg',19475,'aca0260bed132c5a6fe2f69225d48d21e11d954ad2720f3db13c39c3cc8cbd1b','cf6c3d11'],
 ['sheets/FP-01-O01.svg',27925,'e1792003961a17f2ff1d3ed233d840325ccb3b5bc3cba8d413180bc08ac0b27f','f9de06e5'],
 ['sheets/FP-01-Z01_A3-native-vector-reference.pdf',46648,'22a3727e97646e9239739d836695f5e4f46dfe162812104cfdc65ff4eb0f8b2b','09065cf4'],
 ['sheets/FP-01-O01_A3-native-vector-reference.pdf',52577,'91404dc57c4fa41d904cb2f9c7108536f66fc8d2c2d32573f26f0a486608f35a','35895cb1'],
 ['FONT-LICENSE.txt',4248,g.licenseSHA256,'731d665d']
]as const;
const bytes=(s:string)=>new TextEncoder().encode(s);
const sha=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b).buffer)),n=>n.toString(16).padStart(2,'0')).join('');
const crc32=(b:Uint8Array)=>{let c=0xffffffff;for(const x of b){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return ((c^0xffffffff)>>>0).toString(16).padStart(8,'0');};
const exact=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const same=(a:ReturnType<typeof captureCanonicalDocument>,b:ReturnType<typeof captureCanonicalDocument>)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
const fail=(issue:string)=>({ok:false as const,issue,referencePageSetComplete:false as const,primaryReferenceRendered:false as const,primaryNativePdf:false as const,drawingSetComplete:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const});
export async function prepareHibikiV4NativeContinuationPdfPackageV1(document:FloorplanDocument,evidence:HibikiLinkedPrimaryEvidenceV3,fontBytes:ArrayBuffer,enabled=false,renderer?:HibikiLinkedPrimaryRendererV3){
 if(enabled!==true)return fail('private-disabled');if(!renderer)return fail('private-renderer-unconfirmed');
 try{
  const before=captureCanonicalDocument(document);if(!before||await recoverySha(before.canonicalText)!==oldPin.source)return fail('source-unconfirmed');
  const current=()=>same(before,captureCanonicalDocument(document));
  if(fontBytes.byteLength!==FONT.bytes||await sha(new Uint8Array(fontBytes))!==FONT.sha256||!current())return fail('font-integrity-hold');
  const font=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(fontBytes));if(font.license!=='SIL OFL-1.1'||typeof font.licenseText!=='string'||await recoverySha(font.licenseText)!==g.licenseSHA256)return fail('font-license-hold');
  const old=await prepareHibikiLinkedPrimaryReferenceZipV4(document,evidence,true,renderer);
  if(!old.ok||!current()||old.archiveSha256!==oldPin.newArchive||await sha(old.archive)!==oldPin.newArchive||old.archive.length!==oldPin.archiveBytes||!old.referencePageSetComplete||!old.primaryReferenceRendered||old.drawingSetComplete||old.publicExport||old.jisCertification||old.physicalAdmission)return fail('historical-v4-hold');
  const m=old.manifest;if(await recoverySha(JSON.stringify(m,null,2)+'\n')!==oldPin.newManifest||m.sourceRowCount!==16||m.primary.sha256!==oldPin.newPrimary||m.primary.scale!=='1:100'||m.continuation.length!==2)return fail('historical-v4-lineage-hold');
  const pdfs=[] as Array<{path:string;data:Uint8Array}>;
  const refs=[] as Array<{sheet:string;filename:string;sourceSvgSHA256:string;pdfSHA256:string;pdfBytes:number;paperMm:number[];scale:'NTS';rowIds:string[];nativeShapeOps:number;nativeTextOps:number;imageOps:0;embeddedFontCount:2;independentScopeReceiptSHA256:string}>;
  for(const sheet of ['FP-01-Z01','FP-01-O01']as const){
   const source=old.continuationSvgs.find(p=>p.filename===sheet+'.svg');const meta=m.continuation.find(p=>p.sheetNumber===sheet);
   if(!source||!meta||await recoverySha(source.svg)!==meta.sha256||!current())return fail('continuation-source-hold');
   const pdf=await buildA3ContinuationNativeVectorPdfV1(source.svg,sheet,fontBytes,FONT,true);if(!pdf.ok||!current())return fail('native-pdf-hold');
   const b=new Uint8Array(pdf.buffer),pm=pdf.manifest,hash=await sha(b),pin=HIBIKI_V4_NATIVE_CONTINUATION_MEMBER_PINS_V1[sheet==='FP-01-Z01'?5:6];
   if('sheets/'+pdf.filename!==pin[0]||b.length!==pin[1]||hash!==pin[2]||crc32(b)!==pin[3]||pm.sourceSvgSHA256!==meta.sha256||pm.sourceDocumentSHA256!==m.source.documentSHA256||pm.scale!=='NTS'||pm.declaredImageOps!==0||pm.fontSHA256!==FONT.sha256||pm.rows.length!==(sheet==='FP-01-Z01'?9:7)||JSON.stringify(pm.rows.map(x=>x.id))!==JSON.stringify(meta.rowIds)||!current())return fail('native-pdf-pin-hold');
   pdfs.push({path:'sheets/'+pdf.filename,data:b});refs.push({sheet,filename:pdf.filename,sourceSvgSHA256:pm.sourceSvgSHA256,pdfSHA256:hash,pdfBytes:b.length,paperMm:[420,297],scale:'NTS',rowIds:pm.rows.map(x=>x.id),nativeShapeOps:pm.vectorOps,nativeTextOps:pm.textOps,imageOps:0,embeddedFontCount:2,independentScopeReceiptSHA256:g.scopeReceiptSHA256});
  }
  const manifest={...m,profile:'hibiki-linked-primary-reference-v4-native-continuation-pdf-v1',referencePackage:{sourceV4ArchiveSHA256:oldPin.newArchive,sourceV4ManifestSHA256:oldPin.newManifest,primaryNativePdf:false as const,continuationNativePdf:true as const,fontPackSHA256:FONT.sha256,fontLicense:'SIL OFL-1.1',nativeContinuationPdfs:refs,physicalPrintTested:false as const,wholePrimaryPlanNativeImplemented:false as const}};
  const readme='平面図SVG・続き表PDF付き参考ZIP\n\n改訂4の参考本図 FP-01（SVG、A3 1:100）と続き表 FP-01-Z01／FP-01-O01（SVG、A3 NTS）を変更せず収録。\n続き表2枚を検索・拡大可能なネイティブPDF（A3 NTS、日本語フォント埋込）として追加。本図のネイティブPDFは収録していません。\n日本語限定フォントのライセンスは FONT-LICENSE.txt を参照。全16行と原本ID・記号をmanifestに保持。\n通常の単一図面出力は引き続き保留。施工・申請用途不可、JIS適合・物理印刷・施工性は未認証。正本バックアップではありません。\n';
  const members=[{path:'README.txt',data:bytes(readme)},{path:'manifest.json',data:bytes(JSON.stringify(manifest,null,2)+'\n')},{path:'sheets/FP-01.svg',data:bytes(old.primarySvg)},...old.continuationSvgs.map(p=>({path:'sheets/'+p.filename,data:bytes(p.svg)})),...pdfs,{path:'FONT-LICENSE.txt',data:bytes(font.licenseText)}];
  if(members.length!==8||members.reduce((n,p)=>n+p.data.length,0)>4*1024*1024||!current())return fail('package-budget-hold');
  const zip=new JSZip(),date=new Date(Date.UTC(1980,0,1));for(let i=0;i<members.length;i++){const q=members[i]!,pin=HIBIKI_V4_NATIVE_CONTINUATION_MEMBER_PINS_V1[i]!;if(q.path!==pin[0]||q.data.length!==pin[1]||await sha(q.data)!==pin[2]||crc32(q.data)!==pin[3]||!current())return fail('member-pin-hold');zip.file(q.path,q.data,{date,createFolders:false,unixPermissions:0o100644});}
  const archive=await zip.generateAsync({type:'uint8array',compression:'STORE',platform:'UNIX'});const archiveSha256=await sha(archive);
  if(archive.length!==g.archiveBytes||archiveSha256!==g.archiveSHA256||!current())return fail('archive-pin-hold');
  const got=await JSZip.loadAsync(archive,{checkCRC32:true});if(Object.keys(got.files).join('\n')!==members.map(x=>x.path).join('\n'))return fail('member-coverage-hold');
  const memberProofs=[] as Array<{path:string;bytes:number;sha256:string;crc32:string}>;
  for(const q of members){const f=got.file(q.path);if(!f||f.dir)return fail('member-missing');const b=await f.async('uint8array');if(!exact(b,q.data)||!current())return fail('member-byte-hold');memberProofs.push({path:q.path,bytes:b.length,sha256:await sha(b),crc32:crc32(b)});}
  if(!current())return fail('source-stale');
  return {ok:true as const,terminal:'HIBIKI_V4_NATIVE_CONTINUATION_PDF_REFERENCE_PACKAGE_V1_ONLY' as const,filename:g.filename,mimeType:'application/zip' as const,archive,archiveSha256,memberProofs,manifest,referencePageSetComplete:true as const,primaryReferenceRendered:true as const,primaryNativePdf:false as const,drawingSetComplete:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const};
 }catch{return fail('native-continuation-pdf-reference-package-hold')}
}
