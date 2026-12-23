import type { InteractionMode } from './renderingPolicy';

export type InteractionModeTransitionTiming = Readonly<{
  generation: number;
  from: InteractionMode;
  to: InteractionMode;
  startedAt: number;
}>;

export type BoundQualityTransitionTiming = InteractionModeTransitionTiming & Readonly<{
  qualityKey: string;
}>;

export type QualityTransitionMilestone = 'feedback-frame' | 'core-ready' | 'enhanced-ready';
export type RenderedQualityMilestoneStage = 'fast' | 'detailed-core' | 'detailed-enhanced' | 'detailed-final';

export const QUALITY_TRANSITION_DATA_ATTRIBUTES = Object.freeze({
  'feedback-frame': 'data-quality-feedback-frame-ms',
  'core-ready': 'data-quality-core-ready-ms',
  'enhanced-ready': 'data-quality-enhanced-ready-ms',
} satisfies Readonly<Record<QualityTransitionMilestone, string>>);

export const OPTIMISTIC_QUALITY_TRANSITION_DATA_ATTRIBUTES = Object.freeze({
  startedAt: 'data-quality-optimistic-started-at',
  direction: 'data-quality-optimistic-direction',
} as const);

type QualityTransitionAttributeTarget = Pick<Element, 'getAttribute' | 'setAttribute' | 'removeAttribute'>;
type InteractionTransitionGuardTarget = Pick<HTMLElement, 'inert' | 'dataset' | 'setAttribute' | 'removeAttribute'>;

export function captureInteractionModeTransitionStart(): number {
  return performance.now();
}

export function engageInteractionTransitionGuard(
  target: InteractionTransitionGuardTarget,
  generation: number,
): void {
  target.inert = true;
  target.setAttribute('aria-busy', 'true');
  target.dataset.interactionTransitionGuard = String(generation);
}

export function releaseInteractionTransitionGuard(
  target: InteractionTransitionGuardTarget,
  generation: number,
): boolean {
  if (target.dataset.interactionTransitionGuard !== String(generation)) return false;
  target.inert = false;
  target.removeAttribute('aria-busy');
  delete target.dataset.interactionTransitionGuard;
  return true;
}

export function resetQualityTransitionMilestoneAttributes(
  target: Pick<Element, 'removeAttribute'>,
): void {
  for (const attribute of Object.values(QUALITY_TRANSITION_DATA_ATTRIBUTES)) {
    target.removeAttribute(attribute);
  }
}

/**
 * Record the first frame that visibly commits the Header's optimistic mode state. Detailed core
 * readiness is deliberately excluded: it is recorded only after its own WebGL render succeeds.
 */
export function recordOptimisticQualityTransitionFrame(
  target: QualityTransitionAttributeTarget,
  from: InteractionMode,
  to: InteractionMode,
  startedAt: number,
  paintedAt: number,
): boolean {
  if (!Number.isFinite(startedAt) || !Number.isFinite(paintedAt) || paintedAt < startedAt) return false;
  target.setAttribute(OPTIMISTIC_QUALITY_TRANSITION_DATA_ATTRIBUTES.startedAt, String(startedAt));
  target.setAttribute(OPTIMISTIC_QUALITY_TRANSITION_DATA_ATTRIBUTES.direction, `${from}-to-${to}`);
  const elapsed = formatQualityTransitionElapsedMs(paintedAt - startedAt);
  target.setAttribute(QUALITY_TRANSITION_DATA_ATTRIBUTES['feedback-frame'], elapsed);

  return true;
}

/** Preserve a matching Header paint when ThreePreview binds the transition generation later. */
export function preserveMatchingOptimisticQualityTransition(
  target: QualityTransitionAttributeTarget,
  timing: BoundQualityTransitionTiming,
): Readonly<{ feedbackFrameMs?: string }> {
  const optimisticStartedAt = Number(target.getAttribute(OPTIMISTIC_QUALITY_TRANSITION_DATA_ATTRIBUTES.startedAt));
  const optimisticDirection = target.getAttribute(OPTIMISTIC_QUALITY_TRANSITION_DATA_ATTRIBUTES.direction);
  const matches = Number.isFinite(optimisticStartedAt)
    && optimisticStartedAt === timing.startedAt
    && optimisticDirection === `${timing.from}-to-${timing.to}`;
  const preserved = matches ? {
    feedbackFrameMs: target.getAttribute(QUALITY_TRANSITION_DATA_ATTRIBUTES['feedback-frame']) ?? undefined,
  } : {};
  target.removeAttribute(OPTIMISTIC_QUALITY_TRANSITION_DATA_ATTRIBUTES.startedAt);
  target.removeAttribute(OPTIMISTIC_QUALITY_TRANSITION_DATA_ATTRIBUTES.direction);
  return Object.freeze(preserved);
}

export function createInteractionModeTransitionTiming(
  generation: number,
  from: InteractionMode,
  to: InteractionMode,
  startedAt: number,
): InteractionModeTransitionTiming {
  return Object.freeze({ generation, from, to, startedAt });
}

export function bindQualityTransitionTiming(
  timing: InteractionModeTransitionTiming,
  qualityKey: string,
): BoundQualityTransitionTiming {
  return Object.freeze({ ...timing, qualityKey });
}

export function qualityTransitionElapsedMs(
  timing: BoundQualityTransitionTiming | null,
  expectedGeneration: number | undefined,
  expectedMode: InteractionMode,
  expectedQualityKey: string,
  now: number,
): number | null {
  if (
    !timing
    || expectedGeneration === undefined
    || timing.generation !== expectedGeneration
    || timing.to !== expectedMode
    || timing.qualityKey !== expectedQualityKey
    || !Number.isFinite(timing.startedAt)
    || !Number.isFinite(now)
    || now < timing.startedAt
  ) return null;
  return now - timing.startedAt;
}

export function qualityReadyMilestonesForStage(
  stage: RenderedQualityMilestoneStage,
): readonly Exclude<QualityTransitionMilestone, 'feedback-frame'>[] {
  if (stage === 'detailed-core') return ['core-ready'];
  if (stage === 'detailed-enhanced') return ['enhanced-ready'];
  // Fast/editing has no enhancement pass. A detailed-final candidate has already completed every
  // upload/compile preparation before its first frame. Their first successful render therefore
  // proves both readiness levels without inventing an intermediate milestone.
  return ['core-ready', 'enhanced-ready'];
}

export function formatQualityTransitionElapsedMs(elapsedMs: number): string {
  return elapsedMs.toFixed(1);
}
