import type { SvgNode } from './svgCanvasRenderer';
import { PLAN_SVG_PHYSICAL_SIZE, PLAN_SVG_SIZE } from './planSvg';

export interface PdfDimensionLine {
  x1Mm: number; y1Mm: number; x2Mm: number; y2Mm: number;
  widthMm: number; rgb: [number, number, number];
}
export interface PdfScaleLabel { text:string; xMm:number; yMm:number; fontSizePt:number; rgb:[number,number,number]; }
export interface PdfScaleRect { xMm:number; yMm:number; widthMm:number; heightMm:number; strokeWidthMm:number; fillRgb:[number,number,number]; strokeRgb:[number,number,number]; }
export interface PdfDimensionSplit { rasterRoot: SvgNode; vectorLines: PdfDimensionLine[]; vectorLabels: PdfScaleLabel[]; vectorRects: PdfScaleRect[]; }
const expected: Record<string,number> = {
  'frontage-dimension-line':1, 'depth-dimension-line':1,
  'frontage-dimension-witness':2,'depth-dimension-witness':2,
  'frontage-dimension-tick':2,'depth-dimension-tick':2,
};
const allowed=(a:Record<string,string>,keys:string[])=>Object.keys(a).every(k=>keys.includes(k));
const finite=(value:string|undefined)=>value!==undefined&&value.trim()!==''&&Number.isFinite(Number(value));
/** Split only a verified exact known rectangular straight, opaque A3 dimension
 * group. Never draw paths on top of an already-rasterized dimension group. */
export function splitOverallDimensionsForPdf(root:SvgNode):PdfDimensionSplit|null {
  const a=root.attributes;
  if(root.name!=='svg'||a.width!=='420mm'||a.height!=='297mm'||a.viewBox!=='0 0 1400 990'||a.transform!==undefined||a.style!==undefined||a.opacity!==undefined||a['data-scale-mode']!=='jis')return null;
  const groups=root.children.filter(n=>n.name==='g'&&n.attributes['data-role']==='overall-dimensions');
  if(groups.length!==1)return null;
  const group=groups[0]!;const g=group.attributes;
  if(!allowed(g,['data-role','data-dimension-unit','stroke','stroke-width','fill'])||g['data-dimension-unit']!=='mm'||g.fill!=='none'||!/^#[\da-f]{6}$/i.test(g.stroke??'')||!finite(g['stroke-width']))return null;
  const color=g.stroke!;
  const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)) as [number,number,number];
  const sx=PLAN_SVG_PHYSICAL_SIZE.widthMm/PLAN_SVG_SIZE.width,sy=PLAN_SVG_PHYSICAL_SIZE.heightMm/PLAN_SVG_SIZE.height;
  const counts:Record<string,number>={};
  const vectorLines:PdfDimensionLine[]=[];
  for(const line of group.children){
    const b=line.attributes,role=b['data-role']??'';
    if(line.name!=='line'||line.children.length||!Object.prototype.hasOwnProperty.call(expected,role)||!allowed(b,['data-role','x1','y1','x2','y2','stroke-width']))return null;
    if(![b.x1,b.y1,b.x2,b.y2].every(finite))return null;
    const [x1,y1,x2,y2]=[Number(b.x1),Number(b.y1),Number(b.x2),Number(b.y2)] as const;
    const rawWidth=b['stroke-width']??g['stroke-width'];if(!finite(rawWidth))return null;
    const width=Number(rawWidth);
    if(width<=0||x1<0||x2<0||y1<0||y2<0||x1>PLAN_SVG_SIZE.width||x2>PLAN_SVG_SIZE.width||y1>PLAN_SVG_SIZE.height||y2>PLAN_SVG_SIZE.height||(x1===x2&&y1===y2))return null;
    counts[role]=(counts[role]??0)+1;vectorLines.push({x1Mm:x1*sx,y1Mm:y1*sy,x2Mm:x2*sx,y2Mm:y2*sy,widthMm:width*sx,rgb});
  }
  if(Object.entries(expected).some(([role,count])=>counts[role]!==count))return null;
  const rasterRoot={...root,children:root.children.filter(n=>n!==group)};
  return {...splitScaleLabels(rasterRoot),vectorLines};
}

/** The small ASCII scale-bar values can be represented exactly in native PDF text
 * without translating, substituting or removing the Japanese raster labels. */
