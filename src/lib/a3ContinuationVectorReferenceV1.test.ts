import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {A3_VECTOR_REFERENCE_MM_PER_SVG,A3_VECTOR_FONT_CODEPOINTS_V1,compileA3ContinuationVectorReferenceV1,buildA3ContinuationNativeVectorPdfV1} from './a3ContinuationVectorReferenceV1';
// Prior actual source used by this diagnostic test only; no runtime /tmp access.
const dir='/tmp/hibiki-linked-primary-v3-1352-actual/sheets/';
const svg=(name:string)=>readFileSync(dir+name+'.svg','utf8');
describe('A3 NTS continuation native-vector source contract (source diagnostic only)',()=>{
 it('compiles actual Z01/O01 complete exact row/shape/text inventory and glyph source coverage',async()=>{
  for(const [sheet,rows,rect,line,text]of [['FP-01-Z01',9,11,41,61],['FP-01-O01',7,9,73,97]]as const){
   const r=await compileA3ContinuationVectorReferenceV1(svg(sheet),sheet,true);if(!r.ok)throw Error(r.issue);
   expect(r.compiled.rows).toHaveLength(rows);expect(new Set(r.compiled.rows.map(x=>x.id)).size).toBe(rows);
   expect(r.compiled.ops[0]).toMatchObject({kind:'rect',x:0,y:0,width:1400,height:990,fill:[255,255,255],strokeWidth:1});
   expect(r.compiled.ops.filter(x=>x.kind==='rect')).toHaveLength(rect);expect(r.compiled.ops.filter(x=>x.kind==='line')).toHaveLength(line);expect(r.compiled.ops.filter(x=>x.kind==='text')).toHaveLength(text);
   expect(r.compiled.codepoints.every(cp=>A3_VECTOR_FONT_CODEPOINTS_V1.includes(cp as typeof A3_VECTOR_FONT_CODEPOINTS_V1[number]))).toBe(true);
   expect(r.compiled.scale).toBe('NTS');expect(A3_VECTOR_REFERENCE_MM_PER_SVG*1400).toBe(420);expect(A3_VECTOR_REFERENCE_MM_PER_SVG*990).toBe(297);
   expect(r.nativeVectorReference).toBe(false);expect(r.jisCertification).toBe(false);
  }
 });
 it('default disabled, source change, mismatched sheet, missing/unconfirmed font all fail closed',async()=>{
  const z=svg('FP-01-Z01');
  expect(await compileA3ContinuationVectorReferenceV1(z,'FP-01-Z01')).toMatchObject({ok:false,issue:'private-disabled'});
  expect(await compileA3ContinuationVectorReferenceV1(z+'\n','FP-01-Z01',true)).toMatchObject({ok:false,issue:'source-svg-unconfirmed'});
  expect(await compileA3ContinuationVectorReferenceV1(z,'FP-01-O01',true)).toMatchObject({ok:false,issue:'source-svg-unconfirmed'});
  expect(await buildA3ContinuationNativeVectorPdfV1(z,'FP-01-Z01',new ArrayBuffer(0))).toMatchObject({ok:false,issue:'private-disabled'});
  const missing=await buildA3ContinuationNativeVectorPdfV1(z,'FP-01-Z01',new ArrayBuffer(0),undefined,true);expect(missing).toMatchObject({ok:false,issue:'font-integrity-hold'});expect('buffer'in missing).toBe(false);
 });
});
