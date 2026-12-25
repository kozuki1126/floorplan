import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {CHECKOUT_SMALLTOP_PRESET_ID,isCheckoutSmalltopReference,checkoutSmalltopNominal} from './fixturePlacement';
export const CHECKOUT_SMALLTOP_DRAWING=Object.freeze({id:CHECKOUT_SMALLTOP_PRESET_ID,model:'61-830-18-1',width:1200,depth:600,height:1100,staffTopHeight:900,smallTopHeight:1100,smallTopDepth:200,topThickness:30,smallTopUnderside:1070,smallTopClear:170,storageW:1156,storageD:579,storageH:648,drawerCount:2,drawerW:518,drawerD:388,drawerH:77,openShelves:0,revision:'0.1.0',sha:'aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2',source:'https://www.store-express.com/shop/g/g61-830-18-1/'});
/** Static exact open type only. Source-backed heights are not support or POS placement admission. */
export function checkoutSmalltopDrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 if(!isCheckoutSmalltopReference(f))return null;
 const details=CHECKOUT_SMALLTOP_DRAWING,matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===85952&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 return {details,valid:!!exact&&checkoutSmalltopNominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1)};
}
export function checkoutSmalltopReferenceNote(ref:{valid:boolean}|null|undefined){
 if(!ref)return '';
 if(!ref.valid)return '61-830-18-1専用固定原寸参照条件外・寸法／設置要確認・支持未認証';
 return '公称1200×600×1100／スタッフ天板H900・客小天板H1100/D200/T30・下空170／下部開口1156×579×648・閉引出2右鍵・可動棚0／POS載置・開閉・支持・施工未認証';
}
export function checkoutSmalltopReferenceMetadata(ref:{valid:boolean}|null|undefined):Record<string,string>{
 if(!ref)return {};
 return {CHECKOUT_SMALLTOP_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',CHECKOUT_SMALLTOP_SUPPORT:'UNVERIFIED',CHECKOUT_SMALLTOP_POS_PLACEMENT:'NOT_ADMITTED',CHECKOUT_SMALLTOP_INSTALLATION:'UNVERIFIED',CHECKOUT_SMALLTOP_OPERATION:'NOT_MODELED',...(ref.valid?{CHECKOUT_SMALLTOP_NOMINAL_W_MM:'1200',CHECKOUT_SMALLTOP_NOMINAL_D_MM:'600',CHECKOUT_SMALLTOP_NOMINAL_H_MM:'1100',CHECKOUT_SMALLTOP_STAFF_H_MM:'900',CHECKOUT_SMALLTOP_CUSTOMER_H_MM:'1100',CHECKOUT_SMALLTOP_CUSTOMER_D_MM:'200',CHECKOUT_SMALLTOP_TOP_T_MM:'30',CHECKOUT_SMALLTOP_CUSTOMER_UNDERSIDE_MM:'1070',CHECKOUT_SMALLTOP_CLEAR_H_MM:'170',CHECKOUT_SMALLTOP_STORAGE_W_MM:'1156',CHECKOUT_SMALLTOP_STORAGE_D_MM:'579',CHECKOUT_SMALLTOP_STORAGE_H_MM:'648',CHECKOUT_SMALLTOP_DRAWER_COUNT:'2',CHECKOUT_SMALLTOP_DRAWER_STATE:'CLOSED_STATIC',CHECKOUT_SMALLTOP_RIGHT_LOCK:'STATIC',CHECKOUT_SMALLTOP_ADJUSTABLE_SHELVES:'0',CHECKOUT_SMALLTOP_LOWER_PARTITIONS:'0',CHECKOUT_SMALLTOP_OPTIONAL_BAG_SHELF:'NOT_MOUNTED',CHECKOUT_SMALLTOP_GEOMETRY:'SOURCE_DIMENSIONS_AND_APPROXIMATE_DETAILS'}:{})};
}
