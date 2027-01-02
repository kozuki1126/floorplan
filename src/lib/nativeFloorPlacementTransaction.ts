import type {FloorplanDocument} from '../types';
import type {CatalogEntry} from './nativeCatalogRelease';
import {acquireNativeReference,decodeNativeReference,disposeNativeReference} from './nativeCatalogAcquisition';
import {persistNativeFloorAsset} from './nativeFloorImmutableStore';
import {prepareNativeFloorCommit,type NativeFloorDraft} from './nativeFloorPlacementCandidate';
export type NativeFloorPlacementLease=Readonly<{document:FloorplanDocument;history:unknown;owner:object;levelId:string;levelEpoch:number;modeEpoch:number;selectionEpoch:number;replacementEpoch:number}>;
export function sameNativeFloorLease(a:NativeFloorPlacementLease,b:NativeFloorPlacementLease):boolean{
 return a.document===b.document&&a.history===b.history&&a.owner===b.owner&&a.levelId===b.levelId&&a.levelEpoch===b.levelEpoch&&a.modeEpoch===b.modeEpoch&&a.selectionEpoch===b.selectionEpoch&&a.replacementEpoch===b.replacementEpoch;
}
/** Source-only coordinator. Not wired to App. Actual App must publish one keyless reducer CAS
 * with expectedHistory and freshly revalidated fixture/asset/level identity in the reducer.
 * The commit callback must reject stale/locked/gesture/selection epochs, not merge blindly.
 */
export async function runNativeFloorPlacement(
 expected:NativeFloorPlacementLease,draft:NativeFloorDraft,baseUri:string,signal:AbortSignal,
 current:()=>NativeFloorPlacementLease|null,canEdit:()=>boolean,
 commit:(expected:NativeFloorPlacementLease,draft:NativeFloorDraft,next:ReturnType<typeof prepareNativeFloorCommit>)=>Promise<boolean>,
 services:{acquire:typeof acquireNativeReference;decode:typeof decodeNativeReference;persist:typeof persistNativeFloorAsset}={acquire:acquireNativeReference,decode:decodeNativeReference,persist:persistNativeFloorAsset},
):Promise<boolean>{
 const check=()=>{
  const live=current();if(signal.aborted||!canEdit()||!live||!sameNativeFloorLease(expected,live)||draft.fixture.levelId!==expected.levelId)throw Error('参照配置の対象が変わりました。追加しません。');
 };
 check();if(!prepareNativeFloorCommit(expected.document,draft))return false;
 const entry:CatalogEntry=draft.entry;
 const bytes=await services.acquire(entry,baseUri,signal);check();
 const scene=await services.decode(entry,bytes,signal);try{check();}finally{disposeNativeReference(scene);}
 await services.persist(entry,bytes,signal);check();
 const next=prepareNativeFloorCommit(expected.document,draft);if(!next)return false;
 // If stale after persistence, immutable orphan cache is left for reuse. Do not delete.
 return commit(expected,draft,next);
}
