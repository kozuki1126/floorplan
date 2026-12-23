import { afterEach, describe, expect, it, vi } from 'vitest';
import round14FixtureJson from '../../evidence/round14/fixtures/round14-34-zone.floorplan.json?raw';
import { createDefaultProject } from '../data/templates';
import { makeDocument, parseDocument } from './storage';
import { buildPlanSvg } from './planSvg';
import {
  buildPlanSvgAsync,
  DRAWING_PDF_PERFORMANCE_EVENT,
  PLAN_SVG_PERFORMANCE_EVENT,
  PlanSvgWorkerClient,
  type PlanExportTelemetry,
  type PlanExportTelemetryEventName,
  type PlanSvgWorkerLike,
} from './planSvgAsync';
import type { PlanExportWorkerRequest, PlanExportWorkerResponse } from './planSvgWorkerProtocol';

class ControlledWorker implements PlanSvgWorkerLike {
  onmessage: ((event: MessageEvent<PlanExportWorkerResponse>) => void) | null = null;
  onmessageerror: ((event: MessageEvent<unknown>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  readonly requests: PlanExportWorkerRequest[] = [];
  terminated = false;

  postMessage(message: PlanExportWorkerRequest): void {
    this.requests.push(structuredClone(message));
  }

  respond(id: number, svg: string, buildDurationMs = 12): void {
    this.onmessage?.({ data: { id, kind: 'svg', ok: true, svg, buildDurationMs } } as MessageEvent<PlanExportWorkerResponse>);
  }

  fail(id: number, message: string): void {
    this.onmessage?.({ data: { id, kind: 'svg', ok: false, message } } as MessageEvent<PlanExportWorkerResponse>);
  }

  respondPdf(id: number, buffer: ArrayBuffer): void {
    const data = structuredClone({
        id,
        kind: 'a3-pdf',
        ok: true,
        buffer,
        buildDurationMs: 20,
        rasterDurationMs: 35,
        pdfDurationMs: 18,
      } satisfies PlanExportWorkerResponse, { transfer: [buffer] });
    this.onmessage?.({ data } as MessageEvent<PlanExportWorkerResponse>);
  }

  respondWarmup(id: number, ok = true): void {
    const data: PlanExportWorkerResponse = ok
      ? { id, kind: 'warmup', ok: true, durationMs: 3 }
      : { id, kind: 'warmup', ok: false, message: 'no fonts' };
    this.onmessage?.({ data } as MessageEvent<PlanExportWorkerResponse>);
  }

  emitMessageError(): void {
    this.onmessageerror?.({ data: null } as MessageEvent<unknown>);
  }

  terminate(): void {
    this.terminated = true;
  }
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('plan SVG async boundary', () => {
  it('keeps concurrent worker responses correlated even when they finish out of order', async () => {
    const worker = new ControlledWorker();
    const client = new PlanSvgWorkerClient(worker);
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const ground = client.build(document, { levelId: 'level_ground' });
    const upper = client.build(document, { levelId: 'level_upper' });

    expect(worker.requests.map((request) => request.id)).toEqual([1, 2]);
    worker.respond(2, '<svg id="upper"/>');
    worker.respond(1, '<svg id="ground"/>');
    await expect(ground).resolves.toBe('<svg id="ground"/>');
    await expect(upper).resolves.toBe('<svg id="upper"/>');
  });

  it('warms the worker once, sharing the in-flight request, without blocking exports', async () => {
    const worker = new ControlledWorker();
    const client = new PlanSvgWorkerClient(worker);
    const first = client.prewarm();
    const second = client.prewarm();
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const svg = client.build(document, {});

    expect(second).toBe(first);
    expect(worker.requests.map((request) => request.kind)).toEqual(['warmup', 'svg']);
    worker.respond(2, '<svg id="after-warmup"/>');
    await expect(svg).resolves.toBe('<svg id="after-warmup"/>');
    worker.respondWarmup(1);
    await expect(first).resolves.toBeUndefined();
    expect(worker.terminated).toBe(false);
  });

  it('rejects only the warm-up request when warm-up fails', async () => {
    const worker = new ControlledWorker();
    const client = new PlanSvgWorkerClient(worker);
    const warmup = client.prewarm();
    worker.respondWarmup(1, false);
    await expect(warmup).rejects.toThrow('no fonts');
    expect(worker.terminated).toBe(false);
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const svg = client.build(document, {});
    worker.respond(2, '<svg/>');
    await expect(svg).resolves.toBe('<svg/>');
  });

  it('propagates worker build failures without falling back to a main-thread build', async () => {
    const worker = new ControlledWorker();
    const client = new PlanSvgWorkerClient(worker);
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const pending = client.build(document, {});
    worker.fail(1, 'deterministic worker failure');
    await expect(pending).rejects.toThrow('deterministic worker failure');
  });

  it('returns the transferred A3 PDF bytes through the same correlated worker', async () => {
    const worker = new ControlledWorker();
    const client = new PlanSvgWorkerClient(worker);
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const expected = new Uint8Array([0x25, 0x50, 0x44, 0x46]).buffer;
    const pending = client.buildDrawingPdf(document, { levelId: 'level_ground' }, 'D:20260810000000+00\'00\'', {
      fileId: '0123456789abcdef0123456789abcdef',
      title: 'A3 title',
      subject: 'A3 subject',
      keywords: 'stable identity',
      creator: 'floorplan v3.0',
    });

    expect(worker.requests[0]).toMatchObject({ id: 1, kind: 'a3-pdf', document, options: { levelId: 'level_ground' } });
    worker.respondPdf(1, expected);
    expect(expected.byteLength).toBe(0);
    const received = await pending;
    expect([...new Uint8Array(received)]).toEqual([0x25, 0x50, 0x44, 0x46]);
  });

  it('transmits grayscale A3 mode separately from the vector preview', async()=>{
    const worker=new ControlledWorker();
    const client=new PlanSvgWorkerClient(worker);
    const document=makeDocument(createDefaultProject('retail'),[],[],[]);
    const metadata={fileId:'0123456789abcdef0123456789abcdef',title:'gray',subject:'derived',keywords:'gray',creator:'floorplan v3.0'};
    const pending=client.buildDrawingPdf(document,{levelId:'level_ground',drawingScaleMode:'jis'},"D:20260810000000+00'00'",metadata,false,true);
    expect(worker.requests[0]).toMatchObject({kind:'a3-pdf',grayZoningPreview:true,options:{levelId:'level_ground',drawingScaleMode:'jis'}});
    expect(worker.requests[0]).not.toHaveProperty('vectorDimensionsPreview');
    worker.respondPdf(1,new Uint8Array([0x25,0x50,0x44,0x46]).buffer);
    expect([...new Uint8Array(await pending)]).toEqual([0x25,0x50,0x44,0x46]);
  });

  it('crosses a real structured-clone boundary without sharing mutable request state', async () => {
    const worker = new ControlledWorker();
    const client = new PlanSvgWorkerClient(worker);
    const document = parseDocument(round14FixtureJson)!;
    expect(document.zones).toHaveLength(34);
    const originalName = document.project.name;
    const pending = client.build(document, { levelId: 'level_ground', drawingScaleMode: 'jis' });

    document.project.name = 'mutated after postMessage';
    const request = worker.requests[0]!;
    expect(request.kind === 'svg' && request.document.project.name).toBe(originalName);
    expect(() => structuredClone(worker.requests[0])).not.toThrow();
    worker.respond(1, '<svg data-cloned="true"/>');
    await expect(pending).resolves.toContain('data-cloned');
  });

  it('publishes correlated SVG and PDF worker telemetry through a browser-independent sink', async () => {
    const events: Array<{ name: PlanExportTelemetryEventName; detail: PlanExportTelemetry }> = [];
    const worker = new ControlledWorker();
    const client = new PlanSvgWorkerClient(worker, {
      telemetrySink: (name, detail) => events.push({ name, detail }),
    });
    const document = makeDocument(createDefaultProject('retail'), [], [], []);

    const svg = client.build(document, {});
    worker.respond(1, '<svg/>', 12);
    await svg;
    const pdf = client.buildDrawingPdf(document, {}, 'D:20260810000000+00\'00\'', {
      fileId: '0123456789abcdef0123456789abcdef', title: 'A3', subject: 'scope', keywords: 'identity', creator: 'floorplan v3.0',
    });
    worker.respondPdf(2, new Uint8Array([1, 2, 3]).buffer);
    await pdf;

    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({ name: PLAN_SVG_PERFORMANCE_EVENT, detail: { requestId: 1, mode: 'worker', buildDurationMs: 12 } });
    expect(events[1]).toMatchObject({
      name: DRAWING_PDF_PERFORMANCE_EVENT,
      detail: { requestId: 2, mode: 'worker', buildDurationMs: 20, rasterDurationMs: 35, pdfDurationMs: 18 },
    });
    events.forEach(({ detail }) => {
      expect(detail.totalDurationMs).toBeGreaterThanOrEqual(0);
      expect(detail.coordinationDurationMs).toBeGreaterThanOrEqual(0);
    });
  });

  it('terminates and rejects all pending work on clone errors or a bounded timeout', async () => {
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const cloneWorker = new ControlledWorker();
    const cloneClient = new PlanSvgWorkerClient(cloneWorker);
    const clonePending = cloneClient.build(document, {});
    cloneWorker.emitMessageError();
    await expect(clonePending).rejects.toThrow('could not be cloned');
    expect(cloneWorker.terminated).toBe(true);

    vi.useFakeTimers();
    const stalledWorker = new ControlledWorker();
    const stalledClient = new PlanSvgWorkerClient(stalledWorker, { requestTimeoutMs: 25 });
    const stalled = stalledClient.build(document, {});
    const stalledRejection = expect(stalled).rejects.toThrow('exceeded 25ms');
    await vi.advanceTimersByTimeAsync(25);
    await stalledRejection;
    expect(stalledWorker.terminated).toBe(true);
  });

  it('fails closed before inspecting document data when a browser has no Worker', async () => {
    vi.stubGlobal('window', { dispatchEvent: vi.fn() });
    vi.stubGlobal('Worker', undefined);
    const poisoned = Object.defineProperty({}, 'project', {
      get: () => { throw new Error('main-thread SVG build was selected'); },
    });

    await expect(buildPlanSvgAsync(poisoned as never, {})).rejects.toThrow('Workerを利用できません');
  });

  it('uses the explicitly named synchronous test fallback with byte-identical output outside a browser', async () => {
    const document = makeDocument(createDefaultProject('retail'), [], [], []);
    const options = { levelId: document.levels[0]?.id, drawingScaleMode: 'jis' as const };
    await expect(buildPlanSvgAsync(document, options)).resolves.toBe(buildPlanSvg(document, options));
  });
});
