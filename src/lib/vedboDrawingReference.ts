import type {Fixture} from '../types';
import {isVedboWhiteReference,vedboWhiteNominal} from './fixturePlacement';
/** Empty table only. No included chairs, inferred capacity, support/load or
 * assembly certification. The approximate rounded shape is reference only. */
export function vedboDrawingReference(f:Fixture){
 if(!isVedboWhiteReference(f))return null;
 return {valid:vedboWhiteNominal(f)};
}
export const VEDBO_CLOSED_NOTE='テーブル単体・椅子なし（明示座席0）・天板支持未検証';
export const VEDBO_REVIEW_NOTE='VEDBO寸法／設置要確認・椅子なし・支持未検証';
