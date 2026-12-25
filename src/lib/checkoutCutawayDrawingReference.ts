import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {CHECKOUT_CUTAWAY_PRESET_ID,isCheckoutCutawayReference,checkoutCutawayNominal} from './fixturePlacement';

export const CHECKOUT_CUTAWAY_DRAWING=Object.freeze({id:CHECKOUT_CUTAWAY_PRESET_ID,model:'61-830-2-1',width:1200,depth:600,height:900,revision:'0.1.0',sha:'5b91d0c30f763b310abb7e4ac5f8f79f28bf9b40ee2dd98e62f7c26e2e6eb15a',source:'https://www.store-express.com/shop/g/g61-830-2-1/',highTopFl:900,lowTopFl:750,step:150,upperUnderside:870,topT:30,storageW:568,storageD:579,storageHighH:648,storageLowH:498,drawerW:518,drawerD:388,drawerH:77,shelfT:20,shelfPitch:60,plinthW:1194,plinthD:558,plinthH:70});
export function checkoutCutawayDrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 if(!isCheckoutCutawayReference(f))return null;
 const details=CHECKOUT_CUTAWAY_DRAWING,matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===184804&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 return {details,valid:!!exact&&checkoutCutawayNominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1)};
}
export function checkoutCutawayReferenceNote(ref:{valid:boolean}|null|undefined){
 if(!ref)return '';
 return !ref.valid?'61-830-2-1 専用固定参考条件外・要確認':'61-830-2-1 公称・登録1200×600×900。スタッフ左高FL900・右低FL750、段差150、天板t30。収納各W568/D579、H648/498、閉引出2右錠、棚3枚t20/60ピッチ、棚例FL310/550・310と小天板奥行80は推定。支持・荷重・操作・錠・安定・施工未認証';
}
export function checkoutCutawayReferenceMetadata(ref:{valid:boolean}|null|undefined):Record<string,string>{
 if(!ref)return {};
 return {CHECKOUT_CUTAWAY_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',CHECKOUT_CUTAWAY_SUPPORT:'UNVERIFIED',CHECKOUT_CUTAWAY_POS_PLACEMENT:'NOT_ADMITTED',CHECKOUT_CUTAWAY_LOAD:'UNVERIFIED',CHECKOUT_CUTAWAY_OPERATION:'NOT_MODELED',CHECKOUT_CUTAWAY_INSTALLATION:'UNVERIFIED',...(ref.valid?{CHECKOUT_CUTAWAY_NOMINAL_W_MM:'1200',CHECKOUT_CUTAWAY_NOMINAL_D_MM:'600',CHECKOUT_CUTAWAY_NOMINAL_H_MM:'900',CHECKOUT_CUTAWAY_HIGH_FL_MM:'900',CHECKOUT_CUTAWAY_LOW_FL_MM:'750',CHECKOUT_CUTAWAY_STEP_MM:'150',CHECKOUT_CUTAWAY_UPPER_UNDERSIDE_MM:'870',CHECKOUT_CUTAWAY_TOP_T_MM:'30',CHECKOUT_CUTAWAY_STORAGE_W_MM:'568',CHECKOUT_CUTAWAY_STORAGE_D_MM:'579',CHECKOUT_CUTAWAY_STORAGE_HIGH_H_MM:'648',CHECKOUT_CUTAWAY_STORAGE_LOW_H_MM:'498',CHECKOUT_CUTAWAY_DRAWER_INNER_MM:'518,388,77',CHECKOUT_CUTAWAY_DRAWER_COUNT:'2_CLOSED_STATIC',CHECKOUT_CUTAWAY_RIGHT_LOCK:'STATIC',CHECKOUT_CUTAWAY_SHELF_T_MM:'20',CHECKOUT_CUTAWAY_SHELF_PITCH_MM:'60',CHECKOUT_CUTAWAY_SHELF_FL_ESTIMATE_MM:'310,550,310',CHECKOUT_CUTAWAY_PRIVACY_CAP_D_ESTIMATE_MM:'80',CHECKOUT_CUTAWAY_PLINTH_MM:'1194,558,70',CHECKOUT_CUTAWAY_STAFF_FRONT:'LOCAL_MINUS_Y'}:{})};
}
/** App local staff front −Y; the step split at x610 and rear cap D80 are estimated model projections, not manufacturer fabrication dimensions. */
export function checkoutCutawayPlanMarks(cx:number,cy:number,width:number,depth:number){
 const x=(v:number)=>cx-width/2+v/1200*width,y=(v:number)=>cy-depth/2+v/600*depth;
 return {split:{x1:x(610),y1:y(0),x2:x(610),y2:y(600)},cap:{x1:x(610),y1:y(520),x2:x(1200),y2:y(520)}};
}
