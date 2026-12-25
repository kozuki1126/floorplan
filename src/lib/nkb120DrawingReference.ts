import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {isNkb120Reference,nkb120Nominal} from './fixturePlacement';

export const NKB120_DRAWING=Object.freeze({id:'aichi-display-nkb120-back-open-box-shelf-reference',model:'NKB-120',width:1200,depth:600,height:1500,nominalWidth:1200,nominalDepth:600,revision:'0.1.1',sha:'a5844ca1e882d5d2708710f1dfa8aeb12e9d6836f7288e1a03933b9cd8ef622a',source:'https://www.aichi-display.co.jp/item/nkb-mokuseiboxhitosyunou'});
export function nkb120DrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 if(!isNkb120Reference(f))return null;
 const details=NKB120_DRAWING,matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===63396&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 return {details,valid:!!exact&&nkb120Nominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1)};
}



export function nkb120ReferenceNote(ref:{valid:boolean}|null|undefined){
 if(!ref)return '';
 return !ref.valid?'NKB-120 専用参考条件外・要確認':'NKB-120 公称・登録参考1200×600×1500、台FL600、背面開放、箱棚D320×2・深さ30・25ピッチ資料、棚FL1000/1400・幅1120は推定、閉引違扉2・キャスター4/φ70推定、1段30kgメーカー値のみ。荷重・支持・走行・扉作動・安定・仕上色・施工未認証';
}
export function nkb120ReferenceMetadata(ref:{valid:boolean}|null|undefined):Record<string,string>{
 if(!ref)return {};
 return {NKB120_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',NKB120_DIMENSION_SCOPE:'CATALOGUE_FIXED_ENVELOPE_REFERENCE',NKB120_SUPPORT:'EXCLUDED_REFERENCE_ONLY',NKB120_LOAD:'UNVERIFIED',NKB120_MOBILITY:'UNVERIFIED',NKB120_DOOR_OPERATION:'UNVERIFIED',NKB120_STABILITY:'UNVERIFIED',NKB120_INSTALLATION:'UNVERIFIED',NKB120_FINISH:'PHOTO_APPROXIMATION_UNVERIFIED',NKB120_PRICE:'QUOTE_REQUIRED',...(ref.valid?{NKB120_NOMINAL_W_MM:'1200',NKB120_NOMINAL_D_MM:'600',NKB120_NOMINAL_H_MM:'1500',NKB120_COUNTER_FL_MM:'600',NKB120_UPPER_REAR:'OPEN',NKB120_TRAY_COUNT:'2',NKB120_TRAY_D_MM:'320',NKB120_TRAY_DEPTH_SOURCE_MM:'30',NKB120_TRAY_ADJUST_PITCH_MM:'25',NKB120_TRAY_W_ESTIMATE_MM:'1120',NKB120_TRAY_FL_ESTIMATE_MM:'1000,1400',NKB120_MFR_LOAD_KG_PER_TIER:'30',NKB120_SLIDING_DOORS:'2_CLOSED_STATIC',NKB120_CASTERS:'INCLUDED_ESTIMATE_4_DIA70'}:{})};
}
/** App canonical front -Y. Top projection of two stacked boxes is one dashed W1120/D320 overlap. No access/sweep envelope. */
export function nkb120PlanMarks(cx:number,cy:number,width:number,depth:number){
 const x=(v:number)=>cx-width/2+v/1200*width,y=(v:number)=>cy-depth/2+v/600*depth;
 const r=(a:number,b:number,w:number,d:number)=>({x:x(a),y:y(b),width:w/1200*width,height:d/600*depth});
 return {tray:r(40,220,1120,320),posts:[r(4,541,52,49),r(1144,541,52,49)],tracks:[r(51,17.5,562,18),r(587,40.5,562,18)]};
}
