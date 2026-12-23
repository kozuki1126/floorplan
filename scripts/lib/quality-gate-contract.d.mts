export type QualityGateScenarioId = 'presentation-cold' | 'work-warm' | 'presentation-warm';
export type QualityGateMetric = 'feedback' | 'core' | 'enhanced';

export type QualityGateSample = {
  cohort: number;
  scenario: QualityGateScenarioId;
  attempt: number;
  status: 'complete' | 'timeout' | 'failed';
  direction: string;
  milestonesMs: Record<QualityGateMetric, number>;
  observerMilestonesMs: Record<QualityGateMetric, number>;
  transitionStartSkewMs: number;
  pipelineVariant: string;
  pipelineVariantProvenance: 'app-dataset' | 'inferred-legacy';
  subphasesMs: Record<string, number>;
  phaseAccounting: {
    policy: string;
    pipelineVariant: string;
    phaseKeys: string[];
    summedMs: number;
    headlineEnhancedMs: number;
    unattributedMs: number;
  };
  longTasks: {
    observerSupported: boolean;
    count: number;
    totalDurationMs: number;
    maximumDurationMs: number;
  };
  telemetry: { renderingIntent: string; qualityStage: string };
  console: { warnings: unknown[]; errors: unknown[] };
};

export type QualityGateRun = {
  contract: { id: string; version: number; cohortCount: number };
  gateEligible: boolean;
  build: { sha256: string };
  server?: { ownedProcess: boolean; documentSha256: string };
  cohorts: Array<{
    cohort: number;
    buildSha256: string;
    isolation: {
      freshProfile: boolean;
      newBrowserProcess: boolean;
      cacheDisabled: boolean;
      storageCleared: boolean;
      serviceWorkersCleared: boolean;
      gpuShaderDiskCacheDisabled: boolean;
      browserProcessId: number;
      profileId: string;
    };
    bootstrapConsole?: { warnings: unknown[]; errors: unknown[] };
    browser?: { gpu?: { devices?: unknown[] } };
    gpuCompilerAdvisories?: unknown[];
    gpuCompilerAdvisoryCount?: number;
    samples: QualityGateSample[];
  }>;
};

export const QUALITY_GATE_CONTRACT: Readonly<{
  id: string;
  version: number;
  cohortCount: number;
  viewport: Readonly<{ width: number; height: number; deviceScaleFactor: number }>;
  timeoutMs: number;
  thresholdsMs: Readonly<Record<QualityGateMetric | 'maximumLongTask', number>>;
  maximumObserverSkewMs: number;
  maximumTransitionStartSkewMs: number;
  scenarioOrder: readonly QualityGateScenarioId[];
  scenarios: Readonly<Record<QualityGateScenarioId, Readonly<{
    direction: string;
    expectedIntent: string;
    allowedPipelineVariants: readonly string[];
  }>>>;
  pipelineVariants: Readonly<Record<string, Readonly<{
    expectedStage: string;
    requiredSubphases: readonly string[];
    forbiddenLegacySubphases: readonly string[];
    accounting: string;
  }>>>;
}>;

export const ROUND12_REFERENCE_OBSERVATIONS: Readonly<Record<string, unknown>>;
export function isStrictGpuCompilerAdvisory(entry: unknown): boolean;

export type QualityGateEvaluation = Readonly<{
  pass: boolean;
  invalid: boolean;
  aggregation?: string;
  violations: readonly Readonly<{
    code: string;
    kind: 'contract' | 'gate';
    message: string;
    context: Readonly<Record<string, unknown>>;
  }>[];
  scenarios: Readonly<Record<string, Readonly<{
    samples: number;
    aggregation: string;
    worst: Readonly<Record<QualityGateMetric | 'maximumLongTask', Readonly<{ value: number; cohort: number }>>>;
    thresholdPass: Readonly<Record<QualityGateMetric | 'maximumLongTask', boolean>>;
    pass: boolean;
  }>>>;
}>;

export function evaluateQualityGate(
  run: QualityGateRun | null | undefined,
  contract?: typeof QUALITY_GATE_CONTRACT,
): QualityGateEvaluation;
