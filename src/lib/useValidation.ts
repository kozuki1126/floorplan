import { useEffect, useRef, useState } from 'react';
import ValidationWorker from './validation.worker?worker&inline';
import { validate } from './validate';
import type { Ceiling, Fixture, FixtureTypeDefinition, Level, MaterialDefinition, Obstacle, Opening, StoreProject, ValidationResult, VerticalConnection, Wall, Zone } from '../types';
import type { AnalysisInput, AnalysisScopeInfo } from './analysis';

interface ValidationInput {
  project: StoreProject;
  levels: Level[];
  verticalConnections: VerticalConnection[];
  verticalFootprintAuditSource?: AnalysisInput['verticalFootprintAuditSource'];
  zones: Zone[];
  fixtures: Fixture[];
  obstacles: Obstacle[];
  walls: Wall[];
  openings: Opening[];
  ceilings: Ceiling[];
  fixtureTypes: FixtureTypeDefinition[];
  materials: MaterialDefinition[];
  scopeKind: AnalysisScopeInfo['kind'];
}

export function useValidation(input: ValidationInput): { result: ValidationResult; pending: boolean } {
  const [result, setResult] = useState<ValidationResult>(() => validate(input.project, input.zones, input.fixtures, input.obstacles, input));
  const [pending, setPending] = useState(false);
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    let worker: Worker;
    try {
      worker = new ValidationWorker();
      workerRef.current = worker;
    } catch {
      return undefined;
    }
    worker.onmessage = (event: MessageEvent<{ id: number; result: ValidationResult }>) => {
      if (event.data.id !== requestIdRef.current) return;
      setResult(event.data.result);
      setPending(false);
    };
    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const id = ++requestIdRef.current;
    setPending(true);
    const timer = window.setTimeout(() => {
      const worker = workerRef.current;
      if (worker) {
        worker.postMessage({
          id,
          project: input.project,
          zones: input.zones,
          fixtures: input.fixtures,
          obstacles: input.obstacles,
          extras: {
            walls: input.walls,
            openings: input.openings,
            ceilings: input.ceilings,
            fixtureTypes: input.fixtureTypes,
            materials: input.materials,
            levels: input.levels,
            verticalConnections: input.verticalConnections,
            verticalFootprintAuditSource: input.verticalFootprintAuditSource,
            scopeKind: input.scopeKind,
          },
        });
      } else {
        window.setTimeout(() => {
          if (id !== requestIdRef.current) return;
          setResult(validate(input.project, input.zones, input.fixtures, input.obstacles, input));
          setPending(false);
        }, 0);
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [input]);

  return { result, pending };
}
