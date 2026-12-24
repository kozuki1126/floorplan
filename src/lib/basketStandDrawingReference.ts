import type {Fixture} from '../types';
import {isBasketStandReference,basketStandNominal} from './fixturePlacement';
export function basketStandDrawingReference(f:Fixture){
 if(!isBasketStandReference(f))return null;
 return {valid:basketStandNominal(f)};
}
export const BASKET_STAND_CLOSED_NOTE='カゴ3個290×330×200／段位置・網目独自参考・荷重未確認';
export const BASKET_STAND_REVIEW_NOTE='3段カゴ寸法／設置要確認・段位置・荷重未確認';
