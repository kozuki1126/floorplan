import type {Fixture} from '../types';
import {isSsc05msdReference,ssc05msdNominal,hasGroundedSsc05msdReference} from './fixturePlacement';
/** Fixed-reference geometry is not current occupancy, utility or mounting
 * certification. Exact nominal AND complete authored support chain required. */
export function ssc05msdDrawingReference(f:Fixture,fixtures:Fixture[],mount?:{mode:string;surfaceStatus:string|null;referenceBaseMm:number|null}){
 if(!isSsc05msdReference(f))return null;
 const grounded=hasGroundedSsc05msdReference(f,fixtures),valid=ssc05msdNominal(f)&&grounded;
 const height=f.height;
 const topMm=grounded&&mount?.mode==='surface'&&mount.surfaceStatus==='grounded'&&mount.referenceBaseMm!==null&&height!==undefined&&Number.isFinite(height)&&height>0?Number((mount.referenceBaseMm+height*1000).toFixed(6)):null;
 return {valid,grounded,topMm};
}
export const SSC05MSD_CLOSED_NOTE='図面固定参考740×625×715（本体680×560×685）・現占有未確認';
export const SSC05MSD_REVIEW_NOTE='SSC-05MSD寸法／設置要確認・現占有未確認';
export const ssc05msdTopNote=(top:number|null)=>top===null?'':` / FL+${top}mm（参考上端）`;
