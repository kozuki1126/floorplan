/** Independent AOP3 diagnostic only. No app/worker/export imports this module.
 * Reuse exact AOP2 admitted source; do not substitute or infer lost marks.
 * This is not a PDF writer or standards-conformity claim. */
import type { FloorplanDocument } from '../types';
import { PLAN_SVG_FONT_FAMILY } from './planSvg';
import { inspectOpeningScheduleCandidate, type ObservedNativeCandidate } from './openingScheduleObservation';
import { SUPPORTED } from './architecturalOpeningFontCoverage';
import { parseSvg, type SvgNode } from './svgCanvasRenderer';

export const OPENING_MARK_DIAGNOSTIC_PROFILE='architectural-A3-opening-marks-native-diagnostic-v1';
type Admitted=Extract<ObservedNativeCandidate,{ok:true}>;
type Row=Admitted['rows'][number];
type Rect={left:number;top:number;right:number;bottom:number};
export type OpeningMarkLane={mark:string;openingId:string;hostWallId:string;origin:Row['origin'];box:Rect;inkLane:Rect;centerMm:{x:number;y:number};fontSizeMm:number;color:[number,number,number]};
const MM=.3, WIDTH=3360, HEIGHT=2376, PIXELS_PER_MM=8;
const INSET_MM=.3; // source .3mm border: half stroke .15mm + .15mm inner clearance
const all=(n:SvgNode):SvgNode[]=>[n,...n.children.flatMap(all)];
function req(v:unknown,m:string):asserts v {if(!v)throw Error(m);}
const eq=(a:Record<string,string>,b:Record<string,string>)=>Object.keys(a).length===Object.keys(b).length&&Object.entries(b).every(([k,v])=>a[k]===v);
const clone=(n:SvgNode):SvgNode=>({...n,attributes:{...n.attributes},children:n.children.map(clone)});
const one=(nodes:SvgNode[],m:string)=>{req(nodes.length===1,'unique '+m);return nodes[0]!;};
const exactText=(n:SvgNode|undefined,t:string)=>n?.name==='#text'&&n.text===t&&n.children.length===0;
const finite=(v:string|undefined)=>v!==undefined&&v.trim()!==''&&Number.isFinite(Number(v));
const overlap=(a:Rect,b:Rect)=>Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top);
const within=(a:Rect,b:Rect)=>a.left>=b.left&&a.right<=b.right&&a.top>=b.top&&a.bottom<=b.bottom;
const keys=['data-role','data-opening-tag','data-tag-mode','data-tag-x','data-tag-y','data-tag-width','data-tag-depth','data-tag-screen-x','data-tag-screen-y','data-tag-screen-width','data-tag-screen-height','data-tag-detail','transform'];

/** Internal exact source-node observer exported for independent negative tests.
 * Not sufficient on its own for native admission; use inspectOpeningMarkDiagnostic.
 * Late-paint / raster isolation are separately verified before native rendering. */
