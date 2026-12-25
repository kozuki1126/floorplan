import * as THREE from 'three';
import type {TenantConceptSceneCandidate} from './tenantConceptThreeScene';
import {tenantConceptNormalEligibility,type TenantConceptNormalEligibility} from './tenantConceptNormalEligibility';
// Type-only reference avoids a runtime cycle. Production caller passes the
// exact existing helpers in its own module, without duplicating their policy.
import type {
 candidateProgramPreparationAudit,candidateProgramStabilizationDecision,
 CANDIDATE_PROGRAM_STABILIZATION_MAX_FRAMES,CANDIDATE_PROGRAM_STABILIZATION_BUDGET_MS,
 compileExactCandidateScene,renderCandidateRollbackFrame,
} from '../components/ThreePreview';
export type TenantConceptProofPolicy={
 candidateProgramPreparationAudit:typeof candidateProgramPreparationAudit;
 candidateProgramStabilizationDecision:typeof candidateProgramStabilizationDecision;
 CANDIDATE_PROGRAM_STABILIZATION_MAX_FRAMES:typeof CANDIDATE_PROGRAM_STABILIZATION_MAX_FRAMES;
 CANDIDATE_PROGRAM_STABILIZATION_BUDGET_MS:typeof CANDIDATE_PROGRAM_STABILIZATION_BUDGET_MS;
 compileExactCandidateScene:typeof compileExactCandidateScene;
 renderCandidateRollbackFrame:typeof renderCandidateRollbackFrame;
};
export type TenantConceptNormalLease={
 scene:THREE.Scene;camera:THREE.Camera;qualityKey:string;
 /** Caller must guard normal scene generation/resources, pending frame/build,
  * native import/focus/drag/export/isolation/section-box, route mode and ownership. */
 normalCurrent:()=>boolean;conceptCurrent:()=>boolean;
 /** Explicit single-fixture mode only: additional identity proof, not a budget exception. */
 verifyBeforeResources?:()=>boolean;verifyDrawResources?:()=>boolean;verifyRollbackResources?:()=>boolean;
};
type Metrics={draws:number;triangles:number;lines:number;points:number;programIds:number[];textures:number;geometries:number;glError:number;contextLost:boolean;rendererClass:string;normalEligibility:TenantConceptNormalEligibility;actualRoleIds?:readonly string[]};
export type TenantConceptProofState={state:'checkpoint'|'settle'|'pass';frames:number;stableFrames:number;elapsedMs:number;metrics:Metrics;hardwareCertification:false}|{state:'hold';reason:string;rollback:'pass'|'failed'|'normal-lifecycle-required';hardwareCertification:false};
type RollbackFrameMetrics={draws:number;triangles:number;lines:number;textures:number;geometries:number;programIds:number[]};
export type TenantConceptRollbackAudit={before:RollbackFrameMetrics;after:RollbackFrameMetrics;glError:number;contextLost:boolean};
export type TenantConceptProofSession={
 /** Exactly one step per existing renderFrame callback. No secondary RAF/timer renderer. */
 step:()=>TenantConceptProofState;
 close:()=>{state:'closed';rollback:'pass'|'failed'|'normal-lifecycle-required';audit?:TenantConceptRollbackAudit};
};
type Prepared={ok:true;session:TenantConceptProofSession}|{ok:false;reason:string;hardwareCertification:false};

const strictBaseline=(renderer:THREE.WebGLRenderer,n:TenantConceptNormalLease)=>{
 const d=renderer.domElement.dataset,gl=renderer.getContext();
 return n.normalCurrent()&&n.conceptCurrent()&&(n.verifyBeforeResources?.()??true)&&tenantConceptNormalEligibility(d,n.qualityKey).ok
 &&renderer.domElement.getAttribute('aria-busy')!=='true'
 &&!gl.isContextLost()&&renderer.getRenderTarget()===null&&renderer.info.autoReset===true
 &&!renderer.xr.isPresenting&&renderer.domElement.width>0&&renderer.domElement.height>0;
};
const ids=(renderer:THREE.WebGLRenderer)=>renderer.info.programs?.map(p=>p.id).sort((a,b)=>a-b);
const sameIds=(a:readonly number[],b:readonly number[])=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const hardwareCertification=false as const;

/** Actual renderer only; this module is NOT called by current app or CPU tests.
 * Existing exact shader preparation + real draw/program/GL measurements.
 * Success never means hardware GPU, construction, operation or normal output proof.
 * This prototype uses the current main renderer; no new WebGLRenderer or render target.
 * Callers MUST block normal export/gestures/async swaps while a lease is active. */
