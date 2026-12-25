import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {isTreWtNbReference,treWtNbNominal} from './fixturePlacement';
const common={depth:600,height:850,topThickness:1.2,cleanSpace:150,estimatedShelfFL:175,estimatedPanelDepth:480,estimatedLegDia:38,estimatedLegPitchDepth:495,revision:'0.1.0',source:'https://www.tanico.co.jp/catalog/PDF/sougou/88.pdf?20251001=',sourceFeatures:'https://www.tanico.co.jp/catalog/PDF/sougou/83-84.pdf?20251001=#page=1'} as const;
export const TRE_WT_NB_DRAWINGS=Object.freeze([
 {...common,id:'tanico-tre-wt90nb',model:'TRE-WT-90NB',width:900,slatNominals:[350,350]as readonly number[],estimatedLegPitchWidth:834,sha:'0d9cbbe8d6eb5808fa6a6011b1784a1308bd42db821af8e51de2070745b3397f',bytes:63680},
 {...common,id:'tanico-tre-wt150nb',model:'TRE-WT-150NB',width:1500,slatNominals:[250,350,350,350]as readonly number[],estimatedLegPitchWidth:1434,sha:'3e21cdca239a063934374af34548a76255cd2b9b78f5d02d0e74c90b1d24a8cd',bytes:70140},
] as const);
export type TreWtNbDrawing=typeof TRE_WT_NB_DRAWINGS[number];
export type TreWtNbReference={details:TreWtNbDrawing|null;valid:boolean};
export function treWtNbDrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]):TreWtNbReference|null{
 if(!isTreWtNbReference(f))return null;
 const details=TRE_WT_NB_DRAWINGS.find(d=>d.id===f.assetPresetId)??null;
 if(!details)return {details:null,valid:false};
 const matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===details.bytes&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 return {details,valid:!!exact&&treWtNbNominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1)};
}
export function treWtNbReferenceNote(ref:TreWtNbReference|null|undefined){
 if(!ref)return '';
 if(!ref.valid||!ref.details)return 'TRE-WT-90/150NB専用固定原寸参照条件外・寸法／設置要確認・支持未認証';
 const d=ref.details;return `${d.model} 公称${d.width}×600×850／天板t1.2・BGなし／下棚${d.slatNominals.length}枚（${d.slatNominals.join('+')}公称幅）・清掃下部150シリーズ資料／棚FL175・脚寸法は独自推定／取り外し・荷重・支持・施工未認証`;
}
export function treWtNbReferenceMetadata(ref:TreWtNbReference|null|undefined):Record<string,string>{
 if(!ref)return {};const d=ref.valid?ref.details:null;
 return {TRE_WT_NB_REFERENCE_STATUS:d?'VALID':'NEEDS_REVIEW',TRE_WT_NB_SUPPORT:'UNVERIFIED',TRE_WT_NB_LOAD:'UNVERIFIED',TRE_WT_NB_INSTALLATION:'UNVERIFIED',TRE_WT_NB_REMOVABILITY:'NOT_MODELED',TRE_WT_NB_HYGIENE:'UNVERIFIED',...(d?{TRE_WT_NB_SKU:d.model,TRE_WT_NB_NOMINAL_W_MM:String(d.width),TRE_WT_NB_NOMINAL_D_MM:'600',TRE_WT_NB_NOMINAL_H_MM:'850',TRE_WT_NB_WORKTOP_T_MM:'1.2',TRE_WT_NB_BACKGUARD:'ABSENT',TRE_WT_NB_PANEL_COUNT:String(d.slatNominals.length),TRE_WT_NB_PANEL_NOMINAL_WIDTHS_MM:d.slatNominals.join('/'),TRE_WT_NB_CLEAN_SPACE_MM:'150',TRE_WT_NB_CLEAN_SPACE_STATUS:'SERIES_SOURCE_ONLY',TRE_WT_NB_SHELF_FL_MM:'175',TRE_WT_NB_SHELF_FL_STATUS:'ESTIMATED_MODEL_REFERENCE',TRE_WT_NB_LEG_DIAMETER_MM_ESTIMATED:'38',TRE_WT_NB_LEG_PITCH_X_MM_ESTIMATED:String(d.estimatedLegPitchWidth),TRE_WT_NB_LEG_PITCH_Y_MM_ESTIMATED:'495',TRE_WT_NB_PANEL_DEPTH_MM_ESTIMATED:'480',TRE_WT_NB_PANEL_STATE:'STATIC_INSTALLED_REFERENCE',TRE_WT_NB_PLAN_SYMBOL:'TOP_SURFACE_ONLY'}:{})};
}
/** Plan schematic top marker only: lower removable panels are occluded by the opaque worktop. */
export function treWtNbPlanMarks(cx:number,cy:number,width:number,depth:number,d:TreWtNbDrawing){
 // Small graphic inset is a viewing symbol, not a measured plate edge or support area.
 const dx=width*15/d.width,dy=depth*15/600;
 return {top:{x:cx-width/2+dx,y:cy-depth/2+dy,width:width-2*dx,height:depth-2*dy}};
}
