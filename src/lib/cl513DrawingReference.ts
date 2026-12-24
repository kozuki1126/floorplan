import type {Fixture} from '../types';
import {isCl513ClosedReference,cl513ClosedNominal} from './fixturePlacement';
export function cl513DrawingReference(f:Fixture){
 if(!isCl513ClosedReference(f))return null;
 return {valid:cl513ClosedNominal(f)};
}
export const CL513_CLOSED_NOTE='閉時静止外観／内部・開閉・転倒防止・通風未確認';
export const CL513_REVIEW_NOTE='CL513寸法／設置要確認・内部／開閉・固定未確認';
