import type { SvgNode } from './svgCanvasRenderer';
import {TENANT_VECTOR_CORRIDOR_LABEL} from './tenantPlanVectorPreviewStreetV1';
import { PLAN_SVG_FONT_FAMILY, PLAN_SVG_PHYSICAL_SIZE, PLAN_SVG_SIZE, PLAN_STANDARD_SCALE_DENOMINATORS } from './planSvg';

export interface PdfDimensionLine {
  x1Mm: number; y1Mm: number; x2Mm: number; y2Mm: number;
  widthMm: number; rgb: [number, number, number];
}
export interface PdfScaleLabel { text:string; xMm:number; yMm:number; fontSizePt:number; rgb:[number,number,number]; font?:'draft-jp'|'draft-jp-title'; angle?:number; align?:'right'; }
export interface PdfScaleRect { xMm:number; yMm:number; widthMm:number; heightMm:number; strokeWidthMm:number; fillRgb?:[number,number,number]; strokeRgb:[number,number,number]; }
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
export function splitOverallDimensionsForPdf(root:SvgNode,enableJapaneseLabels=false,enableTitleContract=false,allowTenantCorridorLabel=false):PdfDimensionSplit|null {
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
  if(!matchesOverallGeometry(root,group))return null;
  const rasterRoot={...root,children:root.children.filter(n=>n!==group)};
  const result=splitScaleLabels(rasterRoot);
  if(enableJapaneseLabels){
    const frontage=group.children.find(n=>n.attributes['data-role']==='frontage-dimension-line')!;
    const depth=group.children.find(n=>n.attributes['data-role']==='depth-dimension-line')!;
    const get=(node:SvgNode,k:string)=>Number(node.attributes[k]);
    const defs=[
      {role:'frontage-dimension',prefix:'外形幅',x:(get(frontage,'x1')+get(frontage,'x2'))/2,y:get(frontage,'y1')+19,angle:0},
      {role:'depth-dimension',prefix:'外形奥行',x:get(depth,'x1')-14,y:(get(depth,'y1')+get(depth,'y2'))/2,angle:90},
    ];
    const nodes=defs.map(d=>root.children.find(n=>n.attributes['data-role']===d.role));
    const valid=defs.every((d,i)=>{
      const n=nodes[i];
      if(!n||n.name!=='text'||n.children.length!==1||n.children[0]!.name!=='#text')return false;
      const b=n.attributes;
      const keys=['data-role','data-dimension-unit','data-dimension-value-mm','x','y','text-anchor','font-size','fill','transform'];
      return allowed(b,keys)&&b['data-dimension-unit']==='mm'&&/^\d+$/.test(b['data-dimension-value-mm']??'')&&n.children[0]!.text===`${d.prefix} ${b['data-dimension-value-mm']}`
        &&b['text-anchor']==='middle'&&b['font-size']==='16'&&b.fill==='#3a444a'&&Math.abs(Number(b.x)-d.x)<1e-6&&Math.abs(Number(b.y)-d.y)<1e-6
        &&(d.angle===90?b.transform===`rotate(-90 ${d.x} ${d.y})`:b.transform===undefined);
    });
    if(valid){
      result.rasterRoot={...result.rasterRoot,children:result.rasterRoot.children.filter(n=>!nodes.includes(n))};
      defs.forEach((d,i)=>result.vectorLabels.push({text:nodes[i]!.children[0]!.text,xMm:d.x*sx,yMm:d.y*sy,fontSizePt:16*sx*72/25.4,rgb:[58,68,74],font:'draft-jp',angle:d.angle}));
    }
    // The fixed roadside orientation label has its own exterior annotation lane.
    // Require its exact text/style and recorded physical offset; keep any custom
    // or potentially overlapping annotation raster rather than duplicating it.
    const streetNodes=root.children.filter(n=>n.attributes['data-role']==='street-label');
    const street=streetNodes[0];
    if(streetNodes.length===1&&street?.name==='text'&&street.children.length===1&&street.children[0]!.name==='#text'&&(street.children[0]!.text==='▼ 道路・入口側'||allowTenantCorridorLabel&&street.children[0]!.text===TENANT_VECTOR_CORRIDOR_LABEL)){
      const a=street.attributes, x=Number(a.x), y=Number(a.y), offset=Number(a['data-annotation-outward-offset-px']);
      const keys=['data-role','data-annotation-rail','data-annotation-outward-offset-px','x','y','text-anchor','font-size','fill'];
      if(allowed(a,keys)&&a['data-annotation-rail']==='bottom-exterior'&&a['text-anchor']==='middle'&&a['font-size']==='14'&&a.fill==='#66747a'&&[a.x,a.y,a['data-annotation-outward-offset-px']].every(finite)
        &&offset>=61&&Math.abs(x-defs[0]!.x)<1e-6&&Math.abs(y-get(depth,'y2')-offset)<=.00501&&x-60>=0&&x+60<=PLAN_SVG_SIZE.width&&y>=14&&y+7<=PLAN_SVG_SIZE.height){
        result.rasterRoot={...result.rasterRoot,children:result.rasterRoot.children.filter(n=>n!==street)};
        result.vectorLabels.push({text:street.children[0]!.text,xMm:x*sx,yMm:y*sy,fontSizePt:14*sx*72/25.4,rgb:[102,116,122],font:'draft-jp',angle:0});
      }
    }
  }
  const frame=splitTitleBlockFrame(result.rasterRoot);
  if(frame){
    result.rasterRoot=frame.rasterRoot;result.vectorRects.push(frame.rect);
    if(enableTitleContract){
      const title=splitTitleBlockContract(result.rasterRoot);
      if(title){result.rasterRoot=title.rasterRoot;result.vectorLabels.push(title.label);}
    }
  }
  return {...result,vectorLines};
}

