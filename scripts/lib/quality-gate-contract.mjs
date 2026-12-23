export const QUALITY_GATE_CONTRACT = Object.freeze({
  id: 'floorplan-quality-transition-gate',
  version: 1,
  cohortCount: 3,
  viewport: Object.freeze({ width: 1280, height: 720, deviceScaleFactor: 1 }),
  timeoutMs: 45_000,
  thresholdsMs: Object.freeze({
    feedback: 100,
    core: 1_000,
    enhanced: 2_000,
    maximumLongTask: 100,
  }),
  maximumObserverSkewMs: 50,
  maximumTransitionStartSkewMs: 25,
  scenarioOrder: Object.freeze([
    'presentation-cold',
    'work-warm',
    'presentation-warm',
  ]),
  scenarios: Object.freeze({
    'presentation-cold': Object.freeze({
      direction: 'editing-to-viewing',
      expectedIntent: 'viewing',
      allowedPipelineVariants: Object.freeze(['single-full-candidate-v1', 'progressive-double-candidate-v1']),
    }),
    'work-warm': Object.freeze({
      direction: 'viewing-to-editing',
      expectedIntent: 'editing',
      allowedPipelineVariants: Object.freeze(['fast-scene-v1']),
    }),
    'presentation-warm': Object.freeze({
      direction: 'editing-to-viewing',
      expectedIntent: 'viewing',
      allowedPipelineVariants: Object.freeze(['single-full-candidate-v1', 'progressive-double-candidate-v1']),
    }),
  }),
  pipelineVariants: Object.freeze({
    'single-full-candidate-v1': Object.freeze({
      expectedStage: 'detailed-final',
      requiredSubphases: Object.freeze([
        'detailedBuildMs',
        'enhancementUploadMs',
        'enhancementCompileMs',
        'detailedRenderMs',
      ]),
      forbiddenLegacySubphases: Object.freeze([
        'coreBuildMs', 'coreRenderMs', 'enhancedBuildMs', 'enhancedRenderMs', 'enhancementPrewarmMs',
      ]),
      accounting: 'non-overlapping-top-level-wall-durations',
    }),
    'progressive-double-candidate-v1': Object.freeze({
      expectedStage: 'detailed-enhanced',
      requiredSubphases: Object.freeze([
        'coreBuildMs',
        'coreRenderMs',
        'enhancedBuildMs',
        'enhancedRenderMs',
        'enhancementPrewarmMs',
        'enhancementUploadMs',
        'enhancementCompileMs',
      ]),
      forbiddenLegacySubphases: Object.freeze([]),
      accounting: 'non-overlapping-top-level-wall-durations',
    }),
    'fast-scene-v1': Object.freeze({
      expectedStage: 'fast',
      requiredSubphases: Object.freeze(['fastBuildMs', 'fastRenderMs']),
      forbiddenLegacySubphases: Object.freeze([]),
      accounting: 'non-overlapping-top-level-wall-durations',
    }),
  }),
});

export const ROUND12_REFERENCE_OBSERVATIONS = Object.freeze({
  strictFreshProfile: Object.freeze({
    'presentation-cold': Object.freeze({ coreMs: 1_153.5, enhancedMs: 4_824.6 }),
    'work-warm': Object.freeze({ coreMs: 815.4, enhancedMs: 2_081.3 }),
    'presentation-warm': Object.freeze({ coreMs: 433.8, enhancedMs: 1_796.6 }),
  }),
  controlledInternal: Object.freeze({
    'presentation-cold': Object.freeze({
      coreMs: 553.6,
      enhancedMs: 2_306.6,
      coreBuildMs: 425.4,
      enhancementUploadMs: 3.2,
      enhancementCompileMs: 437.1,
      enhancedRenderMs: 727.4,
    }),
    'work-cold-worst': Object.freeze({ enhancedMs: 1_669.1 }),
    'work-warm-worst': Object.freeze({ enhancedMs: 1_287.0 }),
  }),
  diagnosis: Object.freeze([
    'The historical runs did not share a recorded browser-process/profile/cache contract, so their elapsed values are not interchangeable gate evidence.',
    'The strict run was 599.9 ms slower at core and 2,518.0 ms slower at enhanced than the controlled run.',
    'Only 420.3 ms of the enhanced gap is directly associated with the recorded shader-compile difference (857.4 ms versus 437.1 ms); the remaining gap cannot be assigned without paired subphase traces.',
    'This contract therefore rejects unpaired historical values and measures all three scenarios once in each of three fresh, isolated cohorts.',
  ]),
});

