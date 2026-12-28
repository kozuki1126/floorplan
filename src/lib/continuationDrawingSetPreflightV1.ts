import type {FloorplanDocument,Opening,Wall,Zone} from '../types';
import {zoneKindLabel} from '../data/templates';
import {formatArea,zoneArea} from './geometry';
import {formatZoneDimensions} from './units';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {deriveExteriorOpeningPlans2D} from './storefrontPlan2D';

/** Private continuation schedule preflight only. Never hides tables in a normal
 * drawing or renders/admits a partial set. Explicit A3 drawing-set integration later. */
export const CONTINUATION_A3_V1=Object.freeze({
 paperMm:[420,297] as const,viewBox:[1400,990] as const,
 fontSize:14,lineHeight:17,minRowHeight:38,rowPadding:12,
 columnWidth:612,columnGap:36,textWidth:578,
 startX:70,firstRowY:140,lastRowBottom:835,
});
type RowRole='zone-native'|'opening-native'|'opening-derived-reference';
type Row={rowId:string;sourceId:string;role:RowRole;sourceText:readonly string[];source:Readonly<Record<string,unknown>>};
type RowLayout={row:Row;lines:readonly (readonly string[])[];height:number;column:0|1;y:number};
type Sheet={sheetId:string;sheetNumber:string;kind:'zones'|'openings';scale:'NTS';rows:readonly RowLayout[]};
type Failure={ok:false;issue:string;rowId?:string;stage:'preflight';drawingAdmission:false};
const fail=(issue:string,rowId?:string):Failure=>({ok:false,issue,...(rowId?{rowId}:{}),stage:'preflight',drawingAdmission:false});
const safeId=(s:unknown):s is string=>typeof s==='string'&&s.trim().length>0&&s.length<=256&&!/[\u0000-\u001f\u007f]/u.test(s);
const safeText=(s:unknown):s is string=>typeof s==='string'&&s.length<=4000&&!/[\u0000-\u001f\u007f]/u.test(s);
const uniq=(items:ReadonlyArray<{id:string}>)=>items.every(x=>safeId(x.id))&&new Set(items.map(x=>x.id)).size===items.length;
const finite=(...n:number[])=>n.every(Number.isFinite);
const id=(...parts:string[])=>parts.map(encodeURIComponent).join(':');
/** Same deterministic glyph advance model as the existing A3 schedule.
 * New continuation only; existing embedded renderer is untouched. */
