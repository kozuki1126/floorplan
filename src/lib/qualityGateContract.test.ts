import { describe, expect, it } from 'vitest';
import {
  evaluateQualityGate,
  isStrictGpuCompilerAdvisory,
  QUALITY_GATE_CONTRACT,
  type QualityGateRun,
  type QualityGateSample,
  type QualityGateScenarioId,
} from '../../scripts/lib/quality-gate-contract.mjs';

function sample(cohort: number, scenario: QualityGateScenarioId): QualityGateSample {
  const definition = QUALITY_GATE_CONTRACT.scenarios[scenario];
  const pipelineVariant = scenario === 'work-warm' ? 'fast-scene-v1' : 'single-full-candidate-v1';
  const pipelineDefinition = QUALITY_GATE_CONTRACT.pipelineVariants[pipelineVariant];
  const milestonesMs = scenario === 'presentation-cold'
    ? { feedback: 18 + cohort, core: 620 + cohort, enhanced: 1_640 + cohort }
    : scenario === 'work-warm'
      ? { feedback: 14 + cohort, core: 410 + cohort, enhanced: 740 + cohort }
      : { feedback: 13 + cohort, core: 430 + cohort, enhanced: 1_420 + cohort };
  return {
    cohort,
    scenario,
    attempt: 1,
    status: 'complete',
    direction: definition.direction,
    milestonesMs,
    observerMilestonesMs: {
      feedback: milestonesMs.feedback + 1,
      core: milestonesMs.core + 1,
      enhanced: milestonesMs.enhanced + 1,
    },
    transitionStartSkewMs: 1,
    pipelineVariant,
    pipelineVariantProvenance: 'app-dataset',
    subphasesMs: Object.fromEntries(pipelineDefinition.requiredSubphases.map((phase, index) => [phase, 10 + index])),
    phaseAccounting: {
      policy: pipelineDefinition.accounting,
      pipelineVariant,
      phaseKeys: [...pipelineDefinition.requiredSubphases],
      summedMs: pipelineDefinition.requiredSubphases.reduce((sum, _phase, index) => sum + 10 + index, 0),
      headlineEnhancedMs: milestonesMs.enhanced,
      unattributedMs: milestonesMs.enhanced - pipelineDefinition.requiredSubphases.reduce((sum, _phase, index) => sum + 10 + index, 0),
    },
    longTasks: {
      observerSupported: true,
      count: 1,
      totalDurationMs: 64,
      maximumDurationMs: 64,
    },
    telemetry: {
      renderingIntent: definition.expectedIntent,
      qualityStage: pipelineDefinition.expectedStage,
    },
    console: { warnings: [], errors: [] },
  };
}

function validRun(): QualityGateRun {
  return {
    contract: {
      id: QUALITY_GATE_CONTRACT.id,
      version: QUALITY_GATE_CONTRACT.version,
      cohortCount: QUALITY_GATE_CONTRACT.cohortCount,
    },
    gateEligible: true,
    build: { sha256: 'a'.repeat(64) },
    server: { ownedProcess: true, documentSha256: 'a'.repeat(64) },
    cohorts: [1, 2, 3].map((cohort) => ({
      cohort,
      buildSha256: 'a'.repeat(64),
      isolation: {
        freshProfile: true,
        newBrowserProcess: true,
        cacheDisabled: true,
        storageCleared: true,
        serviceWorkersCleared: true,
        gpuShaderDiskCacheDisabled: true,
        browserProcessId: 10_000 + cohort,
        profileId: `profile-${cohort}-unique`,
      },
      browser: { gpu: { devices: [] } },
      gpuCompilerAdvisories: [],
      gpuCompilerAdvisoryCount: 0,
      samples: QUALITY_GATE_CONTRACT.scenarioOrder.map((scenario) => sample(cohort, scenario)),
    })),
  };
}

