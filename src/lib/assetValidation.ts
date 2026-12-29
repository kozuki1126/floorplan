import { Cache, Texture, type Material, type Object3D } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { AssetModel } from '../types';

export type ImportAssetRole = 'underlay' | 'model';
export type ImportAssetMime = Extract<AssetModel['mimeType'], 'model/gltf-binary' | 'image/png' | 'image/jpeg' | 'image/svg+xml'>;

interface DecodedImage {
  width: number;
  height: number;
  close?: () => void;
}

type HtmlImageLike = Pick<HTMLImageElement, 'naturalWidth' | 'naturalHeight' | 'src' | 'onload' | 'onerror'>
  & Partial<Pick<HTMLImageElement, 'decode'>>;

export interface ImageDecodeEnvironment {
  createImageBitmap?: (blob: Blob) => Promise<DecodedImage>;
  createImage?: () => HtmlImageLike;
  createObjectURL?: (blob: Blob) => string;
  revokeObjectURL?: (url: string) => void;
}

export interface AssetValidationOptions {
  imageEnvironment?: ImageDecodeEnvironment;
  glbEnvironment?: GlbParseEnvironment;
  signal?: AbortSignal;
}

export interface GlbParseEnvironment {
  parse?: (buffer: ArrayBuffer) => Promise<void>;
  timeoutMs?: number;
}

export interface ValidatedGlbStructure {
  json: Record<string, unknown>;
  chunkCount: number;
  hasBinaryChunk: boolean;
}

const GLB_MAGIC = 0x46546c67;
const GLB_VERSION = 2;
const GLB_HEADER_BYTES = 12;
const GLB_CHUNK_HEADER_BYTES = 8;
const GLB_JSON_CHUNK = 0x4e4f534a;
const GLB_BINARY_CHUNK = 0x004e4942;
const DEFAULT_GLB_PARSE_TIMEOUT_MS = 15_000;
const IMAGE_HEADER_BYTES = 4096;
export const MAX_GLB_ASSET_BYTES = 64 * 1024 * 1024;
export const MAX_IMAGE_ASSET_BYTES = 32 * 1024 * 1024;

function abortError(): Error {
  const error = new Error('GLB検証を中止しました');
  error.name = 'AbortError';
  return error;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw abortError();
}

function parseJsonChunk(bytes: Uint8Array): Record<string, unknown> {
  let source: string;
  try {
    source = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    throw new Error('GLBのJSONチャンクが正しいUTF-8ではありません');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(source);
  } catch {
    throw new Error('GLBのJSONチャンクを解析できません');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('GLBのJSONルートはオブジェクトである必要があります');
  }
  const asset = (parsed as Record<string, unknown>).asset;
  if (!asset || typeof asset !== 'object' || Array.isArray(asset)) {
    throw new Error('GLBのassetメタデータがありません');
  }
  const version = (asset as Record<string, unknown>).version;
  if (typeof version !== 'string' || !/^2\.\d+(?:\.\d+)?$/.test(version)) {
    throw new Error('GLBのasset.versionは2.xである必要があります');
  }
  rejectExternalGlbUris(parsed);
  return parsed as Record<string, unknown>;
}

function rejectExternalGlbUris(value: unknown): void {
  if (Array.isArray(value)) {
    value.forEach(rejectExternalGlbUris);
    return;
  }
  if (!value || typeof value !== 'object') return;
  Object.entries(value as Record<string, unknown>).forEach(([key, nested]) => {
    if (key === 'uri' && typeof nested === 'string' && !/^data:/i.test(nested)) {
      throw new Error('GLBは外部URIを参照できません。画像とバッファをファイル内へ埋め込んでください');
    }
    rejectExternalGlbUris(nested);
  });
}

export function validateAssetSize(size: number, role: ImportAssetRole): void {
  if (!Number.isFinite(size) || size <= 0) throw new Error('空のファイルは読み込めません');
  const limit = role === 'model' ? MAX_GLB_ASSET_BYTES : MAX_IMAGE_ASSET_BYTES;
  if (size > limit) {
    throw new Error(`${role === 'model' ? 'GLB' : '画像'}は${Math.round(limit / 1024 / 1024)}MB以下にしてください`);
  }
}

