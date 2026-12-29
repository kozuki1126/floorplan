import JSZip from 'jszip';
import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {prepareHibikiV4NativeContinuationPdfPackageV1,HIBIKI_V4_NATIVE_CONTINUATION_PDF_PACKAGE_V1_PINS as V1,HIBIKI_V4_NATIVE_CONTINUATION_MEMBER_PINS_V1} from './hibikiV4NativeContinuationPdfPackageV1';
import type {HibikiLinkedPrimaryEvidenceV3,HibikiLinkedPrimaryRendererV3} from './hibikiLinkedPrimaryReferenceV3';
import {buildA3PrimaryNativeVectorPdfCandidateV1} from './a3PrimaryNativeVectorPdfSinkV1';
/** Exact known HIBIKI source only; previous V1 remains unchanged. Native
 * primary trial has independent scoped operator/raster proof, not approval. */
export const HIBIKI_FULL_NATIVE_PDF_PACKAGE_V2_PINS=Object.freeze({"archiveSHA256":"5fd54d04617f15ba1da0320ec5b6dc4de0a015114bed3d3e94e68bc320fec630","archiveBytes":486617,"filename":"FP-01-平面図・続き表PDF3枚-参考.zip"});
export const HIBIKI_FULL_NATIVE_PRIMARY_REFERENCE_V2=Object.freeze({"sheet":"FP-01","filename":"FP-01_A3-native-vector-trial.pdf","sourceSvgSHA256":"0aa105ca44df405358f8ae1cad49d06c0f9fe1eb98e3b1ac2a69841b8b76ac0d","pdfSHA256":"4164084123ffaf8cf30c501b8b160eac1b609d2ee14ecb4c83052e8a76630b66","pdfBytes":139152,"paperMm":[420,297],"scale":"1:100","physicalMmPerMeter":10,"nativeGeometryOps":421,"nativeTextRuns":64,"nativeHaloPaths":8,"clipApplications":30,"imageOps":0,"embeddedFontCount":2,"sourceMapSHA256":"2866ef22b0855c4cd9b7451dbaee0d05350234db5f518fa3ed50b3150462b80b","centralBaselineShiftFraction":0.38,"independentOperatorScopeReceiptSHA256":"36b461a5db80be0285d9f0eacb60dbe4d818079f6a4878cfd7e0ca6c6b41d0d4","independentFixedRasterReceiptSHA256":"6301d11a79a7c8b7c4f8214975388e1d0c8ff0f7f89a0da4fe61cc941b055ed8","independentCentralParityReceiptSHA256":"dd1f086a182dc391e09d9a01d51550b5d43f0cae9bc8d7a2e1cbf60b943f0e28","primaryReferenceApproved":false} as const);
export const HIBIKI_FULL_NATIVE_PDF_MEMBER_PINS_V2=[
 [
  "README.txt",
  632,
  "59b5a2b6687d54721611a7b32e2a8f5ec84d3bc1466a785aed11b21ac1728101",
  "4cbf53fa"
 ],
 [
  "manifest.json",
  58290,
  "747a9f64483684b79f73425a05971bdcf4904044b165a6545b09caaa25f5a352",
  "f0ad47fa"
 ],
 [
  "sheets/FP-01.svg",
  136508,
  "0aa105ca44df405358f8ae1cad49d06c0f9fe1eb98e3b1ac2a69841b8b76ac0d",
  "4e5f5b86"
 ],
 [
  "sheets/FP-01-Z01.svg",
  19475,
  "aca0260bed132c5a6fe2f69225d48d21e11d954ad2720f3db13c39c3cc8cbd1b",
  "cf6c3d11"
 ],
 [
  "sheets/FP-01-O01.svg",
  27925,
  "e1792003961a17f2ff1d3ed233d840325ccb3b5bc3cba8d413180bc08ac0b27f",
  "f9de06e5"
 ],
 [
  "sheets/FP-01_A3-native-vector-trial.pdf",
  139152,
  "4164084123ffaf8cf30c501b8b160eac1b609d2ee14ecb4c83052e8a76630b66",
  "772714e6"
 ],
 [
  "sheets/FP-01-Z01_A3-native-vector-reference.pdf",
  46648,
  "22a3727e97646e9239739d836695f5e4f46dfe162812104cfdc65ff4eb0f8b2b",
  "09065cf4"
 ],
 [
  "sheets/FP-01-O01_A3-native-vector-reference.pdf",
  52577,
  "91404dc57c4fa41d904cb2f9c7108536f66fc8d2c2d32573f26f0a486608f35a",
  "35895cb1"
 ],
 [
  "FONT-LICENSE.txt",
  4248,
  "21ab11429ef1a3d58653fced1cf687ad2837935cb4fd644e77126c27e33142fa",
  "731d665d"
 ]
] as const;
const README="平面図・続き表ネイティブPDF 3枚（参考）\n\n改訂4の本図 FP-01（A3 1:100）と続き表 FP-01-Z01／FP-01-O01（A3 NTS）の原本SVG3枚を変更せず収録。検索・拡大可能な日本語フォント埋込のネイティブPDF3枚を追加。\n本図は図面命令・固定画像範囲の独立検証を通過した試験成果。全16行・原本ID・記号・縮尺・検証ハッシュはmanifestに保持。\n通常の単一図面出力は保留。施工・申請用途不可、JIS適合・物理印刷・施工性は未認証。FONT-LICENSE.txt参照。正本バックアップではありません。\n";
const pin=HIBIKI_FULL_NATIVE_PDF_PACKAGE_V2_PINS,ref=HIBIKI_FULL_NATIVE_PRIMARY_REFERENCE_V2;
const bytes=(s:string)=>new TextEncoder().encode(s);
const sha=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b).buffer)),n=>n.toString(16).padStart(2,'0')).join('');
const crc32=(b:Uint8Array)=>{let c=0xffffffff;for(const x of b){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return ((c^0xffffffff)>>>0).toString(16).padStart(8,'0');};
const same=(a:ReturnType<typeof captureCanonicalDocument>,b:ReturnType<typeof captureCanonicalDocument>)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
const fail=(issue:string)=>({ok:false as const,issue,primaryNativePdf:false as const,referencePageSetComplete:false as const,primaryReferenceRendered:false as const,drawingSetComplete:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const});
export async function prepareHibikiFullNativePdfPackageV2(document:FloorplanDocument,evidence:HibikiLinkedPrimaryEvidenceV3,fontBytes:ArrayBuffer,enabled=false,renderer?:HibikiLinkedPrimaryRendererV3){
 if(enabled!==true)return fail('private-disabled');if(!renderer)return fail('private-renderer-unconfirmed');
 try{
  const before=captureCanonicalDocument(document);if(!before||await recoverySha(before.canonicalText)!=='4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c')return fail('source-unconfirmed');
  const current=()=>same(before,captureCanonicalDocument(document));
  const old=await prepareHibikiV4NativeContinuationPdfPackageV1(document,evidence,fontBytes,true,renderer);
  if(!old.ok||!current()||old.archiveSha256!==V1.archiveSHA256||old.archive.length!==V1.archiveBytes||await sha(old.archive)!==V1.archiveSHA256||old.primaryNativePdf||!old.referencePageSetComplete||!old.primaryReferenceRendered||old.drawingSetComplete||old.publicExport||old.jisCertification||old.physicalAdmission)return fail('historical-native-continuation-hold');
  if(JSON.stringify(old.memberProofs.map(x=>[x.path,x.bytes,x.sha256,x.crc32]))!==JSON.stringify(HIBIKI_V4_NATIVE_CONTINUATION_MEMBER_PINS_V1))return fail('historical-member-hold');
  const source=await JSZip.loadAsync(old.archive,{checkCRC32:true});if(Object.keys(source.files).join('\n')!==HIBIKI_V4_NATIVE_CONTINUATION_MEMBER_PINS_V1.map(x=>x[0]).join('\n'))return fail('historical-coverage-hold');
  const original=new Map<string,Uint8Array>();for(const p of HIBIKI_V4_NATIVE_CONTINUATION_MEMBER_PINS_V1){const file=source.file(p[0]);if(!file||file.dir)return fail('historical-member-missing');const b=await file.async('uint8array');if(b.length!==p[1]||await sha(b)!==p[2]||crc32(b)!==p[3]||!current())return fail('historical-member-pin-hold');original.set(p[0],b);}
  const svg=new TextDecoder('utf-8',{fatal:true}).decode(original.get('sheets/FP-01.svg')!);
  if(await recoverySha(svg)!==ref.sourceSvgSHA256||old.manifest.primary.sha256!==ref.sourceSvgSHA256||old.manifest.primary.scale!=='1:100'||old.manifest.sourceRowCount!==16||!current())return fail('primary-source-hold');
  const pdf=await buildA3PrimaryNativeVectorPdfCandidateV1(svg,fontBytes,true);
  if(!pdf.ok||!pdf.nativePdfProduced||pdf.primaryReferenceApproved||pdf.publicExport||pdf.jisCertification||pdf.physicalAdmission||!current())return fail('primary-native-pdf-hold');
  const b=new Uint8Array(pdf.buffer),p=pdf.manifest;
  if(pdf.filename!==ref.filename||b.length!==ref.pdfBytes||await sha(b)!==ref.pdfSHA256||p.sourceSvgSHA256!==ref.sourceSvgSHA256||p.sourceDocumentSHA256!==old.manifest.source.documentSHA256||p.sourceRevision!==old.manifest.source.revision||p.sourceMapSHA256!==ref.sourceMapSHA256||p.scale!==ref.scale||p.physicalMmPerMeter!==10||JSON.stringify(p.paperMm)!==JSON.stringify(ref.paperMm)||p.nativeGeometryOps!==ref.nativeGeometryOps||p.nativeTextRuns!==ref.nativeTextRuns||p.nativeHaloPaths!==ref.nativeHaloPaths||p.clipApplications!==ref.clipApplications||p.declaredImageOps!==0||p.fontSHA256!==V1.fontSHA256||p.fontMetrics.centralBaselineShiftFraction!==.38||p.fontMetrics.centralBaselineBasis!=='ideographic-em-box'||!current())return fail('primary-native-pdf-pin-hold');
  const manifest={...old.manifest,profile:'hibiki-linked-primary-reference-v4-native-all-pdf-v2',referencePackage:{...old.manifest.referencePackage,primaryNativePdf:true as const,wholePrimaryPlanNativeImplemented:true as const,sourceV1ArchiveSHA256:V1.archiveSHA256,nativePrimaryPdf:ref,wholePrimaryReferenceApproved:false as const}};
  const members=HIBIKI_FULL_NATIVE_PDF_MEMBER_PINS_V2.map(p=>({path:p[0],data:p[0]==='README.txt'?bytes(README):p[0]==='manifest.json'?bytes(JSON.stringify(manifest,null,2)+'\n'):p[0]==='sheets/FP-01_A3-native-vector-trial.pdf'?b:original.get(p[0])!}));
  if(members.length!==9||members.some(x=>!x.data)||members.reduce((n,x)=>n+x.data.length,0)>4*1024*1024||!current())return fail('package-budget-hold');
  const zip=new JSZip(),date=new Date(Date.UTC(1980,0,1));for(let i=0;i<members.length;i++){const q=members[i]!,p=HIBIKI_FULL_NATIVE_PDF_MEMBER_PINS_V2[i]!;if(q.path!==p[0]||q.data.length!==p[1]||await sha(q.data)!==p[2]||crc32(q.data)!==p[3]||!current())return fail('member-pin-hold');zip.file(q.path,q.data,{date,createFolders:false,unixPermissions:0o100644});}
  const archive=await zip.generateAsync({type:'uint8array',compression:'STORE',platform:'UNIX'}),archiveSha256=await sha(archive);
  if(archive.length!==pin.archiveBytes||archiveSha256!==pin.archiveSHA256||!current())return fail('archive-pin-hold');
  const got=await JSZip.loadAsync(archive,{checkCRC32:true});if(Object.keys(got.files).join('\n')!==members.map(x=>x.path).join('\n'))return fail('member-coverage-hold');
  const memberProofs=[] as Array<{path:string;bytes:number;sha256:string;crc32:string}>;
  for(const x of members){const f=got.file(x.path);if(!f||f.dir)return fail('member-missing');const r=await f.async('uint8array');if(r.length!==x.data.length||!r.every((v,i)=>v===x.data[i])||!current())return fail('member-byte-hold');memberProofs.push({path:x.path,bytes:r.length,sha256:await sha(r),crc32:crc32(r)});}
  return {ok:true as const,terminal:'HIBIKI_FULL_NATIVE_PDF_REFERENCE_PACKAGE_V2_ONLY' as const,filename:pin.filename,mimeType:'application/zip' as const,archive,archiveSha256,memberProofs,manifest,referencePageSetComplete:true as const,primaryReferenceRendered:true as const,primaryNativePdf:true as const,drawingSetComplete:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const};
 }catch{return fail('full-native-pdf-reference-package-hold')}
}
