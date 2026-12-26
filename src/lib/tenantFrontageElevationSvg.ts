import type {Level,TenantEvidenceV1,TenantFrontageElementV1} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';
import {tenantFrontageViewStation} from './tenantFrontageFrame';

export const TENANT_ELEVATION_PROFILE='tenant-frontage-concept-elevation-a3-v2';
const PAGE={width:420,height:297,left:10,right:410,plotLeft:35,plotRight:385,plotTop:35,plotBottom:169,tableTop:192,footerTop:275} as const;
type Scale=20|50;
type Issue='invalid-selection'|'invalid-context'|'invalid-collection'|'selected-layout-hold'|'unknown-height'|'scale-hold'|'sheet-content-hold'|'canonical-mismatch';
export type TenantFrontageElevationResult={ok:false;issue:Issue;reason?:string}|{ok:true;svg:string;profile:typeof TENANT_ELEVATION_PROFILE;scale:Scale;edgeId:string;layoutId:string;omittedUnknownCount:number;reviewIssues:readonly string[];};
const fail=(issue:Issue,reason?:string):TenantFrontageElevationResult=>({ok:false,issue,...(reason?{reason}:{})});
const xml=(s:string)=>s.replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[v]!));
// No user-generated raw SVG, hyperlinks, arbitrary CSS, or external resources.
const validText=(s:string)=>!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff\ud800-\udfff\r\n\t]/u.test(s);
const number=(v:number)=>String(Object.is(v,-0)?0:v);
const mm=(v:number)=>Math.abs(v*10-Math.round(v*10))<1e-6?String(Math.round(v*10)/10):v.toFixed(1)+'（丸め）';
const evidenceText=(e:TenantEvidenceV1)=>e.state==='unknown'?'未確認':`${e.label}${e.documentRef?' ／ '+e.documentRef:''}${e.recordedOn?' ／ '+e.recordedOn:''}`;
const wide=(s:string,size:number)=>Array.from(s).length*size; // conservative full-em width
function wraps(s:string,max:number,size:number):string[]{
 const glyphs=Array.from(s),perLine=Math.floor(max/size);if(perLine<1)return [];
 const lines:string[]=[];for(let i=0;i<glyphs.length;i+=perLine)lines.push(glyphs.slice(i,i+perLine).join(''));return lines.length?lines:[''];
}
function role(e:TenantFrontageElementV1):string{
 if(e.kind==='panel')return e.panelKind==='glass'?'panel-glass-schematic':'panel-opaque';
 if(e.kind==='entrance')return 'entrance-negative';
 if(e.kind==='sign')return 'sign-overlay';
 if(e.kind==='security-shutter')return 'shutter-closed-overlay';
 return 'unknown-omitted';
}
const ROLES:Record<string,{label:string;fill:string;stroke:string;dash:string}>={
 'panel-opaque':{label:'不透明',fill:'#d8dce1',stroke:'#5b6875',dash:''},
 'panel-glass-schematic':{label:'ガラス記号',fill:'#c5e2ea',stroke:'#32637a',dash:''},
 'entrance-negative':{label:'入口・負領域',fill:'none',stroke:'#406c53',dash:'2 1'},
 'sign-overlay':{label:'サイン参考',fill:'#eccd99',stroke:'#8c662b',dash:''},
 'shutter-closed-overlay':{label:'閉シャッター',fill:'url(#closed-shutter-hatch)',stroke:'#796886',dash:''},
 'unknown-omitted':{label:'未確認・図示なし',fill:'none',stroke:'#777',dash:'1 1'},
};
const text=(x:number,y:number,s:string,size=2.8,extra='')=>`<text x="${x}" y="${y}" font-size="${size}"${extra}>${xml(s)}</text>`;
const line=(x:number,y:number,x2:number,y2:number,extra='')=>`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" ${extra}/>`;
/** Supplemental FL projection rail; never a recalculation of frontage geometry.
 * All distinct authored levels must be printable with exact witnesses, a bounded
 * leader, and ordered text. If not, preserve the existing component schedule.
 * Geometry and standard-sheet scale never change to accommodate this rail. */