export function validateGlbStructure(buffer: ArrayBuffer): ValidatedGlbStructure {
  if (buffer.byteLength < GLB_HEADER_BYTES) throw new Error('GLBヘッダーが不足しています');
  const header = new DataView(buffer, 0, GLB_HEADER_BYTES);
  if (header.getUint32(0, true) !== GLB_MAGIC) throw new Error('GLBのマジック番号が不正です');
  if (header.getUint32(4, true) !== GLB_VERSION) throw new Error('GLB 2.0以外は読み込めません');
  if (header.getUint32(8, true) !== buffer.byteLength) throw new Error('GLBの宣言サイズと実データサイズが一致しません');

  const view = new DataView(buffer);
  let offset = GLB_HEADER_BYTES;
  let chunkCount = 0;
  let json: Record<string, unknown> | undefined;
  let hasBinaryChunk = false;
  while (offset < buffer.byteLength) {
    if (buffer.byteLength - offset < GLB_CHUNK_HEADER_BYTES) {
      throw new Error('GLBチャンクヘッダーが途中で切れています');
    }
    const chunkLength = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    if (chunkLength % 4 !== 0) throw new Error('GLBチャンク長は4-byte境界に整列する必要があります');
    const dataOffset = offset + GLB_CHUNK_HEADER_BYTES;
    if (chunkLength > buffer.byteLength - dataOffset) throw new Error('GLBチャンクが宣言範囲を超えています');
    const chunkEnd = dataOffset + chunkLength;

    if (chunkCount === 0) {
      if (chunkType !== GLB_JSON_CHUNK) throw new Error('GLBの先頭チャンクはJSONである必要があります');
      json = parseJsonChunk(new Uint8Array(buffer, dataOffset, chunkLength));
    } else if (chunkType === GLB_BINARY_CHUNK) {
      if (hasBinaryChunk) throw new Error('GLBのBINチャンクは1個だけ許可されています');
      hasBinaryChunk = true;
    } else if (chunkType === GLB_JSON_CHUNK) {
      throw new Error('GLBのJSONチャンクは先頭の1個だけ許可されています');
    }
    chunkCount += 1;
    offset = chunkEnd;
  }
  if (!json) throw new Error('GLBにJSONチャンクがありません');
  if (offset !== buffer.byteLength) throw new Error('GLBの全バイトを消費できません');
  return { json, chunkCount, hasBinaryChunk };
}

async function parseGlbWithThree(buffer: ArrayBuffer): Promise<void> {
  const loader = new GLTFLoader();
  // Validation owns this loader only. Its decoded scenes are never returned or rendered.
  const dedicatedImages = !Cache.enabled;
  await new Promise<void>((resolve, reject) => {
    loader.parse(buffer, '', (gltf) => {
      // A late successful parse after the caller's timeout/abort still owns its images.
      // Never close possible global-cache resources or duck-typed non-bitmap images.
      if (dedicatedImages && !Cache.enabled && typeof ImageBitmap !== 'undefined') {
        const images = new Set<ImageBitmap>();
        const roots = new Set([gltf.scene, ...gltf.scenes]);
        for (const root of roots) root.traverse((object) => {
          const material = (object as Object3D & { material?: Material | Material[] }).material;
          for (const item of Array.isArray(material) ? material : material ? [material] : []) {
            for (const value of Object.values(item)) {
              if (value instanceof Texture && value.source.data instanceof ImageBitmap) images.add(value.source.data);
            }
          }
        });
        images.forEach((image) => image.close());
      }
      resolve();
    }, (error) => {
      reject(error instanceof Error ? error : new Error('GLTFLoaderがGLBを解析できませんでした'));
    });
  });
}

async function parseGlbBeforeStore(
  buffer: ArrayBuffer,
  environment: GlbParseEnvironment = {},
  signal?: AbortSignal,
): Promise<void> {
  const timeoutMs = environment.timeoutMs ?? DEFAULT_GLB_PARSE_TIMEOUT_MS;
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new Error('GLB解析タイムアウト値が不正です');
  throwIfAborted(signal);
  const parse = environment.parse ?? parseGlbWithThree;
  await new Promise<void>((resolve, reject) => {
    let settled = false;
    const finish = (error?: unknown) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
      if (error !== undefined) reject(error); else resolve();
    };
    const onAbort = () => finish(abortError());
    const timer = setTimeout(() => finish(new Error(`GLTFLoaderの解析が${timeoutMs}ms以内に完了しませんでした`)), timeoutMs);
    signal?.addEventListener('abort', onAbort, { once: true });
    Promise.resolve()
      .then(() => parse(buffer))
      .then(() => finish(), (error) => finish(error instanceof Error ? error : new Error(String(error))));
  });
  throwIfAborted(signal);
}

