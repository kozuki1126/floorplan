import type {FloorplanDocument,Fixture} from '../types';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {parseSvg} from './svgCanvasRenderer';
import {prepareEquipmentTitleNativeSplit,EQUIPMENT_TITLE_NATIVE_PROFILE} from './equipmentTitleNativeSplit';
import {missingEquipmentTitleGlyphs,isVerifiedEquipmentTitleFonts,type EquipmentTitleFontResult,type VerifiedEquipmentTitleFonts} from './equipmentTitleFontPack';
import type {EquipmentTitleNativeResult} from './equipmentTitleNativePdf';
export type EquipmentTitleInput={document:FloorplanDocument;activeLevelId:string;selection:{levelId:string;fixtureId:string};filenameStem:string};
const scoped={
 'maruzen-mgf18k-bg-chimney1015':{maker:'マルゼン',model:'MGF-18K',wdh:[.43,.6,1.015],status:'fixed-envelope-match',revision:'0.1.2',nearSha256:'74ccb9defa086053564ef05fbe3192420e35163c512b35adf825cf39a648ef28'},
 'maruzen-bs2-126n':{maker:'マルゼン',model:'BS2-126N',wdh:[1.2,.6,.8],status:'nominal-match',revision:'0.1.1',nearSha256:'53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a'},
} as const;
const pilot=(f:Fixture)=>Object.hasOwn(scoped,f.assetPresetId??'')?scoped[f.assetPresetId as keyof typeof scoped]:undefined;
type Ready={ok:true;svg:string;fixtureId:string;levelId:string;revision:string;stableIdentity:string;sourceFileId:string;scale:number;filename:string};
type Hold={ok:false;issue:'selection-hold'|'unverified-model'|'source-hold'|'font-glyph-hold';reason:string;missing?:readonly string[]};
export type EquipmentTitlePreflight=Ready|Hold;
const hold=(issue:Hold['issue'],reason:string,missing?:readonly string[]):Hold=>({ok:false,issue,reason,...(missing?{missing}:{})});
/** Pure selected current registered reference only. No loader/engine/font work. */
export function prepareEquipmentTitleNativeAction(i:EquipmentTitleInput):EquipmentTitlePreflight{
 const d=i.document,id=i.selection.fixtureId;
 if(!i.activeLevelId||i.selection.levelId!==i.activeLevelId||d.levels.filter(l=>l.id===i.activeLevelId).length!==1||!id||d.fixtures.filter(f=>f.id===id).length!==1)return hold('selection-hold','current-unique-selection');
 const f=d.fixtures.find(f=>f.id===id)!;if(f.levelId!==i.activeLevelId)return hold('selection-hold','off-level-selection');
 const p=pilot(f);if(!p)return hold('unverified-model','pilot-model-only');
 if(f.manufacturer!==p.maker||f.model!==p.model||[f.width,f.depth,f.height].some((n,k)=>n!==p.wdh[k]))return hold('unverified-model','exact-product-identity-dimensions');
 if(!i.filenameStem||i.filenameStem.length>500||/[\\/:*?"<>|\u0000-\u001f]/.test(i.filenameStem))return hold('source-hold','filename-stem');
 try{
  const svg=buildEquipmentDrawingSvg(d,id),split=prepareEquipmentTitleNativeSplit(svg),root=parseSvg(svg);
  const rawMeta=JSON.parse(root.children.find(n=>n.name==='metadata')?.children[0]?.text??'null');
  if(!rawMeta||rawMeta.conformityClaim!=='not-certified'||rawMeta.status!==p.status||rawMeta.reference?.presetId!==f.assetPresetId||rawMeta.reference?.revision!==p.revision||rawMeta.reference?.nearSha256!==p.nearSha256||split.meta.fixtureId!==id||split.meta.levelId!==i.activeLevelId||split.meta.projectId!==d.project.id||split.meta.revision!==d.updatedAt||!split.meta.stableIdentity||!split.meta.fileId)return hold('source-hold','exact-source-identity-reference');
  const missing=missingEquipmentTitleGlyphs(split.labels.map(l=>l.text));if(missing.length)return hold('font-glyph-hold','unsupported-bounded-glyph',missing);
  return {ok:true,svg,fixtureId:id,levelId:i.activeLevelId,revision:d.updatedAt,stableIdentity:split.meta.stableIdentity,sourceFileId:split.meta.fileId,scale:split.meta.scaleDenominator,filename:`${i.filenameStem}_a3_searchable_title_preview.pdf`};
 }catch{return hold('source-hold','equipment-source-contract');}
}
type ActionResult={ok:true;filename:string}|{ok:false;issue:'preflight-hold'|'selection-changed'|'font-hold'|'pdf-hold'|'save-hold';reason:string};
type Dependencies={getLive:()=>EquipmentTitleInput|null;expected:Ready;loadFonts:()=>Promise<EquipmentTitleFontResult>;loadEngine:()=>Promise<(doc:FloorplanDocument,fixtureId:string,fonts:VerifiedEquipmentTitleFonts)=>Promise<EquipmentTitleNativeResult>>;save:(blob:Blob,filename:string)=>void};
const same=(a:Ready,b:Ready)=>a.svg===b.svg&&a.fixtureId===b.fixtureId&&a.levelId===b.levelId&&a.revision===b.revision&&a.stableIdentity===b.stableIdentity&&a.sourceFileId===b.sourceFileId&&a.scale===b.scale&&a.filename===b.filename;
/** Caller snapshots pre-paint scope, then provides a live epoch-checked getter. */
export async function performEquipmentTitleNativeAction(deps:Dependencies):Promise<ActionResult>{
 const recheck=()=>{const i=deps.getLive();if(!i)return null;const p=prepareEquipmentTitleNativeAction(i);return p.ok&&same(p,deps.expected)?i:null;};
 if(!recheck())return {ok:false,issue:'selection-changed',reason:'before-font'};
 let fonts:EquipmentTitleFontResult;try{fonts=await deps.loadFonts();}catch{return {ok:false,issue:'font-hold',reason:'pack-unavailable'};}
 if(!recheck())return {ok:false,issue:'selection-changed',reason:'after-font'};
 if(!fonts.ok)return {ok:false,issue:'font-hold',reason:fonts.reason};
 if(!isVerifiedEquipmentTitleFonts(fonts.fonts))return {ok:false,issue:'font-hold',reason:'font-integrity-hold'};
 let engine:Awaited<ReturnType<Dependencies['loadEngine']>>;try{engine=await deps.loadEngine();}catch{return {ok:false,issue:'pdf-hold',reason:'engine-unavailable'};}
 const live=recheck();if(!live)return {ok:false,issue:'selection-changed',reason:'after-engine'};
 let result:EquipmentTitleNativeResult;try{result=await engine(live.document,deps.expected.fixtureId,fonts.fonts);}catch{return {ok:false,issue:'pdf-hold',reason:'generation-failed'};}
 if(!recheck())return {ok:false,issue:'selection-changed',reason:'after-generation'};
 if(!result.ok)return {ok:false,issue:'pdf-hold',reason:result.reason};
 if(result.profile!==EQUIPMENT_TITLE_NATIVE_PROFILE||result.sourceFileId!==deps.expected.sourceFileId||result.fileId===result.sourceFileId||result.scale!==deps.expected.scale||result.addedNativeLabels!==8||result.referenceShapes<20||!(result.buffer instanceof ArrayBuffer)||result.buffer.byteLength<5||new TextDecoder().decode(result.buffer.slice(0,5))!=='%PDF-')return {ok:false,issue:'pdf-hold',reason:'profile-source-output-contract'};
 if(!recheck())return {ok:false,issue:'selection-changed',reason:'before-save'};
 try{deps.save(new Blob([result.buffer],{type:'application/pdf'}),deps.expected.filename);}catch{return {ok:false,issue:'save-hold',reason:'download-failed'};}
 return {ok:true,filename:deps.expected.filename};
}
