import {parseSvg,type SvgNode} from './svgCanvasRenderer';
export interface ElevationNativeLine {x1:number;y1:number;x2:number;y2:number;width:number;}
export interface ElevationNativeRect {x:number;y:number;w:number;h:number;width:number;paint:'S'|'FD';fill:'white'|'dark';stroke?:'wall-outline'|'mount-outline';dash?:number[];}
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
  const tickPaths=g.children.filter(n=>n.name==='path');
  const expectedTicks=[`M${l.x1} ${l.y1-3}v6 M${l.x2} ${l.y1-3}v6`,`M34 ${t.y1}h6 M34 ${t.y2}h6`];
  const nativeTicks=tickPaths.length===2&&tickPaths.every((p,i)=>!p.children.length&&allowed(p,['d'])&&p.attributes.d===expectedTicks[i]);
  if(nativeTicks){
    for(const xx of [l.x1,l.x2])lines.push({x1:xx,y1:l.y1-3,x2:xx,y2:l.y1+3,width:.3});
    for(const yy of [t.y1,t.y2])lines.push({x1:34,y1:yy,x2:40,y2:yy,width:.3});
  }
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
  let rasterSvg=svg.replace(/<(?:rect|line) data-role="(?:wall-length-dimension|wall-height-dimension|elevation-scale-segment|paper-border|elevation-title-block)"[^>]*\/>/g,()=>{removed++;return '';});
  if(removed!==8)return null;
  if(nativeTicks){for(const d of expectedTicks){const literal=`<path d="${d}"/>`;if(rasterSvg.split(literal).length!==2)return null;rasterSvg=rasterSvg.replace(literal,'');}}
  const candidates=root.children.filter(n=>['wall-opening','wall-mounted-reference'].includes(n.attributes['data-role']??''));
  const boxes=candidates.map(n=>({n,x:numeric(n,'x'),y:numeric(n,'y'),w:numeric(n,'width'),h:numeric(n,'height')}));
  const fl=one(root.children,'fl-datum');const flY=fl?numeric(fl,'y1'):NaN;
  const safeIndices=new Set<number>();
  if(Number.isFinite(flY)&&boxes.every(b=>b.n.name==='rect'&&[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.w>0&&b.h>0))for(const [i,b] of boxes.entries()){
    const n=b.n,a=n.attributes,opening=a['data-role']==='wall-opening',outline=opening?'#222':'#345',width=opening ? 0.35 : 0.3;
    if(!allowed(n,['data-role','data-opening-id','data-fixture-id','data-offset-mm','data-width-mm','data-height-mm','data-bottom-fl-mm','data-reference-fl-base-mm','x','y','width','height','fill','stroke','stroke-width','stroke-dasharray'])||a.stroke!==outline||Number(a['stroke-width'])!==width||a.fill!==(opening?'#fff':'#e8eef2')||(opening?a['stroke-dasharray']!==undefined:a['stroke-dasharray']!=='2 1')||!close(b.w,numeric(n,'data-width-mm')/den,.5/den+1e-6)||!close(b.h,numeric(n,'data-height-mm')/den,.5/den+1e-6))continue;
    const m=.6;
    if(b.x<x+m||b.x+b.w>x+w-m||b.y<y+m||b.y+b.h>y+h-m||flY>=b.y-m&&flY<=b.y+b.h+m)continue;
    if(boxes.some((c,j)=>i!==j&&!(b.x+b.w+m<=c.x||c.x+c.w+m<=b.x||b.y+b.h+m<=c.y||c.y+c.h+m<=b.y)))continue;
    if(root.children.some(n=>n.name==='text'&&n.attributes['data-role']==='opening-elevation-label'&&numeric(n,'x')>=b.x&&numeric(n,'x')<=b.x+b.w&&numeric(n,'y')>=b.y&&numeric(n,'y')<=b.y+b.h&&(
      n.attributes['text-anchor']!=='middle'||!close(numeric(n,'font-size'),2.8)||Array.from(n.children[0]?.text??'').length*2.8+2*m>b.w||numeric(n,'y')-2.8<b.y+m||numeric(n,'y')+1>b.y+b.h-m
    )))continue;
    safeIndices.add(i);
    rects.push({x:b.x,y:b.y,w:b.w,h:b.h,width,paint:'S',fill:'white',stroke:opening?'wall-outline':'mount-outline',...(opening?{}:{dash:[2,1]})});
  }
  if(safeIndices.size){let index=0,changed=0;
    const shifted=rasterSvg.replace(/<rect data-role="(?:wall-opening|wall-mounted-reference)"[^>]*>/g,tag=>{
      const current=index++;if(!safeIndices.has(current))return tag;changed++;return tag.replace(/\sstroke="(?:#222|#345)"/,' stroke="none"');
    });
    if(index!==boxes.length||changed!==safeIndices.size)return null;
    rasterSvg=shifted;
  }
  return {rasterSvg,lines,rects};
}
