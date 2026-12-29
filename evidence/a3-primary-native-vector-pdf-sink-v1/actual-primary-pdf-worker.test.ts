import {describe,it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {buildA3PrimaryNativeVectorPdfCandidateV1} from '../src/lib/a3PrimaryNativeVectorPdfSinkV1';
const H=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
describe('exact actual primary native PDF trial only after independent tape gate',()=>{
 it('produces one deterministic candidate without ordinary export or image fallback',async()=>{
  const tape=process.env.A3_PRIMARY_TAPE_ACTUAL!,out=process.env.A3_PRIMARY_PDF_ACTUAL!;
  expect(tape).toMatch(/^\/tmp\/a3-primary-native-vector-v1-[a-z0-9-]+$/);expect(out).toMatch(/^\/tmp\/a3-primary-native-pdf-v1-[a-z0-9-]+$/);
  const receipt=JSON.parse(readFileSync(tape+'/independent-tape.json','utf8'));expect(receipt).toMatchObject({terminal:'PRIMARY_NATIVE_TAPE_EXACT_XML_SCOPE_ONLY',paintedLeavesCompared:484,nativePdfProduced:false,allSourceIdsAndReferencesExact:true});
  const source=readFileSync(tape+'/source-FP-01.svg','utf8'),font=readFileSync('src/lib/a3NativeVectorFontPackV1.json');expect(H(font)).toBe('4f8e83e1608b4b670f13b30cc1c719cbcad6f83d3c14c01a6aaa6c0557b13071');
  mkdirSync(out,{recursive:false});writeFileSync(out+'/source-FP-01.svg',source,{flag:'wx'});
  const b=await buildA3PrimaryNativeVectorPdfCandidateV1(source,new Uint8Array(font).buffer,true);
  const withoutPdf=b.ok?{...b,buffer:undefined}:b;
  writeFileSync(out+'/actual-result.json',JSON.stringify(withoutPdf,null,2)+'\n',{flag:'wx'});
  expect(b.ok,b.ok?'':b.issue+':'+b.reason).toBe(true);if(!b.ok)throw Error(b.issue+':'+b.reason);
  const pdf=new Uint8Array(b.buffer);writeFileSync(out+'/FP-01-native-trial.pdf',pdf,{flag:'wx'});
  expect(b.manifest).toMatchObject({nativeGeometryOps:421,nativeTextRuns:64,nativeHaloPaths:8,declaredImageOps:0,scale:'1:100',primaryReferenceApproved:false});
  const repeat=await buildA3PrimaryNativeVectorPdfCandidateV1(source,new Uint8Array(font).buffer,true);expect(repeat.ok).toBe(true);if(!repeat.ok)throw Error(repeat.issue);
  expect(new Uint8Array(repeat.buffer)).toEqual(pdf);expect(repeat.manifest).toEqual(b.manifest);
  writeFileSync(out+'/actual-receipt.json',JSON.stringify({terminal:'PRIMARY_NATIVE_PDF_CANDIDATE_PENDING_INDEPENDENT',pdfBytes:pdf.length,pdfSHA256:H(pdf),deterministicRepeat:true,sourceSvgSHA256:b.manifest.sourceSvgSHA256,sourceTapeReceiptSHA256:H(readFileSync(tape+'/independent-tape.json')),nativePdfProduced:true,primaryReferenceApproved:false,browserActual:false,jisCertification:false,physicalPrintTested:false},null,2)+'\n',{flag:'wx'});
 });
});
