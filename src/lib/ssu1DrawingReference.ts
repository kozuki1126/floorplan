import type {Fixture} from '../types';
import {isVisualOnlySsu1,ssu1Nominal} from './fixturePlacement';
/** Preserve registered sub-mm values for new SS-U1 family only; no other
 * authored dimensions or established projection rounding are changed. */
export const ssu1ExactMm=(metres:number)=>Number((metres*1000).toFixed(6));
/** Geometric support FL references, no actual load/installation certificate. */
export function ssu1DrawingReference(f:Fixture,mount?:{mode:string;surfaceStatus:string|null;referenceBaseMm:number|null}){
 if(!isVisualOnlySsu1(f))return null;
 const h=f.height;
 const heightMm=h!==undefined&&Number.isFinite(h)?ssu1ExactMm(h):null;
 const topMm=mount?.mode==='surface'&&mount.surfaceStatus==='grounded'&&mount.referenceBaseMm!==null&&heightMm!==null&&heightMm>0?Number((mount.referenceBaseMm+heightMm).toFixed(6)):null;
 return {valid:ssu1Nominal(f),heightMm,topMm};
}
export const SSU1_CLOSED_NOTE='固定20°・台座150×200、全幅237を支持判定に使用';
export const SSU1_REVIEW_NOTE='SS-U1寸法／設置要確認';
export const ssu1TopNote=(top:number|null)=>top===null?'':` / FL+${top}mm（参考上端）`;
