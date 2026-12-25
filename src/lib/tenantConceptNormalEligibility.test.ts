import {describe,it,expect} from 'vitest';
import {tenantConceptNormalEligibility} from './tenantConceptNormalEligibility';
// Verbatim selected normal renderer dataset fields from actual readback receipts.
// M25 actual receipt SHA256: a6c29bb47e7f3afe548c71cc92d190742bfb4d2392fb5d72ae31e9c8bdfe0589
// Previous MBK actual mixed receipt SHA256: 9eeb8cb6f92924d31f695d803a24e2590fb4ed628fb71e7d747eea329f3c93ad
const measured={
  "inline": {
    "qualityBuildStage": "failed",
    "candidateProgramValidation": "fail",
    "requestedQualityKey": "viewing:fast:work",
    "renderedQualityKey": "editing:fast:work",
    "renderingIntent": "viewing",
    "renderLod": "fast",
    "webglRendererClass": "software",
    "qualityFallback": "retained-previous-frame",
    "candidateProgramStabilizationFrameCount": "2",
    "candidateProgramStableFrameCount": "0",
    "candidateProgramStabilizationMs": "4136.9",
    "candidatePreparedProgramCount": "48",
    "candidateRenderedProgramCount": "53",
    "candidateProgramCountDelta": "5",
    "candidateProgramAuditHistory": "[{\"key\":\"editing:fast:work\",\"stage\":\"fast\",\"prepared\":19,\"rendered\":19,\"delta\":0,\"valid\":true,\"outcome\":\"checkpoint\",\"unexpected\":[]},{\"key\":\"editing:fast:work\",\"stage\":\"fast\",\"prepared\":19,\"rendered\":19,\"delta\":0,\"valid\":false,\"outcome\":\"settling-stable\",\"unexpected\":[]},{\"key\":\"editing:fast:work\",\"stage\":\"fast\",\"prepared\":19,\"rendered\":19,\"delta\":0,\"valid\":true,\"outcome\":\"pass\",\"unexpected\":[]},{\"key\":\"viewing:fast:work\",\"stage\":\"fast\",\"prepared\":48,\"rendered\":48,\"delta\":0,\"valid\":true,\"outcome\":\"checkpoint\",\"unexpected\":[]},{\"key\":\"viewing:fast:work\",\"stage\":\"fast\",\"prepared\":48,\"rendered\":53,\"delta\":5,\"valid\":false,\"outcome\":\"fail\",\"unexpected\":[{\"id\":48,\"name\":\"\"},{\"id\":49,\"name\":\"\"},{\"id\":50,\"name\":\"\"},{\"id\":51,\"name\":\"\"},{\"id\":52,\"name\":\"\"}]}]",
    "fastBuiltinRequestedCount": "0",
    "fastBuiltinReadyCount": "0",
    "fastBuiltinFailedCount": "0"
  },
  "inline-single-control": {
    "qualityBuildStage": "rendered",
    "candidateProgramValidation": "pass",
    "requestedQualityKey": "viewing:fast:work",
    "renderedQualityKey": "viewing:fast:work",
    "renderingIntent": "viewing",
    "renderLod": "fast",
    "webglRendererClass": "software",
    "qualityFallback": "software-webgl-fast",
    "candidateProgramStabilizationFrameCount": "4",
    "candidateProgramStableFrameCount": "2",
    "candidateProgramStabilizationMs": "2796.9",
    "candidatePreparedProgramCount": "35",
    "candidateRenderedProgramCount": "35",
    "candidateProgramCountDelta": "0",
    "candidateProgramAuditHistory": "[{\"key\":\"editing:fast:work\",\"stage\":\"fast\",\"prepared\":11,\"rendered\":11,\"delta\":0,\"valid\":true,\"outcome\":\"checkpoint\",\"unexpected\":[]},{\"key\":\"editing:fast:work\",\"stage\":\"fast\",\"prepared\":11,\"rendered\":11,\"delta\":0,\"valid\":false,\"outcome\":\"settling-stable\",\"unexpected\":[]},{\"key\":\"editing:fast:work\",\"stage\":\"fast\",\"prepared\":11,\"rendered\":11,\"delta\":0,\"valid\":true,\"outcome\":\"pass\",\"unexpected\":[]},{\"key\":\"viewing:fast:work\",\"stage\":\"fast\",\"prepared\":30,\"rendered\":30,\"delta\":0,\"valid\":true,\"outcome\":\"checkpoint\",\"unexpected\":[]},{\"key\":\"viewing:fast:work\",\"stage\":\"fast\",\"prepared\":30,\"rendered\":35,\"delta\":5,\"valid\":false,\"outcome\":\"settling-growth\",\"unexpected\":[{\"id\":30,\"name\":\"\"},{\"id\":31,\"name\":\"\"},{\"id\":32,\"name\":\"\"},{\"id\":33,\"name\":\"\"},{\"id\":34,\"name\":\"\"}]},{\"key\":\"viewing:fast:work\",\"stage\":\"fast\",\"prepared\":35,\"rendered\":35,\"delta\":0,\"valid\":false,\"outcome\":\"settling-stable\",\"unexpected\":[]},{\"key\":\"viewing:fast:work\",\"stage\":\"fast\",\"prepared\":35,\"rendered\":35,\"delta\":0,\"valid\":true,\"outcome\":\"pass\",\"unexpected\":[]}]",
    "fastBuiltinRequestedCount": "1",
    "fastBuiltinReadyCount": "1",
    "fastBuiltinFailedCount": "0",
    "fastBuiltinVariant": "authenticated-native-lambert",
    "fastBuiltinProofWebglError": "0",
    "fastBuiltinProofContextLost": "false"
  },
  "previous-mbk-mixed": {
    "qualityBuildStage": "rendered",
    "candidateProgramValidation": "pass",
    "requestedQualityKey": "viewing:fast:work",
    "renderedQualityKey": "viewing:fast:work",
    "renderingIntent": "viewing",
    "renderLod": "fast",
    "webglRendererClass": "software",
    "qualityFallback": "software-webgl-fast",
    "candidateProgramStabilizationFrameCount": "4",
    "candidateProgramStableFrameCount": "2",
    "candidateProgramStabilizationMs": "2274.2",
    "candidatePreparedProgramCount": "50",
    "candidateRenderedProgramCount": "50",
    "candidateProgramCountDelta": "0",
    "candidateProgramAuditHistory": "[{\"key\":\"editing:fast:work\",\"stage\":\"fast\",\"prepared\":20,\"rendered\":20,\"delta\":0,\"valid\":true,\"outcome\":\"checkpoint\",\"unexpected\":[]},{\"key\":\"editing:fast:work\",\"stage\":\"fast\",\"prepared\":20,\"rendered\":20,\"delta\":0,\"valid\":false,\"outcome\":\"settling-stable\",\"unexpected\":[]},{\"key\":\"editing:fast:work\",\"stage\":\"fast\",\"prepared\":20,\"rendered\":20,\"delta\":0,\"valid\":true,\"outcome\":\"pass\",\"unexpected\":[]},{\"key\":\"viewing:fast:work\",\"stage\":\"fast\",\"prepared\":45,\"rendered\":45,\"delta\":0,\"valid\":true,\"outcome\":\"checkpoint\",\"unexpected\":[]},{\"key\":\"viewing:fast:work\",\"stage\":\"fast\",\"prepared\":45,\"rendered\":50,\"delta\":5,\"valid\":false,\"outcome\":\"settling-growth\",\"unexpected\":[{\"id\":47,\"name\":\"\"},{\"id\":48,\"name\":\"\"},{\"id\":49,\"name\":\"\"},{\"id\":50,\"name\":\"\"},{\"id\":51,\"name\":\"\"}]},{\"key\":\"viewing:fast:work\",\"stage\":\"fast\",\"prepared\":50,\"rendered\":50,\"delta\":0,\"valid\":false,\"outcome\":\"settling-stable\",\"unexpected\":[]},{\"key\":\"viewing:fast:work\",\"stage\":\"fast\",\"prepared\":50,\"rendered\":50,\"delta\":0,\"valid\":true,\"outcome\":\"pass\",\"unexpected\":[]}]",
    "fastBuiltinRequestedCount": "12",
    "fastBuiltinReadyCount": "12",
    "fastBuiltinFailedCount": "0",
    "fastBuiltinBatchState": "committed",
    "fastBuiltinVariant": "authenticated-native-lambert",
    "fastBuiltinProofWebglError": "0",
    "fastBuiltinProofContextLost": "false",
    "fastBuiltinBatchProof": "{\"roots\":12,\"expectedMeshes\":62,\"observedMeshes\":62,\"expectedNativeDraws\":65,\"observedNativeDraws\":65,\"sceneCalls\":215,\"preGlError\":0,\"postGlError\":0,\"contextLost\":false,\"preMs\":39.399999998509884,\"renderMs\":63.899999998509884,\"postMs\":27.5}"
  }
} as const;
// Additional actual view-first empty control selected normal fields SHA256: e91cfd92434d13c2905435610b51a9c1bfaa0905b9b3b8098ed32f2055d0198b
const viewFirstEmpty={
  "candidatePreparedProgramCount": "19",
  "candidateProgramAuditHistory": "[{\"key\":\"viewing:fast:work\",\"stage\":\"fast\",\"prepared\":16,\"rendered\":16,\"delta\":0,\"valid\":true,\"outcome\":\"checkpoint\",\"unexpected\":[]},{\"key\":\"viewing:fast:work\",\"stage\":\"fast\",\"prepared\":16,\"rendered\":19,\"delta\":3,\"valid\":false,\"outcome\":\"settling-growth\",\"unexpected\":[{\"id\":16,\"name\":\"\"},{\"id\":17,\"name\":\"\"},{\"id\":18,\"name\":\"\"}]},{\"key\":\"viewing:fast:work\",\"stage\":\"fast\",\"prepared\":19,\"rendered\":19,\"delta\":0,\"valid\":false,\"outcome\":\"settling-stable\",\"unexpected\":[]},{\"key\":\"viewing:fast:work\",\"stage\":\"fast\",\"prepared\":19,\"rendered\":19,\"delta\":0,\"valid\":true,\"outcome\":\"pass\",\"unexpected\":[]}]",
  "candidateProgramCountDelta": "0",
  "candidateProgramStabilizationFrameCount": "4",
  "candidateProgramStabilizationMs": "1020.1",
  "candidateProgramStableFrameCount": "2",
  "candidateProgramValidation": "pass",
  "candidateRenderedProgramCount": "19",
  "fastBuiltinFailedCount": "0",
  "fastBuiltinReadyCount": "0",
  "fastBuiltinRequestedCount": "0",
  "qualityBuildStage": "rendered",
  "qualityFallback": "software-webgl-fast",
  "renderLod": "fast",
  "renderedQualityKey": "viewing:fast:work",
  "renderingIntent": "viewing",
  "requestedQualityKey": "viewing:fast:work",
  "webglRendererClass": "software"
} as const;
const key='viewing:fast:work';
const good=measured['inline-single-control'];
const mixed=measured.inline;
const batch=measured['previous-mbk-mixed'];
describe('M25 normal software eligibility only (dataset oracle; no GL/renderer mocked)',()=>{
 it('actual single 4 frames / 2 stable / 2796.9ms exact software fast normal proof is SOFTWARE_ONLY',()=>{
  expect(good.candidateProgramStabilizationMs).toBe('2796.9');
  expect(tenantConceptNormalEligibility(good,key)).toEqual({ok:true,scope:'SOFTWARE_ONLY',hardwareCertification:false});
 });
 it('actual viewing-first empty control 1020.1ms, no native imports, exact normal proof SOFTWARE_ONLY',()=>{
  expect(viewFirstEmpty.candidateProgramStabilizationMs).toBe('1020.1');expect(viewFirstEmpty.fastBuiltinRequestedCount).toBe('0');
  expect(tenantConceptNormalEligibility(viewFirstEmpty,key)).toEqual({ok:true,scope:'SOFTWARE_ONLY',hardwareCertification:false});
 });
 it('actual mixed 4136.9ms retained prior editing frame is HOLD, even invented pass/key flags cannot erase its time/program failure',()=>{
  expect(mixed.candidateProgramStabilizationMs).toBe('4136.9');
  expect(mixed.renderedQualityKey).toBe('editing:fast:work');
  expect(tenantConceptNormalEligibility(mixed,key)).toMatchObject({ok:false,reason:'normal-render-key-or-validation-hold'});
  const inconsistent={...mixed,qualityBuildStage:'rendered',candidateProgramValidation:'pass',renderedQualityKey:key,qualityFallback:'software-webgl-fast'};
  expect(tenantConceptNormalEligibility(inconsistent,key)).toMatchObject({ok:false,reason:'normal-bounded-program-proof-unconfirmed'});
 });
 it('the named software flag is not an admission by itself; other fallback and renderer classes are held',()=>{
  expect(tenantConceptNormalEligibility({qualityFallback:'software-webgl-fast'},key).ok).toBe(false);
  for(const qualityFallback of ['retained-previous-frame','baseline-program-stabilization','fast','fallback-software-webgl',''])expect(tenantConceptNormalEligibility({...good,qualityFallback},key)).toMatchObject({ok:false,reason:'nonadmitted-normal-fallback'});
  expect(tenantConceptNormalEligibility({...good,webglRendererClass:'hardware'},key)).toMatchObject({ok:false,reason:'nonadmitted-normal-fallback'});
  expect(tenantConceptNormalEligibility({...good,webglRendererClass:'unknown'},key)).toMatchObject({ok:false,reason:'renderer-class-unconfirmed'});
  expect(tenantConceptNormalEligibility({...good,renderLod:'detailed'},key).ok).toBe(false);
 });
 it('no-fallback strict proof can qualify, but undefined evidence cannot',()=>{
  const {qualityFallback:_,...without}=good;void _;
  expect(tenantConceptNormalEligibility(without,key)).toEqual({ok:true,scope:'SOFTWARE_ONLY',hardwareCertification:false});
  expect(tenantConceptNormalEligibility({...without,webglRendererClass:'hardware'},key)).toEqual({ok:true,scope:'WEBGL_ONLY',hardwareCertification:false});
  for(const name of ['candidateProgramValidation','candidateProgramStabilizationFrameCount','candidateProgramStableFrameCount','candidateProgramStabilizationMs','candidatePreparedProgramCount','candidateRenderedProgramCount','candidateProgramAuditHistory','fastBuiltinRequestedCount','fastBuiltinReadyCount','fastBuiltinFailedCount','fastBuiltinProofWebglError','fastBuiltinProofContextLost'] as const){
   expect(tenantConceptNormalEligibility({...without,[name]:undefined},key).ok).toBe(false);
  }
 });
 it('normal program budget boundaries not relaxed',()=>{
  expect(tenantConceptNormalEligibility({...good,candidateProgramStabilizationMs:'3000.0'},key).ok).toBe(true);
  for(const patch of [{candidateProgramStabilizationMs:'3000.1'},{candidateProgramStabilizationFrameCount:'7'},{candidateProgramStableFrameCount:'1'},{candidateProgramCountDelta:'1'},{candidateRenderedProgramCount:'36'},{candidateProgramAuditHistory:'[]'}])expect(tenantConceptNormalEligibility({...good,...patch},key).ok).toBe(false);
 });
 it('previous real 12/12 MBK committed batch proof accepted only with all counts and GL proof intact',()=>{
  expect(tenantConceptNormalEligibility(batch,key)).toEqual({ok:true,scope:'SOFTWARE_ONLY',hardwareCertification:false});
  const proof=JSON.parse(batch.fastBuiltinBatchProof);
  for(const patch of [{observedMeshes:proof.expectedMeshes-1},{observedNativeDraws:proof.expectedNativeDraws-1},{postGlError:1282},{contextLost:true},{roots:11}])expect(tenantConceptNormalEligibility({...batch,fastBuiltinBatchProof:JSON.stringify({...proof,...patch})},key).ok).toBe(false);
  expect(tenantConceptNormalEligibility({...batch,fastBuiltinBatchState:'rolled-back'},key).ok).toBe(false);
  expect(tenantConceptNormalEligibility({...batch,fastBuiltinReadyCount:'11'},key).ok).toBe(false);
 });
});
