import type {Fixture} from '../types';
import {isMod2Reference,mod2Nominal,hasGroundedMod2Reference} from './fixturePlacement';
export function mod2DrawingReference(f:Fixture,fixtures:Fixture[],mount?:{mode:string;surfaceStatus:string|null;referenceBaseMm:number|null}){
 if(!isMod2Reference(f))return null;
 const grounded=hasGroundedMod2Reference(f,fixtures),valid=mod2Nominal(f)&&grounded,height=f.height;
 const topMm=grounded&&mount?.mode==='surface'&&mount.surfaceStatus==='grounded'&&mount.referenceBaseMm!==null&&height!==undefined&&Number.isFinite(height)&&height>0?Number((mount.referenceBaseMm+height*1000).toFixed(6)):null;
 return {valid,grounded,topMm};
}
export const MOD2_CLOSED_NOTE='空ホッパー・静止参考／受け125資料・荷重／作動未確認';
export const MOD2_REVIEW_NOTE='MOD-2寸法／載置要確認・荷重／作動未確認';
export const mod2TopNote=(top:number|null)=>top===null?'':` / FL+${top}mm（参考上端）`;
