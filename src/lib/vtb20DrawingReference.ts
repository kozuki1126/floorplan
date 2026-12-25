import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {isVtb20Reference,vtb20Nominal} from './fixturePlacement';

export const VTB20_DRAWING=Object.freeze({id:'glory-vtb20-closed-ticket-reference-d360-estimated',model:'VT-B20',width:600,depth:360,height:1600,nominalWidth:600,nominalDepth:300,revision:'0.1.1',sha:'4dbde01c0181db628c0349b2f86a295453a8930ad3978704d00a36d66456548f',source:'https://www.glory.co.jp/files/topics/59_ext_24_0.pdf'});
export function vtb20DrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 if(!isVtb20Reference(f))return null;
 const details=VTB20_DRAWING,matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===125424&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 return {details,valid:!!exact&&vtb20Nominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1)};
}


export function vtb20ReferenceNote(ref:{valid:boolean}|null|undefined){
 if(!ref)return '';
 return !ref.valid?'VT-B20 専用推定参考条件外・要確認':'VT-B20 公称600×300×1600（突起除）／前(50)含むD350資料参考／後10推定込み閉時登録600×360×1600（差0/+60/0、実機最大未確認）／固定64口座・閉空OFF・二受け口／開110°・前最大569・側最大250は資料のみ／支持・扉作動・決済・電気・安定・設置未認証';
}
export function vtb20ReferenceMetadata(ref:{valid:boolean}|null|undefined):Record<string,string>{
 if(!ref)return {};
 return {VTB20_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',VTB20_DIMENSION_SCOPE:'ESTIMATED_CLOSED_REFERENCE_NOT_MANUFACTURER_MAXIMUM',VTB20_ACTUAL_OCCUPANCY:'UNVERIFIED',VTB20_SUPPORT:'EXCLUDED_REFERENCE_ONLY',VTB20_LOAD:'UNVERIFIED',VTB20_PAYMENT:'UNVERIFIED',VTB20_OPERATION:'UNVERIFIED',VTB20_DOOR_SWEEP:'UNVERIFIED',VTB20_STABILITY:'UNVERIFIED',VTB20_ELECTRICAL:'UNVERIFIED',VTB20_INSTALLATION:'UNVERIFIED',VTB20_PRICE_STATUS:'MANUFACTURER_UNVERIFIED',...(ref.valid?{VTB20_NOMINAL_W_MM:'600',VTB20_NOMINAL_D_MM:'300',VTB20_NOMINAL_H_MM:'1600',VTB20_FRONT_PROJECTION_BRACKET_MM:'50',VTB20_FRONT_ONLY_REFERENCE_D_MM:'350',VTB20_REAR_PROJECTION_ESTIMATE_MM:'10',VTB20_ESTIMATED_W_MM:'600',VTB20_ESTIMATED_D_MM:'360',VTB20_ESTIMATED_H_MM:'1600',VTB20_NOMINAL_DELTA_D_MM:'60',VTB20_BODY_H_MM:'1570',VTB20_FEET_HEIGHT_BRACKET_MM:'30',VTB20_BUTTONS_FIXED_CONFIG:'64',VTB20_OUTPUT_POCKETS:'2',VTB20_SCREEN:'OFF',VTB20_STATE:'CLOSED_EMPTY_STATIC',VTB20_DOOR_OPEN_SOURCE_DEG:'110',VTB20_DOOR_FRONT_MAX_SOURCE_MM:'569',VTB20_DOOR_SIDE_MAX_SOURCE_MM:'250',VTB20_STABILIZER_OPTION:'EXCLUDED',VTB20_CASHLESS_OPTION:'EXCLUDED'}:{})};
}
/** App local front is negative Y. Estimated total envelope, never a swept envelope or installation mask. */
export function vtb20PlanMarks(cx:number,cy:number,width:number,depth:number){
 const x=(v:number)=>cx-width/2+v/600*width,y=(v:number)=>cy-depth/2+v/360*depth;
 const r=(a:number,b:number,w:number,d:number)=>({x:x(a),y:y(b),width:w/600*width,height:d/360*depth});
 return {body:r(0,50,600,300),outlet:r(32,0,330,50),rear:r(283,350,34,10)};
}
