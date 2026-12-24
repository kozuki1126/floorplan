/** Explicit depth-ray candidate chooser. Input hits are already ordered by the
 * current renderer's raycaster and filtered for candidate eligibility. Neither
 * this reducer nor sampled UI state changes scene/document geometry. */
export type RaySelection = {type:'fixture'|'wall'|'opening'|'obstacle'|'zone'|'ceiling';id:string};
export type CandidateHit = {selection:RaySelection|null;eligible:boolean};
export type RayFixtureResult = {candidates:RaySelection[];total:number;truncated:boolean};
export function orderedRayFixtureCandidates(hits:readonly CandidateHit[],limit=40):RayFixtureResult {
  const first=hits.find(h=>h.eligible&&h.selection!==null)?.selection;
  if(first?.type!=='fixture')return {candidates:[],total:0,truncated:false};
  const result:RaySelection[]=[]; const seen=new Set<string>();
  for(const hit of hits){
    if(!hit.eligible||!hit.selection)continue;
    const selection=hit.selection;
    if(selection.type!=='fixture')break; // resolved architecture/zone is a conservative barrier
    if(!selection.id||seen.has(selection.id))continue;
    seen.add(selection.id);result.push(selection);
  }
  const cap=Number.isInteger(limit)&&limit>0?limit:40;
  return {candidates:result.slice(0,cap),total:result.length,truncated:result.length>cap};
}
export type RayContextValues = Readonly<{
  /** Identity refs are intentionally not serialized or persisted. */
  references:readonly unknown[];
  flags:readonly (string|number|boolean|null|undefined)[];
  cameraWorld:readonly number[];
  cameraProjection:readonly number[];
  rootChildren:readonly number[];
  cssWidth:number;cssHeight:number;bufferWidth:number;bufferHeight:number;
}>;
export type RaySampleContext = RayContextValues;
export type LastRaySample = Readonly<{
  firstFixtureId:string;
  u:number;v:number; // CSS-relative pointer, 0..1; unaffected by page scroll
  context:RaySampleContext;
}>;
export const EMPTY_RAY_FIXTURE_RESULT:RayFixtureResult={candidates:[],total:0,truncated:false};
const exact=(a:readonly unknown[],b:readonly unknown[])=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
export function validRayContext(c:RaySampleContext):boolean{
  return [c.cssWidth,c.cssHeight,c.bufferWidth,c.bufferHeight].every(n=>Number.isFinite(n)&&n>0)
    &&c.cameraWorld.length===16&&c.cameraProjection.length===16
    &&[...c.cameraWorld,...c.cameraProjection].every(Number.isFinite);
}
export function sampleRayPosition(clientX:number,clientY:number,rect:{left:number;top:number;width:number;height:number},firstFixtureId:string,context:RaySampleContext):LastRaySample|null{
  const u=(clientX-rect.left)/rect.width,v=(clientY-rect.top)/rect.height;
  if(!firstFixtureId||!validRayContext(context)||![u,v].every(Number.isFinite)||u<0||u>1||v<0||v>1
    ||rect.width!==context.cssWidth||rect.height!==context.cssHeight)return null;
  // Copy all arrays, not the mutable Three.js matrices or root child array.
  return {u,v,firstFixtureId,context:{...context,references:[...context.references],flags:[...context.flags],
    cameraWorld:[...context.cameraWorld],cameraProjection:[...context.cameraProjection],rootChildren:[...context.rootChildren]}};
}
export function raySampleStillCurrent(sample:LastRaySample,current:RaySampleContext,selectedId:string|null,selectionCount:number):boolean{
  const c=sample.context;
  return selectedId===sample.firstFixtureId&&selectionCount===1&&validRayContext(c)&&validRayContext(current)
    &&c.cssWidth===current.cssWidth&&c.cssHeight===current.cssHeight
    &&c.bufferWidth===current.bufferWidth&&c.bufferHeight===current.bufferHeight
    &&exact(c.references,current.references)&&exact(c.flags,current.flags)
    &&exact(c.cameraWorld,current.cameraWorld)&&exact(c.cameraProjection,current.cameraProjection)
    &&exact(c.rootChildren,current.rootChildren);
}
export function rayClientPosition(sample:LastRaySample,rect:{left:number;top:number;width:number;height:number}):{clientX:number;clientY:number}{
  return {clientX:rect.left+sample.u*rect.width,clientY:rect.top+sample.v*rect.height};
}
export function sameRayCandidates(a:RayFixtureResult,b:RayFixtureResult):boolean{
  return a.total===b.total&&a.truncated===b.truncated&&a.candidates.length===b.candidates.length
    &&a.candidates.every((v,i)=>v.type===b.candidates[i].type&&v.id===b.candidates[i].id);
}
