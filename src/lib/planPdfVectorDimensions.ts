import type { SvgNode } from './svgCanvasRenderer';
import { PLAN_SVG_PHYSICAL_SIZE, PLAN_SVG_SIZE } from './planSvg';

export interface PdfDimensionLine {
  x1Mm: number; y1Mm: number; x2Mm: number; y2Mm: number;
  widthMm: number; rgb: [number, number, number];
}
export interface PdfDimensionSplit { rasterRoot: SvgNode; vectorLines: PdfDimensionLine[]; }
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
  return {rasterRoot:{...root,children:root.children.filter(n=>n!==group)},vectorLines};
}
