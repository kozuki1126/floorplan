/** Normal scene admission only for the M2.5 independent concept lease.
 * This is not a renderer proof, and never a hardware GPU certification.
 * The existing normal and concept live program gates remain unchanged. */
export type TenantConceptNormalEligibility='SOFTWARE_ONLY'|'WEBGL_ONLY';
type Dataset=Readonly<Record<string,string|undefined>>;
type Result={ok:true;scope:TenantConceptNormalEligibility;hardwareCertification:false}|{ok:false;reason:string;hardwareCertification:false};
const fail=(reason:string):Result=>({ok:false,reason,hardwareCertification:false});
const num=(v:string|undefined)=>typeof v==='string'&&v.length>0&&v.trim()===v&&/^\d+(?:\.\d+)?$/.test(v)&&Number.isFinite(Number(v))?Number(v):null;
const integer=(v:string|undefined)=>{const n=num(v);return n!==null&&Number.isSafeInteger(n)?n:null;};
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
const parse=(v:string|undefined):unknown=>{if(!v)return null;try{return JSON.parse(v);}catch{return null;}};
const positiveInt=(v:unknown):v is number=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0;
/** The software-webgl-fast flag is set by normal policy's software LOD selection
 * before the later exact fast candidate runs. It is not itself a pass. Allow it
 * only with measured completed normal proof and native batch/readiness evidence.
 * All other fallback flags fail closed; absent metrics are not inferred. */
export function tenantConceptNormalEligibility(d:Dataset,qualityKey:string):Result{
 if(d.qualityBuildStage!=='rendered'||d.candidateProgramValidation!=='pass'||d.requestedQualityKey!==qualityKey||d.renderedQualityKey!==qualityKey||d.renderingIntent!=='viewing')return fail('normal-render-key-or-validation-hold');
 const lod=d.renderLod;
 if((lod!=='fast'&&lod!=='detailed')||!qualityKey.startsWith('viewing:'+lod+':')||qualityKey.length<=('viewing:'+lod+':').length)return fail('normal-render-lod-hold');
 const software=d.webglRendererClass==='software';
 if(!software&&d.webglRendererClass!=='hardware')return fail('renderer-class-unconfirmed');
 if(software&&lod!=='fast')return fail('software-nonfast-hold');
 if(d.qualityFallback!==undefined&&!(d.qualityFallback==='software-webgl-fast'&&software&&lod==='fast'))return fail('nonadmitted-normal-fallback');
 // Read back actual bounded normal proof telemetry, not a timer override.
 const frames=integer(d.candidateProgramStabilizationFrameCount),stable=integer(d.candidateProgramStableFrameCount),elapsed=num(d.candidateProgramStabilizationMs);
 const prepared=integer(d.candidatePreparedProgramCount),rendered=integer(d.candidateRenderedProgramCount);
 if(frames===null||frames<3||frames>6||stable===null||stable<2||stable>frames-1||elapsed===null||elapsed>3000||prepared===null||prepared<=0||rendered!==prepared||d.candidateProgramCountDelta!=='0')return fail('normal-bounded-program-proof-unconfirmed');
 const history=parse(d.candidateProgramAuditHistory);
 if(!Array.isArray(history)||history.length===0)return fail('normal-program-history-unconfirmed');
 const last=history[history.length-1];
 if(!obj(last)||last.key!==qualityKey||last.outcome!=='pass'||last.valid!==true||last.delta!==0||last.prepared!==prepared||last.rendered!==rendered)return fail('normal-program-history-unconfirmed');
 const requested=integer(d.fastBuiltinRequestedCount),ready=integer(d.fastBuiltinReadyCount),failed=integer(d.fastBuiltinFailedCount);
 if(requested===null||ready!==requested||failed!==0)return fail('normal-native-readiness-unconfirmed');
 if(d.fastBuiltinBatchState!==undefined&&d.fastBuiltinBatchState!=='committed')return fail('normal-native-batch-unconfirmed');
 if(requested>0){
  if(d.fastBuiltinVariant!=='authenticated-native-lambert'||d.fastBuiltinProofWebglError!=='0'||d.fastBuiltinProofContextLost!=='false')return fail('normal-native-draw-proof-unconfirmed');
  if(d.fastBuiltinBatchState==='committed'){
   const proof=parse(d.fastBuiltinBatchProof);
   if(!obj(proof)||proof.roots!==requested||!positiveInt(proof.expectedMeshes)||proof.observedMeshes!==proof.expectedMeshes||!positiveInt(proof.expectedNativeDraws)||proof.observedNativeDraws!==proof.expectedNativeDraws||!positiveInt(proof.sceneCalls)||proof.sceneCalls<proof.expectedNativeDraws||proof.preGlError!==0||proof.postGlError!==0||proof.contextLost!==false)return fail('normal-native-batch-proof-unconfirmed');
  }
 }else if(d.fastBuiltinBatchState!==undefined)return fail('normal-native-batch-unexpected');
 return {ok:true,scope:software?'SOFTWARE_ONLY':'WEBGL_ONLY',hardwareCertification:false};
}
