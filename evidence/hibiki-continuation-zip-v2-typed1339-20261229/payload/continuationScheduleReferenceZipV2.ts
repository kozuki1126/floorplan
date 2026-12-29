import JSZip from 'jszip';
import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {buildContinuationScheduleTableReferenceV2} from './continuationScheduleTableReferenceV2';
import {ORDINARY_CONTINUATION_HOLD_V1} from './continuationScheduleReferenceZipV1';

/** Dormant private full-width continuation-table package, NOT a complete drawing set.
 * The ordinary primary plan must still fail its existing dense schedule guard.
 * No ordinary plan alteration, truncation, show/hide, PDF stitching, or JIS claim.
 */
export const CONTINUATION_SCHEDULE_ZIP_PRIVATE_FLAG_V2='VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE';
const OTHER_FLAGS=['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE'] as const;
export function resolveContinuationScheduleZipPrivateBuildV2(env:Readonly<Record<string,string|undefined>>){
 const enabled=env[CONTINUATION_SCHEDULE_ZIP_PRIVATE_FLAG_V2]==='1';
 if(enabled&&OTHER_FLAGS.some(k=>env[k]==='1'))throw Error('Private full-width continuation-table ZIP cannot be combined with another private UI pilot.');
 return enabled;
}
declare const __FLOORPLAN_PRIVATE_CONTINUATION_SCHEDULE_ZIP_V2__:boolean|undefined;
export const CONTINUATION_SCHEDULE_ZIP_PRIVATE_ENABLED_V2=typeof __FLOORPLAN_PRIVATE_CONTINUATION_SCHEDULE_ZIP_V2__!=='undefined'&&__FLOORPLAN_PRIVATE_CONTINUATION_SCHEDULE_ZIP_V2__===true;
const fail=(issue:string)=>({ok:false as const,issue,primaryPlanRendered:false as const,drawingSetComplete:false as const,physicalAdmission:false as const,jisCertification:false as const,publicExport:false as const});
const same=(a:ReturnType<typeof captureCanonicalDocument>,b:ReturnType<typeof captureCanonicalDocument>)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
const bytes=(s:string)=>new TextEncoder().encode(s),exact=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const shaBytes=async(b:Uint8Array)=>{const copy=new Uint8Array(b);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',copy.buffer)),x=>x.toString(16).padStart(2,'0')).join('');};
// Independent CRC32 calculation over each restored exact member, not JSZip internals.
const crc32Hex=(data:Uint8Array)=>{let c=0xffffffff;for(const b of data){c^=b;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return ((c^0xffffffff)>>>0).toString(16).padStart(8,'0');};
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const count=(s:string,k:string)=>s.split(k).length-1;
const readme='全幅続き表ZIP（参考）\n\n本図 A-01 は生成していません。通常の単一図面出力が続き図面必要の条件に該当し、出力保留のままです。\n本ZIPは生成されたゾーン・開口の続き表を全ページ収録した参考資料のみです。A3 420×297 mm、各続き表はNTS（尺度なし）です。\n正本開口と計画由来参考を区別し、原本の名称・コード・数値・識別子・日本語表示・ページ対応はmanifest.jsonに保存しています。\n施工・申請用途、本図完成、JIS適合は未認証です。正本のバックアップではありません。\n';

/** Pure deterministic ZIP; the native snapshot is never changed. A future App
 * action must additionally re-check live owner/history epoch before download. */
export async function prepareContinuationScheduleReferenceZipV2(nativeSnapshot:FloorplanDocument,levelId:string,privateEnabled:boolean=CONTINUATION_SCHEDULE_ZIP_PRIVATE_ENABLED_V2){
 if(privateEnabled!==true)return fail('private-disabled');
 try{
  const before=captureCanonicalDocument(nativeSnapshot);if(!before)return fail('native-source-unconfirmed');
  const clone=structuredClone(nativeSnapshot),captured=captureCanonicalDocument(clone);
  if(!same(before,captured)||clone.app!=='floorplan'||clone.version!==4||clone.levels.filter(l=>l.id===levelId).length!==1)return fail('native-snapshot-unconfirmed');
  const current=()=>same(before,captureCanonicalDocument(nativeSnapshot))&&same(captured,captureCanonicalDocument(clone));
  // The existing negative gate must be the precise reason. Do not replace a failed
  // primary drawing with a partial/truncated primary, nor bypass a normal export.
  let held=false;
  try{buildPlanSvg(clone,{levelId});}
  catch(e){if(e instanceof Error&&e.message===ORDINARY_CONTINUATION_HOLD_V1)held=true;else return fail('ordinary-plan-other-hold');}
  if(!held)return fail('ordinary-single-sheet-not-held');
  if(!current())return fail('stale-native-source');
  const result=await buildContinuationScheduleTableReferenceV2(clone,levelId);
  if(!current())return fail('stale-native-source');
  if(!result.ok)return fail(result.issue);
  const source=result.manifest;
  if(source.primaryPlanRendered||source.drawingSetComplete||source.physicalAdmission||source.jisCertification||result.drawingAdmission||result.rasterAdmission||source.source.levelId!==levelId||source.source.projectId!==clone.project.id||source.source.revision!==clone.updatedAt||source.primary.sheetNumber!=='A-01'||source.primary.file!==null||source.profile!=='continuation-schedule-table-reference-v2')return fail('continuation-contract-hold');
  if(await recoverySha(before.canonicalText)!==source.source.documentSHA256||!current())return fail('source-canonical-mismatch');
  const zones=clone.zones.filter(z=>z.levelId===levelId).map(z=>z.id);
  const wallIDs=new Set(clone.walls.filter(w=>w.levelId===levelId).map(w=>w.id));
  const openings=clone.openings.filter(o=>wallIDs.has(o.hostWallId)).map(o=>o.id);
  const rows=source.rows,files=result.files,manifestRows=rows.map(r=>r.rowId);
  if(!files.length||new Set(manifestRows).size!==manifestRows.length||JSON.stringify(rows.filter(r=>r.role==='zone-native').map(r=>r.sourceId))!==JSON.stringify(zones)||JSON.stringify(rows.filter(r=>r.role==='opening-native').map(r=>r.sourceId))!==JSON.stringify(openings))return fail('native-row-coverage-hold');
  if(source.counts.nativeZones!==zones.length||source.counts.nativeOpenings!==openings.length||source.counts.derivedOpeningReferences!==rows.filter(r=>r.role==='opening-derived-reference').length)return fail('row-count-hold');
  if(JSON.stringify(files.flatMap(f=>f.rowIds))!==JSON.stringify(manifestRows)||JSON.stringify(files.map(f=>f.sheetId))!==JSON.stringify(source.primary.crossreferences.map(f=>f.sheetId))||source.sheets.length!==files.length||new Set(files.map(f=>f.filename)).size!==files.length)return fail('page-coverage-hold');
  for(const row of rows){
   const kind=row.role==='zone-native'?'zones':'openings';
   if(!row.sourceText.length||row.displayCells.length!==source.columns[kind].length||row.displayCells.some(c=>c.lines.join('')!==c.value))return fail('source-text-or-display-cell-truncation-hold');
  }
  const sheets:Array<Omit<(typeof files)[number],'filename'|'svg'>&{path:string}>=[];
  for(const [index,f]of files.entries()){
   const s=source.sheets[index]!,ref=source.primary.crossreferences[index]!;
   if(!/^A-01-[ZO]\d{2,3}\.svg$/.test(f.filename)||f.sheetNumber+'.svg'!==f.filename||s.filename!==f.filename||s.sheetId!==f.sheetId||s.sha256!==f.sha256||s.bytes!==f.bytes||s.scale!=='NTS'||f.scale!=='NTS'||JSON.stringify(s.rowIds)!==JSON.stringify(f.rowIds)||ref.sheetId!==f.sheetId||ref.sheetNumber!==f.sheetNumber||ref.kind!==f.kind)return fail('sheet-identity-hold');
   const raw=bytes(f.svg);
   if(!raw.length||raw.length>1048576||raw.length!==f.bytes||await recoverySha(f.svg)!==f.sha256||!current())return fail('sheet-byte-hold');
   if(!f.svg.includes('data-drawing-profile="continuation-schedule-table-reference-v2"')||!f.svg.includes('width="420mm" height="297mm" viewBox="0 0 1400 990"')||!f.svg.includes('data-scale-label="NTS"')||!f.svg.includes('data-primary-plan-rendered="false"')||!f.svg.includes('data-drawing-set-complete="false"')||!f.svg.includes('data-source-document-sha256="'+source.source.documentSHA256+'"')||count(f.svg,'data-role="continuation-row"')!==f.rowIds.length)return fail('sheet-contract-hold');
   if(f.rowIds.some(id=>count(f.svg,'data-row-id="'+esc(id)+'"')!==1))return fail('sheet-row-identity-hold');
   sheets.push({path:'sheets/'+f.filename,sheetId:f.sheetId,sheetNumber:f.sheetNumber,kind:f.kind,scale:'NTS' as const,bytes:f.bytes,sha256:f.sha256,rowIds:f.rowIds});
  }
  // The inner manifest records all payload members except itself; its own
  // byte hash and CRC are necessarily detached in the returned memberProofs.
  const readmeProof={path:'README.txt',bytes:bytes(readme).length,sha256:await recoverySha(readme)};
  if(!current())return fail('stale-native-source');
  const manifest={
   profile:'continuation-schedule-table-zip-reference-v2',source:source.source,paperMm:[420,297] as const,
   primary:{...source.primary,state:'ordinary-single-sheet-hold' as const,reason:ORDINARY_CONTINUATION_HOLD_V1,file:null},
   continuationPageCount:sheets.length,continuationFiles:sheets,counts:source.counts,continuationSourceManifest:source,readme:readmeProof,memberProofProfile:'detached-manifest-self-digest-and-crc32-v2' as const,
   packageContentsComplete:true as const,primaryPlanRendered:false as const,drawingSetComplete:false as const,sourceSnapshotIsNotBackup:true as const,
   rasterAdmission:false as const,physicalAdmission:false as const,jisCertification:false as const,publicExport:false as const
  };
  const members=[{name:'README.txt',text:readme},{name:'manifest.json',text:JSON.stringify(manifest,null,2)+'\n'},...files.map(f=>({name:'sheets/'+f.filename,text:f.svg}))];
  if(new Set(members.map(m=>m.name)).size!==members.length||members.reduce((n,m)=>n+bytes(m.text).length,0)>4*1024*1024)return fail('package-byte-or-member-budget-hold');
  const zip=new JSZip(),date=new Date(Date.UTC(1980,0,1,0,0,0,0)),cfg={date,createFolders:false,unixPermissions:0o100644} as const;
  for(const m of members)zip.file(m.name,bytes(m.text),cfg);
  const archive=await zip.generateAsync({type:'uint8array',compression:'STORE',platform:'UNIX'});
  if(!current())return fail('stale-native-source');
  if(!archive.length||archive.length>4*1024*1024)return fail('archive-byte-budget-hold');
  const reopened=await JSZip.loadAsync(archive,{checkCRC32:true});
  if(!current()||Object.keys(reopened.files).join('\n')!==members.map(m=>m.name).join('\n'))return fail('archive-member-hold');
  const memberProofs:Array<{path:string;bytes:number;sha256:string;crc32:string}>=[];
  for(const m of members){
   const f=reopened.file(m.name);if(!f||f.dir)return fail('archive-member-restore-hold');
   const restored=await f.async('uint8array'),expected=bytes(m.text);
   if(!exact(restored,expected)||!current())return fail('archive-member-restore-hold');
   memberProofs.push({path:m.name,bytes:restored.length,sha256:await shaBytes(restored),crc32:crc32Hex(restored)});
   if(!current())return fail('stale-native-source');
  }
  if(memberProofs[0]!.sha256!==manifest.readme.sha256||memberProofs.slice(2).some((m,i)=>m.sha256!==sheets[i]!.sha256||m.bytes!==sheets[i]!.bytes))return fail('archive-member-hash-hold');
  const archiveSha256=await shaBytes(archive);
  if(!current())return fail('stale-native-source');
  return {ok:true as const,terminal:'CONTINUATION_SCHEDULE_TABLE_ZIP_REFERENCE_ONLY' as const,filename:'A-01-全幅続き表のみ-参考.zip',mimeType:'application/zip' as const,archive,archiveSha256,memberNames:members.map(m=>m.name),memberProofs,zipCRC32Verified:true as const,manifest,primaryPlanRendered:false as const,drawingSetComplete:false as const,physicalAdmission:false as const,jisCertification:false as const,publicExport:false as const};
 }catch{return fail('continuation-reference-package-hold')}
}
