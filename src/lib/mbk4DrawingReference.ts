import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {isMbk4Reference,mbk4Nominal} from './fixturePlacement';

export const MBK4_DRAWING=Object.freeze({id:'maruzen-mbk4-stand770645850',model:'MBK-4',width:770,depth:645,height:850,revision:'0.1.0',sha:'6384ef3c6ae9731a8b2a95b457910b23f6056cc58b4fe3b417cdb98ac0d8a9b0',source:'https://www.epoch88.com/wp-content/item_spec/MBK-4.pdf',drawing:'02710 / 2007.2',catalog:'https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=27'});
export function mbk4DrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 if(!isMbk4Reference(f))return null;
 const details=MBK4_DRAWING,matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===59316&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 return {details,valid:!!exact&&mbk4Nominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1)};
}
export function mbk4ReferenceNote(ref:{valid:boolean}|null|undefined){
 if(!ref)return '';
 if(!ref.valid)return 'MBK-4専用固定原寸参照条件外・支持／施工要確認';
 return 'MBK-4 公称770×645×850／左7段×2レール88ピッチ・右開口253・上段機器／トレーなし／組合せH1410 vs 単体和1460・差50保留／載置・支持・接合・荷重・施工未認証';
}
export function mbk4ReferenceMetadata(ref:{valid:boolean}|null|undefined):Record<string,string>{
 if(!ref)return {};
 return {MBK4_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',MBK4_SUPPORT:'UNVERIFIED',MBK4_INSTALLATION:'UNVERIFIED',MBK4_CONNECTION:'UNVERIFIED',MBK4_LOAD:'UNVERIFIED',...(ref.valid?{MBK4_NOMINAL_W_MM:'770',MBK4_NOMINAL_D_MM:'645',MBK4_NOMINAL_H_MM:'850',MBK4_RIGHT_OPEN_BAY_W_MM:'253',MBK4_LEFT_RAIL_PAIRS:'7',MBK4_RAIL_PITCH_MM:'88',MBK4_RAIL_FIRST_FL_MM:'200',MBK4_RAIL_FIRST_FL_STATUS:'ESTIMATED',MBK4_LEG_H_MM:'125',MBK4_BODY_H_MM:'685',MBK4_TOP_H_MM:'40',MBK4_TOP_SHEET_THICKNESS_MM:'1.2',MBK4_OVEN_INCLUDED:'FALSE',MBK4_TRAYS_INCLUDED:'FALSE',MBK4_ASSEMBLY_CATALOG_H_MM:'1410',MBK4_ASSEMBLY_STANDALONE_SUM_MM:'1460',MBK4_ASSEMBLY_DIFFERENCE_MM:'50',MBK4_ASSEMBLY_STATUS:'UNVERIFIED'}:{})};
}
/** Hidden lower divider projection only; top remains solid and is not an admitted support surface. */
export function mbk4PlanMarks(cx:number,cy:number,width:number,depth:number){
 const x=cx+82/770*width;
 return {x1:x,y1:cy-depth/2,x2:x,y2:cy+depth/2};
}
