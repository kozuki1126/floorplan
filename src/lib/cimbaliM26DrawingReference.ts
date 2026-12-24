import type {Fixture} from '../types';
import {isCimbaliM26Reference,cimbaliM26Nominal,hasGroundedCimbaliM26Reference} from './fixturePlacement';
export function cimbaliM26DrawingReference(f:Fixture,fixtures:Fixture[],mount?:{mode:string;surfaceStatus:string|null;referenceBaseMm:number|null}){
 if(!isCimbaliM26Reference(f))return null;
 const grounded=hasGroundedCimbaliM26Reference(f,fixtures),valid=cimbaliM26Nominal(f)&&grounded;
 const height=f.height;
 const topMm=grounded&&mount?.mode==='surface'&&mount.surfaceStatus==='grounded'&&mount.referenceBaseMm!==null&&height!==undefined&&Number.isFinite(height)&&height>0?Number((mount.referenceBaseMm+height*1000).toFixed(6)):null;
 return {valid,grounded,topMm};
}
export const CIMBALI_M26_CLOSED_NOTE='図面固定参考604×600×558（公称604×547×558）・現占有未確認';
export const CIMBALI_M26_REVIEW_NOTE='M26-DT/2CPT(TS)寸法／設置要確認・現占有未確認';
export const cimbaliM26TopNote=(top:number|null)=>top===null?'':` / FL+${top}mm（参考上端）`;