/** Move the title-block border only, leaving its opaque white fill and all text
 * in the raster layer. Verify the complete following tail and conservative ink
 * containment before moving the frame above it. Unknown styles stay raster. */
function splitTitleBlockFrame(root:SvgNode):{rasterRoot:SvgNode;rect:PdfScaleRect}|null{
  const frames=root.children.filter(n=>n.attributes['data-role']==='title-block');
  const frame=frames[0];if(frames.length!==1||frame?.name!=='rect'||frame.children.length)return null;
  const a=frame.attributes;
  if(!allowed(a,['data-role','x','y','width','height','fill','stroke','stroke-width'])||a.x!=='70'||a.y!=='858'||a.width!=='1260'||a.height!=='122'||a.fill!=='#ffffff'||a.stroke!=='#39434a'||a['stroke-width']!=='1.6')return null;
  const tail=root.children.slice(root.children.indexOf(frame)+1);
  if(tail.length!==7)return null;
  // 5u extra inner clearance beyond the 0.8u stroke half width.
  const inside=(l:number,t:number,r:number,b:number)=>l>=75&&t>=863&&r<=1325&&b<=975;
  const safeText=(node:SvgNode,inheritedSize?:number)=>{
    const b=node.attributes;
    if(node.name!=='text'||!allowed(b,['data-role','x','y','font-size','font-weight','fill','text-anchor'])||![b.x,b.y].every(finite)||!['start','end'].includes(b['text-anchor']??'start'))return false;
    const size=b['font-size']===undefined?inheritedSize:Number(b['font-size']);
    if(!size||!Number.isFinite(size)||size<14||size>24)return false;
    const textParts:string[]=[];
    for(const n of node.children){
      if(n.name==='#text')textParts.push(n.text);
      else if(n.name==='tspan'&&allowed(n.attributes,['data-role'])&&n.children.every(c=>c.name==='#text'))textParts.push(n.children.map(c=>c.text).join(''));
      else return false;
    }
    // 1.2em per code point (including wide Japanese) plus side bearings.
    const width=Array.from(textParts.join('')).length*size*1.2+size*.1;
    const x=Number(b.x),y=Number(b.y),end=b['text-anchor']==='end';
    return inside(end?x-width:x-2,y-size*1.1,end?x+2:x+width,y+size*.3);
  };
  if(!tail.slice(0,6).every(n=>safeText(n)))return null;
  const legend=tail[6]!;
  if(legend.name!=='g'||!allowed(legend.attributes,['font-size','fill'])||legend.attributes['font-size']!=='14'||legend.attributes.fill!=='#414c53')return null;
  for(const n of legend.children){
    if(n.name==='text'){if(!safeText(n,14))return null;continue;}
    const b=n.attributes;
    if(n.name!=='rect'||n.children.length||!allowed(b,['data-print-zone-kind','data-print-zone-swatch','x','y','width','height','fill','fill-opacity','stroke'])||b['data-print-zone-swatch']!=='footer'||b.width!=='18'||b.height!=='18'||b.fill===undefined||b['fill-opacity']!=='0.7'||b.stroke!=='#4c5a52'||![b.x,b.y].every(finite)||!inside(Number(b.x)-.5,Number(b.y)-.5,Number(b.x)+18.5,Number(b.y)+18.5))return null;
  }
  return {rasterRoot:{...root,children:root.children.map(n=>n===frame?{...n,attributes:{...a,stroke:'none'}}:n)},rect:{xMm:21,yMm:257.4,widthMm:378,heightMm:36.6,strokeWidthMm:.48,strokeRgb:[57,67,74]}};
}

