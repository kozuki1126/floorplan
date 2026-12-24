import type {Fixture} from '../types';
import {isJcmc310ClosedReference,jcmc310ClosedNominal} from './fixturePlacement';
export function jcmc310DrawingReference(f:Fixture){
 if(!isJcmc310ClosedReference(f))return null;
 return {valid:jcmc310ClosedNominal(f)};
}
export const JCMC310_CLOSED_NOTE='閉時1104×743×852（下部本体1100×690×716）・現占有／開蓋未確認';
export const JCMC310_REVIEW_NOTE='JCMC-310寸法／設置要確認・現占有／開蓋未確認';
