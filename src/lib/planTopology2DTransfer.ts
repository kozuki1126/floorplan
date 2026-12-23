import type { ZoneKind } from '../types';
import type {
  BuildPlanTopologyOptions2D,
  PlanTopologyCutter2D,
  PlanTopologyZoneInput2D,
} from './planTopology2D';

const PAYLOAD_VERSION = 1 as const;
const ZONE_SCALAR_COUNT = 4;
const CUTTER_SCALAR_COUNT = 4;
const MAX_UINT32 = 0xffff_ffff;

/**
 * Compact structured-clone payload. Numeric geometry lives in transferable buffers while the
 * small identity tables remain regular strings. Float64 preserves the exact authored numbers;
 * the topology kernel remains the single place that quantizes them to integer millimetres.
 */
export interface PackedPlanTopologyInput2D {
  version: typeof PAYLOAD_VERSION;
  zoneIds: string[];
  levelIds: string[];
  zoneKinds: ZoneKind[];
  /** Repeated x, y, width, depth. */
  zoneScalars: Float64Array;
  /** Point offsets (not scalar offsets), length = zone count + 1. Equal offsets mean rectangle. */
  polygonOffsets: Uint32Array;
  /** Repeated local x, y. */
  polygonCoordinates: Float64Array;
  cutterLevelIds: string[];
  /** Repeated start.x, start.y, end.x, end.y. */
  cutterCoordinates: Float64Array;
  maxCandidatePairs: number | null;
}

export interface UnpackedPlanTopologyInput2D {
  zones: PlanTopologyZoneInput2D[];
  options: BuildPlanTopologyOptions2D;
}

export interface SerializedPlanTopologyInput2D {
  payload: PackedPlanTopologyInput2D;
  transferables: ArrayBuffer[];
}

export function estimatePlanTopologyEdgeCount2D(
  zones: readonly PlanTopologyZoneInput2D[],
  options: BuildPlanTopologyOptions2D = {},
): number {
  let count = options.cutters?.length ?? 0;
  for (const zone of zones) {
    count += zone.polygon && zone.polygon.length >= 3 ? zone.polygon.length : 4;
    if (!Number.isSafeInteger(count)) return Number.MAX_SAFE_INTEGER;
  }
  return count;
}

export function serializePlanTopologyInput2D(
  zones: readonly PlanTopologyZoneInput2D[],
  options: BuildPlanTopologyOptions2D = {},
): SerializedPlanTopologyInput2D {
  if (zones.length > MAX_UINT32) throw new RangeError('Too many zones for the topology Worker payload');
  let polygonPointCount = 0;
  zones.forEach((zone) => {
    if (!zone.polygon || zone.polygon.length < 3) return;
    polygonPointCount += zone.polygon.length;
    if (!Number.isSafeInteger(polygonPointCount) || polygonPointCount > MAX_UINT32) {
      throw new RangeError('Too many polygon points for the topology Worker payload');
    }
  });

  const zoneScalars = new Float64Array(zones.length * ZONE_SCALAR_COUNT);
  const polygonOffsets = new Uint32Array(zones.length + 1);
  const polygonCoordinates = new Float64Array(polygonPointCount * 2);
  const zoneIds = new Array<string>(zones.length);
  const levelIds = new Array<string>(zones.length);
  const zoneKinds = new Array<ZoneKind>(zones.length);
  let pointOffset = 0;
  zones.forEach((zone, zoneIndex) => {
    zoneIds[zoneIndex] = zone.id;
    levelIds[zoneIndex] = zone.levelId;
    zoneKinds[zoneIndex] = zone.kind;
    const scalarOffset = zoneIndex * ZONE_SCALAR_COUNT;
    zoneScalars[scalarOffset] = zone.x;
    zoneScalars[scalarOffset + 1] = zone.y;
    zoneScalars[scalarOffset + 2] = zone.width;
    zoneScalars[scalarOffset + 3] = zone.depth;
    polygonOffsets[zoneIndex] = pointOffset;
    if (zone.polygon && zone.polygon.length >= 3) {
      zone.polygon.forEach((point) => {
        const coordinateOffset = pointOffset * 2;
        polygonCoordinates[coordinateOffset] = point.x;
        polygonCoordinates[coordinateOffset + 1] = point.y;
        pointOffset += 1;
      });
    }
    polygonOffsets[zoneIndex + 1] = pointOffset;
  });

  const cutters = options.cutters ?? [];
  const cutterCoordinates = new Float64Array(cutters.length * CUTTER_SCALAR_COUNT);
  const cutterLevelIds = new Array<string>(cutters.length);
  cutters.forEach((cutter, index) => {
    cutterLevelIds[index] = cutter.levelId;
    const offset = index * CUTTER_SCALAR_COUNT;
    cutterCoordinates[offset] = cutter.start.x;
    cutterCoordinates[offset + 1] = cutter.start.y;
    cutterCoordinates[offset + 2] = cutter.end.x;
    cutterCoordinates[offset + 3] = cutter.end.y;
  });

  const payload: PackedPlanTopologyInput2D = {
    version: PAYLOAD_VERSION,
    zoneIds,
    levelIds,
    zoneKinds,
    zoneScalars,
    polygonOffsets,
    polygonCoordinates,
    cutterLevelIds,
    cutterCoordinates,
    maxCandidatePairs: normalizeCandidateLimit(options.maxCandidatePairs),
  };
  return { payload, transferables: transferablesForPlanTopologyPayload2D(payload) };
}

