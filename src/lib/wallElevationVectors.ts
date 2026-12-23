import {parseSvg,type SvgNode} from './svgCanvasRenderer';
export interface ElevationNativeLine {x1:number;y1:number;x2:number;y2:number;width:number;stroke?:'fl-datum';dash?:number[];}
export interface ElevationNativeRect {x:number;y:number;w:number;h:number;width:number;paint:'S'|'FD';fill:'white'|'dark';stroke?:'wall-outline'|'mount-outline';dash?:number[];beforeLines?:boolean;}
export interface ElevationNativeLabel {text:string;x:number;y:number;fontSizePt:number;align:'center'|'right'|'left';angle:number;font?:'draft-jp';}
export function splitWallElevationVectors(svg:string,enableJapaneseLabels=false):{rasterSvg:string;lines:ElevationNativeLine[];rects:ElevationNativeRect[];labels:ElevationNativeLabel[]}|null{
  let root:SvgNode;try{root=parseSvg(svg);}catch{return null;}const a=root.attributes;
  if(a.width!=='420mm'||a.height!=='297mm'||a.viewBox!=='0 0 420 297'||a['data-profile']!=='authored-wall-elevation-preview'||a.transform||a.style)return null;
  const role=(nodes:SvgNode[],r:string)=>nodes.filter(n=>n.attributes['data-role']===r);
  const one=(nodes:SvgNode[],r:string)=>{const found=role(nodes,r);return found.length===1?found[0]:undefined;};
  const numeric=(n:SvgNode,k:string)=>{const v=n.attributes[k];return v!==undefined&&v.trim()!==''?Number(v):NaN;};
  const close=(x:number,y:number,tol=1e-6)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<=tol;
  const allowed=(n:SvgNode,keys:string[])=>Object.keys(n.attributes).every(k=>keys.includes(k));
  const den=Number(a['data-scale-denominator']);if(![20,50,100,200,500,1000,2000,5000,10000].includes(den))return null;
  let meta:{lengthMm:number;heightMm:number;denominator:number;baseFlMm:number};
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
  // Optional native datum and face edge; their original paint order is preserved.
  const recognizedGroups=root.children.filter(n=>n.name==='g').every(n=>n===g||(['elevation-scale-bar','wall-detail-schedule'].includes(n.attributes['data-role']??'')&&!n.attributes.transform&&!n.attributes.style));
  const rootRoles=new Set(['paper-border','wall-face','wall-opening','wall-mounted-reference','elevation-title-block']);
  const recognizedRoot=root.children.every(n=>n.name==='metadata'||n.name==='text'||n.name==='g'||(n.name==='line'&&n===fl)||(n.name==='rect'&&(rootRoles.has(n.attributes['data-role']??'')||(!n.attributes['data-role']&&n.attributes.width==='420'&&n.attributes.height==='297'&&n.attributes.fill==='white'))));
  const texts=root.children.flatMap(n=>n.name==='text'?[n]:n.name==='g'?n.children.filter(c=>c.name==='text'):[]);
  const textBounds=(n:SvgNode)=>{
    if(n.children.some(c=>c.name!=='#text'))return null;
    const tx=numeric(n,'x'),ty=numeric(n,'y'),fs=numeric(n,'font-size');
    if(![tx,ty,fs].every(Number.isFinite)||fs<=0)return null;
    const width=Array.from(n.children.map(c=>c.text).join('')).length*fs;
    const left=n.attributes['text-anchor']==='middle'?tx-width/2:n.attributes['text-anchor']==='end'?tx-width:tx;
    const right=left+width,top=ty-fs,bottom=ty+fs*.35;
    if(!n.attributes.transform)return {left,right,top,bottom};
    if(n.attributes.transform!==`rotate(-90 ${tx} ${ty})`)return null;
    return {left:tx+top-ty,right:tx+bottom-ty,top:ty-(right-tx),bottom:ty-(left-tx)};
  };
  const tb=texts.map(textBounds),gap=.6;
  const datumValid=Boolean(fl)&&recognizedGroups&&recognizedRoot&&tb.every(b=>b!==null)&&boxes.every(b=>[b.x,b.y,b.w,b.h].every(Number.isFinite)&&b.w>0&&b.h>0)&&Number.isFinite(meta.baseFlMm)
    &&fl!.name==='line'&&!fl!.children.length&&allowed(fl!,['data-role','x1','y1','x2','y2','stroke','stroke-width','stroke-dasharray'])
    &&fl!.attributes.stroke==='#777'&&fl!.attributes['stroke-width']==='.18'&&fl!.attributes['stroke-dasharray']==='1.5 1'
    &&close(numeric(fl!,'x1'),x-9)&&close(numeric(fl!,'x2'),x+w+9)&&close(numeric(fl!,'y2'),flY)
    &&close(flY,y+h+meta.baseFlMm/den,.5/den+1e-6)
    &&boxes.every(b=>flY<b.y-gap||flY>b.y+b.h+gap)
    &&tb.every(b=>b===null||b.right<x-9-gap||b.left>x+w+9+gap||b.bottom<flY-gap||b.top>flY+gap);
  if(datumValid){
    const removedDatum=rasterSvg.replace(/<line data-role="fl-datum"[^>]*\/>/g,'');
    if(removedDatum===rasterSvg)return null;
    rasterSvg=removedDatum;
    lines.push({x1:x-9,y1:flY,x2:x+w+9,y2:flY,width:.18,stroke:'fl-datum',dash:[1.5,1]});
    const inside=(left:number,right:number,top:number,bottom:number)=>left>=x+gap&&right<=x+w-gap&&top>=y+gap&&bottom<=y+h-gap;
    const outside=(left:number,right:number,top:number,bottom:number)=>right<=x-gap||left>=x+w+gap||bottom<=y-gap||top>=y+h+gap;
    const faceSafe=face.name==='rect'&&!face.children.length&&allowed(face,['data-role','x','y','width','height','fill','stroke','stroke-width'])&&face.attributes.fill==='#f6f6f6'&&face.attributes.stroke==='#222'&&face.attributes['stroke-width']==='.5'
      &&boxes.every(b=>inside(b.x,b.x+b.w,b.y,b.y+b.h))
      &&tb.every(b=>b!==null&&(inside(b.left,b.right,b.top,b.bottom)||outside(b.left,b.right,b.top,b.bottom)));
    if(faceSafe){
      const shifted=rasterSvg.replace(/<rect data-role="wall-face"[^>]*>/,tag=>tag.replace(' stroke="#222"',' stroke="none"'));
      if(shifted===rasterSvg)return null;
      rasterSvg=shifted;rects.push({x,y,w,h,width:.5,paint:'S',fill:'white',stroke:'wall-outline',beforeLines:true});
    }
  }
  // Only fixed ASCII measurement glyphs are moved; arbitrary Japanese stays raster.
  const labelDefs=[
    {node:one(root.children,'wall-length-label'),role:'wall-length-label',text:`${meta.lengthMm} mm`,x:(l.x1+l.x2)/2,y:l.y1+5,size:4,anchor:'middle',angle:0},
    {node:one(root.children,'wall-height-label'),role:'wall-height-label',text:`${meta.heightMm} mm`,x:32,y:(t.y1+t.y2)/2,size:4,anchor:'middle',angle:90},
    {node:one(bar.children,'elevation-scale-start-label'),role:'elevation-scale-start-label',text:'0',x:398-barLength,y:43,size:3.2,anchor:'middle',angle:0},
    {node:one(bar.children,'elevation-scale-end-label'),role:'elevation-scale-end-label',text:`${numeric(bar,'data-length-mm')/1000}m`,x:398,y:43,size:3.2,anchor:'end',angle:0},
  ];
  const labels:ElevationNativeLabel[]=[];
  const validLabels=labelDefs.every(d=>{
    const n=d.node;
    return Boolean(n&&n.name==='text'&&n.children.length===1&&n.children[0]!.name==='#text'&&n.children[0]!.text===d.text&&/^[0-9 .m]+$/.test(d.text)
      &&allowed(n,['data-role','x','y','font-size','text-anchor','transform'])&&n.attributes['text-anchor']===d.anchor&&close(numeric(n,'x'),d.x)&&close(numeric(n,'y'),d.y)&&close(numeric(n,'font-size'),d.size)
      &&(d.angle===90?n.attributes.transform===`rotate(-90 ${d.x} ${d.y})`:n.attributes.transform===undefined));
  });
  if(validLabels){
    let labelCount=0;
    const shifted=rasterSvg.replace(/<text data-role="(?:wall-length-label|wall-height-label|elevation-scale-start-label|elevation-scale-end-label)"[^>]*>[^<]*<\/text>/g,()=>{labelCount++;return '';});
    if(labelCount===4){
      rasterSvg=shifted;
      for(const d of labelDefs)labels.push({text:d.text,x:d.x,y:d.y,fontSizePt:d.size*72/25.4,align:d.anchor==='end'?'right':'center',angle:d.angle});
    }
  }
  // Optional, licensed fixed-glyph font; unknown strings remain raster.
  if(enableJapaneseLabels){
    const japanese=[
      {node:one(bar.children,'elevation-scale-title'),role:'elevation-scale-title',text:'縮尺バー',x:398-barLength,y:32,size:3.2},
      {node:one(root.children,'elevation-preview-disclaimer'),role:'elevation-preview-disclaimer',text:'概念展開図・一部ベクター・他ラスタ・施工/申請不可・JIS未認証',x:20,y:280,size:4},
      {node:one(root.children,'elevation-sheet-heading'),role:'elevation-sheet-heading',text:'壁展開図（試作）',x:20,y:18,size:6},
      {node:one(root.children,'elevation-fl-label'),role:'elevation-fl-label',text:'FL±0',x:x-8.5,y:flY-2,size:3.2,anchor:'end'},
      {node:one(root.children,'elevation-title-scale'),role:'elevation-title-scale',text:`A3 / 1:${den} / ${a['data-wall-side']==='1'?'＋':'−'}側`,x:403,y:280,size:4,anchor:'end'},

    ];
    const valid=(a['data-wall-side']==='1'||a['data-wall-side']==='-1')&&japanese.every(d=>{
      const n=d.node;
      return Boolean(n&&n.name==='text'&&n.children.length===1&&n.children[0]!.name==='#text'&&n.children[0]!.text===d.text
        &&allowed(n,['data-role','x','y','font-size','text-anchor'])&&(d.anchor?n.attributes['text-anchor']===d.anchor:n.attributes['text-anchor']===undefined)&&close(numeric(n,'x'),d.x)&&close(numeric(n,'y'),d.y)&&close(numeric(n,'font-size'),d.size));
    });
    if(valid){
      let count=0;
      const shifted=rasterSvg.replace(/<text data-role="(?:elevation-scale-title|elevation-preview-disclaimer|elevation-sheet-heading|elevation-fl-label|elevation-title-scale)"[^>]*>[^<]*<\/text>/g,()=>{count++;return '';});
      if(count===5){
        rasterSvg=shifted;
        for(const d of japanese)labels.push({text:d.text,x:d.x,y:d.y,fontSizePt:d.size*72/25.4,align:d.anchor==='end'?'right':'left',angle:0,font:'draft-jp'});
      }
    }
  }
  return {rasterSvg,lines,rects,labels};
}
