import {it,expect} from 'vitest';
import {createHash} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {parseDocument} from './storage';
import {fixturesCsvBlob,zonesCsvBlob} from './exporters';
const ROOT='/workspace/scratch/ccdb7c42ce26/east-court-native-proof-1239-private';
const OUT='/tmp/cafe-east-court-dense-schedule-csv-blob-baseline-v3';
const OLD='/tmp/cafe-east-court-native-proof-v1';
const CAND='/tmp/cafe-east-court-dense-schedule-native-1242-actual-v2';
const sha=(b:Buffer|string)=>createHash('sha256').update(b).digest('hex');
const pin=(p:string,h:string)=>{const b=readFileSync(p);expect(sha(b)).toBe(h);return b};
it('actual old adopted source CSV Blob bytes, distinct archived text transport',async()=>{
 expect(process.cwd()).toBe(ROOT);expect(process.env.FP_DENSE_CSV_BASELINE_OUT).toBe(OUT);expect(existsSync(OUT)).toBe(false);
 pin(join(ROOT,'src/lib/planSvg.ts'),'9602561cfda659f56f4055710c6a39f9cf39f6aa0fa06b50c4052189f691a50a');
 pin(join(ROOT,'src/lib/exporters.ts'),'e4f0add33aadb472d8b1ed37d47b2ccc9c0c6949b87fe2339f6513086aca0a2b');
 const raw=pin('/tmp/cafe-east-court-v1.floorplan.json','a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c');
 const d=parseDocument(raw.toString('utf8'));if(!d)throw Error('old parse rejected');
 const before=JSON.stringify(d);
 mkdirSync(OUT);
 const records=[];
 for(const [name,b,oldHash,candidateHash] of [
  ['fixtures.csv',fixturesCsvBlob(d,{levelId:'level_ground'}),'7e1e986691a0bc16dcef3037eaa5153d954b516d277a5da0f1dbe2fba33c11fd','3a72af9a817af94ee80e5227c3ad45438745f1bea59699d78e2440e1c415c6c9'],
  ['zones.csv',zonesCsvBlob(d,{levelId:'level_ground'}),'b84d54072bdcb46079ded01a7ebe42d2622d890cffa5311b5f3b2026f4ee30bc','4f9bc826d64092639dedb40e9033a987391eeebaa48bb86b618e6414aadbd7ba']
 ] as const){
  const old=pin(join(OLD,name),oldHash),candidate=pin(join(CAND,name),candidateHash);
  const rawBlob=Buffer.from(await b.arrayBuffer()),textTransport=Buffer.from(await b.text(),'utf8');
  writeFileSync(join(OUT,name),rawBlob,{flag:'wx'});
  writeFileSync(join(OUT,name+'.decoded-text'),textTransport,{flag:'wx'});
  records.push({name,rawSha:sha(rawBlob),rawBytes:rawBlob.length,oldTextSha:sha(old),candidateSha:sha(candidate),rawExactCandidate:rawBlob.equals(candidate),oldTextExact:textTransport.equals(old),onlyBom:rawBlob.equals(Buffer.concat([Buffer.from([0xef,0xbb,0xbf]),old]))});
 }
 const ok=records.every(r=>r.rawExactCandidate&&r.oldTextExact&&r.onlyBom)&&before===JSON.stringify(d);
 writeFileSync(join(OUT,'receipt.json'),JSON.stringify({terminal:ok?'PASS_OLD_SOURCE_ACTUAL_CSV_BLOB_RAW_AND_TEXT_TRANSPORT_ONLY':'HOLD_OLD_SOURCE_CSV_BLOB',records,sourceImmutable:before===JSON.stringify(d)},null,2)+'\n',{flag:'wx'});expect(ok).toBe(true);
});
