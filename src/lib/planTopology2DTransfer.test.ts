import { describe, expect, it } from 'vitest';
import type { PlanTopologyZoneInput2D } from './planTopology2D';
import { buildPlanTopology2D } from './planTopology2D';
import { evaluatePlanTopologyWorkerRequest2D } from './planTopology2D.worker';
import {
  clonePackedPlanTopologyInput2D,
  estimatePlanTopologyEdgeCount2D,
  packedPlanTopologyByteLength2D,
  serializePlanTopologyInput2D,
  transferablesForPlanTopologyPayload2D,
  unpackPlanTopologyInput2D,
} from './planTopology2DTransfer';

function sampleZones(): PlanTopologyZoneInput2D[] {
  return [
    {
      id: 'concave', kind: 'storage', levelId: 'L1', x: 1.25, y: -2,
      width: 5, depth: 4,
      polygon: [
        { x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 4 },
        { x: 3, y: 4 }, { x: 3, y: 2 }, { x: 0, y: 2 },
      ],
    },
    { id: 'rectangle', kind: 'staff', levelId: 'L2', x: 0, y: 0, width: 3, depth: 2 },
  ];
}

describe('planTopology2D transferable payload', () => {
  it('round-trips geometry and produces the exact synchronous topology', () => {
    const zones = sampleZones();
    const options = {
      cutters: [{ levelId: 'L1', start: { x: 1.25, y: -2 }, end: { x: 3.75, y: -2 } }],
      maxCandidatePairs: 12_345,
    };
    const serialized = serializePlanTopologyInput2D(zones, options);
    const unpacked = unpackPlanTopologyInput2D(serialized.payload);
    const expected = buildPlanTopology2D(zones, options);

    expect(unpacked).toEqual({ zones, options });
    expect(buildPlanTopology2D(unpacked.zones, unpacked.options)).toEqual(expected);
    expect(evaluatePlanTopologyWorkerRequest2D({ kind: 'build', id: 17, payload: serialized.payload })).toEqual(expected);
    expect(serialized.transferables).toHaveLength(4);
    expect(new Set(serialized.transferables).size).toBe(4);
    expect(packedPlanTopologyByteLength2D(serialized.payload)).toBeGreaterThan(0);
    expect(estimatePlanTopologyEdgeCount2D(zones, options)).toBe(11);
  });

  it('clones all numeric buffers so transferring a request cannot detach its fallback snapshot', () => {
    const retained = serializePlanTopologyInput2D(sampleZones()).payload;
    const transferred = clonePackedPlanTopologyInput2D(retained);
    const retainedBefore = unpackPlanTopologyInput2D(retained);

    expect(transferablesForPlanTopologyPayload2D(transferred).every((buffer) => (
      !transferablesForPlanTopologyPayload2D(retained).includes(buffer)
    ))).toBe(true);
    transferred.zoneScalars[0] = 999;
    transferred.polygonCoordinates[0] = 999;
    expect(unpackPlanTopologyInput2D(retained)).toEqual(retainedBefore);
  });

  it('rejects malformed offsets before the geometry kernel allocates zone polygons', () => {
    const payload = serializePlanTopologyInput2D(sampleZones()).payload;
    payload.polygonOffsets[1] = 0xffff_ffff;

    expect(() => unpackPlanTopologyInput2D(payload)).toThrow('Malformed topology Worker polygon');
  });

  it('normalizes invalid candidate limits exactly like the synchronous default', () => {
    const zones = sampleZones();
    const payload = serializePlanTopologyInput2D(zones, { maxCandidatePairs: Number.POSITIVE_INFINITY }).payload;
    const unpacked = unpackPlanTopologyInput2D(payload);

    expect(unpacked.options.maxCandidatePairs).toBeUndefined();
    expect(buildPlanTopology2D(unpacked.zones, unpacked.options)).toEqual(buildPlanTopology2D(zones));
  });
});