describe('quality gate measurement contract', () => {
  it('accepts exactly three isolated, complete cohorts and reports the maximum rather than a median', () => {
    const result = evaluateQualityGate(validRun());

    expect(result.pass).toBe(true);
    expect(result.invalid).toBe(false);
    expect(result.aggregation).toBe('maximum-of-all-required-samples');
    expect(result.scenarios['presentation-cold']?.worst.enhanced).toEqual({ value: 1_643, cohort: 3 });
  });

  it('fails the whole gate when only the third run exceeds a threshold', () => {
    const run = validRun();
    run.cohorts[2]!.samples[0]!.milestonesMs.enhanced = 2_000.1;
    run.cohorts[2]!.samples[0]!.observerMilestonesMs.enhanced = 2_001;
    run.cohorts[2]!.samples[0]!.phaseAccounting.unattributedMs += 2_000.1 - run.cohorts[2]!.samples[0]!.phaseAccounting.headlineEnhancedMs;
    run.cohorts[2]!.samples[0]!.phaseAccounting.headlineEnhancedMs = 2_000.1;

    const result = evaluateQualityGate(run);
    expect(result.pass).toBe(false);
    expect(result.invalid).toBe(false);
    expect(result.scenarios['presentation-cold']?.worst.enhanced).toEqual({ value: 2_000.1, cohort: 3 });
    expect(result.violations.some(({ code }) => code === 'threshold.enhanced')).toBe(true);
  });

  it('rejects dropped samples, reordered scenarios, and retry laundering as invalid evidence', () => {
    const run = validRun();
    run.cohorts[0]!.samples.shift();
    run.cohorts[1]!.samples.reverse();
    run.cohorts[2]!.samples[0]!.attempt = 2;

    const result = evaluateQualityGate(run);
    expect(result.pass).toBe(false);
    expect(result.invalid).toBe(true);
    expect(result.violations.map(({ code }) => code)).toEqual(expect.arrayContaining([
      'samples.count',
      'samples.order',
      'samples.retry',
      'scenario.coverage',
    ]));
  });

  it('rejects process/profile reuse and any weakened cold-isolation claim', () => {
    const run = validRun();
    run.cohorts[1]!.isolation.browserProcessId = run.cohorts[0]!.isolation.browserProcessId;
    run.cohorts[2]!.isolation.profileId = run.cohorts[0]!.isolation.profileId;
    run.cohorts[0]!.isolation.cacheDisabled = false;

    const result = evaluateQualityGate(run);
    expect(result.invalid).toBe(true);
    expect(result.violations.map(({ code }) => code)).toEqual(expect.arrayContaining([
      'isolation.process-reuse',
      'isolation.profile-reuse',
      'isolation.cacheDisabled',
    ]));
  });

  it('rejects stale app telemetry by comparing it with an independent mutation clock', () => {
    const run = validRun();
    run.cohorts[0]!.samples[0]!.observerMilestonesMs.enhanced += QUALITY_GATE_CONTRACT.maximumObserverSkewMs + 1;

    const result = evaluateQualityGate(run);
    expect(result.invalid).toBe(true);
    expect(result.violations.some(({ code }) => code === 'samples.observer-skew')).toBe(true);
  });

  it('rejects missing/zero-filled subphase evidence and console noise even when headline timings pass', () => {
    const run = validRun();
    delete run.cohorts[0]!.samples[0]!.subphasesMs.enhancementCompileMs;
    run.cohorts[0]!.samples[0]!.subphasesMs.detailedBuildMs = 0;
    run.cohorts[1]!.samples[1]!.console.warnings.push('WebGL fallback');

    const result = evaluateQualityGate(run);
    expect(result.pass).toBe(false);
    expect(result.invalid).toBe(true);
    expect(result.violations.map(({ code }) => code)).toEqual(expect.arrayContaining([
      'samples.subphase',
      'samples.console',
    ]));
  });

  it('fails a post-feedback main-thread stall above 100 ms and invalidates unsupported observers', () => {
    const blocked = validRun();
    blocked.cohorts[2]!.samples[0]!.longTasks.maximumDurationMs = 100.1;
    blocked.cohorts[2]!.samples[0]!.longTasks.totalDurationMs = 100.1;
    const blockedResult = evaluateQualityGate(blocked);
    expect(blockedResult.pass).toBe(false);
    expect(blockedResult.invalid).toBe(false);
    expect(blockedResult.violations.some(({ code }) => code === 'threshold.maximum-long-task')).toBe(true);

    const unsupported = validRun();
    unsupported.cohorts[0]!.samples[0]!.longTasks.observerSupported = false;
    const unsupportedResult = evaluateQualityGate(unsupported);
    expect(unsupportedResult.invalid).toBe(true);
    expect(unsupportedResult.violations.some(({ code }) => code === 'samples.long-task-evidence')).toBe(true);
  });

  it('marks diagnostic cohort counts ineligible instead of allowing an accidental green release', () => {
    const run = validRun();
    run.gateEligible = false;
    run.contract.cohortCount = 1;
    run.cohorts = run.cohorts.slice(0, 1);

    const result = evaluateQualityGate(run);
    expect(result.pass).toBe(false);
    expect(result.invalid).toBe(true);
    expect(result.violations.map(({ code }) => code)).toEqual(expect.arrayContaining([
      'contract.cohort-count',
      'run.not-eligible',
      'cohorts.count',
    ]));
  });

  it('separates only pure X4122 GPU advisories and rejects any mixed compiler warning', () => {
    const exact = {
      source: 'Runtime.consoleAPICalled',
      level: 'warning',
      text: 'THREE.WebGLProgram: Program Info Log: (210,81-129): warning X4122: sum cannot be represented accurately in double precision\n(209,37-61): warning X4122: value cannot be represented accurately in double precision\n\0',
    };
    expect(isStrictGpuCompilerAdvisory(exact)).toBe(true);
    expect(isStrictGpuCompilerAdvisory({ ...exact, text: `${exact.text}\nwarning X9999: real shader fault` })).toBe(false);
    expect(isStrictGpuCompilerAdvisory({ ...exact, source: 'Log.entryAdded' })).toBe(false);

    const run = validRun();
    run.cohorts[0]!.gpuCompilerAdvisories = [{ ...exact, text: `${exact.text}\nERROR: link failed` }];
    run.cohorts[0]!.gpuCompilerAdvisoryCount = 1;
    const result = evaluateQualityGate(run);
    expect(result.invalid).toBe(true);
    expect(result.violations.some(({ code }) => code === 'cohort.gpu-advisories')).toBe(true);
  });
});
