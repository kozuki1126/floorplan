import type {FloorplanDocument,ZoneKind} from '../types';
import {zoneKindLabel} from '../data/templates';
import {formatArea} from './geometry';
import {formatZoneDimensions} from './units';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {continuationTextWidthV1,planContinuationDrawingSetV1} from './continuationDrawingSetPreflightV1';

type Plan=Extract<Awaited<ReturnType<typeof planContinuationDrawingSetV1>>,{ok:true}>;
type Kind=Plan['sheets'][number]['kind'];
type SourceRow=Plan['sheets'][number]['rows'][number]['row'];
type Cell={value:string;lines:string[];alignment:'left'|'right'};
type LayoutRow={row:SourceRow;cells:Cell[];y:number;height:number};
type Sheet={sheetId:string;sheetNumber:string;kind:Kind;rows:LayoutRow[]};
type Col={label:string;width:number;alignment?:'right'};
export const CONTINUATION_TABLE_V2=Object.freeze({
 paperMm:[420,297] as const,viewBox:[1400,990] as const,x:70,width:1260,tableY:154,headerHeight:40,lastRowBottom:824,
 fontSize:14,lineHeight:20,paddingX:12,minRowHeight:60,firstBaseline:26,bottomMargin:8,minModelGlyphMargin:9
});
const g=CONTINUATION_TABLE_V2;
const cols:Record<Kind,readonly Col[]>={
 zones:[{label:'No.',width:70},{label:'名称',width:420},{label:'用途',width:270},{label:'W×D（m）',width:295,alignment:'right'},{label:'面積（㎡）',width:205,alignment:'right'}],
 openings:[{label:'正本区分',width:120},{label:'名称',width:205},{label:'種別',width:90},{label:'W×H（mm）',width:155,alignment:'right'},{label:'FL下端（mm）',width:140,alignment:'right'},{label:'ホスト',width:200},{label:'中心（mm）',width:120,alignment:'right'},{label:'開閉',width:110},{label:'吊元（原本）',width:120}]
};
const hibikiNames:Readonly<Record<string,string>>={
 '搬入 receiving':'搬入','バックヤード backstock':'バックヤード','売場 selling':'売場','日配・チルド dairy':'日配・チルド',
 'レジ checkout':'レジ','レジ待ち queue':'レジ待ち','サービスカウンター bagging':'サービスカウンター（袋詰め）',
 '出入口 entrance':'出入口','共用・垂直動線 exit':'共用・垂直動線（退出）',
};
const openingKind:Readonly<Record<string,string>>={door:'扉',window:'窓',passage:'通路開口'};
const openingOperation:Readonly<Record<string,string>>={'swing-in':'内開き','swing-out':'外開き',sliding:'引戸',fixed:'固定',none:'開閉なし'};
const openingHanding:Readonly<Record<string,string>>={left:'始点側（左）',right:'終点側（右）'};
const label=(map:Readonly<Record<string,string>>,value:string)=>Object.hasOwn(map,value)?map[value]:'未確認：'+value;
const val=(row:SourceRow,key:string)=>typeof row.source[key]==='string'?row.source[key] as string:null;
const num=(row:SourceRow,key:string)=>typeof row.source[key]==='number'&&Number.isFinite(row.source[key])?row.source[key] as number:null;
const mm=(n:number)=>String(Number((n*1000).toFixed(3)));
const fail=(issue:string)=>({ok:false as const,issue,stage:'full-width-table-reference-only' as const,drawingSetComplete:false as const});
const safe=(value:string)=>value.length<=4000&&!/[\u0000-\u001f\u007f]/u.test(value);
const esc=(v:string)=>v.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
/** Conservative unscaled glyph advance estimate; actual font raster audit is separate. */
export function continuationTableTextWidthV2(s:string){return Math.max(continuationTextWidthV1(s),Array.from(s).reduce((n,c)=>n+(/[\x20-\x7e]/.test(c)?12:15),0));}
export function continuationTableWrapV2(value:string,w:number){
 if(!safe(value)||!Number.isFinite(w)||w<=2*g.paddingX)return null;
 const max=w-2*g.paddingX,out:string[]=[];let line='';
 for(const c of Array.from(value)){
  if(continuationTableTextWidthV2(c)>max)return null;
  if(line&&continuationTableTextWidthV2(line+c)>max){out.push(line);line='';}
  line+=c;
 }
 if(line||!out.length)out.push(line);
 return out.join('')===value?out:null;
}
function display(row:SourceRow,index:number,kind:Kind,source:Plan['source']):string[]|null{
 const name=val(row,'name'),type=val(row,'kind');
 if(name===null||type===null)return null;
 if(kind==='zones'){
  const w=num(row,'widthM'),d=num(row,'depthM'),area=num(row,'areaM2');
  if(row.role!=='zone-native'||w===null||d===null||area===null)return null;
  const exactHibiki=source.projectId==='fictional-mini-super-hibiki-20261227'&&source.documentSHA256==='4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c';
  const visibleName=exactHibiki&&Object.hasOwn(hibikiNames,name)?hibikiNames[name]:name;
  return [String(index+1),visibleName,zoneKindLabel(type as ZoneKind)||'未確認：'+type,formatZoneDimensions(w,d).replace(/m$/,''),formatArea(area).replace(/㎡$/,'')];
 }
 const w=num(row,'widthM'),h=num(row,'heightM'),fl=num(row,'sillHeightM'),offset=num(row,'offsetM'),host=val(row,'hostWallName'),op=val(row,'operation'),hand=val(row,'handing');
 if((row.role!=='opening-native'&&row.role!=='opening-derived-reference')||w===null||h===null||fl===null||offset===null||host===null||op===null||hand===null)return null;
 const handing=label(openingHanding,hand)+(op==='fixed'||op==='none'?'※':'');
 return [row.role==='opening-native'?'正本開口':'計画由来参考（正本なし）',name,label(openingKind,type),mm(w)+'×'+mm(h),mm(fl),host,mm(offset),label(openingOperation,op),handing];
}
export function paginateContinuationTableReferenceV2(rows:readonly SourceRow[],kind:Kind,source:Plan['source']):Sheet[]|null{
 const columns=cols[kind];
 if(rows.length>500||columns.reduce((n,c)=>n+c.width,0)!==g.width||new Set(rows.map(r=>r.rowId)).size!==rows.length)return null;
 const sourceKey=[source.projectId,source.levelId,'drawing-set-table-reference-v2'].map(encodeURIComponent).join(':');
 const result:Sheet[]=[];let current:LayoutRow[]=[],y=g.tableY+g.headerHeight;
 const flush=()=>{if(current.length){const n=result.length+1;result.push({sheetId:[sourceKey,'schedule',kind,String(n)].map(encodeURIComponent).join(':'),sheetNumber:'A-01-'+(kind==='zones'?'Z':'O')+String(n).padStart(2,'0'),kind,rows:current});current=[];}};
 for(const [index,row]of rows.entries()){
  const values=display(row,index,kind,source);if(!values||values.length!==columns.length)return null;
  const cells:Cell[]=[];
  for(const [i,c]of columns.entries()){const lines=continuationTableWrapV2(values[i],c.width);if(!lines)return null;cells.push({value:values[i],lines,alignment:c.alignment??'left'});}
  const lineCount=Math.max(...cells.map(c=>c.lines.length));
  const height=Math.max(g.minRowHeight,g.firstBaseline+(lineCount-1)*g.lineHeight+g.bottomMargin);
  if(height>g.lastRowBottom-g.tableY-g.headerHeight)return null;
  if(y+height>g.lastRowBottom){flush();y=g.tableY+g.headerHeight;}
  current.push({row,cells,height,y});y+=height;
 }
 flush();
 return JSON.stringify(result.flatMap(s=>s.rows.map(r=>r.row.rowId)))===JSON.stringify(rows.map(r=>r.rowId))?result:null;
}
function text(x:number,y:number,v:string,a=''){return `<text x="${x}" y="${y}" font-size="14" xml:space="preserve"${a}>${esc(v)}</text>`;}
function renderSheet(sheet:Sheet,plan:Plan,index:number,count:number,projectName:string,levelName:string){
 const columns=cols[sheet.kind];
 const p=continuationTableWrapV2('店舗：'+projectName,780),l=continuationTableWrapV2('対象階：'+levelName,780);
 if(!p||!l||p.length>2||l.length>2||continuationTableTextWidthV2('原本更新：'+plan.source.revision)>470)return null;
 const out=[
 `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1400 990" font-family="'Hiragino Sans','Yu Gothic UI',Meiryo,sans-serif" data-drawing-profile="continuation-schedule-table-reference-v2" data-sheet-number="${sheet.sheetNumber}" data-sheet-id="${esc(sheet.sheetId)}" data-schedule-kind="${sheet.kind}" data-project-id="${esc(plan.source.projectId)}" data-level-id="${esc(plan.source.levelId)}" data-source-document-sha256="${plan.source.documentSHA256}" data-document-revision="${esc(plan.source.revision)}" data-scale-label="NTS" data-primary-plan-rendered="false" data-drawing-set-complete="false" data-drafting-certification="none">`,
 '<rect width="1400" height="990" fill="#fff"/>',
 '<g data-role="header" fill="#25313a"><text x="70" y="48" font-size="26" font-weight="bold">'+(sheet.kind==='zones'?'ゾーン続き表':'開口続き表')+'（参考）</text>',
 `<text x="1330" y="48" font-size="24" text-anchor="end" font-weight="bold">${sheet.sheetNumber}</text>`,
 ...p.map((s,i)=>text(70,80+i*18,s)),...l.map((s,i)=>text(70,116+i*18,s)),
 text(1330,80,'原本更新：'+plan.source.revision,' text-anchor="end"'),
 text(1330,105,'尺度 NTS・続き表のみ',' text-anchor="end"'),
 text(1330,130,`ページ ${index+1}/${count}・本図 A-01 未生成`,' text-anchor="end"'),'</g>',
 '<g data-role="table-header" fill="#26343d"><rect x="70" y="154" width="1260" height="40" fill="#e7edef" stroke="#77858c"/>'
 ];
 let x=g.x;
 for(const c of columns){
  if(continuationTableTextWidthV2(c.label)>c.width-2*g.paddingX)return null;
  out.push(text(x+g.paddingX,180,c.label,' font-weight="bold" data-role="column-header"'));
  if(x>g.x)out.push(`<line x1="${x}" y1="154" x2="${x}" y2="194" stroke="#a9b3b7"/>`);
  x+=c.width;
 }
 out.push('</g>');
 let last=g.tableY+g.headerHeight;
 for(const r of sheet.rows){
  if(r.y!==last||r.y+r.height>g.lastRowBottom)return null;last+=r.height;
  out.push(`<g data-role="continuation-row" data-row-id="${esc(r.row.rowId)}" data-source-id="${esc(r.row.sourceId)}" data-source-role="${r.row.role}" data-y="${r.y}" data-height="${r.height}" fill="#25313a">`,
  `<rect x="70" y="${r.y}" width="1260" height="${r.height}" fill="${r.row.role==='opening-derived-reference'?'#f7f4e8':'#fff'}" stroke="#a9b3b7"/>`);
  let x=g.x;
  for(const [i,c]of columns.entries()){
   const cell=r.cells[i];if(!cell||cell.lines.join('')!==cell.value)return null;
   if(i>0)out.push(`<line x1="${x}" y1="${r.y}" x2="${x}" y2="${r.y+r.height}" stroke="#c1c9cb"/>`);
   out.push(`<g data-role="table-cell" data-column="${i}" data-value="${esc(cell.value)}" data-x="${x}" data-width="${c.width}">`);
   for(const [n,s]of cell.lines.entries()){
    const baseline=r.y+g.firstBaseline+n*g.lineHeight;
    if(continuationTableTextWidthV2(s)>c.width-2*g.paddingX||baseline-g.fontSize<r.y+g.minModelGlyphMargin||baseline+4>r.y+r.height-4)return null;
    out.push(text(cell.alignment==='right'?x+c.width-g.paddingX:x+g.paddingX,baseline,s,(cell.alignment==='right'?' text-anchor="end"':'')+` data-role="table-cell-line" data-line-index="${n}"`));
   }
   out.push('</g>');x+=c.width;
  }
  out.push('</g>');
 }
 const note=sheet.kind==='zones'?'寸法・面積は表示桁で表記。名称の日本語表記・原本文字列・数値は付属記録に区別して保存。':'中心＝壁始点からの距離。吊元は原本コードの訳（※固定・開閉なしの吊元は物理的意味未確認）。';
 if(continuationTableTextWidthV2(note)>g.width)return null;
 out.push('<g data-role="footer" fill="#52636b"><line x1="70" y1="858" x2="1330" y2="858" stroke="#77858c"/>',
 text(70,884,'原本設計情報の続き表（参考）・本図・施工・申請用途の認定ではありません'),
 text(70,910,note),
 text(70,936,'原本ID・原本コード・元の寸法／面積・正本／計画由来区分は付属記録に保持'),
 text(1330,936,'A3 420×297 mm・NTS',' text-anchor="end"'),'</g></svg>');
 return out.join('\n');
}
/** New standalone full-width reference sheets only. Old SVG/ZIP and primary plan unaffected. */
export async function buildContinuationScheduleTableReferenceV2(document:FloorplanDocument,levelId:string){
 const before=captureCanonicalDocument(document);if(!before)return fail('source-unconfirmed');
 const plan=await planContinuationDrawingSetV1(document,levelId);if(!plan.ok)return fail(plan.issue);
 if(await recoverySha(before.canonicalText)!==plan.source.documentSHA256)return fail('source-preflight-mismatch');
 const level=document.levels.find(l=>l.id===levelId);if(!level)return fail('level-unconfirmed');
 const all=plan.sheets.flatMap(s=>s.rows.map(r=>r.row));
 const zones=paginateContinuationTableReferenceV2(all.filter(r=>r.role==='zone-native'),'zones',plan.source);
 const openings=paginateContinuationTableReferenceV2(all.filter(r=>r.role!=='zone-native'),'openings',plan.source);
 if(!zones||!openings)return fail('table-layout-unconfirmed');
 const sheets=[...zones,...openings];if(!sheets.length||JSON.stringify(sheets.flatMap(s=>s.rows.map(r=>r.row.rowId)))!==JSON.stringify(all.map(r=>r.rowId)))return fail('row-coverage');
 const files=[] as Array<{filename:string;sheetId:string;sheetNumber:string;kind:Kind;scale:'NTS';bytes:number;sha256:string;svg:string;rowIds:string[]}>;
 for(const [i,sheet]of sheets.entries()){
  const svg=renderSheet(sheet,plan,i,sheets.length,document.project.name,level.name);if(!svg)return fail('sheet-layout-unconfirmed:'+sheet.sheetNumber);
  files.push({filename:sheet.sheetNumber+'.svg',sheetId:sheet.sheetId,sheetNumber:sheet.sheetNumber,kind:sheet.kind,scale:'NTS',bytes:new TextEncoder().encode(svg).length,sha256:await recoverySha(svg),svg,rowIds:sheet.rows.map(r=>r.row.rowId)});
 }
 const again=captureCanonicalDocument(document);if(!again||again.canonicalText!==before.canonicalText||again.ownShapeText!==before.ownShapeText)return fail('source-changed-during-render');
 const manifest={profile:'continuation-schedule-table-reference-v2',source:plan.source,paper:g,columns:cols,counts:plan.counts,primary:{sheetId:plan.primary.sheetId,sheetNumber:'A-01',state:'not-validated-or-generated',file:null,crossreferences:sheets.map(s=>({sheetId:s.sheetId,sheetNumber:s.sheetNumber,kind:s.kind}))},sheets:files.map(({svg,...f})=>f),
 rows:sheets.flatMap(s=>s.rows.map(r=>({sheetId:s.sheetId,sheetNumber:s.sheetNumber,rowId:r.row.rowId,sourceId:r.row.sourceId,role:r.row.role,sourceText:r.row.sourceText,source:r.row.source,displayCells:r.cells,y:r.y,height:r.height}))),
 primaryPlanRendered:false as const,drawingSetComplete:false as const,physicalAdmission:false as const,jisCertification:false as const};
 return {ok:true as const,terminal:'CONTINUATION_SCHEDULE_TABLE_REFERENCE_ONLY' as const,files,manifest,drawingAdmission:false as const,rasterAdmission:false as const};
}
