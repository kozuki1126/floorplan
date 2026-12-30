import JSZip from 'jszip';
import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {parseDocument} from './storage';
import {prepareContinuationScheduleReferenceZipV2} from './continuationScheduleReferenceZipV2';
import {ORDINARY_CONTINUATION_HOLD_V1} from './continuationScheduleReferenceZipV1';

export const HIBIKI_ORIENTED_TABLES_SOURCE_V1=Object.freeze({
  projectId:'fictional-mini-super-hibiki-20261227',levelId:'level_ground',
  revision:'2026-12-27T09:00:00.000Z',
  baselineCanonicalSHA256:'4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',
  candidateRawSHA256:'e74d351c967085b28ee04e85a617aaa0640c93e35276dad8a643eb388703bf2f',
  candidateCanonicalSHA256:'e74d351c967085b28ee04e85a617aaa0640c93e35276dad8a643eb388703bf2f',
  candidateBytes:55795,baselineBytes:55794,
  targetIndex:19,fixtureId:'fixture-fictional-mini-super-hibiki-20261227-freezer-shop',oldRotation:90,newRotation:270,
  previousH1ArchiveSHA256:'a51addebcabdf2d35fc3029cf4c19efaea8938954bba655a6efcf737887b67c5'
});
const P=HIBIKI_ORIENTED_TABLES_SOURCE_V1;
const enc=(s:string)=>new TextEncoder().encode(s);
const dec=(b:Uint8Array)=>new TextDecoder('utf-8',{fatal:true}).decode(b);
const same=(a:ReturnType<typeof captureCanonicalDocument>,b:ReturnType<typeof captureCanonicalDocument>)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
const exact=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const shaBytes=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b).buffer)),v=>v.toString(16).padStart(2,'0')).join('');
const fail=(issue:string)=>({ok:false as const,issue,primaryPlanRendered:false as const,drawingSetComplete:false as const,publicExport:false as const,physicalAdmission:false as const,jisCertification:false as const});

/**
 * Research-only producer, separate from H1 and normal export.
 * A confirmed-import raw B JSON must parse independently to the exact native input.
 * No timestamp rewriting, no old archive input, no cached receipts, no UI/action wiring.
 * This only requalifies tables; an FP-01 renderer/panel/visual gate is separate.
 */
