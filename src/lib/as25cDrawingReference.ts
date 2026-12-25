import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {AS25C_PRESET_ID,isAs25cReference,as25cNominal} from './fixturePlacement';
export const AS25C_DRAWING=Object.freeze({id:AS25C_PRESET_ID,model:'AS25C',width:566,depth:847,height:1055,guardOpenHeight:1315,bowlOuterDiameter:480,bowlBodyDiameter:446,bowlHeight:300,bowlCapacityL:45,revision:'0.1.2',sha:'e14909a9c08715586521bb76abd0eee17965d25b31bebb8dfb293248f9a30b29',source:'https://aicohsha.co.jp/wp-content/uploads/2020/03/AS25C.pdf',drawing:'P-88093F',drawingDate:'2026-08-27'});
/** Source-backed dimensions are distinct from the inferred component contours.
 * Guard-open size is reference only; it is not alternate geometry or clearance.
 * Same strict admission as native asset, with unique level/type/assigned asset. */
export function as25cDrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 if(!isAs25cReference(f))return null;
 const details=AS25C_DRAWING;
 const matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[];
 const assigned=matches.length===1?matches[0]!.assetModelId:undefined;
 const found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null;
 const key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const valid=!!exact&&as25cNominal(f)&&(!f.fixtureTypeId||(matches.length===1&&(!assigned||verifiedAssigned)))&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1);
 return {details,valid};
}
export function as25cReferenceNote(ref:ReturnType<typeof as25cDrawingReference>){
 if(!ref)return '';
 if(!ref.valid)return 'AS25C専用閉時原寸参照条件外・寸法／設置要確認・支持未認証';
 return '公称／閉モデル566×847×1055mm・開H1315資料値のみ・ガード安全／支持／施工未認証';
}
export function as25cReferenceMetadata(ref:ReturnType<typeof as25cDrawingReference>):Record<string,string>{
 if(!ref)return {};
 return {AS25C_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',AS25C_TOP_SUPPORT:'UNVERIFIED',AS25C_INSTALLATION:'UNVERIFIED',AS25C_GUARD_SAFETY:'UNVERIFIED',...(ref.valid?{AS25C_CLOSED_W_MM:'566',AS25C_CLOSED_D_MM:'847',AS25C_CLOSED_H_MM:'1055',AS25C_GUARD_OPEN_H_MM:'1315',AS25C_GUARD_OPEN_STATUS:'SOURCE_ONLY',AS25C_BOWL_OD_MM:'480',AS25C_BOWL_BODY_OD_MM:'446',AS25C_BOWL_H_MM:'300',AS25C_BOWL_CAPACITY_L:'45',AS25C_COMPONENT_GEOMETRY:'APPROXIMATE',AS25C_OPERATION:'NOT_MODELED'}:{})};
}

