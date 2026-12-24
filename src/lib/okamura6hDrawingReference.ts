import type {Fixture} from '../types';
import {isOkamura6hSingleReference,okamura6hSingleNominal} from './fixturePlacement';
export function okamura6hDrawingReference(f:Fixture){
 if(!isOkamura6hSingleReference(f))return null;
 return {valid:okamura6hSingleNominal(f)};
}
export const OKAMURA6H_CLOSED_NOTE='単体W1240・呼称／連結W1200別・棚5段・支持未認証';
export const OKAMURA6H_REVIEW_NOTE='6H75LG単体W1240寸法／設置要確認・支持未認証';
