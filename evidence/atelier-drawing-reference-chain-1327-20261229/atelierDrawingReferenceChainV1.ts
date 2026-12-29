import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';
import {buildPlanSvg} from './planSvg';
import {buildAtelierSchedulePanelReferenceV2} from './atelierSchedulePanelReferenceV2';
import {buildAtelierZone7RailReferenceV1} from './atelierZone7RailReferenceV1';
import {buildAtelierP01NearbyTagReferenceV1} from './atelierP01NearbyTagReferenceV1';
import {buildAtelierJapaneseLabelReferenceV1} from './atelierJapaneseLabelReferenceV1';

/** Private, dormant reference-only chain. This module has no App/UI import,
 * download, filesystem, mutation, persistence, or normal-export registration.
 * In a later reviewed wiring stage, Vite may inject the build define below.
 */
export const ATELIER_DRAWING_REFERENCE_CHAIN_FLAG_V1='VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE';
const CONFLICTING_FLAGS=[
 'VITE_FLOOR_POINT_PLACEMENT_PILOT',
 'VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE',
 'VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE',
 'VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE',
 'VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE',
] as const;
export function resolveAtelierDrawingReferenceChainBuildV1(env:Readonly<Record<string,string|undefined>>):boolean{
 const enabled=env[ATELIER_DRAWING_REFERENCE_CHAIN_FLAG_V1]==='1';
 if(enabled&&CONFLICTING_FLAGS.some(k=>env[k]==='1'))throw Error('Private ATELIER drawing reference cannot be combined with another private UI pilot.');
 return enabled;
}
// No Vite define exists in this source-only candidate. Undefined fails closed.
// Do not tie enablement to document, URL, user storage or a runtime toggle.
declare const __FLOORPLAN_PRIVATE_ATELIER_DRAWING_CHAIN_V1__:boolean|undefined;
export const ATELIER_DRAWING_REFERENCE_CHAIN_ENABLED_V1=typeof __FLOORPLAN_PRIVATE_ATELIER_DRAWING_CHAIN_V1__!=='undefined'&&__FLOORPLAN_PRIVATE_ATELIER_DRAWING_CHAIN_V1__===true;

const PROJECT='fiction-atelier-facility-reference-v1',LEVEL='level_ground';
const CASES=[
 {kind:'baseline13',canonical:'e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4',ordinary:'0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42',panel:'83d5158e6d3548fc90a8c9a6f4a8123fc1fff7d6974a97b9e1b4ce7be0db9212',zone7:'efb0201dfd4797a36252cba765cb12e81a652cd9e7a094d0f7140584633f8eef',p01:'cc88ee38f639fc1f1798b05644c6cefa9bc9763c55dd86b743c7ca940a7e8ba0',japanese:'3640ec989e3d82aa79739a3edc831e9009d3186091c91bd30609796cb5cacb15'},
 {kind:'alternate19',canonical:'b795da1d57931a9f42e73af5c2269717369b68c035d663d8372d731fb924e87d',ordinary:'6e08152d646db5d6b184a8ec411ebae32bb7a1c2af08b8ce9c3819616ebfcb9a',panel:'daa11650386f83be0fc093a07e4a0bfc1a93c38b3e0857bd84f3097bc6578c9a',zone7:'1ce1bac3a345a6d7cd920c4da138cfa02f3c77f28dfbc559cc4553d89e5b8cc4',p01:'c3f6519cdd5099ff7f9fb04070752c06c60aa453eadd72db135e2f5d42ab6469',japanese:'9544cdbfabd8c8acb53b452b2de9501005c65b5ffef72b9f47ac11b48680936b'},
] as const;
type StageEdits=ReadonlyArray<readonly[string,string]>;
const sameCapture=(a:ReturnType<typeof captureCanonicalDocument>,b:ReturnType<typeof captureCanonicalDocument>)=>a!==null&&b!==null&&a.canonicalText===b.canonicalText&&a.ownShapeText===b.ownShapeText;
const fail=(issue:string)=>({ok:false as const,issue,publicExport:false as const,physicalAdmission:false as const,jisCertification:false as const});
function inverseExact(svg:string,edits:StageEdits,expected:string):boolean{
 let s=svg;
 for(const [a,b]of [...edits].reverse()){
  const i=s.indexOf(b);if(i<0||i!==s.lastIndexOf(b))return false;
  s=s.replace(b,()=>a);
 }
 return s===expected;
}

/** Pure coordinator: the source is a caller-provided native v4 snapshot, never
 * a free-form SVG/canonical string or an intermediate saved reference.
 * A future App boundary must also hold/re-check its live owner/history epoch,
 * because a replaced React state object cannot be detected by this pure module.
 */
