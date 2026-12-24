import type {Fixture} from '../types';
import {isJtsb116lhReference,jtsb116lhNominal} from './fixturePlacement';
export const JTSB116LH_NOTE='固定参考D221（本体219＋後2）・壁付／固定／手の適合／気流未確認';
export const JTSB116LH_REVIEW_NOTE='JT-SB116LH-W寸法／壁付要確認・固定／手の適合／気流未確認';
export function jtsb116lhDrawingReference(f:Fixture){if(!isJtsb116lhReference(f))return null;return {valid:jtsb116lhNominal(f)};}
