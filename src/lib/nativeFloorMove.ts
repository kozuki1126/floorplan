import type {FloorplanDocument,Fixture} from '../types';
import {nativeFloorGeometryValid} from './nativeFloorPlacementCandidate';
import {nativeFloorBindingForImport,validateNativeFloorBindings} from './nativeFloorRuntimeGuard';
import {verifyNativeFloorStoredAsset} from './nativeFloorImmutableStore';
import {sameNativeFloorLease,type NativeFloorPlacementLease} from './nativeFloorPlacementTransaction';
export type NativeFloorMoveInput=Readonly<{xMm:number;yMm:number;rotationDeg:number}>;
export type NativeFloorMoveDraft=Readonly<{id:string;original:Fixture;input:NativeFloorMoveInput}>;
export function parseNativeFloorMoveInput(x:string,y:string,r:string):NativeFloorMoveInput|null{
 if(![x,y,r].every(v=>/^(0|[1-9]\d*)$/.test(v)))return null;
 const [xMm,yMm,rotationDeg]=[x,y,r].map(Number);
 return [xMm,yMm,rotationDeg].every(Number.isSafeInteger)&&rotationDeg<360?{xMm,yMm,rotationDeg}:null;
}
function resolve(d:FloorplanDocument,id:string,input:NativeFloorMoveInput){
 if(![input.xMm,input.yMm,input.rotationDeg].every(Number.isSafeInteger)||input.xMm<0||input.yMm<0||input.rotationDeg<0||input.rotationDeg>=360||!validateNativeFloorBindings(d))return null;
 const old=d.fixtures.find(x=>x.id===id);
 if(!old||old.locked||!old.fixtureTypeId||d.fixtures.filter(x=>x.id===id).length!==1)return null;
 const type=d.fixtureTypes.find(t=>t.id===old.fixtureTypeId),asset=d.assets.find(a=>a.id===type?.assetModelId);
 if(!type||!asset)return null;
 const entry=nativeFloorBindingForImport(old,type,asset);if(!entry)return null;
 const next={...old,x:input.xMm/1000,y:input.yMm/1000,rotation:input.rotationDeg};
 if(next.x===old.x&&next.y===old.y&&next.rotation===old.rotation)return null;
 if(!nativeFloorGeometryValid(d,next))return null;
 return {old,next,entry};
}
export function planNativeFloorMove(d:FloorplanDocument,id:string,input:NativeFloorMoveInput):NativeFloorMoveDraft|null{
 const p=resolve(d,id,input);return p?{id,original:p.old,input:{...input}}:null;
}
/** Draft is only source-bound numeric input. No arbitrary patch, no model/type/asset mutation. */
export function prepareNativeFloorMove(d:FloorplanDocument,draft:NativeFloorMoveDraft):Fixture[]|null{
 const p=resolve(d,draft.id,draft.input);
 if(!p||p.old!==draft.original)return null;
 return d.fixtures.map(x=>x===p.old?p.next:x);
}
export async function runNativeFloorMove(
 expected:NativeFloorPlacementLease,draft:NativeFloorMoveDraft,signal:AbortSignal,
 current:()=>NativeFloorPlacementLease|null,canEdit:()=>boolean,
 commit:()=>Promise<boolean>,verify=verifyNativeFloorStoredAsset,
):Promise<boolean>{
 const check=()=>{const live=current();if(signal.aborted||!canEdit()||!live||!sameNativeFloorLease(expected,live)||draft.original.levelId!==expected.levelId)throw Error('参考移動の対象が変わりました。変更しません。');};
 check();const p=resolve(expected.document,draft.id,draft.input);
 if(!p||p.old!==draft.original)return false;
 await verify(p.entry,signal);check();
 if(!prepareNativeFloorMove(expected.document,draft))return false;
 return commit();
}