const isFiniteNonNegative = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const isFinitePositive = (value) => typeof value === 'number' && Number.isFinite(value) && value > 0;

const GPU_COMPILER_ADVISORY_PREFIX = 'THREE.WebGLProgram: Program Info Log:';
const GPU_COMPILER_X4122_LINE = /^(?:\(\d+,\d+(?:-\d+)?\):\s*)?warning X4122: .+ cannot be represented accurately in double precision$/;

/** Only the known Intel/D3D X4122 precision advisory is non-failing; mixed text is never allowed. */
export function isStrictGpuCompilerAdvisory(entry) {
  if (entry?.source !== 'Runtime.consoleAPICalled'
    || entry?.level !== 'warning'
    || typeof entry?.text !== 'string'
    || !entry.text.startsWith(GPU_COMPILER_ADVISORY_PREFIX)) return false;
  const body = entry.text.slice(GPU_COMPILER_ADVISORY_PREFIX.length).replace(/\0+$/, '').trim();
  const lines = body.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  return lines.length > 0 && lines.every((line) => GPU_COMPILER_X4122_LINE.test(line));
}

function violation(code, message, kind = 'contract', context = {}) {
  return Object.freeze({ code, kind, message, context: Object.freeze({ ...context }) });
}

function scenarioWorst(samples, metric) {
  return samples.reduce((worst, sample) => {
    const value = sample.milestonesMs?.[metric];
    if (!isFiniteNonNegative(value)) return worst;
    return worst === null || value > worst.value ? { value, cohort: sample.cohort } : worst;
  }, null);
}

/**
 * Fail-closed evaluation. A measurement is gate evidence only when every planned slot exists
 * exactly once, every cold cohort owns a new browser process/profile, and the independent
 * MutationObserver clock agrees with the app's click-origin telemetry. There is no retry or
 * percentile path: the maximum of all three cohorts is the result.
 */
