import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,canonicalDocumentJson,recoverySha} from './a3RecoveryCanonicalSource';
import {buildGenericOpeningDetailReferenceV1} from './genericOpeningDetailReferenceV1';

/** Exact, independently qualified App projection of a native reference case.
 * Normal current revision is never replaced for the actual renderer or download. */
export type GenericOpeningProjectionPin=Readonly<{
 projectId:string;levelId:string;rowCount:number;
 nativeRevision:string;nativeCanonicalSHA:string;projectionShapeSHA:string;
 outsideMetadataSHA:string;nativeMetadataSHA:string;svgBytes:number;
}>;
export const GENERIC_OPENING_PRIVATE_FLAG='VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE';
export const GENERIC_OPENING_PRIVATE_LABEL='建具位置参照図（SVG）';
// Exact current-App projection prequalification (ATELIER and MUGI only).
// Actual source/raster predecessor and current projection receipt; no runtime/browser admission.
export const GENERIC_OPENING_QUALIFIED_PROJECTIONS:readonly GenericOpeningProjectionPin[]=[
 {
  "projectId": "fiction-atelier-facility-reference-v1",
  "levelId": "level_ground",
  "rowCount": 4,
  "nativeRevision": "2026-12-27T09:40:00.000Z",
  "nativeCanonicalSHA": "e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc",
  "projectionShapeSHA": "7f6fd73492be034aa0bf522ff23374cb2470c212cad71c6b0997313b4266b277",
  "outsideMetadataSHA": "24acf2f8342422115863884549797da4170fb45626def39c52ce817c82f0d99a",
  "nativeMetadataSHA": "479aebf3f4f4e661d8da95eb080b401ce6ef6ae41e7e4beb2080098e07226de1",
  "svgBytes": 27164
 },
 {
  "projectId": "fictional-bakery-mugi-20261227",
  "levelId": "level_ground",
  "rowCount": 6,
  "nativeRevision": "2026-12-27T09:00:00.000Z",
  "nativeCanonicalSHA": "015ca5c9c0a66392d9f4975bf34781d82a980b41515d1bd6880ddd4d2d62be5e",
  "projectionShapeSHA": "b2914589a8a8743b6a6c4f288da7b105404652fd98dcd709a831012b22d1815a",
  "outsideMetadataSHA": "75b3d06a866a8f89fe8320c8526c9410be9aacf8ebb4833bbcb69713b0be897e",
  "nativeMetadataSHA": "3e7d9af510815235354302ae0c0ab3001d4bdcc18a4637aced3d27a5634093a1",
  "svgBytes": 44322
 }
];
type Failure={ok:false;issue:string};
const fail=(issue:string):Failure=>({ok:false,issue});
export function genericOpeningPrivateScope(doc:FloorplanDocument,levelId:string,pins:readonly GenericOpeningProjectionPin[]=GENERIC_OPENING_QUALIFIED_PROJECTIONS){
 return pins.some(p=>p.projectId===doc.project.id&&p.levelId===levelId&&p.rowCount===doc.openings.length)&&doc.levels.length===1&&doc.levels[0]?.id===levelId&&doc.verticalConnections.length===0&&doc.underlays.length===0&&doc.ceilings.length<=1&&doc.walls.length>0&&doc.walls.length<=40;
}
export function genericOpeningReferenceComparisonOnly(doc:FloorplanDocument,nativeRevision:string){
 return canonicalDocumentJson({...doc,updatedAt:nativeRevision});
}
export function splitGenericOpeningReferenceMetadata(svg:string){
 const hits=[...svg.matchAll(/<metadata data-role="generic-opening-reference-contract">([\s\S]*?)<\/metadata>/g)];
 if(hits.length!==1||hits[0]!.index===undefined)return null;
 const hit=hits[0]!,index=hit.index!;
 return{outside:svg.slice(0,index)+svg.slice(index+hit[0].length),metadata:hit[1]!};
}
export async function prepareGenericOpeningPrivateSvg(doc:FloorplanDocument,levelId:string,isCurrent:()=>boolean,pins:readonly GenericOpeningProjectionPin[]=GENERIC_OPENING_QUALIFIED_PROJECTIONS){
 const initial=captureCanonicalDocument(doc);
 const current=()=>{const now=captureCanonicalDocument(doc);return isCurrent()&&!!initial&&!!now&&now.canonicalText===initial.canonicalText&&now.ownShapeText===initial.ownShapeText;};
 if(!initial||!genericOpeningPrivateScope(doc,levelId,pins)||!current())return fail('unsupported-or-stale-source');
 try{
  const choices=pins.filter(p=>p.projectId===doc.project.id&&p.levelId===levelId&&p.rowCount===doc.openings.length);
  if(choices.length!==1)return fail('source-admission-hold');
  const pin=choices[0]!,revision=doc.updatedAt;
  if(typeof revision!=='string'||!Number.isFinite(Date.parse(revision))||new Date(revision).toISOString()!==revision||revision===pin.nativeRevision)return fail('projection-revision-hold');
  const comparisonOnly=genericOpeningReferenceComparisonOnly(doc,pin.nativeRevision);
  if(await recoverySha(comparisonOnly)!==pin.nativeCanonicalSHA||!current())return fail('projection-source-hold');
  if(await recoverySha(initial.ownShapeText)!==pin.projectionShapeSHA||!current())return fail('projection-shape-hold');
  const documentSHA256=await recoverySha(initial.canonicalText);if(!current())return fail('stale-source');
  const b=await buildGenericOpeningDetailReferenceV1(doc,levelId);if(!current())return fail('stale-source');
  if(!b.ok)return fail(b.issue);
  const m=b.manifest;
  if(!b.referenceSheetComplete||b.drawingSetComplete||b.physicalAdmission||!m.referenceSheetComplete||m.primaryPlanRendered||m.drawingSetComplete||m.physicalAdmission||m.jisCertification||m.profile!=='generic-opening-detail-reference-v1'||m.source.projectId!==pin.projectId||m.source.levelId!==levelId||m.source.revision!==revision||m.source.documentSHA256!==documentSHA256||m.rows.length!==pin.rowCount)return fail('reference-manifest-hold');
  if(!b.svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 1400 990"')||!b.svg.includes('data-drafting-profile="reference-only"')||!b.svg.endsWith('</svg>'))return fail('reference-svg-profile-hold');
  const bytes=new TextEncoder().encode(b.svg);
  if(bytes.length!==pin.svgBytes||bytes.length!==m.bytes||!bytes.length||bytes.length>65536)return fail('reference-svg-byte-hold');
  if(await recoverySha(b.svg)!==m.svgSHA256||!current())return fail('reference-svg-sha-hold');
  const split=splitGenericOpeningReferenceMetadata(b.svg);
  if(!split||split.metadata.split(revision).length!==2||split.metadata.split(documentSHA256).length!==2)return fail('reference-metadata-count-hold');
  if(await recoverySha(split.outside)!==pin.outsideMetadataSHA||!current())return fail('reference-geometry-hold');
  // Comparison only: actual returned SVG remains unchanged, with current source's own revision/hash.
  const priorMetadata=split.metadata.replace(revision,pin.nativeRevision).replace(documentSHA256,pin.nativeCanonicalSHA);
  if(await recoverySha(priorMetadata)!==pin.nativeMetadataSHA||!current())return fail('reference-metadata-hold');
  const buffer=new ArrayBuffer(bytes.length);new Uint8Array(buffer).set(bytes);
  if(!current())return fail('stale-source');
  return {ok:true as const,blob:new Blob([buffer],{type:'image/svg+xml'}),manifest:m,currentCanonicalSHA:documentSHA256,referenceOnly:true as const};
 }catch{return fail('reference-source-hold');}
}
