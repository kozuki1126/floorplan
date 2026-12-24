/**
 * Pure selected-view admission contract. No renderer, controls, DOM or camera mutations.
 * A current view can be inspected only after three distinct consecutive rendered poses
 * settle and the measured selected envelope is fully contained with the safe NDC margin.
 * An explicit fit is a different operation: this helper never silently refits.
 */
export const SELECTED_VIEW_SAFE_NDC = 0.92;
export const SELECTED_VIEW_SETTLE_FRAMES = 3;
const POSE_EPSILON = 1e-9;
type Vec3 = readonly [number, number, number];
type Quat = readonly [number, number, number, number];
export type CameraViewContext = Readonly<{
  cameraGeneration: number;
  cameraId: string;
  selectionId: string;
  levelId: string;
  qualityKey: string;
  boundsKey: string;
  viewportWidth: number;
  viewportHeight: number;
  pixelRatio: number;
}>;
export type CameraViewPose = Readonly<{
  position: Vec3;
  quaternion: Quat;
  target: Vec3;
  up: Vec3;
  // Projection matrix includes fov/zoom/aspect, near/far, frustum and lens offset.
  projectionMatrix: readonly number[];
}>;
export type CameraViewFrame = Readonly<{
  renderSerial: number;
  context: CameraViewContext;
  pose: CameraViewPose;
  // Selected envelope, not bounds of the entire store/floor.
  projectedExtents: readonly [minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number];
  gestureActive: boolean;
}>;
export type CameraViewToken = Readonly<{
  frameSerial: number;
  context: CameraViewContext;
  pose: CameraViewPose;
}>;
type Rejection = 'missing-frame'|'invalid-frame'|'wrong-selection'|'gesture-active'|'unsafe-current-view'|'not-settled'|'context-changed'|'pose-changed';
export type CameraViewDecision =
  | Readonly<{kind:'reject';reason:Rejection}>
  | Readonly<{kind:'preserve';token:CameraViewToken}>
  | Readonly<{kind:'explicit-fit-current-angle';direction:Vec3}>;
