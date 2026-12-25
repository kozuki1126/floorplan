import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {isMrycl06Reference,mrycl06Nominal} from './fixturePlacement';

export const MRYCL06_DRAWING=Object.freeze({
 id:'maruzen-mrycl06-fixed-lift1190',model:'MRY-CL06',width:600,depth:700,height:1190,nominalHeight:800,bgHeight:950,exhaustHeight:1145,sideShelfHeight:850,lowerLiftEstimate:1030,shaftHighHeight:1190,revision:'0.1.0',sha:'d42920180d00eede02e3d10d8a01b01576eeecf8b23bb65e68f9ecf588a6529d',source:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MRY-CL06.pdf',drawing:'06797 / 2024.10',
});
export function mrycl06DrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 if(!isMrycl06Reference(f))return null;
 const details=MRYCL06_DRAWING,matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===171776&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 return {details,valid:!!exact&&mrycl06Nominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1)};
}
export function mrycl06ReferenceNote(ref:{valid:boolean}|null|undefined){
 if(!ref)return '';
 if(!ref.valid)return 'MRY-CL06専用固定原寸参照条件外・寸法／設置要確認・支持未認証';
 return 'MRY-CL06 公称600×700×800／BG950／排気1145／固定リフト上端1190・1上5下推定・6閉蓋・籠なし／設備機能・運転・熱・配管・荷重・支持・施工未認証';
}
export function mrycl06ReferenceMetadata(ref:{valid:boolean}|null|undefined):Record<string,string>{
 if(!ref)return {};
 return {MRYCL06_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',MRYCL06_SUPPORT:'UNVERIFIED',MRYCL06_INSTALLATION:'UNVERIFIED',MRYCL06_OPERATION:'UNVERIFIED',MRYCL06_LOAD:'UNVERIFIED',MRYCL06_COMPLETE_OCCUPANCY:'UNVERIFIED',...(ref.valid?{MRYCL06_NOMINAL_W_MM:'600',MRYCL06_NOMINAL_D_MM:'700',MRYCL06_NOMINAL_H_MM:'800',MRYCL06_FIXED_W_MM:'600',MRYCL06_FIXED_D_MM:'700',MRYCL06_FIXED_H_MM:'1190',MRYCL06_BG_REF_H_MM:'950',MRYCL06_EXHAUST_REF_H_MM:'1145',MRYCL06_SIDE_SHELF_REF_H_MM:'850',MRYCL06_LIFT_HIGH_COUNT:'1',MRYCL06_LIFT_LOW_COUNT:'5',MRYCL06_LOW_LIFT_REF_H_MM:'1030',MRYCL06_LOW_LIFT_HEIGHT_STATUS:'ESTIMATED',MRYCL06_SHUTTER_COUNT:'6',MRYCL06_SHUTTER_STATE:'CLOSED_STATIC',MRYCL06_MODELED_BASKET_COUNT:'0',MRYCL06_TANK_SOURCE_MM:'340/475/220',MRYCL06_TANK_SOURCE_ONLY:'TRUE',MRYCL06_FOOT_PITCH_MM:'400/567',MRYCL06_OPERATIONAL_OCCUPANCY:'UNVERIFIED'}:{})};
}
/** Approximate six CLOSED shutter cover centers, not apertures or basket geometry. Local front −Y. */
export function mrycl06PlanMarks(cx:number,cy:number,width:number,depth:number){
 return [-75,75].flatMap(x=>[-145,5,155].map(y=>({cx:cx+x/600*width,cy:cy+y/700*depth,rx:66/600*width,ry:66/700*depth})));
}
