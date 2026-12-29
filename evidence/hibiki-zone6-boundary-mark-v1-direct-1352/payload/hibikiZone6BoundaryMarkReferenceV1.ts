import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {ORDINARY_CONTINUATION_HOLD_V1} from './continuationScheduleReferenceZipV1';

/** Isolated diagnostic fragment adapter only. Never changes normal label gate,
 * ordinary PlanSvg, geometry, primary schedule, or source document. */
export const HIBIKI_ZONE6_BOUNDARY_REFERENCE_V1=Object.freeze({
 projectId:'fictional-mini-super-hibiki-20261227',levelId:'level_ground',revision:'2026-12-27T09:00:00.000Z',
 sourceSHA:'4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',
 prefixSHA:'809783d0938725dfc7542c4f35f29ad9171c48ff7a0e0830cd4d3dbf54859af4',
 observationSHA:'325839179bb3820a9b1e118d8d2d40b874c407e15e1b331fcd1a11fcfd5f6943',
 rowNumber:6,sourceId:'zone-fictional-mini-super-hibiki-20261227-queue',sourceName:'レジ待ち queue',
 scale:33.333333333333336,ordinaryMinDepthPx:38,zoneWidthPx:130,zoneDepthPx:35,
 zonePixels:[460.66666666666663,564,590.6666666666667,599] as const,
 roi:[544,526,646,566] as const,card:[548,530,642,554] as const,anchor:[580,564] as const,leaderEnd:[580,554] as const,
 fontSize:14,strokeWidth:1.2,display:'6. レジ待ち',minimumOtherInkMarginSvgUnits:2
});
const g=HIBIKI_ZONE6_BOUNDARY_REFERENCE_V1;
const originalMarks=[1,2,3,4,5,7,8,9],marks=(fragment:string)=>Array.from(fragment.matchAll(/data-zone-label="(\d+)"/g),m=>Number(m[1]));
const fail=(issue:string)=>({ok:false as const,issue,diagnosticOnly:true as const,primaryPlanRendered:false as const,drawingSetComplete:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const});
function exactSourceObservation(raw:string){
 try{
  const o=JSON.parse(raw),r=o.zoneRows?.[5];return o.projectId===g.projectId&&o.levelId===g.levelId&&o.revision===g.revision&&o.drawingNumber==='FP-01'&&o.scale?.mode==='jis'&&o.scale?.denominator===100&&o.scale?.svgUnitsPerMeter===g.scale&&o.plan?.originX===230.66666666666663&&o.plan?.originY===130.66666666666669&&o.panel?.x===854&&o.zoneRows?.length===9&&o.openingRows?.length===7&&o.fixtureIds?.length===28&&r?.sourceId===g.sourceId&&r?.name===g.sourceName&&r?.rowNumber===6&&r?.widthM===3.9&&r?.depthM===1.05;
 }catch{return false}
}
const addition=[
 '<g data-role="narrow-zone-boundary-reference" data-zone-label="6" data-label-mode="boundary-reference" data-source-zone-id="'+g.sourceId+'" data-source-name="'+g.sourceName+'" data-source-row-number="6" data-anchor-role="zone-top-boundary" data-source-scale="1:100" data-display-name="'+g.display+'">',
 '<path data-role="narrow-zone-boundary-leader" data-zone-leader="6" d="M 580 564 L 580 554" fill="none" stroke="#52675f" stroke-width="1.2" stroke-linecap="butt"/>',
 '<rect data-role="zone-label-knockout" x="548" y="530" width="94" height="24" rx="4" fill="#fffef9" stroke="#75877f" stroke-width="1.2"/>',
 '<text data-role="narrow-zone-reference-text" x="595" y="542" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="bold" fill="#26332d">6. レジ待ち</text>',
 '</g>'
].join('\n');
/** Exact known HIBIKI actual prefix, append only, never returns a complete SVG.
 * Later private real renderer may reuse professionally validated policy; this
 * diagnostic does not reinterpret other zones or generalize without evidence. */
export async function buildHibikiZone6BoundaryMarkReferenceV1(document:FloorplanDocument,fragment:string,observationJson:string,privateEnabled=false){
 if(privateEnabled!==true)return fail('private-disabled');
 try{
  const before=captureCanonicalDocument(document);if(!before||await recoverySha(before.canonicalText)!==g.sourceSHA)return fail('source-unconfirmed');
  if(document.project.id!==g.projectId||document.updatedAt!==g.revision||document.levels.filter(l=>l.id===g.levelId).length!==1||await recoverySha(fragment)!==g.prefixSHA||await recoverySha(observationJson)!==g.observationSHA||!exactSourceObservation(observationJson))return fail('fragment-or-observation-unconfirmed');
  const zone=document.zones[5];if(!zone||zone.id!==g.sourceId||zone.name!==g.sourceName||zone.kind!=='queue'||zone.x!==6.9||zone.y!==13||zone.width!==3.9||zone.depth!==1.05||zone.width*g.scale<58||!(zone.depth*g.scale<g.ordinaryMinDepthPx))return fail('narrow-native-zone-unconfirmed');
  let held=false;try{buildPlanSvg(structuredClone(document),{levelId:g.levelId});}catch(e){if(e instanceof Error&&e.message===ORDINARY_CONTINUATION_HOLD_V1)held=true;else return fail('ordinary-other-hold');}
  if(!held)return fail('ordinary-primary-not-held');
  if(!fragment.startsWith('<svg ')||fragment.endsWith('</svg>')||fragment.includes('id="zone-schedule"')||JSON.stringify(marks(fragment))!==JSON.stringify(originalMarks)||fragment.includes('data-zone-leader="6"')||!fragment.includes('data-print-zone-kind="queue" points="460.66666666666663,564 590.6666666666667,564 590.6666666666667,599 460.66666666666663,599"'))return fail('original-marker-layout-unconfirmed');
  const result=fragment+'\n'+addition;
  if(result.slice(0,fragment.length)!==fragment||result.slice(fragment.length+1)!==addition||JSON.stringify(marks(result))!==JSON.stringify([...originalMarks,6])||result.endsWith('</svg>'))return fail('append-or-inverse-hold');
  const outputSHA=await recoverySha(result),again=captureCanonicalDocument(document);
  if(!again||again.canonicalText!==before.canonicalText||again.ownShapeText!==before.ownShapeText)return fail('source-stale');
  return {ok:true as const,terminal:'HIBIKI_ZONE6_BOUNDARY_MARK_DIAGNOSTIC_FRAGMENT_ONLY' as const,fragment:result,outputSHA,originalPrefixSHA:g.prefixSHA,
   manifest:{profile:'hibiki-zone6-boundary-reference-v1',source:g,existingMarks:originalMarks,addedMark:6,allOriginalSourceBytesPreserved:true,inverseExact:true,origin:'actual-ordinary-prethrow-fragment',ordinaryHold:ORDINARY_CONTINUATION_HOLD_V1,
    collisionAdmission:false as const,rasterAdmission:false as const,primaryPlanRendered:false as const,drawingSetComplete:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const},
   diagnosticOnly:true as const,primaryPlanRendered:false as const,drawingSetComplete:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const};
 }catch{return fail('narrow-zone-adapter-hold')}
}
