import type {FloorplanDocument,Point} from '../types';
import {resolveProjectFootprintRegions2D} from './geometry';
import {PLAN_STANDARD_SCALE_DENOMINATORS,PLAN_SVG_FONT_FAMILY} from './planSvg';
import type {PdfDimensionSplit,PdfDimensionLine} from './planPdfVectorDimensions';
import type {SvgNode} from './svgCanvasRenderer';

type Segment=readonly [number,number,number,number];
export interface NonrectDimensionSplit extends PdfDimensionSplit {tailRoot:SvgNode}
const near=(a:number,b:number)=>Math.abs(a-b)<1e-6;
const allowed=(a:Record<string,string>,keys:readonly string[])=>Object.keys(a).every(k=>keys.includes(k));
const number=(v:string|undefined)=>v!==undefined&&v.trim()!==''&&Number.isFinite(Number(v))?Number(v):NaN;
const rootRoles=(root:SvgNode,role:string)=>root.children.filter(n=>n.attributes['data-role']===role);
const crosses=(a:Point,b:Point,c:Point,d:Point)=>{
 const cross=(p:Point,q:Point,r:Point)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
 const sign=(v:number)=>Math.abs(v)<1e-8?0:Math.sign(v);
 const on=(p:Point,q:Point,r:Point)=>r.x>=Math.min(p.x,q.x)-1e-8&&r.x<=Math.max(p.x,q.x)+1e-8&&r.y>=Math.min(p.y,q.y)-1e-8&&r.y<=Math.max(p.y,q.y)+1e-8;
 const [v,w,x,y]=[sign(cross(a,b,c)),sign(cross(a,b,d)),sign(cross(c,d,a)),sign(cross(c,d,b))];
 return v*w<0&&x*y<0||!v&&on(a,b,c)||!w&&on(a,b,d)||!x&&on(c,d,a)||!y&&on(c,d,b);
};
function simple(points:readonly Point[]):boolean{
 if(points.length<3||points.length>128||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return false;
 const n=points.length;let area=0;
 for(let i=0;i<n;i++){
  const a=points[i]!,b=points[(i+1)%n]!,prev=points[(i+n-1)%n]!;
  if(Math.hypot(a.x-b.x,a.y-b.y)<1e-7)return false;
  const ux=prev.x-a.x,uy=prev.y-a.y,vx=b.x-a.x,vy=b.y-a.y;
  if(Math.abs(ux*vy-uy*vx)<1e-8&&ux*vx+uy*vy>0)return false; // adjacent backtracking
  area+=a.x*b.y-b.x*a.y;
  for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;if(crosses(a,b,points[j]!,points[(j+1)%n]!))return false;}
 }
 return Number.isFinite(area)&&Math.abs(area)>1e-7;
}
/** Existing rectangular splitter is intentionally separate. A simple, actual source-polygon
 * nonrectangular external AABB receives only its existing six native strokes. The
 * caller must independently prove the later paint layer is clear before emission. */
