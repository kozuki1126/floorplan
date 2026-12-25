import type {Fixture} from '../types';
import { isKzDoubleReference,kzDoubleNominal } from './fixturePlacement';
export const KZ_DOUBLE_NOTE='KZ両面空ネット・床板D400×2・網目50資料・追加棚/連結未モデル・荷重/固定未認証';
export const KZ_DOUBLE_REVIEW='KZ両面空ネットSKU寸法/床置要確認・荷重/固定未認証';
export function kzDoubleDrawingReference(f:Fixture){return isKzDoubleReference(f)?{valid:kzDoubleNominal(f)}:null;}
