import type {TenantFrontageConceptComponent,TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
/** CPU SVG perspective reference only: no GL, material lighting, depth buffer,
 * physical corridor camera, normal model export, collision or runtime admission. */
export type TenantFrontageProjectionView='front'|'oblique-left'|'oblique-right';
type Vec3=readonly [number,number,number];
type Point2=readonly [number,number];
type Face=readonly [Point2,Point2,Point2,Point2];
type ProjectedComponent={component:TenantFrontageConceptComponent;points:Face;meanDepthM:number};
type ProjectedEdge={edgeId:string;framePoints:Face;bottomLine:readonly [Point2,Point2];elements:readonly ProjectedComponent[]};
export type TenantFrontageProjectionResult={ok:true;view:TenantFrontageProjectionView;edges:readonly ProjectedEdge[];eyeM:Vec3;targetM:Vec3;maxScreenExtentPx:readonly [number,number,number,number];widthPx:number;heightPx:number}
 |{ok:false;reason:'empty-reference'|'combined-common-side-unresolved'|'projected-edge-overlap'|'projection-precision-hold'};
const W=960,H=500,MARGIN=42,FOV=45;
const v=(x:number,y:number,z:number):Vec3=>[x,y,z];
const add=(a:Vec3,b:Vec3):Vec3=>v(a[0]+b[0],a[1]+b[1],a[2]+b[2]);
const sub=(a:Vec3,b:Vec3):Vec3=>v(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const mul=(a:Vec3,k:number):Vec3=>v(a[0]*k,a[1]*k,a[2]*k);
const dot=(a:Vec3,b:Vec3)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:Vec3,b:Vec3):Vec3=>v(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]);
const norm=(a:Vec3):Vec3|null=>{const n=Math.hypot(...a);return Number.isFinite(n)&&n>1e-10?mul(a,1/n):null;};
const rotateY=(a:Vec3,t:number):Vec3=>v(a[0]*Math.cos(t)+a[2]*Math.sin(t),a[1],-a[0]*Math.sin(t)+a[2]*Math.cos(t));
const rank=(c:TenantFrontageConceptComponent)=>c.depthClass==='base-panel'?0:c.depthClass==='negative-area'?1:2;
const quadOverlap=(a:Face,b:Face):boolean=>{
 // Conservative convex SAT; touching is allowed but positive projected overlap
 // across different authored planes is HOLD, not painter's-depth speculation.
 for(const face of [a,b])for(let i=0;i<4;i++){
  const p=face[i]!,q=face[(i+1)%4]!,dx=q[0]-p[0],dy=q[1]-p[1],len=Math.hypot(dx,dy);
  if(len<1e-10)continue;const axis=[-dy/len,dx/len];
  const proj=(r:Face)=>r.map(t=>t[0]*axis[0]!+t[1]*axis[1]!);
  const x=proj(a),y=proj(b);if(Math.min(Math.max(...x),Math.max(...y))-Math.max(Math.min(...x),Math.min(...y))<=1e-6)return false;
 }
 return true;
};
export function projectTenantFrontageConcept(master:TenantFrontageGeometryMaster,view:TenantFrontageProjectionView):TenantFrontageProjectionResult{
 const edges=master.edges;
 if(!edges.length||!edges.some(e=>e.components.length))return {ok:false,reason:'empty-reference'};
 const edgeFrames=edges.map(e=>{
  const f=e.frame,y=f.levelElevationM;
  // The outline refers only to authored occupied-height extent, not to an
  // unknown or inferred ceiling. No frame fill, no exterior shell.
  const h=Math.max(0,...e.components.map(c=>c.rect.topFlMm))/1000;
  const quad=[v(f.start.x,y,f.start.y),v(f.end.x,y,f.end.y),v(f.end.x,y+h,f.end.y),v(f.start.x,y+h,f.start.y)] as const;
  return {edge:e,quad,n:v(f.outwardNormal.x,0,f.outwardNormal.y)};
 });
 // A two-edge request cannot silently omit a selected empty edge.
 if(edgeFrames.some(f=>!f.edge.components.length))return {ok:false,reason:'empty-reference'};
 const all=edgeFrames.flatMap(f=>[...f.quad,...f.edge.components.flatMap(c=>c.worldCornersM)]);
 const axisMin=(k:number)=>Math.min(...all.map(p=>p[k]!)),axisMax=(k:number)=>Math.max(...all.map(p=>p[k]!));
 const target=v(...([0,1,2].map(k=>(axisMin(k)+axisMax(k))/2)as [number,number,number]));
 const radius=Math.max(...all.map(p=>Math.hypot(...sub(p,target))),.05);
 let away=norm(edgeFrames.reduce((a,f)=>add(a,f.n),v(0,0,0)));
 if(!away)return {ok:false,reason:'combined-common-side-unresolved'};
 if(view!=='front')away=rotateY(away,(view==='oblique-left'?-25:25)*Math.PI/180);
 const d=norm(add(away,v(0,view==='front'?0:.16,0)));
 if(!d||edgeFrames.some(f=>dot(d,f.n)<=.05))return {ok:false,reason:'combined-common-side-unresolved'};
 const forward=mul(d,-1),right=norm(cross(forward,v(0,1,0))),up=right&&norm(cross(right,forward));
 if(!right||!up)return {ok:false,reason:'projection-precision-hold'};
 const focal=H/2/Math.tan(FOV*Math.PI/360);
 let distance=Math.max(.2,radius*1.5);
 // Bound iterations; no arbitrary fit success. Keep common-side of every selected plane.
 for(let attempt=0;attempt<40;attempt++,distance*=1.22){
  const eye=add(target,mul(d,distance));
  if(edgeFrames.some(f=>dot(sub(eye,f.quad[0]),f.n)<=.001))continue;
  const project=(p:Vec3):{xy:Point2;z:number}|null=>{
   const q=sub(p,eye),z=dot(q,forward);
   if(!Number.isFinite(z)||z<=.01)return null;
   const xy=[W/2+dot(q,right)*focal/z,H/2-dot(q,up)*focal/z] as const;
   return xy.every(Number.isFinite)?{xy,z}:null;
  };
  const ext=all.map(project);if(ext.some(p=>!p))continue;
  const xs=ext.map(p=>p!.xy[0]),ys=ext.map(p=>p!.xy[1]),bounds=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)] as const;
  if(bounds[0]<MARGIN||bounds[1]<MARGIN||bounds[2]>W-MARGIN||bounds[3]>H-MARGIN)continue;
  const face=(q:readonly Vec3[]):Face=>q.map(p=>project(p)!.xy)as unknown as Face;
  const projected=edgeFrames.map(f=>({edgeId:f.edge.edgeId,framePoints:face(f.quad),bottomLine:face(f.quad).slice(0,2)as unknown as [Point2,Point2],
   elements:f.edge.components.map(component=>({component,points:face(component.worldCornersM),meanDepthM:component.worldCornersM.reduce((sum,p)=>sum+project(p)!.z,0)/4})).sort((a,b)=>rank(a.component)-rank(b.component))}));
  if(projected.length===2&&quadOverlap(projected[0]!.framePoints,projected[1]!.framePoints))return {ok:false,reason:'projected-edge-overlap'};
  return {ok:true,view,edges:projected,eyeM:eye,targetM:target,maxScreenExtentPx:bounds,widthPx:W,heightPx:H};
 }
 return {ok:false,reason:'projection-precision-hold'};
}
