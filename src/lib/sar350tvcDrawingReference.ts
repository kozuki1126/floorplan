import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {isSar350tvcReference,sar350tvcNominal} from './fixturePlacement';
export const SAR350TVC_DRAWING=Object.freeze({id:'panasonic-sar350tvc-open-three-shelf-glass-sides',model:'SAR-350TVC',width:890,depth:600,height:1500,insideWidth:845,shelfDepth:300,insideHeight:898,shelfCount:3,shelfPositions:[710,920,1130] as readonly number[],shelfProjection:305,frontThickness:25,bottomDeckDepth:395,bottomDeckFL:485,frontLipFL:500,shadeWidth:850,adjustPitch:15,adjustStations:43,adjustSpan:645,casterPitchX:750,casterPitchY:338,adjusterPitchX:804,revision:'0.1.0',sha:'69496f02330cc5f27808a25f33c0f9e914b7744b786f85cf754bbdee39b3696f',source:'https://www.epoch88.com/wp-content/item_spec/SAR-350TVC.pdf',drawing:'SAR-350TVC-00 / 847-000-43 / 2019-03-06',manufacturerSource:'https://panasonic.co.jp/hvac-cc/biz/products/cold-chain/item/details.php?no=SAR-350TVC'});
export function sar350tvcDrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 if(!isSar350tvcReference(f))return null;
 const details=SAR350TVC_DRAWING,matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===66852&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 return {details,valid:!!exact&&sar350tvcNominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1)};
}
export function sar350tvcReferenceNote(ref:{valid:boolean}|null|undefined){
 if(!ref)return '';
 if(!ref.valid)return 'SAR-350TVC専用固定原寸参照条件外・寸法／設置要確認・支持未認証';
 return '公称890×600×1500／正面開放・左右ガラス・空棚3／内W845・棚D300・H898／棚FL710/920/1130固定参考・底D395/FL485／棚移動・連結・冷却・荷重・支持・施工未認証';
}
export function sar350tvcReferenceMetadata(ref:{valid:boolean}|null|undefined):Record<string,string>{
 if(!ref)return {};
 return {SAR350TVC_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',SAR350TVC_SUPPORT:'UNVERIFIED',SAR350TVC_INSTALLATION:'UNVERIFIED',SAR350TVC_COOLING:'UNVERIFIED',SAR350TVC_TEMPERATURE:'UNVERIFIED',SAR350TVC_LOAD:'UNVERIFIED',SAR350TVC_CONNECTION:'UNVERIFIED',SAR350TVC_COMPLETE_OCCUPANCY:'UNVERIFIED',...(ref.valid?{SAR350TVC_NOMINAL_W_MM:'890',SAR350TVC_NOMINAL_D_MM:'600',SAR350TVC_NOMINAL_H_MM:'1500',SAR350TVC_INNER_W_MM:'845',SAR350TVC_INNER_D_MM:'300',SAR350TVC_INNER_H_MM:'898',SAR350TVC_SHELF_COUNT:'3',SAR350TVC_SHELF_REFERENCE_FL_MM:'710/920/1130',SAR350TVC_SHELF_PROJECTION_MM:'305',SAR350TVC_FRONT_THICKNESS_MM:'25',SAR350TVC_SHELF_ADJUST_PITCH_MM:'15',SAR350TVC_SHELF_ADJUST_STATIONS:'43',SAR350TVC_SHELF_ADJUST_SPAN_MM:'645',SAR350TVC_SHELF_ADJUST_STATUS:'SOURCE_ONLY',SAR350TVC_BOTTOM_DECK_D_MM:'395',SAR350TVC_BOTTOM_DECK_FL_MM:'485',SAR350TVC_FRONT_LIP_FL_MM:'500',SAR350TVC_SHADE_W_MM:'850',SAR350TVC_SHADE_STATE:'STOWED_STATIC',SAR350TVC_FRONT_STATE:'OPEN_EMPTY_STATIC',SAR350TVC_SIDE_GLASS:'ILLUSTRATIVE_BOTH_SIDES',SAR350TVC_SIDE_PANEL_REMOVAL:'UNVERIFIED',SAR350TVC_CASTER_PITCH_X_MM:'750',SAR350TVC_CASTER_PITCH_Y_MM:'338',SAR350TVC_ADJUSTER_PITCH_X_MM:'804',SAR350TVC_LED_STATE:'OFF_STATIC'}:{})};
}
/** Exact registered-only local plan projection; three tiers share one horizontal projection.
 * Front is local −Y. Side lines are illustrative glass; no front-glass or joining symbol. */
export function sar350tvcPlanMarks(cx:number,cy:number,width:number,depth:number){
 const X=(v:number)=>cx+width*(v-445)/890,Y=(v:number)=>cy+depth*(v-300)/600;
 const line=(x1:number,y1:number,x2:number,y2:number)=>({x1:X(x1),y1:Y(y1),x2:X(x2),y2:Y(y2)});
 return {sideGlass:[line(22.5,10.2,22.5,445.8),line(867.5,10.2,867.5,445.8)],rearBand:line(22.5,456,867.5,456),shelfProjection:line(25,150.5,865,150.5)};
}
