import type {Fixture} from '../types';
import {isFt90ClosedReference,ft90ClosedNominal} from './fixturePlacement';
export function ft90DrawingReference(f:Fixture){
 if(!isFt90ClosedReference(f))return null;
 return {valid:ft90ClosedNominal(f)};
}
export const FT90_CLOSED_NOTE='本体D600＋取手26＝閉時参考D626・上面支持未認証';
export const FT90_REVIEW_NOTE='FT-90SNJ寸法／設置要確認・上面支持未認証';
