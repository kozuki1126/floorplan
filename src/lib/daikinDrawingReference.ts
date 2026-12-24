import type {Fixture} from '../types';
import {isDaikinClosedReference,daikinClosedNominal} from './fixturePlacement';
/** Static nominal closed geometry; installed/open projection facts are not
 * modeled, and wall host geometry does not certify physical attachment. */
export function daikinDrawingReference(f:Fixture){
 if(!isDaikinClosedReference(f))return null;
 return {valid:daikinClosedNominal(f)};
}
export const DAIKIN_CLOSED_NOTE='閉本体D233・据付235/開414は資料値・固定未確認';
export const DAIKIN_REVIEW_NOTE='F40ZTEP-W: 寸法／設置要確認・実固定未確認';
