import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Cache, Group, Mesh, MeshStandardMaterial, Texture } from 'three';

const { parse } = vi.hoisted(() => ({ parse: vi.fn() }));
vi.mock('three/examples/jsm/loaders/GLTFLoader.js', () => ({
  GLTFLoader: class { parse(...args: unknown[]) { return parse(...args); } },
}));
import { validateAndStoreAssetFile } from './assetValidation';

class PrivateBitmap {
  close = vi.fn();
}
function glb() {
  const json = new TextEncoder().encode(JSON.stringify({ asset: { version: '2.0' }, scene: 0, scenes: [{}] }));
  const padded = Math.ceil(json.length / 4) * 4;
  const b = new Uint8Array(20 + padded);
  const v = new DataView(b.buffer);
  [0x46546c67, 2, b.length, padded, 0x4e4f534a].forEach((value, i) => v.setUint32(i * 4, value, true));
  b.fill(32, 20); b.set(json, 20);
  return new Blob([b], { type: 'model/gltf-binary' });
}
function texture(image: unknown) {
  return new Texture(image as HTMLImageElement);
}
function scenes() {
  const a = new Group(), b = new Group();
  const first = new PrivateBitmap(), second = new PrivateBitmap();
  // Both distinct Texture wrappers and a shared Source clone refer to the same image.
  const map = texture(first), shared = map.clone(), independent = texture(first);
  const nonBitmap = { close: vi.fn() };
  const mats = [
    new MeshStandardMaterial({ map, normalMap: shared }),
    new MeshStandardMaterial({ map: independent, roughnessMap: texture(second) }),
    new MeshStandardMaterial({ map: texture(nonBitmap) }),
  ];
  a.add(new Mesh(undefined, mats), new Mesh(undefined, mats[0]));
  b.add(new Mesh(undefined, mats[1]), new Mesh(undefined, mats[2]));
  return { first, second, nonBitmap, gltf: { scene: a, scenes: [a, b] } };
}
const store = vi.fn<(key: string, value: Blob) => Promise<void>>();
let originalCache: boolean;
beforeEach(() => {
  originalCache = Cache.enabled;
  Cache.enabled = false;
  parse.mockReset(); store.mockReset(); store.mockResolvedValue(undefined);
  vi.stubGlobal('ImageBitmap', PrivateBitmap);
});
afterEach(() => { Cache.enabled = originalCache; vi.unstubAllGlobals(); });
describe('validation-owned GLTF ImageBitmap lifecycle; no real browser or GPU', () => {
  it('closes unique native-class images once across all returned scenes before exact original Blob store', async () => {
    const { first, second, nonBitmap, gltf } = scenes();
    const file = glb(), bytes = new Uint8Array(await file.arrayBuffer());
    parse.mockImplementationOnce((_buffer, _path, success) => success(gltf));
    store.mockImplementationOnce(async (key, value) => {
      expect(key).toBe('private-model'); expect(value).toBe(file);
      expect(new Uint8Array(await value.arrayBuffer())).toEqual(bytes);
      expect(first.close).toHaveBeenCalledTimes(1); expect(second.close).toHaveBeenCalledTimes(1);
    });
    await expect(validateAndStoreAssetFile(file, 'model', 'private-model', store)).resolves.toBe('model/gltf-binary');
    expect(parse).toHaveBeenCalledOnce(); expect(store).toHaveBeenCalledOnce();
    expect(first.close).toHaveBeenCalledTimes(1); expect(second.close).toHaveBeenCalledTimes(1);
    expect(nonBitmap.close).not.toHaveBeenCalled();
  });
  it('late successful native parse after abort still closes unique returned images; never stores', async () => {
    const { first, second, nonBitmap, gltf } = scenes();
    let finish: (() => void) | undefined;
    parse.mockImplementationOnce((_buffer, _path, success) => { finish = () => success(gltf); });
    const controller = new AbortController();
    const result = validateAndStoreAssetFile(glb(), 'model', 'private-model', store, { signal: controller.signal });
    const rejected = expect(result).rejects.toMatchObject({ name: 'AbortError', message: 'GLB検証を中止しました' });
    await vi.waitFor(() => expect(finish).toBeTypeOf('function'));
    controller.abort(); await rejected;
    finish!();
    expect(first.close).toHaveBeenCalledTimes(1); expect(second.close).toHaveBeenCalledTimes(1);
    expect(nonBitmap.close).not.toHaveBeenCalled(); expect(store).not.toHaveBeenCalled();
  });
  it('late successful native parse after timeout still closes unique returned images; original timeout preserved', async () => {
    const { first, second, gltf } = scenes();
    let finish: (() => void) | undefined;
    parse.mockImplementationOnce((_buffer, _path, success) => { finish = () => success(gltf); });
    const result = validateAndStoreAssetFile(glb(), 'model', 'private-model', store, { glbEnvironment: { timeoutMs: 150 } });
    const rejected = expect(result).rejects.toThrow('150ms以内');
    await vi.waitFor(() => expect(finish).toBeTypeOf('function'), { interval: 5 });
    await rejected; finish!();
    expect(first.close).toHaveBeenCalledTimes(1); expect(second.close).toHaveBeenCalledTimes(1);
    expect(store).not.toHaveBeenCalled();
  });
  it.each(['before', 'after'] as const)('preserves potentially shared global cache images when enabled %s parse', async when => {
    const { first, second, nonBitmap, gltf } = scenes();
    if (when === 'before') Cache.enabled = true;
    parse.mockImplementationOnce((_buffer, _path, success) => {
      if (when === 'after') Cache.enabled = true;
      success(gltf);
    });
    await expect(validateAndStoreAssetFile(glb(), 'model', 'private-model', store)).resolves.toBe('model/gltf-binary');
    expect(first.close).not.toHaveBeenCalled(); expect(second.close).not.toHaveBeenCalled();
    expect(nonBitmap.close).not.toHaveBeenCalled(); expect(store).toHaveBeenCalledOnce();
  });
  it('preserves source error identity and never stores a rejected native parse', async () => {
    const error = new Error('loader source reject');
    parse.mockImplementationOnce((_buffer, _path, _success, reject) => reject(error));
    await expect(validateAndStoreAssetFile(glb(), 'model', 'private-model', store)).rejects.toBe(error);
    expect(store).not.toHaveBeenCalled();
  });
  it('does not invoke duck-typed close if browser native ImageBitmap class is unavailable', async () => {
    const { first, second, nonBitmap, gltf } = scenes();
    vi.stubGlobal('ImageBitmap', undefined);
    parse.mockImplementationOnce((_buffer, _path, success) => success(gltf));
    await expect(validateAndStoreAssetFile(glb(), 'model', 'private-model', store)).resolves.toBe('model/gltf-binary');
    expect(first.close).not.toHaveBeenCalled(); expect(second.close).not.toHaveBeenCalled();
    expect(nonBitmap.close).not.toHaveBeenCalled();
  });
});