export function splitNonrectOverallDimensionsForPdf(root:SvgNode,doc:FloorplanDocument,levelId:string):NonrectDimensionSplit|null{
 const a=root.attributes;
 if(root.name!=='svg'||Object.keys(a).some(k=>!k.startsWith('data-')&&!['xmlns','width','height','viewBox','font-family'].includes(k))||a.width!=='420mm'||a.height!=='297mm'||a.viewBox!=='0 0 1400 990'||a['font-family']!==PLAN_SVG_FONT_FAMILY||a['data-scale-mode']!=='jis'||a['data-dimension-unit']!=='mm'||a['data-project-id']!==doc.project.id||a['data-level-id']!==levelId||a['data-footprint-failure-mode']!==undefined||a['data-footprint-issue-codes']!==undefined||rootRoles(root,'footprint-fail-closed-diagnostic').length||!levelId||doc.levels.filter(l=>l.id===levelId).length!==1)return null;
 const denominator=number(a['data-scale-denominator']);
 if(!PLAN_STANDARD_SCALE_DENOMINATORS.some(x=>x===denominator)||a['data-scale-label']!==`1:${denominator}`)return null;
 const k=1000/denominator/.3;
 if(Math.abs(number(a['data-scale-svg-units-per-meter'])-k)>0.500001e-6||Math.abs(number(a['data-physical-mm-per-meter'])-1000/denominator)>0.500001e-6||!Number.isFinite(number(a['data-scale-svg-units-per-meter']))||!Number.isFinite(number(a['data-physical-mm-per-meter'])))return null;
 const resolution=resolveProjectFootprintRegions2D(doc.project,levelId);
 if(!resolution.ok||resolution.regions.length!==1||resolution.regions[0]!.holes.length||doc.project.footprint?.levelOverrides.some(o=>o.levelId===levelId))return null;
 const source=resolution.regions[0]!.outer;if(!simple(source))return null;
 const floors=rootRoles(root,'footprint-floor'),defs=root.children.filter(n=>n.name==='defs');
 if(floors.length!==1||defs.length!==1)return null;
 const floor=floors[0]!,clips=defs[0]!.children.filter(n=>n.attributes.id==='plan-shell-clip');
 if(floor.name!=='path'||floor.children.length||!allowed(floor.attributes,['data-role','d','fill','fill-rule','stroke'])||floor.attributes.fill!=='#f6f3ea'||floor.attributes['fill-rule']!=='evenodd'||floor.attributes.stroke!=='none'||clips.length!==1)return null;
 const clip=clips[0]!,cp=clip.children[0];
 if(clip.name!=='clipPath'||!allowed(clip.attributes,['id'])||clip.children.length!==1||cp?.name!=='path'||cp.children.length||!allowed(cp.attributes,['d','fill-rule','clip-rule'])||cp.attributes['fill-rule']!=='evenodd'||cp.attributes['clip-rule']!=='evenodd'||cp.attributes.d!==floor.attributes.d)return null;
 const tokens=(floor.attributes.d??'').trim().split(/\s+/);
 if(tokens.length!==3*source.length+1||tokens.at(-1)!=='Z')return null;
 const px:Point[]=[];
 for(let i=0;i<source.length;i++){if(tokens[i*3]!== (i===0?'M':'L'))return null;px.push({x:number(tokens[i*3+1]),y:number(tokens[i*3+2])});}
 if(!simple(px)||px.some(p=>p.x<0||p.x>1400||p.y<0||p.y>990))return null;
 const offset={x:px[0]!.x-source[0]!.x*k,y:px[0]!.y-source[0]!.y*k};
 if(!px.every((p,i)=>near(p.x,offset.x+source[i]!.x*k)&&near(p.y,offset.y+source[i]!.y*k)))return null;
 const left=Math.min(...px.map(p=>p.x)),right=Math.max(...px.map(p=>p.x)),top=Math.min(...px.map(p=>p.y)),bottom=Math.max(...px.map(p=>p.y));
 if(!(right>left&&bottom>top))return null;
 // Explicit nonrectangle only; malformed rectangular group may not take this alternate route.
 if(px.length===4&&[left,right].every(x=>[top,bottom].every(y=>px.some(p=>near(p.x,x)&&near(p.y,y)))))return null;
 const groups=rootRoles(root,'overall-dimensions');if(groups.length!==1)return null;
 const g=groups[0]!,ga=g.attributes,index=root.children.indexOf(g);
 if(g.name!=='g'||!allowed(ga,['data-role','data-dimension-unit','stroke','stroke-width','fill'])||ga['data-dimension-unit']!=='mm'||ga.stroke!=='#57636a'||ga['stroke-width']!=='1.2'||ga.fill!=='none'||g.children.length!==6||root.children.indexOf(floor)>=index)return null;
 const dimY=bottom+18,dimX=left-30;
 const expected:readonly {role:string|undefined;coords:Segment}[]=[
  {role:'frontage-dimension-line',coords:[left,dimY,right,dimY]},
  {role:undefined,coords:[left,dimY-6,left,dimY+6]},
  {role:undefined,coords:[right,dimY-6,right,dimY+6]},
  {role:'depth-dimension-line',coords:[dimX,top,dimX,bottom]},
  {role:undefined,coords:[dimX-6,top,dimX+6,top]},
  {role:undefined,coords:[dimX-6,bottom,dimX+6,bottom]},
 ];
 for(let i=0;i<expected.length;i++){
  const n=g.children[i]!,b=n.attributes,w=expected[i]!;
  if(n.name!=='line'||n.children.length||!allowed(b,['data-role','x1','y1','x2','y2'])||b['data-role']!==w.role||![number(b.x1),number(b.y1),number(b.x2),number(b.y2)].every((v,j)=>near(v,w.coords[j]!)))return null;
 }
 const checkLabel=(role:string,label:string,span:number,x:number,y:number,angle:boolean)=>{
  const ns=rootRoles(root,role),n=ns[0];if(ns.length!==1||!n||n.name!=='text'||root.children.indexOf(n)<=index||n.children.length!==1||n.children[0]!.name!=='#text')return false;
  const b=n.attributes,mm=number(b['data-dimension-value-mm']);
  return allowed(b,['data-role','data-dimension-unit','data-dimension-value-mm','x','y','text-anchor','font-size','fill','transform'])&&b['data-dimension-unit']==='mm'&&Number.isSafeInteger(mm)&&mm>0&&/^\d+$/.test(b['data-dimension-value-mm']??'')&&b['text-anchor']==='middle'&&b['font-size']==='16'&&b.fill==='#3a444a'&&near(number(b.x),x)&&near(number(b.y),y)&&(angle?b.transform===`rotate(-90 ${b.x} ${b.y})`:b.transform===undefined)&&n.children[0]!.text===`${label} ${mm}`&&Math.abs(span*.3-mm/denominator)<=.5/denominator+1e-6;
 };
 if(!checkLabel('frontage-dimension','外形幅',right-left,(left+right)/2,bottom+37,false)||!checkLabel('depth-dimension','外形奥行',bottom-top,dimX-14,(top+bottom)/2,true))return null;
 const vectorLines:PdfDimensionLine[]=expected.map(({coords:[x1,y1,x2,y2]})=>({x1Mm:x1*.3,y1Mm:y1*.3,x2Mm:x2*.3,y2Mm:y2*.3,widthMm:.36,rgb:[87,99,106]}));
 // Rendering ALL later paint, including exact text/font/opacity, is mandatory.
 const tailRoot={...root,children:[defs[0]!,...root.children.slice(index+1)]};
 return {tailRoot,rasterRoot:{...root,children:root.children.filter(n=>n!==g)},vectorLines,vectorLabels:[],vectorRects:[]};
}

