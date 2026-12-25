import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {isKzBoardReference,kzBoardNominal} from './fixturePlacement';
const common={height:1200,stageDepth:400,stageFL:110,insideDepth:423,postWidth:26,postDepth:80,slitPitch:25,revision:'0.1.0'} as const;
export const KZ_BOARD_DRAWINGS=Object.freeze([
 {...common,id:'storeexpress-61-535-29-1-black-board-double',model:'61-535-29-1',width:1226,depth:876,widthClass:1200,insideWidth:1174,slitCenter:1188,stageCount:2,stageHeightSource:false,sha:'e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf',bytes:61876,source:'https://www.store-express.com/shop/g/g61-535-29-1/'},
 {...common,id:'storeexpress-61-26-5-1-white-board-single',model:'61-26-5-1',width:926,depth:478,widthClass:900,insideWidth:874,slitCenter:888,stageCount:1,stageHeightSource:true,sha:'02516fa40faa511c3b7a34c4f07821cfdd8d693f40fd35afd1d846b10ea8019b',bytes:42424,source:'https://www.store-express.com/shop/g/g61-26-5-1/'},
] as const);
export type KzBoardDrawing=typeof KZ_BOARD_DRAWINGS[number];
export type KzBoardReference={details:KzBoardDrawing|null;valid:boolean};
export function kzBoardDrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]):KzBoardReference|null{
 if(!isKzBoardReference(f))return null;
 const details=KZ_BOARD_DRAWINGS.find(d=>d.id===f.assetPresetId)??null;
 if(!details)return {details:null,valid:false};
 const matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===details.bytes&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 return {details,valid:!!exact&&kzBoardNominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1)};
}
export function kzBoardReferenceNote(ref:KzBoardReference|null|undefined){
 if(!ref)return '';
 if(!ref.valid||!ref.details)return 'KZボード専用固定原寸参照条件外・寸法／設置要確認・支持未認証';
 const d=ref.details;return `${d.model} 外形${d.width}×${d.depth}×1200／W${d.widthClass}級・無孔板・標準床板D400×${d.stageCount}・FL110${d.stageHeightSource?'資料値':'独自推定'}／内W${d.insideWidth}・スリット芯${d.slitCenter}・上段棚なし／連結・荷重・支持・施工未認証`;
}
export function kzBoardReferenceMetadata(ref:KzBoardReference|null|undefined):Record<string,string>{
 if(!ref)return {};const d=ref.valid?ref.details:null;
 return {KZ_BOARD_REFERENCE_STATUS:d?'VALID':'NEEDS_REVIEW',KZ_BOARD_SUPPORT:'UNVERIFIED',KZ_BOARD_CONNECTION:'UNVERIFIED',KZ_BOARD_LOAD:'UNVERIFIED',KZ_BOARD_INSTALLATION:'UNVERIFIED',...(d?{KZ_BOARD_SKU:d.model,KZ_BOARD_ENVELOPE_W_MM:String(d.width),KZ_BOARD_ENVELOPE_D_MM:String(d.depth),KZ_BOARD_ENVELOPE_H_MM:'1200',KZ_BOARD_CLASS_W_MM:String(d.widthClass),KZ_BOARD_INNER_W_MM:String(d.insideWidth),KZ_BOARD_INNER_D_MM_PER_SIDE:'423',KZ_BOARD_STAGE_COUNT:String(d.stageCount),KZ_BOARD_STAGE_D_MM:'400',KZ_BOARD_STAGE_FL_MM:'110',KZ_BOARD_STAGE_FL_STATUS:d.stageHeightSource?'SOURCE':'ESTIMATED_MODEL_REFERENCE',KZ_BOARD_PANEL:'SOLID_OPAQUE',KZ_BOARD_SLIT_CENTER_MM:String(d.slitCenter),KZ_BOARD_SLIT_PITCH_MM:'25',KZ_BOARD_SLIT_STATE:'STATIC_SURFACE_MARKS',KZ_BOARD_POST_W_MM:'26',KZ_BOARD_POST_D_MM:'80',KZ_BOARD_UPPER_SHELVES:'0',KZ_BOARD_STANDALONE:'TRUE'}:{})};
}
/** Shared projection, explicit one/two floor stages and one solid board; no holes or upper shelves. */
export function kzBoardPlanMarks(cx:number,cy:number,width:number,depth:number,d:KzBoardDrawing){
 const X=(v:number)=>cx+width*(v-d.width/2)/d.width,Y=(v:number)=>cy+depth*(v-d.depth/2)/d.depth;
 const rect=(x:number,y:number,w:number,h:number)=>({x:X(x),y:Y(y),width:w*width/d.width,height:h*depth/d.depth});
 return {stages:(d.stageCount===2?[0,476]:[0]).map(y=>rect(26.3,y,d.insideWidth-.6,400)),posts:[rect(0,398,26,80),rect(d.width-26,398,26,80)],board:rect(31.2,434,d.insideWidth-10.4,8)};
}

/** Contrast only for authenticated black KZ board glyphs; geometry is unchanged. */
export const KZ_BOARD_BLACK_GLYPH_STROKE="#e4e9df";
