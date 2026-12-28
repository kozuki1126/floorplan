/** Separate native export source diagnostic; no DOM/public UI or renderer. */
import {test} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {parseDocument} from '../../src/lib/storage';
import {buildPlanSvg} from '../../src/lib/planSvg';
import {jsonBlob,dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../../src/lib/exporters';
import {walkthroughSourceCanonicalV1} from '../../src/lib/walkthroughPlanV1';
import {verifySource} from './contract.mjs';
const ROOT='/tmp/offline-cg-source-localmart-industry-1255';
const A='/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json';

const H=(x:Uint8Array|string)=>createHash('sha256').update(x).digest('hex');
test('current 1255 LOCAL MART original native CAD A0/A1',async()=>{
 const out=process.env.FP_LOCALMART_CAD_OUT;assert(out&&/^\/tmp\/localmart-industry-1255-cad-[a-z0-9-]+$/.test(out)&&!existsSync(out));assert.equal(process.cwd(),ROOT);
 const inv=verifySource(ROOT);assert.equal(inv.files,1255);assert.equal(inv.sha256,'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb');
 mkdirSync(out);const report:any={terminal:'HOLD',scope:'native direct CAD/export only, not UI/renderer',sourceInventory:inv,arms:[],ordinaryUiAdmission:false,rendererAdmission:false};
 const save=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(report,null,2)+'\n');save();
 try{
  for(const arm of ['A0','A1']){
   const path=A;const raw=readFileSync(path);const sha=H(raw);assert.equal(sha,'c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0');
   const doc=parseDocument(raw.toString('utf8'));assert(doc&&doc.version===4);const canon=walkthroughSourceCanonicalV1(doc);assert(canon&&H(canon)==='71c0b53f8dfe0a62960cdffbc367381b9b32fcc7e16e83951a697e21097ac068');const before=JSON.stringify(doc);assert.deepEqual(parseDocument(before),doc);
   assert.equal(doc.fixtures.length,21);assert.equal(doc.assets.length,10);assert.equal(doc.walls.length,6);assert.equal(doc.openings.length,5);assert.equal(doc.zones.length,8);
   const dir=join(out,arm);mkdirSync(dir);const outputs:Record<string,Uint8Array>={'plan.svg':Buffer.from(buildPlanSvg(doc,{levelId:'level_ground',drawingScaleMode:'jis',respectLayerVisibility:false}))};
   for(const [name,blob] of Object.entries({'plan.dxf':dxfBlob(doc,{levelId:'level_ground'}),'fixtures.csv':fixturesCsvBlob(doc,{levelId:'level_ground'}),'zones.csv':zonesCsvBlob(doc,{levelId:'level_ground'}),'native.json':jsonBlob(doc)}))outputs[name]=new Uint8Array(await blob.arrayBuffer());
   for(const [name,bytes] of Object.entries(outputs))writeFileSync(join(dir,name),bytes,{flag:'wx'});
   assert.equal(JSON.stringify(doc),before);assert.equal(H(readFileSync(path)),sha);assert.deepEqual(verifySource(ROOT),inv);
   report.arms.push({arm,nativeSha:sha,parsedSha:H(before),outputs:Object.fromEntries(Object.entries(outputs).map(([k,v])=>[k,{sha256:H(v),bytes:v.length}]))});save();
  }
  for(const name of ['plan.svg','plan.dxf','fixtures.csv','zones.csv','native.json'])assert(readFileSync(join(out,'A0',name)).equals(readFileSync(join(out,'A1',name))),'A0/A1 exact '+name);
  report.terminal='LOCALMART_1255_NATIVE_CAD_A0_A1_EXACT_CAPTURE_ONLY';save();
 }catch(e){report.error=String(e);save();throw e;}
},120000);
