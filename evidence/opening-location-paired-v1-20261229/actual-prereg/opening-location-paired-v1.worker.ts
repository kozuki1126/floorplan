import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,existsSync,renameSync} from 'node:fs';
import {join,relative,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {parseDocument} from '../src/lib/storage';
import {buildPlanSvg} from '../src/lib/planSvg';
import {buildOpeningLocationReferenceSheetV1} from '../src/lib/openingLocationReferenceSheetV1';
import {buildOpeningLocationPairedDrawingSetV1} from '../src/lib/openingLocationPairedDrawingSetV1';
import {jsonBlob,dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../src/lib/exporters';
import type {FloorplanDocument} from '../src/types';
const H=(b:Buffer|string|Uint8Array)=>createHash('sha256').update(b).digest('hex');
const root=process.cwd(),out=process.env.FP_OPENING_PAIR_OUT??'';
const expected=[1305,'0377c86f2a0b1fca288e77bb7732ef326b441bbea65ae9cdf752d30f26766dc5'];
const priorRoot='/tmp/opening-location-reference-actual-v1';
const priorSrc=[1303,'ecec28f0e2c1d64754c45681f9ecbd621df65d0e9b81089af3ce5205056c9635'];
const priorReceiptSHA='d8e8f137bcb1626d6e89043a3b84f745bd2ec16db670c9530ff4b946f157ff30';
const priorCompareSHA='b1b22971f612873f0e93ddfa904f51b7b2ad1cb4f397ea3ff772ff8729a454e9';
const cases=[
 {id:'fos6',path:'/tmp/localmart-fos6-variant-v1.floorplan.json',sha:'7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25'},
 {id:'wallpair',path:'/tmp/localmart-fos-wall-pair-variant-v2.floorplan.json',sha:'91bf8bd6fa56dcffd7c53db7d3d22ba99e2acafb739ad932712c4fbe9aec78df'}
];
const options={levelId:'level_ground',drawingScaleMode:'jis' as const,respectLayerVisibility:false};
function inventory(){
 const paths:string[]=[];const walk=(p:string)=>{for(const e of readdirSync(p)){const f=join(p,e),s=lstatSync(f);expect(s.isSymbolicLink()).toBe(false);if(s.isDirectory())walk(f);else{expect(s.isFile()).toBe(true);expect(s.nlink).toBe(1);paths.push(f);}}};walk(join(root,'src'));
 const h=createHash('sha256');for(const f of paths.sort()){const b=readFileSync(f);h.update(relative(root,f)+'\0'+b.length+'\0'+H(b)+'\n');}return [paths.length,h.digest('hex')];
}
const record=(b:Uint8Array)=>({bytes:b.length,sha256:H(b)});
type FileWitness={bytes:number;sha256:string};
const names=['ordinary-plan.svg','plan.dxf','fixtures.csv','zones.csv','native.json'];
async function ordinary(doc:FloorplanDocument){
 const out:Record<string,Uint8Array>={'ordinary-plan.svg':Buffer.from(buildPlanSvg(doc,options))};
 for(const [name,blob]of Object.entries({'plan.dxf':dxfBlob(doc,{levelId:options.levelId}),'fixtures.csv':fixturesCsvBlob(doc,{levelId:options.levelId}),'zones.csv':zonesCsvBlob(doc,{levelId:options.levelId}),'native.json':jsonBlob(doc)}))out[name]=new Uint8Array(await blob.arrayBuffer());
 return out;
}
function exactPrior(files:Record<string,Uint8Array>,folder:string,old:Record<string,FileWitness>){
 for(const n of names){const b=readFileSync(join(folder,n));expect(record(b)).toEqual(old[n]);expect(Buffer.from(files[n]!).equals(b)).toBe(true);}
}
function noFiles(r:Awaited<ReturnType<typeof buildOpeningLocationPairedDrawingSetV1>>){
 expect(r.ok).toBe(false);expect(r.pairComplete).toBe(false);expect(r.drawingSetComplete).toBe(false);
 expect(Object.hasOwn(r,'primarySvg')).toBe(false);expect(Object.hasOwn(r,'detailSvg')).toBe(false);expect(Object.hasOwn(r,'manifest')).toBe(false);
 return !r.ok?r.issue:'unexpected';
}
it('actual paired drawing reference, pinned FOS6 and Wallpair native; all files atomically written only after all gates',async()=>{
 expect(out.startsWith('/tmp/opening-location-paired-actual-')).toBe(true);expect(resolve(out)).toBe(out);expect(existsSync(out)).toBe(false);
 expect(inventory()).toEqual(expected);
 const oldReceipt=readFileSync(join(priorRoot,'receipt.json'));expect(H(oldReceipt)).toBe(priorReceiptSHA);
 const predecessor=JSON.parse(oldReceipt.toString('utf8'))as {terminal:string;source:unknown;cases:{id:string;nativeSHA:string;files:Record<string,FileWitness>}[]};
 expect(predecessor.terminal).toBe('OPENING_LOCATION_REFERENCE_SVG_ACTUAL_WRITTEN_ONLY');expect(predecessor.source).toEqual(priorSrc);
 const cmp=readFileSync('/tmp/offline-cg-source-package-opening-location-reference-1303-v1-compare.log');expect(H(cmp)).toBe(priorCompareSHA);expect(JSON.parse(cmp.toString('utf8')).terminal).toBe('OPENING_LOCATION_REFERENCE_SVG_ACTUAL_PASS_ONLY');
 mkdirSync(out);
 const receipt:Record<string,unknown>={terminal:'HOLD',source:expected,priorSource:priorSrc,priorReceiptSHA,priorCompareSHA,cases:[],negative:[],pairComplete:false,drawingSetComplete:false,physicalAdmission:false,ordinaryAdmission:false};
 const save=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');save();
 // No output folder for negatives and no public files before both positive pairs pass.
 const staged:{caseId:string;files:Record<string,Uint8Array>;witness:unknown}[]=[];
 try{
  for(const c of cases){
   const raw=readFileSync(c.path);expect(H(raw)).toBe(c.sha);const doc=parseDocument(raw.toString('utf8'));if(!doc)throw Error('native parse HOLD');
   const before=JSON.stringify(doc),old=predecessor.cases.find(x=>x.id===c.id)!;expect(old.nativeSHA).toBe(c.sha);
   const folder=join(priorRoot,c.id);
   const a0=await ordinary(doc);exactPrior(a0,folder,old.files);
   const standalone=await buildOpeningLocationReferenceSheetV1(doc,options.levelId);if(!standalone.ok)throw Error(c.id+' standalone:'+standalone.issue);
   expect(record(Buffer.from(standalone.svg))).toEqual(old.files['opening-location.svg']);
   expect(Buffer.from(standalone.svg).equals(readFileSync(join(folder,'opening-location.svg')))).toBe(true);
   const priorManifest=Buffer.from(JSON.stringify(standalone.manifest,null,2)+'\n');
   expect(record(priorManifest)).toEqual(old.files['opening-location-manifest.json']);
   expect(priorManifest.equals(readFileSync(join(folder,'opening-location-manifest.json')))).toBe(true);
   const result=await buildOpeningLocationPairedDrawingSetV1(doc,options.levelId);
   if(!result.ok)throw Error(c.id+' pair:'+result.issue);
   expect(result.pairComplete).toBe(true);expect(result.drawingSetComplete).toBe(false);expect(result.physicalAdmission).toBe(false);
   expect(result.manifest.files.map(x=>x.name)).toEqual(['FP-01.svg','FP-01-O01.svg']);
   expect(result.manifest.openings.map(x=>x.openingId)).toEqual(doc.openings.map(x=>x.id));
   expect(result.manifest.primaryExactInverse).toBe(true);expect(result.manifest.detailExactInverse).toBe(true);
   expect(result.manifest.ordinaryPrimarySHA256).toBe(H(a0['ordinary-plan.svg']!));expect(result.manifest.standaloneDetailSHA256).toBe(H(standalone.svg));
   const repeat=await buildOpeningLocationPairedDrawingSetV1(doc,options.levelId);expect(repeat).toEqual(result);
   const a1=await ordinary(doc);exactPrior(a1,folder,old.files);
   for(const n of names)expect(Buffer.from(a1[n]!).equals(Buffer.from(a0[n]!))).toBe(true);
   const buffers:Record<string,Uint8Array>={'input.floorplan.json':raw,'FP-01.svg':Buffer.from(result.primarySvg),'FP-01-O01.svg':Buffer.from(result.detailSvg),'manifest.json':Buffer.from(JSON.stringify(result.manifest,null,2)+'\n')};
   for(const f of result.manifest.files)expect(record(buffers[f.name]!)).toEqual({bytes:f.bytes,sha256:f.sha256});
   for(const n of names){buffers['ordinary-A0/'+n]=a0[n]!;buffers['ordinary-A1/'+n]=a1[n]!;}
   expect(JSON.stringify(doc)).toBe(before);expect(H(readFileSync(c.path))).toBe(c.sha);
   const first=doc.openings[0]!;
   const negatives:[string,FloorplanDocument][]=[
    ['missing-host',{...doc,openings:[{...first,hostWallId:'missing'},...doc.openings.slice(1)]}],
    ['duplicate-id',{...doc,openings:[first,first,...doc.openings.slice(2)]}],
    ['clamped-offset',{...doc,openings:[{...first,offset:-10},...doc.openings.slice(1)]}],
    ['passage',{...doc,openings:[{...first,kind:'passage'},...doc.openings.slice(1)]}],
    ['missing-fifth',{...doc,openings:doc.openings.slice(1)}],
    ['width-unsafe-title',{...doc,project:{...doc.project,name:'幅が確保できない非常に長い計画名'.repeat(7)}}],
   ];
   for(const [id,n]of negatives){const snapshot=JSON.stringify(n);const issue=noFiles(await buildOpeningLocationPairedDrawingSetV1(n,options.levelId));expect(JSON.stringify(n)).toBe(snapshot);(receipt.negative as unknown[]).push({case:c.id,id,issue,outputFiles:0});}
   const stale=parseDocument(raw.toString('utf8'))!;const staleRun=buildOpeningLocationPairedDrawingSetV1(stale,options.levelId);stale.updatedAt='2026-12-29T00:00:00.000Z';const issue=noFiles(await staleRun);expect(issue).toContain('source-changed');(receipt.negative as unknown[]).push({case:c.id,id:'changed-source-await',issue,outputFiles:0});
   expect(inventory()).toEqual(expected);
   staged.push({caseId:c.id,files:buffers,witness:{id:c.id,nativeSHA:c.sha,files:Object.fromEntries(Object.entries(buffers).map(([n,b])=>[n,record(b)])),pairDeterministic:true,ordinaryA0A1Exact:true,negativeCount:7}});
   save();
  }
  expect(staged.length).toBe(2);expect((receipt.negative as unknown[]).length).toBe(14);
  // Both full pairs and all negatives passed. Stage every member in one private
  // sibling directory, then one same-filesystem rename publishes the entire batch.
  const batch=join(out,'atomic-pairs.partial');mkdirSync(batch);
  for(const item of staged){const target=join(batch,item.caseId);mkdirSync(target);mkdirSync(join(target,'ordinary-A0'));mkdirSync(join(target,'ordinary-A1'));for(const [n,b]of Object.entries(item.files))writeFileSync(join(target,n),b,{flag:'wx'});}
  for(const item of staged)for(const [n,b]of Object.entries(item.files))expect(readFileSync(join(batch,item.caseId,n)).equals(Buffer.from(b))).toBe(true);
  expect(inventory()).toEqual(expected);renameSync(batch,join(out,'atomic-pairs'));
  receipt.cases=staged.map(x=>x.witness);receipt.terminal='OPENING_LOCATION_PAIRED_SVG_ACTUAL_WRITTEN_ONLY';receipt.pairComplete=true;receipt.atomicBatchRename=true;save();
 }catch(e){receipt.error=String(e);save();throw e;}
},120000);
