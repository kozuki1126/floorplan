import type {Fixture} from '../types';
import {isBw126BgReference,bw126BgNominal} from './fixturePlacement';
export function bw126DrawingReference(f:Fixture){
 if(!isBw126BgReference(f))return null;
 return {valid:bw126BgNominal(f)};
}
export const BW126_CLOSED_NOTE='天板H800＋背板150＝参考全高950・平面D530参考・上面支持未認証';
export const BW126_REVIEW_NOTE='BW-126寸法／設置要確認・上面支持未認証';