export async function qualifyHibikiOrientedContinuationTablesV1(native:FloorplanDocument,confirmedImportRaw:string,privateEnabled=false){
  if(privateEnabled!==true)return fail('private-disabled');
  try{
    if(typeof confirmedImportRaw!=='string'||enc(confirmedImportRaw).length!==P.candidateBytes||await recoverySha(confirmedImportRaw)!==P.candidateRawSHA256)return fail('raw-candidate-authority-hold');
    const source=parseDocument(confirmedImportRaw),captured=captureCanonicalDocument(native);
    if(!source||!captured||!same(captured,captureCanonicalDocument(source))||await recoverySha(captured.canonicalText)!==P.candidateCanonicalSHA256)return fail('native-candidate-authority-hold');
    const current=()=>same(captured,captureCanonicalDocument(native))&&same(captured,captureCanonicalDocument(source));
    if(source.app!=='floorplan'||source.version!==4||source.project.id!==P.projectId||source.updatedAt!==P.revision||source.levels.length!==1||source.levels[0]?.id!==P.levelId||source.fixtures.length!==28||source.zones.length!==9||source.openings.length!==7||source.ceilings.length!==0||source.verticalConnections.length!==0||source.fixtures[P.targetIndex]?.id!==P.fixtureId||source.fixtures[P.targetIndex]?.rotation!==P.newRotation||!current())return fail('candidate-scope-hold');
    const inverse=structuredClone(source);
    inverse.fixtures[P.targetIndex]!.rotation=P.oldRotation;
    const a0=captureCanonicalDocument(inverse);
    if(!a0||enc(a0.canonicalText).length!==P.baselineBytes||await recoverySha(a0.canonicalText)!==P.baselineCanonicalSHA256||!current())return fail('single-edit-inverse-hold');

    // Existing source-bound V2 producer performs ordinary exact HOLD gate, native row
    // coverage, page identity, untruncated cell text and member CRC/byte proofs.
    // It does not consume the old H1 reference or any prior receipt.
    const first=await prepareContinuationScheduleReferenceZipV2(structuredClone(source),P.levelId,true);
    if(!first.ok||!current())return fail(first.ok?'stale-source':'fresh-table-producer-'+first.issue);
    const second=await prepareContinuationScheduleReferenceZipV2(structuredClone(source),P.levelId,true);
    if(!second.ok||!current()||!exact(first.archive,second.archive)||first.archiveSha256!==second.archiveSha256||JSON.stringify(first.memberProofs)!==JSON.stringify(second.memberProofs))return fail('fresh-table-repeat-hold');
    const m=first.manifest;
    const names=['README.txt','manifest.json','sheets/A-01-Z01.svg','sheets/A-01-O01.svg'];
    const masks=m.continuationFiles.map(p=>p.rowIds.length);
    const rowIds=m.continuationSourceManifest.rows.map(r=>r.rowId);
    if(m.source.projectId!==P.projectId||m.source.levelId!==P.levelId||m.source.revision!==P.revision||m.source.documentSHA256!==P.candidateCanonicalSHA256||m.primary.reason!==ORDINARY_CONTINUATION_HOLD_V1||m.primary.file!==null||m.primary.state!=='ordinary-single-sheet-hold'||m.continuationPageCount!==2||m.counts.nativeZones!==9||m.counts.nativeOpenings!==7||m.counts.derivedOpeningReferences!==0||JSON.stringify(masks)!=='[9,7]'||rowIds.length!==16||new Set(rowIds).size!==16||JSON.stringify(rowIds)!==JSON.stringify(m.continuationFiles.flatMap(x=>x.rowIds))||!m.packageContentsComplete||m.primaryPlanRendered||m.drawingSetComplete||m.publicExport||m.physicalAdmission||m.jisCertification||!first.zipCRC32Verified||JSON.stringify(first.memberNames)!==JSON.stringify(names)||first.archiveSha256===P.previousH1ArchiveSHA256)return fail('fresh-table-scope-hold');
    const opened=await JSZip.loadAsync(first.archive,{checkCRC32:true});
    if(JSON.stringify(Object.keys(opened.files))!==JSON.stringify(names)||first.memberProofs.length!==names.length||await shaBytes(first.archive)!==first.archiveSha256||!current())return fail('fresh-archive-reopen-hold');
    for(const [i,name]of names.entries()){
      const f=opened.file(name),proof=first.memberProofs[i];
      if(!f||f.dir||!proof||proof.path!==name)return fail('fresh-member-coverage-hold');
      const bytes=await f.async('uint8array');
      if(bytes.length!==proof.bytes||await shaBytes(bytes)!==proof.sha256||!current())return fail('fresh-member-byte-hold');
      if(i===1&&dec(bytes)!==JSON.stringify(m,null,2)+'\n')return fail('fresh-manifest-in-archive-hold');
      if(i>=2){const svg=dec(bytes),page=m.continuationFiles[i-2]!;
        if(page.path!==name||page.sha256!==proof.sha256||!svg.includes('data-source-document-sha256="'+P.candidateCanonicalSHA256+'"')||!svg.includes('data-document-revision="'+P.revision+'"')||svg.includes(P.baselineCanonicalSHA256)||!svg.includes('data-primary-plan-rendered="false"')||!svg.includes('data-drawing-set-complete="false"'))return fail('fresh-svg-source-link-hold');
      }
    }
    if(!current())return fail('stale-source');
    const receipt={terminal:'HIBIKI_ORIENTATION_B_FRESH_TABLE_ONLY_SCOPE' as const,sourceRawSHA256:P.candidateRawSHA256,sourceCanonicalSHA256:P.candidateCanonicalSHA256,sourceRevision:P.revision,baselineInverseCanonicalSHA256:P.baselineCanonicalSHA256,exactSingleRotationInverse:true as const,targetFixtureId:P.fixtureId,fromRotation:P.oldRotation,toRotation:P.newRotation,archiveSHA256:first.archiveSha256,archiveBytes:first.archive.length,memberProofs:first.memberProofs,repeatGeneratedByteExact:true as const,rowCounts:[9,7],ordinaryPrimaryHold:ORDINARY_CONTINUATION_HOLD_V1,previousH1ArchiveNotUsed:true as const,primaryPlanRendered:false as const,drawingSetComplete:false as const,publicExport:false as const,physicalAdmission:false as const,jisCertification:false as const};
    return {ok:true as const,filename:'A-01-ひびき市場-冷凍ケース方向修正-続き表のみ-参考.zip',archive:new Uint8Array(first.archive),manifest:m,receipt,primaryPlanRendered:false as const,drawingSetComplete:false as const,publicExport:false as const,physicalAdmission:false as const,jisCertification:false as const};
  }catch{return fail('candidate-qualification-exception-hold')}
}