export function continuationTextWidthV1(text:string):number{
 const font=CONTINUATION_A3_V1.fontSize;
 return Array.from(text).reduce((w,g)=>{
  if(g===' '||g==='\t')return w+font*.34;if(g==='\u3000')return w+font;
  if(/^[A-Z0-9]$/.test(g))return w+font*.64;if(/^[a-z]$/.test(g))return w+font*.56;
  if(/^[.,:;!?'"\x60|/\\()[\]{}+\-=]$/.test(g))return w+font*.38;
  if(/^[\u0020-\u007e]$/.test(g))return w+font*.68;return w+font;
 },0);
}
export function wrapContinuationTextV1(text:string):readonly string[]|null{
 if(!safeText(text))return null;
 const result:string[]=[];let line='';
 for(const glyph of Array.from(text)){
  if(continuationTextWidthV1(glyph)>CONTINUATION_A3_V1.textWidth)return null;
  if(line&&continuationTextWidthV1(line+glyph)>CONTINUATION_A3_V1.textWidth){result.push(line);line='';}
  line+=glyph;
 }
 if(line||!result.length)result.push(line);
 if(result.join('')!==text||result.some(x=>continuationTextWidthV1(x)>CONTINUATION_A3_V1.textWidth+1e-9))return null;
 return result;
}
function zoneRow(z:Zone,index:number,projectId:string,levelId:string):Row|null{
 const area=zoneArea(z);
 if(!safeText(z.name)||!finite(z.x,z.y,z.width,z.depth,area)||z.width<=0||z.depth<=0||area<=0)return null;
 return {rowId:id(projectId,levelId,'zone-native',z.id),sourceId:z.id,role:'zone-native',sourceText:[String(index+1)+'. '+z.name,zoneKindLabel(z.kind)+' · '+formatZoneDimensions(z.width,z.depth)+' · '+formatArea(area)],
  source:{name:z.name,kind:z.kind,widthM:z.width,depthM:z.depth,areaM2:area,polygon:z.polygon?.map(p=>({...p}))??null}};
}
function openingRow(o:Opening,w:Wall,projectId:string,levelId:string,role:'opening-native'|'opening-derived-reference',zoneId?:string):Row|null{
 if(!safeId(o.id)||!safeId(w.id)||!safeText(o.name)||!safeText(w.name)||!finite(o.offset,o.width,o.height,o.sillHeight)||o.width<=0||o.height<=0||o.offset<0||o.sillHeight<0)return null;
 const mm=(n:number)=>String(Number((n*1000).toFixed(3)))+' mm';
 return {rowId:id(projectId,levelId,role,o.id),sourceId:o.id,role,
 sourceText:[(role==='opening-native'?'正本開口 · ':'計画由来参考（正本開口なし） · ')+o.name,
  '種別 '+o.kind+' · W '+mm(o.width)+' · H '+mm(o.height)+' · FL下端 '+mm(o.sillHeight),
  'ホスト '+w.name+' · 中心位置 '+mm(o.offset)+' · 開閉 '+o.operation+' · 吊元 '+o.handing],
 source:{name:o.name,kind:o.kind,hostWallId:w.id,hostWallName:w.name,offsetM:o.offset,widthM:o.width,heightM:o.height,sillHeightM:o.sillHeight,operation:o.operation,handing:o.handing,leafCount:o.leafCount??null,opensToward:o.opensToward??null,zoneId:zoneId??null}};
}
export function paginateContinuationRowsV1(rows:readonly Row[],kind:Sheet['kind'],sourceKey:string):{ok:true;sheets:readonly Sheet[]}|Failure{
 if(!safeId(sourceKey)||new Set(rows.map(r=>r.rowId)).size!==rows.length||rows.length>500)return fail('row-identity-or-count');
 const laid:RowLayout[]=[];
 for(const row of rows){
  const wrapped=row.sourceText.map(wrapContinuationTextV1);
  if(wrapped.some(v=>v===null))return fail('row-text-unsupported',row.rowId);
  const lines=wrapped as readonly (readonly string[])[];
  const height=Math.max(CONTINUATION_A3_V1.minRowHeight,lines.reduce((n,l)=>n+l.length,0)*CONTINUATION_A3_V1.lineHeight+CONTINUATION_A3_V1.rowPadding);
  if(height>CONTINUATION_A3_V1.lastRowBottom-CONTINUATION_A3_V1.firstRowY)return fail('row-too-tall',row.rowId);
  laid.push({row,lines,height,column:0,y:0});
 }
 const sheets:Sheet[]=[];let pageRows:RowLayout[]=[];let col:0|1=0,y=CONTINUATION_A3_V1.firstRowY;
 const flush=()=>{if(pageRows.length){const n=sheets.length+1,code=kind==='zones'?'Z':'O';sheets.push({sheetId:id(sourceKey,'schedule',kind,String(n)),sheetNumber:'A-01-'+code+String(n).padStart(2,'0'),kind,scale:'NTS',rows:pageRows});pageRows=[];}};
 for(const row of laid){
  if(y+row.height>CONTINUATION_A3_V1.lastRowBottom){
   if(col===0)col=1;else{flush();col=0;}y=CONTINUATION_A3_V1.firstRowY;
  }
  pageRows.push({...row,column:col,y});y+=row.height;
 }
 flush();
 const found=sheets.flatMap(s=>s.rows.map(r=>r.row.rowId));
 if(JSON.stringify(found)!==JSON.stringify(rows.map(r=>r.rowId)))return fail('row-coverage');
 return {ok:true,sheets};
}
export async function planContinuationDrawingSetV1(doc:FloorplanDocument,levelId:string){
 const canonical=captureCanonicalDocument(doc);
 if(!canonical||doc.app!=='floorplan'||doc.version!==4||!safeId(doc.project.id)||!safeId(doc.updatedAt)||!safeId(levelId))return fail('source-unconfirmed');
 if(!uniq(doc.levels)||!uniq(doc.zones)||!uniq(doc.walls)||!uniq(doc.openings)||!uniq(doc.ceilings))return fail('ambiguous-source-identity');
 if(doc.levels.filter(l=>l.id===levelId).length!==1)return fail('level-unconfirmed');
 // This first vertical slice only supports zone/opening schedules. Never omit
 // ceiling/vertical details that the ordinary plan would otherwise require.
 if(doc.ceilings.some(c=>c.levelId===levelId)||doc.verticalConnections.length)return fail('additional-schedules-not-yet-supported');
 const zones=doc.zones.filter(z=>z.levelId===levelId),walls=doc.walls.filter(w=>w.levelId===levelId);
 if(!doc.openings.every(o=>doc.walls.some(w=>w.id===o.hostWallId)))return fail('opening-host-unconfirmed');
 const native=doc.openings.filter(o=>walls.some(w=>w.id===o.hostWallId));
 const zoneRows:Row[]=[],openingRows:Row[]=[];
 for(const [i,z]of zones.entries()){const r=zoneRow(z,i,doc.project.id,levelId);if(!r)return fail('invalid-zone-row',z.id);zoneRows.push(r);}
 for(const o of native){const w=walls.find(w=>w.id===o.hostWallId)!;const r=openingRow(o,w,doc.project.id,levelId,'opening-native');if(!r)return fail('invalid-opening-row',o.id);openingRows.push(r);}
 let derived:ReturnType<typeof deriveExteriorOpeningPlans2D>;
 try{derived=deriveExteriorOpeningPlans2D({project:doc.project,zones:doc.zones,walls:doc.walls,openings:doc.openings,levelId});}catch{return fail('derived-opening-unconfirmed');}
 if(derived.filter(x=>x.source==='authored').some(x=>!native.some(o=>o.id===x.opening.id)))return fail('authored-opening-lineage-mismatch');
 for(const d of derived.filter(x=>x.source==='derived')){
  if(native.some(o=>o.id===d.opening.id)||!zones.some(z=>z.id===d.zoneId))return fail('derived-opening-identity-conflict',d.opening.id);
  const r=openingRow(d.opening,d.wall,doc.project.id,levelId,'opening-derived-reference',d.zoneId);if(!r)return fail('invalid-derived-opening-row',d.opening.id);openingRows.push(r);
 }
 const sourceKey=id(doc.project.id,levelId,'drawing-set-v1');
 const a=paginateContinuationRowsV1(zoneRows,'zones',sourceKey);if(!a.ok)return a;
 const b=paginateContinuationRowsV1(openingRows,'openings',sourceKey);if(!b.ok)return b;
 const sheets=[...a.sheets,...b.sheets];
 if(!sheets.length)return fail('no-schedule-rows');
 const sourceSHA=await recoverySha(canonical.canonicalText);
 const again=captureCanonicalDocument(doc);if(!again||again.canonicalText!==canonical.canonicalText||again.ownShapeText!==canonical.ownShapeText)return fail('source-changed-during-preflight');
 return {ok:true as const,terminal:'CONTINUATION_SCHEDULE_PREFLIGHT_ONLY' as const,source:{projectId:doc.project.id,levelId,revision:doc.updatedAt,documentSHA256:sourceSHA},primary:{sheetId:id(sourceKey,'primary'),sheetNumber:'A-01',crossreferences:sheets.map(s=>({sheetId:s.sheetId,sheetNumber:s.sheetNumber,kind:s.kind}))},
 counts:{nativeZones:zoneRows.length,nativeOpenings:native.length,derivedOpeningReferences:openingRows.length-native.length},sheets,
 paper:CONTINUATION_A3_V1,drawingAdmission:false as const,rasterAdmission:false as const};
}
