import type {SvgNode} from './svgCanvasRenderer';
import type {PdfDimensionSplit,PdfScaleLabel} from './planPdfVectorDimensions';
import {PLAN_SVG_FONT_FAMILY,PLAN_STANDARD_SCALE_DENOMINATORS} from './planSvg';
import {DRAFT_JP_TITLE_STATIC_GLYPHS} from './floorplanDraftJpTitleFont';

/** Additional guarded option ONLY after the old rectangular title splitter
 * retained its exact fixed contract as raster. Never modifies the old split.
 * Crop coordinates are integer-aligned at the existing 2.4x raster scale. */
export const TITLE_PROBE_CROP={x:70,y:850,width:1280,height:140,scale:2.4,pixelWidth:3072,pixelHeight:336} as const;
type Band={x:number;y:number;width:number;height:number};
export type TitleInkProbeV1={base:PdfDimensionSplit;probeRoot:SvgNode;rasterRoot:SvgNode;label:PdfScaleLabel;band:Band};
const eq=(a:Record<string,string>,b:Record<string,string>)=>Object.keys(a).length===Object.keys(b).length&&Object.entries(b).every(([k,v])=>a[k]===v);
const finite=(v:string|undefined)=>v!==undefined&&v.trim()!==''&&Number.isFinite(Number(v));
const nodeText=(n:SvgNode)=>n.children.length===1&&n.children[0]!.name==='#text'&&n.children[0]!.children.length===0&&Object.keys(n.children[0]!.attributes).length===0?n.children[0]!.text:null;
const simpleText=(n:SvgNode,attributes:Record<string,string>,max=512)=>n.name==='text'&&eq(n.attributes,attributes)&&nodeText(n)!==null&&Array.from(nodeText(n)!).length>0&&Array.from(nodeText(n)!).length<=max;
const rectColor=(v:string)=>/^#[\da-f]{6}$/i.test(v);
const frameRect=(r:PdfDimensionSplit['vectorRects'][number])=>r.xMm===21&&r.yMm===257.4&&r.widthMm===378&&r.heightMm===36.6&&r.strokeWidthMm===.48&&r.fillRgb===undefined&&r.strokeRgb.join(',')==='57,67,74';

/** Only the actual generated one-line footer shape and explicit KALLAX warning
 * variant. All other signatures, multiline names, annotations, unknown paint,
 * missing font or target drift remain the prior raster fallback. */
