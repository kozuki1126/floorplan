import type { AssetModel, Level, MaterialDefinition, Obstacle, StoreProject, VerticalConnection } from '../types';
import { inspectFloorFinishRegionsV1 } from './floorFinishRegionsV1';
import { normalizeProjectFootprintV4 } from './projectFootprintV4';

export interface PhysicalFloorLifecycleState {
  project: StoreProject;
  levels: readonly Level[];
  materials: readonly MaterialDefinition[];
  verticalConnections: readonly VerticalConnection[];
  obstacles: readonly Obstacle[];
  assets?: readonly AssetModel[];
}
export type PhysicalFloorLifecycleResult = {ok:true}|{ok:false;issue:string};
const equal=(a:unknown,b:unknown)=>a===b||JSON.stringify(a)===JSON.stringify(b);
export const hasPhysicalFloor=(source:PhysicalFloorLifecycleState)=>source.project.floorFinishRegionsV1!==undefined;
const reject=(issue:string):PhysicalFloorLifecycleResult=>({ok:false,issue});
export function validatePhysicalFloorLifecycleState(source:PhysicalFloorLifecycleState):PhysicalFloorLifecycleResult {
  if(!hasPhysicalFloor(source))return {ok:true};
  const normalized=normalizeProjectFootprintV4(source.project,{knownLevelIds:source.levels.map(l=>l.id)});
  if(!normalized.ok)return reject('invalid-footprint');
  const result=inspectFloorFinishRegionsV1(source.project.floorFinishRegionsV1,{...source,project:{...source.project,footprint:normalized.model}});
  return result.ok?{ok:true}:result;
}
export function physicalFloorReferencedAssetIds(source:PhysicalFloorLifecycleState):string[]{
  const ids=new Set<string>();
  for(const r of source.project.floorFinishRegionsV1?.regions??[]){
    if(r.material.kind!=='registered-floor')continue;
    const materialId=r.material.materialId;
    const m=source.materials.find(m=>m.id===materialId);
    if(m?.baseColorAssetId)ids.add(m.baseColorAssetId);
    if(m?.normalAssetId)ids.add(m.normalAssetId);
  }
  return [...ids];
}
export function physicalFloorDependencyChanged(before:PhysicalFloorLifecycleState,after:PhysicalFloorLifecycleState):boolean{
  // Fast bypass for ordinary legacy designs and unrelated fixture/view updates.
  if(!hasPhysicalFloor(before)&&!hasPhysicalFloor(after))return false;
  return before.project!==after.project||before.levels!==after.levels||before.materials!==after.materials||before.verticalConnections!==after.verticalConnections||before.obstacles!==after.obstacles||before.assets!==after.assets;
}
/** No generic action may add/delete/move authored rows or edit their referenced material definition. */
export function inspectPhysicalFloorLifecycleTransition(before:PhysicalFloorLifecycleState,after:PhysicalFloorLifecycleState):PhysicalFloorLifecycleResult{
  const old=before.project.floorFinishRegionsV1, next=after.project.floorFinishRegionsV1;
  if(old===undefined&&next===undefined)return {ok:true};
  if(!equal(old,next))return reject('assignment-change-requires-explicit-authoring');
  if(!physicalFloorDependencyChanged(before,after))return {ok:true};
  if(!old)return reject('assignment-change-requires-explicit-authoring');
  if(before.project.id!==after.project.id)return reject('project-replacement-requires-explicit-import');
  // A locked previous level cannot be unlocked and changed in the same operation.
  if(before.levels.some(l=>l.locked)){
    const a=before.project,b=after.project;
    if(a.frontage!==b.frontage||a.depth!==b.depth||!equal(a.shellPolygon,b.shellPolygon)||!equal(a.footprint,b.footprint)||a.floorFinish!==b.floorFinish||a.floorElevation!==b.floorElevation||!equal(a.tenantContext,b.tenantContext))return reject('locked-floor-source');
  }
  for(const r of old.regions){
    if(r.material.kind!=='registered-floor')continue;
    const id=r.material.materialId;
    if(!equal(before.materials.find(m=>m.id===id),after.materials.find(m=>m.id===id)))return reject('registered-floor-material-change');
  }
  const referenced=physicalFloorReferencedAssetIds(before);
  if(referenced.some(id=>!equal(before.assets?.find(a=>a.id===id),after.assets?.find(a=>a.id===id))))return reject('registered-floor-asset-change');
  return validatePhysicalFloorLifecycleState(after);
}

/** Private pointer draft. No preview is allowed into persisted/history state while an authored floor exists. */
export interface FloorGeometryDraft<S,H> {
  base:S;
  expectedHistory:H;
  project?:StoreProject;
  rejected?:boolean;
  cancelled?:boolean;
}
export function stageFloorGeometryDraft<S,H>(previous:FloorGeometryDraft<S,H>|null,base:S|null,current:S,history:H,project?:StoreProject,cancelled=false):FloorGeometryDraft<S,H>|null{
  if(!base||base!==current||(previous&&previous.base!==base)||previous?.cancelled)return previous;
  return {base,expectedHistory:previous?.expectedHistory??history,project,rejected:!project,cancelled};
}
export function finishFloorGeometryDraft<S,H>(draft:FloorGeometryDraft<S,H>,base:S|null,current:S,history:H,editing:boolean):
  {status:'ready';project:StoreProject}|{status:'cancelled'|'stale'|'rejected'}{
  if(draft.cancelled)return {status:'cancelled'};
  if(!base||draft.base!==base||current!==base||history!==draft.expectedHistory||!editing)return {status:'stale'};
  if(draft.rejected||!draft.project)return {status:'rejected'};
  return {status:'ready',project:draft.project};
}