/** The opaque frame and complete following tail have already passed the
 * conservative frame gate. Promote only the fixed right-aligned contract
 * line when its complete semantic content and separate ink lane are known. */
function splitTitleBlockContract(root:SvgNode):{rasterRoot:SvgNode;label:PdfScaleLabel}|null {
  if(root.attributes['font-family']!==PLAN_SVG_FONT_FAMILY||
    Object.keys(root.attributes).some(k=>!k.startsWith('data-')&&!['xmlns','width','height','viewBox','font-family'].includes(k)))return null;
  const number=root.attributes['data-drawing-number']??'', denom=root.attributes['data-scale-denominator']??'';
  if(!/^FP-\d{2,}$/.test(number)||!PLAN_STANDARD_SCALE_DENOMINATORS.some(n=>String(n)===denom)||
    root.attributes['data-scale-label']!==`1:${denom}`||root.attributes['data-dimension-unit']!=='mm')return null;
  const frame=root.children.find(n=>n.attributes['data-role']==='title-block');
  if(!frame||frame.attributes.stroke!=='none')return null;
  const tail=root.children.slice(root.children.indexOf(frame)+1);
  const matches=root.children.filter(n=>n.attributes['data-role']==='title-block-drawing-contract');
  const title=matches[0];
  if(matches.length!==1||!title||tail.length!==7||tail[3]!==title||title.name!=='text')return null;
  const a=title.attributes;
  if(!allowed(a,['data-role','x','y','text-anchor','font-size','fill'])||a.x!=='1310'||a.y!=='892'||
    a['text-anchor']!=='end'||a['font-size']!=='14'||a.fill!=='#4f5d57')return null;
  const parts=[['drawing-title','図名 平面図'],['',' · '],['drawing-number',`図番 ${number}`],['',' · '],['drawing-scale',`尺度 1:${denom}`],['',' · '],['drawing-unit','単位 mm']];
  if(title.children.length!==parts.length||!parts.every(([role,text],i)=>{
    const n=title.children[i]!;
    return n.name==='tspan'&&Object.keys(n.attributes).length===(role?1:0)&&
      (!role||n.attributes['data-role']===role)&&n.children.length===1&&n.children[0]!.name==='#text'&&n.children[0]!.text===text;
  }))return null;
  const content=parts.map(([,text])=>text).join('');
  // Bound both fonts at 1.2 em per code point plus side bearing, with ascent/
  // descent margins. Unknown layouts and touching lanes stay entirely raster.
  type Ink={l:number;t:number;r:number;b:number};
  const bounds=(n:SvgNode,size:number,text:string):Ink=>{
    const x=Number(n.attributes.x),y=Number(n.attributes.y),width=Array.from(text).length*size*1.2+size*.1;
    return {l:n.attributes['text-anchor']==='end'?x-width:x-2,t:y-size*1.1,r:n.attributes['text-anchor']==='end'?x+2:x+width,b:y+size*.3};
  };
  const ink=bounds(title,14,content);
  const separated=(other:Ink)=>other.r+2<=ink.l||ink.r+2<=other.l||other.b+2<=ink.t||ink.b+2<=other.t;
  if(ink.l<75||ink.t<863||ink.r>1325||ink.b>975)return null;
  for(const n of tail.slice(0,6)){
    if(n===title)continue;
    const words=n.children.flatMap(c=>c.name==='#text'?[c.text]:c.children.map(k=>k.text)).join('');
    if(!separated(bounds(n,Number(n.attributes['font-size']),words)))return null;
  }
  for(const n of tail[6]!.children){
    const b=n.attributes;
    const other=n.name==='text'?bounds(n,Number(n.attributes['font-size']??'14'),n.children.flatMap(c=>c.name==='#text'?[c.text]:c.children.map(k=>k.text)).join('')):
      {l:Number(b.x)-.5,t:Number(b.y)-.5,r:Number(b.x)+18.5,b:Number(b.y)+18.5};
    if(!separated(other))return null;
  }
  const sx=PLAN_SVG_PHYSICAL_SIZE.widthMm/PLAN_SVG_SIZE.width,sy=PLAN_SVG_PHYSICAL_SIZE.heightMm/PLAN_SVG_SIZE.height;
  return {rasterRoot:{...root,children:root.children.filter(n=>n!==title)},label:{text:content,xMm:1310*sx,yMm:892*sy,fontSizePt:14*sx*72/25.4,rgb:[79,93,87],font:'draft-jp-title',align:'right'}};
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
  const segments=get('scale-bar-segment'),titles=get('scale-bar-title'),intermediates=get('scale-bar-intermediate-label');
  if(starts.length!==1||ends.length!==1||titles.length!==1||!(segments.length===2||segments.length===5)||!(intermediates.length===0||intermediates.length===4)||bar.children.length!==segments.length+3+intermediates.length)return unchanged;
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
  if(intermediates.length){
    if(bar.attributes['data-annotation-rail']!=='top-sheet-margin'||end.text!=='5m'||segments.length!==5||(end.xMm-start.xMm)/5<9-1e-6)return unchanged;
    for(const [i,node] of intermediates.entries()){
      const a=node.attributes,mark=String(i+1);
      if(node.name!=='text'||!allowed(a,['data-role','data-meter-mark','x','y','text-anchor','font-size','fill'])||a['data-meter-mark']!==mark||a['text-anchor']!=='middle'||a['font-size']!=='14'||a.fill!==starts[0]!.attributes.fill||!finite(a.x)||!finite(a.y)||node.children.length!==1||node.children[0]!.name!=='#text'||node.children[0]!.text!==mark)return unchanged;
      const xMm=Number(a.x)*sx,yMm=Number(a.y)*sy;
      if(Math.abs(xMm-(start.xMm+(end.xMm-start.xMm)*(i+1)/5))>0.001||Math.abs(xMm-Number(segments[i+1]!.attributes.x)*sx)>0.001||Math.abs(yMm-start.yMm)>0.001)return unchanged;
      vectorLabels.push({text:mark,xMm,yMm,fontSizePt:start.fontSizePt,rgb:start.rgb});
    }
  }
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
  const cleanBar={...bar,children:bar.children.filter(n=>n!==starts[0]&&n!==ends[0]&&!intermediates.includes(n)&&(!moveRects||!segments.includes(n)))};
  return { rasterRoot:{...root,children:root.children.map(n=>n===bar?cleanBar:n)}, vectorLabels,vectorRects };
}

