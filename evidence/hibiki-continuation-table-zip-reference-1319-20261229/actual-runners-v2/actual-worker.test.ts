import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
import JSZip from 'jszip';
import {parseDocument} from '../src/lib/storage';
import {captureCanonicalDocument} from '../src/lib/a3RecoveryCanonicalSource';
import {buildPlanSvg} from '../src/lib/planSvg';
import {dxfBlob} from '../src/lib/exporters';
import {prepareContinuationScheduleReferenceZipV1,ORDINARY_CONTINUATION_HOLD_V1} from '../src/lib/continuationScheduleReferenceZipV1';
const STAGE=process.cwd(),OUT='/tmp/hibiki-continuation-zip-1319-actual';
const PIN='1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd',SOURCE=[1319,'dd81411d4f5fb30af80605f0bc359558c5583921328d6c9abf135c324a6f05eb'];
const H=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
function inv(){const rows:Array<[string,number,string]>=[];function walk(p:string){for(const e of readdirSync(p,{withFileTypes:true})){const q=resolve(p,e.name);if(e.isDirectory())walk(q);else if(e.isFile()){const b=readFileSync(q);rows.push([relative(STAGE,q),b.length,H(b)]);}else throw Error('source nonregular '+q)}}walk(STAGE+'/src');rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);return [rows.length,H(rows.map(([p,n,h])=>p+'\0'+n+'\0'+h+'\n').join(''))]}
it('actual exact HIBIKI continuation ZIP, no primary',async()=>{
 expect(inv()).toEqual(SOURCE);for(const role of ['stage','target','app-tsc','node-tsc']){const p='/tmp/hibiki-continuation-zip-1319-'+role+'.json';const r=JSON.parse(readFileSync(p,'utf8'));expect(r.source).toEqual(SOURCE);expect(r.sourceExact).toBe(true);if(role!=='stage'){expect(r.actualExit).toBe(0);expect(H(readFileSync('/tmp/hibiki-continuation-zip-1319-'+role+'.log'))).toBe(r.logSHA)}}
 if(existsSync(OUT))throw Error('fresh directory required');
 const raw=readFileSync(STAGE+'/assets/samples/fictional-projects/hibiki-original.floorplan.json');expect(H(raw)).toBe(PIN);
 const d=parseDocument(raw.toString('utf8'));if(!d)throw Error('native parse HOLD');
 const before=captureCanonicalDocument(d);if(!before)throw Error('source capture HOLD');
 expect(d.project.id).toBe('fictional-mini-super-hibiki-20261227');expect(d.zones).toHaveLength(9);expect(d.openings).toHaveLength(7);
 mkdirSync(OUT);const receipt:Record<string,unknown>={terminal:'HOLD',source:SOURCE,nativeInputSHA:PIN,canonicalSHA:H(before.canonicalText),outputs:{},primaryPlanRendered:false,drawingSetComplete:false,jisCertification:false,physicalAdmission:false,publicExport:false};
 const save=()=>writeFileSync(OUT+'/receipt.json',JSON.stringify(receipt,null,2)+'\n');save();
 const put=(name:string,b:Uint8Array|string)=>{const raw=typeof b==='string'?Buffer.from(b,'utf8'):b;writeFileSync(OUT+'/'+name,raw,{flag:'wx'});(receipt.outputs as Record<string,unknown>)[name]={bytes:raw.length,sha256:H(raw)};save()};
 const ordinaryHold=()=>{try{buildPlanSvg(d,{levelId:'level_ground'})}catch(e){if(e instanceof Error&&e.message===ORDINARY_CONTINUATION_HOLD_V1)return e.message;throw e}throw Error('ordinary negative unexpectedly absent')};
 try{
  receipt.ordinaryA0Hold=ordinaryHold();put('source.canonical.json',before.canonicalText);
  const a=Buffer.from(await dxfBlob(d,{levelId:'level_ground'}).arrayBuffer());put('A0-ordinary.dxf',a);
  const r=await prepareContinuationScheduleReferenceZipV1(d,'level_ground',true);if(!r.ok)throw Error(r.issue);
  expect(r.terminal).toBe('CONTINUATION_SCHEDULE_ZIP_REFERENCE_ONLY');expect(r.primaryPlanRendered).toBe(false);expect(r.drawingSetComplete).toBe(false);
  expect(r.memberNames).toEqual(['README.txt','manifest.json','sheets/A-01-Z01.svg','sheets/A-01-O01.svg']);expect(H(r.archive)).toBe(r.archiveSha256);
  put('continuation-reference.zip',r.archive);
  const zip=await JSZip.loadAsync(r.archive,{checkCRC32:true});expect(Object.keys(zip.files)).toEqual(r.memberNames);mkdirSync(OUT+'/sheets');
  for(const name of r.memberNames){const f=zip.file(name);if(!f)throw Error('ZIP member missing');put(name,await f.async('uint8array'));}
  expect(JSON.parse(readFileSync(OUT+'/manifest.json','utf8'))).toEqual(r.manifest);
  receipt.ordinaryA1Hold=ordinaryHold();const a1=Buffer.from(await dxfBlob(d,{levelId:'level_ground'}).arrayBuffer());put('A1-ordinary.dxf',a1);expect(a1).toEqual(a);
  expect(captureCanonicalDocument(d)).toEqual(before);expect(inv()).toEqual(SOURCE);
  receipt.terminal='HIBIKI_CONTINUATION_ZIP_RAW_ONLY_PENDING_INDEPENDENT';save();
 }catch(e){receipt.failure=String(e);save();throw e}
},110000);