export function inspectExactOpeningMarkNodes(root:SvgNode,rows:readonly Row[],covered:ReadonlySet<number>):OpeningMarkLane[]{
 const a=root.attributes,nodes=all(root);
 req(root.name==='svg'&&a.width==='420mm'&&a.height==='297mm'&&a.viewBox==='0 0 1400 990'&&a['data-scale-mode']==='jis'&&['50','100'].includes(a['data-scale-denominator']??'')&&a['font-family']===PLAN_SVG_FONT_FAMILY&&!a.transform&&!a.style&&!a.opacity,'mark physical A3');
 req(rows.length>0&&rows.length<=12&&new Set(rows.map(r=>r.mark)).size===rows.length&&new Set(rows.map(r=>r.openingId)).size===rows.length,'mark source cardinality');
 const parent=one(nodes.filter(n=>n.attributes.id==='opening-tags'),'opening-tags');
 req(root.children.includes(parent)&&parent.name==='g'&&eq(parent.attributes,{id:'opening-tags'}),'mark parent hierarchy');
 const tagNodes=nodes.filter(n=>n.attributes['data-opening-tag']!==undefined||n.attributes['data-role']==='opening-tag');
 req(parent.children.length===rows.length&&tagNodes.length===rows.length&&parent.children.every(n=>tagNodes.includes(n)),'mark tag/source bijection');
 const scale=Number(a['data-scale-svg-units-per-meter']);req(finite(a['data-scale-svg-units-per-meter'])&&scale>0,'mark scale metadata');
 const seen:OpeningMarkLane[]=[];
 for(const [i,row] of rows.entries()){
  const n=one(tagNodes.filter(t=>t.attributes['data-opening-tag']===row.mark),'mark '+row.mark),b=n.attributes;
  req(parent.children[i]===n&&n.name==='g'&&Object.keys(b).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(b,k))&&b['data-role']==='opening-tag'&&b['data-tag-mode']==='reference','mark exact hierarchy/attributes');
  req((row.origin==='registered'?/^[DWP]\d{2,}$/:/^[ER]\d{2,}$/).test(row.mark)&&[...row.mark].every(c=>covered.has(c.codePointAt(0)!)),'mark source/unknown glyph');
  req(row.widthM===row.placedWidthM&&row.offsetM===row.placedCenterOffsetM,'mark geometry clamped HOLD');
  const detail=`${row.mark} W${Math.round(row.widthM*1000)} @${Math.round(row.offsetM*1000)}`;
  req(b['data-tag-detail']===detail&&n.children.length===3,'mark source detail');
  const [title,rect,text]=n.children;
  req(title?.name==='title'&&eq(title.attributes,{})&&title.children.length===1&&exactText(title.children[0],detail),'mark title');
  req(rect?.name==='rect'&&rect.children.length===0&&eq(rect.attributes,{x:'-24',y:'-12.5',width:'48',height:'25',rx:'4',fill:'#fffef9','fill-opacity':'0.98',stroke:'#5c746b','stroke-width':'1'}),'mark exact rounded frame');
  req(text?.name==='text'&&eq(text.attributes,{x:'0',y:'1','text-anchor':'middle','dominant-baseline':'central','font-size':'14','font-weight':'bold',fill:'#29473f'})&&text.children.length===1&&exactText(text.children[0],row.mark),'mark literal text/style');
  // Only the exact upright source transform; even equivalent rotation syntax
  // or alternative transform orders are not admitted by this first diagnostic.
  const raw=b.transform?.match(/^translate\(([^\s()]+) ([^\s()]+)\) rotate\(0\)$/);
  req(raw&&finite(raw[1])&&finite(raw[2]),'mark rotated/unknown transform HOLD');
  const cx=Number(raw[1]),cy=Number(raw[2]),box={left:(cx-24)*MM,right:(cx+24)*MM,top:(cy-12.5)*MM,bottom:(cy+12.5)*MM};
  req(within(box,{left:0,top:0,right:420,bottom:297}),'mark sheet bounds');
  // Screen metadata stored to 0.01u, world dimensions to 0.0001m.
  // Original transform retains full precision. Tolerance is solely its
  // existing display-format rounding, never a geometry/ink relaxation.
  const near=(v:string|undefined,num:number,tol:number)=>finite(v)&&Math.abs(Number(v)-num)<=tol;
  req(near(b['data-tag-screen-x'],cx-24,.00501)&&near(b['data-tag-screen-y'],cy-12.5,.00501)&&b['data-tag-screen-width']==='48.00'&&b['data-tag-screen-height']==='25.00'&&finite(b['data-tag-x'])&&finite(b['data-tag-y'])&&near(b['data-tag-width'],48/scale,.000051)&&near(b['data-tag-depth'],25/scale,.000051),'mark recorded geometry');
  // Distinct framed tags including half border thickness. Conservative:
  // positive intersection (or contact within border) rejects all marks.
  const painted={left:box.left-.15,right:box.right+.15,top:box.top-.15,bottom:box.bottom+.15};
  req(seen.every(v=>!overlap(painted,{left:v.box.left-.15,right:v.box.right+.15,top:v.box.top-.15,bottom:v.box.bottom+.15})),'mark overlap HOLD');
  const inkLane={left:box.left+INSET_MM,right:box.right-INSET_MM,top:box.top+INSET_MM,bottom:box.bottom-INSET_MM};
  seen.push({mark:row.mark,openingId:row.openingId,hostWallId:row.hostWallId,origin:row.origin,box,inkLane,centerMm:{x:cx*MM,y:(cy+1)*MM},fontSizeMm:14*MM,color:[41,71,63]});
 }
 return seen;
}
const removeRows=(n:SvgNode):SvgNode=>({...n,attributes:{...n.attributes},children:n.children.filter(c=>c.attributes['data-opening-schedule-row']===undefined).map(removeRows)});
/** Produce two independent raster inputs. AOP2 rasterRoot retains existing
 * tag marks; candidate rasterRoot removes exactly the one text child per tag.
 * The third root contains original later-painted layers for the mandatory
 * transparent occlusion proof; no later paint may enter any tag ink lane. */
