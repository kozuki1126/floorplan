import type {Fixture} from '../types';
import {isBsm126rBgReference,bsm126rBgNominal} from './fixturePlacement';
/** Published worktop height and derived fixed-backguard envelope are distinct;
 * no actual support, drain, water, load or installation certification. */
export function bsm126rDrawingReference(f:Fixture){
 if(!isBsm126rBgReference(f))return null;
 return {valid:bsm126rBgNominal(f)};
}
export const BSM126R_CLOSED_NOTE='天板H800＋背板150＝参考全高950・上面支持なし';
export const BSM126R_REVIEW_NOTE='BSM1-126R寸法／設置要確認・上面支持なし';