export function evaluateQualityGate(run, contract = QUALITY_GATE_CONTRACT) {
  const violations = [];
  if (!run || typeof run !== 'object') {
    return Object.freeze({
      pass: false,
      invalid: true,
      violations: Object.freeze([violation('run.missing', 'Measurement run is missing.')]),
      scenarios: Object.freeze({}),
    });
  }

  if (run.contract?.id !== contract.id || run.contract?.version !== contract.version) {
    violations.push(violation('contract.identity', 'Contract id/version does not match the evaluator.'));
  }
  if (run.contract?.cohortCount !== contract.cohortCount) {
    violations.push(violation('contract.cohort-count', `Exactly ${contract.cohortCount} cohorts are required.`));
  }
  if (run.gateEligible !== true) {
    violations.push(violation('run.not-eligible', 'Diagnostic or altered runs cannot satisfy the release gate.'));
  }
  if (!run.build?.sha256 || typeof run.build.sha256 !== 'string') {
    violations.push(violation('build.fingerprint', 'A production-build SHA-256 fingerprint is required.'));
  }
  if (run.server?.ownedProcess !== true || run.server?.documentSha256 !== run.build?.sha256) {
    violations.push(violation('server.provenance', 'The harness must own the production preview process and prove that its served document matches the measured build SHA-256.'));
  }

  const cohorts = Array.isArray(run.cohorts) ? run.cohorts : [];
  if (cohorts.length !== contract.cohortCount) {
    violations.push(violation('cohorts.count', `Expected ${contract.cohortCount} cohorts, found ${cohorts.length}.`));
  }

  const processIds = new Set();
  const profileIds = new Set();
  const cohortIndexes = new Set();
  const scenarioSamples = Object.fromEntries(contract.scenarioOrder.map((id) => [id, []]));

  for (const cohort of cohorts) {
    const cohortIndex = cohort?.cohort;
    if (!Number.isInteger(cohortIndex) || cohortIndex < 1 || cohortIndex > contract.cohortCount || cohortIndexes.has(cohortIndex)) {
      violations.push(violation('cohort.index', 'Cohort indices must be unique and contiguous from 1.', 'contract', { cohort: cohortIndex }));
    } else {
      cohortIndexes.add(cohortIndex);
    }
    const isolation = cohort?.isolation ?? {};
    for (const property of [
      'freshProfile',
      'newBrowserProcess',
      'cacheDisabled',
      'storageCleared',
      'serviceWorkersCleared',
      'gpuShaderDiskCacheDisabled',
    ]) {
      if (isolation[property] !== true) {
        violations.push(violation('isolation.' + property, `Cohort ${cohortIndex} did not prove ${property}.`, 'contract', { cohort: cohortIndex }));
      }
    }
    if (!Number.isInteger(isolation.browserProcessId) || processIds.has(isolation.browserProcessId)) {
      violations.push(violation('isolation.process-reuse', `Cohort ${cohortIndex} must have a unique browser process id.`, 'contract', { cohort: cohortIndex }));
    } else {
      processIds.add(isolation.browserProcessId);
    }
    if (typeof isolation.profileId !== 'string' || isolation.profileId.length < 8 || profileIds.has(isolation.profileId)) {
      violations.push(violation('isolation.profile-reuse', `Cohort ${cohortIndex} must have a unique opaque profile id.`, 'contract', { cohort: cohortIndex }));
    } else {
      profileIds.add(isolation.profileId);
    }
    if (cohort?.buildSha256 !== run.build?.sha256) {
      violations.push(violation('build.mixed', `Cohort ${cohortIndex} used a different build fingerprint.`, 'contract', { cohort: cohortIndex }));
    }
    if ((cohort?.bootstrapConsole?.errors?.length ?? 0) > 0 || (cohort?.bootstrapConsole?.warnings?.length ?? 0) > 0) {
      violations.push(violation('cohort.bootstrap-console', `Cohort ${cohortIndex} emitted a console warning/error before measurement.`, 'gate', { cohort: cohortIndex }));
    }
    const advisories = Array.isArray(cohort?.gpuCompilerAdvisories) ? cohort.gpuCompilerAdvisories : [];
    if (advisories.length !== (cohort?.gpuCompilerAdvisoryCount ?? -1)
      || advisories.some((entry) => !isStrictGpuCompilerAdvisory(entry))
      || (advisories.length > 0 && !Array.isArray(cohort?.browser?.gpu?.devices))) {
      violations.push(violation('cohort.gpu-advisories', `Cohort ${cohortIndex} has malformed GPU compiler advisory evidence or missing GPU metadata.`, 'contract', { cohort: cohortIndex }));
    }

    const samples = Array.isArray(cohort?.samples) ? cohort.samples : [];
    if (samples.length !== contract.scenarioOrder.length) {
      violations.push(violation('samples.count', `Cohort ${cohortIndex} must contain exactly ${contract.scenarioOrder.length} samples.`, 'contract', { cohort: cohortIndex }));
    }
    samples.forEach((sample, sampleIndex) => {
      const expectedScenario = contract.scenarioOrder[sampleIndex];
      const scenario = sample?.scenario;
      if (scenario !== expectedScenario) {
        violations.push(violation('samples.order', `Cohort ${cohortIndex} slot ${sampleIndex + 1} must be ${expectedScenario}.`, 'contract', { cohort: cohortIndex, scenario }));
      }
      if (!(scenario in contract.scenarios)) {
        violations.push(violation('samples.scenario', `Unknown scenario ${String(scenario)}.`, 'contract', { cohort: cohortIndex }));
        return;
      }
      if (sample.attempt !== 1) {
        violations.push(violation('samples.retry', `Retries are forbidden; cohort ${cohortIndex} ${scenario} has attempt ${String(sample.attempt)}.`, 'contract', { cohort: cohortIndex, scenario }));
      }
      if (sample.status !== 'complete') {
        violations.push(violation('samples.incomplete', `Cohort ${cohortIndex} ${scenario} did not complete.`, 'contract', { cohort: cohortIndex, scenario }));
      }
      if (sample.direction !== contract.scenarios[scenario].direction) {
        violations.push(violation('samples.direction', `Cohort ${cohortIndex} ${scenario} has the wrong transition direction.`, 'contract', { cohort: cohortIndex, scenario }));
      }
      if (sample.telemetry?.renderingIntent !== contract.scenarios[scenario].expectedIntent) {
        violations.push(violation('samples.rendered-intent', `Cohort ${cohortIndex} ${scenario} did not render the required final intent.`, 'contract', { cohort: cohortIndex, scenario }));
      }
      const pipelineVariant = sample.pipelineVariant;
      const variantDefinition = contract.pipelineVariants[pipelineVariant];
      if (!contract.scenarios[scenario].allowedPipelineVariants.includes(pipelineVariant) || !variantDefinition) {
        violations.push(violation('samples.pipeline-variant', `Cohort ${cohortIndex} ${scenario} has unsupported pipeline variant ${String(pipelineVariant)}.`, 'contract', { cohort: cohortIndex, scenario, pipelineVariant }));
      }
      if (variantDefinition && sample.telemetry?.qualityStage !== variantDefinition.expectedStage) {
        violations.push(violation('samples.rendered-stage', `Cohort ${cohortIndex} ${scenario} did not render stage ${variantDefinition.expectedStage} required by ${pipelineVariant}.`, 'contract', { cohort: cohortIndex, scenario, pipelineVariant, actualStage: sample.telemetry?.qualityStage }));
      }
      if (sample.pipelineVariantProvenance !== 'app-dataset') {
        violations.push(violation('samples.pipeline-provenance', `Cohort ${cohortIndex} ${scenario} did not expose its pipeline variant from the app dataset.`, 'contract', { cohort: cohortIndex, scenario, pipelineVariant }));
      }
      for (const metric of ['feedback', 'core', 'enhanced']) {
        const internal = sample.milestonesMs?.[metric];
        const observed = sample.observerMilestonesMs?.[metric];
        if (!isFiniteNonNegative(internal) || !isFiniteNonNegative(observed)) {
          violations.push(violation('samples.milestone', `Cohort ${cohortIndex} ${scenario} is missing finite ${metric} telemetry.`, 'contract', { cohort: cohortIndex, scenario, metric }));
        } else if (Math.abs(observed - internal) > contract.maximumObserverSkewMs) {
          violations.push(violation('samples.observer-skew', `Cohort ${cohortIndex} ${scenario} ${metric} differs by more than ${contract.maximumObserverSkewMs} ms between app telemetry and the independent observer.`, 'contract', { cohort: cohortIndex, scenario, metric, internal, observed }));
        }
      }
      if (!isFiniteNonNegative(sample.transitionStartSkewMs)
        || sample.transitionStartSkewMs > contract.maximumTransitionStartSkewMs) {
        violations.push(violation('samples.start-skew', `Cohort ${cohortIndex} ${scenario} has an invalid click-to-app-origin skew.`, 'contract', { cohort: cohortIndex, scenario, value: sample.transitionStartSkewMs }));
      }
      if (sample.longTasks?.observerSupported !== true
        || !Number.isInteger(sample.longTasks?.count)
        || sample.longTasks.count < 0
        || !isFiniteNonNegative(sample.longTasks?.totalDurationMs)
        || !isFiniteNonNegative(sample.longTasks?.maximumDurationMs)) {
        violations.push(violation('samples.long-task-evidence', `Cohort ${cohortIndex} ${scenario} is missing a supported, finite Long Tasks API trace.`, 'contract', { cohort: cohortIndex, scenario }));
      } else if (sample.longTasks.maximumDurationMs > contract.thresholdsMs.maximumLongTask) {
        violations.push(violation('threshold.maximum-long-task', `${scenario} cohort ${cohortIndex} blocked the main thread for ${sample.longTasks.maximumDurationMs.toFixed(1)} ms, exceeding ${contract.thresholdsMs.maximumLongTask.toFixed(1)} ms.`, 'gate', { cohort: cohortIndex, scenario, value: sample.longTasks.maximumDurationMs }));
      }
      if (variantDefinition) {
        for (const phase of variantDefinition.requiredSubphases) {
          if (!isFinitePositive(sample.subphasesMs?.[phase])) {
            violations.push(violation('samples.subphase', `Cohort ${cohortIndex} ${scenario} is missing required subphase ${phase}.`, 'contract', { cohort: cohortIndex, scenario, phase, pipelineVariant }));
          }
        }
        for (const phase of variantDefinition.forbiddenLegacySubphases) {
          if (phase in (sample.subphasesMs ?? {})) {
            violations.push(violation('samples.forbidden-subphase', `Cohort ${cohortIndex} ${scenario} emitted obsolete/duplicated subphase ${phase} for ${pipelineVariant}.`, 'contract', { cohort: cohortIndex, scenario, phase, pipelineVariant }));
          }
        }
        const accounting = sample.phaseAccounting;
        const expectedKeys = [...variantDefinition.requiredSubphases];
        if (accounting?.policy !== variantDefinition.accounting
          || accounting?.pipelineVariant !== pipelineVariant
          || JSON.stringify(accounting?.phaseKeys) !== JSON.stringify(expectedKeys)
          || !isFiniteNonNegative(accounting?.summedMs)
          || !isFiniteNonNegative(accounting?.headlineEnhancedMs)
          || accounting?.headlineEnhancedMs !== sample.milestonesMs?.enhanced
          || typeof accounting?.unattributedMs !== 'number'
          || !Number.isFinite(accounting.unattributedMs)
          || Math.abs((accounting.headlineEnhancedMs - accounting.summedMs) - accounting.unattributedMs) > 0.2) {
          violations.push(violation('samples.phase-accounting', `Cohort ${cohortIndex} ${scenario} does not provide coherent top-level phase accounting.`, 'contract', { cohort: cohortIndex, scenario, pipelineVariant }));
        } else if (accounting.unattributedMs < -contract.maximumObserverSkewMs) {
          violations.push(violation('samples.phase-overlap', `Cohort ${cohortIndex} ${scenario} top-level wall phases overlap the enhanced headline by ${Math.abs(accounting.unattributedMs).toFixed(1)} ms without a declared overlap model.`, 'contract', { cohort: cohortIndex, scenario, pipelineVariant, unattributedMs: accounting.unattributedMs }));
        }
      }
      if ((sample.console?.errors?.length ?? 0) > 0 || (sample.console?.warnings?.length ?? 0) > 0) {
        violations.push(violation('samples.console', `Cohort ${cohortIndex} ${scenario} emitted a console warning/error.`, 'gate', { cohort: cohortIndex, scenario }));
      }
      scenarioSamples[scenario].push(sample);
    });
  }

  const scenarios = {};
  for (const scenario of contract.scenarioOrder) {
    const samples = scenarioSamples[scenario];
    if (samples.length !== contract.cohortCount) {
      violations.push(violation('scenario.coverage', `${scenario} requires exactly ${contract.cohortCount} samples.`, 'contract', { scenario, samples: samples.length }));
      continue;
    }
    const worst = {
      feedback: scenarioWorst(samples, 'feedback'),
      core: scenarioWorst(samples, 'core'),
      enhanced: scenarioWorst(samples, 'enhanced'),
      maximumLongTask: samples.reduce((worstSample, sample) => {
        const value = sample.longTasks?.maximumDurationMs;
        if (!isFiniteNonNegative(value)) return worstSample;
        return worstSample === null || value > worstSample.value ? { value, cohort: sample.cohort } : worstSample;
      }, null),
    };
    const thresholdPass = {
      feedback: worst.feedback !== null && worst.feedback.value <= contract.thresholdsMs.feedback,
      core: worst.core !== null && worst.core.value <= contract.thresholdsMs.core,
      enhanced: worst.enhanced !== null && worst.enhanced.value <= contract.thresholdsMs.enhanced,
      maximumLongTask: worst.maximumLongTask !== null && worst.maximumLongTask.value <= contract.thresholdsMs.maximumLongTask,
    };
    for (const metric of Object.keys(thresholdPass)) {
      if (!thresholdPass[metric]) {
        const measured = worst[metric]?.value;
        const description = isFiniteNonNegative(measured) ? `${measured.toFixed(1)} ms exceeds` : 'is missing; required limit is';
        violations.push(violation('threshold.' + metric, `${scenario} worst ${metric} ${description} ${contract.thresholdsMs[metric].toFixed(1)} ms.`, 'gate', { scenario, metric, ...(worst[metric] ?? {}) }));
      }
    }
    scenarios[scenario] = Object.freeze({
      samples: samples.length,
      aggregation: 'maximum',
      worst: Object.freeze(worst),
      thresholdPass: Object.freeze(thresholdPass),
      pass: Object.values(thresholdPass).every(Boolean),
    });
  }

  const invalid = violations.some((item) => item.kind === 'contract');
  return Object.freeze({
    pass: violations.length === 0,
    invalid,
    aggregation: 'maximum-of-all-required-samples',
    violations: Object.freeze(violations),
    scenarios: Object.freeze(scenarios),
  });
}
