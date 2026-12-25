/** Standalone source-backed WebGL candidate only. No App mount/store/ordinary scene. */
import * as THREE from 'three';
import {deriveTenantFrontageGeometry} from './src/lib/tenantFrontageGeometry';
import {buildTenantConceptThreeScene,type TenantConceptSceneCandidate} from './src/lib/tenantConceptThreeScene';
import {auditTenantCorridorSubmission} from './src/lib/tenantConceptCorridorVisibilityProofV2Isolated';
import {deriveTenantCorridorViewpoint} from './src/lib/tenantConceptCorridorViewpointV2';
import {candidateProgramPreparationAudit,candidateProgramStabilizationDecision,CANDIDATE_PROGRAM_STABILIZATION_MAX_FRAMES as MAX_FRAMES,CANDIDATE_PROGRAM_STABILIZATION_BUDGET_MS as BUDGET,compileExactCandidateScene,renderCandidateRollbackFrame} from './src/components/ThreePreview';
import {deriveTenantConceptInteriorPassage,type TenantInteriorPassageInput} from './src/lib/tenantConceptInteriorPassage';
const q=new URLSearchParams(location.search),caseName=q.get('case')??'m5-openfront-depth',width=Number(q.get('width')??960),height=Number(q.get('height')??540);const canvas=document.querySelector<HTMLCanvasElement>('#proof-canvas')!,notice=document.querySelector<HTMLElement>('#notice')!,button=document.querySelector<HTMLButtonElement>('#rollback')!;
const windowProof=window as typeof window&{__corridorProof?:unknown;__corridorPixels?:Record<string,string>};
const receipt:Record<string,unknown>={scope:'isolated authored open-front interior wall depth proof only; no app/hardware GPU/actual material/physical visibility or construction certification. Existing full-source/strict frame policy unchanged.',caseName,width,height,pass:false,threeRevision:THREE.REVISION,policy:{maxFrames:MAX_FRAMES,budgetMs:BUDGET},frames:[]};windowProof.__corridorProof=receipt;windowProof.__corridorPixels={};
const state=(s:string)=>{canvas.dataset.proofState=s;notice.textContent=s==='PASS'?'明示合成・内装壁3セル／負開口参考。実材質・歩行位置・視認性・施工未確認。':s==='HOLD'?'参考3D保留（未成立）：'+String(receipt.failure):s==='ROLLED-BACK'?'元の開口参考へ復帰。通常アプリ統合・実機認証なし。':'同一指定視点・内装壁奥行き独立検証中。';};
function assert(v:unknown,label:string):asserts v{if(!v)throw Error(label);}
const same=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const ids=(r:THREE.WebGLRenderer)=>r.info.programs?.map(p=>p.id).sort((a,b)=>a-b)??[];
const raf=()=>new Promise<void>(r=>requestAnimationFrame(()=>r()));
let renderer:THREE.WebGLRenderer|undefined,base:TenantConceptSceneCandidate|undefined,cand:TenantConceptSceneCandidate|undefined,restoreHook:(()=>void)|undefined;let closed=false;
type Submission={allocatedDraws:number;expectedSubmittedDraws:number;expectedSubmittedTriangles:number;expectedSubmittedRoles:readonly string[];};
async function main(){
 assert(caseName==='m5-openfront-depth'&&width===960&&height===540,'exact-viewport-case-required');
 const raw=await fetch('/m5-proof-input.json');assert(raw.ok,'source-fetch');const bytes=await raw.arrayBuffer();
 const sourceHash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))).map(n=>n.toString(16).padStart(2,'0')).join('');
 receipt.servedNumericInputSha256=sourceHash;assert(sourceHash==='659f1f3a018ff0e6e9c01dbb0e90c5e46b3e49433c992a3927f6739f46f886d4','served-source-byte-mismatch');
 const source=JSON.parse(new TextDecoder().decode(bytes))as {input:TenantInteriorPassageInput;manifest:unknown};
 const i=source.input,context=i.source.project.tenantContext,levels=i.source.levels,layouts=i.source.project.tenantFrontageLayouts,before=JSON.stringify(source),aspect=width/height;
 assert(i.source.project.id==='distinct-authored-open-front-interior'&&context?.id==='demo-tenant'&&i.frontEntranceId==='entry'&&i.edgeId==='e2','exact-independent-authored-source-required');
 const interior=deriveTenantConceptInteriorPassage(i);assert(interior.ok,'interior-source-HOLD');const im=interior.manifest;
 assert(JSON.stringify(im)===JSON.stringify(source.manifest),'interior-cpu-manifest-source-mismatch');
 assert(im.expectedDraws===3&&im.expectedTriangles===36&&im.materialCount===1&&im.textureCount===0&&im.wallThicknessMm===120&&im.wallLengthMm===6000&&im.wallHeightMm===2600&&im.aperture.widthMm===1400&&im.aperture.heightMm===2100&&im.aperture.mesh===null&&im.frontageReference.closedShutterAbsentInAuthoredConcept&&im.materialSource.baseColor==='#ded8c5','exact-wall-profile-mismatch');
 const master=deriveTenantFrontageGeometry(context,levels,layouts,[i.edgeId]);assert(master.ok,'facade-source-master-HOLD');
 const floorInput={context,levels,commonAreaId:'common'},intent={edgeId:i.edgeId,commonAreaId:'common',stationMm:2800,normalOffsetMm:3900};
 const view=deriveTenantCorridorViewpoint({...intent,context,levels,master:master.master,aspect,verticalFovDeg:60});assert(view.ok,'source-camera-HOLD');
 const ref=view.reference;assert(ref.camera.eyeM[0]===5.2&&Math.abs(ref.camera.eyeM[2]-15.9)<1e-9&&ref.camera.eyeFlMm===1600&&ref.camera.cameraAutoFit===false,'camera-datum-mismatch');
 function allocate(){
  const result=buildTenantConceptThreeScene(master.ok?master.master:undefined!,'front',aspect,floorInput,intent);assert(result.ok,'exact-base-allocation-HOLD');const candidate=result.candidate;
  candidate.camera.fov=ref.camera.verticalFovDeg;candidate.camera.updateProjectionMatrix();candidate.camera.updateMatrixWorld(true);
  const audit=auditTenantCorridorSubmission(candidate,master.ok?master.master:undefined!,ref);assert(audit.ok,audit.ok?'':'exact-base-manifest-HOLD:'+(!audit.ok?audit.reason:''));
  return {candidate,manifest:audit.manifest};
 }
 const A=allocate(),BB=allocate();base=A.candidate;cand=BB.candidate;receipt.baselineManifest=A.manifest;receipt.frozenFacadeFloorManifest=BB.manifest;receipt.camera=ref;receipt.interiorManifest=im;
 assert(JSON.stringify(A.manifest)===JSON.stringify(BB.manifest)&&JSON.stringify(base.lineage)===JSON.stringify(cand.lineage),'frozen-facade-floor-or-camera-diff');
 assert(A.manifest.allocatedDraws===4&&A.manifest.allocatedTriangles===10&&A.manifest.expectedSubmittedDraws===4&&A.manifest.expectedSubmittedTriangles===10,'exact-base-submission-mismatch');
 receipt.frozenFacadeFloorCameraExact=true;
 // The existing facade/floor proof above is unchanged and complete. A separate
 // interior-only allocation contract owns each additional source solid.
 const parent=cand.root,mat=new THREE.MeshBasicMaterial({color:im.materialSource.baseColor,side:THREE.FrontSide,transparent:false,opacity:1,depthTest:true,depthWrite:true,toneMapped:false});
 mat.name='M5_authored_wall_color_reference';const owned:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>[]=[];
 const originalDispose=cand.dispose;let disposed=false;
 cand.dispose=()=>{if(disposed)return;disposed=true;for(const m of owned){m.geometry.dispose();m.removeFromParent();}mat.dispose();originalDispose();};
 const planes=A.manifest.frustumPlanes,frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cand.camera.projectionMatrix,cand.camera.matrixWorldInverse),THREE.WebGLCoordinateSystem);
 const batches=[];
 for(const solid of im.solids){
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(solid.float32VerticesM.flat(),3));geo.setIndex([...solid.indices]);geo.computeBoundingBox();geo.computeBoundingSphere();
  const mesh=new THREE.Mesh(geo,mat);mesh.name='M5_'+solid.role;mesh.userData={role:solid.role,exportExcluded:true,tenantConceptOnly:true,sourceWallId:im.wallId,sourcePassageId:im.passageId};mesh.renderOrder=0;parent.add(mesh);owned.push(mesh);mesh.updateMatrixWorld(true);
  const pos=Array.from(geo.getAttribute('position').array),idx=Array.from(geo.getIndex()!.array);assert(same(pos,solid.float32VerticesM.flat())&&same(idx,solid.indices)&&idx.length===36&&mesh.frustumCulled&&mesh.material===mat&&mat.color.getHexString()==='ded8c5','interior-exact-material-or-geometry-HOLD');
  const vs=solid.float32VerticesM,center=[0,1,2].map(k=>(Math.min(...vs.map(v=>v[k]!))+Math.max(...vs.map(v=>v[k]!)))/2);
  const radius=Math.max(...vs.map(v=>Math.hypot(...v.map((q,k)=>q-center[k]!))));
  const distance=planes.map(p=>p[0]*center[0]!+p[1]*center[1]!+p[2]*center[2]!+p[3]);
  assert(geo.boundingSphere&&Math.abs(geo.boundingSphere.radius-radius)<1e-9&&Math.hypot(...geo.boundingSphere.center.toArray().map((v,k)=>v-center[k]!))<1e-9&&distance.every(v=>v+radius>1e-6)&&frustum.intersectsObject(mesh),'interior-ambiguous-or-outside-frustum-HOLD');
  batches.push({role:solid.role,sourceWallId:im.wallId,sourcePassageId:im.passageId,positions:pos,indices:idx,materialHex:mat.color.getHexString(),center,radius,planeDistances:distance,expectedSubmitted:true});
 }
 const Bcontract:Submission={allocatedDraws:BB.manifest.allocatedDraws+owned.length,expectedSubmittedDraws:BB.manifest.expectedSubmittedDraws+owned.length,expectedSubmittedTriangles:BB.manifest.expectedSubmittedTriangles+im.expectedTriangles,expectedSubmittedRoles:[...BB.manifest.expectedSubmittedRoles,...batches.map(b=>b.role)]};
 assert(Bcontract.allocatedDraws===7&&Bcontract.expectedSubmittedDraws===7&&Bcontract.expectedSubmittedTriangles===46&&parent.children.length===7,'augmentation-count-HOLD');receipt.interiorBatches=batches;receipt.Bcontract=Bcontract;receipt.allocatedRoleProofExact=true;

 renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});const rr=renderer,gl=rr.getContext();rr.setPixelRatio(1);rr.setSize(width,height,false);rr.info.autoReset=true;rr.outputColorSpace=THREE.SRGBColorSpace;assert(!gl.isContextLost()&&gl.getError()===gl.NO_ERROR&&rr.getRenderTarget()===null,'initial-gl');receipt.renderer={vendor:gl.getParameter(gl.VENDOR),renderer:gl.getParameter(gl.RENDERER),version:gl.getParameter(gl.VERSION),width:canvas.width,height:canvas.height,preserveDrawingBuffer:true};
 let generationCurrent=true;const stable=(_candidate:TenantConceptSceneCandidate)=>!closed&&generationCurrent&&!gl.isContextLost()&&canvas.width===width&&canvas.height===height&&rr.getRenderTarget()===null&&rr.info.autoReset;
 const measure=()=>({draws:rr.info.render.calls,triangles:rr.info.render.triangles,lines:rr.info.render.lines,points:rr.info.render.points,programs:ids(rr),textures:rr.info.memory.textures,geometries:rr.info.memory.geometries,glError:gl.getError(),contextLost:gl.isContextLost()});
 async function proof(which:string,x:TenantConceptSceneCandidate,draws:number,triangles:number,baselineGeo:number,baselineTextures:number,baselinePrograms:number[],m?:Submission){
  const hooks:string[]=[];const replacements: {mesh:THREE.Mesh;old:THREE.Object3D['onBeforeRender']}[]=[];let hookError=false;
  if(m)for(const mesh of x.root.children){assert(mesh instanceof THREE.Mesh,'hook-mesh-source');const old=mesh.onBeforeRender;replacements.push({mesh,old});mesh.onBeforeRender=(renderer,scene,camera,geometry,material)=>{if(renderer!==rr||scene!==x.scene||camera!==x.camera||geometry!==mesh.geometry||material!==mesh.material||hooks.length>=m.allocatedDraws){hookError=true;return;}hooks.push(String(mesh.userData.role));};}
  const cleanup=()=>{for(const z of replacements)z.mesh.onBeforeRender=z.old;};if(m)restoreHook=cleanup;
  try{const begin=performance.now(),current=()=>stable(x)&&performance.now()-begin<=BUDGET;await compileExactCandidateScene(rr,x.scene,x.camera,current);assert(current()&&gl.getError()===gl.NO_ERROR&&rr.info.memory.textures===baselineTextures,which+'-compile-HOLD');let previous:number[]|undefined,stableFrames=0,start=performance.now();
   for(let frame=1;frame<=MAX_FRAMES;frame++){
    await raf();assert(stable(x)&&performance.now()-start<=BUDGET,which+'-frame-time-HOLD');assert(gl.getError()===gl.NO_ERROR,which+'-pre-gl-error');hooks.length=0;hookError=false;rr.render(x.scene,x.camera);const got=measure();const elapsed=performance.now()-start;const countOk=got.draws===draws&&got.triangles===triangles&&got.lines===0&&got.points===0&&got.textures===baselineTextures&&got.geometries===baselineGeo+draws;const hookOk=!m||!hookError&&same([...hooks].sort(),[...m.expectedSubmittedRoles].sort())&&new Set(hooks).size===hooks.length;
    (receipt.frames as unknown[]).push({which,frame,elapsedMs:elapsed,expectedDraws:draws,expectedTriangles:triangles,hookRoles:[...hooks],hookOk,countOk,...got});assert(countOk&&hookOk&&got.glError===gl.NO_ERROR&&!got.contextLost&&got.programs.length>0&&got.programs.length>=baselinePrograms.length&&got.programs.length-baselinePrograms.length<=x.materialCount&&elapsed<=BUDGET,which+'-actual-submission-or-resource-HOLD');
    if(!previous){previous=got.programs;continue;}const audit=candidateProgramPreparationAudit(previous.length,got.programs.length);assert(audit.delta!==0||same(previous,got.programs),which+'-program-identity-HOLD');const decision=candidateProgramStabilizationDecision(audit,stableFrames,frame,elapsed);stableFrames=decision.nextStableFrames;assert(decision.action!=='fail',which+'-program-gate-HOLD');if(audit.delta!==null&&audit.delta>0)previous=got.programs;if(decision.action==='pass')return got;
   }throw Error(which+'-six-frame-bound-HOLD');
  }finally{cleanup();if(m)restoreHook=undefined;}
 }
 const A0=await proof('A0-openfront-no-inner-wall',base,A.manifest.expectedSubmittedDraws,A.manifest.expectedSubmittedTriangles,0,0,[],A.manifest);receipt.A0=A0;windowProof.__corridorPixels!.A0=canvas.toDataURL('image/png');
 const B=await proof('B-exact-interior-depth',cand,Bcontract.expectedSubmittedDraws,Bcontract.expectedSubmittedTriangles,A0.geometries,A0.textures,A0.programs,Bcontract);receipt.B=B;windowProof.__corridorPixels!.B=canvas.toDataURL('image/png');assert(JSON.stringify(source)===before,'source-mutated');assert(windowProof.__corridorPixels!.B!==windowProof.__corridorPixels!.A0,'interior-no-pixel-change');receipt.sourceInputExact=true;receipt.submissionPass=true;receipt.pass=false;receipt.result='PROVISIONAL_ISOLATED_CORRIDOR_SUBMISSION_ONLY';state('PASS');button.disabled=false;
 button.onclick=()=>{try{button.disabled=true;assert(base&&cand&&renderer,'missing-source-scene');const before=rr.info.memory.textures;cand.dispose();const original=renderCandidateRollbackFrame(rr,base.scene,base.camera);const after=measure();windowProof.__corridorPixels!.A1=canvas.toDataURL('image/png');receipt.A1={...after,rollbackCounts:original,pixelsExact:windowProof.__corridorPixels!.A1===windowProof.__corridorPixels!.A0};assert(after.draws===A0.draws&&after.triangles===A0.triangles&&after.lines===A0.lines&&after.points===A0.points&&after.textures===A0.textures&&after.textures===before&&after.geometries===A0.geometries&&same(after.programs,A0.programs)&&after.glError===gl.NO_ERROR&&!after.contextLost&&windowProof.__corridorPixels!.A1===windowProof.__corridorPixels!.A0,'isolated-rollback-HOLD');receipt.rollback='PASS_ISOLATED_EXACT';receipt.result='PASS_ISOLATED_CORRIDOR_SUBMISSION_AND_ROLLBACK_ONLY';receipt.pass=true;state('ROLLED-BACK');}catch(e){receipt.pass=false;receipt.failure=String(e);state('HOLD');}};
 addEventListener('pagehide',()=>{closed=true;generationCurrent=false;restoreHook?.();cand?.dispose();base?.dispose();rr.dispose();},{once:true});
}
state('PREPARING');main().catch(e=>{receipt.failure=String(e);receipt.pass=false;restoreHook?.();cand?.dispose();base?.dispose();renderer?.dispose();state('HOLD');});
