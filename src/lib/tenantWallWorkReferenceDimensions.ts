/** Independent paper-mm dimensions for the selected-wall reference SVG.
 * No source admission, scale choice, geometry change, quantity or compliance. */
type P={x:number;y:number};type Seg=readonly [P,P];type Box=readonly P[];
type Item={lines:Seg[];label:{p:P;angle:number;value:string;box:Box};id:string;source:Seg;dimension:Seg;valueMm:number};
const EPS=1e-7;
const add=(p:P,v:P,k=1):P=>({x:p.x+v.x*k,y:p.y+v.y*k});
const sub=(a:P,b:P):P=>({x:a.x-b.x,y:a.y-b.y});
const len=(v:P)=>Math.hypot(v.x,v.y);
const unit=(v:P):P=>{const l=len(v);return {x:v.x/l,y:v.y/l};};
const norm=(v:P):P=>({x:-v.y,y:v.x});
const mid=(a:P,b:P):P=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const cross=(a:P,b:P)=>a.x*b.y-a.y*b.x;
const orientation=(a:P,b:P,c:P)=>cross(sub(b,a),sub(c,a));
const edges=(p:readonly P[]):Seg[]=>p.map((a,i)=>[a,p[(i+1)%p.length]]);
const on=(p:P,a:P,b:P)=>Math.abs(orientation(a,b,p))<=EPS&&p.x>=Math.min(a.x,b.x)-EPS&&p.x<=Math.max(a.x,b.x)+EPS&&p.y>=Math.min(a.y,b.y)-EPS&&p.y<=Math.max(a.y,b.y)+EPS;
const hit=([a,b]:Seg,[c,d]:Seg)=>{
 const x=orientation(a,b,c),y=orientation(a,b,d),z=orientation(c,d,a),w=orientation(c,d,b);
 return (x>EPS&&y< -EPS||x< -EPS&&y>EPS)&&(z>EPS&&w< -EPS||z< -EPS&&w>EPS)||on(c,a,b)||on(d,a,b)||on(a,c,d)||on(b,c,d);
};
const inside=(x:P,p:readonly P[])=>{let inRing=false;for(const [a,b]of edges(p)){if(on(x,a,b))return true;if((a.y>x.y)!==(b.y>x.y)&&x.x<a.x+(x.y-a.y)*(b.x-a.x)/(b.y-a.y))inRing=!inRing;}return inRing;};
const linePoly=(s:Seg,p:readonly P[])=>inside(s[0],p)||inside(s[1],p)||edges(p).some(e=>hit(s,e));
const polyPoly=(a:readonly P[],b:readonly P[])=>a.some(p=>inside(p,b))||b.some(p=>inside(p,a))||edges(a).some(e=>linePoly(e,b));
const n=(v:number)=>String(Object.is(v,-0)?0:v);
const mm=(v:number)=>Math.abs(v*10-Math.round(v*10))<1e-6?n(Math.round(v*10)/10):'≈'+v.toFixed(1);
const xml=(v:string)=>v.replace(/[&<>"]/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[x]!));
const rot=(p:P,u:P,v:P,x:number,y:number)=>add(add(p,u,x),v,y);
const rectBox=(p:P,angle:number,value:string):Box=>{
 const u={x:Math.cos(angle*Math.PI/180),y:Math.sin(angle*Math.PI/180)},v=norm(u);
 // Conservative 3.2mm per glyph plus .6mm margin on each side, not a
 // substitute for the independent actual raster/text-bounds review.
 const w=Array.from(value).length*3.2/2+.6,h=2.5;
 return [rot(p,u,v,-w,-h),rot(p,u,v,w,-h),rot(p,u,v,w,h),rot(p,u,v,-w,h)];
};
const within=(p:P,minX:number,minY:number,maxX:number,maxY:number)=>p.x>=minX+EPS&&p.x<=maxX-EPS&&p.y>=minY+EPS&&p.y<=maxY-EPS;
const textAngle=(u:P)=>{let a=Math.atan2(u.y,u.x)*180/Math.PI;if(a>90)a-=180;if(a< -90)a+=180;return a;};
const tick=(p:P,u:P):Seg=>[add(p,u,-1.35),add(p,u,1.35)];
const line=(s:Seg,role:string)=>`<line data-role="${role}" x1="${n(s[0].x)}" y1="${n(s[0].y)}" x2="${n(s[1].x)}" y2="${n(s[1].y)}" stroke="#34464c" stroke-width=".22" fill="none"/>`;
const txt=(p:P,v:string,angle=0,attrs='')=>`<text x="${n(p.x)}" y="${n(p.y+1.1)}" font-size="3.2" fill="#25343a" stroke="none" text-anchor="middle"${angle!==0?` transform="rotate(${n(angle)} ${n(p.x)} ${n(p.y)})"`:''}${attrs}>${xml(v)}</text>`;
const enc=(p:Seg)=>xml(JSON.stringify(p));
function safeItem(x:Item,obstacles:readonly Box[],other?:Item){
 if(!x.lines.flat().concat([...x.label.box]).every(p=>within(p,8,59,202,180)))return false;
 if(obstacles.some(p=>x.lines.some(s=>linePoly(s,p))||polyPoly(x.label.box,p)))return false;
 if(x.lines.some(s=>linePoly(s,x.label.box)))return false;
 return !other||(!x.lines.some(s=>other.lines.some(t=>hit(s,t))||linePoly(s,other.label.box))&&!other.lines.some(s=>linePoly(s,x.label.box))&&!polyPoly(x.label.box,other.label.box));
}
function item(id:string,source:Seg,away:P,dist:number,valueMm:number,thickness=false):Item{
 const [a,b]=source,u=unit(sub(b,a)),p=add(a,away,dist),q=add(b,away,dist),value=(thickness?'t':'')+mm(valueMm);
 const angle=thickness?0:textAngle(u),center=add(mid(p,q),away,thickness?(Array.from(value).length*3.2/2+3.5):4.5);
 return {id,source,dimension:[p,q],valueMm,lines:[[p,q],[add(a,away,.8),add(p,away,1.4)],[add(b,away,.8),add(q,away,1.4)],tick(p,away),tick(q,away)],label:{p:center,angle,value,box:rectBox(center,angle,value)}};
}
function emitItem(x:Item){
 return `<g data-role="${x.id}" data-value-mm="${n(x.valueMm)}" data-source-anchors-paper="${enc(x.source)}">`+
 x.lines.map((s,i)=>line(s,i===0?'dimension-span':i<=2?'dimension-extension':'dimension-tick')).join('')+
 txt(x.label.p,x.label.value,x.label.angle,' data-role="dimension-text"')+'</g>';
}
/** Plan input corners in exact source order; fixed polygon is the complete
 * authored reference, independent of its shape. No guessed extent dimension. */
export function wallWorkPlanDimensionOverlay(p:readonly P[],fixed:readonly P[],lengthMm:number,thicknessMm:number,scale:number){
 const fallback='<g data-role="wall-plan-dimension-overlay" data-state="table-reference"><text x="10" y="183" font-size="3.2" fill="#596a73">寸法は下表参照（図上混雑）</text></g>';
 if(p.length!==4||fixed.length<3||![lengthMm,thicknessMm,scale].every(x=>Number.isFinite(x)&&x>0))return fallback;
 const [a,b,c,d]=p,u=unit(sub(b,a)),v=unit(sub(a,d)),obstacles=[p,fixed];
 if(![...p,...fixed].every(x=>Number.isFinite(x.x)&&Number.isFinite(x.y))||Math.abs(len(sub(b,a))*scale-lengthMm)>1e-6||Math.abs(len(sub(a,d))*scale-thicknessMm)>1e-6)return fallback;
 const lengthCandidates:Item[]=[],thickCandidates:Item[]=[];
 for(const [edge,away]of [[[a,b],v],[[d,c],{x:-v.x,y:-v.y}]]as const)for(const dist of [8,14,20,26,32,38,44]){
  const x=item('wall-length-dimension',edge,away,dist,lengthMm);if(safeItem(x,obstacles))lengthCandidates.push(x);
 }
 for(const [edge,away]of [[[b,c],u],[[a,d],{x:-u.x,y:-u.y}]]as const)for(const dist of [8,14,20,26]){
  const x=item('wall-thickness-dimension',edge,away,dist,thicknessMm,true);if(safeItem(x,obstacles))thickCandidates.push(x);
 }
 for(const l of lengthCandidates)for(const t of thickCandidates)if(safeItem(t,obstacles,l))return '<g data-role="wall-plan-dimension-overlay" data-state="dimensioned">'+emitItem(l)+emitItem(t)+'</g>';
 return fallback;
}
type FlLabel={role:string;value:number;anchor:P;label:P;box:Box;segments:Seg[]};
function flLabel(role:string,value:number,y:number,left:boolean,adjust:number):FlLabel{
 const sign=left?-1:1,edge=left?258:347,a={x:edge,y},k={x:edge+6*sign,y},q={x:edge+8*sign,y:y+adjust},v='FL '+mm(value),w=Array.from(v).length*3.2/2+.6,center={x:q.x+(w+2)*sign,y:q.y};
 return {role,value,anchor:a,label:center,box:rectBox(center,0,v),segments:adjust===0?[[a,q]]:[[a,k],[k,q]]};
}
function safeFl(l:FlLabel,left:boolean,zeroY:number,other?:FlLabel){
 const minX=left?214:348,maxX=left?257:410;
 if(!l.box.every(p=>within(p,minX,59,maxX,214))||!l.segments.flat().every(p=>p.x>=218&&p.x<=410&&p.y>=55.8&&p.y<=216.2))return false;
 // Avoid obscuring the existing zero line/label. A nonzero tick never shifts.
 if(l.segments.some(s=>hit(s,[{x:238,y:zeroY},{x:367,y:zeroY}]))||linePoly([{x:238,y:zeroY},{x:367,y:zeroY}],l.box))return false;
 if(!left&&polyPoly(l.box,rectBox({x:373,y:zeroY-2},0,'FL0')))return false;
 return !other||(!polyPoly(l.box,other.box)&&!l.segments.some(s=>other.segments.some(t=>hit(s,t))||linePoly(s,other.box))&&!other.segments.some(s=>linePoly(s,l.box)));
}
function flLane(values:readonly [number,number],fy:(v:number)=>number,left:boolean,zeroY:number,kind:string):FlLabel[]|null{
 const entries=[{value:values[1],role:kind+'-top-fl-label'},{value:values[0],role:kind+'-bottom-fl-label'}].filter(v=>v.value!==0);
 if(entries.length===0)return [];
 const offsets=[0,3,-3,6,-6,9,-9,12,-12];
 const first=entries[0];const firsts=offsets.map(a=>flLabel(first.role,first.value,fy(first.value),left,a)).filter(v=>safeFl(v,left,zeroY));
 if(entries.length===1)return firsts.length?[firsts[0]]:null;
 const second=entries[1];
 // Ordered labels on the same side. Keep top value label above bottom label,
 // with enough vertical gap, preserving exact anchoring at the interval end.
 for(const f of firsts)for(const offset of offsets){const t=flLabel(second.role,second.value,fy(second.value),left,offset);
  if(f.label.y+6<=t.label.y&&safeFl(t,left,zeroY,f))return [f,t];
 }
 return null;
}
function emitFl(l:FlLabel){
 const s=l.segments.map((v,i)=>line(v,i===0?'fl-anchor-tick':'fl-label-leader')).join('');
 return `<g data-role="${l.role}" data-fl-mm="${n(l.value)}" data-paper-anchor-x="${n(l.anchor.x)}" data-paper-anchor-y="${n(l.anchor.y)}">`+s+txt(l.label,'FL '+mm(l.value),0,' data-role="fl-dimension-text"')+'</g>';
}
/** Two independent FL lanes; shared exact FL0 already drawn in original SVG.
 * No bar, zero line or interval label is moved, and no microscopic FL delta
 * is exaggerated. Fallback preserves every original table value. */
export function wallWorkFlDimensionOverlay(wall:readonly [number,number],fixed:readonly [number,number],fy:(v:number)=>number){
 const fallback='<g data-role="wall-fl-dimension-overlay" data-state="table-reference"><text x="220" y="61" font-size="3.2" fill="#596a73">FL寸法は下表参照</text></g>';
 if(![...wall,...fixed].every(Number.isFinite)||wall[1]<=wall[0]||fixed[1]<=fixed[0])return fallback;
 const zero=fy(0),a=flLane(wall,fy,true,zero,'wall'),b=flLane(fixed,fy,false,zero,'fixed');
 if(a===null||b===null)return fallback;
 return '<g data-role="wall-fl-dimension-overlay" data-state="dimensioned" data-zero-label="original-shared-FL0">'+[...a,...b].map(emitFl).join('')+'</g>';
}
