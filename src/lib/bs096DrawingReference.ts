import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {isBs096BgReference,bs096BgNominal} from './fixturePlacement';
const common={width:900,depth:600,height:950,nominalHeight:800,bgHeight:150,bgDepth:60,bowlDepth:460,bowlHeight:250,drainDiameter:186,legPitchX:834,legPitchY:485,shelfFL:200,revision:'0.1.0'} as const;
export const BS096_DRAWINGS=Object.freeze([
 {...common,id:'maruzen-bs1096-bg950',model:'BS1-096',bowlCount:1,bowlWidth:820,centerPartition:0,drainCenters:[450] as readonly number[],sha:'2f08ae2f5835c4c207cf57327473736c274afc35c5966a76b5f155f28923402f',bytes:55072,source:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BS1-096.pdf',drawing:'07186 / 2018.8'},
 {...common,id:'maruzen-bs2096-bg950',model:'BS2-096',bowlCount:2,bowlWidth:395,centerPartition:30,drainCenters:[235,665] as readonly number[],sha:'680cacf5dc6c35f8fe7f26aeaf3ee3903b8e865b27455d5e3d72c8fd90cea8b2',bytes:75932,source:'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BS2-096.pdf',drawing:'07263 / 2018.8'},
] as const);
export type Bs096Drawing=typeof BS096_DRAWINGS[number];
export type Bs096Reference={details:Bs096Drawing|null;valid:boolean};
export function bs096DrawingReference(f:Fixture,types:readonly FixtureTypeDefinition[]=[],levelIds?:readonly string[],assets:readonly AssetModel[]=[]):Bs096Reference|null{
 if(!isBs096BgReference(f))return null;
 const details=BS096_DRAWINGS.find(d=>d.id===f.assetPresetId)??null;
 if(!details)return {details:null,valid:false};
 const matches=f.fixtureTypeId?types.filter(t=>t.id===f.fixtureTypeId):[],assigned=matches.length===1?matches[0]!.assetModelId:undefined,found=assigned?assets.filter(a=>a.id===assigned):[];
 const manifest=verifiedNativeManifestForPreset(details.id,'near',details.revision);
 const exact=manifest?.sha256===details.sha&&manifest.byteLength===details.bytes&&manifest.dimensionsMm.width===details.width&&manifest.dimensionsMm.depth===details.depth&&manifest.dimensionsMm.height===details.height&&manifest.placementMode==='floor'?manifest:null;
 const token=exact?details.id+'-'+details.revision+'-near-'+details.sha.slice(0,12):null,key=token?'builtin:'+token:null;
 const verifiedAssigned=!!exact&&!!key&&found.length===1&&found[0]!.id==='builtin-'+token&&found[0]!.storageKey===key&&found[0]!.byteLength===exact.byteLength&&found[0]!.mimeType==='model/gltf-binary'&&assets.filter(a=>a.storageKey===key).length===1;
 const validType=f.fixtureTypeId===undefined||(typeof f.fixtureTypeId==='string'&&f.fixtureTypeId.length>0&&matches.length===1&&(assigned===undefined||verifiedAssigned));
 return {details,valid:!!exact&&bs096BgNominal(f)&&validType&&(!levelIds||levelIds.filter(id=>id===f.levelId).length===1)};
}
export function bs096ReferenceNote(ref:Bs096Reference|null|undefined){
 if(!ref)return '';
 if(!ref.valid||!ref.details)return 'BS1/2-096専用固定原寸参照条件外・寸法／設置要確認・支持未認証';
 const d=ref.details;return `${d.model} 公称900×600×800／BG150×60・固定H950／槽${d.bowlCount}×(${d.bowlWidth}×460×250)・排水口${d.bowlCount}×φ186${d.bowlCount===2?'・中央30':''}／脚芯834×485・棚FL200・支持／給排水／衛生／施工未認証`;
}
export function bs096ReferenceMetadata(ref:Bs096Reference|null|undefined):Record<string,string>{
 if(!ref)return {};
 const d=ref.valid?ref.details:null;return {BS096_REFERENCE_STATUS:d?'VALID':'NEEDS_REVIEW',BS096_SUPPORT:'UNVERIFIED',BS096_PLUMBING:'UNVERIFIED',BS096_HYGIENE:'UNVERIFIED',BS096_INSTALLATION:'UNVERIFIED',...(d?{BS096_SKU:d.model,BS096_NOMINAL_W_MM:'900',BS096_NOMINAL_D_MM:'600',BS096_NOMINAL_H_MM:'800',BS096_FIXED_H_MM:'950',BS096_BG_H_MM:'150',BS096_BG_D_MM:'60',BS096_BOWL_COUNT:String(d.bowlCount),BS096_BOWL_W_MM:String(d.bowlWidth),BS096_BOWL_D_MM:'460',BS096_BOWL_DEPTH_MM:'250',BS096_DRAIN_COUNT:String(d.bowlCount),BS096_DRAIN_DIAMETER_MM:'186',...(d.bowlCount===2?{BS096_PARTITION_MM:'30'}:{}),BS096_LEG_PITCH_X_MM:'834',BS096_LEG_PITCH_Y_MM:'485',BS096_SHELF_FL_MM:'200',BS096_DRAIN_STATE:'STATIC_OPEN_REFERENCE',BS096_CONNECTION:'NOT_MODELED',BS096_FAUCET:'NOT_MODELED'}:{})};
}

/** Exact registered envelope, schematic plan projection: rear +Y, local front -Y.
 * Drain crosses mark centres only; never a pipe or support contract. */
export function bs096PlanMarks(cx:number,cy:number,width:number,depth:number,d:Bs096Drawing){
 const X=(v:number)=>cx+width*(v-450)/900,Y=(v:number)=>cy+depth*(v-300)/600;
 return {backguard:{x:X(0),y:Y(540),width,height:depth*60/600},
 bowls:(d.bowlCount===1?[40]:[40,465]).map(x=>({x:X(x),y:Y(40),width:width*d.bowlWidth/900,height:depth*460/600})),
 drains:d.drainCenters.map(x=>({x:X(x),y:Y(355)}))};
}
