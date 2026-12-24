import type {Fixture} from '../types';
import {isFosSingleReference,fosSingleNominal} from './fixturePlacement';
/** Static empty single-sided configuration; shelf levels illustrated only.
 * Neither support geometry nor load/assembly/anchoring is certified. */
export function fosDrawingReference(f:Fixture){
 if(!isFosSingleReference(f))return null;
 return {valid:fosSingleNominal(f)};
}
export const FOS_CLOSED_NOTE='片面・上棚2枚＋台板／棚高は参考姿勢・支持未検証';
export const FOS_REVIEW_NOTE='FOS寸法／設置要確認・棚支持未検証';