/** Check the literal rectangular drafting geometry and displayed millimetres
 * before changing rendering path. The regular raster PDF remains available. */
function matchesOverallGeometry(root:SvgNode,group:SvgNode):boolean {
  const g=group.attributes;
  if(g.stroke!=='#57636a'||g['stroke-width']!=='1.2'||root.attributes['data-dimension-unit']!=='mm')return false;
  const denom=Number(root.attributes['data-scale-denominator']);
  if(!PLAN_STANDARD_SCALE_DENOMINATORS.some(n=>n===denom)||root.attributes['data-scale-label']!==`1:${denom}`)return false;
  type Coords=[number,number,number,number];
  const coords=(n:SvgNode):Coords=>[Number(n.attributes.x1),Number(n.attributes.y1),Number(n.attributes.x2),Number(n.attributes.y2)];
  const role=(key:string)=>group.children.filter(n=>n.attributes['data-role']===key);
  const nearly=(a:number,b:number)=>Math.abs(a-b)<1e-6;
  const at=(key:string,targets:Coords[],width:number):boolean=>{
    const nodes=role(key);
    return nodes.length===targets.length&&targets.every(target=>nodes.filter(n=>coords(n).every((v,i)=>nearly(v,target[i]!))&&Number(n.attributes['stroke-width']??g['stroke-width'])===width).length===1);
  };
  const frontage=role('frontage-dimension-line')[0],depth=role('depth-dimension-line')[0];
  if(!frontage||!depth)return false;
  const [left,dimY,right,fy2]=coords(frontage),[dimX,top,dx2,bottom]=coords(depth);
  if(!(right>left&&bottom>top&&nearly(dimY,fy2)&&nearly(dimX,dx2)&&nearly(dimY,bottom+18)&&nearly(dimX,left-30)))return false;
  const mm=(key:string,label:string,span:number,physical:number,view:number)=>{
    const nodes=root.children.filter(n=>n.name==='text'&&n.attributes['data-role']===key);
    if(nodes.length!==1)return false;
    const n=nodes[0]!,a=n.attributes,value=a['data-dimension-value-mm'];
    if(a['data-dimension-unit']!=='mm'||!/^\d+$/.test(value??'')||Number(value)<=0||!Number.isSafeInteger(Number(value))||n.children.length!==1||n.children[0]!.name!=='#text'||n.children[0]!.text!==`${label} ${value}`)return false;
    return Math.abs(span * physical / view - Number(value)/denom)<=0.5/denom+1e-6;
  };
  return mm('frontage-dimension','外形幅',right-left,PLAN_SVG_PHYSICAL_SIZE.widthMm,PLAN_SVG_SIZE.width)
    &&mm('depth-dimension','外形奥行',bottom-top,PLAN_SVG_PHYSICAL_SIZE.heightMm,PLAN_SVG_SIZE.height)
    &&at('frontage-dimension-line',[[left,dimY,right,dimY]],1.2)
    &&at('depth-dimension-line',[[dimX,top,dimX,bottom]],1.2)
    &&at('frontage-dimension-witness',[left,right].map(x=>[x,bottom+4,x,dimY+6] as Coords),0.8)
    &&at('depth-dimension-witness',[top,bottom].map(y=>[left-4,y,dimX-6,y] as Coords),0.8)
    &&at('frontage-dimension-tick',[left,right].map(x=>[x-4,dimY+4,x+4,dimY-4] as Coords),1.4)
    &&at('depth-dimension-tick',[top,bottom].map(y=>[dimX-4,y+4,dimX+4,y-4] as Coords),1.4);
}
