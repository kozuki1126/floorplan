import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {isMihl10Reference,mihl10Nominal} from './fixturePlacement';

export const MIHL10_DRAWING=Object.freeze({id:'maruzen-mihl10-back1325-reference',model:'MIHL-10',width:600,depth:765,height:1325,nominalDepth:750,nominalHeight:450,revision:'0.1.0',sha:'ea3ba41e4594519045024f9bc2562c12c850d6e283f0822f696a5c872c248247',source:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MIHL-10.pdf'});
export function mihl10DrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 if(!isMihl10Reference(f))return null;
 const details=MIHL10_DRAWING,matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===62928&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 return {details,valid:!!exact&&mihl10Nominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1)};
}
export function mihl10ReferenceNote(ref:{valid:boolean}|null|undefined){
 if(!ref)return '';
 return !ref.valid?'MIHL-10専用原寸参考条件外・要確認':'MIHL-10 公称本体600×750×450・資料総H1325／登録D765は前出15推定、設置占有未認証／500角プレート・2輪半径推定・脚芯486×593／OFF・鍋なし／加熱・保温・電気・支持・荷重・施工未認証';
}
export function mihl10ReferenceMetadata(ref:{valid:boolean}|null|undefined):Record<string,string>{
 if(!ref)return {};
 return {MIHL10_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',MIHL10_SUPPORT:'UNVERIFIED',MIHL10_INSTALLATION:'UNVERIFIED',MIHL10_THERMAL:'UNVERIFIED',MIHL10_ELECTRICAL:'UNVERIFIED',MIHL10_LOAD:'UNVERIFIED',MIHL10_ACTUAL_OCCUPANCY:'UNVERIFIED',...(ref.valid?{MIHL10_NOMINAL_W_MM:'600',MIHL10_NOMINAL_D_MM:'750',MIHL10_NOMINAL_H_MM:'450',MIHL10_TOTAL_H_MM:'1325',MIHL10_REFERENCE_D_MM:'765',MIHL10_FRONT_PROJECTION_MM:'15',MIHL10_FRONT_PROJECTION_STATUS:'ESTIMATED',MIHL10_BACKGUARD_H_MM:'750',MIHL10_CAP_H_MM:'125',MIHL10_PLATE_W_MM:'500',MIHL10_PLATE_D_MM:'500',MIHL10_RING_COUNT:'2',MIHL10_RING_RADII_STATUS:'ESTIMATED',MIHL10_LEG_PITCH_W_MM:'486',MIHL10_LEG_PITCH_D_MM:'593',MIHL10_LEG_CLEARANCE_MM:'150',MIHL10_STATE:'STATIC_OFF',MIHL10_COOKWARE_INCLUDED:'FALSE',MIHL10_CABLE_INCLUDED:'FALSE'}:{})};
}
export function mihl10PlanMarks(cx:number,cy:number,width:number,depth:number){
 const x=(v:number)=>cx-width/2+v/600*width,y=(v:number)=>cy-depth/2+v/765*depth;
 const r=(a:number,b:number,w:number,h:number)=>({x:x(a),y:y(b),width:w/600*width,height:h/765*depth});
 return {body:r(0,0,600,750),frontStrip:r(0,750,600,15),plate:r(50,115,500,500),guard:r(0,0,600,60),rings:[177,222].map(rad=>({cx:x(300),cy:y(365),rx:rad/600*width,ry:rad/765*depth}))};
}
