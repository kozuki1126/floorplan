import { getBuiltinAssetBlob, isReservedBuiltinStorageKey } from './builtinAssets';

const DB_NAME = 'floorplan-assets-v1';
const STORE_NAME = 'blobs';
const DB_VERSION = 1;

interface StoredAsset {
  key: string;
  blob: Blob;
  updatedAt: string;
}

export async function putAssetBlob(key: string, blob: Blob): Promise<void> {
  if (isReservedBuiltinStorageKey(key)) throw new Error('組込GLB領域は読み取り専用です');
  const db = await openDatabase();
  await transactionPromise(db, 'readwrite', (store) => store.put({ key, blob, updatedAt: new Date().toISOString() } satisfies StoredAsset));
  db.close();
}

export async function getAssetBlob(key: string): Promise<Blob | null> {
  if (isReservedBuiltinStorageKey(key)) return getBuiltinAssetBlob(key);
  const db = await openDatabase();
  try {
    const value = await transactionPromise<StoredAsset | undefined>(db, 'readonly', (store) => store.get(key));
    return value?.blob ?? null;
  } finally {
    // A failed or aborted read still owns this connection. Never retain it.
    db.close();
  }
}

export async function deleteAssetBlob(key: string): Promise<void> {
  // Built-in payloads are immutable application resources; only metadata is removed.
  if (isReservedBuiltinStorageKey(key)) return;
  const db = await openDatabase();
  await transactionPromise(db, 'readwrite', (store) => store.delete(key));
  db.close();
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME, { keyPath: 'key' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDBを開けませんでした'));
  });
}

function transactionPromise<T = unknown>(
  db: IDBDatabase,
  mode: IDBTransactionMode,
  requestFactory: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode);
    const request = requestFactory(transaction.objectStore(STORE_NAME));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB操作に失敗しました'));
    transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDBトランザクションが中断されました'));
  });
}
