import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Group, MeshBasicMaterial, PerspectiveCamera, Scene, type Material, type WebGLRenderer } from 'three';
import { guardedShaderCompile } from './guardedShaderCompile';

type Program = { isReady: () => boolean };
type MaterialProperties = { currentProgram?: Program };
function rig(khr: boolean, initiallyReady = false) {
  const root = new Group(), target = new Scene(), camera = new PerspectiveCamera();
  const material = new MeshBasicMaterial();
  let ready = initiallyReady, lost = false, current = true;
  const currentProgram = { isReady: vi.fn(() => ready) };
  const values = new Map<Material, MaterialProperties>([[material, { currentProgram }]]);
  const properties = {
    has: vi.fn((m: Material) => values.has(m)),
    get: vi.fn((m: Material) => {
      if (!values.has(m)) values.set(m, {});  // r185 WebGLProperties.get semantics
      return values.get(m);
    }),
  };
  const compile = vi.fn(() => new Set([material]));
  const extensions = { get: vi.fn(() => khr ? {} : null) };
  const context = { isContextLost: vi.fn(() => lost) };
  const renderer = { compile, properties, extensions, getContext: () => context } as unknown as WebGLRenderer;
  return { root, target, camera, material, currentProgram, values, properties, compile, renderer,
    ready: () => {ready = true;}, loseContext: () => {lost = true;}, invalidate: () => {current = false;},
    start: () => guardedShaderCompile(renderer, root, camera, target, () => current),
  };
}

// Minimal deterministic behavioral reproducer of upstream 0.185.1
// WebGLRenderer.compileAsync's unguarded timer. Not actual WebGL or full app proof.
function upstreamPollReproducer(r: ReturnType<typeof rig>) {
  const materials = r.compile();
  return new Promise<void>(resolve => {
    const poll = () => {
      materials.forEach(material => {
        const program = r.properties.get(material)!.currentProgram!;
        if (program.isReady()) materials.delete(material);
      });
      if (materials.size === 0) resolve();
      else setTimeout(poll, 10);
    };
    setTimeout(poll, 10);
  });
}

describe('scratch shader compile timer lifecycle (not app integration)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });

  it('reproduces upstream missing-program TypeError after material properties disappear before a delayed poll', () => {
    const r = rig(false);
    void upstreamPollReproducer(r);
    r.values.delete(r.material);
    expect(() => vi.advanceTimersByTime(10)).toThrow(/isReady/);
  });

  it('rejects on the same lifecycle sequence instead of emitting an uncaught timer error', async () => {
    const r = rig(false);
    const promise = r.start();
    const assertion = expect(promise).rejects.toMatchObject({ reason: 'material-unregistered', materialUuid: r.material.uuid });
    expect(r.compile).toHaveBeenCalledWith(r.root, r.camera, r.target);
    r.values.delete(r.material);
    expect(() => vi.advanceTimersByTime(10)).not.toThrow();
    await assertion;
    expect(r.properties.get).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('never calls a missing currentProgram ready, even when property map survives', async () => {
    const r = rig(false);
    const assertion = expect(r.start()).rejects.toMatchObject({ reason: 'program-unavailable' });
    r.values.set(r.material, {});
    vi.advanceTimersByTime(10);
    await assertion;
    expect(vi.getTimerCount()).toBe(0);
  });

  it('preserves extension-dependent first poll, exact target and true completion', async () => {
    for (const khr of [false,true]) {
      const r = rig(khr);
      const done = vi.fn();
      const promise = r.start().then(done);
      expect(r.compile).toHaveBeenCalledOnce();
      expect(r.compile).toHaveBeenCalledWith(r.root,r.camera,r.target);
      expect(r.currentProgram.isReady).toHaveBeenCalledTimes(khr?1:0);
      vi.advanceTimersByTime(10); await Promise.resolve();
      expect(done).not.toHaveBeenCalled();
      r.ready(); vi.advanceTimersByTime(10);
      await promise;
      expect(done).toHaveBeenCalledWith(r.root);
      expect(vi.getTimerCount()).toBe(0);
    }
  });

  it('rejects stale consumer and lost context without marking materials ready', async () => {
    for (const [stop, reason] of [['invalidate','stale'],['loseContext','context-lost']] as const) {
      const r = rig(true);
      const assertion = expect(r.start()).rejects.toMatchObject({ reason });
      r[stop](); vi.advanceTimersByTime(10);
      await assertion;
      expect(r.currentProgram.isReady).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(0);
    }
  });

  it('rejects thrown poll and does not silently retry or certify readiness', async () => {
    const r = rig(false);
    r.currentProgram.isReady.mockImplementationOnce(() => { throw Error('poll failure'); });
    const assertion = expect(r.start()).rejects.toThrow('poll failure');
    vi.advanceTimersByTime(10);
    await assertion;
    expect(vi.getTimerCount()).toBe(0);
  });
});
