/** Pure world-XZ UV witnesses, independent of renderer, geometry indices and material registry. */
export interface FloorWorldPointV1 {x:number;z:number}
export interface FloorUvV1 {u:number;v:number}
export interface FloorUvVertexV1 {point:FloorWorldPointV1;uv:FloorUvV1}
export type FloorUvTriangleV1=readonly [FloorUvVertexV1,FloorUvVertexV1,FloorUvVertexV1];
export interface FloorAffineUvV1 {kind:'legacy-base-uv';u:readonly [number,number,number];v:readonly [number,number,number]}
export interface FloorTextureTransformV1 {scale:FloorUvV1;offset?:FloorUvV1;rotationRad?:number}
const finite=(...v:number[])=>v.every(Number.isFinite);
const close=(a:FloorUvV1,b:FloorUvV1,tol:number)=>Math.abs(a.u-b.u)<=tol&&Math.abs(a.v-b.v)<=tol;
const validTriangle=(t:FloorUvTriangleV1)=>t.length===3&&t.every(v=>finite(v.point.x,v.point.z,v.uv.u,v.uv.v));
const det=(t:FloorUvTriangleV1)=>{
  const [a,b,c]=t.map(v=>v.point);
  return (b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z);
};
export function evaluateLegacyFloorUvV1(map:FloorAffineUvV1,p:FloorWorldPointV1):FloorUvV1|null{
  if(!finite(p.x,p.z,...map.u,...map.v))return null;
  const uv={u:map.u[0]*p.x+map.u[1]*p.z+map.u[2],v:map.v[0]*p.x+map.v[1]*p.z+map.v[2]};
  return finite(uv.u,uv.v)?uv:null;
}
/** Fit a single affine UV field from a nondegenerate old top triangle, verify every old vertex. */
export function deriveLegacyFloorUvV1(triangles:readonly FloorUvTriangleV1[],tolerance=1e-7):FloorAffineUvV1|null{
  if(triangles.length===0||!Number.isFinite(tolerance)||tolerance<0||tolerance>1e-5||triangles.some(t=>!validTriangle(t)||!Number.isFinite(det(t))||Math.abs(det(t))<=1e-12))return null;
  const basis=triangles.reduce((best,t)=>Math.abs(det(t))>Math.abs(det(best))?t:best,triangles[0]);
  const [a,b,c]=basis,D=det(basis);
  const dx1=b.point.x-a.point.x,dz1=b.point.z-a.point.z,dx2=c.point.x-a.point.x,dz2=c.point.z-a.point.z;
  const fit=(key:keyof FloorUvV1):[number,number,number]=>{
    const dt1=b.uv[key]-a.uv[key],dt2=c.uv[key]-a.uv[key];
    const x=(dt1*dz2-dt2*dz1)/D,z=(dx1*dt2-dx2*dt1)/D;
    return [x,z,a.uv[key]-x*a.point.x-z*a.point.z];
  };
  const map:FloorAffineUvV1={kind:'legacy-base-uv',u:fit('u'),v:fit('v')};
  for(const t of triangles)for(const v of t){const actual=evaluateLegacyFloorUvV1(map,v.point);if(!actual||!close(actual,v.uv,tolerance))return null;}
  return map;
}
/** Actual old-triangle interpolation at a world point, independent of triangulation/vertex order.
 * Reject multiple interior hits and inconsistent UV on a shared edge; boundary agreement is allowed.
 */
export function interpolateFloorUvAtWorldPointV1(triangles:readonly FloorUvTriangleV1[],point:FloorWorldPointV1):FloorUvV1|null{
  if(!finite(point.x,point.z))return null;
  const hits:Array<{uv:FloorUvV1;interior:boolean}>=[];
  for(const t of triangles){
    if(!validTriangle(t))return null;
    const [a,b,c]=t,d=det(t);if(!Number.isFinite(d)||Math.abs(d)<=1e-12)return null;
    const px=point.x-a.point.x,pz=point.z-a.point.z,dx1=b.point.x-a.point.x,dz1=b.point.z-a.point.z,dx2=c.point.x-a.point.x,dz2=c.point.z-a.point.z;
    const w1=(px*dz2-dx2*pz)/d,w2=(dx1*pz-px*dz1)/d,w0=1-w1-w2;
    const ws=[w0,w1,w2];if(!ws.every(Number.isFinite))return null;
    if(Math.min(...ws)<-1e-9||Math.max(...ws)>1+1e-9)continue;
    const uv={u:w0*a.uv.u+w1*b.uv.u+w2*c.uv.u,v:w0*a.uv.v+w1*b.uv.v+w2*c.uv.v};
    if(!finite(uv.u,uv.v))return null;
    hits.push({uv,interior:Math.min(...ws)>1e-9});
  }
  if(!hits.length||hits.filter(h=>h.interior).length>1||hits.some(h=>!close(h.uv,hits[0].uv,1e-7)))return null;
  return hits[0].uv;
}
/** Unwrapped KHR_texture_transform effective coordinates: offset + rotation * scale * UV. */
export function effectiveFloorTextureUvV1(uv:FloorUvV1,t:FloorTextureTransformV1):FloorUvV1|null{
  const offset=t.offset??{u:0,v:0},r=t.rotationRad??0;
  if(!finite(uv.u,uv.v,t.scale.u,t.scale.v,offset.u,offset.v,r))return null;
  const x=uv.u*t.scale.u,y=uv.v*t.scale.v,c=Math.cos(r),s=Math.sin(r);
  const result={u:offset.u+c*x-s*y,v:offset.v+s*x+c*y};
  return finite(result.u,result.v)?result:null;
}
/** Independent new material effective world UV; fixed explicit anchor, +X/-Z.
 * Already effective coordinates: do not apply repeat transform a second time.
 */
export function authoredFloorWorldUvV1(point:FloorWorldPointV1,anchor:FloorWorldPointV1,repeatM:number):({kind:'effective-world-uv'}&FloorUvV1)|null{
  if(!finite(point.x,point.z,anchor.x,anchor.z,repeatM)||repeatM<=0)return null;
  const u=(point.x-anchor.x)/repeatM,v=-(point.z-anchor.z)/repeatM;
  return finite(u,v)?{kind:'effective-world-uv',u,v}:null;
}
