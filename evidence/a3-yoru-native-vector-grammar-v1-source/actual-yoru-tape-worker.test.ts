import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {compileA3YoruNativeVectorGrammarV1} from '../src/lib/a3YoruNativeVectorGrammarV1';
const H=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
it('exact actual YORU ordinary native primary geometry and mixed text tape only',async()=>{
 const W='/workspace/scratch/ccdb7c42ce26/floor-point-anchor-keyboard1432-work/raw-B/yoru';
 const src=readFileSync(W+'/ordinary-plan.svg'),native=readFileSync(W+'/native.json');
 expect(H(src)).toBe('35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296');expect(H(native)).toBe('e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1');
 const out=process.env.YORU_NATIVE_TAPE_OUT!;expect(out).toMatch(/^\/tmp\/yoru-native-vector-v1-[a-z0-9-]+$/);mkdirSync(out,{recursive:false});
 writeFileSync(out+'/source-FP-01.svg',src,{flag:'wx'});writeFileSync(out+'/source-native.json',native,{flag:'wx'});
 const q=await compileA3YoruNativeVectorGrammarV1(src.toString('utf8'),true);writeFileSync(out+'/actual-tape.json',JSON.stringify(q,null,2)+'\n',{flag:'wx'});
 expect(q.ok,q.ok?'':q.issue+':'+q.reason).toBe(true);if(!q.ok)throw Error(q.issue+':'+q.reason);
 expect(q.ops).toHaveLength(276);expect(q.fontCodepoints).toHaveLength(200);expect(q.flatTextRuns).toBe(77);expect(q.mixedStyledTextNodes).toBe(3);expect(q.explicitLineTextNodes).toBe(4);
 expect(q.sourceIds.fixtureIds).toHaveLength(24);expect(q.sourceIds.zoneMarks).toHaveLength(4);expect(q.inheritedSourceLimit).toMatchObject({nativeZones:5,visiblePlanMarks:4,unmarkedEntranceZone5SchedulePresent:true});expect(q.nativePdfProduced).toBe(false);
});
