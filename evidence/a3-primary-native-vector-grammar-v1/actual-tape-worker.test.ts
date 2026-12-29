import {describe,it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import JSZip from 'jszip';
import {compileA3PrimaryNativeVectorGrammarV1} from '../src/lib/a3PrimaryNativeVectorGrammarV1';
const digest=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
describe('actual V4 primary FP-01 native grammar tape, not a PDF',()=>{
 it('compiles all actual painted leaves without raster fallback or omitted resource',async()=>{
  const raw=readFileSync('/workspace/scratch/ccdb7c42ce26/hibiki-linked-primary-reference-v4-floor1401-work/raw-B/private-linked-primary-reference-v4.zip');
  expect(digest(raw)).toBe('2010d485702431db18f1bedbd1bd6eff8dc7d4a1ed61e73a676cab279efe30f3');
  const z=await JSZip.loadAsync(raw,{checkCRC32:true}),svg=await z.file('sheets/FP-01.svg')!.async('string');
  const result=await compileA3PrimaryNativeVectorGrammarV1(svg,true);
  const dir=process.env.A3_PRIMARY_VECTOR_TAPE_OUT!;expect(dir).toMatch(/^\/tmp\/a3-primary-native-vector-v1-[a-z0-9-]+$/);mkdirSync(dir,{recursive:false});
  writeFileSync(dir+'/source-FP-01.svg',svg,{flag:'wx'});writeFileSync(dir+'/actual-tape.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
  expect(result.ok,result.ok?'':result.issue+':'+result.reason).toBe(true);
  if(!result.ok)throw Error(result.issue+':'+result.reason);
  expect(result.ops).toHaveLength(484);expect(result.fontCodepoints).toHaveLength(212);
  expect(result.sourceIds.fixtureIds).toHaveLength(28);expect(result.sourceIds.wallIds).toHaveLength(5);expect(result.sourceIds.openingIds).toHaveLength(7);expect(result.sourceIds.zoneMarks).toHaveLength(9);expect(result.nativePdfProduced).toBe(false);
  expect(await compileA3PrimaryNativeVectorGrammarV1(svg.replace('FACADE 12 BAY','FACADE 13 BAY'),true)).toMatchObject({ok:false,issue:'primary-source-svg-unconfirmed'});
 });
});
