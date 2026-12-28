/** Private actual standalone schedule SVGs from exact HIBIKI source. No primary plan, no browser/raster. */
import {describe,it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,existsSync,readdirSync} from 'node:fs';
import {resolve,relative} from 'node:path';
import {createHash} from 'node:crypto';
import {parseDocument} from './storage';
import {canonicalDocumentJson} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {dxfBlob} from './exporters';
import {buildContinuationScheduleSvgsV1} from './continuationDrawingSetScheduleSvgV1';
const SELF='src/lib/continuationDrawingSetScheduleSvgV1.actual.test.ts';
const INPUT='1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd';
const HOLD='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）';
const sha=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
function inventory(){
 const root=process.cwd(),rows:Array<[string,number,string]>=[];
 function walk(p:string){for(const e of readdirSync(p,{withFileTypes:true})){const q=resolve(p,e.name);if(e.isDirectory())walk(q);else if(e.isFile()){const k=relative(root,q).replaceAll('\\','/');if(k!==SELF){const b=readFileSync(q);rows.push([k,b.length,sha(b)]);}}else throw Error('source nonregular '+q);}}
 walk(resolve(root,'src'));rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);return [rows.length,sha(rows.map(([p,n,h])=>p+'\0'+n+'\0'+h+'\n').join(''))];
}
describe('private actual HIBIKI standalone continuation schedule SVG raw evidence',()=>{
 it('actual schedule-only files generated; original ordinary A0/A1 SVG HOLD and DXF byte exact',async()=>{
  const source=inventory(),expected=process.env.CONTINUATION_SVG_SOURCE;
  expect([JSON.stringify([1281,'a9cd27aa6aa2f4a0e06f8971ec8c840ed967e6848cec2973a9af3234e3251853']),JSON.stringify([1284,'e48943333648f2e245fd432933d96ab05deb106b714e3ad7eba16de1079ecaeb'])]).toContain(JSON.stringify(source));expect(source[1]).toBe(expected);
  const out=process.env.CONTINUATION_SVG_OUT;expect(out).toMatch(/^\/tmp\/[A-Za-z0-9_.-]+$/);if(!out||existsSync(out))throw Error('fresh output required');
  const raw=readFileSync(resolve('evidence/fictional-bakery-foodretail-20261227/food-retail.project.json'));
  expect(sha(raw)).toBe(INPUT);const d=parseDocument(raw.toString('utf8'));if(!d)throw Error('source parser rejected');
  expect(d.project.id).toBe('fictional-mini-super-hibiki-20261227');expect(d.zones).toHaveLength(9);expect(d.openings).toHaveLength(7);
  const before=canonicalDocumentJson(d);mkdirSync(out);
  const receipt:Record<string,unknown>={terminal:'HOLD',source,sourceInputSHA:INPUT,canonicalSourceSHA:sha(before),outputs:{},ordinaryA0Hold:null,ordinaryA1Hold:null,scope:'Standalone actual continuation schedule SVGs only. Primary drawing not generated, no complete drawing set, no raster/PDF/browser/physical admission.'};
  const save=()=>writeFileSync(resolve(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');save();
  const put=(name:string,b:Buffer)=>{writeFileSync(resolve(out,name),b,{flag:'wx'});(receipt.outputs as Record<string,unknown>)[name]={bytes:b.length,sha256:sha(b)};save();};
  function ordinaryHold(){try{buildPlanSvg(d!,{levelId:'level_ground'});}catch(e){if(e instanceof Error&&e.message===HOLD)return e.message;throw e;}throw Error('legacy HOLD unexpectedly absent');}
  try{
   receipt.ordinaryA0Hold=ordinaryHold();save();
   const a=Buffer.from(await dxfBlob(d,{levelId:'level_ground'}).arrayBuffer());put('A0-ordinary.dxf',a);
   const rendered=await buildContinuationScheduleSvgsV1(d,'level_ground');if(!rendered.ok)throw Error(rendered.issue);
   expect(rendered.terminal).toBe('CONTINUATION_SCHEDULE_SVG_REFERENCE_ONLY');
   expect(rendered.manifest.source.documentSHA256).toBe(sha(before));expect(rendered.manifest.counts.nativeZones).toBe(9);expect(rendered.manifest.counts.nativeOpenings).toBe(7);
   for(const f of rendered.files){expect(f.filename).toMatch(/^A-01-[ZO]\d{2,3}\.svg$/);const b=Buffer.from(f.svg,'utf8');expect(sha(b)).toBe(f.sha256);put(f.filename,b);}
   put('schedule-manifest.json',Buffer.from(JSON.stringify(rendered.manifest,null,2)+'\n'));
   receipt.ordinaryA1Hold=ordinaryHold();save();
   const a1=Buffer.from(await dxfBlob(d,{levelId:'level_ground'}).arrayBuffer());put('A1-ordinary.dxf',a1);expect(a1).toEqual(a);
   expect(canonicalDocumentJson(d)).toBe(before);expect(inventory()).toEqual(source);
   receipt.terminal='CONTINUATION_SCHEDULE_SVG_RAW_ONLY_PENDING_INDEPENDENT';save();
  }catch(e){receipt.failure=String(e);save();throw e;}
 },110000);
});
