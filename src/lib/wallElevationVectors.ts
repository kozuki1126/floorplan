import {parseSvg,type SvgNode} from './svgCanvasRenderer';
export interface ElevationNativeLine {x1:number;y1:number;x2:number;y2:number;width:number;}
export interface ElevationNativeRect {x:number;y:number;w:number;h:number;width:number;paint:'S'|'FD';fill:'white'|'dark';}
export function splitWallElevationVectors(svg:string):{rasterSvg:string;lines:ElevationNativeLine[];rects:ElevationNativeRect[]}|null{
  let root:SvgNode;try{root=parseSvg(svg);}catch{return null;}const a=root.attributes;
  if(a.width!=='420mm'||a.height!=='297mm'||a.viewBox!=='0 0 420 297'||a['data-profile']!=='authored-wall-elevation-preview'||a.transform||a.style)return null;
  const role=(nodes:SvgNode[],r:string)=>nodes.filter(n=>n.attributes['data-role']===r);
  const one=(nodes:SvgNode[],r:string)=>{const found=role(nodes,r);return found.length===1?found[0]:undefined;};
  const numeric=(n:SvgNode,k:string)=>{const v=n.attributes[k];return v!==undefined&&v.trim()!==''?Number(v):NaN;};
  const close=(x:number,y:number,tol=1e-6)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=tol;
  const allowed=(n:SvgNode,keys:string[])=>Object.keys(n.attributes).every(k=>keys.includes(k));
  const den=Number(a['data-scale-denominator']);if(![20,50,100,200,500,1000,2000,5000,10000].includes(den))return null;
  let meta:{lengthMm:number;heightMm:number;denominator:number};
  try{const node=root.children.find(n=>n.name==='metadata');meta=JSON.parse(node?.children[0]?.text??'');}catch{return null;}
  if(meta.denominator!==den||!Number.isFinite(meta.lengthMm)||!Number.isFinite(meta.heightMm))return null;
  const face=one(root.children,'wall-face');if(!face)return null;
  const x=numeric(face,'x'),y=numeric(face,'y'),w=numeric(face,'width'),h=numeric(face,'height');
  if(!close(w,meta.lengthMm/den,.5/den+1e-6)||!close(h,meta.heightMm/den,.5/den+1e-6)||!close(x,55)||w<=0||h<=0)return null;
  const groups=root.children.filter(n=>n.name==='g'&&n.children.some(c=>c.attributes['data-role']==='wall-length-dimension'));
  if(groups.length!==1)return null;
  const g=groups[0]!;if(g.attributes.stroke!=='#222'||g.attributes['stroke-width']!=='.3'||g.attributes.fill!=='none'||!allowed(g,['stroke','stroke-width','fill']))return null;
  const length=one(g.children,'wall-length-dimension'),height=one(g.children,'wall-height-dimension');if(!length||!height)return null;
  const lines:ElevationNativeLine[]=[];
  for(const n of [length,height]){
    if(n.name!=='line'||n.children.length||!allowed(n,['data-role','x1','y1','x2','y2']))return null;
    const v={x1:numeric(n,'x1'),y1:numeric(n,'y1'),x2:numeric(n,'x2'),y2:numeric(n,'y2'),width:.3};
    if(![v.x1,v.y1,v.x2,v.y2].every(Number.isFinite))return null;
    lines.push(v);
  }
  const [l,t]=lines as [ElevationNativeLine,ElevationNativeLine];
  if(!close(l.x1,x)||!close(l.x2,x+w)||!close(l.y1,l.y2)||l.y1<y+h+9||l.y1>215||!close(t.x1,37)||!close(t.x2,37)||!close(t.y1,y)||!close(t.y2,y+h))return null;
  const bar=one(root.children,'elevation-scale-bar');if(!bar||!allowed(bar,['data-role','data-length-mm']))return null;
  const segs=role(bar.children,'elevation-scale-segment'),barLength=numeric(bar,'data-length-mm')/den;
  if(segs.length!==4||barLength<20||barLength>55)return null;
  const rects:ElevationNativeRect[]=[];
  for(const [i,n] of segs.entries()){
    if(n.name!=='rect'||n.children.length||!allowed(n,['data-role','x','y','width','height','stroke','stroke-width','fill'])||n.attributes.stroke!=='#222'||n.attributes['stroke-width']!=='.2'||n.attributes.fill!==(i%2?'#fff':'#222')||!close(numeric(n,'x'),398-barLength+i*barLength/4)||!close(numeric(n,'y'),35)||!close(numeric(n,'width'),barLength/4)||!close(numeric(n,'height'),3))return null;
    rects.push({x:numeric(n,'x'),y:35,w:barLength/4,h:3,width:.2,paint:'FD',fill:i%2?'white':'dark'});
  }
  for(const [r,yy,hh] of [['paper-border',10,277],['elevation-title-block',269,18]] as const){
    const n=one(root.children,r);if(!n||n.name!=='rect'||n.children.length||!allowed(n,['data-role','x','y','width','height','fill','stroke','stroke-width'])||n.attributes.stroke!=='#222'||n.attributes['stroke-width']!=='.35'||n.attributes.fill!=='none'||!close(numeric(n,'x'),10)||!close(numeric(n,'y'),yy)||!close(numeric(n,'width'),400)||!close(numeric(n,'height'),hh))return null;
    rects.push({x:10,y:yy,w:400,h:hh,width:.35,paint:'S',fill:'white'});
  }
  let removed=0;
  const rasterSvg=svg.replace(/<(?:rect|line) data-role="(?:wall-length-dimension|wall-height-dimension|elevation-scale-segment|paper-border|elevation-title-block)"[^>]*\/>/g,()=>{removed++;return '';});
  if(removed!==8)return null;
  return {rasterSvg,lines,rects};
}
