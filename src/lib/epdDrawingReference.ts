import type {Fixture} from '../types';
import {isEpdClosedReference,epdClosedNominal} from './fixturePlacement';
export function epdDrawingReference(f:Fixture){
 if(!isEpdClosedReference(f))return null;
 return {valid:epdClosedNominal(f)};
}
export const EPD_CLOSED_NOTE='展示内高272資料・閉時展示／照明停止参考・支持未認証';
export const EPD_REVIEW_NOTE='EPD0945C-M寸法／設置要確認・支持未認証';
