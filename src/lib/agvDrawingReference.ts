import type {Fixture} from '../types';
import {isAgvG390xReference,agvG390xNominal} from './fixturePlacement';
/** Preserve authored fractional depth for the new role even when edited.
 * Legacy generic AGV-90X-E remains on original integer output semantics. */
export function agvDrawingReference(f:Fixture){
 if(!isAgvG390xReference(f))return null;
 const depthMm=Number.isFinite(f.depth)&&f.depth>0?Number((f.depth*1000).toFixed(6)):null;
 return {valid:agvG390xNominal(f),depthMm};
}
export const AGV_CLOSED_NOTE='本体D460＋取手14.5＝閉時D474.5・三面ガラス・支持未認証';
export const AGV_REVIEW_NOTE='AGV-G390X寸法／設置要確認・支持未認証';
