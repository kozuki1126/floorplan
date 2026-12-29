/** Pure readout for future third isolated group. No React/App or browser imports. */
import {ids,metadata,leaseCurrent} from './reference-equipment-v3.mjs';
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
export const listRows=()=>freeze(ids.map(id=>{const p=metadata(id);return{selectionId:id,reservation:p.reservation,label:p.label,sku:p.sku,classification:'生成済・未登録',verification:'未照合'}}));
export function readout(selected,lease,read){
 if(!ids.includes(selected)||!lease||lease.scope!=='private-generated-equipment-reference-v3-only'||lease.metadata.selectionId!==selected||!leaseCurrent(lease,read))return null;
 const p=lease.metadata;if(p!==metadata(selected)||!['near','mid','far'].every(lod=>lease.receipts[lod]?.actualBINVerified))return null;
 const a=p.authority;if(a.nativeAssetPresetId!==null||a.actualPlacement!==null||a.actualInstalledEnvelope!==null||a.visual!=='HOLD'||Object.entries(a).some(([k,v])=>!['nativeAssetPresetId','actualPlacement','actualInstalledEnvelope','visual','status'].includes(k)&&v!==false))return null;
 return freeze({selectionId:selected,reservation:p.reservation,sku:p.sku,label:p.label,maker:p.maker,classification:'生成済・未登録／隔離参考',sourceWDH:[...p.sourceWDH],lods:['near','mid','far'].map(l=>({lod:l,triangles:lease.receipts[l].triangles,draws:lease.receipts[l].draws,verified:true})),sourceUrls:[...p.sourceUrls],sourceArchiveSHA:p.sourceArchiveSHA,sourceGuard:p.sourceGuard,specialReadout:p.specialReadout,visual:'HOLD',physical:'HOLD',operation:'HOLD',native:'未登録',pricing:'未計上',requirementFulfillment:'未確定',actualPlacement:null,actualFit:null,viewerOnly:true,normalPlacementEnabled:false,downloadEnabled:false,estimateEnabled:false});
}
