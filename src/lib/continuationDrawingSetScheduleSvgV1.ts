import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {CONTINUATION_A3_V1,continuationTextWidthV1,planContinuationDrawingSetV1,wrapContinuationTextV1} from './continuationDrawingSetPreflightV1';

type Plan=Extract<Awaited<ReturnType<typeof planContinuationDrawingSetV1>>,{ok:true}>;
type Sheet=Plan['sheets'][number];
type Failure={ok:false;issue:string;stage:'schedule-svg-only';drawingSetComplete:false};
const fail=(issue:string):Failure=>({ok:false,issue,stage:'schedule-svg-only',drawingSetComplete:false});
const font="'Hiragino Sans','Yu Gothic UI',Meiryo,sans-serif";
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const text=(x:number,y:number,value:string,attributes='')=>`<text x="${x}" y="${y}" font-size="14" xml:space="preserve"${attributes}>${esc(value)}</text>`;
function headerLines(label:string,name:string):readonly string[]|null{
 const lines=wrapContinuationTextV1(label+name);return lines&&lines.length<=2?lines:null;
}
function sheetSvg(sheet:Sheet,plan:Plan,projectName:string,levelName:string,index:number):string|null{
 const g=CONTINUATION_A3_V1;
 const projectLines=headerLines('店舗：',projectName),levelLines=headerLines('対象階：',levelName);
 if(!projectLines||!levelLines||!/^A-01-[ZO]\d{2,3}$/.test(sheet.sheetNumber))return null;
 if(['原本更新：'+plan.source.revision,'尺度 NTS · 続き表のみ',`ページ ${index+1}/${plan.sheets.length} · 本図 A-01 未生成`].some(s=>continuationTextWidthV1(s)>g.textWidth))return null;
 const heading=sheet.kind==='zones'?'ゾーン続き表':'開口続き表';
 const out=[
  `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1400 990" font-family="${esc(font)}" data-drawing-profile="continuation-schedule-reference-v1" data-sheet-id="${esc(sheet.sheetId)}" data-sheet-number="${esc(sheet.sheetNumber)}" data-schedule-kind="${sheet.kind}" data-project-id="${esc(plan.source.projectId)}" data-level-id="${esc(plan.source.levelId)}" data-document-revision="${esc(plan.source.revision)}" data-source-document-sha256="${plan.source.documentSHA256}" data-scale-label="NTS" data-primary-plan-rendered="false" data-drawing-set-complete="false" data-drafting-certification="none">`,
  '<rect x="0" y="0" width="1400" height="990" fill="#fff"/>',
  '<g data-role="continuation-header" fill="#263238">',
  `<text x="70" y="42" font-size="24" font-weight="bold">${heading}（参考）</text>`,
  `<text x="1330" y="42" text-anchor="end" font-size="24" font-weight="bold">${esc(sheet.sheetNumber)}</text>`,
  ...projectLines.map((l,i)=>text(70,72+i*17,l,` data-role="project-title-line" data-line-index="${i}"`)),
  ...levelLines.map((l,i)=>text(70,106+i*17,l,` data-role="level-title-line" data-line-index="${i}"`)),
  text(1330,72,'原本更新：'+plan.source.revision,' text-anchor="end" data-role="source-revision-label"'),
  text(1330,94,'尺度 NTS · 続き表のみ',' text-anchor="end" data-role="scale-label"'),
  text(1330,116,`ページ ${index+1}/${plan.sheets.length} · 本図 A-01 未生成`,' text-anchor="end" data-role="page-label"'),
  '</g><line x1="70" y1="132" x2="1330" y2="132" stroke="#718087" stroke-width="1"/>',
 ];
 const roleIds=new Set<string>();
 let last:[number,number]=[g.firstRowY,g.firstRowY];
 for(const laid of sheet.rows){
  const {row,column,y,height,lines}=laid;
  if((column!==0&&column!==1)||roleIds.has(row.rowId)||!Number.isFinite(y)||!Number.isFinite(height)||height<g.minRowHeight||y<last[column]||y+height>g.lastRowBottom)return null;
  roleIds.add(row.rowId);last[column]=y+height;
  if(lines.length!==row.sourceText.length||lines.some((group,i)=>group.join('')!==row.sourceText[i]||group.some(line=>continuationTextWidthV1(line)>g.textWidth+1e-9)))return null;
  const lineCount=lines.reduce((n,l)=>n+l.length,0);
  if(height!==Math.max(g.minRowHeight,lineCount*g.lineHeight+g.rowPadding))return null;
  const x=g.startX+column*(g.columnWidth+g.columnGap);
  out.push(`<g data-role="continuation-row" data-row-id="${esc(row.rowId)}" data-source-id="${esc(row.sourceId)}" data-source-role="${row.role}" data-column="${column}" data-row-x="${x}" data-row-y="${y}" data-row-width="${g.columnWidth}" data-row-height="${height}">`);
  out.push(`<rect x="${x}" y="${y}" width="${g.columnWidth}" height="${height}" fill="${row.role==='opening-derived-reference'?'#f7f4e8':'#fff'}" stroke="#b8c2c6" stroke-width="1"/>`);
  let n=0;
  for(const [groupIndex,group]of lines.entries())for(const [lineIndex,line]of group.entries()){
   const baseline=y+20+n*g.lineHeight;
   if(baseline-g.fontSize<y||baseline+4>y+height)return null;
   out.push(text(x+17,baseline,line,` fill="#263238" data-role="continuation-row-line" data-group-index="${groupIndex}" data-line-index="${lineIndex}"`));n++;
  }
  out.push('</g>');
 }
 out.push('<g data-role="continuation-footer" fill="#52636b"><line x1="70" y1="858" x2="1330" y2="858" stroke="#718087"/>',
  text(70,884,'原本設計情報の続き表（参考） · 本図・施工・申請用途の認定ではありません'),
  text(70,910,'正本開口と計画由来参考を区別 · 記載寸法・面積の表示桁は正本の数値とは別'),
  text(1330,936,'A3 420×297 mm · NTS',' text-anchor="end"'),
  '</g></svg>');
 return out.join('\n');
}
/** Explicit independent schedule-sheet generation, all-or-nothing result.
 * Not the primary drawing, no normal exporter fallback, no file writes or raster/PDF/ZIP. */
