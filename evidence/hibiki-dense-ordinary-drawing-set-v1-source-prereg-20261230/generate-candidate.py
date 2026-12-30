"""Exact reversible transform to *separate* candidate sibling source;
never overwrite original planSvg.ts, V2 table, H1 or Vite config."""
import hashlib,json,sys
from pathlib import Path
P=Path(__file__).parent
SRC=Path(sys.argv[1]); OUT=Path(sys.argv[2]);OUT.mkdir(exist_ok=True,parents=True)
hash=lambda b:hashlib.sha256(b).hexdigest()
receipt={}
def transform(name,dest,expected,edits):
 old=(SRC/name).read_bytes(); assert hash(old)==expected,name
 s=old.decode()
 for a,b in edits:
  assert s.count(a)==1,(name,a[:80],s.count(a));s=s.replace(a,b)
 new=s.encode();r=s
 for a,b in reversed(edits):
  assert r.count(b)==1,(name,b[:80],r.count(b));r=r.replace(b,a)
 assert r.encode()==old
 (OUT/dest).write_bytes(new)
 receipt[name]={'beforeSha256':hash(old),'generatedPath':dest,'generatedSha256':hash(new),'edits':len(edits),'inverseExact':True}
def snippet(n):return (P/n).read_text()
transform('planSvg.ts','planSvgDenseDrawingSetV1.generated.ts','d2ade7002559d868cdf0dadd0c29d9aef5c7a0bed1fc540b40d96ebf6fd1da04',[
 ('function buildPlanSvgInternal(document: FloorplanDocument, options: PlanSvgOptions, observe?: (value:PlanOpeningScheduleObservation)=>void): string {',snippet('primary-seam.ts.txt')+'\nfunction buildPlanSvgInternal(document: FloorplanDocument, options: PlanSvgOptions, observe?: (value:PlanOpeningScheduleObservation)=>void, denseSet?:DenseSetContextV1): string {'),
 ('  if (sidePanelLayout) {\n    const panelX = MARGIN + planAreaW + PANEL_GAP;',snippet('primary-observer.ts.txt')+'  if (sidePanelLayout) {\n    const panelX = MARGIN + planAreaW + PANEL_GAP;'),
 ("const scheduleScaleZone=scheduleColumns>1?", "const scheduleScaleZone=denseSet?.linked?'続き表参照':scheduleColumns>1?"),
 ('    parts.push(\n      `<g id="zone-schedule" data-schedule-columns="${scheduleColumns}">`,',snippet('primary-index.ts.txt')+'    parts.push(\n      `<g id="zone-schedule" data-schedule-columns="${scheduleColumns}">`,'),
 ('    parts.push(\n      `<line x1="${panelX + 16}" y1="${panelY + panelH - 64}"', '    } // separate dense index; retain exact existing phase/scale footer\n    parts.push(\n      `<line x1="${panelX + 16}" y1="${panelY + panelH - 64}"'),
 # Existing short footer branch directly embeds old schedule caption, so
 # substitute identical value for no-link case and explicit continuation in linked one.
 ("${scheduleColumns > 1 ? `${scheduleColumns}列継続` : '全ゾーン'}</text>`,", "${denseSet?.linked?'続き表参照':scheduleColumns > 1 ? `${scheduleColumns}列継続` : '全ゾーン'}</text>`,"),
])
transform('continuationScheduleTableReferenceV2.ts','continuationScheduleTableDenseSetV1.generated.ts','0b7b41459932f01b22dd6049e279644f38ee0cdf672f9d4d4aefb5f74cdd211a',[
 ("import type {FloorplanDocument,ZoneKind} from '../types';","import type {FloorplanDocument,ZoneKind} from '../types';\nimport type {DenseSetPrimaryObservationV1} from './planSvgDenseDrawingSetV1.generated';"),
 ("function display(row:SourceRow,index:number,kind:Kind,source:Plan['source']):string[]|null{","function display(row:SourceRow,index:number,kind:Kind,source:Plan['source'],linked?:DenseSetPrimaryObservationV1):string[]|null{"),
 ("const visibleName=exactHibiki&&Object.hasOwn(hibikiNames,name)?hibikiNames[name]:name;","""const z=linked?.zones[index];
  if(linked&&(!z||z.rowId!==row.rowId||z.name!==name||z.kind!==type||z.widthM!==w||z.depthM!==d||z.areaM2!==area))return null;
  const visibleName=linked?(z!.labelPresent?name:name+' ／平面札なし・原点 X'+mm(z!.xM)+' Y'+mm(z!.yM)+' mm'):exactHibiki&&Object.hasOwn(hibikiNames,name)?hibikiNames[name]:name;"""),
 ("return [row.role==='opening-native'?'正本開口':'計画由来参考（正本なし）',name,label(openingKind,type),mm(w)+'×'+mm(h),mm(fl),host,mm(offset),label(openingOperation,op),handing];","""const o=linked?.openings[index];
 if(linked&&(!o||o.rowId!==row.rowId||row.role!=='opening-native'||o.id!==row.sourceId||o.name!==name||o.kind!==type||o.hostWallId!==row.source.hostWallId||o.widthM!==w||o.heightM!==h||o.sillM!==fl||o.offsetM!==offset||o.operation!==op||o.handing!==hand))return null;
 return [row.role==='opening-native'?'正本開口':'計画由来参考（正本なし）',o?o.mark+' '+name:name,label(openingKind,type),mm(w)+'×'+mm(h),mm(fl),host,mm(offset),o?o.ordinaryOperation+' / '+label(openingOperation,op):label(openingOperation,op),handing];"""),
 ("export function paginateContinuationTableReferenceV2(rows:readonly SourceRow[],kind:Kind,source:Plan['source']):Sheet[]|null{","export function paginateContinuationTableReferenceV2(rows:readonly SourceRow[],kind:Kind,source:Plan['source'],linked?:DenseSetPrimaryObservationV1):Sheet[]|null{"),
 ("sheetNumber:'A-01-'+(kind==='zones'?'Z':'O')","sheetNumber:(linked?.drawingNumber??'A-01')+'-'+(kind==='zones'?'Z':'O')"),
 ("const values=display(row,index,kind,source);","const values=display(row,index,kind,source,linked);"),
 ("function renderSheet(sheet:Sheet,plan:Plan,index:number,count:number,projectName:string,levelName:string){","function renderSheet(sheet:Sheet,plan:Plan,index:number,count:number,projectName:string,levelName:string,linked?:DenseSetPrimaryObservationV1){"),
 ('data-drawing-profile="continuation-schedule-table-reference-v2" data-sheet-number=', 'data-drawing-profile="${linked?\'ordinary-dense-continuation-table-v1\':\'continuation-schedule-table-reference-v2\'}"${linked?\' data-primary-page-required="true" data-primary-drawing-number="\'+esc(linked.drawingNumber)+\'"\':\'\'} data-sheet-number='),
 ("${index+1}/${count}・本図 A-01 未生成","${linked?index+2:index+1}/${linked?count+1:count}・本図 ${linked?linked.drawingNumber+' 同梱必須':'A-01 未生成'}"),
 ("for(const c of columns){\n  if(continuationTableTextWidthV2(c.label)>c.width-2*g.paddingX)return null;\n  out.push(text(x+g.paddingX,180,c.label,", "for(const c of columns){\n  const columnLabel=linked&&sheet.kind==='openings'&&c.label==='名称'?'MARK／名称':c.label;\n  if(continuationTableTextWidthV2(columnLabel)>c.width-2*g.paddingX)return null;\n  out.push(text(x+g.paddingX,180,columnLabel,"),
 ("const note=sheet.kind==='zones'?'寸法・面積は表示桁で表記。名称の日本語表記・原本文字列・数値は付属記録に区別して保存。'","const note=sheet.kind==='zones'?(linked?'寸法・面積は表示桁。原本名称を保持し、平面札なしの行は原点座標を併記。':'寸法・面積は表示桁で表記。名称の日本語表記・原本文字列・数値は付属記録に区別して保存。')"),
 ("text(70,884,'原本設計情報の続き表（参考）・本図・施工・申請用途の認定ではありません')","text(70,884,linked?'原本設計情報の続き表・本図と一式で使用（参考・施工・申請用途不可）':'原本設計情報の続き表（参考）・本図・施工・申請用途の認定ではありません')"),
 ("export async function buildContinuationScheduleTableReferenceV2(document:FloorplanDocument,levelId:string){","export async function buildContinuationScheduleTableReferenceV2(document:FloorplanDocument,levelId:string,linked?:DenseSetPrimaryObservationV1){"),
 ("const all=plan.sheets.flatMap(s=>s.rows.map(r=>r.row));","""const all=plan.sheets.flatMap(s=>s.rows.map(r=>r.row));
 if(linked&&(linked.projectId!==plan.source.projectId||linked.levelId!==levelId||linked.revision!==plan.source.revision||
   JSON.stringify(all.map(r=>r.rowId))!==JSON.stringify([...linked.zones,...linked.openings].map(r=>r.rowId))))return fail('dense-set-row-lineage');"""),
 ("'zones',plan.source);","'zones',plan.source,linked);"),
 ("'openings',plan.source);","'openings',plan.source,linked);"),
 ("document.project.name,level.name);","document.project.name,level.name,linked);"),
 ("sourceText:r.row.sourceText,source:r.row.source,displayCells:r.cells", "sourceText:r.row.sourceText,source:r.row.source,...(linked?{primaryRow:[...linked.zones,...linked.openings].find(p=>p.rowId===r.row.rowId)}:{}),displayCells:r.cells"),
 ])
print(json.dumps(receipt,ensure_ascii=False,indent=2))
