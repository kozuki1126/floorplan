import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parseDocument} from '../src/lib/storage';
import {captureCanonicalDocument} from '../src/lib/a3RecoveryCanonicalSource';
import {buildPlanSvg} from '../src/lib/planSvg';
import {buildHibikiZone6BoundaryMarkReferenceV1,HIBIKI_ZONE6_BOUNDARY_REFERENCE_V1 as g} from '../src/lib/hibikiZone6BoundaryMarkReferenceV1';
import {ORDINARY_CONTINUATION_HOLD_V1} from '../src/lib/continuationScheduleReferenceZipV1';
const OUT='/tmp/hibiki-zone6-boundary-mark-v1-direct-1352-actual',P='/tmp/dense-primary-observer-v1-1350-actual';
const sha=(s:string)=>createHash('sha256').update(s).digest('hex');
it('actual exact prior missing-marker fragment, append-only diagnostic; ordinary primary HOLD A0/A1',async()=>{
 expect(existsSync(OUT)).toBe(false);
 const d=parseDocument(readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8'));if(!d)throw Error('native');
 const before=captureCanonicalDocument(d)!;expect(sha(before.canonicalText)).toBe(g.sourceSHA);
 const a0=readFileSync(P+'/primary-common-prefix.fragment.txt','utf8'),observation=readFileSync(P+'/observation.json','utf8');expect(sha(a0)).toBe(g.prefixSHA);expect(sha(observation)).toBe(g.observationSHA);
 expect(()=>buildPlanSvg(d,{levelId:g.levelId})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);
 const b=await buildHibikiZone6BoundaryMarkReferenceV1(d,a0,observation,true);if(!b.ok)throw Error(b.issue);
 const a1=readFileSync(P+'/primary-common-prefix.fragment.txt','utf8');expect(a1).toBe(a0);expect(b.fragment.slice(0,a0.length)).toBe(a0);expect(b.fragment.endsWith('</svg>')).toBe(false);
 expect(await buildHibikiZone6BoundaryMarkReferenceV1(d,a0,observation,true)).toEqual(b);
 expect(()=>buildPlanSvg(d,{levelId:g.levelId})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);expect(captureCanonicalDocument(d)).toEqual(before);
 mkdirSync(OUT);const outputs:Record<string,{bytes:number;sha256:string}>={};
 function save(name:string,text:string){writeFileSync(OUT+'/'+name,text,{flag:'wx'});outputs[name]={bytes:Buffer.byteLength(text),sha256:sha(text)};}
 save('a0.fragment.txt',a0);save('b.fragment.txt',b.fragment);save('a1.fragment.txt',a1);save('source.canonical.json',before.canonicalText);save('observation.json',observation);save('manifest.json',JSON.stringify(b.manifest,null,2)+'\n');
 writeFileSync(OUT+'/receipt.json',JSON.stringify({terminal:'HIBIKI_ZONE6_DIAGNOSTIC_FRAGMENT_RAW_PENDING_INDEPENDENT',outputs,ordinaryPrimaryHold:ORDINARY_CONTINUATION_HOLD_V1,originalPrefixBytesExact:true,primaryPlanRendered:false,drawingSetComplete:false,jisCertification:false,physicalAdmission:false,publicExport:false},null,2)+'\n',{flag:'wx'});
},30000);
