import type {Fixture} from '../types';
import {isZapA25706Reference,zapA25706Nominal} from './fixturePlacement';
export function zapA25706DrawingReference(f:Fixture){
 if(!isZapA25706Reference(f))return null;
 return {valid:zapA25706Nominal(f)};
}
export const ZAP_A25706_CLOSED_NOTE='単体925×515・呼称900×450・基台FL110・上棚なし・支持未認証';
export const ZAP_A25706_REVIEW_NOTE='A25706単体寸法／設置要確認・支持未認証';
