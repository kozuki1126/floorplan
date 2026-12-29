import {floorPointTicksFromPointer,type FloorPointTicks} from './floorPointPlacementIntentV1';
export type FloorPointScreenRectV1=Readonly<{left:number;top:number;width:number;height:number}>;
export type FloorPointViewV1=Readonly<{x:number;y:number;scale:number}>;
type Bounds=Readonly<{l:number;t:number;r:number;b:number}>;
const MIN_TARGET=44;
function bounds(rect:FloorPointScreenRectV1|null):Bounds|null{
 if(!rect||![rect.left,rect.top,rect.width,rect.height].every(Number.isFinite)||rect.width<=0||rect.height<=0)return null;
 const r=rect.left+rect.width,b=rect.top+rect.height;
 return Number.isFinite(r)&&Number.isFinite(b)&&r>rect.left&&b>rect.top?{l:rect.left,t:rect.top,r,b}:null;
}
function intersect(a:Bounds,b:Bounds):Bounds|null{
 const l=Math.max(a.l,b.l),t=Math.max(a.t,b.t),r=Math.min(a.r,b.r),bottom=Math.min(a.b,b.b);
 return r>l&&bottom>t?{l,t,r,b:bottom}:null;
}
const overlaps=(a:Bounds,b:Bounds)=>a.l<b.r&&b.l<a.r&&a.t<b.b&&b.t<a.b;
const area=(b:Bounds)=>(b.r-b.l)*(b.b-b.t);
const finiteUnique=(ns:number[])=>[...new Set(ns)].sort((a,b)=>a-b);
/** Geometry-only conservative visible rectangle for three known pilot overlays.
 * No DOM access, fitting, placement, visualViewport fallback or physical inference. */
export function floorPointUncoveredRectV1(
 svg:FloorPointScreenRectV1|null,parent:FloorPointScreenRectV1|null,viewport:FloorPointScreenRectV1|null,
 occluders:readonly (FloorPointScreenRectV1|null)[]
):FloorPointScreenRectV1|null{
 const s=bounds(svg),p=bounds(parent),v=bounds(viewport);
 if(!s||!p||!v||occluders.length>3)return null;
 const sp=intersect(s,p),visible=sp&&intersect(sp,v);if(!visible)return null;
 const blocked:Bounds[]=[];
 for(const rect of occluders){const valid=bounds(rect);if(!valid)return null;const clip=intersect(valid,visible);if(clip)blocked.push(clip);}
 const xs=finiteUnique([visible.l,visible.r,...blocked.flatMap(x=>[x.l,x.r])]);
 const ys=finiteUnique([visible.t,visible.b,...blocked.flatMap(x=>[x.t,x.b])]);
 let best:Bounds|null=null;
 // All maximal empty aligned rectangles have edges on a boundary. Bounded
 // 8×8 edge candidates (3 blockers) and deterministic top-left preference.
 for(let li=0;li<xs.length;li++)for(let ri=li+1;ri<xs.length;ri++)for(let ti=0;ti<ys.length;ti++)for(let bi=ti+1;bi<ys.length;bi++){
  const a={l:xs[li]!,r:xs[ri]!,t:ys[ti]!,b:ys[bi]!};
  if(a.r-a.l<MIN_TARGET||a.b-a.t<MIN_TARGET||!Number.isFinite(area(a))||blocked.some(b=>overlaps(a,b)))continue;
  if(!best||area(a)>area(best)||(area(a)===area(best)&&(a.t<best.t||(a.t===best.t&&(a.l<best.l||(a.l===best.l&&a.r-a.l>best.r-best.l))))))best=a;
 }
 return best?{left:best.l,top:best.t,width:best.r-best.l,height:best.b-best.t}:null;
}
/** Select an actual visible center using the existing pointer quantizer. Post-snap
 * projection must remain strictly inside the same uncovered rect. No alternate search. */
export function floorPointCompactCenterV1(
 unavailable:boolean,svg:FloorPointScreenRectV1|null,parent:FloorPointScreenRectV1|null,viewport:FloorPointScreenRectV1|null,
 occluders:readonly(FloorPointScreenRectV1|null)[],view:FloorPointViewV1,gridStepM:number|null
):FloorPointTicks|null{
 if(unavailable||!svg||occluders.length!==3||![view.x,view.y,view.scale].every(Number.isFinite)||view.scale<=0)return null;
 const safe=floorPointUncoveredRectV1(svg,parent,viewport,occluders);if(!safe)return null;
 const x=safe.left+safe.width/2,y=safe.top+safe.height/2;
 const point=floorPointTicksFromPointer((x-svg.left-view.x)/view.scale,(y-svg.top-view.y)/view.scale,gridStepM);
 if(!point)return null;
 const px=svg.left+view.x+point.xDeciMm/10000*view.scale,py=svg.top+view.y+point.yDeciMm/10000*view.scale;
 return px>safe.left&&px<safe.left+safe.width&&py>safe.top&&py<safe.top+safe.height?point:null;
}
export function floorPointCompactDisclosureV1(open:boolean,dirty:boolean,composing:boolean){const required=dirty||composing;return{open:open||required,mayToggle:!required};}
