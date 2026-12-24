import type {Fixture} from '../types';
import {frbc121ebClosedNominal,isFrbc121ebClosedReference} from './fixturePlacement';
/** Static closed exterior only. No modeled trays, opening or upper support. */
export function frbcDrawingReference(f:Fixture){
 if(!isFrbc121ebClosedReference(f))return null;
 return {valid:frbc121ebClosedNominal(f)};
}
export const FRBC_CLOSED_NOTE='閉扉・停止参考（12段は資料値・内部未実装）・上面支持なし';
export const FRBC_REVIEW_NOTE='FRBC121EB寸法／設置要確認・上面支持なし';
