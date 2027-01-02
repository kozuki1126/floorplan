import {verifyReleaseBytes,type CatalogEntry} from './nativeCatalogRelease';
import {nativeFloorAssetMetadata,resolveNativeFloorQualification} from './nativeFloorQualification';
const DB='floorplan-assets-v1',STORE='blobs',VERSION=1;
type Stored=Readonly<{key:string;blob:Blob;updatedAt:string}>;
const aborted=()=>new DOMException('参照什器の追加を中止しました','AbortError');
function alive(s:AbortSignal){if(s.aborted)throw aborted();}
const digest=async(b:Uint8Array)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength) as ArrayBuffer)),v=>v.toString(16).padStart(2,'0')).join('');
function open(signal:AbortSignal,allowCreate=true):Promise<IDBDatabase>{
 return new Promise((resolve,reject)=>{
  alive(signal);const req=indexedDB.open(DB,VERSION);let settled=false;
  const finishError=(err:unknown)=>{if(settled)return;settled=true;signal.removeEventListener('abort',onAbort);reject(err);};
  const onAbort=()=>finishError(aborted());
  signal.addEventListener('abort',onAbort,{once:true});
  req.onupgradeneeded=()=>{if(!allowCreate){try{req.transaction?.abort();}catch{/* inactive */}finishError(Error('保管済み参照モデルがありません'));return;}if(settled){try{req.transaction?.abort();}catch{/* inactive */}return;}if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:'key'});};
  req.onsuccess=()=>{if(settled){req.result.close();return;}settled=true;signal.removeEventListener('abort',onAbort);resolve(req.result);};
  req.onerror=()=>finishError(req.error??Error('IndexedDBを開けませんでした'));
  req.onblocked=()=>finishError(Error('IndexedDBを更新できません。他のタブを確認してください。'));
 });
}
/** Require transaction complete, not merely request success. No existing legacy put behavior changes. */
export function awaitNativeCommittedTransaction<T>(db:IDBDatabase,mode:IDBTransactionMode,request:(s:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
 return new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,mode);let got=false;let value:T;
  tx.oncomplete=()=>got?resolve(value):reject(Error('IndexedDB確定未確認'));
  tx.onabort=()=>reject(tx.error??Error('IndexedDB中断'));tx.onerror=()=>reject(tx.error??Error('IndexedDB失敗'));
  try{const req=request(tx.objectStore(STORE));req.onsuccess=()=>{got=true;value=req.result;};req.onerror=()=>reject(req.error??Error('IndexedDB操作失敗'));}
  catch(err){reject(err);try{tx.abort();}catch{/* already ended */}}
 });
}
/** Safe cache-only persistence: immutable key + exact read if already present, else add (not put).
 * A competing cross-tab add fails closed; no overwrite, no deletion of someone else's cache.
 * Metadata/history remains separate and must CAS only after this resolves. */
export async function persistNativeFloorAsset(entry:CatalogEntry,bytes:Uint8Array<ArrayBuffer>,signal:AbortSignal):Promise<'already-exact'|'committed-new'>{
 const e=resolveNativeFloorQualification(entry),meta=nativeFloorAssetMetadata(entry);if(!e||!meta)throw Error('未認証床置参考');
 alive(signal);await verifyReleaseBytes(e.lods.near,bytes,digest);alive(signal);
 const db=await open(signal);try{
  alive(signal);const old=await awaitNativeCommittedTransaction<Stored|undefined>(db,'readonly',store=>store.get(meta.storageKey));alive(signal);
  if(old!==undefined){if(old.key!==meta.storageKey||!(old.blob instanceof Blob)||old.blob.type!=='model/gltf-binary'||old.blob.size!==meta.byteLength)throw Error('既存参照モデル保管情報不一致');
   await verifyReleaseBytes(e.lods.near,new Uint8Array(await old.blob.arrayBuffer()),digest);alive(signal);return 'already-exact';
  }
  const blob=new Blob([bytes],{type:'model/gltf-binary'});
  await awaitNativeCommittedTransaction(db,'readwrite',store=>store.add({key:meta.storageKey,blob,updatedAt:meta.updatedAt}));
  alive(signal);return 'committed-new';
 }finally{db.close();}
}

/** Move only: readonly existing cache. No acquisition/add/put/delete/schema creation. */
export async function verifyNativeFloorStoredAsset(entry:CatalogEntry,signal:AbortSignal):Promise<void>{
 const e=resolveNativeFloorQualification(entry),meta=nativeFloorAssetMetadata(entry);if(!e||!meta)throw Error('未認証床置参考');
 alive(signal);const db=await open(signal,false);try{
  alive(signal);const old=await awaitNativeCommittedTransaction<Stored|undefined>(db,'readonly',store=>store.get(meta.storageKey));alive(signal);
  if(!old||old.key!==meta.storageKey||!(old.blob instanceof Blob)||old.blob.type!=='model/gltf-binary'||old.blob.size!==meta.byteLength)throw Error('保管済み参照モデル不一致・不足');
  await verifyReleaseBytes(e.lods.near,new Uint8Array(await old.blob.arrayBuffer()),digest);alive(signal);
 }finally{db.close();}
}
