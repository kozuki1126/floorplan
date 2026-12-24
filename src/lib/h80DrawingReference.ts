import type {Fixture} from '../types';
import {isH80OpenDrawerReference,h80OpenDrawerNominal} from './fixturePlacement';
export function h80DrawingReference(f:Fixture){
 if(!isH80OpenDrawerReference(f))return null;
 return {valid:h80OpenDrawerNominal(f),anchoringRequired:true as const,anchoringStatus:'unverified' as const};
}
export const H80_ANCHOR_WARNING='METOD H80-5: 壁固定必須・未確認';
export const H80_CLOSED_NOTE='壁固定必須・未確認／本体D405・レール含D415資料のみ';
export const H80_REVIEW_NOTE='H80-5寸法／設置要確認・壁固定必須・未確認';
