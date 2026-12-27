import type {DoorLeafAppearanceV1,Opening,Wall} from '../types';

type LeafAppearanceIssue='invalid-appearance'|'non-door'|'no-leaf'|'missing-host'|'incompatible-generated-opening';
type Inspection={ok:true;appearance?:DoorLeafAppearanceV1}|{ok:false;issue:LeafAppearanceIssue};
type PatchResult={ok:true;opening:Opening}|{ok:false;issue:LeafAppearanceIssue};
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
const keys=(v:Record<string,unknown>,names:readonly string[])=>Object.keys(v).length===names.length&&names.every(k=>Object.hasOwn(v,k));
const hasLeafOperation=(v:unknown)=>v==='sliding'||v==='swing-in'||v==='swing-out'||v==='fixed';
export function hasExplicitDoorLeafAppearance(value:unknown):boolean{
 return !!value&&typeof value==='object'&&Object.hasOwn(value,'leafAppearance')&&(value as Record<string,unknown>).leafAppearance!==undefined;
}
/** Optional native-v4 field only. Inspect raw kind/operation, not fallback
 * sanitized geometry. No defaults and no reconstruction of a missing leaf. */
export function inspectDoorLeafAppearanceV1(opening:unknown):Inspection{
 if(!hasExplicitDoorLeafAppearance(opening))return {ok:true};
 if(!obj(opening))return {ok:false,issue:'invalid-appearance'};
 const a=opening.leafAppearance;
 if(!obj(a)||!keys(a,['schemaVersion','kind','basis'])||a.schemaVersion!==1||(a.kind!=='opaque'&&a.kind!=='glazed-frame')||a.basis!=='authored-design-reference')return {ok:false,issue:'invalid-appearance'};
 if(opening.kind!=='door')return {ok:false,issue:'non-door'};
 if(!hasLeafOperation(opening.operation))return {ok:false,issue:'no-leaf'};
 return {ok:true,appearance:{schemaVersion:1,kind:a.kind,basis:'authored-design-reference'}};
}
/** Legacy lists return the exact original array and entries. An authored
 * appearance cannot be silently dropped from an unhosted/invalid opening. */
export function prepareDoorLeafAppearanceOpeningsV1(openings:Opening[],walls:readonly Wall[]):{ok:true;openings:Opening[]}|{ok:false;issue:LeafAppearanceIssue;openingId:string}{
 if(!openings.some(hasExplicitDoorLeafAppearance))return {ok:true,openings};
 const ids=new Set(walls.map(w=>w.id));const result:Opening[]=[];
 for(const opening of openings){
  const r=inspectDoorLeafAppearanceV1(opening);
  if(!r.ok)return {ok:false,issue:r.issue,openingId:opening.id};
  if(r.appearance){
   if(!ids.has(opening.hostWallId))return {ok:false,issue:'missing-host',openingId:opening.id};
   result.push({...opening,leafAppearance:r.appearance});
  }else result.push(opening);
 }
 return {ok:true,openings:result};
}
/** Existing opening-editor integration. Ordinary geometry patch
 * semantics unchanged; explicit kind/no-leaf transition clears prior intent
 * only, not another field. Invalid explicit authored appearance is rejected. */
export function prepareOpeningLeafAppearancePatchV1(opening:Opening,patch:Partial<Opening>):PatchResult{
 const next={...opening,...patch};
 if(!Object.hasOwn(next,'leafAppearance'))return {ok:true,opening:next};
 if(next.leafAppearance===undefined){
  const {leafAppearance:_removed,...rest}=next;return {ok:true,opening:rest};
 }
 const checked=inspectDoorLeafAppearanceV1(next);
 if(checked.ok)return {ok:true,opening:{...next,leafAppearance:checked.appearance!}};
 const explicit=Object.hasOwn(patch,'leafAppearance');
 const kindChange=Object.hasOwn(patch,'kind')&&next.kind!==opening.kind;
 const operationChange=Object.hasOwn(patch,'operation')&&next.operation!==opening.operation;
 if(!explicit&&(kindChange||operationChange)&&(checked.issue==='non-door'||checked.issue==='no-leaf')){
  const {leafAppearance:_removed,...rest}=next;return {ok:true,opening:rest};
 }
 return {ok:false,issue:checked.issue};
}
/** Exact existing App target/active-wall route. Legacy spread and array
 * behavior remain unchanged; authored appearance cannot be committed to
 * an unresolved/out-of-level host, even on simultaneous clear. */
export function prepareOpeningAppearanceCommitV1(openings:readonly Opening[],activeHosts:ReadonlySet<string>,id:string,patch:Partial<Opening>):{ok:true;openings:Opening[]}|{ok:false;issue:LeafAppearanceIssue}{
 const next:Opening[]=[];
 for(const opening of openings){
  if(opening.id!==id||!activeHosts.has(opening.hostWallId)){next.push(opening);continue;}
  const result=prepareOpeningLeafAppearancePatchV1(opening,patch);
  if(!result.ok)return result;
  if((hasExplicitDoorLeafAppearance(opening)||hasExplicitDoorLeafAppearance(result.opening))&&!activeHosts.has(result.opening.hostWallId))return {ok:false,issue:'missing-host'};
  next.push(result.opening);
 }
 return {ok:true,openings:next};
}
export function doorLeafAppearanceEqualV1(a:DoorLeafAppearanceV1|undefined,b:DoorLeafAppearanceV1|undefined):boolean{
 return a===undefined||b===undefined?a===b:a.schemaVersion===b.schemaVersion&&a.kind===b.kind&&a.basis===b.basis;
}
/** Generated-zone synchronization integration. Compare values, not
 * object identity; no phantom appearance change from detached clones.
 * If regenerated geometry cannot host the appearance, return a conflict
 * rather than silently discard or infer a door. */
export function preserveGeneratedDoorLeafAppearanceV1(merged:Opening,current:Opening,baseline:Opening):PatchResult{
 const intended=doorLeafAppearanceEqualV1(current.leafAppearance,baseline.leafAppearance)?merged.leafAppearance:current.leafAppearance;
 if(intended===undefined&&!Object.hasOwn(merged,'leafAppearance'))return {ok:true,opening:merged};
 const r=prepareOpeningLeafAppearancePatchV1(merged,{leafAppearance:intended});
 return r.ok?r:{ok:false,issue:'incompatible-generated-opening'};
}
