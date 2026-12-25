import type { Fixture, FixtureTypeDefinition, AssetModel } from '../types';
import { verifiedNativeManifestForPreset } from './verifiedImportRegistry';
import { isRts90Reference, isHrf120Reference, isRt150MncjReference, rts90Nominal, hrf120Nominal, rt150MncjNominal } from './fixturePlacement';
export const RTS90_DRAWING = Object.freeze({ id:'hoshizaki-rts90std-front459',model:'RTS-90STD',width:900,bodyDepth:450,depth:459,height:800,projection:9,revision:'0.1.2',sha:'e1e1e298b2189ca1edc0df56f2ef1a33ba174ea2bd3c51304c6aabeb847bcbfb',source:'https://www.hoshizaki.co.jp/dimensions/RTS-90STD_D27314.PDF',drawing:'D27314 / 2019.10.4' });
export const HRF120_DRAWING = Object.freeze({ id:'hoshizaki-hrf120bt3-handle683',model:'HRF-120BT3',width:1200,bodyDepth:650,depth:683,height:1910,projection:33,revision:'0.1.1',sha:'eb7cb2f93b3378700347b9f0ed2eb4cc2008f400c1039caaa2a175e432f03e89',source:'https://www.epoch88.com/wp-content/item_spec/HRF-120BT3.pdf',drawing:'D39099 / 2024.9.30' });
export const RT150_DRAWING=Object.freeze({id:'hoshizaki-rt150mncj-handle626',model:'RT-150MNCJ',width:1500,bodyDepth:600,depth:626,height:800,projection:26,revision:'0.1.1',sha:'a657ed7806b8de809f74443f56837dec173e33dc0af7ade5701e2bc41c898cd4',source:'https://image.rakuten.co.jp/cleaveland/cabinet/mtcj/rt_150mncj_d.jpg',drawing:'D38330 / 2024.9.18'});
export type StrictRefrigerationDrawing = typeof RTS90_DRAWING | typeof HRF120_DRAWING | typeof RT150_DRAWING;
export function strictRefrigerationDrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]){
 const rts=isRts90Reference(f),hrf=isHrf120Reference(f),rt=isRt150MncjReference(f);
 if(!rts&&!hrf&&!rt)return null;
 const details=rts?RTS90_DRAWING:hrf?HRF120_DRAWING:RT150_DRAWING;
 const matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[];
 const assigned=matches.length===1?matches[0]!.assetModelId:undefined;
 const found=assigned?assets.filter(a=>a.id===assigned):[];
 // The plan worker must not import the inlined GLB data URLs. Reproduce the
 // exact immutable near record identity for these two explicitly bundled SKUs
 // from the lightweight verified registry, not from arbitrary asset metadata.
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exactNear=manifest?.sha256===details.sha&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height?manifest:null;
 const token=exactNear?`${details.id}-${details.revision}-near-${details.sha.slice(0,12)}`:null;
 const builtinKey=token?`builtin:${token}`:null;
 const verifiedAssigned=!!exactNear&&!!builtinKey&&found.length===1&&found[0]!.id===`builtin-${token}`&&found[0]!.storageKey===builtinKey&&found[0]!.byteLength===exactNear.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===builtinKey).length===1;
 const valid=!!exactNear&&Number(rts)+Number(hrf)+Number(rt)===1&&(rts?rts90Nominal(f):hrf?hrf120Nominal(f):rt150MncjNominal(f))&&(!f.fixtureTypeId||(matches.length===1&&(!assigned||verifiedAssigned)))&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1);
 return {details,valid};
}
export function refrigerationReferenceNote(ref:ReturnType<typeof strictRefrigerationDrawingReference>){
 if(!ref)return '';
 const d=ref.details;
 return ref.valid?`${d.model} 公称本体D${d.bodyDepth}＋前方参考突起${d.projection}＝閉時登録参考D${d.depth}mm・部位近似・上面支持／施工未認証`:'冷蔵機器原寸参照条件外・寸法／設置要確認・上面支持未認証';
}
export function refrigerationReferenceMetadata(ref:ReturnType<typeof strictRefrigerationDrawingReference>):Record<string,string>{
 if(!ref)return {};
 const d=ref.details;
 return {REFRIGERATION_REFERENCE_STATUS:ref.valid?'VALID':'NEEDS_REVIEW',REFRIGERATION_TOP_SUPPORT:'UNVERIFIED',REFRIGERATION_INSTALLATION:'UNVERIFIED',...(ref.valid?{REFRIGERATION_MODEL:d.model,REFRIGERATION_BODY_D_MM:String(d.bodyDepth),REFRIGERATION_FRONT_REFERENCE_PROJECTION_MM:String(d.projection),REFRIGERATION_CLOSED_D_MM:String(d.depth),REFRIGERATION_PROJECTION_COMPONENT:'APPROXIMATE'}:{})};
}
export function refrigerationPlanMarks(cx:number,cy:number,width:number,depth:number,d:StrictRefrigerationDrawing){
 const front=cy-depth/2,p=depth*d.projection/d.depth;
 return {body:{x:cx-width/2,y:front+p,width,height:depth-p},frontStrip:{x:cx-width/2,y:front,width,height:p}};
}
