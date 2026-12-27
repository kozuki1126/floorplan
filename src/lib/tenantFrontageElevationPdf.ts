import {jsPDF} from 'jspdf';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {prepareTenantElevationDownload,type TenantElevationDownloadInput} from './tenantFrontageElevationDownload';
import {TENANT_ELEVATION_PROFILE} from './tenantFrontageElevationSvg';
import {TENANT_PDF_JP_CODEPOINTS} from './tenantFrontagePdfFontCoverage';
import {isVerifiedTenantPdfFontPack,type VerifiedTenantPdfFontPack} from './tenantFrontagePdfFontPack';

export const TENANT_NATIVE_PDF_PROFILE='tenant-frontage-concept-a3-native-pdf-preview-v1';
type Color=[number,number,number];
type Paint=Color|'none'|'hatch';
type Style={fill:Paint;stroke:Color|'none';strokeWidth:number;dash:number[];fontSize:number;bold:boolean;align:'left'|'center'|'right'};
type Rect={kind:'rect';x:number;y:number;w:number;h:number;style:Style};
type Line={kind:'line';points:readonly [number,number][];style:Style};
type Circle={kind:'circle';x:number;y:number;r:number;style:Style};
type Label={kind:'text';text:string;x:number;y:number;angle:0|90;style:Style};
type Draw=Rect|Line|Circle|Label;
type Hold={ok:false;issue:'selected-layout-hold'|'svg-native-hold'|'font-glyph-hold'|'font-embedding-hold'|'text-bounds-hold'|'pdf-native-hold';reason:string};
type Ready={ok:true;buffer:ArrayBuffer;filename:string;scale:20|50;profile:typeof TENANT_NATIVE_PDF_PROFILE;vectorOps:number;textOps:number;imageOps:0};
export type TenantNativePdfResult=Hold|Ready;
const fail=(issue:Hold['issue'],reason:string):Hold=>({ok:false,issue,reason});
import {TENANT_PDF_JP_ADDED_CODEPOINTS} from './tenantFrontagePdfFontCoverageV2';
const supported=new Set<number>(TENANT_PDF_JP_CODEPOINTS);
const supportedV2=new Set<number>([...TENANT_PDF_JP_CODEPOINTS,...TENANT_PDF_JP_ADDED_CODEPOINTS]);
const parseNumber=(s:string|undefined):number=>{if(s===undefined||s.trim()===''||!Number.isFinite(Number(s)))throw Error('invalid-number');return Number(s);};
const finite=(...v:number[])=>v.every(Number.isFinite);
function color(s:string):Color|'none'|'hatch'{
 if(s==='none')return 'none';if(s==='url(#closed-shutter-hatch)')return 'hatch';
 if(!/^#[0-9a-f]{6}$/i.test(s))throw Error('unknown-paint');
 return [Number.parseInt(s.slice(1,3),16),Number.parseInt(s.slice(3,5),16),Number.parseInt(s.slice(5,7),16)];
}
const DEFAULT:Style={fill:[37,52,58],stroke:'none',strokeWidth:1,dash:[],fontSize:2.8,bold:false,align:'left'};
const COMMON=['fill','stroke','stroke-width','stroke-dasharray','font-size','font-weight','text-anchor'];
const ALLOWED:Record<string,string[]>={svg:['xmlns','width','height','viewBox','font-family'],g:[],rect:['x','y','width','height'],line:['x1','y1','x2','y2'],circle:['cx','cy','r'],path:['d'],text:['x','y','transform']};
function inherit(a:Record<string,string>,parent:Style):Style{
 const fill=a.fill===undefined?parent.fill:color(a.fill),stroke=a.stroke===undefined?parent.stroke:color(a.stroke);
 if(stroke==='hatch')throw Error('pattern-stroke');
 const strokeWidth=a['stroke-width']===undefined?parent.strokeWidth:parseNumber(a['stroke-width']);
 const dash=a['stroke-dasharray']===undefined?parent.dash:a['stroke-dasharray'].trim().split(/\s+/).map(parseNumber);
 const fontSize=a['font-size']===undefined?parent.fontSize:parseNumber(a['font-size']);
 const weight=a['font-weight'];if(weight!==undefined&&weight!=='bold'&&weight!=='normal')throw Error('unknown-font-weight');
 const anchor=a['text-anchor'];if(anchor!==undefined&&!['start','middle','end'].includes(anchor))throw Error('unknown-text-anchor');
 if(strokeWidth<0||strokeWidth>2||dash.some(d=>d<=0||d>20)||fontSize<=0||fontSize>12)throw Error('style-range');
 return {fill,stroke,strokeWidth,dash,fontSize,bold:weight===undefined?parent.bold:weight==='bold',align:anchor===undefined?parent.align:anchor==='middle'?'center':anchor==='end'?'right':'left'};
}
const within=(x:number,y:number)=>finite(x,y)&&x>=-1e-7&&y>=-1e-7&&x<=420+1e-7&&y<=297+1e-7;
const checkRect=(x:number,y:number,w:number,h:number)=>{if(!finite(w,h)||w<0||h<0||!within(x,y)||!within(x+w,y+h))throw Error('paper-bounds');};
function verifyPattern(node:SvgNode){
 const p=node.children[0];
 if(node.children.length!==1||!p||p.name!=='pattern'||p.children.length!==2||Object.keys(node.attributes).length||JSON.stringify(p.attributes)!==JSON.stringify({id:'closed-shutter-hatch',patternUnits:'userSpaceOnUse',width:'2',height:'2'}))throw Error('unknown-defs');
 const [rect,path]=p.children;
 if(rect?.name!=='rect'||path?.name!=='path'||JSON.stringify(rect.attributes)!==JSON.stringify({width:'2',height:'2',fill:'#e5dfeb'})||JSON.stringify(path.attributes)!==JSON.stringify({d:'M0 0L2 2',stroke:'#a9a0b7','stroke-width':'.18'})||rect.children.length||path.children.length)throw Error('unknown-hatch');
}
function pathPoints(d:string|undefined):[number,number][]{
 // P2b only generates simple absolute M/L paths for reference leaders.
 const m=d?.match(/^M\s+([^\s]+)\s+([^\s]+)(?:\s+L\s+[^\s]+\s+[^\s]+)+$/);
 if(!m)throw Error('unknown-path');
 const pts=[...d!.matchAll(/(?:M|L)\s+([^\s]+)\s+([^\s]+)/g)].map(v=>[parseNumber(v[1]),parseNumber(v[2])] as [number,number]);
 if(pts.length<2||pts.length>8||pts.some(([x,y])=>!within(x,y)))throw Error('path-bounds');return pts;
}
/** Internal generated P2b markup only; reject any drawing dialect additions rather
 * than silently reducing the output or substituting an SVG/PDF raster. */
function nativeOps(svg:string):{root:SvgNode;ops:Draw[]}{
 const root=parseSvg(svg),a=root.attributes;
 if(root.name!=='svg'||a.width!=='420mm'||a.height!=='297mm'||a.viewBox!=='0 0 420 297'||a['data-profile']!==TENANT_ELEVATION_PROFILE||a['data-scope']!=='concept-only-not-approved-not-construction'||!['20','50'].includes(a['data-scale-denominator']??''))throw Error('root-contract');
 const ops:Draw[]=[];let defs=0;
 function visit(node:SvgNode,parent:Style){
  if(node.name==='defs'){verifyPattern(node);defs++;return;}
  const keys=ALLOWED[node.name];
  if(!keys||Object.keys(node.attributes).some(k=>!k.startsWith('data-')&&!keys.includes(k)&&!COMMON.includes(k)))throw Error('unsupported-svg-node-or-attribute:'+node.name);
  const a=node.attributes,style=inherit(a,parent);
  switch(node.name){
   case 'svg':case 'g':node.children.forEach(c=>visit(c,style));return;
   case 'rect':{
    const x=a.x===undefined?0:parseNumber(a.x),y=a.y===undefined?0:parseNumber(a.y),w=parseNumber(a.width),h=parseNumber(a.height);checkRect(x,y,w,h);ops.push({kind:'rect',x,y,w,h,style});break;
   }
   case 'circle':{
    const x=parseNumber(a.cx),y=parseNumber(a.cy),r=parseNumber(a.r);checkRect(x-r,y-r,r*2,r*2);ops.push({kind:'circle',x,y,r,style});break;
   }
   case 'line':{
    const points:[[number,number],[number,number]]=[[parseNumber(a.x1),parseNumber(a.y1)],[parseNumber(a.x2),parseNumber(a.y2)]];
    if(points.some(p=>!within(...p)))throw Error('line-bounds');ops.push({kind:'line',points,style});break;
   }
   case 'path':ops.push({kind:'line',points:pathPoints(a.d),style});break;
   case 'text':{
    const x=parseNumber(a.x),y=parseNumber(a.y);if(!within(x,y)||node.children.length!==1||node.children[0]?.name!=='#text'||style.fill==='none'||style.fill==='hatch'||style.stroke!=='none')throw Error('text-contract');
    const s=node.children[0].text;
    if(!s||s.length>1024)throw Error('text-length');
    let angle:0|90=0;
    if(a.transform!==undefined){
     const m=a.transform.match(/^rotate\(-90\s+([^\s]+)\s+([^\s]+)\)$/);
     if(!m||parseNumber(m[1])!==x||parseNumber(m[2])!==y||style.align!=='center')throw Error('unsupported-text-transform');
     angle=90;
    }
    ops.push({kind:'text',text:s,x,y,angle,style});return;
   }
   default:throw Error('unsupported-shape');
  }
  if(node.children.length!==0)throw Error('unexpected-children');
 }
 visit(root,DEFAULT);
 if(defs!==1||!ops.some(o=>o.kind==='text')||!ops.some(o=>o.kind==='rect')||ops.length>1500)throw Error('native-op-count');
 return {root,ops};
}
const pdfFontName=(bold:boolean)=>bold?'FloorplanTenantDraftJP-Bold':'FloorplanTenantDraftJP-Regular';
function install(pdf:jsPDF,fonts:VerifiedTenantPdfFontPack){
 for(const [style,base64] of [['normal',fonts.regularBase64],['bold',fonts.boldBase64]] as const){
  const name='FloorplanTenantDraftJP-'+style+'.ttf';
  pdf.addFileToVFS(name,base64);pdf.addFont(name,pdfFontName(style==='bold'),'normal');
 }
 return [false,true].every(b=>pdf.getFontList()[pdfFontName(b)]?.includes('normal'));
}
function checkGlyphs(pdf:jsPDF,labels:Label[]):boolean{
 for(const bold of [false,true]){
  pdf.setFont(pdfFontName(bold),'normal');
  const f=pdf.getFont() as unknown as {metadata?:{characterToGlyph?:(cp:number)=>number}};
  const metadata=f.metadata;if(!metadata?.characterToGlyph)return false;
  const seen=new Map<number,number>();
  for(const l of labels.filter(l=>l.style.bold===bold))for(const c of l.text){
   const cp=c.codePointAt(0)!,id=metadata.characterToGlyph(cp);
   if(!Number.isInteger(id)||id<=0||seen.has(id)&&seen.get(id)!==cp)return false;
   seen.set(id,cp);
  }
 }
 return true;
}
function rgbStroke(pdf:jsPDF,s:Style){
 if(s.stroke==='none')return false;
 pdf.setDrawColor(...s.stroke);pdf.setLineWidth(s.strokeWidth);pdf.setLineDashPattern(s.dash,0);return true;
}
function hatchRect(pdf:jsPDF,r:Rect){
 // Same 2mm user-space pattern as SVG defs, analytically clipped to rectangle.
 pdf.setFillColor(229,223,235);pdf.rect(r.x,r.y,r.w,r.h,'F');
 pdf.setDrawColor(169,160,183);pdf.setLineWidth(.18);pdf.setLineDashPattern([],0);
 // y-x is constant for each diagonally repeating native hatch stroke.
 const lo=Math.ceil((r.y-r.x-r.w)/2),hi=Math.floor((r.y+r.h-r.x)/2);
 for(let i=lo;i<=hi;i++){
  const d=i*2,x1=Math.max(r.x,r.y-d),x2=Math.min(r.x+r.w,r.y+r.h-d);
  if(x2>x1)pdf.line(x1,x1+d,x2,x2+d);
 }
 if(rgbStroke(pdf,r.style))pdf.rect(r.x,r.y,r.w,r.h,'S');
}
const stableId=(svg:string)=>{
 const hs=[0x811c9dc5,0x9e3779b9,0x7f4a7c15,0x85ebca6b];
 for(let i=0;i<svg.length;i++)for(let j=0;j<hs.length;j++)hs[j]=Math.imul(hs[j]!^(svg.charCodeAt(i)+j),0x01000193);
 return hs.map(x=>(x>>>0).toString(16).padStart(8,'0')).join('');
};
/** Native PDF preview: separate explicit saved-edge workflow. No PDF output on
 * unknown glyph/unsupported mark, never raster, fallback or truncated text. */
export function buildTenantFrontageNativePdf(input:TenantElevationDownloadInput,fonts:VerifiedTenantPdfFontPack):TenantNativePdfResult{
 const source=prepareTenantElevationDownload(input);
 if(!source.ok)return fail('selected-layout-hold',source.reason??source.issue);
 let parsed:ReturnType<typeof nativeOps>;
 try{parsed=nativeOps(source.svg);}catch(e){return fail('svg-native-hold',String(e));}
 const labels=parsed.ops.filter((o):o is Label=>o.kind==='text');
 const coverage=isVerifiedTenantPdfFontPack(fonts)&&fonts.version==='v2'?supportedV2:supported;
 const missing=[...new Set(labels.flatMap(l=>[...l.text]).filter(c=>!coverage.has(c.codePointAt(0)!)))];
 if(missing.length)return fail('font-glyph-hold',missing.map(c=>'U+'+c.codePointAt(0)!.toString(16).toUpperCase().padStart(4,'0')).join(','));
 if(!isVerifiedTenantPdfFontPack(fonts))return fail('font-embedding-hold','unverified-companion-font-pack');
 try{
  const pdf=new jsPDF({unit:'mm',format:[420,297],orientation:'landscape',compress:true,precision:12,floatPrecision:12,putOnlyUsedFonts:true});
  if(Math.abs(pdf.internal.pageSize.getWidth()-420)>1e-6||Math.abs(pdf.internal.pageSize.getHeight()-297)>1e-6)return fail('pdf-native-hold','physical-page');
  if(!install(pdf,fonts)||!checkGlyphs(pdf,labels))return fail('font-embedding-hold','unsupported-or-aliased-cmap');
  const a=parsed.root.attributes;
  pdf.setFileId(stableId(source.svg));
  pdf.setCreationDate("D:20000101000000+00'00'");
  pdf.setProperties({title:'Tenant frontage concept - '+source.edgeId,subject:`${TENANT_NATIVE_PDF_PROFILE}; A3 1:${source.scale}; layout=${source.layoutId}; level=${a['data-level-id']}; edge=${source.edgeId}; owner=${a['data-owner']}; Wmm=${a['data-length-mm-exact']}; Hmm=${a['data-height-mm-exact']}; FL0mm=${a['data-fl0-building-mm']}; reversed=${a['data-view-reversed']}; no construction approval; native paths and bounded Japanese text`,keywords:'tenant concept only; no construction approval; no certification; no raster fallback',creator:'floorplan'});
  // Text actual native advance must fit its physical page; all row cell budgets
  // were already conservatively checked in P2b source. No size adjustment.
  for(const l of labels){
   pdf.setFont(pdfFontName(l.style.bold),'normal');pdf.setFontSize(l.style.fontSize*72/25.4);
   const advance=pdf.getTextWidth(l.text),left=l.style.align==='left'?l.x:l.style.align==='right'?l.x-advance:l.x-advance/2;
   if(!finite(advance)||advance<0||l.angle===0&&(!within(left,l.y-l.style.fontSize)||!within(left+advance,l.y+l.style.fontSize/2))||l.angle===90&&(!within(l.x-l.style.fontSize,l.y-advance/2)||!within(l.x+l.style.fontSize/2,l.y+advance/2)))return fail('text-bounds-hold','native-text:'+l.text.slice(0,40));
  }
  for(const o of parsed.ops){
   const s=o.style;
   if(o.kind==='text'){
    if(s.fill==='none'||s.fill==='hatch')return fail('svg-native-hold','text-paint');
    pdf.setFont(pdfFontName(s.bold),'normal');pdf.setFontSize(s.fontSize*72/25.4);pdf.setTextColor(...s.fill);
    if(o.angle===90){const advance=pdf.getTextWidth(o.text);pdf.text(o.text,o.x,o.y+advance/2,{align:'left',angle:90,baseline:'alphabetic'});}
    else pdf.text(o.text,o.x,o.y,{align:s.align,baseline:'alphabetic'});
    continue;
   }
   if(o.kind==='rect'&&s.fill==='hatch'){hatchRect(pdf,o);continue;}
   const stroke=rgbStroke(pdf,s),fill=s.fill!=='none'&&s.fill!=='hatch';
   if(o.kind==='line'){
    if(!stroke)return fail('svg-native-hold','line-without-stroke');
    const [start,...rest]=o.points;let prev=start!;
    const rel=rest.map(p=>{const d=[p[0]-prev[0],p[1]-prev[1]];prev=p;return d;});
    if(rest.length===1)pdf.line(start![0],start![1],rest[0]![0],rest[0]![1]);else pdf.lines(rel,start![0],start![1],[1,1],'S',false);
    continue;
   }
   if(fill&&Array.isArray(s.fill))pdf.setFillColor(...s.fill);
   if(!fill&&!stroke)continue;
   const paint=fill&&stroke?'FD':fill?'F':'S';
   if(o.kind==='rect')pdf.rect(o.x,o.y,o.w,o.h,paint);else if(o.kind==='circle')pdf.circle(o.x,o.y,o.r,paint);
  }
  return {ok:true,buffer:pdf.output('arraybuffer'),filename:source.filename.replace(/\.svg$/, '_native-text-preview.pdf'),scale:source.scale,profile:TENANT_NATIVE_PDF_PROFILE,vectorOps:parsed.ops.length-labels.length,textOps:labels.length,imageOps:0};
 }catch(e){return fail('pdf-native-hold',String(e));}
}