export async function prepareTenantConceptThreeProof(
 renderer:THREE.WebGLRenderer,candidate:TenantConceptSceneCandidate,normal:TenantConceptNormalLease,policy:TenantConceptProofPolicy,
):Promise<Prepared>{
 const {candidateProgramPreparationAudit,candidateProgramStabilizationDecision,CANDIDATE_PROGRAM_STABILIZATION_MAX_FRAMES,CANDIDATE_PROGRAM_STABILIZATION_BUDGET_MS,compileExactCandidateScene,renderCandidateRollbackFrame}=policy;
 const reject=(reason:string):Prepared=>{candidate.dispose();return {ok:false,reason,hardwareCertification};};
 if(!(renderer instanceof THREE.WebGLRenderer)||normal.scene===candidate.scene||normal.camera===candidate.camera||candidate.expectedDraws<=0||candidate.expectedTriangles<=0)return reject('not-independent-real-renderer');
 // Optional explicit depth mode requires the complete declared role inventory.
 const roleIds=candidate.expectedRoleIds;
 if(roleIds&&(roleIds.length!==candidate.expectedDraws||new Set(roleIds).size!==roleIds.length||candidate.root.children.length!==roleIds.length||candidate.root.children.some(x=>!(x instanceof THREE.Mesh)||!roleIds.includes(String(x.userData.role)))))return reject('depth-role-inventory-hold');
 const admission=tenantConceptNormalEligibility(renderer.domElement.dataset,normal.qualityKey);
 if(!admission.ok||!strictBaseline(renderer,normal))return reject('normal-scene-not-strict-ready');
 const gl=renderer.getContext(),beforeError=gl.getError();
 if(beforeError!==gl.NO_ERROR)return reject('normal-gl-error-before-concept');
 const baselineTextures=renderer.info.memory.textures,baselineGeometries=renderer.info.memory.geometries,baselinePrograms=ids(renderer);
 if(!baselinePrograms||baselinePrograms.length===0)return reject('normal-programs-unmeasured');
 const baselineCounts={draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,lines:renderer.info.render.lines};
 if(baselineCounts.draws<=0||baselineCounts.triangles+baselineCounts.lines<=0)return reject('normal-baseline-frame-unmeasured');
 // Existing guarded compile polls isCurrent and rejects stale/context lost.
 // Bound compile separately; live proof still uses its unchanged 3s/6-frame gate.
 const compileStarted=performance.now();
 const compileCurrent=()=>strictBaseline(renderer,normal)&&performance.now()-compileStarted<=CANDIDATE_PROGRAM_STABILIZATION_BUDGET_MS;
 try{await compileExactCandidateScene(renderer,candidate.scene,candidate.camera,compileCurrent);}catch{return reject('exact-shader-compile-hold');}
 if(!compileCurrent()||gl.getError()!==gl.NO_ERROR||gl.isContextLost()||renderer.info.memory.textures!==baselineTextures)return reject('post-compile-proof-hold');
 let phase:'checkpoint'|'settle'|'pass'='checkpoint',frames=0,stableFrames=0,started=0,programIds:number[]|undefined;
 let rollbackAudit:TenantConceptRollbackAudit|undefined;
 let closed=false,hasDrawn=false,lastRollback:'pass'|'failed'|'normal-lifecycle-required'='normal-lifecycle-required';
 const restore=()=>{
  if(closed)return lastRollback;
  closed=true;candidate.dispose();
  // If an external normal generation changed, do not render stale/disposed
  // roots. The existing normal lifecycle owns recovery and readiness.
  if(!normal.normalCurrent()||gl.isContextLost()){lastRollback='normal-lifecycle-required';return lastRollback;}
  try{
   const pre=gl.getError();if(pre!==gl.NO_ERROR){lastRollback='failed';return lastRollback;}
   const result=renderCandidateRollbackFrame(renderer,normal.scene,normal.camera);
   rollbackAudit={before:{...baselineCounts,textures:baselineTextures,geometries:baselineGeometries,programIds:baselinePrograms},after:{draws:result.drawCalls,triangles:result.triangles,lines:result.lines,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,programIds:ids(renderer)??[]},glError:gl.getError(),contextLost:gl.isContextLost()};
   const {before,after}=rollbackAudit;
   lastRollback=rollbackAudit.glError===gl.NO_ERROR&&!rollbackAudit.contextLost&&after.draws===before.draws&&after.triangles===before.triangles&&after.lines===before.lines&&after.textures===before.textures&&after.geometries===before.geometries&&sameIds(after.programIds,before.programIds)&&(normal.verifyRollbackResources?.()??true)?'pass':'failed';
  }catch{lastRollback='failed';}
  return lastRollback;
 };
 const hold=(reason:string):TenantConceptProofState=>({state:'hold',reason,rollback:restore(),hardwareCertification});
 const step=():TenantConceptProofState=>{
  if(closed)return {state:'hold',reason:'concept-session-closed',rollback:lastRollback,hardwareCertification};
  const currentAdmission=tenantConceptNormalEligibility(renderer.domElement.dataset,normal.qualityKey);
  if(!currentAdmission.ok||currentAdmission.scope!==admission.scope||!strictBaseline(renderer,normal))return hold('normal-or-concept-generation-changed');
  const now=performance.now();
  if(frames===0)started=now;
  if(phase!=='pass'&&(frames>=CANDIDATE_PROGRAM_STABILIZATION_MAX_FRAMES||now-started>CANDIDATE_PROGRAM_STABILIZATION_BUDGET_MS))return hold('live-proof-budget');
  if(gl.getError()!==gl.NO_ERROR)return hold('pre-render-gl-error');
  const observedRoles:string[]=[];let roleMismatch=false;
  const roleHooks:{mesh:THREE.Mesh;prior:THREE.Object3D['onBeforeRender']}[]=[];
  if(roleIds)for(const item of candidate.root.children){
   if(!(item instanceof THREE.Mesh)){roleMismatch=true;break;}
   const prior=item.onBeforeRender;roleHooks.push({mesh:item,prior});
   item.onBeforeRender=(r,s,c,g,m)=>{if(r!==renderer||s!==candidate.scene||c!==candidate.camera||g!==item.geometry||m!==item.material||observedRoles.length>=roleIds.length)roleMismatch=true;else observedRoles.push(String(item.userData.role));};
  }
  try{renderer.render(candidate.scene,candidate.camera);hasDrawn=true;}catch{return hold('real-render-failed');}finally{for(const h of roleHooks)h.mesh.onBeforeRender=h.prior;}
  if(roleIds&&(roleMismatch||observedRoles.length!==roleIds.length||new Set(observedRoles).size!==roleIds.length||observedRoles.some(x=>!roleIds.includes(x))))return hold('depth-actual-role-submission-hold');
  if(normal.verifyDrawResources&&!normal.verifyDrawResources())return hold('fixture-existing-dfg-identity-hold');
  const currentIds=ids(renderer),error=gl.getError(),lost=gl.isContextLost();
  if(!hasDrawn||!currentIds||currentIds.length===0||lost||error!==gl.NO_ERROR)return hold('actual-gl-program-proof-hold');
  const m:Metrics={draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,lines:renderer.info.render.lines,points:renderer.info.render.points,programIds:currentIds,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,glError:error,contextLost:lost,rendererClass:renderer.domElement.dataset.webglRendererClass??'unknown',normalEligibility:admission.scope,...(roleIds?{actualRoleIds:[...observedRoles]}:{})};
  if(m.programIds.length<baselinePrograms.length||m.programIds.length-baselinePrograms.length>candidate.materialCount)return hold('actual-program-resource-budget-hold');
  if(m.draws!==candidate.expectedDraws||m.triangles!==candidate.expectedTriangles||m.lines!==0||m.points!==0||m.textures!==baselineTextures||m.geometries!==baselineGeometries+candidate.expectedDraws)return hold('real-draw-triangle-resource-budget-hold');
  if(!normal.normalCurrent()||!normal.conceptCurrent())return hold('generation-changed-during-render');
  frames++;const elapsedMs=performance.now()-started;
  if(phase!=='pass'&&(frames>CANDIDATE_PROGRAM_STABILIZATION_MAX_FRAMES||elapsedMs>CANDIDATE_PROGRAM_STABILIZATION_BUDGET_MS))return hold('live-proof-budget');
  if(!programIds){programIds=currentIds;phase='checkpoint';return {state:phase,frames,stableFrames,elapsedMs,metrics:m,hardwareCertification};}
  const audit=candidateProgramPreparationAudit(programIds.length,currentIds.length);
  if(audit.delta===0&&!sameIds(programIds,currentIds))return hold('program-identity-replaced-without-count-change');
  if(phase==='pass'){
   if(!audit.valid)return hold('committed-concept-program-changed');
   return {state:'pass',frames,stableFrames,elapsedMs,metrics:m,hardwareCertification};
  }
  const decision=candidateProgramStabilizationDecision(audit,stableFrames,frames,elapsedMs);
  stableFrames=decision.nextStableFrames;
  if(decision.action==='fail')return hold('existing-program-stabilization-gate');
  if(audit.delta!==null&&audit.delta>0)programIds=currentIds;
  phase=decision.action==='pass'?'pass':'settle';
  return {state:phase,frames,stableFrames,elapsedMs,metrics:m,hardwareCertification};
 };
 return {ok:true,session:{step,close:()=>({state:'closed',rollback:restore(),...(rollbackAudit?{audit:rollbackAudit}:{})})}};
}
