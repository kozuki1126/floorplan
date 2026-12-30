import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import JSZip from 'jszip';
import {parseDocument} from './storage';
import {captureCanonicalDocument} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {prepareHibikiHierarchyReferenceV1} from './hibikiHierarchyReferenceV1';
import {ORDINARY_CONTINUATION_HOLD_V1} from './continuationScheduleReferenceZipV1';
import {qualifyHibikiOrientedContinuationTablesV1 as qualify,HIBIKI_ORIENTED_TABLES_SOURCE_V1 as P} from './hibikiOrientedContinuationTablesV1';
const H=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
function inputs(){
 const bRaw=readFileSync(process.env.HIBIKI_B_NATIVE_PATH!,'utf8'),aRaw=readFileSync(process.env.HIBIKI_A0_NATIVE_PATH!,'utf8'),h1=new Uint8Array(readFileSync(process.env.HIBIKI_OLD_H1_PATH!)),v4=new Uint8Array(readFileSync(process.env.HIBIKI_OLD_V4_PATH!));
 expect(H(bRaw)).toBe(P.candidateRawSHA256);expect(H(aRaw)).toBe(P.baselineCanonicalSHA256);expect(H(h1)).toBe(P.previousH1ArchiveSHA256);expect(H(v4)).toBe('2010d485702431db18f1bedbd1bd6eff8dc7d4a1ed61e73a676cab279efe30f3');
 const a=parseDocument(aRaw),b=parseDocument(bRaw);if(!a||!b)throw Error('native parse HOLD');
 expect(H(captureCanonicalDocument(a)!.canonicalText)).toBe(P.baselineCanonicalSHA256);expect(H(captureCanonicalDocument(b)!.canonicalText)).toBe(P.candidateCanonicalSHA256);
 return {a,b,aRaw,bRaw,h1,v4}
}
it('exact candidate only; old H1 still refuses B, ordinary A0/B both held',async()=>{
 const {a,b,aRaw,bRaw,h1,v4}=inputs();
 expect(await qualify(b,bRaw)).toMatchObject({ok:false,issue:'private-disabled'});
 expect(await qualify(a,aRaw,true)).toMatchObject({ok:false,issue:'raw-candidate-authority-hold'});
 const rawBad=JSON.stringify({...JSON.parse(bRaw),updatedAt:'2026-12-30T00:00:00.000Z'},null,2);
 expect(await qualify(b,rawBad,true)).toMatchObject({ok:false,issue:'raw-candidate-authority-hold'});
 const mutated=structuredClone(b);mutated.fixtures[19]!.rotation=0;
 expect(await qualify(mutated,bRaw,true)).toMatchObject({ok:false,issue:'native-candidate-authority-hold'});
 const a1=structuredClone(b);a1.fixtures[19]!.rotation=90;expect(H(captureCanonicalDocument(a1)!.canonicalText)).toBe(P.baselineCanonicalSHA256);
 for(const x of [a,b,a1])expect(()=>buildPlanSvg(structuredClone(x),{levelId:'level_ground',drawingScaleMode:'jis',respectLayerVisibility:false})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);
 expect(await prepareHibikiHierarchyReferenceV1(v4,captureCanonicalDocument(b)!.canonicalText,true)).toMatchObject({ok:false,issue:'source-authority-hold'});
 expect(H(h1)).toBe(P.previousH1ArchiveSHA256);
});
it('fresh B table-only archive is deterministic and bound to exact source; no primary or admission',async()=>{
 const {b,bRaw}=inputs(),before=captureCanonicalDocument(b);
 const r=await qualify(b,bRaw,true);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);
 expect(r.receipt).toMatchObject({exactSingleRotationInverse:true,sourceRawSHA256:P.candidateRawSHA256,sourceCanonicalSHA256:P.candidateCanonicalSHA256,sourceRevision:P.revision,baselineInverseCanonicalSHA256:P.baselineCanonicalSHA256,rowCounts:[9,7],repeatGeneratedByteExact:true,previousH1ArchiveNotUsed:true,primaryPlanRendered:false,drawingSetComplete:false,publicExport:false,physicalAdmission:false,jisCertification:false});
 expect(H(r.archive)).toBe(r.receipt.archiveSHA256);expect(H(r.archive)).not.toBe(P.previousH1ArchiveSHA256);
 const z=await JSZip.loadAsync(r.archive,{checkCRC32:true});
 expect(Object.keys(z.files)).toEqual(['README.txt','manifest.json','sheets/A-01-Z01.svg','sheets/A-01-O01.svg']);
 for(const name of ['sheets/A-01-Z01.svg','sheets/A-01-O01.svg']){
  const svg=await z.file(name)!.async('string');expect(svg).toContain('data-source-document-sha256="'+P.candidateCanonicalSHA256+'"');expect(svg).not.toContain(P.baselineCanonicalSHA256);
 }
 expect(captureCanonicalDocument(b)).toEqual(before);
 expect(()=>buildPlanSvg(b,{levelId:'level_ground'})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);
});