export async function buildContinuationScheduleSvgsV1(document:FloorplanDocument,levelId:string){
 const before=captureCanonicalDocument(document);if(!before)return fail('source-unconfirmed');
 const plan=await planContinuationDrawingSetV1(document,levelId);if(!plan.ok)return fail(plan.issue);
 if(await recoverySha(before.canonicalText)!==plan.source.documentSHA256)return fail('source-preflight-mismatch');
 const level=document.levels.find(l=>l.id===levelId);if(!level)return fail('level-unconfirmed');
 const files:Array<{filename:string;sheetId:string;sheetNumber:string;kind:Sheet['kind'];bytes:number;sha256:string;svg:string;rowIds:string[]}>=[];
 for(const [i,sheet]of plan.sheets.entries()){
  const svg=sheetSvg(sheet,plan,document.project.name,level.name,i);if(svg===null)return fail('schedule-layout-unconfirmed:'+sheet.sheetNumber);
  const filename=sheet.sheetNumber+'.svg',bytes=new TextEncoder().encode(svg).length;
  files.push({filename,sheetId:sheet.sheetId,sheetNumber:sheet.sheetNumber,kind:sheet.kind,bytes,sha256:await recoverySha(svg),svg,rowIds:sheet.rows.map(r=>r.row.rowId)});
 }
 if(new Set(files.map(f=>f.filename)).size!==files.length||new Set(files.map(f=>f.sheetId)).size!==files.length)return fail('sheet-identity-conflict');
 const again=captureCanonicalDocument(document);
 if(!again||again.canonicalText!==before.canonicalText||again.ownShapeText!==before.ownShapeText)return fail('source-changed-during-render');
 const manifest={
  profile:'continuation-schedule-reference-v1',source:plan.source,paper:plan.paper,primary:plan.primary,counts:plan.counts,
  sheets:files.map(({svg,...f})=>f),rows:plan.sheets.flatMap(sheet=>sheet.rows.map(r=>({
   sheetId:sheet.sheetId,sheetNumber:sheet.sheetNumber,rowId:r.row.rowId,sourceId:r.row.sourceId,role:r.row.role,sourceText:r.row.sourceText,source:r.row.source,
   column:r.column,y:r.y,height:r.height,lines:r.lines,
  }))),primaryPlanRendered:false as const,drawingSetComplete:false as const,physicalAdmission:false as const,jisCertification:false as const,
 };
 return {ok:true as const,terminal:'CONTINUATION_SCHEDULE_SVG_REFERENCE_ONLY' as const,files,manifest,drawingAdmission:false as const,rasterAdmission:false as const};
}
