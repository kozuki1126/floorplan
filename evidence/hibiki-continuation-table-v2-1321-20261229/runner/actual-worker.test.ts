import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {parseDocument} from '../src/lib/storage';
import {buildPlanSvg} from '../src/lib/planSvg';
import {dxfBlob} from '../src/lib/exporters';
import {captureCanonicalDocument,recoverySha} from '../src/lib/a3RecoveryCanonicalSource';
import {buildContinuationScheduleSvgsV1} from '../src/lib/continuationDrawingSetScheduleSvgV1';
import {buildContinuationScheduleTableReferenceV2} from '../src/lib/continuationScheduleTableReferenceV2';
const out='/tmp/hibiki-continuation-table-v2-actual';
it('actual native HIBIKI full-width SVGs; legacy A0/A1 and ordinary HOLD exact',async()=>{
 expect(existsSync(out)).toBe(false);
 const raw=readFileSync(new URL('../assets/samples/fictional-projects/hibiki-original.floorplan.json',import.meta.url),'utf8');
 expect(await recoverySha(raw)).toBe('1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd');
 const d=parseDocument(raw);if(!d)throw Error('native source missing');
 const hold='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）';
 const canonical=captureCanonicalDocument(d)!;expect(await recoverySha(canonical.canonicalText)).toBe('4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c');
 expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(hold);
 const a=await buildContinuationScheduleSvgsV1(d,'level_ground');expect(a.ok).toBe(true);if(!a.ok)throw Error(a.issue);
 const aDx=await dxfBlob(d,{levelId:'level_ground'}).text();
 const b=await buildContinuationScheduleTableReferenceV2(d,'level_ground');expect(b.ok).toBe(true);if(!b.ok)throw Error(b.issue);
 const a1=await buildContinuationScheduleSvgsV1(d,'level_ground');expect(a1).toEqual(a);
 const a1Dx=await dxfBlob(d,{levelId:'level_ground'}).text();expect(a1Dx).toBe(aDx);
 expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(hold);expect(captureCanonicalDocument(d)).toEqual(canonical);
 mkdirSync(out,{recursive:false});mkdirSync(out+'/sheets');
 const outputs:Record<string,{bytes:number;sha256:string}>={};
 async function write(p:string,s:string){writeFileSync(out+'/'+p,s,{flag:'wx'});outputs[p]={bytes:new TextEncoder().encode(s).length,sha256:await recoverySha(s)};}
 await write('source.canonical.json',canonical.canonicalText);await write('manifest.json',JSON.stringify(b.manifest,null,2)+'\n');await write('A0-ordinary.dxf',aDx);await write('A1-ordinary.dxf',a1Dx);
 for(const f of b.files)await write('sheets/'+f.filename,f.svg);
 for(const f of a.files){await write('A0-'+f.filename,f.svg);expect(f.svg).toBe(readFileSync('/tmp/hibiki-continuation-zip-1319-actual/sheets/'+f.filename,'utf8'));}
 writeFileSync(out+'/receipt.json',JSON.stringify({terminal:'HIBIKI_FULL_WIDTH_TABLE_REFERENCE_RAW_PENDING_INDEPENDENT',outputs,sourceSHA:await recoverySha(canonical.canonicalText),ordinaryA0A1Hold:hold,ordinaryDxfExact:true,oldSvgA0A1Exact:true,primaryPlanRendered:false,drawingSetComplete:false,jisCertification:false,physicalAdmission:false},null,2)+'\n',{flag:'wx'});
});
