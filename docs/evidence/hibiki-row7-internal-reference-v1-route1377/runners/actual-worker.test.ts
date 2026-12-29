import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parseDocument} from '../src/lib/storage';
import {captureCanonicalDocument} from '../src/lib/a3RecoveryCanonicalSource';
import {buildPlanSvg} from '../src/lib/planSvg';
import {ORDINARY_CONTINUATION_HOLD_V1} from '../src/lib/continuationScheduleReferenceZipV1';
import {buildHibikiRow7InternalReferenceV1,HIBIKI_ROW7_INTERNAL_REFERENCE_V1 as g} from '../src/lib/hibikiRow7InternalReferenceV1';
const OUT='/tmp/hibiki-row7-internal-reference-v1-route1377-actual',P='/tmp/hibiki-linked-primary-v3-1352-actual';
const sha=(s:string)=>createHash('sha256').update(s).digest('hex');
it('actual linked FP-01 row7 local internal mark diagnostic, ordinary primary HOLD',async()=>{
 expect(existsSync(OUT)).toBe(false);
 const d=parseDocument(readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8'));if(!d)throw Error('native');
 const before=captureCanonicalDocument(d)!;expect(sha(before.canonicalText)).toBe(g.sourceSHA);
 const a0=readFileSync(P+'/sheets/FP-01.svg','utf8'),manifest=readFileSync(P+'/manifest.json','utf8');expect(sha(a0)).toBe(g.primarySHA);expect(sha(manifest)).toBe(g.manifestSHA);
 expect(()=>buildPlanSvg(d,{levelId:g.levelId})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);
 const b=await buildHibikiRow7InternalReferenceV1(d,a0,manifest,true);if(!b.ok)throw Error(b.issue);
 const a1=readFileSync(P+'/sheets/FP-01.svg','utf8');expect(a1).toBe(a0);expect(await buildHibikiRow7InternalReferenceV1(d,a0,manifest,true)).toEqual(b);
 expect(()=>buildPlanSvg(d,{levelId:g.levelId})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);expect(captureCanonicalDocument(d)).toEqual(before);
 mkdirSync(OUT);const outputs:Record<string,{bytes:number;sha256:string}>={};
 function save(name:string,text:string){writeFileSync(OUT+'/'+name,text,{flag:'wx'});outputs[name]={bytes:Buffer.byteLength(text),sha256:sha(text)};}
 save('a0.svg',a0);save('b.svg',b.svg);save('a1.svg',a1);save('u-unoccluded.svg',b.unoccluded);save('source.canonical.json',before.canonicalText);save('prior-linked-manifest.json',manifest);save('manifest.json',JSON.stringify(b.manifest,null,2)+'\n');
 writeFileSync(OUT+'/receipt.json',JSON.stringify({terminal:'HIBIKI_ROW7_INTERNAL_REFERENCE_RAW_PENDING_INDEPENDENT',outputs,ordinaryPrimaryHold:ORDINARY_CONTINUATION_HOLD_V1,primaryReplacementAdmitted:false,drawingSetComplete:false,jisCertification:false,physicalAdmission:false,publicExport:false},null,2)+'\n',{flag:'wx'});
},30000);
