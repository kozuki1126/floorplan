import {afterEach,describe,expect,it,vi} from 'vitest';
import {getAssetBlob} from './assetStore';

type Mode='read-hit'|'read-missing'|'request-error'|'transaction-abort'|'transaction-throw'|'store-throw'|'get-throw'|'request-error-then-abort'|'open-error';
type Req={result?:unknown;error?:DOMException;onsuccess?:()=>void;onerror?:()=>void;onupgradeneeded?:()=>void};
type Tx={error?:DOMException;onabort?:()=>void;objectStore:(name:string)=>{get:(key:string)=>Req}};
const requestError=new DOMException('private read error','UnknownError');
const abortError=new DOMException('private transaction aborted','AbortError');
const transactionError=new DOMException('private transaction invalid','InvalidStateError');
const storeError=new DOMException('private store missing','NotFoundError');
const getError=new DOMException('private transaction not active','TransactionInactiveError');
const openError=new DOMException('private open error','UnknownError');
const key='private-user-asset-test';
const blob=new Blob(['exact-user-asset'],{type:'model/gltf-binary'});
function fake(mode:Mode){
 const request:Req={};const opening:Req={};
 const close=vi.fn();const get=vi.fn((_key:string)=>{
  if(mode==='get-throw')throw getError;
  queueMicrotask(()=>{
   if(mode==='request-error'||mode==='request-error-then-abort'){
    request.error=requestError;request.onerror?.();
    if(mode==='request-error-then-abort'){tx.error=abortError;tx.onabort?.();}
   }else if(mode==='transaction-abort'){tx.error=abortError;tx.onabort?.();}
   else {request.result=mode==='read-missing'?undefined:{key,blob,updatedAt:'2026-12-29T00:00:00Z'};request.onsuccess?.();}
  });return request;
 });
 const objectStore=vi.fn((_name:string)=>{if(mode==='store-throw')throw storeError;return {get};});
 const tx:Tx={objectStore};
 const transaction=vi.fn((_names:readonly string[],_mode:string)=>{if(mode==='transaction-throw')throw transactionError;return tx;});
 const db={close,transaction};
 const open=vi.fn((_name:string,_version:number)=>{
  queueMicrotask(()=>{if(mode==='open-error'){opening.error=openError;opening.onerror?.();}else {opening.result=db;opening.onsuccess?.();}});
  return opening;
 });
 vi.stubGlobal('indexedDB',{open});
 return {open,transaction,objectStore,get,close};
}
afterEach(()=>vi.unstubAllGlobals());
describe('user asset DB read connection lifecycle; no browser or storage write',()=>{
 it.each([['read-hit',blob],['read-missing',null]] as const)('successful %s keeps exact result and closes owned DB once',async(mode,value)=>{
  const f=fake(mode);expect(await getAssetBlob(key)).toBe(value);
  expect(f.open).toHaveBeenCalledExactlyOnceWith('floorplan-assets-v1',1);
  expect(f.transaction).toHaveBeenCalledExactlyOnceWith(['blobs'],'readonly');
  expect(f.objectStore).toHaveBeenCalledExactlyOnceWith('blobs');expect(f.get).toHaveBeenCalledExactlyOnceWith(key);expect(f.close).toHaveBeenCalledTimes(1);
 });
 it.each([['request-error',requestError],['transaction-abort',abortError],['transaction-throw',transactionError],['store-throw',storeError],['get-throw',getError],['request-error-then-abort',requestError]] as const)('%s preserves original rejection identity and closes owned DB exactly once',async(mode,error)=>{
  const f=fake(mode);await expect(getAssetBlob(key)).rejects.toBe(error);
  expect(f.open).toHaveBeenCalledTimes(1);expect(f.transaction).toHaveBeenCalledExactlyOnceWith(['blobs'],'readonly');expect(f.close).toHaveBeenCalledTimes(1);
 });
 it('open failure did not obtain a connection; retains original error and cannot close another owner',async()=>{
  const f=fake('open-error');await expect(getAssetBlob(key)).rejects.toBe(openError);
  expect(f.open).toHaveBeenCalledTimes(1);expect(f.transaction).not.toHaveBeenCalled();expect(f.close).not.toHaveBeenCalled();
 });
 it('invalid reserved builtin key bypasses IndexedDB entirely; existing authenticated builtin fetch path untouched',async()=>{
  const f=fake('read-hit');expect(await getAssetBlob('builtin:https://bad.invalid/')).toBeNull();expect(f.open).not.toHaveBeenCalled();expect(f.close).not.toHaveBeenCalled();
 });
});