/** A retained packed snapshot can be cloned once and the clone transferred without mutation risk. */
export function clonePackedPlanTopologyInput2D(
  payload: PackedPlanTopologyInput2D,
): PackedPlanTopologyInput2D {
  assertPackedPlanTopologyInput2D(payload);
  return {
    version: PAYLOAD_VERSION,
    zoneIds: [...payload.zoneIds],
    levelIds: [...payload.levelIds],
    zoneKinds: [...payload.zoneKinds],
    zoneScalars: payload.zoneScalars.slice(),
    polygonOffsets: payload.polygonOffsets.slice(),
    polygonCoordinates: payload.polygonCoordinates.slice(),
    cutterLevelIds: [...payload.cutterLevelIds],
    cutterCoordinates: payload.cutterCoordinates.slice(),
    maxCandidatePairs: payload.maxCandidatePairs,
  };
}

export function transferablesForPlanTopologyPayload2D(
  payload: PackedPlanTopologyInput2D,
): ArrayBuffer[] {
  return [
    arrayBuffer(payload.zoneScalars),
    arrayBuffer(payload.polygonOffsets),
    arrayBuffer(payload.polygonCoordinates),
    arrayBuffer(payload.cutterCoordinates),
  ];
}

export function unpackPlanTopologyInput2D(
  payload: PackedPlanTopologyInput2D,
): UnpackedPlanTopologyInput2D {
  assertPackedPlanTopologyInput2D(payload);
  const zones = payload.zoneIds.map((id, zoneIndex): PlanTopologyZoneInput2D => {
    const scalarOffset = zoneIndex * ZONE_SCALAR_COUNT;
    const pointStart = payload.polygonOffsets[zoneIndex];
    const pointEnd = payload.polygonOffsets[zoneIndex + 1];
    const polygon = pointEnd > pointStart
      ? Array.from({ length: pointEnd - pointStart }, (_, localIndex) => {
        const coordinateOffset = (pointStart + localIndex) * 2;
        return {
          x: payload.polygonCoordinates[coordinateOffset],
          y: payload.polygonCoordinates[coordinateOffset + 1],
        };
      })
      : undefined;
    return {
      id,
      levelId: payload.levelIds[zoneIndex],
      kind: payload.zoneKinds[zoneIndex],
      x: payload.zoneScalars[scalarOffset],
      y: payload.zoneScalars[scalarOffset + 1],
      width: payload.zoneScalars[scalarOffset + 2],
      depth: payload.zoneScalars[scalarOffset + 3],
      polygon,
    };
  });
  const cutters = payload.cutterLevelIds.map((levelId, index): PlanTopologyCutter2D => {
    const offset = index * CUTTER_SCALAR_COUNT;
    return {
      levelId,
      start: { x: payload.cutterCoordinates[offset], y: payload.cutterCoordinates[offset + 1] },
      end: { x: payload.cutterCoordinates[offset + 2], y: payload.cutterCoordinates[offset + 3] },
    };
  });
  return {
    zones,
    options: {
      cutters,
      ...(payload.maxCandidatePairs === null ? {} : { maxCandidatePairs: payload.maxCandidatePairs }),
    },
  };
}

export function packedPlanTopologyByteLength2D(payload: PackedPlanTopologyInput2D): number {
  assertPackedPlanTopologyInput2D(payload);
  return payload.zoneScalars.byteLength
    + payload.polygonOffsets.byteLength
    + payload.polygonCoordinates.byteLength
    + payload.cutterCoordinates.byteLength;
}

function assertPackedPlanTopologyInput2D(payload: PackedPlanTopologyInput2D): void {
  if (!payload || payload.version !== PAYLOAD_VERSION) throw new TypeError('Unsupported topology Worker payload version');
  if (!Array.isArray(payload.zoneIds) || !Array.isArray(payload.levelIds) || !Array.isArray(payload.zoneKinds)
    || !Array.isArray(payload.cutterLevelIds)) {
    throw new TypeError('Topology Worker identity tables must be arrays');
  }
  const zoneCount = payload.zoneIds.length;
  if (payload.levelIds.length !== zoneCount || payload.zoneKinds.length !== zoneCount
    || !(payload.zoneScalars instanceof Float64Array)
    || payload.zoneScalars.length !== zoneCount * ZONE_SCALAR_COUNT
    || !(payload.polygonOffsets instanceof Uint32Array)
    || payload.polygonOffsets.length !== zoneCount + 1
    || !(payload.polygonCoordinates instanceof Float64Array)
    || payload.polygonCoordinates.length % 2 !== 0
    || !(payload.cutterCoordinates instanceof Float64Array)
    || payload.cutterCoordinates.length !== payload.cutterLevelIds.length * CUTTER_SCALAR_COUNT) {
    throw new TypeError('Malformed topology Worker numeric tables');
  }
  const pointCount = payload.polygonCoordinates.length / 2;
  if (payload.polygonOffsets[0] !== 0 || payload.polygonOffsets[zoneCount] !== pointCount) {
    throw new TypeError('Malformed topology Worker polygon offsets');
  }
  for (let index = 0; index < zoneCount; index += 1) {
    const start = payload.polygonOffsets[index];
    const end = payload.polygonOffsets[index + 1];
    if (end < start || end > pointCount || (end > start && end - start < 3)) {
      throw new TypeError('Malformed topology Worker polygon range');
    }
  }
  if (payload.maxCandidatePairs !== null
    && (!Number.isSafeInteger(payload.maxCandidatePairs) || payload.maxCandidatePairs < 0)) {
    throw new TypeError('Malformed topology Worker candidate limit');
  }
}

function normalizeCandidateLimit(value: number | undefined): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : null;
}

function arrayBuffer(view: ArrayBufferView): ArrayBuffer {
  if (!(view.buffer instanceof ArrayBuffer)) throw new TypeError('Topology Worker payload must use transferable ArrayBuffers');
  return view.buffer;
}
