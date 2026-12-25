import {
 sanitizeGvfrMountReferenceV1,inspectGvfrMountReference,
 type GvfrMountReferenceV1,type GvfrMountReferenceScene,type GvfrMountReferenceResult,
} from './gvfrMountReferenceV1';

export type VentilationMountCollectionIssue='invalid-collection'|'invalid-structure'|'duplicate-id'|'complexity-limit';
type Failure={ok:false;issue:VentilationMountCollectionIssue;index?:number};
type Sanitized={ok:true;references:GvfrMountReferenceV1[]|undefined};
const fail=(issue:VentilationMountCollectionIssue,index?:number):Failure=>({ok:false,issue,...(index===undefined?{}:{index})});
/** Native-v4 optional metadata. Reject intrinsic malformed/unknown-SKU rows atomically.
 * Host or project identity mismatch is semantic, never a reason to erase valid authored reference data.
 * Each future source specification requires its exact independent sanitizer and dispatch.
 */
export function sanitizeVentilationMountReferencesV1(raw:unknown):Sanitized|Failure {
 if(raw===undefined)return {ok:true,references:undefined};
 if(!Array.isArray(raw))return fail('invalid-collection');
 if(raw.length>128)return fail('complexity-limit');
 const references:GvfrMountReferenceV1[]=[],ids=new Set<string>();
 let fingerprintLength=0;
 for(let i=0;i<raw.length;i++){
  const reference=sanitizeGvfrMountReferenceV1(raw[i]);
  if(!reference)return fail('invalid-structure',i);
  if(ids.has(reference.id))return fail('duplicate-id',i);
  fingerprintLength+=reference.hostFingerprint?.length??0;
  if(fingerprintLength>1_000_000)return fail('complexity-limit',i);
  ids.add(reference.id);references.push(reference);
 }
 return {ok:true,references};
}
export type VentilationMountInspectionRow={reference:GvfrMountReferenceV1;result:GvfrMountReferenceResult};
/** Explicit active level and host scene only. Preserve stale/unknown original references; consumers may
 * display derived planning coordinates only from successful reference-only results. Always native HOLD. */
export function inspectVentilationMountReferencesV1(raw:unknown,scene:GvfrMountReferenceScene):(Sanitized&{rows:VentilationMountInspectionRow[]})|Failure {
 const collection=sanitizeVentilationMountReferencesV1(raw);
 if(!collection.ok)return collection;
 return {...collection,rows:(collection.references??[]).map(reference=>({reference,result:inspectGvfrMountReference(reference,scene)}))};
}