function splitScaleLabels(root: SvgNode): { rasterRoot:SvgNode; vectorLabels:PdfScaleLabel[]; vectorRects:PdfScaleRect[] } {
  const unchanged = { rasterRoot:root, vectorLabels:[] as PdfScaleLabel[], vectorRects:[] as PdfScaleRect[] };
  const bars = root.children.filter(n=>n.name==='g' && n.attributes['data-role']==='scale-bar');
  if(bars.length!==1)return unchanged;
  const bar=bars[0]!;
  if(!allowed(bar.attributes,['data-role','data-annotation-rail','aria-label']))return unchanged;
  const get=(role:string)=>bar.children.filter(n=>n.attributes['data-role']===role);
  const starts=get('scale-bar-start-label'),ends=get('scale-bar-end-label');
  const segments=get('scale-bar-segment'),titles=get('scale-bar-title');
  if(starts.length!==1||ends.length!==1||titles.length!==1||!(segments.length===2||segments.length===5)||bar.children.length!==segments.length+3)return unchanged;
  const sx=PLAN_SVG_PHYSICAL_SIZE.widthMm/PLAN_SVG_SIZE.width;
  const sy=PLAN_SVG_PHYSICAL_SIZE.heightMm/PLAN_SVG_SIZE.height;
  const vectorLabels:PdfScaleLabel[]=[];
  for(const node of [starts[0]!,ends[0]!]){
    const a=node.attributes;
    if(node.name!=='text'||!allowed(a,['data-role','x','y','text-anchor','font-size','fill'])||a['text-anchor']!=='middle'||a['font-size']!=='14'||!/^#[\da-f]{6}$/i.test(a.fill??'')||!finite(a.x)||!finite(a.y)||node.children.length!==1||node.children[0]!.name!=='#text')return unchanged;
    const text=node.children[0]!.text;
    const x=Number(a.x),y=Number(a.y);
    if(x<0||x>PLAN_SVG_SIZE.width||y<0||y>PLAN_SVG_SIZE.height)return unchanged;
    const rgb=[1,3,5].map(i=>parseInt(a.fill!.slice(i,i+2),16)) as [number,number,number];
    vectorLabels.push({text,xMm:x*sx,yMm:y*sy,fontSizePt:14*sx*72/25.4,rgb});
  }
  const [start,end]=vectorLabels as [PdfScaleLabel,PdfScaleLabel];
  if(start.text!=='0'||!/^(?:0\.5|1|5)m$/.test(end.text))return unchanged;
  const denominator=Number(root.attributes['data-scale-denominator']);
  if(!Number.isFinite(denominator)||denominator<=0||Math.abs(end.xMm-start.xMm-parseFloat(end.text)*1000/denominator)>0.001)return unchanged;
  const first=segments[0]!.attributes,last=segments.at(-1)!.attributes;
  for(let i=0;i<segments.length;i++){
    const seg=segments[i]!,a=seg.attributes;
    if(seg.name!=='rect'||seg.children.length||!allowed(a,['data-role','data-segment-index','x','y','width','height','fill','stroke','stroke-width'])||a['data-segment-index']!==String(i)||![a.x,a.y,a.width,a.height].every(finite)||a.y!==first.y||a.height!=='9'||Number(a.width)<=0)return unchanged;
    if(i>0&&Math.abs(Number(a.x)-Number(segments[i-1]!.attributes.x)-Number(segments[i-1]!.attributes.width))>0.001)return unchanged;
  }
  if(![first.x,first.y,last.x,last.width].every(finite)||Math.abs(start.xMm-Number(first.x)*sx)>0.001||Math.abs(end.xMm-(Number(last.x)+Number(last.width))*sx)>0.001||Math.abs(start.yMm-(Number(first.y)+25)*sy)>0.001||Math.abs(end.yMm-start.yMm)>0.001)return unchanged;
  const vectorRects:PdfScaleRect[]=[];
  // Only the dedicated clear sheet margin has verified stacking order.
  const moveRects=bar.attributes['data-annotation-rail']==='top-sheet-margin';
  if(moveRects){
    const numberOfSegments=end.text==='5m'?5:2;
    if(segments.length!==numberOfSegments)return unchanged;
    const unitWidthMm=parseFloat(end.text)*1000/denominator/numberOfSegments;
    const toRgb=(color:string)=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)) as [number,number,number];
    for(const [i,seg] of segments.entries()){
      const a=seg.attributes;
      const x=Number(a.x),y=Number(a.y),w=Number(a.width),h=Number(a.height);
      if(a.fill!==(i%2===0?'#26342f':'#ffffff')||a.stroke!=='#26342f'||a['stroke-width']!=='1.2'||Math.abs(w*sx-unitWidthMm)>0.001||x<0||x+w>PLAN_SVG_SIZE.width||y<0||y+h+0.6>=70)return unchanged;
      vectorRects.push({xMm:x*sx,yMm:y*sy,widthMm:w*sx,heightMm:h*sy,strokeWidthMm:1.2*sx,fillRgb:toRgb(a.fill!),strokeRgb:toRgb(a.stroke!)});
    }
  }
  const cleanBar={...bar,children:bar.children.filter(n=>n!==starts[0]&&n!==ends[0]&&(!moveRects||!segments.includes(n)))};
  return { rasterRoot:{...root,children:root.children.map(n=>n===bar?cleanBar:n)}, vectorLabels,vectorRects };
}
