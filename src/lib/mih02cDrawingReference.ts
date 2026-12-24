import type {Fixture} from '../types';
import {isMih02cReference,mih02cNominal,hasGroundedMih02cReference} from './fixturePlacement';
export function mih02cDrawingReference(f:Fixture,fixtures:Fixture[],mount?:{mode:string;surfaceStatus:string|null;referenceBaseMm:number|null}){
 if(!isMih02cReference(f))return null;
 const grounded=hasGroundedMih02cReference(f,fixtures),valid=mih02cNominal(f)&&grounded,height=f.height;
 const topMm=grounded&&mount?.mode==='surface'&&mount.surfaceStatus==='grounded'&&mount.referenceBaseMm!==null&&height!==undefined&&Number.isFinite(height)&&height>0?Number((mount.referenceBaseMm+height*1000).toFixed(6)):null;
 return {valid,grounded,topMm};
}
export const MIH02C_NOTE='図面固定参考300×450×135（公称H120＋後15）・作動／荷重未確認';
export const MIH02C_REVIEW_NOTE='MIH-02C寸法／載置要確認・作動／荷重未確認';
export const mih02cTopNote=(top:number|null)=>top===null?'':` / FL+${top}mm（参考上端）`;