const seqEqual=(a:readonly number[],b:readonly number[],eps=POSE_EPSILON)=>a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<=eps);
const vecFinite=(v:readonly number[],length:number)=>v.length===length&&v.every(Number.isFinite);
const nonEmpty=(s:string)=>typeof s==='string'&&s.length>0;
function validFrame(f:CameraViewFrame):boolean {
  const c=f.context,p=f.pose,e=f.projectedExtents;
  return Number.isSafeInteger(f.renderSerial)&&f.renderSerial>=0&&Number.isSafeInteger(c.cameraGeneration)&&c.cameraGeneration>=0
    &&[c.cameraId,c.selectionId,c.levelId,c.qualityKey,c.boundsKey].every(nonEmpty)
    &&[c.viewportWidth,c.viewportHeight].every(n=>Number.isSafeInteger(n)&&n>0)
    &&Number.isFinite(c.pixelRatio)&&c.pixelRatio>0
    &&vecFinite(p.position,3)&&vecFinite(p.target,3)&&vecFinite(p.up,3)&&vecFinite(p.quaternion,4)&&vecFinite(p.projectionMatrix,16)
    &&Math.abs(Math.hypot(...p.quaternion)-1)<=1e-6&&Math.hypot(...p.up)>0
    &&vecFinite(e,6)&&e[0]<=e[1]&&e[2]<=e[3]&&e[4]<=e[5];
}
export function isSafeSelectedNdc(extents:readonly number[]):boolean {
  return vecFinite(extents,6)&&extents[0]<=extents[1]&&extents[2]<=extents[3]&&extents[4]<=extents[5]
    &&extents[0]>=-SELECTED_VIEW_SAFE_NDC&&extents[1]<=SELECTED_VIEW_SAFE_NDC
    &&extents[2]>=-SELECTED_VIEW_SAFE_NDC&&extents[3]<=SELECTED_VIEW_SAFE_NDC
    &&extents[4]>=-1.001&&extents[5]<=1.001;
}
function sameContext(a:CameraViewContext,b:CameraViewContext):boolean {
  return a.cameraGeneration===b.cameraGeneration&&a.cameraId===b.cameraId&&a.selectionId===b.selectionId&&a.levelId===b.levelId
    &&a.qualityKey===b.qualityKey&&a.boundsKey===b.boundsKey&&a.viewportWidth===b.viewportWidth&&a.viewportHeight===b.viewportHeight&&a.pixelRatio===b.pixelRatio;
}
function samePose(a:CameraViewPose,b:CameraViewPose):boolean {
  // q and -q are the same orientation. Equality tolerance is admission telemetry,
  // not a claim that actual Far restoration is pixel-exact.
  const quatEqual=seqEqual(a.quaternion,b.quaternion)||seqEqual(a.quaternion,b.quaternion.map(x=>-x));
  return seqEqual(a.position,b.position)&&quatEqual&&seqEqual(a.target,b.target)&&seqEqual(a.up,b.up)
    &&seqEqual(a.projectionMatrix,b.projectionMatrix);
}
function clonePose(p:CameraViewPose):CameraViewPose {
  return Object.freeze({position:Object.freeze([...p.position]) as Vec3,quaternion:Object.freeze([...p.quaternion]) as Quat,
    target:Object.freeze([...p.target]) as Vec3,up:Object.freeze([...p.up]) as Vec3,projectionMatrix:Object.freeze([...p.projectionMatrix])});
}
const reject=(reason:Rejection):CameraViewDecision=>({kind:'reject',reason});
export function decideCameraViewRequest(
  intent:'inspect-near'|'explicit-fit-current-angle',
  frames:readonly CameraViewFrame[],
  requestedSelectionId:string,
):CameraViewDecision {
  const latest=frames.at(-1);if(!latest)return reject('missing-frame');
  if(!validFrame(latest))return reject('invalid-frame');
  if(latest.context.selectionId!==requestedSelectionId)return reject('wrong-selection');
  if(latest.gestureActive)return reject('gesture-active');
  if(intent==='explicit-fit-current-angle'){
    const d=latest.pose.position.map((v,i)=>v-latest.pose.target[i]);
    const len=Math.hypot(...d);if(!Number.isFinite(len)||len<=POSE_EPSILON)return reject('invalid-frame');
    // An explicit caller may fit along this direction; no preset or camera change here.
    return {kind:'explicit-fit-current-angle',direction:[d[0]/len,d[1]/len,d[2]/len]};
  }
  if(!isSafeSelectedNdc(latest.projectedExtents))return reject('unsafe-current-view');
  const recent=frames.slice(-SELECTED_VIEW_SETTLE_FRAMES);
  if(recent.length!==SELECTED_VIEW_SETTLE_FRAMES||recent.some((f,i)=>!validFrame(f)||f.gestureActive||!isSafeSelectedNdc(f.projectedExtents)
      ||!sameContext(f.context,latest.context)||!samePose(f.pose,latest.pose)||(i>0&&f.renderSerial!==recent[i-1].renderSerial+1)))return reject('not-settled');
  return {kind:'preserve',token:Object.freeze({frameSerial:latest.renderSerial,context:Object.freeze({...latest.context}),pose:clonePose(latest.pose)})};
}
export function validateCameraViewToken(token:CameraViewToken,frame:CameraViewFrame):Rejection|null {
  if(!validFrame(frame)||frame.renderSerial<token.frameSerial)return 'invalid-frame';
  if(frame.gestureActive)return 'gesture-active';
  if(!sameContext(token.context,frame.context))return 'context-changed';
  if(!isSafeSelectedNdc(frame.projectedExtents))return 'unsafe-current-view';
  if(!samePose(token.pose,frame.pose))return 'pose-changed';
  return null;
}
