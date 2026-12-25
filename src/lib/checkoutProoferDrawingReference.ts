import type { Fixture,FixtureTypeDefinition,AssetModel } from '../types';
import { verifiedNativeManifestForPreset } from './verifiedImportRegistry';
import { CHECKOUT_FLAT_PRESET_ID, MBKH4E_PRESET_ID, isCheckoutFlatReference,checkoutFlatNominal,isMbkh4eReference,mbkh4eNominal } from './fixturePlacement';
export const CHECKOUT_FLAT_DRAWING=Object.freeze({id:CHECKOUT_FLAT_PRESET_ID,model:'61-838-6-1',width:1200,depth:600,height:910,nominalDepth:600,nominalHeight:900,revision:'0.1.2',sha:'dde04b95c22b8b80aa04fbe91b2b695e822c54d0068848af74586fb108c073e6',source:'https://www.store-express.com/shop/g/g61-838-6-1/',type:'checkout' as const});
export const MBKH4E_DRAWING=Object.freeze({id:MBKH4E_PRESET_ID,model:'MBKH-4E',width:770,depth:680,height:1000,nominalDepth:645,nominalHeight:1000,revision:'0.1.2',sha:'887f7805105d3e8a70a784af1545a9404da938b2991d9e6e481c30b8ef0184a4',source:'https://www.epoch88.com/wp-content/item_spec/MBKH-4E%28L%29.pdf#page=1',type:'proofer' as const});
export type CheckoutProoferDrawing=typeof CHECKOUT_FLAT_DRAWING|typeof MBKH4E_DRAWING;
export function checkoutProoferDrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 const checkout=isCheckoutFlatReference(f),proofer=isMbkh4eReference(f);
 if(!checkout&&!proofer)return null;
 const details=checkout?CHECKOUT_FLAT_DRAWING:MBKH4E_DRAWING;
 const matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[];
 const assigned=matches.length===1?matches[0]!.assetModelId:undefined;
 const found=assigned?assets.filter(a=>a.id===assigned):[];
 // Lightweight registry only: prevent duplicate inlined GLBs inside plan worker.
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exactNear=manifest?.sha256===details.sha&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height?manifest:null;
 const token=exactNear?`${details.id}-${details.revision}-near-${details.sha.slice(0,12)}`:null;
 const key=token?`builtin:${token}`:null;
 const verifiedAssigned=!!exactNear&&!!key&&found.length===1&&found[0]!.id===`builtin-${token}`&&found[0]!.storageKey===key&&found[0]!.byteLength===exactNear.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const valid=!!exactNear&&!(checkout&&proofer)&&(checkout?checkoutFlatNominal(f):mbkh4eNominal(f))&&(!f.fixtureTypeId||(matches.length===1&&(!assigned||verifiedAssigned)))&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1);
 return {details,valid};
}
export function checkoutProoferReferenceNote(ref:ReturnType<typeof checkoutProoferDrawingReference>){
 if(!ref)return '';
 if(!ref.valid)return '専用機器原寸参照条件外・寸法／設置要確認・上面支持未認証';
 return ref.details.type==='checkout'?'公称H900／参考H910（差10の部位・調整範囲未確認）・開口1155×577×647・天板T30・上面支持／施工未認証':'公称D645＋取手35＝閉時登録参考D680・脚芯663×496（左右55との合計は773、差3mm）・10段65pitch・組合せH1560資料値（実接合未確認）・上面支持／施工未認証';
}
export function checkoutProoferReferenceMetadata(ref:ReturnType<typeof checkoutProoferDrawingReference>):Record<string,string>{
 if(!ref)return {};
 return {CHECKOUT_PROOFER_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',CHECKOUT_PROOFER_TOP_SUPPORT:'UNVERIFIED',CHECKOUT_PROOFER_INSTALLATION:'UNVERIFIED',...(ref.valid?(ref.details.type==='checkout'?{CHECKOUT_FLAT_NOMINAL_H_MM:'900',CHECKOUT_FLAT_REGISTERED_H_MM:'910',CHECKOUT_FLAT_HEIGHT_DIFFERENCE_MM:'10',CHECKOUT_FLAT_HEIGHT_DIFFERENCE_LOCATION:'UNVERIFIED',CHECKOUT_FLAT_OPEN_W_MM:'1155',CHECKOUT_FLAT_OPEN_D_MM:'577',CHECKOUT_FLAT_OPEN_H_MM:'647',CHECKOUT_FLAT_TOP_T_MM:'30',CHECKOUT_FLAT_DRAWER_COUNT:'2',CHECKOUT_FLAT_DRAWER_EXTERIOR:'APPROXIMATE',CHECKOUT_FLAT_OPENING_FL_POSITION:'APPROXIMATE'}:{MBKH_NOMINAL_D_MM:'645',MBKH_FRONT_HANDLE_MM:'35',MBKH_CLOSED_D_MM:'680',MBKH_LEG_PITCH_W_MM:'663',MBKH_LEG_PITCH_D_MM:'496',MBKH_LEG_HEIGHT_MM:'125',MBKH_LEG_SOURCE_SIDE_OFFSET_MM:'55',MBKH_LEG_MODELED_SIDE_OFFSET_MM:'53.5',MBKH_LEG_DIMENSION_CONFLICT_MM:'3',MBKH_RAIL_COUNT:'10',MBKH_RAIL_PITCH_MM:'65',MBKH_COMBINATION_HEIGHT_REFERENCE_MM:'1560',MBKH_COMBINATION_INSTALLATION:'UNVERIFIED'}):{})};
}
export function checkoutProoferPlanMarks(cx:number,cy:number,w:number,d:number,details:CheckoutProoferDrawing){
 const x=cx-w/2,y=cy-d/2;
 if(details.type==='checkout')return {staffEdge:{x1:x,y1:y,x2:x+w,y2:y},body:null,frontStrip:null};
 const p=d*35/680;return {staffEdge:null,body:{x,y:y+p,width:w,height:d-p},frontStrip:{x,y,width:w,height:p}};
}
