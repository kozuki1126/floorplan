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
const ROOT='/tmp/offline-cg-source-localmart-ceil1-industry-1255';
const A='/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/fictional-retail-tenant-convenience-20261227/localmart.floorplan.json';

const B='/tmp/localmart-ceil1-industry-1255.floorplan.json';
const H=(x:Uint8Array|string)=>createHash('sha256').update(x).digest('hex');
test('current 1255 LOCAL MART CEIL1 CAD A0/B/A1',async()=>{
 const out=process.env.FP_LOCALMART_CAD_OUT;assert(out&&/^\/tmp\/localmart-industry-1255-cad-[a-z0-9-]+$/.test(out)&&!existsSync(out));assert.equal(process.cwd(),ROOT);
 const inv=verifySource(ROOT);assert.equal(inv.files,1255);assert.equal(inv.sha256,'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb');
 mkdirSync(out);const report:any={terminal:'HOLD',scope:'native direct CAD/export only, not UI/renderer',sourceInventory:inv,arms:[],ordinaryUiAdmission:false,rendererAdmission:false};
 const save=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(report,null,2)+'\n');save();
 try{
  for(const arm of ['A0','B','A1']){
   const path=arm==='B'?B:A;const raw=readFileSync(path);const sha=H(raw);assert.equal(sha,arm==='B'?'65ac124202139d34ff6a516cdc28ddf3b2662f7e0be87c667bfb72d0a923cc6a':'c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0');
   const doc=parseDocument(raw.toString('utf8'));assert(doc&&doc.version===4);const canon=walkthroughSourceCanonicalV1(doc);assert(canon&&H(canon)===(arm==='B'?'5c1eee47134d7ef826283c9540f33eaa2a96b1fd8a8ef1dd9f23f07aa9184d61':'71c0b53f8dfe0a62960cdffbc367381b9b32fcc7e16e83951a697e21097ac068'));const before=JSON.stringify(doc);assert.deepEqual(parseDocument(before),doc);
   assert.equal(doc.fixtures.length,21);assert.equal(doc.assets.length,10);assert.equal(doc.walls.length,6);assert.equal(doc.openings.length,5);assert.equal(doc.zones.length,8);assert.equal(doc.ceilings.length,arm==='B'?1:0);const inverse={...doc,ceilings:[]};const original=parseDocument(readFileSync(A,'utf8'));assert(original);
   // Keep own keys carrying undefined: JSON.parse(JSON.stringify(doc)) erases them.
   // Compare actual parsed native shape/value directly, including undefined keys, then canonical source too.
   assert.deepEqual(inverse,original);assert.equal(walkthroughSourceCanonicalV1(inverse),walkthroughSourceCanonicalV1(original));
   const undefinedPaths=(o:unknown,p:string='root'):string[]=>o!==null&&typeof o==='object'?Object.keys(o).flatMap(k=>{const v=(o as Record<string,unknown>)[k];const path=p+'/'+k;return v===undefined?[path]:undefinedPaths(v,path);}):[];
   const shape=undefinedPaths(inverse).sort();assert.deepEqual(shape,undefinedPaths(original).sort());report.undefinedOwnKeyProof={count:shape.length,paths:shape,exactParsedInverse:true};if(arm==='B'){const block="\"ceilings\": [\n    {\n      \"depth\": 9.6,\n      \"elevation\": 2.64,\n      \"id\": \"ceiling-mart-fitout-reference-ceil1\",\n      \"levelId\": \"level_ground\",\n      \"locked\": false,\n      \"materialId\": \"mat_ceiling_white\",\n      \"name\": \"架空店舗内装天井 FL2640（設計仮定）\",\n      \"thickness\": 0.06,\n      \"width\": 10.8,\n      \"x\": 0,\n      \"y\": 0\n    }\n  ]";assert(raw.toString('utf8').split(block).length===2&&Buffer.from(raw.toString('utf8').replace(block,'"ceilings": []')).equals(readFileSync(A)));}
   const dir=join(out,arm);mkdirSync(dir);const outputs:Record<string,Uint8Array>={'plan.svg':Buffer.from(buildPlanSvg(doc,{levelId:'level_ground',drawingScaleMode:'jis',respectLayerVisibility:false}))};
   for(const [name,blob] of Object.entries({'plan.dxf':dxfBlob(doc,{levelId:'level_ground'}),'fixtures.csv':fixturesCsvBlob(doc,{levelId:'level_ground'}),'zones.csv':zonesCsvBlob(doc,{levelId:'level_ground'}),'native.json':jsonBlob(doc)}))outputs[name]=new Uint8Array(await blob.arrayBuffer());
   for(const [name,bytes] of Object.entries(outputs))writeFileSync(join(dir,name),bytes,{flag:'wx'});
   assert.equal(JSON.stringify(doc),before);assert.equal(H(readFileSync(path)),sha);assert.deepEqual(verifySource(ROOT),inv);
   report.arms.push({arm,nativeSha:sha,parsedSha:H(before),outputs:Object.fromEntries(Object.entries(outputs).map(([k,v])=>[k,{sha256:H(v),bytes:v.length}]))});save();
  }
  for(const name of ['plan.svg','plan.dxf','fixtures.csv','zones.csv','native.json'])assert(readFileSync(join(out,'A0',name)).equals(readFileSync(join(out,'A1',name))),'A0/A1 exact '+name);
  for(const name of ['fixtures.csv','zones.csv'])assert(readFileSync(join(out,'A0',name)).equals(readFileSync(join(out,'B',name))),'all unchanged source fixture/zone schedules '+name);
  const A0=JSON.parse(readFileSync(join(out,'A0','native.json'),'utf8')),B0=JSON.parse(readFileSync(join(out,'B','native.json'),'utf8'));assert.equal(B0.ceilings.length,1);B0.ceilings=[];assert.deepEqual(B0,A0,'native output reverse only exact new ceiling');
  const ax=readFileSync(join(out,'A0','plan.svg'),'utf8'),bx=readFileSync(join(out,'B','plan.svg'),'utf8');assert(!ax.includes('data-ceiling-id="ceiling-mart-fitout-reference-ceil1"'));assert.equal((bx.match(/data-ceiling-id="ceiling-mart-fitout-reference-ceil1"/g)||[]).length,1);assert(bx.includes('FL+2.64m')&&bx.includes('t=60mm'),'explicit CAD ceiling name/FL/thickness schedule');report.terminal='LOCALMART_1255_CEIL1_NATIVE_CAD_A0_B_A1_CAPTURE_INDEPENDENT_DXF_SVG_PENDING';save();
 }catch(e){report.error=String(e);save();throw e;}
},120000);