export interface PixelBand {x:number;y:number;width:number;height:number}
/** Strict whole-pixel superset of native line ink (+2 pixels at the exact raster resolution). */
export function nonrectVectorStrokeBands(lines:readonly PdfDimensionLine[],width:number,height:number):PixelBand[]|null{
 if(lines.length!==6||width!==3360||height!==2376)return null;
 const sx=width/420,sy=height/297;
 const out:PixelBand[]=[];
 for(const l of lines){
  if(l.widthMm!==.36||!(l.x1Mm===l.x2Mm||l.y1Mm===l.y2Mm)||!([l.x1Mm,l.y1Mm,l.x2Mm,l.y2Mm].every(Number.isFinite)))return null;
  const x=Math.floor((Math.min(l.x1Mm,l.x2Mm)-l.widthMm/2)*sx)-2,y=Math.floor((Math.min(l.y1Mm,l.y2Mm)-l.widthMm/2)*sy)-2;
  const r=Math.ceil((Math.max(l.x1Mm,l.x2Mm)+l.widthMm/2)*sx)+2,b=Math.ceil((Math.max(l.y1Mm,l.y2Mm)+l.widthMm/2)*sy)+2;
  if(x<0||y<0||r>width||b>height||r<=x||b<=y)return null;
  out.push({x,y,width:r-x,height:b-y});
 }
 return out;
}
export function nonrectVectorBandsAreClear(bands:readonly PixelBand[],read:(band:PixelBand)=>Uint8ClampedArray):boolean{
 if(bands.length!==6)return false;
 return bands.every(b=>{const rgba=read(b);if(rgba.length!==b.width*b.height*4)return false;for(let i=3;i<rgba.length;i+=4)if(rgba[i]!==0)return false;return true;});
}
