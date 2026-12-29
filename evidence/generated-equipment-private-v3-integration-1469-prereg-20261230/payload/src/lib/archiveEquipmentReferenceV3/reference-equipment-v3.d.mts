/** Proposed structural interface compatible with V2 scope, not adopted/tsc-tested. */
export type EquipmentId='archive-bl065-opticon-m10-usb-wht-v001'|'archive-bl066-maruzen-mbk-4m-04184-v002';
export type EquipmentLod='near'|'mid'|'far';
export type EquipmentScope=Readonly<{owner:object;present:object;levelId:string;replacementEpoch:number;levelGeneration:number;modeGeneration:number;selectionGeneration:number;mode:'editing'|'viewing';enabled:boolean}>;
export type EquipmentRead=()=>EquipmentScope|null;
export type EquipmentAuthority=Readonly<{nativeAssetPresetId:null;actualPlacement:null;actualInstalledEnvelope:null;registration:false;nativeAdmission:false;placement:false;requirementFulfillment:false;pricing:false;budgetContribution:false;installation:false;physicalSupport:false;operation:false;modelDownloadEnabled:false;renderAdmission:false;visual:'HOLD';status:'生成済・未登録／寸法外形参考'}>;
export type EquipmentMetadata=Readonly<{selectionId:EquipmentId;reservation:'BL-065'|'BL-066';sku:'M-10-USB-WHT'|'MBK-4M';maker:string;label:string;sourceWDH:readonly[number,number,number];assetRootId:string|null;profile:'hierarchical-exact-extras-v1'|'flat-exact-translations-v1';transport:Readonly<{bytes:number;sha256:string}>;sourceGuard:string;sourceUrls:readonly string[];sourceArchiveSHA:string;transportCommit:string;archiveManifestGit:string;authority:EquipmentAuthority;specialReadout:Readonly<Record<string,string|number|null|readonly number[]>>;lods:Readonly<Record<EquipmentLod,Readonly<{bytes:number;sha256:string;triangles:number;draws:number}>>>}>;
export type EquipmentRoleReceipt=Readonly<{id:EquipmentId;lod:EquipmentLod;profile:EquipmentMetadata['profile'];triangles:number;draws:number;bounds:readonly[readonly number[],readonly number[]];resourceClosure:true;actualBINVerified:true;visual:'HOLD'}>;
export type EquipmentLease=Readonly<{scope:'private-generated-equipment-reference-v3-only';metadata:EquipmentMetadata;receipts:Readonly<Record<EquipmentLod,EquipmentRoleReceipt>>}>;
export const ids:readonly EquipmentId[];
export function metadata(id:string):EquipmentMetadata|null;
export function verifyRoleGlb(id:EquipmentId,lod:EquipmentLod,bytes:Uint8Array):Promise<EquipmentRoleReceipt|null>;
export function openLease(id:EquipmentId,archive:Uint8Array,scope:EquipmentScope,read:EquipmentRead,requested?:()=>boolean):Promise<{ok:true;lease:EquipmentLease}|{ok:false;reason:'stale'|'source-hold'}>;
export function closeLease(lease:EquipmentLease):void;
export function leaseCurrent(lease:EquipmentLease,read:EquipmentRead):boolean;
export function copyNear(lease:EquipmentLease,read:EquipmentRead):ArrayBuffer|null;
export function copyLod(lease:EquipmentLease,lod:EquipmentLod,read:EquipmentRead):ArrayBuffer|null;
export function privateTransportPath(id:EquipmentId):string;
export function fetchPrivate(id:EquipmentId,asset:string,locationHref:string,signal:AbortSignal,fetcher?:typeof fetch):Promise<Uint8Array>;
