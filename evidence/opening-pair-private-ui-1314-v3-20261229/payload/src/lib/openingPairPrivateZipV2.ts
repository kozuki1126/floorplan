import JSZip from 'jszip';
import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildOpeningLocationPairedDrawingSetV2} from './openingLocationPairedDrawingSetV2';

export const OPENING_PAIR_PRIVATE_LABEL='建具位置図付きZIP（参考）';
const fail=(issue:string)=>({ok:false as const,issue});
const bytes=(s:string)=>new TextEncoder().encode(s);
const exact=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const mm01=(n:number)=>Number.isFinite(n)&&Math.abs(n*10000-Math.round(n*10000))<=1e-7;
/** Cheap visibility scope only; the exact paired renderer remains the final authority. */
export function openingPairPrivateScope(doc:FloorplanDocument,levelId:string){
 if(doc.levels.length!==1||doc.levels[0]!.id!==levelId||doc.ceilings.length!==1||doc.verticalConnections.length!==0||doc.openings.length!==5)return false;
 const hosts=new Map(doc.walls.map(w=>[w.id,w]));if(hosts.size!==doc.walls.length||new Set(doc.openings.map(o=>o.id)).size!==5)return false;
 return doc.openings.every(o=>{
  const w=hosts.get(o.hostWallId);
  if(!w||w.levelId!==levelId||!o.id||!o.name.trim()||!w.name.trim()||!([o.width,o.height,o.offset,o.sillHeight,w.start.x,w.start.y,w.end.x,w.end.y].every(mm01)))return false;
  if(o.width<=0||o.height<=0||o.sillHeight<0||o.offset<o.width/2||o.offset+o.width/2>Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y)+1e-9)return false;
  return (o.kind==='door'&&o.operation==='sliding'&&(o.leafCount===1||o.leafCount===2))||(o.kind==='window'&&o.operation==='fixed');
 });
}
export const OPENING_PAIR_PRIVATE_CONFIRMATION='現在階の主図・建具位置図（SVG 2枚）と照合台帳を1つのZIPに保存します。\n出力時に登録建具5件・寸法・図面を照合し、条件不成立なら保存しません。\n初期検討用・規格適合、施工、申請未認証です。';
export async function confirmOpeningPairPrivateRequest(doc:FloorplanDocument,levelId:string,isCurrent:()=>boolean,requestConsent:(message:string)=>Promise<boolean>){
 if(!openingPairPrivateScope(doc,levelId)||!isCurrent())return 'hold' as const;
 try{
  const accepted=await requestConsent(OPENING_PAIR_PRIVATE_CONFIRMATION);
  if(!accepted)return 'cancelled' as const;
  return isCurrent()?'confirmed' as const:'hold' as const;
 }catch{return 'hold' as const;}
}
/** Explicit private three-member ZIP. No normal export/print/zip mutation.
 * Exact source lease is mandatory at every async boundary; no partial output.
 */
export async function prepareOpeningPairPrivateZipV2(doc:FloorplanDocument,levelId:string,isCurrent:()=>boolean){
 const before=captureCanonicalDocument(doc);
 const current=()=>{const now=captureCanonicalDocument(doc);return isCurrent()&&before!==null&&now!==null&&now.canonicalText===before.canonicalText&&now.ownShapeText===before.ownShapeText;};
 if(!openingPairPrivateScope(doc,levelId)||!before)return fail('unsupported-source-scope');
 if(!current())return fail('stale-source');
 try{
  const pair=await buildOpeningLocationPairedDrawingSetV2(doc,levelId);
  if(!current())return fail('stale-source');
  if(!pair.ok)return fail(pair.issue);
  if(!pair.pairComplete||pair.drawingSetComplete||pair.physicalAdmission||pair.manifest.source.levelId!==levelId||pair.manifest.source.projectId!==doc.project.id||pair.manifest.files.length!==2||pair.manifest.files[0]!.name!=='FP-01.svg'||pair.manifest.files[1]!.name!=='FP-01-O01.svg')return fail('pair-contract-hold');
  if(await recoverySha(before.canonicalText)!==pair.manifest.source.documentSHA256||!current())return fail('stale-source');
  const manifest=JSON.stringify(pair.manifest,null,2)+'\n';
  const members=[{name:'FP-01.svg',text:pair.primarySvg},{name:'FP-01-O01.svg',text:pair.detailSvg},{name:'manifest.json',text:manifest}];
  for(const [i,m]of members.entries()){
   const raw=bytes(m.text);if(raw.length===0||raw.length>(i===2?262144:524288))return fail('pair-byte-budget-hold');
   if(i<2&&(raw.length!==pair.manifest.files[i]!.bytes||await recoverySha(m.text)!==pair.manifest.files[i]!.sha256))return fail('pair-member-hash-hold');
   if(!current())return fail('stale-source');
  }
  const zip=new JSZip(),date=new Date('2000-01-01T00:00:00.000Z');
  for(const m of members)zip.file(m.name,bytes(m.text),{date,createFolders:false});
  const archive=await zip.generateAsync({type:'uint8array',compression:'DEFLATE',compressionOptions:{level:9},platform:'UNIX'});
  if(!current())return fail('stale-source');
  if(archive.length===0||archive.length>1048576)return fail('pair-byte-budget-hold');
  const reopened=await JSZip.loadAsync(archive,{checkCRC32:true});
  if(!current())return fail('stale-source');
  if(Object.keys(reopened.files).join('\n')!==members.map(m=>m.name).join('\n'))return fail('pair-zip-members-hold');
  for(const m of members){
   const f=reopened.file(m.name);if(!f||f.dir||!exact(await f.async('uint8array'),bytes(m.text)))return fail('pair-zip-restore-hold');
   if(!current())return fail('stale-source');
  }
  const buffer=new ArrayBuffer(archive.length);new Uint8Array(buffer).set(archive);
  if(!current())return fail('stale-source');
  return{ok:true as const,blob:new Blob([buffer],{type:'application/zip'}),manifest:pair.manifest,memberNames:members.map(m=>m.name),pairComplete:true as const,wholeDrawingSetComplete:false as const};
 }catch(e){return fail(e instanceof Error?e.message:'pair-zip-hold');}
}
