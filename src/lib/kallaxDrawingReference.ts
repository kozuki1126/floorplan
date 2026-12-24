import type {Fixture} from '../types';
import {isKallaxUprightReference,kallaxUprightNominal} from './fixturePlacement';
export function kallaxDrawingReference(f:Fixture){
 if(!isKallaxUprightReference(f))return null;
 return {valid:kallaxUprightNominal(f),anchoringRequired:true as const,anchoringStatus:'unverified' as const};
}
export const KALLAX_ANCHOR_WARNING='KALLAX: 壁固定必須・未確認';
export const KALLAX_CLOSED_NOTE='壁固定必須・未確認／縦置き8開口参考';
export const KALLAX_REVIEW_NOTE='KALLAX寸法／設置要確認・壁固定必須・未確認';