export async function buildAtelierDrawingReferenceChainV1(nativeSnapshot:FloorplanDocument,levelId:string,privateEnabled:boolean=ATELIER_DRAWING_REFERENCE_CHAIN_ENABLED_V1){
 if(privateEnabled!==true)return fail('private-disabled');
 try{
  if(levelId!==LEVEL||nativeSnapshot?.app!=='floorplan'||nativeSnapshot.version!==4||nativeSnapshot.project?.id!==PROJECT||!nativeSnapshot.levels.some(l=>l.id===LEVEL))return fail('native-project-level-not-admitted');
  const before=captureCanonicalDocument(nativeSnapshot);
  if(!before)return fail('native-snapshot-unavailable');
  const clone=structuredClone(nativeSnapshot);
  const clonedCapture=captureCanonicalDocument(clone);
  if(!sameCapture(before,clonedCapture))return fail('native-snapshot-clone-mismatch');
  const canonical=walkthroughSourceCanonicalV1(clone);
  if(!canonical)return fail('native-canonical-unavailable');
  const canonicalSha=await recoverySha(canonical);
  const known=CASES.find(c=>c.canonical===canonicalSha);
  if(!known)return fail('native-canonical-not-pinned');
  // No caller options: default ordinary source profile, explicit exact level.
  const ordinary=buildPlanSvg(clone,{levelId:LEVEL});
  if(await recoverySha(ordinary)!==known.ordinary)return fail('ordinary-source-not-pinned');
  if(!sameCapture(clonedCapture,captureCanonicalDocument(clone)))return fail('source-render-mutated-clone');
  const panel=await buildAtelierSchedulePanelReferenceV2(ordinary,canonical);
  if(!panel.ok||panel.case!==known.kind||panel.outputSHA256!==known.panel||panel.publicExport||panel.physicalAdmission||panel.jisCertification||!inverseExact(panel.svg,panel.edits,ordinary))return fail('schedule-panel-hold');
  const zone7=await buildAtelierZone7RailReferenceV1(panel.svg,canonical);
  if(!zone7.ok||zone7.case!==known.kind||zone7.outputSHA256!==known.zone7||zone7.publicExport||zone7.physicalAdmission||zone7.jisCertification||!inverseExact(zone7.svg,zone7.edits,panel.svg))return fail('zone7-reference-hold');
  const p01=await buildAtelierP01NearbyTagReferenceV1(zone7.svg,canonical);
  if(!p01.ok||p01.case!==known.kind||p01.outputSHA256!==known.p01||p01.publicExport||p01.physicalAdmission||p01.jisCertification||!inverseExact(p01.svg,p01.edits,zone7.svg))return fail('p01-nearby-reference-hold');
  const japanese=await buildAtelierJapaneseLabelReferenceV1(p01.svg,canonical);
  if(!japanese.ok||japanese.case!==known.kind||japanese.outputSHA256!==known.japanese||japanese.publicExport||japanese.physicalAdmission||japanese.jisCertification||!inverseExact(japanese.svg,japanese.edits,p01.svg))return fail('japanese-label-reference-hold');
  if(!sameCapture(clonedCapture,captureCanonicalDocument(clone))||walkthroughSourceCanonicalV1(clone)!==canonical)return fail('source-chain-mutated-clone');
  // Reject asynchronous mutation of the caller object, not an unrelated App state update.
  if(!sameCapture(before,captureCanonicalDocument(nativeSnapshot)))return fail('native-snapshot-changed');
  if(await recoverySha(japanese.svg)!==known.japanese)return fail('final-reference-sha-mismatch');
  if(!sameCapture(before,captureCanonicalDocument(nativeSnapshot)))return fail('native-snapshot-changed');
  // Return only the final SVG. No intermediate SVG/edit arrays/canonical snapshot,
  // ordinary download formats, or model/price data leave the coordinator.
  return {ok:true as const,terminal:'ATELIER_PRIVATE_DRAWING_CHAIN_REFERENCE_ONLY' as const,svg:japanese.svg,filename:'ATELIER-FP-01-private-japanese-reference.svg',mimeType:'image/svg+xml' as const,case:known.kind,sourceCanonicalSHA256:known.canonical,sourceOrdinarySHA256:known.ordinary,outputSHA256:known.japanese,stageSHA256:{schedulePanel:known.panel,zone7:known.zone7,p01Nearby:known.p01,japanese:known.japanese},nativeSnapshotUnchanged:true as const,clonedSnapshotUnchanged:true as const,allStageInversesExact:true as const,ordinaryExportsUntouched:true as const,privateReferenceOnly:true as const,wholeVisualReviewRequired:true as const,wholeDrawingSetComplete:false as const,publicExport:false as const,physicalAdmission:false as const,jisCertification:false as const};
 }catch{return fail('private-drawing-chain-hold')}
}
