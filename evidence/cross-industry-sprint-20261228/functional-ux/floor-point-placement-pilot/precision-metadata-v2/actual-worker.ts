/** Exact archived YORU B native → explicit V2 metadata output only. Private actual evidence worker. */
import {describe,it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {parseDocument} from './storage';
import {jsonBlob,svgBlob,dxfBlob,fixturesCsvBlob,zonesCsvBlob} from './exporters';
import {fixtureSpecificationAuditCsvBlob} from './fixtureSpecificationAudit';
const sha=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
const SELF='src/lib/fixtureProjectionMetadataV2.actual.test.ts';
const INPUT:Record<string,string>={
 'json':'e37f39a54ad750f62be4f0a57b906ce9bc62a0d2c383a5be60be8c61d6bf1d93',
 'svg':'2cb52cb0cde434796771391c485ec9a92c0c0a2f186204c31d5f6ce850a7ae41',
 'dxf':'54839cc8cf0f8b66e8c23dc2f8b5252561d9cb264978e3dc4a346c6486c1e0e9',
 'fixtures.csv':'f55d12fdf2d848e05f386af5ceeecb82d3b23e3011b5071af477245f12de1354',
 'zones.csv':'31aa881153c4922833cbe030fb2185670dbbf7572983dc8477ab67a48461564b',
 'specifications.csv':'1ccc94aa2e83089bd999491183db92c49aa8c1d0428af419efba71c7bceb2fc3',
};
function inventory(){
 const root=process.cwd(),rows:Array<[string,number,string]>=[];
 function walk(p:string){for(const e of readdirSync(p,{withFileTypes:true})){const q=resolve(p,e.name);if(e.isDirectory())walk(q);else if(e.isFile()){const k=relative(root,q).replaceAll('\\','/');if(k!==SELF){const b=readFileSync(q);rows.push([k,b.length,sha(b)]);}}else throw Error('source nonregular '+q);}}
 walk(resolve(root,'src'));rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);return [rows.length,sha(rows.map(([p,n,h])=>p+'\0'+n+'\0'+h+'\n').join(''))];
}
describe('private actual YORU precision metadata V2 A0/B/A1',()=>{
 it('historical native ordinary six exact; explicit SVG/DXF only metadata',async()=>{
  const source=inventory(),expected=process.env.FLOOR_POINT_PRECISION_V2_SOURCE;
  expect([JSON.stringify([1266,'3e32f44a9a293280751acb9b2706e2743fb64a7e7d6147646696bb5f1f834be3']),JSON.stringify([1279,'8323a861ff779c71213a355d37377e5eb68854d93838fa83d235d0915c46d3ec'])]).toContain(JSON.stringify(source));
  expect(source[1]).toBe(expected);
  const inDir=process.env.FLOOR_POINT_PRECISION_V2_INPUT,out=process.env.FLOOR_POINT_PRECISION_V2_OUT;
  expect(inDir).toMatch(/^\/tmp\/[A-Za-z0-9_.-]+$/);expect(out).toMatch(/^\/tmp\/[A-Za-z0-9_.-]+$/);
  if(!inDir||!out||existsSync(out))throw Error('fresh output required');
  const originals=Object.fromEntries(Object.entries(INPUT).map(([ext,h])=>{const b=readFileSync(resolve(inDir,'B.'+ext));expect(sha(b)).toBe(h);return [ext,b];}));
  const d=parseDocument(originals.json!.toString('utf8'));if(!d)throw Error('source parse failed');
  expect(d.project.id).toBe('business-sample-fictional-ramen-yoru');expect(d.fixtures).toHaveLength(25);expect(d.assets).toHaveLength(12);
  expect(d.fixtures.find(f=>f.id==='private-floor-point-cad-hr-001')).toMatchObject({x:4.4001,y:1.8587,width:1.2,depth:.683,height:1.91,rotation:0});
  mkdirSync(out);const receipt:Record<string,unknown>={terminal:'HOLD',source,sourceNativeSHA:INPUT.json,sourceOriginals:INPUT,outputs:{},scope:'offline ordinary exact and optional SVG/DXF metadata only; not actual CAD application/import certification'};
  const save=()=>writeFileSync(resolve(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');save();
  try{
   const before=JSON.stringify(d);
   for(const arm of ['A0','B','A1'] as const){
    const opt=arm==='B'?{levelId:'level_ground',fixtureProjectionMetadata:'source-aabb-decimal-v2' as const}:{levelId:'level_ground'};
    const outputs={json:jsonBlob(d),svg:await svgBlob(d,opt),dxf:dxfBlob(d,opt),'fixtures.csv':fixturesCsvBlob(d,{levelId:'level_ground'}),'zones.csv':zonesCsvBlob(d,{levelId:'level_ground'}),'specifications.csv':fixtureSpecificationAuditCsvBlob(d,{levelId:'level_ground'})};
    for(const [ext,blob]of Object.entries(outputs)){
     const b=Buffer.from(await blob.arrayBuffer());const name=arm+'.'+ext;writeFileSync(resolve(out,name),b,{flag:'wx'});
     (receipt.outputs as Record<string,unknown>)[name]={bytes:b.length,sha256:sha(b)};save();
     if(arm!=='B'||(ext!=='svg'&&ext!=='dxf'))expect(b,name).toEqual(originals[ext]);
    }
    expect(JSON.stringify(d)).toBe(before);
   }
   expect(inventory()).toEqual(source);receipt.terminal='OFFLINE_V2_METADATA_ACTUAL_RAW_ONLY_PENDING_INDEPENDENT';save();
  }catch(e){receipt.failure=String(e);save();throw e;}
 },110000);
});
