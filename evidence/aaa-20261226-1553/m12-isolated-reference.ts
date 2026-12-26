import {deriveTenantFrontageGeometry} from './tenantFrontageGeometry';
import {deriveTenantDepthEntranceRevealAdmission,type TenantEntranceRevealChoice} from './tenantDepthEntranceRevealAdmission';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import type {TenantDepthAuthoredCeilingSource} from './tenantDepthAuthoredCeilingAdmission';
import {normalizeProjectFootprintV4,resolveFootprintSetV4} from './projectFootprintV4';
import {createFacadeEdgeId} from './facadeDesign';
import {planRegisteredShellOwnership,shellOwnershipSnapshot,type ExistingShellCell,type ShellOwnershipChoice} from './registeredShellOwnershipPlan';

/** QA-only, isolated nonpersistent artifact. Explicitly not ordinary facade or normal GLB.
 * Exact A/B archival source hashes + old actual GLB raw bounds witness below.
 * Source grid in 0.1mm ticks. No runtime/app/export hook, no hidden old shell. */
export const REGISTERED_WALL_REFERENCE_SCOPE='isolated-registered-wall-and-old-upper-reference-v1';
export const OLD_NORMAL_GLB_SHA='e73f782fdcabeb478797eaa0cdcbdbb1cf493f6420964830854ccf913ff162c0';
export const RAW_OLD_DOMAIN_EVIDENCE_BLOB='efc2a8fa20362c744b68705cdad07c07a1f4e3d4';
export const REFERENCE_ARCHIVE_SHA={t120:'347232a39a343e1e0feeab950f7d9f220791842031def90ac97c6fbe6b385ecc',t300:'460422920e35b429bdb538c7524774405d407833d6c32fb13afc39b46df6ec03'} as const;
export const OLD_ACTUAL_SHELL_CELLS:readonly ExistingShellCell[]=[{"id":"node-76-Wall_Front_Right","rect":[0,800,0,5200],"thicknessTicks":1600},{"id":"node-77-Wall_Front_Right_Cell_1","rect":[0,800,5200,28200],"thicknessTicks":1600},{"id":"node-78-Wall_Front_Right_Cell_2","rect":[0,800,28200,35000],"thicknessTicks":1600},{"id":"node-79-Wall_Front_Right_Cell_3","rect":[800,9190,0,5200],"thicknessTicks":1600},{"id":"node-80-Wall_Front_Right_Cell_4","rect":[800,9190,28200,35000],"thicknessTicks":1600},{"id":"node-81-Wall_Front_Right_Cell_5","rect":[9190,10800,0,5200],"thicknessTicks":1600},{"id":"node-82-Wall_Front_Right_Cell_6","rect":[9190,10800,5200,28200],"thicknessTicks":1600},{"id":"node-83-Wall_Front_Right_Cell_7","rect":[9190,10800,28200,35000],"thicknessTicks":1600},{"id":"node-84-Wall_Front_Right_Cell_8","rect":[10800,19190,0,5200],"thicknessTicks":1600},{"id":"node-85-Wall_Front_Right_Cell_9","rect":[10800,19190,28200,35000],"thicknessTicks":1600},{"id":"node-86-Wall_Front_Right_Cell_10","rect":[19190,20000,0,5200],"thicknessTicks":1600},{"id":"node-87-Wall_Front_Right_Cell_11","rect":[19190,20000,5200,28200],"thicknessTicks":1600},{"id":"node-88-Wall_Front_Right_Cell_12","rect":[19190,20000,28200,35000],"thicknessTicks":1600},{"id":"node-90-Wall_Front_Left","rect":[36000,37170,0,5200],"thicknessTicks":1600},{"id":"node-91-Wall_Front_Left_Cell_1","rect":[36000,37170,5200,28200],"thicknessTicks":1600},{"id":"node-92-Wall_Front_Left_Cell_2","rect":[36000,37170,28200,35000],"thicknessTicks":1600},{"id":"node-93-Wall_Front_Left_Cell_3","rect":[37170,49480,0,5200],"thicknessTicks":1600},{"id":"node-94-Wall_Front_Left_Cell_4","rect":[37170,49480,28200,35000],"thicknessTicks":1600},{"id":"node-95-Wall_Front_Left_Cell_5","rect":[49480,51840,0,5200],"thicknessTicks":1600},{"id":"node-96-Wall_Front_Left_Cell_6","rect":[49480,51840,5200,28200],"thicknessTicks":1600},{"id":"node-97-Wall_Front_Left_Cell_7","rect":[49480,51840,28200,35000],"thicknessTicks":1600},{"id":"node-98-Wall_Front_Left_Cell_8","rect":[51840,64150,0,5200],"thicknessTicks":1600},{"id":"node-99-Wall_Front_Left_Cell_9","rect":[51840,64150,28200,35000],"thicknessTicks":1600},{"id":"node-100-Wall_Front_Left_Cell_10","rect":[64150,66510,0,5200],"thicknessTicks":1600},{"id":"node-101-Wall_Front_Left_Cell_11","rect":[64150,66510,5200,28200],"thicknessTicks":1600},{"id":"node-102-Wall_Front_Left_Cell_12","rect":[64150,66510,28200,35000],"thicknessTicks":1600},{"id":"node-103-Wall_Front_Left_Cell_13","rect":[66510,78820,0,5200],"thicknessTicks":1600},{"id":"node-104-Wall_Front_Left_Cell_14","rect":[66510,78820,28200,35000],"thicknessTicks":1600},{"id":"node-105-Wall_Front_Left_Cell_15","rect":[78820,80000,0,5200],"thicknessTicks":1600},{"id":"node-106-Wall_Front_Left_Cell_16","rect":[78820,80000,5200,28200],"thicknessTicks":1600},{"id":"node-107-Wall_Front_Left_Cell_17","rect":[78820,80000,28200,35000],"thicknessTicks":1600},{"id":"node-153-Shell_Opening_lintel_front-passage-authored","rect":[20000,36000,21000,35000],"thicknessTicks":1600}] as const;
export type IsolatedWallReferenceRequest={variant:keyof typeof REFERENCE_ARCHIVE_SHA;edgeId:string;wallId:string;openingId:string;entranceId:string;upperPolicy:'actual-old-upper-clipped-reference'};
type Rect=readonly [number,number,number,number];
type V=readonly [number,number,number];
type Role='registered-wall-design-reference'|'old-upper-shell-reference';
type Cell={id:string;role:Role;rect:Rect;normal:readonly [number,number];wallId?:string;openingId?:string;oldCellId?:string;materialColor:string};
type Face={id:string;role:Role;cellId:string;localTicks:readonly V[];worldVerticesM:readonly V[]};
const hold=(reason:string)=>({ok:false as const,reason});
const area=(r:Rect)=>Math.max(0,r[1]-r[0])*Math.max(0,r[3]-r[2]);
const intersect=(a:Rect,b:Rect):Rect=>[Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.min(a[3],b[3])];
const qmm=(v:number)=>{if(!Number.isFinite(v)||Math.abs(v*10-Math.round(v*10))>1e-6)throw Error('grid');return Math.round(v*10);};
const rect=(s:readonly number[],f:readonly number[]):Rect=>[qmm(s[0]!),qmm(s[1]!),qmm(f[0]!),qmm(f[1]!)];
const unique=(xs:number[])=>[...new Set(xs)].sort((a,b)=>a-b);
const digest=async(text:string)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text))),v=>v.toString(16).padStart(2,'0')).join('');
const det=(a:V,b:V,c:V)=>a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]);

