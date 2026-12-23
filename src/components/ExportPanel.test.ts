import { afterEach, describe, expect, it, vi } from 'vitest';
import { yieldToExportPaint } from './ExportPanel';

describe('ExportPanel paint barrier', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('crosses one complete animation frame before synchronous export work resumes', async () => {
    const callbacks: FrameRequestCallback[] = [];
    const requestFrame = vi.fn((callback: FrameRequestCallback) => {
      callbacks.push(callback);
      return callbacks.length;
    });
    vi.stubGlobal('requestAnimationFrame', requestFrame);

    let resumed = false;
    const barrier = yieldToExportPaint().then(() => { resumed = true; });
    expect(requestFrame).toHaveBeenCalledTimes(1);
    expect(resumed).toBe(false);

    callbacks.shift()?.(0);
    await Promise.resolve();
    expect(requestFrame).toHaveBeenCalledTimes(2);
    expect(resumed).toBe(false);

    callbacks.shift()?.(16);
    await barrier;
    expect(resumed).toBe(true);
  });
});
