import type {Fixture} from '../types';
import {isTre3s120BgReference,tre3s120BgNominal} from './fixturePlacement';
/** Static dry triple sink only; nominal worktop and derived guard height
 * distinct. Bowl opening geometry and drain marks independently approximate. */
export function tre3sDrawingReference(f:Fixture){
 if(!isTre3s120BgReference(f))return null;
 return {valid:tre3s120BgNominal(f)};
}
export const TRE3S_CLOSED_NOTE='天板H850＋背板150＝参考全高1000・3槽・上面支持なし';
export const TRE3S_REVIEW_NOTE='TRE-3S-120寸法／設置要確認・上面支持なし';