export function planTenantFlLevelChain(values:readonly number[],height:number,scale:20|50,faceRight:number,top:number,bottom:number){
 const levels=[...new Set([0,height,...values])].sort((a,b)=>b-a);
 if(!Number.isFinite(height)||height<=0||!(scale===20||scale===50)||!levels.every(v=>Number.isFinite(v)&&v>=0&&v<=height)||!Number.isFinite(faceRight)||!Number.isFinite(top)||!Number.isFinite(bottom)||Math.abs(bottom-top-height/scale)>1e-7)
  return {state:'hold',reason:'invalid-levels'} as const;
 if(levels.length<=2)return {state:'not-needed'} as const;
 const railX=faceRight+4,labelX=faceRight+9,fs=3,gap=5,lo=top+3,hi=bottom-3;
 const rows=levels.map(fl=>({fl,y:bottom-fl/scale,label:'FL'+mm(fl),center:0}));
 if(rows.some((r,i)=>r.y<top-1e-8||r.y>bottom+1e-8||labelX+wide(r.label,fs)>PAGE.right-1||
   i>0&&r.y-rows[i-1]!.y<.4)||hi-lo<(rows.length-1)*gap)
  return {state:'hold',reason:'print-fit'} as const;
 // Pack labels in source-y order, but never move witness ticks. Distinct
 // ordered endpoint and label-center sequences produce non-crossing leaders.
 let cursor=lo;
 for(const row of rows){row.center=Math.max(cursor,row.y);cursor=row.center+gap;}
 cursor=hi;
 for(const row of [...rows].reverse()){row.center=Math.min(cursor,row.center);cursor=row.center-gap;}
 if(rows[0]!.center<lo-1e-8||rows.at(-1)!.center>hi+1e-8||rows.some((r,i)=>i>0&&r.center-rows[i-1]!.center<gap-1e-8))
  return {state:'hold',reason:'label-fit'} as const;
 return {state:'ready',rows,railX,labelX,fs,top,bottom} as const;
}

/** One explicit, persisted edge per physical A3 sheet. No normal-plan output
 * integration. View stations come from the existing master; no projection
 * re-solve, world snapping, facade synthesis, or equipment geometry here. */