export function splitAdmittedOpeningMarks(s:Admitted,covered:ReadonlySet<number>=SUPPORTED){
 const root=parseSvg(s.svg),marks=inspectExactOpeningMarkNodes(root,s.rows,covered);
 req(JSON.stringify(removeRows(root))===JSON.stringify(s.rasterRoot),'AOP2 raster source changed');
 const rasterRoot=clone(s.rasterRoot);
 const group=one(rasterRoot.children.filter(n=>n.attributes.id==='opening-tags'),'candidate mark parent');
 for(const mark of marks){
  const tag=one(group.children.filter(n=>n.attributes['data-opening-tag']===mark.mark),'candidate mark');
  req(tag.children.length===3&&tag.children[2]?.name==='text'&&exactText(tag.children[2].children[0],mark.mark),'candidate exact remove');
  tag.children=tag.children.slice(0,2);
 }
 req(group.children.length===marks.length&&group.children.every(n=>n.children.length===2&&n.children[0]?.name==='title'&&n.children[1]?.name==='rect'),'candidate one removal per mark');
 const idx=root.children.findIndex(n=>n.attributes.id==='opening-tags');req(idx>=0,'late layer ordering');
 const later=root.children.slice(idx+1);
 // Existing source-only draw constructs; reject unfamiliar rendering nodes
 // before relying on transparent alpha from the same SVG renderer.
 const known=new Set(['g','rect','line','path','polygon','polyline','circle','ellipse','text','tspan','title','desc','metadata','#text']);
 req(later.flatMap(all).every(n=>known.has(n.name)),'unknown late paint node');
 const latePaintRoot={...clone(root),children:[...root.children.slice(0,idx).filter(n=>n.name==='defs').map(clone),...later.map(clone)]};
 return {marks,sourceSvg:s.svg,controlRasterRoot:clone(s.rasterRoot),rasterRoot,latePaintRoot};
}
export type OpeningMarkDiagnosticCandidate=({ok:true;admitted:Admitted}&ReturnType<typeof splitAdmittedOpeningMarks>)|{ok:false;reason:string};
export function inspectOpeningMarkDiagnostic(doc:FloorplanDocument,levelId:string,covered:ReadonlySet<number>=SUPPORTED):OpeningMarkDiagnosticCandidate{
 try{
  const s=inspectOpeningScheduleCandidate(doc,levelId,covered);
  if(!s.ok)return s;
  return {ok:true,admitted:s,...splitAdmittedOpeningMarks(s,covered)};
 }catch(e){return {ok:false,reason:String(e)};}
}

/** Measure the *actual previously verified AOP2 bold font* at 4.2mm through
 * caller's validated PDF instance. Existing hhea ascender/descender 1160/-288
 * with upm1000 are independently checked by prepareFonts. Align typographic
 * center to source central baseline; independently verify actual glyph bbox
 * and optical placement in final PDF. No auto-shrink/font substitution. */
export function measureOpeningMarkLanes(marks:readonly OpeningMarkLane[],measureBold:(text:string,fontSizePt:number)=>number){
 req(marks.length>0,'empty mark metrics');
 return marks.map(m=>{
  const asc=m.fontSizeMm*1.16,desc=m.fontSizeMm*.288;
  const baseline=m.centerMm.y+(asc-desc)/2,fontSizePt=m.fontSizeMm*72/25.4;
  const width=measureBold(m.mark,fontSizePt);
  req(Number.isFinite(width)&&width>0,'mark actual font metrics HOLD');
  const ink={left:m.centerMm.x-width/2,right:m.centerMm.x+width/2,top:baseline-asc,bottom:baseline+desc};
  req(within(ink,m.inkLane),'mark actual font lane HOLD');
  return {...m,fontSizePt,baselineMm:baseline,measuredWidthMm:width,metricInkBox:ink};
 });
}

/** Pre-native raster gate on the exact 3360×2376 RGBA planes produced by
 * existing offscreen drawing renderer. Every changed pixel must belong to
 * exactly one tag ink lane; every tag must actually change and no later alpha
 * may occupy its lane. Otherwise HOLD. The final independent PDF parser and
 * 300dpi print comparison remain mandatory. No ordinary path invocation. */
export function assertOpeningMarkRasterIsolation(marks:readonly OpeningMarkLane[],control:Uint8ClampedArray,candidate:Uint8ClampedArray,late:Uint8ClampedArray){
 req(marks.length>0&&control.length===WIDTH*HEIGHT*4&&candidate.length===control.length&&late.length===control.length,'mark exact raster geometry');
 const bounds=marks.map(m=>m.inkLane),counts=new Array<number>(marks.length).fill(0);
 // Late-paint alpha need only be inspected inside the exact predeclared lanes.
 for(const b of bounds){
  const x0=Math.max(0,Math.ceil(b.left*PIXELS_PER_MM-.5)),x1=Math.min(WIDTH-1,Math.floor(b.right*PIXELS_PER_MM-.5));
  const y0=Math.max(0,Math.ceil(b.top*PIXELS_PER_MM-.5)),y1=Math.min(HEIGHT-1,Math.floor(b.bottom*PIXELS_PER_MM-.5));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)req(late[(y*WIDTH+x)*4+3]===0,'mark later paint overlaps ink lane HOLD');
 }
 for(let y=0;y<HEIGHT;y++)for(let x=0;x<WIDTH;x++){
  const i=(y*WIDTH+x)*4;
  req(control[i+3]===255&&candidate[i+3]===255,'mark opaque raster HOLD');
  if(control[i]===candidate[i]&&control[i+1]===candidate[i+1]&&control[i+2]===candidate[i+2])continue;
  const px=(x+.5)/PIXELS_PER_MM,py=(y+.5)/PIXELS_PER_MM;
  const owners=bounds.flatMap((b,j)=>px>=b.left&&px<=b.right&&py>=b.top&&py<=b.bottom?[j]:[]);
  req(owners.length===1,'mark non-target raster difference or mask overlap HOLD');
  const owner=owners[0]!;counts[owner]=(counts[owner]??0)+1;
 }
 req(counts.every(n=>n>0),'mark invisible/empty raster difference HOLD');
 return counts;
}
