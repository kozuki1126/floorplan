import JSZip from 'jszip';
import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildPlanSvg,type PlanDrawingScaleMode} from './planSvg';
import {DENSE_SET_ZONE_HOLD_V1,observeDenseSetPrimaryV1,buildDenseSetPrimaryV1,type DenseSetPageLinkV1} from './planSvgDenseDrawingSetV1.generated';
import {buildContinuationScheduleTableReferenceV2} from './continuationScheduleTableDenseSetV1.generated';

/** Explicit separate multi-page ZIP action candidate. Never convert an
 * ordinary single-sheet result/error to a different MIME or silently return
 * the primary alone. No app wiring or browser/print admission. */
const fail=(issue:string)=>({ok:false as const,issue,pageSetComplete:false as const,jisCertification:false as const,visualAdmission:false as const});
const same=(a:ReturnType<typeof captureCanonicalDocument>,b:ReturnType<typeof captureCanonicalDocument>)=>!!a&&!!b&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
const bytes=(s:string)=>new TextEncoder().encode(s);
const equal=(a:Uint8Array,b:Uint8Array)=>a.length===b.length&&a.every((n,i)=>n===b[i]);
const digest=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new Uint8Array(b).buffer)),n=>n.toString(16).padStart(2,'0')).join('');
const crc=(b:Uint8Array)=>{let c=0xffffffff;for(const n of b){c^=n;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return ((c^0xffffffff)>>>0).toString(16).padStart(8,'0');};
const budget=4*1024*1024;
export async function prepareOrdinaryDenseDrawingSetV1(native:FloorplanDocument,levelId:string,mode:PlanDrawingScaleMode,stillCurrent:()=>boolean){
 try{
  if(mode!=='jis'&&mode!=='fit')return fail('scale-mode');
  const before=captureCanonicalDocument(native),doc=structuredClone(native),clone=captureCanonicalDocument(doc);
  if(!before||!clone||!same(before,clone)||doc.app!=='floorplan'||doc.version!==4||doc.levels.length!==1||doc.levels[0]?.id!==levelId||
    doc.underlays.length||doc.ceilings.length||doc.verticalConnections.length)return fail('scope-or-source');
  const current=()=>stillCurrent()&&same(before,captureCanonicalDocument(native))&&same(clone,captureCanonicalDocument(doc));
  if(!current())return fail('stale-source');
  // Require the genuine, unchanged ordinary engine's exact error. A normal
  // successful one-sheet, timeout, unknown error, or other detail HOLD does
  // not qualify. Preserve the existing ordinary action and all callers.
  try{buildPlanSvg(doc,{levelId,drawingScaleMode:mode,respectLayerVisibility:false});return fail('ordinary-single-sheet-not-held');}
  catch(e){if(!(e instanceof Error)||e.message!==DENSE_SET_ZONE_HOLD_V1)return fail('ordinary-other-hold');}
  const observed=observeDenseSetPrimaryV1(doc,levelId,mode);
  if(!observed||observed.scale.mode!==mode||!current())return fail('ordinary-observation');
  const sourceSHA256=await recoverySha(before.canonicalText);
  if(!current())return fail('stale-source');
  const tables=await buildContinuationScheduleTableReferenceV2(doc,levelId,observed);
  if(!tables.ok||!current())return fail('continuation-layout');
  if(tables.manifest.source.documentSHA256!==sourceSHA256||tables.manifest.source.levelId!==levelId||tables.manifest.source.projectId!==doc.project.id)return fail('source-lineage');
  const rows=tables.manifest.rows,expected=[...observed.zones,...observed.openings];
  if(JSON.stringify(rows.map(r=>r.rowId))!==JSON.stringify(expected.map(r=>r.rowId))||
    rows.some((r,i)=>JSON.stringify(r.primaryRow)!==JSON.stringify(expected[i])||r.displayCells.some(c=>c.lines.join('')!==c.value)))return fail('row-lineage');
  const pages:DenseSetPageLinkV1[]=tables.files.map(f=>({sheetNumber:f.sheetNumber,sheetId:f.sheetId,kind:f.kind,sha256:f.sha256,rowIds:f.rowIds}));
  const primary=buildDenseSetPrimaryV1(doc,levelId,mode,observed,sourceSHA256,pages);
  if(!primary.startsWith(observed.commonPrefix+'\n')||!primary.endsWith('</svg>')||!primary.includes('data-role="dense-set-page-index"')||!primary.includes('data-role="phase-legend"')||!primary.includes('初期検討用図面（施工・申請用途不可）')||!current())return fail('primary-lineage');
  const primaryName=observed.drawingNumber+'.svg';
  const drawingPages=[{filename:primaryName,sheetNumber:observed.drawingNumber,kind:'primary' as const,scale:observed.scale.label,svg:primary,rowIds:[] as string[]},...tables.files.map(f=>({filename:f.filename,sheetNumber:f.sheetNumber,kind:f.kind,scale:f.scale,svg:f.svg,rowIds:f.rowIds}))];
  const pageIndex=[] as Array<{page:number;path:string;number:string;kind:string;scale:string;bytes:number;sha256:string;rowIds:string[]}>;
  for(const [i,f] of drawingPages.entries()){
   if(!/^FP-\d{2}(-[ZO]\d{2})?\.svg$/.test(f.filename)||!f.svg.includes('width="420mm"')||!f.svg.includes('height="297mm"')||!f.svg.endsWith('</svg>'))return fail('page-shape');
   const b=bytes(f.svg),sha256=await recoverySha(f.svg);
   if(i>0&&(sha256!==tables.files[i-1]?.sha256||b.length!==tables.files[i-1]?.bytes||!f.svg.includes('data-primary-page-required="true"')||!f.svg.includes(sourceSHA256)))return fail('page-lineage');
   pageIndex.push({page:i+1,path:'sheets/'+f.filename,number:f.sheetNumber,kind:f.kind,scale:f.scale,bytes:b.length,sha256,rowIds:f.rowIds});
   if(!current())return fail('stale-source');
  }
  const missing=observed.zones.filter(r=>!r.labelPresent).map(r=>({rowId:r.rowId,number:r.number,xM:r.xM,yM:r.yM}));
  const readme=['全幅続き図面セット（参考）','既存単一SVG・PDFは引き続き出力保留です。こちらは別の多ページSVGセットです。',
   '全ページとmanifestを一緒に保持してください。正本の保存・再読込用ファイルではありません。',
   `本図 ${observed.drawingNumber}：${observed.scale.label}（${mode==='jis'?'A3 420×297 mm・100%印刷':'NTS・縮尺バー参照'}）`,
   '続き表：A3 420×297 mm、NTS。印刷時に自動縮小を使用して本図の尺度を変えないでください。',
   '平面札未配置の行は本図と続き表に明示、原点位置を続き表で参照できます。',
   '規格適合・視覚品質・施工・申請用途は未認証です。',...pageIndex.map(p=>`${p.page}/${pageIndex.length} ${p.path} — ${p.scale}`),
   '原本（canonical JSON）SHA-256：'+sourceSHA256].join('\n')+'\n';
  const manifest={schema:'floorplan-ordinary-dense-drawing-set-v1',source:tables.manifest.source,ordinarySingleSheetError:DENSE_SET_ZONE_HOLD_V1,
   mode,paperMm:[420,297],primary:{number:observed.drawingNumber,scale:observed.scale,commonPrefixSHA256:await recoverySha(observed.commonPrefix)},
   counts:tables.manifest.counts,wallPhaseLengthM:observed.wallPhaseLengthM,verticalNativeCount:0,ceilingNativeCount:0,missingPlanLabels:missing,rows,pageIndex,
   pageSetComplete:true,visualAdmission:false,physicalAdmission:false,jisCertification:false,nativeMutation:false,normalExportReplacement:false};
  const members=[{name:'README.txt',text:readme},{name:'manifest.json',text:JSON.stringify(manifest,null,2)+'\n'},...drawingPages.map(f=>({name:'sheets/'+f.filename,text:f.svg}))];
  if(new Set(members.map(m=>m.name)).size!==members.length||members.reduce((n,m)=>n+bytes(m.text).length,0)>budget||!current())return fail('archive-budget-or-stale');
  const zip=new JSZip(),config={date:new Date(Date.UTC(1980,0,1)),createFolders:false,unixPermissions:0o100644} as const;
  for(const m of members)zip.file(m.name,bytes(m.text),config);
  const archive=await zip.generateAsync({type:'uint8array',compression:'STORE',platform:'UNIX'});
  if(!archive.length||archive.length>budget||!current())return fail('archive-budget-or-stale');
  const reopened=await JSZip.loadAsync(archive,{checkCRC32:true});
  if(Object.keys(reopened.files).join('\n')!==members.map(m=>m.name).join('\n'))return fail('archive-members');
  const memberProofs=[] as Array<{path:string;bytes:number;sha256:string;crc32:string}>;
  for(const m of members){
   const f=reopened.file(m.name);if(!f||f.dir)return fail('archive-member');
   const b=await f.async('uint8array');if(!equal(b,bytes(m.text))||!current())return fail('archive-member-or-stale');
   memberProofs.push({path:m.name,bytes:b.length,sha256:await digest(b),crc32:crc(b)});
  }
  if(memberProofs.slice(2).some((m,i)=>m.sha256!==pageIndex[i]?.sha256||m.bytes!==pageIndex[i]?.bytes)||!current())return fail('archive-page-index');
  const archiveSha256=await digest(archive);
  if(!current())return fail('stale-source');
  return {ok:true as const,terminal:'DENSE_SEPARATE_DRAWING_SET_REFERENCE',archive,archiveSha256,filename:`${observed.drawingNumber}-${mode}-続き図面セット.zip`,mimeType:'application/zip' as const,manifest,memberProofs,
   pageSetComplete:true as const,visualAdmission:false as const,jisCertification:false as const};
 }catch(e){return fail('dense-set-hold:'+(e instanceof Error?e.message:String(e)));}
}