export function prepareTitleInkProbeV1(base:PdfDimensionSplit,hasExactFont:boolean):TitleInkProbeV1|null{
 if(!hasExactFont||base.vectorLines.length!==10||base.vectorLabels.some(l=>l.font==='draft-jp-title'))return null;
 const root=base.rasterRoot,a=root.attributes;
 if(root.name!=='svg'||a.width!=='420mm'||a.height!=='297mm'||a.viewBox!=='0 0 1400 990'||a['font-family']!==PLAN_SVG_FONT_FAMILY||a['data-scale-mode']!=='jis'||a['data-drawing-profile']!=='a3-jis-plan'||a['data-dimension-unit']!=='mm'||a['data-footprint-failure-mode']!==undefined||Object.keys(a).some(k=>!k.startsWith('data-')&&!['xmlns','width','height','viewBox','font-family'].includes(k)))return null;
 const number=a['data-drawing-number']??'',denom=a['data-scale-denominator']??'';
 if(!/^FP-\d{2,}$/.test(number)||!PLAN_STANDARD_SCALE_DENOMINATORS.some(n=>String(n)===denom)||a['data-scale-label']!==`1:${denom}`)return null;
 const frames=root.children.filter(n=>n.attributes['data-role']==='title-block'),frame=frames[0];
 if(frames.length!==1||!frame||frame.name!=='rect'||frame.children.length||!eq(frame.attributes,{'data-role':'title-block',x:'70',y:'858',width:'1260',height:'122',fill:'#ffffff',stroke:frame.attributes.stroke??'','stroke-width':'1.6'}))return null;
 const frameNative=base.vectorRects.filter(frameRect).length;
 if(frame.attributes.stroke==='#39434a'?frameNative!==0:frame.attributes.stroke==='none'?frameNative!==1:true)return null;
 const tail=root.children.slice(root.children.indexOf(frame)+1);
 if(tail.length!==7)return null;
 const [project,level,counts,title,stamp,warning,legend]=tail as [SvgNode,SvgNode,SvgNode,SvgNode,SvgNode,SvgNode,SvgNode];
 if(root.children.filter(n=>n.attributes['data-role']==='title-block-drawing-contract').length!==1||title.name!=='text'||!eq(title.attributes,{'data-role':'title-block-drawing-contract',x:'1310',y:'892','text-anchor':'end','font-size':'14',fill:'#4f5d57'}))return null;
 const parts=[['drawing-title','図名 平面図'],['',' · '],['drawing-number',`図番 ${number}`],['',' · '],['drawing-scale',`尺度 1:${denom}`],['',' · '],['drawing-unit','単位 mm']];
 if(title.children.length!==parts.length||!parts.every(([role,text],i)=>{const n=title.children[i]!;return n.name==='tspan'&&eq(n.attributes,role?{'data-role':role}: {})&&nodeText(n)===text;}))return null;
 const content=parts.map(([,text])=>text).join('');
 if(!Array.from(content).every(c=>DRAFT_JP_TITLE_STATIC_GLYPHS.includes(c)))return null;
 if(!simpleText(project,{x:'90',y:'892','font-size':'24','font-weight':'bold',fill:'#1e262b'},120)||!simpleText(level,{x:'90',y:'920','font-size':'15',fill:'#414c53'}))return null;
 const countPlain={x:'90',y:'944','font-size':'15',fill:'#414c53'},countKallax={...countPlain,fill:'#8a4a00','data-role':'title-kallax-anchoring-warning','data-kallax-wall-anchoring-required':'true'};
 if(!(simpleText(counts,countPlain)||simpleText(counts,countKallax)&&nodeText(counts)!.includes('KALLAX: 壁固定必須・未確認')))return null;
 if(!simpleText(stamp,{x:'1310',y:'915','text-anchor':'end','font-size':'14',fill:'#67727a'})||!simpleText(warning,{x:'1310',y:'944','text-anchor':'end','font-size':'14',fill:'#7d878d'})||nodeText(warning)!=='寸法線ベクター試作（正本・施工・申請不可）')return null;
 if(legend.name!=='g'||!eq(legend.attributes,{'font-size':'14',fill:'#414c53'})||legend.children.length>20||legend.children.length%2!==0)return null;
 for(let i=0;i<legend.children.length;i+=2){
  const sw=legend.children[i]!,tx=legend.children[i+1]!,s=sw.attributes,x=Number(s.x);
  if(sw.name!=='rect'||sw.children.length||!finite(s.x)||x<75||x+18>1325||!s['data-print-zone-kind']||!rectColor(s.fill??'')||!eq(s,{'data-print-zone-kind':s['data-print-zone-kind'],'data-print-zone-swatch':'footer',x:s.x!,y:'951',width:'18',height:'18',fill:s.fill!,'fill-opacity':'0.7',stroke:'#4c5a52'}))return null;
  if(!simpleText(tx,{x:String(x+23),y:'965'},120))return null;
 }
 // The former title's target bound is unchanged: 1.2em per code point
 // plus side bearing, ascent/descent edges. Keep its 2-unit separation
 // and add TWO actual crop pixels outward, not less than the old rule.
 const textWidth=Array.from(content).length*14*1.2+14*.1;
 const ink={l:1310-textWidth,t:892-14*1.1,r:1312,b:892+14*.3};
 if(ink.l<75||ink.t<863||ink.r>1325||ink.b>975)return null;
 const c=TITLE_PROBE_CROP;
 const x=Math.floor((ink.l-2-c.x)*c.scale)-2,y=Math.floor((ink.t-2-c.y)*c.scale)-2;
 const right=Math.ceil((ink.r+2-c.x)*c.scale)+2,bottom=Math.ceil((ink.b+2-c.y)*c.scale)+2;
 // Include padded region inside the opaque title-block fill, safely clear
 // of the original or native frame stroke. Never crop a claimed boundary.
 if(x<0||y<0||right>c.pixelWidth||bottom>c.pixelHeight||right<=x||bottom<=y||
   x/c.scale+c.x<75||y/c.scale+c.y<863||right/c.scale+c.x>1325||bottom/c.scale+c.y>975)return null;
 const remaining=tail.filter(n=>n!==title);
 const probeRoot={...root,attributes:{...root.attributes,viewBox:`${c.x} ${c.y} ${c.width} ${c.height}`},children:remaining};
 const rasterRoot={...root,children:root.children.filter(n=>n!==title)};
 const label:PdfScaleLabel={text:content,xMm:393,yMm:267.6,fontSizePt:14*.3*72/25.4,rgb:[79,93,87],font:'draft-jp-title',align:'right'};
 return {base,probeRoot,rasterRoot,label,band:{x,y,width:right-x,height:bottom-y}};
}
/** Transparent crop of ALL other footer paint (opaque frame removed because
 * its white fill remains in base raster). Fail closed on missing renderer
 * evidence, wrong crop, ANY nonzero alpha in padded target, or empty image. */
export function applyTitleInkProbeV1(probe:TitleInkProbeV1,rgba:Uint8ClampedArray|Uint8Array):PdfDimensionSplit{
 const c=TITLE_PROBE_CROP,b=probe.band;
 if(rgba.length!==c.pixelWidth*c.pixelHeight*4||b.x<0||b.y<0||b.x+b.width>c.pixelWidth||b.y+b.height>c.pixelHeight||b.width<=0||b.height<=0||![b.x,b.y,b.width,b.height].every(Number.isInteger))return probe.base;
 let ink=0;
 for(let y=0;y<c.pixelHeight;y++)for(let x=0;x<c.pixelWidth;x++){
  const alpha=rgba[(y*c.pixelWidth+x)*4+3]!;
  if(alpha===0)continue;
  if(x>=b.x&&x<b.x+b.width&&y>=b.y&&y<b.y+b.height)return probe.base;
  ink++;
 }
 if(ink===0)return probe.base;
 return {...probe.base,rasterRoot:probe.rasterRoot,vectorLabels:[...probe.base.vectorLabels,probe.label]};
}
