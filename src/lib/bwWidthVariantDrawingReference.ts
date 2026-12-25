import type { Fixture,FixtureTypeDefinition,AssetModel } from '../types';
import { verifiedNativeManifestForPreset } from './verifiedImportRegistry';
import { BW096_BG_PRESET_ID,BW156_BG_PRESET_ID,isBwWidthVariantReference,bwWidthVariantNominal } from './fixturePlacement';
import {bw126PlanMarks} from './bw126PlanSymbol';
export const BW096_DRAWING=Object.freeze({id:BW096_BG_PRESET_ID,model:'BW-096',width:900,depth:600,height:950,worktop:800,guardHeight:150,guardDepth:60,nominalDeck:540,flatDeck:530,legDiameter:38,legPitchX:834,legPitchY:495,revision:'0.1.0',sha:'67bef48c8036bb421bc093b7f245e8417640bc51554dca88f826afe958cd568d',source:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BW-096.pdf',drawing:'08242 / 2019.2'});
export const BW156_DRAWING=Object.freeze({id:BW156_BG_PRESET_ID,model:'BW-156',width:1500,depth:600,height:950,worktop:800,guardHeight:150,guardDepth:60,nominalDeck:540,flatDeck:530,legDiameter:38,legPitchX:1434,legPitchY:495,revision:'0.1.0',sha:'e23f6a82caf4c6be57964f58cdf9ed22933fda055dfc450a7f6fe18cd44cf418',source:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BW-156.pdf',drawing:'08245 / 2019.2'});
export type BwWidthDrawing=typeof BW096_DRAWING | typeof BW156_DRAWING;
export function bwWidthDrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 if(!isBwWidthVariantReference(f))return null;
 const details=f.assetPresetId===BW156_BG_PRESET_ID?BW156_DRAWING:BW096_DRAWING;
 const matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[];
 const assigned=matches.length===1?matches[0]!.assetModelId:undefined;
 const found=assigned?assets.filter(a=>a.id===assigned):[];
 // Same immutable near registry identity as builtinAssets, without its GLB URLs.
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exactNear=manifest?.sha256===details.sha&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height?manifest:null;
 const token=exactNear?`${details.id}-${details.revision}-near-${details.sha.slice(0,12)}`:null;
 const key=token?`builtin:${token}`:null;
 const verifiedAssigned=!!exactNear&&!!key&&found.length===1&&found[0]!.id===`builtin-${token}`&&found[0]!.storageKey===key&&found[0]!.byteLength===exactNear.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const valid=!!exactNear&&bwWidthVariantNominal(f)&&(!f.fixtureTypeId||(matches.length===1&&(!assigned||verifiedAssigned)))&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1);
 return {details,valid};
}
export function bwWidthReferenceNote(ref:ReturnType<typeof bwWidthDrawingReference>){
 if(!ref)return '';
 const d=ref.details;
 return ref.valid?`${d.model} 天板H800＋BG150＝登録全高950・公称天面D540／平坦D530参考・脚芯${d.legPitchX}×495mm・上面支持／施工未認証`:'作業台原寸SKU参照条件外・寸法／設置要確認・上面支持未認証';
}
export function bwWidthReferenceMetadata(ref:ReturnType<typeof bwWidthDrawingReference>):Record<string,string>{
 if(!ref)return {};
 const d=ref.details;
 return {BW_WIDTH_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',BW_WIDTH_TOP_SUPPORT:'UNVERIFIED',BW_WIDTH_INSTALLATION:'UNVERIFIED',...(ref.valid?{BW_WIDTH_MODEL:d.model,BW_WIDTH_WORKTOP_H_MM:'800',BW_WIDTH_BACKGUARD_H_MM:'150',BW_WIDTH_BACKGUARD_D_MM:'60',BW_WIDTH_FULL_REFERENCE_H_MM:'950',BW_WIDTH_NOMINAL_DECK_D_MM:'540',BW_WIDTH_MODEL_FLAT_D_MM:'530',BW_WIDTH_LEG_DIAMETER_MM:'38',BW_WIDTH_LEG_PITCH_X_MM:String(d.legPitchX),BW_WIDTH_LEG_PITCH_Y_MM:'495'}:{})};
}
export function bwWidthPlanMarks(cx:number,cy:number,width:number,depth:number){
 // Same known D/H cross-section, only W changes; never scale a legacy product mesh.
 return bw126PlanMarks(cx,cy,width,depth);
}