export async function validateGlbBlob(
  blob: Blob,
  environment: GlbParseEnvironment = {},
  signal?: AbortSignal,
): Promise<'model/gltf-binary'> {
  throwIfAborted(signal);
  validateAssetSize(blob.size, 'model');
  const buffer = await blob.arrayBuffer();
  throwIfAborted(signal);
  validateGlbStructure(buffer);
  await parseGlbBeforeStore(buffer, environment, signal);
  return 'model/gltf-binary';
}

export async function sniffImageMime(blob: Blob): Promise<Exclude<ImportAssetMime, 'model/gltf-binary'>> {
  const bytes = new Uint8Array(await blob.slice(0, IMAGE_HEADER_BYTES).arrayBuffer());
  if (
    bytes.length >= 8
    && bytes[0] === 0x89
    && bytes[1] === 0x50
    && bytes[2] === 0x4e
    && bytes[3] === 0x47
    && bytes[4] === 0x0d
    && bytes[5] === 0x0a
    && bytes[6] === 0x1a
    && bytes[7] === 0x0a
  ) return 'image/png';
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';

  const source = new TextDecoder().decode(bytes).replace(/^\uFEFF/, '').trimStart();
  if (/^(?:<\?xml[\s\S]*?\?>\s*)?(?:(?:<!--[\s\S]*?-->|<!doctype\s+svg[^>]*>)\s*)*<svg(?:\s|>)/i.test(source)) {
    return 'image/svg+xml';
  }
  throw new Error('PNG、JPEG、SVGの実データとして認識できません');
}

function browserImageEnvironment(): ImageDecodeEnvironment {
  const imageConstructor = typeof Image === 'undefined' ? undefined : Image;
  return {
    createImageBitmap: typeof globalThis.createImageBitmap === 'function'
      ? (blob) => globalThis.createImageBitmap(blob)
      : undefined,
    createImage: imageConstructor ? () => new imageConstructor() : undefined,
    createObjectURL: typeof URL.createObjectURL === 'function' ? (blob) => URL.createObjectURL(blob) : undefined,
    revokeObjectURL: typeof URL.revokeObjectURL === 'function' ? (url) => URL.revokeObjectURL(url) : undefined,
  };
}

async function decodeWithHtmlImage(blob: Blob, environment: ImageDecodeEnvironment): Promise<void> {
  if (!environment.createImage || !environment.createObjectURL || !environment.revokeObjectURL) {
    throw new Error('この環境では画像を安全に検証できません');
  }
  const image = environment.createImage();
  const url = environment.createObjectURL(blob);
  try {
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true;
        image.onload = null;
        image.onerror = null;
        if (error) reject(error); else resolve();
      };
      image.onload = () => finish();
      image.onerror = () => finish(new Error('画像データをデコードできません'));
      image.src = url;
      if (image.decode) void image.decode().then(() => finish(), () => {
        // Some browsers reject decode() while still completing the load event.
        // The onerror/onload pair remains the authoritative fallback.
      });
    });
    if (!(image.naturalWidth > 0 && image.naturalHeight > 0)) throw new Error('画像の寸法が不正です');
  } finally {
    environment.revokeObjectURL(url);
  }
}

export async function decodeImageBlob(blob: Blob, environment = browserImageEnvironment()): Promise<void> {
  if (environment.createImageBitmap) {
    try {
      const bitmap = await environment.createImageBitmap(blob);
      try {
        if (!(bitmap.width > 0 && bitmap.height > 0)) throw new Error('画像の寸法が不正です');
      } finally {
        bitmap.close?.();
      }
      return;
    } catch (error) {
      if (!environment.createImage || !environment.createObjectURL || !environment.revokeObjectURL) {
        throw new Error(`画像データをデコードできません: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }
  await decodeWithHtmlImage(blob, environment);
}

export async function validateAssetFile(
  file: Blob,
  role: ImportAssetRole,
  options: AssetValidationOptions = {},
): Promise<ImportAssetMime> {
  throwIfAborted(options.signal);
  validateAssetSize(file.size, role);
  if (role === 'model') return validateGlbBlob(file, options.glbEnvironment, options.signal);
  const mime = await sniffImageMime(file);
  throwIfAborted(options.signal);
  await decodeImageBlob(file, options.imageEnvironment);
  throwIfAborted(options.signal);
  return mime;
}

/** Validation deliberately completes before persistence, so invalid payloads never enter IndexedDB. */
export async function validateAndStoreAssetFile(
  file: Blob,
  role: ImportAssetRole,
  storageKey: string,
  store: (key: string, value: Blob) => Promise<void>,
  options: AssetValidationOptions = {},
): Promise<ImportAssetMime> {
  const mime = await validateAssetFile(file, role, options);
  throwIfAborted(options.signal);
  await store(storageKey, file);
  return mime;
}
