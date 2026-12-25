import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {MGF18K_PRESET_ID,isMgf18kReference,mgf18kNominal} from './fixturePlacement';
export const MGF18K_DRAWING=Object.freeze({id:MGF18K_PRESET_ID,model:'MGF-18K',width:430,depth:600,height:1015,nominalHeight:800,backguardHeight:150,backguardTop:950,chimneyAdditional:65,tankOpeningWidth:390,tankOpeningDepth:440,tankBottomWidth:370,tankDepth:120,legPitchX:404,legPitchY:547,controlCoverOpenFront:125,revision:'0.1.2',sha:'74ccb9defa086053564ef05fbe3192420e35163c512b35adf825cf39a648ef28',source:'https://www.maruzen-kitchen.co.jp/thai/drawing/Fryer/MGF-18K%2816.1%29.pdf',drawing:'06803 / 2016.1'});
/** Exact fixed naked reference envelope only: no accessory/installation or process admission. */
export function mgf18kDrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 if(!isMgf18kReference(f))return null;
 const details=MGF18K_DRAWING,matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===45092&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 const valid=!!exact&&mgf18kNominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1);
 return {details,valid};
}
export function mgf18kReferenceNote(ref:{valid:boolean}|null|undefined){
 if(!ref)return '';
 if(!ref.valid)return 'MGF-18K専用固定原寸参照条件外・寸法／設置要確認・支持未認証';
 return '公称430×600×800／BG上端950・煙突込固定H1015mm・開カバー前出125資料のみ・油切板未装着／全占有・安全・支持・施工未認証';
}
export function mgf18kReferenceMetadata(ref:{valid:boolean}|null|undefined):Record<string,string>{
 if(!ref)return {};
 return {MGF18K_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',MGF18K_TOP_SUPPORT:'UNVERIFIED',MGF18K_INSTALLATION:'UNVERIFIED',MGF18K_GAS_HEAT_OIL_SAFETY:'UNVERIFIED',MGF18K_COMPLETE_OCCUPANCY:'UNVERIFIED',...(ref.valid?{MGF18K_NOMINAL_W_MM:'430',MGF18K_NOMINAL_D_MM:'600',MGF18K_NOMINAL_H_MM:'800',MGF18K_BG_H_MM:'150',MGF18K_BG_TOP_MM:'950',MGF18K_CHIMNEY_ADDITIONAL_MM:'65',MGF18K_FIXED_W_MM:'430',MGF18K_FIXED_D_MM:'600',MGF18K_FIXED_H_MM:'1015',MGF18K_TANK_OPEN_W_MM:'390',MGF18K_TANK_OPEN_D_MM:'440',MGF18K_TANK_BOTTOM_W_MM:'370',MGF18K_TANK_DEPTH_MM:'120',MGF18K_LEG_PITCH_X_MM:'404',MGF18K_LEG_PITCH_Y_MM:'547',MGF18K_CONTROL_OPEN_FRONT_MM:'125',MGF18K_CONTROL_OPEN_STATUS:'SOURCE_ONLY',MGF18K_OIL_BOARD:'UNMOUNTED_DIMENSIONS_UNCONFIRMED',MGF18K_TANK_STATE:'EMPTY_STATIC',MGF18K_CONTROL_STATE:'CLOSED_STATIC',MGF18K_HEAT_PIPE_VISUAL:'APPROXIMATE_NONFUNCTIONAL',MGF18K_OPERATION:'NOT_MODELED'}:{})};
}
