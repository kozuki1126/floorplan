import { describe, expect, it, vi } from 'vitest';
import {
  decodeImageBlob,
  MAX_GLB_ASSET_BYTES,
  MAX_IMAGE_ASSET_BYTES,
  sniffImageMime,
  validateAssetSize,
  validateAndStoreAssetFile,
  validateGlbBlob,
  validateGlbStructure,
} from './assetValidation';

const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;

interface TestChunk {
  type: number;
  data: Uint8Array;
  declaredLength?: number;
}

function jsonBytes(value: unknown): Uint8Array {
  const source = new TextEncoder().encode(JSON.stringify(value));
  const padded = new Uint8Array(Math.ceil(source.length / 4) * 4);
  padded.fill(0x20);
  padded.set(source);
  return padded;
}

function buildGlb(
  chunks: TestChunk[],
  options: { magic?: number; version?: number; declaredLength?: number; trailing?: Uint8Array } = {},
): Blob {
  const trailing = options.trailing ?? new Uint8Array();
  const byteLength = 12 + chunks.reduce((sum, chunk) => sum + 8 + chunk.data.length, 0) + trailing.length;
  const buffer = new ArrayBuffer(byteLength);
  const view = new DataView(buffer);
  view.setUint32(0, options.magic ?? 0x46546c67, true);
  view.setUint32(4, options.version ?? 2, true);
  view.setUint32(8, options.declaredLength ?? byteLength, true);
  let offset = 12;
  chunks.forEach((chunk) => {
    view.setUint32(offset, chunk.declaredLength ?? chunk.data.length, true);
    view.setUint32(offset + 4, chunk.type, true);
    new Uint8Array(buffer, offset + 8, chunk.data.length).set(chunk.data);
    offset += 8 + chunk.data.length;
  });
  new Uint8Array(buffer, offset, trailing.length).set(trailing);
  return new Blob([buffer], { type: 'model/gltf-binary' });
}

function minimalGlb(asset: unknown = { version: '2.0', generator: 'floorplan-test' }): Blob {
  return buildGlb([{ type: JSON_CHUNK, data: jsonBytes({ asset, scene: 0, scenes: [{}] }) }]);
}

const png = () => new Blob([
  new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]),
], { type: 'application/octet-stream' });

async function expectModelRejectedWithoutStore(blob: Blob, message: string): Promise<void> {
  const store = vi.fn<(key: string, value: Blob) => Promise<void>>().mockResolvedValue(undefined);
  await expect(validateAndStoreAssetFile(blob, 'model', 'must-not-store', store)).rejects.toThrow(message);
  expect(store).not.toHaveBeenCalled();
}

