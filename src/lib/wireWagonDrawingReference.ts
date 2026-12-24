import type {Fixture} from '../types';
import {isWireWagonReference,wireWagonNominal} from './fixturePlacement';
export function wireWagonDrawingReference(f:Fixture){
 if(!isWireWagonReference(f))return null;
 return {valid:wireWagonNominal(f)};
}
export const WIRE_WAGON_CLOSED_NOTE='最深棚FL150独自参考／調整・荷重・走行未確認';
export const WIRE_WAGON_REVIEW_NOTE='ワゴン寸法／設置要確認・調整・荷重・走行未確認';