/** No generated-shell conflict waiver: existing owner planner must HOLD on actual old domain.
 * A/B source-only M11 admission (its fixed validation view fields are not a camera/render claim).
 * Separate reference geometry excludes normal facade/context deliberately. */
export async function planIsolatedRegisteredWallReference(documentText:string,request:IsolatedWallReferenceRequest|null){
 if(!request||documentText.length>100000||!Object.hasOwn(REFERENCE_ARCHIVE_SHA,request.variant)||request.edgeId!=='e2'||request.wallId!=='front-wall-authored'||request.openingId!=='front-passage-authored'||request.entranceId!=='entry'||request.upperPolicy!=='actual-old-upper-clipped-reference')return hold('explicit-reference-selection');
 try{
  const sha=await digest(documentText);
  if(sha!==REFERENCE_ARCHIVE_SHA[request.variant])return hold('exact-archive-source');
  const source=JSON.parse(documentText) as TenantDepthAuthoredCeilingSource&Parameters<typeof planRegisteredShellOwnership>[0];
  const ctx=source.project.tenantContext;
  const master=deriveTenantFrontageGeometry(ctx,source.levels,source.project.tenantFrontageLayouts,[request.edgeId]);
  if(!master.ok||master.master.edges.length!==1||!ctx)return hold('frontage-master');
  const selection:TenantDepthConceptSelection={commonAreaId:'common',frontEntranceId:request.entranceId,wallId:'interior-wall',passageId:'passage',stationMm:2800,normalOffsetMm:3900,verticalFovDeg:60};
  const choice:TenantEntranceRevealChoice={frontWallId:request.wallId,frontOpeningId:request.openingId,ceilingId:'authored-ceiling'};
  const proof=deriveTenantDepthEntranceRevealAdmission(source,master.master,selection,16/9,choice);
  if(!proof.ok)return hold(proof.reason);
  const m=proof.manifest,frame=master.master.edges[0]!.frame;
  const th=request.variant==='t120'?1200:3000,H=qmm(m.wallHeightMm),datum=qmm(m.levelDatumMm),refH=qmm(frame.levelHeightM*1000);
  if(qmm(m.wallThicknessMm)!==th||H!==26000||datum!==12345||refH!==35000||m.frontWallId!==request.wallId||m.frontOpeningId!==request.openingId||m.solids.length!==3||m.aperture.mesh!==null||frame.start.x!==8||frame.start.y!==12||frame.tangent.x!==-1||frame.tangent.y!==0||frame.outwardNormal.x!==0||frame.outwardNormal.y!==1)return hold('reference-canonical');
  const fp=normalizeProjectFootprintV4(source.project);if(!fp.ok)return hold('old-footprint');
  const set=resolveFootprintSetV4(fp.model,m.levelId),region=set.regions[0]!,ring=region.outer;
  const edges=ring.points.flatMap((a,i)=>{const b=ring.points[(i+1)%ring.points.length]!;return a.y===12&&b.y===12?[{a,b}]:[]});
  if(edges.length!==1)return hold('old-edge');
  const boundaryEdgeId=createFacadeEdgeId(m.levelId,region.id,ring.id,edges[0]!.a,edges[0]!.b);
  if(boundaryEdgeId!=='facade-edge-110v8i41ggtt6x')return hold('old-edge-identity');
  const ownershipChoice:ShellOwnershipChoice={projectId:source.project.id,tenantId:ctx.id,levelId:m.levelId,edgeId:request.edgeId,startVertexId:frame.startVertexId,endVertexId:frame.endVertexId,layoutId:m.layoutId,wallId:m.frontWallId,openingId:m.frontOpeningId,entranceId:request.entranceId,materialId:m.materialSource.id,footprintSetId:set.id,regionId:region.id,ringId:ring.id,boundaryEdgeId,upperPolicy:'retain-existing-generated-reference',snapshot:shellOwnershipSnapshot(source,OLD_ACTUAL_SHELL_CELLS)};
  const oldPlan=planRegisteredShellOwnership(source,OLD_ACTUAL_SHELL_CELLS,ownershipChoice);
  if(oldPlan.state!=='hold'||oldPlan.reason!=='old-shell-conflict')return hold('ordinary-owner-conflict-must-remain-hold');
  const aperture:Rect=[qmm(m.aperture.stationStartMm),qmm(m.aperture.stationEndMm),0,qmm(m.aperture.heightMm)];
  if(JSON.stringify(aperture)!==JSON.stringify([20000,36000,0,21000]))return hold('aperture');
  const sourceCells:Cell[]=m.solids.map(s=>({id:s.role,role:'registered-wall-design-reference',rect:rect(s.stationRangeMm,s.flRangeMm),normal:[-th/2,th/2],wallId:m.frontWallId,openingId:m.frontOpeningId,materialColor:m.materialSource.baseColor}));
  const upper:Rect=[18000,38000,H,refH],upperCells:Cell[]=OLD_ACTUAL_SHELL_CELLS.flatMap(c=>{const r=intersect(c.rect,upper);return area(r)>0?[{id:'upper:'+c.id,role:'old-upper-shell-reference' as const,rect:r,normal:[-800,800] as const,oldCellId:c.id,materialColor:'#8196a3'}]:[]});
  if(upperCells.length!==7||upperCells.reduce((n,c)=>n+area(c.rect),0)!==175556000)return hold('actual-old-upper-domain');
  const cells=[...sourceCells,...upperCells];
  if(cells.some((c,i)=>area(c.rect)<=0||area(intersect(c.rect,aperture))>0||cells.slice(i+1).some(d=>area(intersect(c.rect,d.rect))>0))||new Set(cells.map(c=>c.id)).size!==cells.length)return hold('partition');
  const sourceVolume=sourceCells.reduce((n,c)=>n+area(c.rect)*(c.normal[1]-c.normal[0]),0);
  if(sourceVolume!==Math.round(m.netVolumeM3*1e12)||sourceVolume!==(th===1200?220800000000:552000000000))return hold('source-volume');
  const bounds=cells.map(c=>[...c.rect,...c.normal]),axis=[0,1,2].map(i=>unique(bounds.flatMap(b=>[b[2*i]!,b[2*i+1]!])));
  const dims=axis.map(v=>v.length-1);
  if(dims.reduce((n,x)=>n*x,1)>4096)return hold('grid-budget');
  const occupancy=new Map<string,Cell>();
  const key=(i:number[])=>i.join(',');
  for(let i=0;i<dims[0]!;i++)for(let j=0;j<dims[1]!;j++)for(let k=0;k<dims[2]!;k++){
   const index=[i,j,k],mid=index.map((x,d)=>(axis[d]![x]!+axis[d]![x+1]!)/2);
   const owners=cells.filter(c=>{const b=[...c.rect,...c.normal];return mid.every((v,d)=>v>b[2*d]!&&v<b[2*d+1]!)});
   if(owners.length>1)return hold('grid-overlap');
   if(owners[0])occupancy.set(key(index),owners[0]);
  }
  const world=(p:V):V=>[8-p[0]/10000,(datum+p[1])/10000,12+p[2]/10000];
  const faces:Face[]=[];const faceKeys=new Set<string>(),edgeCounts=new Map<string,number>();let localSigned6=0;
  for(const [id,c] of occupancy){
   const ix=id.split(',').map(Number);
   for(let d=0;d<3;d++)for(const sign of [-1,1]){
    const n=[...ix];n[d]=n[d]!+sign;if(occupancy.has(key(n)))continue;
    const u=(d+1)%3,v=(d+2)%3;
    const vertices:V[]=[[0,0],[1,0],[1,1],[0,1]].map(([x,y])=>{const p=[0,0,0];p[d]=axis[d]![ix[d]!+(sign>0?1:0)]!;p[u]=axis[u]![ix[u]!+x!]!;p[v]=axis[v]![ix[v]!+y!]!;return p as unknown as V});
    if(sign<0)vertices.reverse();
    const fkey=vertices.map(v=>v.join(',')).sort().join('|');if(faceKeys.has(fkey))return hold('duplicate-face');faceKeys.add(fkey);
    for(let p=0;p<4;p++){const e=[vertices[p]!.join(','),vertices[(p+1)%4]!.join(',')].sort().join('|');edgeCounts.set(e,(edgeCounts.get(e)??0)+1)}
    localSigned6+=det(vertices[0]!,vertices[1]!,vertices[2]!)+det(vertices[0]!,vertices[2]!,vertices[3]!);
    // World frame reverses orientation (station increases toward world -X), reverse winding after transform.
    const w=vertices.map(world).reverse();
    faces.push({id:'face:'+id+':'+d+':'+sign,role:c.role,cellId:c.id,localTicks:vertices,worldVerticesM:w});
   }
  }
  const upperVolume=upperCells.reduce((n,c)=>n+area(c.rect)*1600,0);
  if(upperVolume!==280889600000||localSigned6!==6*(sourceVolume+upperVolume)||[...edgeCounts.values()].some(n=>n!==2)||faces.length>512||faces.some(f=>f.worldVerticesM.some(v=>Math.hypot(...v.map(x=>x-Math.fround(x)))*1000>.1)))return hold('boundary-proof');
  return {ok:true as const,manifest:{scope:REGISTERED_WALL_REFERENCE_SCOPE,sourceArchiveSha:sha,oldNormalGlbSha:OLD_NORMAL_GLB_SHA,oldRawDomainEvidenceBlob:RAW_OLD_DOMAIN_EVIDENCE_BLOB,normalOwnerState:'old-shell-conflict HOLD',normalFacadeUnchanged:true,edgeId:request.edgeId,boundaryEdgeId,levelId:m.levelId,wallId:m.frontWallId,openingId:m.frontOpeningId,datumTicks:datum,sourceThicknessTicks:th,sourceHeightTicks:H,referenceHeightTicks:refH,aperture,cells,faces,sourceVolumeTicks3:sourceVolume,upperVolumeTicks3:upperVolume,missingUpperAreaTicks2:4444000,actualOldJambCoverageMm2:[272480,347360],actualOldFacadeAabbConcerns:{t120:0,t300:38,scope:'AABB candidate overlap only'},expectedTriangles:faces.length*2,expectedRoleDraws:2,omitted:['normal-facade','normal-shell-context','interior-wall','ceiling','furniture','building-floor','door-assembly'],unverified:['whole-facade','landlord-authority','passage-clearance','structural-load','construction','JIS','material-optics','native-GPU']}};
 }catch{return hold('reference-error');}
}