describe('asset content validation', () => {
  it('accepts a real minimal GLB only after the production GLTFLoader parses it', async () => {
    const blob = minimalGlb();
    const structure = validateGlbStructure(await blob.arrayBuffer());

    expect(structure.chunkCount).toBe(1);
    expect(structure.hasBinaryChunk).toBe(false);
    expect(structure.json.asset).toMatchObject({ version: '2.0' });
    await expect(validateGlbBlob(blob, { timeoutMs: 1_000 })).resolves.toBe('model/gltf-binary');
  });

  it('rejects header-like data and invalid GLB headers', async () => {
    const headerLikeZeros = buildGlb([{ type: 0, data: new Uint8Array() }]);
    await expectModelRejectedWithoutStore(headerLikeZeros, '先頭チャンク');
    await expectModelRejectedWithoutStore(buildGlb([], { magic: 0x12345678 }), 'マジック番号');
    await expectModelRejectedWithoutStore(buildGlb([], { version: 1 }), 'GLB 2.0');
    await expectModelRejectedWithoutStore(buildGlb([], { declaredLength: 24 }), '宣言サイズ');
    await expectModelRejectedWithoutStore(new Blob([new Uint8Array(11)]), 'ヘッダー');
  });

  it('rejects malformed chunk bounds and duplicates while preserving forward-compatible unknown chunks', async () => {
    const truncatedHeader = buildGlb([], { trailing: new Uint8Array(4) });
    const overrun = buildGlb([{ type: JSON_CHUNK, data: new Uint8Array(4), declaredLength: 64 }]);
    const misaligned = buildGlb([{ type: JSON_CHUNK, data: new Uint8Array(3) }]);
    const unknown = buildGlb([
      { type: JSON_CHUNK, data: jsonBytes({ asset: { version: '2.0' } }) },
      { type: 0x12345678, data: new Uint8Array(4) },
    ]);
    const duplicateBin = buildGlb([
      { type: JSON_CHUNK, data: jsonBytes({ asset: { version: '2.0' } }) },
      { type: BIN_CHUNK, data: new Uint8Array(4) },
      { type: BIN_CHUNK, data: new Uint8Array(4) },
    ]);
    const trailing = buildGlb(
      [{ type: JSON_CHUNK, data: jsonBytes({ asset: { version: '2.0' } }) }],
      { trailing: new Uint8Array(4) },
    );

    await expectModelRejectedWithoutStore(truncatedHeader, 'ヘッダーが途中');
    await expectModelRejectedWithoutStore(overrun, '宣言範囲');
    await expectModelRejectedWithoutStore(misaligned, '4-byte境界');
    expect(validateGlbStructure(await unknown.arrayBuffer())).toMatchObject({ chunkCount: 2, hasBinaryChunk: false });
    await expectModelRejectedWithoutStore(duplicateBin, '1個だけ');
    await expectModelRejectedWithoutStore(trailing, 'ヘッダーが途中');
  });

  it('rejects malformed JSON and missing or non-2.x asset metadata', async () => {
    const badJson = buildGlb([{ type: JSON_CHUNK, data: new Uint8Array([0x7b, 0x20, 0x20, 0x20]) }]);
    await expectModelRejectedWithoutStore(badJson, 'JSONチャンクを解析');
    await expectModelRejectedWithoutStore(minimalGlb(null), 'assetメタデータ');
    await expectModelRejectedWithoutStore(minimalGlb({ version: '1.0' }), 'asset.version');
    await expectModelRejectedWithoutStore(minimalGlb({ version: '2' }), 'asset.version');
  });

  it('rejects external GLB resources and enforces bounded import sizes before allocation', async () => {
    const externalBuffer = buildGlb([{ type: JSON_CHUNK, data: jsonBytes({
      asset: { version: '2.0' },
      buffers: [{ uri: 'https://example.invalid/model.bin', byteLength: 0 }],
    }) }]);
    const relativeImage = buildGlb([{ type: JSON_CHUNK, data: jsonBytes({
      asset: { version: '2.0' },
      images: [{ uri: './texture.png' }],
    }) }]);

    await expectModelRejectedWithoutStore(externalBuffer, '外部URI');
    await expectModelRejectedWithoutStore(relativeImage, '外部URI');
    expect(() => validateAssetSize(MAX_GLB_ASSET_BYTES + 1, 'model')).toThrow('64MB以下');
    expect(() => validateAssetSize(MAX_IMAGE_ASSET_BYTES + 1, 'underlay')).toThrow('32MB以下');
    expect(() => validateAssetSize(MAX_GLB_ASSET_BYTES, 'model')).not.toThrow();
    expect(() => validateAssetSize(MAX_IMAGE_ASSET_BYTES, 'underlay')).not.toThrow();

    const arrayBuffer = vi.fn<() => Promise<ArrayBuffer>>().mockResolvedValue(new ArrayBuffer(0));
    const oversizedBlob = { size: MAX_GLB_ASSET_BYTES + 1, arrayBuffer } as unknown as Blob;
    await expect(validateGlbBlob(oversizedBlob)).rejects.toThrow('64MB以下');
    expect(arrayBuffer).not.toHaveBeenCalled();
  });

  it('awaits GLTFLoader completion before persistence', async () => {
    let finishParse: (() => void) | undefined;
    const parse = vi.fn(() => new Promise<void>((resolve) => {
      finishParse = resolve;
    }));
    const store = vi.fn<(key: string, value: Blob) => Promise<void>>().mockResolvedValue(undefined);
    const pending = validateAndStoreAssetFile(minimalGlb(), 'model', 'blob-model', store, {
      glbEnvironment: { parse, timeoutMs: 1_000 },
    });

    await vi.waitFor(() => expect(parse).toHaveBeenCalledOnce());
    expect(store).not.toHaveBeenCalled();
    finishParse?.();
    await expect(pending).resolves.toBe('model/gltf-binary');
    expect(store).toHaveBeenCalledWith('blob-model', expect.any(Blob));
  });

  it('never persists when GLTFLoader rejects, times out, or validation is aborted', async () => {
    const store = vi.fn<(key: string, value: Blob) => Promise<void>>().mockResolvedValue(undefined);
    await expect(validateAndStoreAssetFile(minimalGlb(), 'model', 'loader-reject', store, {
      glbEnvironment: { parse: vi.fn().mockRejectedValue(new Error('loader parse failed')) },
    })).rejects.toThrow('loader parse failed');
    await expect(validateAndStoreAssetFile(minimalGlb(), 'model', 'loader-timeout', store, {
      glbEnvironment: { parse: vi.fn(() => new Promise<void>(() => undefined)), timeoutMs: 10 },
    })).rejects.toThrow('10ms以内');

    const controller = new AbortController();
    let startParse: (() => void) | undefined;
    const aborted = validateAndStoreAssetFile(minimalGlb(), 'model', 'loader-abort', store, {
      glbEnvironment: {
        parse: vi.fn(() => new Promise<void>((resolve) => {
          startParse = resolve;
        })),
      },
      signal: controller.signal,
    });
    await vi.waitFor(() => expect(startParse).toBeTypeOf('function'));
    controller.abort();
    await expect(aborted).rejects.toMatchObject({ name: 'AbortError' });
    expect(store).not.toHaveBeenCalled();
  });

  it('sniffs supported image bytes instead of trusting the supplied MIME type', async () => {
    const jpeg = new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], { type: 'image/png' });
    const svg = new Blob(['\uFEFF <?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg"></svg>'], { type: 'text/plain' });

    await expect(sniffImageMime(png())).resolves.toBe('image/png');
    await expect(sniffImageMime(jpeg)).resolves.toBe('image/jpeg');
    await expect(sniffImageMime(svg)).resolves.toBe('image/svg+xml');
    await expect(sniffImageMime(new Blob(['not an image'], { type: 'image/png' }))).rejects.toThrow('実データ');
  });

  it('awaits a successful image decode before persistence', async () => {
    let finishDecode: ((bitmap: { width: number; height: number }) => void) | undefined;
    const createImageBitmap = vi.fn(() => new Promise<{ width: number; height: number }>((resolve) => {
      finishDecode = resolve;
    }));
    const store = vi.fn<(key: string, value: Blob) => Promise<void>>().mockResolvedValue(undefined);
    const pending = validateAndStoreAssetFile(png(), 'underlay', 'blob-1', store, {
      imageEnvironment: { createImageBitmap },
    });

    await vi.waitFor(() => expect(createImageBitmap).toHaveBeenCalledOnce());
    expect(store).not.toHaveBeenCalled();
    finishDecode?.({ width: 32, height: 16 });
    await expect(pending).resolves.toBe('image/png');
    expect(store).toHaveBeenCalledOnce();
    expect(store).toHaveBeenCalledWith('blob-1', expect.any(Blob));
  });

  it('never persists a malformed or undecodable payload', async () => {
    const store = vi.fn<(key: string, value: Blob) => Promise<void>>().mockResolvedValue(undefined);

    await expect(validateAndStoreAssetFile(buildGlb([], { version: 1 }), 'model', 'bad-glb', store)).rejects.toThrow('GLB 2.0');
    await expect(validateAndStoreAssetFile(png(), 'underlay', 'bad-image', store, {
      imageEnvironment: { createImageBitmap: vi.fn().mockRejectedValue(new Error('decode failed')) },
    })).rejects.toThrow('decode failed');
    expect(store).not.toHaveBeenCalled();
  });

  it('fails closed when no trustworthy image decoder exists', async () => {
    await expect(decodeImageBlob(png(), {})).rejects.toThrow('安全に検証できません');
  });
});
