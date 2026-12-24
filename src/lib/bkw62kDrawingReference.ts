import type {Fixture} from '../types';
import {isBkw62kOpenReference,bkw62kOpenNominal} from './fixturePlacement';
export function bkw62kDrawingReference(f:Fixture){
 if(!isBkw62kOpenReference(f))return null;
 return {valid:bkw62kOpenNominal(f),wallFixingRequired:true as const,reinforcementRequired:true as const};
}
export const BKW62K_ANCHOR_WARNING='BK-W62K: 壁固定・補強必須・未確認';
export const BKW62K_OPEN_NOTE='開時D280／閉98・座面FL450は資料のみ／壁固定・補強必須・未確認';
export const BKW62K_REVIEW_NOTE='BK-W62K寸法／設置要確認・壁固定・補強必須・未確認';
