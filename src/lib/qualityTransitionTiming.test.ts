import { describe, expect, it, vi } from 'vitest';
import {
  bindQualityTransitionTiming,
  captureInteractionModeTransitionStart,
  createInteractionModeTransitionTiming,
  engageInteractionTransitionGuard,
  formatQualityTransitionElapsedMs,
  OPTIMISTIC_QUALITY_TRANSITION_DATA_ATTRIBUTES,
  preserveMatchingOptimisticQualityTransition,
  QUALITY_TRANSITION_DATA_ATTRIBUTES,
  qualityReadyMilestonesForStage,
  qualityTransitionElapsedMs,
  recordOptimisticQualityTransitionFrame,
  releaseInteractionTransitionGuard,
  resetQualityTransitionMilestoneAttributes,
} from './qualityTransitionTiming';

describe('quality transition SLA timing', () => {
  const clickTiming = createInteractionModeTransitionTiming(12, 'editing', 'viewing', 1_000.25);
  const boundTiming = bindQualityTransitionTiming(clickTiming, 'viewing:detailed:visualization');

  it('captures the origin from performance.now at the Header action boundary', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(987.654);
    expect(captureInteractionModeTransitionStart()).toBe(987.654);
    now.mockRestore();
  });

  it('preserves the Header click timestamp and binds it to one quality generation', () => {
    expect(clickTiming).toEqual({
      generation: 12,
      from: 'editing',
      to: 'viewing',
      startedAt: 1_000.25,
    });
    expect(boundTiming).toEqual({
      ...clickTiming,
      qualityKey: 'viewing:detailed:visualization',
    });
    expect(Object.isFrozen(clickTiming)).toBe(true);
    expect(Object.isFrozen(boundTiming)).toBe(true);
  });

  it('returns click-to-milestone elapsed time only for the matching generation, mode, and quality key', () => {
    expect(qualityTransitionElapsedMs(
      boundTiming,
      12,
      'viewing',
      'viewing:detailed:visualization',
      1_041.5,
    )).toBe(41.25);

    expect(qualityTransitionElapsedMs(boundTiming, 11, 'viewing', boundTiming.qualityKey, 1_041.5)).toBeNull();
    expect(qualityTransitionElapsedMs(boundTiming, 12, 'editing', boundTiming.qualityKey, 1_041.5)).toBeNull();
    expect(qualityTransitionElapsedMs(boundTiming, 12, 'viewing', 'viewing:fast:default', 1_041.5)).toBeNull();
  });

  it('rejects missing, non-finite, and pre-click samples', () => {
    expect(qualityTransitionElapsedMs(null, 12, 'viewing', boundTiming.qualityKey, 1_041.5)).toBeNull();
    expect(qualityTransitionElapsedMs(boundTiming, undefined, 'viewing', boundTiming.qualityKey, 1_041.5)).toBeNull();
    expect(qualityTransitionElapsedMs(boundTiming, 12, 'viewing', boundTiming.qualityKey, Number.NaN)).toBeNull();
    expect(qualityTransitionElapsedMs(boundTiming, 12, 'viewing', boundTiming.qualityKey, 999)).toBeNull();
  });

  it('exposes stable machine-readable milestone attributes and formats sub-millisecond precision', () => {
    expect(QUALITY_TRANSITION_DATA_ATTRIBUTES).toEqual({
      'feedback-frame': 'data-quality-feedback-frame-ms',
      'core-ready': 'data-quality-core-ready-ms',
      'enhanced-ready': 'data-quality-enhanced-ready-ms',
    });
    expect(formatQualityTransitionElapsedMs(41.25)).toBe('41.3');
  });

  it('clears all prior SLA milestones at the start of every new transition generation', () => {
    const removed: string[] = [];
    resetQualityTransitionMilestoneAttributes({ removeAttribute: (name) => { removed.push(name); } });
    expect(removed).toEqual(Object.values(QUALITY_TRANSITION_DATA_ATTRIBUTES));
  });

  it('maps successful rendered stages to readiness milestones for both transition directions', () => {
    expect(qualityReadyMilestonesForStage('detailed-core')).toEqual(['core-ready']);
    expect(qualityReadyMilestonesForStage('detailed-enhanced')).toEqual(['enhanced-ready']);
    expect(qualityReadyMilestonesForStage('detailed-final')).toEqual(['core-ready', 'enhanced-ready']);
    expect(qualityReadyMilestonesForStage('fast')).toEqual(['core-ready', 'enhanced-ready']);
  });

  it('records the Header paint without overstating retained fast geometry as detailed core', () => {
    const attributes = new Map<string, string>([
      ['data-quality-stage', 'fast'],
      ['data-quality-build-stage', 'rendered'],
      ['data-rendered-quality-key', 'editing:fast:work'],
    ]);
    const target = {
      getAttribute: (name: string) => attributes.get(name) ?? null,
      setAttribute: (name: string, value: string) => { attributes.set(name, value); },
      removeAttribute: (name: string) => { attributes.delete(name); },
    } as unknown as Element;

    expect(recordOptimisticQualityTransitionFrame(target, 'editing', 'viewing', 1_000, 1_016.25)).toBe(true);
    expect(attributes.get(QUALITY_TRANSITION_DATA_ATTRIBUTES['feedback-frame'])).toBe('16.3');
    expect(attributes.has(QUALITY_TRANSITION_DATA_ATTRIBUTES['core-ready'])).toBe(false);

    const preserved = preserveMatchingOptimisticQualityTransition(target, boundTiming);
    expect(preserved).toEqual({});
    expect(attributes.has(OPTIMISTIC_QUALITY_TRANSITION_DATA_ATTRIBUTES.startedAt)).toBe(false);
  });

  it('preserves only optimistic milestones matching the bound timestamp and direction', () => {
    const attributes = new Map<string, string>([
      [OPTIMISTIC_QUALITY_TRANSITION_DATA_ATTRIBUTES.startedAt, '1000.25'],
      [OPTIMISTIC_QUALITY_TRANSITION_DATA_ATTRIBUTES.direction, 'editing-to-viewing'],
      [QUALITY_TRANSITION_DATA_ATTRIBUTES['feedback-frame'], '12.4'],
    ]);
    const target = {
      getAttribute: (name: string) => attributes.get(name) ?? null,
      setAttribute: (name: string, value: string) => { attributes.set(name, value); },
      removeAttribute: (name: string) => { attributes.delete(name); },
    } as unknown as Element;

    expect(preserveMatchingOptimisticQualityTransition(target, boundTiming)).toEqual({
      feedbackFrameMs: '12.4',
    });
  });

  it('keeps the workspace inert until the matching concurrent transition commits', () => {
    const attributes = new Map<string, string>();
    const target = {
      inert: false,
      dataset: {} as DOMStringMap,
      setAttribute(name: string, value: string) { attributes.set(name, value); },
      removeAttribute(name: string) { attributes.delete(name); },
    };

    engageInteractionTransitionGuard(target, 7);
    expect(target.inert).toBe(true);
    expect(attributes.get('aria-busy')).toBe('true');
    expect(releaseInteractionTransitionGuard(target, 6)).toBe(false);
    expect(target.inert).toBe(true);
    expect(releaseInteractionTransitionGuard(target, 7)).toBe(true);
    expect(target.inert).toBe(false);
    expect(attributes.has('aria-busy')).toBe(false);
  });
});