export function buildTenantFrontageElevationSvg(
 rawContext:unknown,levels:readonly Pick<Level,'id'|'height'|'elevation'>[],rawLayouts:unknown,edgeId:string,
):TenantFrontageElevationResult{
 return buildTenantFrontageElevationSvgAtScale(rawContext,levels,rawLayouts,edgeId);
}
function buildTenantFrontageElevationSvgAtScale(
 rawContext:unknown,levels:readonly Pick<Level,'id'|'height'|'elevation'>[],rawLayouts:unknown,edgeId:string,forcedScale?:Scale,
):TenantFrontageElevationResult{
 if(typeof edgeId!=='string'||!edgeId)return fail('invalid-selection');
 const context=sanitizeTenantContextV1(rawContext);
 if(!context)return fail('invalid-context');
 const inspection=inspectTenantFrontageLayoutsV1(rawLayouts,context,levels);
 if(!inspection.ok)return fail('invalid-collection',inspection.issue);
 const selected=inspection.rows.find(r=>r.layout.edgeId===edgeId);
 if(!selected||selected.state!=='concept-valid')return fail('selected-layout-hold',selected?.state==='hold'?(selected.frameIssue??selected.layoutIssue??selected.issue):'no-authored-layout');
 const m=selected.master,{frame,layout}=m;
 if(frame.owner!=='tenant'&&frame.owner!=='shared')return fail('canonical-mismatch');
 if(layout.heightMm===null)return fail('unknown-height','frontage-height-unknown');
 const height=layout.heightMm,width=frame.lengthMmExact,fl0=frame.levelElevationM*1000;
 if(![width,height,fl0].every(Number.isFinite)||width<=0||height<=0)return fail('canonical-mismatch');
 const candidates:readonly Scale[]=forcedScale===undefined?[20,50]:[forcedScale];
 const fit=candidates.find(d=>width/d<=PAGE.plotRight-PAGE.plotLeft&&height/d<=PAGE.plotBottom-PAGE.plotTop);
 if(!fit)return fail('scale-hold','no-A3-1:20-or-1:50');
 const scale:Scale=fit,pw=width/scale,ph=height/scale,ox=(PAGE.width-pw)/2,oy=PAGE.plotBottom;
 // Extremely small authored faces cannot convey a dimensioned elevation at these
 // print scales; do not enlarge or claim readable output.
 if(pw<22||ph<12)return fail('scale-hold','face-too-small-for-dimension-rails');
 const px=(v:number)=>ox+v/scale,py=(v:number)=>oy-v/scale;
 const sources:TenantEvidenceV1[]=[];
 const evidenceId=(e:TenantEvidenceV1)=>{
  const i=sources.findIndex(s=>JSON.stringify(s)===JSON.stringify(e));
  if(i>=0)return 'S'+(i+1);sources.push(e);return 'S'+sources.length;
 };
 const edge=context.edges.find(e=>e.id===edgeId);if(!edge)return fail('canonical-mismatch');
 const contextSource=evidenceId(context.evidence),edgeSource=evidenceId(edge.evidence),layoutSource=evidenceId(layout.evidence);
 const heading=`${context.facilityName} ／ 区画 ${context.unitName} ／ 辺 ${edgeId} ／ 階 ${frame.levelId} ／ 所有区分 ${frame.owner==='tenant'?'テナント':'共用（権限未確認）'}`;
 const sub=`共用側からの正面 ｜ station ${frame.viewReversed?'右へ減少':'右へ増加'} ｜ FL0 = 建物基準 ${mm(fl0)} mm ｜ 根拠 区画${contextSource}・辺${edgeSource}・面${layoutSource}`;
 if(![heading,sub].every(s=>validText(s)&&wide(s,2.8)<=400))return fail('sheet-content-hold','header-text');
 const rows=m.elements.map((g,i)=>{
  const e=layout.elements.find(e=>e.id===g.id);
  if(!e||e.kind!==g.kind)return null;
  const key=role(e),mark='E'+String(i+1).padStart(2,'0'),r=g.rect;
  const cells=[mark,e.id,ROLES[key]!.label,r?`${mm(r.startStationMm)} – ${mm(r.endStationMm)}`:'—',
   r?`${mm(r.bottomFlMm)} – ${mm(r.topFlMm)}`:'—',g.widthMm!==null&&g.heightMm!==null?`${mm(g.widthMm)} × ${mm(g.heightMm)}`:'—',evidenceId(e.evidence)+(e.evidence.state==='unknown'?' ※':'')];
  return {g,e,key,mark,cells};
 });
 if(rows.some(r=>r===null))return fail('canonical-mismatch');
 const entries=rows.flatMap(r=>r?[r]:[]);
 // Unknown footprints are never admitted to drawing, but exact authored metadata
 // and unknown source remain auditable in rows.
 const columns=[{x:10,w:14,title:'番号'},{x:24,w:79,title:'構成 ID'},{x:103,w:50,title:'区分'},{x:153,w:86,title:'station 始 – 終'},{x:239,w:70,title:'FL 下 – 上'},{x:309,w:79,title:'W × H'},{x:388,w:22,title:'根拠'}] as const;
 const fs=2.6,rowH=4.6;
 // Only app-authored UUID v4 IDs get two natural lines. Preserve all original
 // characters, including the original hyphen, and the existing exact ID metadata.
 // All other cells retain their original conservative width and one-line gate.
 const idLines=new Map<string,readonly string[]>();
 for(const row of entries){
  const full=row.cells[1]!;
  const wrapped=wide(full,fs)>columns[1]!.w-2&&/^frontage-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(full)
   ?[full.slice(0,28),full.slice(28)]:[full];
  if(wrapped.join('')!==full||wrapped.some(s=>!validText(s)||wide(s,fs)>columns[1]!.w-2)
    ||row.cells.some((s,i)=>i!==1&&(!validText(s)||wide(s,fs)>columns[i]!.w-2)))return fail('sheet-content-hold','component-table-text:'+row.e.id);
  idLines.set(row.e.id,wrapped);
 }
 const sourceRows=sources.flatMap((e,i)=>{
  const s=evidenceText(e);
  if(!validText(s))return [{invalid:true,mark:'',text:''}];
  return wraps(s,376,fs).map((t,j)=>({invalid:false,mark:j===0?'S'+(i+1):'',text:t}));
 });
 const tableEnd=PAGE.tableTop+7+(1+entries.reduce((n,r)=>n+idLines.get(r.e.id)!.length,0))*rowH,sourceStart=tableEnd+4,sourceEnd=sourceStart+sourceRows.length*rowH;
 if(sourceRows.some(r=>r.invalid)||sourceEnd>PAGE.footerTop-4)return fail('sheet-content-hold','rows-or-source-register');
 const a:string[]=[`<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" font-family="'Noto Sans CJK JP','Yu Gothic',Meiryo,sans-serif" fill="#25343a" data-profile="${TENANT_ELEVATION_PROFILE}" data-scale-denominator="${scale}" data-scale-unit="paper-mm" data-layout-id="${xml(layout.id)}" data-edge-id="${xml(edgeId)}" data-level-id="${xml(frame.levelId)}" data-owner="${frame.owner}" data-length-mm-exact="${number(width)}" data-height-mm-exact="${number(height)}" data-fl0-building-mm="${number(fl0)}" data-view-reversed="${frame.viewReversed}" data-scope="concept-only-not-approved-not-construction">`,
  '<rect width="420" height="297" fill="#fffef9"/>',
  '<defs><pattern id="closed-shutter-hatch" patternUnits="userSpaceOnUse" width="2" height="2"><rect width="2" height="2" fill="#e5dfeb"/><path d="M0 0L2 2" stroke="#a9a0b7" stroke-width=".18"/></pattern></defs>',
  text(10,14,'テナント正面展開図（概念）',5,' font-weight="bold"'),
  text(410,14,`A3 ｜ 1:${scale} ｜ mm`,3.5,' text-anchor="end" font-weight="bold"'),
  text(10,20,'概念・施工/承認未確認 ｜ ゼロ厚参考・光学/開閉/防火/支持・設備取付未認証',3.3,' fill="#923d2c" font-weight="bold"'),
  text(10,25,heading,2.8),text(10,30,sub,2.8),
  `<g data-role="elevation-profile" data-frame-paper-x="${ox}" data-frame-paper-y="${oy-ph}" data-frame-paper-width="${pw}" data-frame-paper-height="${ph}" stroke-width=".25">`,
  `<rect data-role="reference-outline" x="${ox}" y="${oy-ph}" width="${pw}" height="${ph}" fill="none" stroke="#748188" stroke-dasharray="2 1"/>`];
 // Distinct layers: opaque/glass partitions then entrance outline then overlays.
 // Unknown never renders; an opening remains logically negative with overlay
 // closed shutter even if the closed reference visually covers it.
 const order=['panel-opaque','panel-glass-schematic','entrance-negative','sign-overlay','shutter-closed-overlay'];
 for(const key of order)for(const row of entries.filter(r=>r.key===key)){
  const {g,e,mark}=row,r=g.rect,v=g.viewRect;
  if(!r||!v||g.widthMm===null||g.heightMm===null)return fail('canonical-mismatch','missing-view-rect');
  const style=ROLES[key]!,x=px(v.leftMm),y=py(v.topFlMm),w=g.widthMm/scale,h=g.heightMm/scale;
  a.push(`<g data-role="component" data-component-role="${key}" data-component-id="${xml(e.id)}" data-mark="${mark}" data-station-start-mm="${number(r.startStationMm)}" data-station-end-mm="${number(r.endStationMm)}" data-fl-bottom-mm="${number(r.bottomFlMm)}" data-fl-top-mm="${number(r.topFlMm)}" data-evidence="${e.evidence.state}"${e.kind==='security-shutter'?` data-entrance-id="${xml(e.entranceId)}"`:''}>`,
   `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${style.fill}" stroke="${style.stroke}"${style.dash?` stroke-dasharray="${style.dash}"`:''}/>`,'</g>');
 }
 // In-face labels are admitted only where they are unambiguously readable.
 // All other known rows must receive an explicit reference callout or HOLD.
 const external:typeof entries=[];
 for(const row of entries){
  const v=row.g.viewRect;
  if(!v||row.key==='unknown-omitted'||row.g.widthMm===null||row.g.heightMm===null)continue;
  if(row.g.widthMm/scale<14||row.g.heightMm/scale<6){external.push(row);continue;}
  const x=(v.leftMm+v.rightMm)/2,y=(v.bottomFlMm+v.topFlMm)/2;
  const overlaps=entries.some(other=>other!==row&&other.key!=='unknown-omitted'&&other.g.viewRect&&
   other.g.viewRect.leftMm<x+6*scale&&other.g.viewRect.rightMm>x-6*scale&&
   other.g.viewRect.bottomFlMm<y+3*scale&&other.g.viewRect.topFlMm>y-3*scale);
  if(!overlaps)a.push(text(px(x),py(y)+1,row.mark,2.8,` text-anchor="middle" fill="#25343a" data-role="component-mark" data-component-id="${xml(row.e.id)}"`));
  else external.push(row);
 }
 a.push('</g>');
 if(external.length){
  const geometryTop=oy-ph,topGap=geometryTop-PAGE.plotTop;
  if(topGap<14){
   // The first valid physical scale can still lack annotation headroom. Only
   // that specific 1:20 failure allows a fresh 1:50 attempt. Re-run *all*
   // authored context/identity, physical fit, typography, callout, source
   // and footer checks; discard incomplete SVG, never resize it or its text.
   if(scale===20&&forcedScale===undefined){
    const retry=buildTenantFrontageElevationSvgAtScale(rawContext,levels,rawLayouts,edgeId,50);
    if(retry.ok)return retry;
   }
   // Preserve the original HOLD and reason when no complete sheet is possible.
   return fail('sheet-content-hold','component-callout-headroom');
  }
  const markSize=2.8;
  // Distribute same/overlapping plan stations across the face without altering
  // the component extents. Explicit role-ranked anchors for coincident overlays.
  const rank:Record<string,number>={'entrance-negative':.18,'panel-opaque':.35,'panel-glass-schematic':.35,'sign-overlay':.65,'shutter-closed-overlay':.82};
  const callouts=external.map(row=>{
   const v=row.g.viewRect!;
   const refX=px(v.leftMm+(v.rightMm-v.leftMm)*(rank[row.key]??.5));
   const label=row.mark+' '+ROLES[row.key]!.label;
   return {row,refX,refY:py(v.topFlMm),label,w:wide(label,markSize)+4,left:0};
  }).sort((a,b)=>a.refX-b.refX||a.refY-b.refY||a.row.mark.localeCompare(b.row.mark));
  if(callouts.some((c,i)=>i>0&&c.refX-callouts[i-1]!.refX<.5))return fail('sheet-content-hold','component-callout-anchor-collision');
  const gap=4,available=PAGE.right-PAGE.left;
  if(callouts.reduce((sum,c)=>sum+c.w,0)+gap*Math.max(0,callouts.length-1)>available)return fail('sheet-content-hold','component-callout-width');
  let cursor:number=PAGE.left;
  for(const c of callouts){c.left=Math.max(cursor,c.refX-c.w/2);cursor=c.left+c.w+gap;}
  cursor=PAGE.right;
  for(const c of [...callouts].reverse()){c.left=Math.min(c.left,cursor-c.w);cursor=c.left-gap;}
  if(callouts[0]!.left<PAGE.left)return fail('sheet-content-hold','component-callout-placement');
  // Center the packed identifiers over their actual anchors without changing
  // ordering or minimum gap. This avoids long one-sided annotation fans.
  const wantedShift=callouts.reduce((sum,c)=>sum+c.refX-c.left-c.w/2,0)/callouts.length;
  const first=callouts[0]!,last=callouts.at(-1)!;
  const shift=Math.min(PAGE.right-last.left-last.w,Math.max(PAGE.left-first.left,wantedShift));
  for(const c of callouts)c.left+=shift;
  const bandCenter=(first.left+last.left+last.w)/2;
  const labelY=geometryTop-Math.min(30,Math.max(10,topGap/2));
  const hingeY=geometryTop-4;
  const note='構成番号・重ね面参照（破線は指示線、実形状ではない）';
  const noteHalf=wide(note,2.6)/2,noteCenter=Math.max(PAGE.left+noteHalf,Math.min(PAGE.right-noteHalf,bandCenter));
  a.push(text(noteCenter,labelY-5,note,2.6,' fill="#52646a" text-anchor="middle"'));
  for(const c of callouts){
   const mid=c.left+c.w/2,color=ROLES[c.row.key]!.stroke;
   a.push(`<g data-role="component-callout" data-component-id="${xml(c.row.e.id)}" data-component-role="${c.row.key}" data-reference-x="${c.refX}" data-reference-y="${c.refY}">`,
    `<path d="M ${mid} ${labelY+1.5} L ${c.refX} ${hingeY} L ${c.refX} ${c.refY}" fill="none" stroke="${color}" stroke-width=".22" stroke-dasharray="1.1 .65"/>`,
    `<circle cx="${c.refX}" cy="${c.refY}" r=".65" fill="${color}" stroke="#fffef9" stroke-width=".1"/>`,
    text(mid,labelY,c.label,markSize,` text-anchor="middle" fill="${color}"`),'</g>');
  }
 }
 // Canonical station chain: every distinct known endpoint has a true-position
 // witness, even where text cannot fit. Endpoint labels/interval widths are
 // independently collision-checked; congested values stay exact in the
 // retained source schedule, never reposition their witness or round geometry.
 const stations=[...new Set([0,width,...entries.filter(row=>row.key!=='unknown-omitted').flatMap(row=>row.g.rect?[row.g.rect.startStationMm,row.g.rect.endStationMm]:[])])]
   .map(value=>({value,x:px(tenantFrontageViewStation(frame,value)!)})).sort((a,b)=>a.x-b.x);
 const stationRows=stations.map((st,i)=>{
  const label='S'+mm(st.value),w=wide(label,2.6);
  return {st,i,label,left:st.x-w/2,right:st.x+w/2};
 });
 const placed:typeof stationRows=[];
 for(const item of [stationRows[0]!,stationRows.at(-1)!,...stationRows.slice(1,-1)]){
  if(item.left<PAGE.left||item.right>PAGE.right||placed.some(other=>item.left<other.right+1.5&&item.right>other.left-1.5))continue;
  placed.push(item);
 }
 let deferred=placed.length!==stations.length;
 a.push(`<g data-role="station-chain" data-direction="${frame.viewReversed?'decreasing':'increasing'}" stroke="#465a62" stroke-width=".20">`,
  line(ox,oy+5,ox+pw,oy+5));
 for(const row of stationRows){
  const {st}=row;
  a.push(`<g data-role="station-witness" data-station-mm-exact="${number(st.value)}" data-label-mode="${placed.includes(row)?'printed':'schedule-reference'}">`,
   line(st.x,oy,st.x,oy+6),line(st.x-.75,oy+5.75,st.x+.75,oy+4.25));
  if(placed.includes(row))a.push(text(st.x,oy+9.4,row.label,2.6,' stroke="none" text-anchor="middle"'));
  a.push('</g>');
 }
 for(let i=1;i<stations.length;i++){
  const first=stations[i-1]!,last=stations[i]!,dist=Math.abs(last.value-first.value),label=mm(dist),fits=last.x-first.x>=wide(label,2.6)+3;
  a.push(`<g data-role="station-interval" data-first-mm-exact="${number(first.value)}" data-last-mm-exact="${number(last.value)}" data-width-mm-exact="${number(dist)}" data-label-mode="${fits?'printed':'schedule-reference'}">`);
  if(fits)a.push(text((first.x+last.x)/2,oy+3.7,label,2.6,' stroke="none" text-anchor="middle"'));else deferred=true;
  a.push('</g>');
 }
 a.push('</g>');
 // Supplementary right-hand FL rail. Known authored footprints only, deduped
 // across coincident component edges; unknown entries are not treated as geometry.
 const flLevels=entries.filter(row=>row.key!=='unknown-omitted').flatMap(row=>row.g.rect?[row.g.rect.bottomFlMm,row.g.rect.topFlMm]:[]);
 const flChain=planTenantFlLevelChain(flLevels,height,scale,ox+pw,oy-ph,oy);
 if(flChain.state==='ready'){
  const {railX,labelX,fs,rows}=flChain;
  a.push(`<g data-role="fl-level-chain" data-fl-datum="local-floor" data-level-count="${rows.length}" data-paper-rail-x="${railX}" stroke="#465a62" stroke-width=".20">`,
   line(railX,flChain.top,railX,flChain.bottom,'data-role="fl-level-spine"'));
  for(const row of rows){
   a.push(`<g data-role="fl-level-witness" data-fl-mm-exact="${number(row.fl)}" data-true-paper-y="${number(row.y)}" data-label-paper-y="${number(row.center)}">`,
    line(ox+pw+1,row.y,railX+1,row.y,'data-role="fl-level-tick"'),
    line(railX+1,row.y,labelX-1,row.center,'data-role="fl-level-leader"'),
    text(labelX,row.center+1,row.label,fs,' stroke="none" data-role="fl-level-label"'),'</g>');
  }
  a.push('</g>');
 }
 a.push(
  `<g data-role="dimension-rails" stroke="#34464c" stroke-width=".20" fill="none">`,
  line(ox,oy+10.5,ox,oy+16),line(ox+pw,oy+10.5,ox+pw,oy+16),line(ox,oy+14,ox+pw,oy+14),
  line(ox-1,oy+15,ox+1,oy+13),line(ox+pw-1,oy+15,ox+pw+1,oy+13),
  line(ox-4,oy,ox-4,oy-ph),line(ox-6,oy,ox,oy),line(ox-6,oy-ph,ox,oy-ph),
  line(ox-5,oy+1,ox-3,oy-1),line(ox-5,oy-ph+1,ox-3,oy-ph-1),
  '</g>',
  text(ox+pw/2,oy+17.8,`全幅 ${mm(width)}`,3,' text-anchor="middle" data-role="overall-width"'),
  text(ox-7,oy-ph/2,`全高 ${mm(height)}`,3,` text-anchor="middle" transform="rotate(-90 ${ox-7} ${oy-ph/2})" data-role="overall-height"`),
  text(ox,oy-1,'FL0',2.6,' text-anchor="end" data-role="fl-zero"'),
  text(10,PAGE.tableTop,`構成・根拠一覧（mm｜未確認 ${entries.filter(r=>r.key==='unknown-omitted').length} 件は図示なし）`,3.2,' font-weight="bold"'));
 if(deferred)a.push(text(410,PAGE.tableTop,flChain.state==='hold'?'密集station・区間寸法・FLは構成表参照':'密集station・区間寸法は構成表参照',2.6,' text-anchor="end" fill="#52646a"'+(flChain.state==='hold'?' data-role="fl-level-chain-hold"':'') ));
 else if(flChain.state==='hold')a.push(text(410,PAGE.tableTop,'FL寸法は構成表参照',2.6,' text-anchor="end" fill="#52646a" data-role="fl-level-chain-hold"'));
 let yy=PAGE.tableTop+5;
 for(const col of columns)a.push(text(col.x+1,yy,col.title,fs,' font-weight="bold"'));
 a.push(line(10,yy+1.2,410,yy+1.2,'stroke="#839096" stroke-width=".2"'));
 yy+=rowH;
 for(const row of entries){
  a.push(`<g data-role="component-schedule-row" data-component-id="${xml(row.e.id)}" data-component-role="${row.key}" data-evidence="${row.e.evidence.state}">`);
  const ids=idLines.get(row.e.id)!;
  row.cells.forEach((c,i)=>{
   if(i===1&&ids.length>1)ids.forEach((part,j)=>a.push(text(columns[i]!.x+1,yy+j*rowH,part,fs,` data-role="component-id-line" data-line-index="${j}"`)));
   else a.push(text(columns[i]!.x+1,yy,c,fs));
  });
  a.push(line(10,yy+(ids.length-1)*rowH+1.2,410,yy+(ids.length-1)*rowH+1.2,'stroke="#c8d0d1" stroke-width=".15"'),'</g>');
  yy+=ids.length*rowH;
 }
 a.push(text(10,sourceStart-1,'根拠参照（出典記載は承認・現地測定の保証ではない）',2.8,' font-weight="bold"'));
 let sy=sourceStart+rowH;
 for(const row of sourceRows){a.push(text(11,sy,row.mark,fs,' font-weight="bold"'),text(32,sy,row.text,fs));sy+=rowH;}
 a.push(line(10,PAGE.footerTop,410,PAGE.footerTop,'stroke="#839096" stroke-width=".25"'));
 let lx=10;
 for(const k of order){const r=ROLES[k]!;
  a.push(`<rect x="${lx}" y="279" width="4" height="3.5" fill="${r.fill}" stroke="${r.stroke}" stroke-width=".25"${r.dash?` stroke-dasharray="${r.dash}"`:''}/>`,text(lx+5.5,282,r.label,2.6));lx+=75;}
 a.push(text(10,288,'無着色域は未割当・入口等であり構造壁ではない。斜辺の表示寸法は0.1mm丸め、図形は正本値。印刷時は実際のサイズ。',2.8),
  text(10,292,'本図は保存済み概念資料の独立参照。通常の平面図・什器図・数量・費用・施工図・承認出力とは別。',2.8),
  // Independent paper-length witness in the unused right footer. The tick
  // centre distance is exactly 50 paper mm at either already chosen scale.
  // No geometry resize or scale selection change. Actual printer calibration
  // remains the reader's measurement, not an output certification.
  `<g data-role="print-scale-check" data-paper-length-mm="50" data-model-length-mm="${50*scale}" data-scale-denominator="${scale}" stroke="#34464c" stroke-width=".20">`,
  text(370,286,'印刷確認（図上50 mm）',2.6,' stroke="none" text-anchor="middle"'),
  line(345,289,395,289,'data-role="print-scale-span"'),
  ...[345,370,395].map((x,i)=>line(x,287.8,x,290.2,`data-role="print-scale-tick" data-paper-station-mm="${i*25}"`)),
  text(370,293,`実寸 ${50*scale} mm`,2.6,' stroke="none" text-anchor="middle"'),
  '</g>','</svg>');
 return {ok:true,svg:a.join('\n'),profile:TENANT_ELEVATION_PROFILE,scale,edgeId,layoutId:layout.id,omittedUnknownCount:entries.filter(r=>r.key==='unknown-omitted').length,reviewIssues:[...m.reviewIssues]};
}
