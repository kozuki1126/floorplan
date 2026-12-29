import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {deriveA3YoruHierarchyReferenceV1,restoreA3YoruHierarchyReferenceV1} from '../src/lib/a3YoruHierarchyReferenceV1';
const H=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
it('exact YORU source private hierarchy SVG only, inverse original bytes exact',async()=>{
 const T='/tmp/yoru-native-vector-v1-1452-actual',out=process.env.YORU_HIERARCHY_REFERENCE_OUT!;
 expect(out).toMatch(/^\/tmp\/yoru-hierarchy-reference-v1-[a-z0-9-]+$/);mkdirSync(out,{recursive:false});
 const src=readFileSync(T+'/source-FP-01.svg'),canonical=readFileSync(T+'/source-native.json');
 expect(H(src)).toBe('35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296');expect(H(canonical)).toBe('e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1');
 const result=await deriveA3YoruHierarchyReferenceV1(src.toString('utf8'),canonical.toString('utf8'),true);
 const write=(n:string,v:string|Uint8Array)=>writeFileSync(out+'/'+n,v,{flag:'wx'});
 write('source-FP-01.svg',src);write('source-native.json',canonical);
 write('actual-result.json',JSON.stringify(result.ok?{...result,referenceSvg:undefined,edits:undefined}:result,null,2)+'\n');
 expect(result.ok,result.ok?'':result.issue+':'+result.reason).toBe(true);if(!result.ok)throw Error(result.issue);
 expect(result.manifest.referenceSvgSHA256).toBe('3c0bd4bb80c8d8a69afd8826854be68491fe69ad760dbf7e84a3b0a5869fd2e4');
 expect(result.edits).toHaveLength(6);const inverse=await restoreA3YoruHierarchyReferenceV1(result.referenceSvg,result.edits,result.manifest.referenceSvgSHA256);expect(inverse).toBe(src.toString('utf8'));if(inverse===null)throw Error('inverse-hold');
 write('hierarchy-reference.svg',result.referenceSvg);write('inverse-original.svg',inverse);write('edits.json',JSON.stringify(result.edits,null,2)+'\n');write('reference-manifest.json',JSON.stringify(result.manifest,null,2)+'\n');
});
