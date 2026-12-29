import JSZip from 'jszip';
import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {ORDINARY_CONTINUATION_HOLD_V1} from './continuationScheduleReferenceZipV1';
import {prepareHibikiLinkedPrimaryReferenceZipV3,type HibikiLinkedPrimaryEvidenceV3,type HibikiLinkedPrimaryRendererV3} from './hibikiLinkedPrimaryReferenceV3';
import {buildHibikiRow7InternalReferenceV2} from './hibikiRow7InternalReferenceV2';
export const HIBIKI_LINKED_PRIMARY_V4_PINS=Object.freeze({
 source:'4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',
 oldArchive:'c02bc90df4eb4a6f2927a5a25fdb46c1026706e6ffdfc9ba3a68146cd786227f',oldManifest:'6262b87ca0111305c82e5d632b510587c8d8e42576718b6d41c818d4cb365c4d',
 oldPrimary:'d2a4486ed577c112e7aaffdaabeff13bc841658b2533b7bf146aa7548272f9ae',oldPrefix:'5c6f81648ad242492044f58bf9eeca55428476f607238a6035a04b833358baa4',
 newPrimary:'0aa105ca44df405358f8ae1cad49d06c0f9fe1eb98e3b1ac2a69841b8b76ac0d',newPrefix:'a7149e1a4cbda19169322254aa3dcd664d3bdeb444b8e5e7274d228707fa4b3f',
 newManifest:'b7abca775702fb80b1f031f22309bdb3f2ba3c36bdf2fce46cbac1eee25d633d',newArchive:'2010d485702431db18f1bedbd1bd6eff8dc7d4a1ed61e73a676cab279efe30f3',
 archiveBytes:238196,primaryBytes:136508,localScopeReceipt:'48741949684b0e70af89b5a6d59c3a4db4599cd7ca3c2c789c1e06c4e5862d42',
 filename:'FP-01-平面図・続き表-参考-改訂4.zip'
});
const g=HIBIKI_LINKED_PRIMARY_V4_PINS;
export const HIBIKI_LINKED_PRIMARY_V4_MEMBER_PINS=[
 ['README.txt',604,'5ffc29dc3a9bd72000830274e7e73095712a6f63a429911dcc2b9203bd920820','d87b5d80'],
 ['manifest.json',53124,g.newManifest,'22caf189'],
 ['sheets/FP-01.svg',g.primaryBytes,g.newPrimary,'4e5f5b86'],
 ['sheets/FP-01-Z01.svg',19475,'aca0260bed132c5a6fe2f69225d48d21e11d954ad2720f3db13c39c3cc8cbd1b','cf6c3d11'],
 ['sheets/FP-01-O01.svg',27925,'e1792003961a17f2ff1d3ed233d840325ccb3b5bc3cba8d413180bc08ac0b27f','f9de06e5']
]as const;
const bytes=(s:string)=>new TextEncoder().encode(s);
const sha=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b).buffer)),v=>v.toString(16).padStart(2,'0')).join('');
const crc32=(b:Uint8Array)=>{let c=0xffffffff;for(const x of b){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return ((c^0xffffffff)>>>0).toString(16).padStart(8,'0');};
const same=(a:ReturnType<typeof captureCanonicalDocument>,b:ReturnType<typeof captureCanonicalDocument>)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
const exact=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const fail=(issue:string)=>({ok:false as const,issue,referencePageSetComplete:false as const,primaryReferenceRendered:false as const,drawingSetComplete:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const});
export async function prepareHibikiLinkedPrimaryReferenceZipV4(document:FloorplanDocument,evidence:HibikiLinkedPrimaryEvidenceV3,privateEnabled=false,renderer?:HibikiLinkedPrimaryRendererV3){
 if(privateEnabled!==true)return fail('private-disabled');
 if(!renderer)return fail('private-renderer-unconfirmed');
 try{
  const before=captureCanonicalDocument(document);if(!before||await recoverySha(before.canonicalText)!==g.source)return fail('source-unconfirmed');
  const current=()=>same(before,captureCanonicalDocument(document));
  // Regenerate the historical package exactly; never use a stored output as source.
  const p=await prepareHibikiLinkedPrimaryReferenceZipV3(document,evidence,true,renderer);
  if(!p.ok||!current()||p.archive.length!==237931||p.archiveSha256!==g.oldArchive||await sha(p.archive)!==g.oldArchive||!p.referencePageSetComplete||!p.primaryReferenceRendered||p.drawingSetComplete||p.publicExport||p.jisCertification||p.physicalAdmission)return fail('historical-v3-hold');
  const m=p.manifest,manifestText=JSON.stringify(m,null,2)+'\n';
  if(await recoverySha(manifestText)!==g.oldManifest||m.primary.sha256!==g.oldPrimary||await recoverySha(p.primarySvg)!==g.oldPrimary||m.primary.correctedCommonPrefixSHA!==g.oldPrefix||await recoverySha(evidence.correctedPrefix)!==g.oldPrefix||!p.primarySvg.startsWith(evidence.correctedPrefix+'\n')||m.sourceRowCount!==16||m.counts.nativeZones!==9||m.counts.nativeOpenings!==7)return fail('historical-v3-lineage-hold');
  const row=await buildHibikiRow7InternalReferenceV2(document,p.primarySvg,manifestText,true);
  if(!row.ok||!current()||row.sha!==g.newPrimary||await recoverySha(row.svg)!==g.newPrimary||bytes(row.svg).length!==g.primaryBytes)return fail('row7-verified-reference-hold');
  const suffix=p.primarySvg.slice(evidence.correctedPrefix.length);
  if(!suffix||!row.svg.endsWith(suffix)||await recoverySha(row.svg.slice(0,-suffix.length))!==g.newPrefix)return fail('corrected-prefix-hold');
  const referenceRevision={number:4,previousArchiveSHA256:g.oldArchive,previousManifestSHA256:g.oldManifest,previousPrimarySHA256:m.primary.sha256,previousCorrectedCommonPrefixSHA256:m.primary.correctedCommonPrefixSHA,row7:{sourceRowId:'zone-fictional-mini-super-hibiki-20261227-bagging',sourceName:'サービスカウンター bagging',mark:'7',linkedSheet:'FP-01-Z01',markerBox:[315.5,633,345.5,653],fontSize:14,independentActualScopeReceiptSHA256:g.localScopeReceipt,scope:'local-row7-reference-only',wholeDrawingVisualReviewRequired:true}};
  const manifest={...m,profile:'hibiki-linked-primary-reference-zip-v4',primary:{...m.primary,bytes:bytes(row.svg).length,sha256:row.sha,correctedCommonPrefixSHA:g.newPrefix},referenceRevision};
  const readme='平面図・続き表ZIP（参考・改訂4）\n\n本図 FP-01（A3 1:100）と、ゾーン・開口続き表 FP-01-Z01／FP-01-O01（A3 NTS）を収録。\n本図のゾーン7は領域内番号とし、正式な原本名称はゾーン続き表に保持しています。改訂前の参考ZIPとは別ファイルです。\n全16行の原本と本図記号を付属記録に保持。本図は通常の単一図面出力では続き表必要のため出力保留のままです。\n施工・申請用途不可、JIS適合・物理的施工性は未認証。正本のバックアップではありません。\n';
  const members=[{path:'README.txt',data:readme},{path:'manifest.json',data:JSON.stringify(manifest,null,2)+'\n'},{path:'sheets/FP-01.svg',data:row.svg},...p.continuationSvgs.map(v=>({path:'sheets/'+v.filename,data:v.svg}))];
  if(members.length!==5||members.reduce((n,x)=>n+bytes(x.data).length,0)>4*1024*1024||!current())return fail('package-budget-hold');
  const zip=new JSZip(),date=new Date(Date.UTC(1980,0,1));
  for(let i=0;i<members.length;i++){const q=members[i]!,pin=HIBIKI_LINKED_PRIMARY_V4_MEMBER_PINS[i]!,b=bytes(q.data);if(q.path!==pin[0]||b.length!==pin[1]||await sha(b)!==pin[2]||crc32(b)!==pin[3]||!current())return fail('member-pin-hold');zip.file(q.path,b,{date,createFolders:false,unixPermissions:0o100644});}
  const archive=await zip.generateAsync({type:'uint8array',compression:'STORE',platform:'UNIX',streamFiles:false});
  const archiveSha256=await sha(archive);if(archive.length!==g.archiveBytes||archiveSha256!==g.newArchive||!current())return fail('archive-pin-hold');
  const restored=await JSZip.loadAsync(archive,{checkCRC32:true});if(Object.keys(restored.files).join('\n')!==members.map(x=>x.path).join('\n'))return fail('member-coverage-hold');
  const memberProofs=[] as Array<{path:string;bytes:number;sha256:string;crc32:string}>;
  for(const q of members){const f=restored.file(q.path);if(!f||f.dir)return fail('member-missing');const b=await f.async('uint8array');if(!exact(b,bytes(q.data))||!current())return fail('member-byte-hold');memberProofs.push({path:q.path,bytes:b.length,sha256:await sha(b),crc32:crc32(b)});}
  try{buildPlanSvg(structuredClone(document),{levelId:m.source.levelId});return fail('ordinary-primary-guard-regression');}catch(e){if(!(e instanceof Error)||e.message!==ORDINARY_CONTINUATION_HOLD_V1)return fail('ordinary-primary-guard-regression');}
  if(!current())return fail('source-stale');
  return {ok:true as const,terminal:'HIBIKI_LINKED_PRIMARY_REFERENCE_ZIP_V4_ONLY' as const,filename:g.filename,mimeType:'application/zip' as const,archive,archiveSha256,memberProofs,manifest,primarySvg:row.svg,continuationSvgs:p.continuationSvgs,referencePageSetComplete:true as const,primaryReferenceRendered:true as const,drawingSetComplete:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const};
 }catch{return fail('linked-primary-v4-reference-package-hold')}
}
