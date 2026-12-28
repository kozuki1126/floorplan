import {it,expect} from 'vitest';
import JSZip from 'jszip';
import {readFileSync,writeFileSync,mkdirSync,readdirSync,lstatSync,existsSync,renameSync} from 'node:fs';
import {join,relative,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {parseDocument} from '../src/lib/storage';
import {buildPlanSvg} from '../src/lib/planSvg';
import {jsonBlob,dxfBlob,fixturesCsvBlob,zonesCsvBlob} from '../src/lib/exporters';
import {openingPairPrivateScope,confirmOpeningPairPrivateRequest,prepareOpeningPairPrivateZipV2} from '../src/lib/openingPairPrivateZipV2';
import type {FloorplanDocument} from '../src/types';
const H=(b:Buffer|string|Uint8Array)=>createHash('sha256').update(b).digest('hex');
const root=process.cwd(),out=process.env.FP_OPENING_PAIR_ZIP_OUT??'';
const expected=[1314,'7fbb0ac2030a53a36052f594c5d1fcc62d0485fe9f94f49fdd611e9d93632795'];
const priorRoot='/tmp/opening-location-panel-actual-quarter1309';
const priorSrc=[1309,'dfc3eb0e8bf34c01368612b0151bc740aebc6a08525eecf9ef2930e1c4e7e430'];
const cases=[
 {id:'fos6',path:'/tmp/localmart-fos6-variant-v1.floorplan.json',sha:'7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25'},
 {id:'wallpair',path:'/tmp/localmart-fos-wall-pair-variant-v2.floorplan.json',sha:'91bf8bd6fa56dcffd7c53db7d3d22ba99e2acafb739ad932712c4fbe9aec78df'}
];
const options={levelId:'level_ground',drawingScaleMode:'jis' as const,respectLayerVisibility:false};
const names=['ordinary-plan.svg','plan.dxf','fixtures.csv','zones.csv','native.json'];
const members=['FP-01.svg','FP-01-O01.svg','manifest.json'];
const record=(b:Uint8Array)=>({bytes:b.length,sha256:H(b)});
type FileWitness={bytes:number;sha256:string};
function inventory(){
 const paths:string[]=[];const walk=(p:string)=>{for(const e of readdirSync(p)){const f=join(p,e),s=lstatSync(f);expect(s.isSymbolicLink()).toBe(false);if(s.isDirectory())walk(f);else{expect(s.isFile()).toBe(true);expect(s.nlink).toBe(1);paths.push(f);}}};walk(join(root,'src'));
 const h=createHash('sha256');for(const f of paths.sort()){const b=readFileSync(f);h.update(relative(root,f)+'\0'+b.length+'\0'+H(b)+'\n');}return [paths.length,h.digest('hex')];
}
async function ordinary(doc:FloorplanDocument){
 const out:Record<string,Uint8Array>={'ordinary-plan.svg':Buffer.from(buildPlanSvg(doc,options))};
 for(const [name,blob]of Object.entries({'plan.dxf':dxfBlob(doc,{levelId:options.levelId}),'fixtures.csv':fixturesCsvBlob(doc,{levelId:options.levelId}),'zones.csv':zonesCsvBlob(doc,{levelId:options.levelId}),'native.json':jsonBlob(doc)}))out[name]=new Uint8Array(await blob.arrayBuffer());
 return out;
}
const noArchive=(r:Awaited<ReturnType<typeof prepareOpeningPairPrivateZipV2>>)=>{
 expect(r.ok).toBe(false);for(const k of ['blob','manifest','memberNames'])expect(Object.hasOwn(r,k)).toBe(false);
 return !r.ok?r.issue:'unexpected';
};
it('actual private opening reference ZIP source and lease; no browser download admission',async()=>{
 expect(out.startsWith('/tmp/opening-pair-private-zip-actual-')).toBe(true);expect(resolve(out)).toBe(out);expect(existsSync(out)).toBe(false);
 expect(inventory()).toEqual(expected);expect(H(readFileSync(join(root,'vite.config.ts')))).toBe('57f67251a0bba70e11c72aeb8eef7a4d31059155478185754b6b1614f87f1354');
 const oldReceipt=readFileSync(join(priorRoot,'receipt.json'));expect(H(oldReceipt)).toBe('24ea8307bffd2dca6656ee1ba876243eb1de4481757a0d65cfb4de7fb1ad6e81');
 const predecessor=JSON.parse(oldReceipt.toString('utf8'))as {terminal:string;source:unknown;cases:{id:string;nativeSHA:string;files:Record<string,FileWitness>}[]};
 expect(predecessor.terminal).toBe('OPENING_LOCATION_PANEL_V2_ACTUAL_WRITTEN_ONLY');expect(predecessor.source).toEqual(priorSrc);
 const cmp=readFileSync('/tmp/opening-location-panel-actual-quarter1309-compare.log');expect(H(cmp)).toBe('cdee55a73b443ce66d5d0731e81c72d860a2ae4828366e915cc53e040508aeaa');expect(JSON.parse(cmp.toString('utf8')).terminal).toBe('OPENING_LOCATION_PANEL_V2_QUARTERTURN1309_RAW_REQUALIFICATION_PASS');
 mkdirSync(out);
 const receipt:Record<string,unknown>={terminal:'HOLD',source:expected,priorSource:priorSrc,priorReceiptSHA:H(oldReceipt),priorCompareSHA:H(cmp),cases:[],negative:[],browser:false,actualDownloadCount:null,oneArchiveArtifactPerCase:false,wholeDrawingSetComplete:false,physicalAdmission:false,ordinaryPublicAdmission:false};
 const save=()=>writeFileSync(join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');save();
 const staged:{caseId:string;files:Record<string,Uint8Array>;witness:unknown}[]=[];
 try{
  for(const c of cases){
   const raw=readFileSync(c.path);expect(H(raw)).toBe(c.sha);const doc=parseDocument(raw.toString('utf8'));if(!doc)throw Error('native parse HOLD');
   const before=JSON.stringify(doc),old=predecessor.cases.find(x=>x.id===c.id)!;expect(old.nativeSHA).toBe(c.sha);
   const folder=join(priorRoot,'atomic-pairs',c.id);
   expect(openingPairPrivateScope(doc,options.levelId)).toBe(true);
   const a0=await ordinary(doc);
   for(const n of names){const b=readFileSync(join(folder,'ordinary-A0',n));expect(record(b)).toEqual(old.files['ordinary-A0/'+n]);expect(Buffer.from(a0[n]!).equals(b)).toBe(true);}
   let confirmationCount=0;
   expect(await confirmOpeningPairPrivateRequest(doc,options.levelId,()=>true,async message=>{confirmationCount++;expect(message).toContain('SVG 2枚');expect(message).toContain('施工、申請未認証');return true;})).toBe('confirmed');
   expect(confirmationCount).toBe(1);
   const r=await prepareOpeningPairPrivateZipV2(doc,options.levelId,()=>true);if(!r.ok)throw Error(c.id+' zip:'+r.issue);
   expect(r.pairComplete).toBe(true);expect(r.wholeDrawingSetComplete).toBe(false);expect(r.blob.type).toBe('application/zip');expect(r.memberNames).toEqual(members);
   const compressed=new Uint8Array(await r.blob.arrayBuffer());const priorZip=readFileSync(join('/tmp/opening-pair-private-zip-actual-1314','atomic-archives',c.id,'opening-pair-reference.zip'));expect(H(priorZip)).toBe(c.id==='fos6'?'b15601ace36c27958c789aba073807b782cb4b9da4a187fee352b9dbf4e22452':'8c5ebf10137efff4f5660b02fdf68ea6d7fa0883567ede57c2088f9b35d36230');expect(Buffer.from(compressed).equals(priorZip)).toBe(true);const reopened=await JSZip.loadAsync(compressed,{checkCRC32:true});
   expect(Object.keys(reopened.files)).toEqual(members);
   const buffers:Record<string,Uint8Array>={'input.floorplan.json':raw,'opening-pair-reference.zip':compressed};
   for(const n of members){
    const b=await reopened.file(n)!.async('uint8array');const ref=readFileSync(join(folder,n));expect(record(ref)).toEqual(old.files[n]);expect(Buffer.from(b).equals(ref)).toBe(true);buffers['members/'+n]=b;
   }
   const repeat=await prepareOpeningPairPrivateZipV2(doc,options.levelId,()=>true);if(!repeat.ok)throw Error(repeat.issue);
   const repeated=new Uint8Array(await repeat.blob.arrayBuffer());expect(Buffer.from(repeated).equals(Buffer.from(compressed))).toBe(true);
   const a1=await ordinary(doc);
   for(const n of names){
    const b=readFileSync(join(folder,'ordinary-A1',n));expect(record(b)).toEqual(old.files['ordinary-A1/'+n]);expect(Buffer.from(a1[n]!).equals(b)).toBe(true);expect(Buffer.from(a1[n]!).equals(Buffer.from(a0[n]!))).toBe(true);
    buffers['ordinary-A0/'+n]=a0[n]!;buffers['ordinary-A1/'+n]=a1[n]!;
   }
   expect(JSON.stringify(doc)).toBe(before);expect(H(readFileSync(c.path))).toBe(c.sha);
   const first=doc.openings[0]!;
   const invalid:[string,FloorplanDocument][]=[
    ['missing-host',{...doc,openings:[{...first,hostWallId:'missing'},...doc.openings.slice(1)]}],
    ['duplicate-id',{...doc,openings:[first,first,...doc.openings.slice(2)]}],
    ['clamped-offset',{...doc,openings:[{...first,offset:-10},...doc.openings.slice(1)]}],
    ['passage',{...doc,openings:[{...first,kind:'passage'},...doc.openings.slice(1)]}],
    ['missing-fifth',{...doc,openings:doc.openings.slice(1)}],
    ['width-unsafe-title',{...doc,project:{...doc.project,name:'幅が確保できない非常に長い計画名'.repeat(7)}}],
    ['width-unsafe-host-label',{...doc,walls:doc.walls.map(w=>w.id===first.hostWallId?{...w,name:'非常に長いホスト壁の設計名称'.repeat(12)}:w)}],
   ];
   const held=(id:string,issue:string)=>{expect(issue).not.toBe('unexpected');(receipt.negative as unknown[]).push({case:c.id,id,issue,outputFiles:0});};
   for(const [id,n]of invalid){const snapshot=JSON.stringify(n);held(id,noArchive(await prepareOpeningPairPrivateZipV2(n,options.levelId,()=>true)));expect(JSON.stringify(n)).toBe(snapshot);}
   const stale=parseDocument(raw.toString('utf8'))!;const staleRun=prepareOpeningPairPrivateZipV2(stale,options.levelId,()=>true);stale.updatedAt='2026-12-29T00:00:00.000Z';held('changed-source-await',noArchive(await staleRun));
   let calls=0;
   expect(await confirmOpeningPairPrivateRequest(doc,options.levelId,()=>true,async()=>{calls++;return false;})).toBe('cancelled');expect(calls).toBe(1);held('cancel-confirmation','cancelled');
   let live=true;
   const pendingConsent=confirmOpeningPairPrivateRequest(doc,options.levelId,()=>live,async()=>true);live=false;expect(await pendingConsent).toBe('hold');held('stale-confirmation','hold');
   held('lease-stale-before',noArchive(await prepareOpeningPairPrivateZipV2(doc,options.levelId,()=>false)));
   live=true;const process=prepareOpeningPairPrivateZipV2(doc,options.levelId,()=>live);live=false;held('lease-stale-during',noArchive(await process));
   expect(JSON.stringify(doc)).toBe(before);expect(inventory()).toEqual(expected);
   staged.push({caseId:c.id,files:buffers,witness:{id:c.id,nativeSHA:c.sha,files:Object.fromEntries(Object.entries(buffers).map(([n,b])=>[n,record(b)])),oneArchiveArtifact:true,archiveDeterministic:true,repeatArchiveSHA256:H(repeated),exactThreeMembers:members,confirmationCount,ordinaryA0A1Exact:true,negativeCount:12}});
   save();
  }
  expect(staged.length).toBe(2);expect((receipt.negative as unknown[]).length).toBe(24);
  const batch=join(out,'atomic-archives.partial');mkdirSync(batch);
  for(const item of staged){const target=join(batch,item.caseId);mkdirSync(target);for(const dir of ['members','ordinary-A0','ordinary-A1'])mkdirSync(join(target,dir));for(const [n,b]of Object.entries(item.files))writeFileSync(join(target,n),b,{flag:'wx'});}
  for(const item of staged)for(const [n,b]of Object.entries(item.files))expect(readFileSync(join(batch,item.caseId,n)).equals(Buffer.from(b))).toBe(true);
  expect(inventory()).toEqual(expected);renameSync(batch,join(out,'atomic-archives'));
  receipt.cases=staged.map(x=>x.witness);receipt.terminal='OPENING_PAIR_PRIVATE_ZIP_ACTUAL_SOURCE_WRITTEN_ONLY';receipt.oneArchiveArtifactPerCase=true;receipt.atomicBatchRename=true;save();
 }catch(e){receipt.error=String(e);save();throw e;}
},120000);
