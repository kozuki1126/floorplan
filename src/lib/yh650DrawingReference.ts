import type {Fixture} from '../types';
import {isYh650Reference,yh650Nominal} from './fixturePlacement';
export const YH650_NOTE='空参考・棚厚15（局所82〜97）・資料棚上面FL700は自動設定なし／荷重・取付未確認';
export const YH650_REVIEW_NOTE='YH650#NW1寸法／壁付要確認・紙適合／荷重／取付未確認';
export function yh650DrawingReference(f:Fixture){if(!isYh650Reference(f))return null;return {valid:yh650Nominal(f)};}
