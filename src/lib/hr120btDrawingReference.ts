import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {isHr120btReference,hr120btNominal} from './fixturePlacement';
export const HR120BT_DRAWING=Object.freeze({id:'hoshizaki-hr120bt-handle683',model:'HR-120BT',width:1200,depth:683,height:1910,nominalDepth:650,handleProjection:33,doorWidth:563,doorHeight:706,doorCount:4,openDepth:1191,openSideProjection:58,footPitchX:1080,footPitchY:480,footHeight:90,revision:'0.1.0',sha:'53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64',source:'https://www.epoch88.com/wp-content/item_spec/HR-120BT.pdf',drawing:'D39032 / 2024-09-30',manufacturerSource:'https://www.hoshizaki.co.jp/p/f-refrigerator/vertical/hr-120t/'});
export function hr120btDrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 if(!isHr120btReference(f))return null;
 const details=HR120BT_DRAWING,matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===118700&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 return {details,valid:!!exact&&hr120btNominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1)};
}
export function hr120btReferenceNote(ref:{valid:boolean}|null|undefined){
 if(!ref)return '';
 if(!ref.valid)return 'HR-120BT専用閉時原寸参照条件外・寸法／設置要確認・支持未認証';
 return 'HR-120BT 公称1200×650×1910／取手33込固定D683・閉4扉563×706・開扉D1191資料値のみ／4脚芯1080×480／冷却・取付・荷重・支持・施工未認証';
}
export function hr120btReferenceMetadata(ref:{valid:boolean}|null|undefined):Record<string,string>{
 if(!ref)return {};
 return {HR120BT_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',HR120BT_SUPPORT:'UNVERIFIED',HR120BT_INSTALLATION:'UNVERIFIED',HR120BT_COOLING:'UNVERIFIED',HR120BT_LOAD:'UNVERIFIED',HR120BT_COMPLETE_OCCUPANCY:'UNVERIFIED',...(ref.valid?{HR120BT_NOMINAL_W_MM:'1200',HR120BT_NOMINAL_D_MM:'650',HR120BT_NOMINAL_H_MM:'1910',HR120BT_FIXED_W_MM:'1200',HR120BT_FIXED_D_MM:'683',HR120BT_FIXED_H_MM:'1910',HR120BT_HANDLE_PROJECTION_MM:'33',HR120BT_DOOR_COUNT:'4',HR120BT_DOOR_W_MM:'563',HR120BT_DOOR_H_MM:'706',HR120BT_DOOR_STATE:'CLOSED_STATIC',HR120BT_OPEN_DEPTH_MM:'1191',HR120BT_OPEN_SIDE_PROJECTION_MM:'58',HR120BT_OPEN_STATUS:'SOURCE_ONLY',HR120BT_FOOT_COUNT:'4',HR120BT_FOOT_PITCH_X_MM:'1080',HR120BT_FOOT_PITCH_Y_MM:'480',HR120BT_FOOT_REFERENCE_H_MM:'90',HR120BT_HEIGHT_ADJUSTMENT_MM:'1910/1940',HR120BT_HEIGHT_ADJUSTMENT_STATUS:'SOURCE_ONLY',HR120BT_DISPLAY_STATE:'OFF_STATIC'}:{})};
}
/** Local front −Y. Actual outer footprint includes grip; underlying body D650 and front strip 33 only schematic. */
export function hr120btPlanMarks(cx:number,cy:number,width:number,depth:number){
 const x=cx-width/2,y=cy-depth/2,strip=depth*33/683;
 return {body:{x,y:y+strip,width,height:depth-strip},frontStrip:{x,y,width,height:strip}};
}
