import {floorPointTicksFromNumeric,type FloorPointTicks} from './floorPointPlacementIntentV1';

/** Explicit draft-only direction adjustment on the same 0.1 mm lattice.
 * Do not infer a starting point, commit, silently apply dirty text, or reuse a
 * callback from an older placement lease. Every accepted target still requires
 * the ordinary exact preview/confirmation gates in the private App. */
export type FloorPointNudgeDirection='left'|'right'|'up'|'down';
export const FLOOR_POINT_NUDGE_STEPS=[1,100,1000] as const;
export type FloorPointNudgeStep=typeof FLOOR_POINT_NUDGE_STEPS[number];
export const isFloorPointNudgeStep=(n:number):n is FloorPointNudgeStep=>FLOOR_POINT_NUDGE_STEPS.some(x=>x===n);
type Draft=Readonly<{lease:{epoch:number};point:FloorPointTicks|null;chosen:boolean;numericDirty:boolean}>;
export function floorPointNudgeTarget(draft:Draft,expectedEpoch:number,direction:FloorPointNudgeDirection,step:FloorPointNudgeStep):FloorPointTicks|null{
 if(!Number.isSafeInteger(expectedEpoch)||expectedEpoch<0||draft.lease.epoch!==expectedEpoch||!draft.chosen||draft.numericDirty||!draft.point||!isFloorPointNudgeStep(step))return null;
 const p=draft.point;
 if(!floorPointTicksFromNumeric(p.xDeciMm,p.yDeciMm))return null;
 const dx=direction==='left'?-step:direction==='right'?step:0;
 const dy=direction==='up'?-step:direction==='down'?step:0;
 if(dx===0&&dy===0)return null;
 return floorPointTicksFromNumeric(p.xDeciMm+dx,p.yDeciMm+dy);
}
