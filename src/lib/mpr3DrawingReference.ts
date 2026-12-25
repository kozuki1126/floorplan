import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {isMpr3Reference,mpr3Nominal} from './fixturePlacement';

export const MPR3_DRAWING=Object.freeze({id:'makitech-mpr3-c-cage-8576561700-reference',model:'MPR-3',width:857,depth:656,height:1700,nominalWidth:850,nominalDepth:650,revision:'0.1.1',sha:'f58200791ab4174a932c29404dd34a29b8ba921c6df6b8c5bccf649d87c973bc',source:'https://www.makitech.co.jp/support/download?id=9999'});
export function mpr3DrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 if(!isMpr3Reference(f))return null;
 const details=MPR3_DRAWING,matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===216688&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 return {details,valid:!!exact&&mpr3Nominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1)};
}

export function mpr3ReferenceNote(ref:{valid:boolean}|null|undefined){
 if(!ref)return '';
 return !ref.valid?'MPR-3 C型専用固定参考原寸条件外・要確認':'MPR-3 C型 呼称850×650×1700／公式図最外857×656×1700（差+7/+6/0）／販売店別記859×654.5は未確認／格子FL212・閉黄バーFL1255.8・φ150四輪自在・前2ストッパ／旋回占有・移動・折畳・支持・荷重・安定・搬入動線・施工未認証';
}
export function mpr3ReferenceMetadata(ref:{valid:boolean}|null|undefined):Record<string,string>{
 if(!ref)return {};
 return {MPR3_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',MPR3_SUPPORT:'UNVERIFIED',MPR3_LOAD:'UNVERIFIED',MPR3_OPERATION:'UNVERIFIED',MPR3_STABILITY:'UNVERIFIED',MPR3_SWEEP:'UNVERIFIED',MPR3_TRANSPORT_ROUTE:'UNVERIFIED',MPR3_INSTALLATION:'UNVERIFIED',MPR3_ACTUAL_OCCUPANCY:'UNVERIFIED',...(ref.valid?{MPR3_NOMINAL_W_MM:'850',MPR3_NOMINAL_D_MM:'650',MPR3_NOMINAL_H_MM:'1700',MPR3_FIXED_W_MM:'857',MPR3_FIXED_D_MM:'656',MPR3_FIXED_H_MM:'1700',MPR3_NOMINAL_DELTA_W_MM:'7',MPR3_NOMINAL_DELTA_D_MM:'6',MPR3_RETAIL_ALT_W_MM:'859',MPR3_RETAIL_ALT_D_MM:'654.5',MPR3_RETAIL_ALT_STATUS:'SOURCE_DISAGREEMENT_UNVERIFIED',MPR3_INNER_W_MM:'790',MPR3_INNER_D_MM:'595',MPR3_INNER_H_MM:'1449',MPR3_DECK_FL_MM:'212',MPR3_CLOSED_BAR_FL_MM:'1255.8',MPR3_WHEEL_DIAMETER_MM:'150',MPR3_WHEEL_COUNT:'4',MPR3_BRAKE_COUNT:'2',MPR3_STATE:'DEPLOYED_STATIC_EMPTY_CLOSED_BAR',MPR3_PRICE_STATUS:'MANUFACTURER_UNVERIFIED'}:{})};
}
export function mpr3PlanMarks(cx:number,cy:number,width:number,depth:number){
 // App plan points front=-localY. Deck and rods are schematic projections, not support/load or caster swept footprint.
 const x=(v:number)=>cx-width/2+v/857*width,y=(v:number)=>cy-depth/2+v/656*depth;
 const l=(a:number,b:number,c:number,d:number)=>({x1:x(a),y1:y(b),x2:x(c),y2:y(d)});
 const deck={x:x(32.5),y:y(15),width:792/857*width,height:626/656*depth};
 return {deck,cage:[l(16,15.5,16,640.5),l(16,640.5,841,640.5),l(841,640.5,841,15.5)],bar:l(33.5,16,823.5,16),grate:[...Array.from({length:4},(_,i)=>l(32.5+792*(i+1)/5,15,32.5+792*(i+1)/5,641)),...Array.from({length:3},(_,i)=>l(32.5,15+626*(i+1)/4,824.5,15+626*(i+1)/4))]};
}
