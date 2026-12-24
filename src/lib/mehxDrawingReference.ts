import type {Fixture} from '../types';
import {isMehxClosedReference,mehxClosedNominal} from './fixturePlacement';
/** Static closed reference; nominal body/top is not an authenticated support plane. */
export function mehxDrawingReference(f:Fixture){
 if(!isMehxClosedReference(f))return null;
 return mehxClosedNominal(f)?{valid:true as const,bodyDepthMm:600,closedDepthMm:632,handleProjectionMm:32,topSupport:false as const}:{valid:false as const};
}
export const MEHX_CLOSED_WARNING='閉時参考D632（本体D600＋取手32）・上面支持なし';
export const MEHX_REVIEW_WARNING='MEHX閉時参考・寸法／設置要確認・上面支持なし';
