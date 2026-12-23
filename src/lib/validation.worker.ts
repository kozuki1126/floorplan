/// <reference lib="webworker" />
import { validate } from './validate';
import type { Ceiling, Fixture, FixtureTypeDefinition, Level, MaterialDefinition, Obstacle, Opening, StoreProject, VerticalConnection, Wall, Zone } from '../types';
import type { AnalysisInput, AnalysisScopeInfo } from './analysis';

export interface ValidationWorkerRequest {
  id: number;
  project: StoreProject;
  zones: Zone[];
  fixtures: Fixture[];
  obstacles: Obstacle[];
  extras: {
    walls: Wall[];
    openings: Opening[];
    ceilings: Ceiling[];
    fixtureTypes: FixtureTypeDefinition[];
    materials: MaterialDefinition[];
    levels: Level[];
    verticalConnections: VerticalConnection[];
    verticalFootprintAuditSource?: AnalysisInput['verticalFootprintAuditSource'];
    scopeKind: AnalysisScopeInfo['kind'];
  };
}

export function evaluateValidationRequest(request: ValidationWorkerRequest) {
  const { project, zones, fixtures, obstacles, extras } = request;
  return validate(project, zones, fixtures, obstacles, extras);
}

if (typeof self !== 'undefined') {
  self.onmessage = (event: MessageEvent<ValidationWorkerRequest>) => {
    self.postMessage({ id: event.data.id, result: evaluateValidationRequest(event.data) });
  };
}
