import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {isMrs060Reference,mrs060Nominal} from './fixturePlacement';

export const MRS060_DRAWING=Object.freeze({id:'galilei-mrs060fwsr2-15-closed-rear7435-reference',model:'MRS-060FWSR2-15',width:602,depth:743.5,height:1500,nominalWidth:600,nominalDepth:650,revision:'0.1.0',sha:'c2494bf24e7d745aeb8c8f8ee2dc00d6f93c964263335c87efbb760f443703ff',source:'https://www.galilei.co.jp/Files/siyozu/MRS-060FWSR2-15.pdf'});
export function mrs060DrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 if(!isMrs060Reference(f))return null;
 const details=MRS060_DRAWING,matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===41032&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 return {details,valid:!!exact&&mrs060Nominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1)};
}
export function mrs060ReferenceNote(ref:{valid:boolean}|null|undefined){
 if(!ref)return '';
 return !ref.valid?'MRS-060FWSR2-15専用閉時原寸参考条件外・要確認':'MRS-060FWSR2-15 公称600（前幅602）×650×1500／閉時参考D743.5（本体600＋背50＋前93.5）／6棚490×400、FL推定・資料ピッチ155/155/130/130/130／資料三層ガラス・モデル単層視覚参考／開扉110°・D1262・側227・調整H1510は資料のみ／冷凍・開閉・断熱・電気・支持・荷重・施工未認証';
}
export function mrs060ReferenceMetadata(ref:{valid:boolean}|null|undefined):Record<string,string>{
 if(!ref)return {};
 return {MRS060_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',MRS060_SUPPORT:'UNVERIFIED',MRS060_INSTALLATION:'UNVERIFIED',MRS060_FREEZING:'UNVERIFIED',MRS060_ELECTRICAL:'UNVERIFIED',MRS060_LOAD:'UNVERIFIED',MRS060_OPERATION:'UNVERIFIED',MRS060_ACTUAL_OCCUPANCY:'UNVERIFIED',...(ref.valid?{MRS060_NOMINAL_W_MM:'600',MRS060_FRONT_W_MM:'602',MRS060_NOMINAL_D_MM:'650',MRS060_NOMINAL_H_MM:'1500',MRS060_CLOSED_D_MM:'743.5',MRS060_CARCASS_D_MM:'600',MRS060_REAR_PROJECTION_MM:'50',MRS060_FRONT_PROJECTION_MM:'93.5',MRS060_SHELF_COUNT:'6',MRS060_SHELF_W_MM:'490',MRS060_SHELF_D_MM:'400',MRS060_SHELF_PITCH_MM:'155/155/130/130/130',MRS060_SHELF_FL_MM:'450/605/760/890/1020/1150',MRS060_SHELF_FL_STATUS:'ESTIMATED',MRS060_FOOT_PITCH_W_MM:'540',MRS060_FOOT_PITCH_D_MM:'508',MRS060_GLASS_SOURCE:'TRIPLE',MRS060_GLASS_MODEL:'SINGLE_VISUAL_PROXY',MRS060_OPEN_ANGLE_DEG:'110',MRS060_OPEN_D_MM:'1262',MRS060_OPEN_SIDE_MM:'227',MRS060_ADJUSTED_H_MM:'1510',MRS060_OPEN_ADJUSTED_STATUS:'SOURCE_ONLY',MRS060_STATE:'CLOSED_STATIC_EMPTY'}:{})};
}
export function mrs060PlanMarks(cx:number,cy:number,width:number,depth:number){
 // Manufacturer standalone top projection is front-down; the app plan
 // and VerifiedNativeFrontAlignment use front=-localY at fixture rotation 0.
 // Transform source rear-origin coordinates by 180° around the registered
 // center; these symmetric transverse marks keep positive extents.
 const x=(v:number)=>cx-width/2+v/602*width,y=(v:number)=>cy+depth/2-v/743.5*depth;
 const r=(a:number,b:number,w:number,h:number)=>({x:x(a),y:y(b+h),width:w/602*width,height:h/743.5*depth});
 return {body:r(1,50,600,600),rearStrip:r(0,0,602,50),frontStrip:r(0,650,602,93.5),door:{x1:x(1),y1:y(697.5),x2:x(601),y2:y(697.5)}};
}
