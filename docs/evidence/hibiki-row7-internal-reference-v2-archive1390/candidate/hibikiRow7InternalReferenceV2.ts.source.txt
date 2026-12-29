import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {ORDINARY_CONTINUATION_HOLD_V1} from './continuationScheduleReferenceZipV1';
/** Reference-only local correction of exact actual linked FP-01. No case-general
 * label relocation, no normal SVG output or source mutation. */
export const HIBIKI_ROW7_INTERNAL_REFERENCE_V2=Object.freeze({
 sourceSHA:'4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',
 primarySHA:'d2a4486ed577c112e7aaffdaabeff13bc841658b2533b7bf146aa7548272f9ae',
 manifestSHA:'6262b87ca0111305c82e5d632b510587c8d8e42576718b6d41c818d4cb365c4d',
 projectId:'fictional-mini-super-hibiki-20261227',levelId:'level_ground',revision:'2026-12-27T09:00:00.000Z',
 sourceId:'zone-fictional-mini-super-hibiki-20261227-bagging',sourceName:'サービスカウンター bagging',mark:'7',
 zoneBox:[260.66666666666663,604,353.99999999999994,657.3333333333333] as const,
 markerBox:[315.5,633,345.5,653] as const,
 markerTextCenter:[330.5,643] as const,markerStrokeWidth:1.2,markerFontSize:14,
 fixedMasks:[[187,740,415,773],[296,648,306,744],[310,632,351,654]] as const,
 minGeometryGap:2,minGlyphMargin:3,minNewGlyphDesignTarget:3.5
});
const g=HIBIKI_ROW7_INTERNAL_REFERENCE_V2;
const OLD="<path data-role=\"zone-leader-knockout\" d=\"M 300.8888888888889 653 L 300.8888888888889 742.3999999999999\" fill=\"none\" stroke=\"#fffef9\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path data-role=\"zone-leader\" data-zone-leader=\"7\" data-route-mode=\"orthogonal\" data-route-clear=\"false\" data-route-length=\"89.40\" data-route-bends=\"0\" data-route-clearance=\"0.00\" data-anchor-world-x=\"2.1067\" data-anchor-world-y=\"15.6700\" data-anchor-screen-x=\"300.89\" data-anchor-screen-y=\"653.00\" data-end-screen-x=\"300.89\" data-end-screen-y=\"742.40\" data-label-radius=\"5.00\" d=\"M 300.8888888888889 653 L 300.8888888888889 742.3999999999999\" fill=\"none\" stroke=\"#52675f\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<circle cx=\"300.8888888888889\" cy=\"653\" r=\"2.6\" fill=\"#52675f\" stroke=\"#fffef9\" stroke-width=\"1.2\"/>\n<g data-zone-label=\"7\" data-label-mode=\"callout\" data-label-x=\"-1.2335\" data-label-y=\"18.3520\" data-label-width=\"6.6804\" data-label-depth=\"0.8280\" data-label-screen-x=\"189.55\" data-label-screen-y=\"742.40\" data-label-screen-width=\"222.68\" data-label-screen-height=\"27.60\" data-facade-rail-repair=\"unresolved\">\n<rect data-role=\"zone-label-knockout\" x=\"189.54888888888888\" y=\"742.3999999999999\" width=\"222.68000000000004\" height=\"27.599999999999998\" rx=\"5\" fill=\"#fffef9\" fill-opacity=\"0.97\" stroke=\"#75877f\" stroke-opacity=\"0.92\" stroke-width=\"1.2\"/>\n<text x=\"300.8888888888889\" y=\"760.96\" text-anchor=\"middle\" font-size=\"14\" fill=\"#26332d\" font-weight=\"bold\" paint-order=\"stroke fill\" stroke=\"#fffef9\" stroke-width=\"3\" stroke-linejoin=\"round\">7. サービスカウンター bagging</text>\n</g>";
const NEW=[
 '<g data-zone-label="7" data-label-mode="reference-internal" data-primary-mark="7" data-source-zone-id="'+g.sourceId+'" data-source-name="'+g.sourceName+'" data-linked-sheet="FP-01-Z01" data-label-screen-x="315.50" data-label-screen-y="633.00" data-label-screen-width="30.00" data-label-screen-height="20.00">',
 '<title>7. サービスカウンター bagging｜続き表 FP-01-Z01</title>',
 '<rect data-role="zone-label-knockout" x="315.5" y="633" width="30" height="20" rx="10" fill="#fffef9" stroke="#75877f" stroke-width="1.2"/>',
 '<text data-role="row7-internal-reference-mark" x="330.5" y="643" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="bold" fill="#26332d">7</text>',
 '</g>'
].join('\n');
const fail=(issue:string)=>({ok:false as const,issue,diagnosticOnly:true as const,primaryReplacementAdmitted:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const,drawingSetComplete:false as const});
/** Complete primary reference candidate only; existing linked ZIP remains
 * unchanged until independent raw/raster QA and a new package version. */
export async function buildHibikiRow7InternalReferenceV2(document:FloorplanDocument,primarySvg:string,linkedManifestJson:string,privateEnabled=false){
 if(privateEnabled!==true)return fail('private-disabled');
 try{
  const before=captureCanonicalDocument(document);if(!before||await recoverySha(before.canonicalText)!==g.sourceSHA||await recoverySha(primarySvg)!==g.primarySHA||await recoverySha(linkedManifestJson)!==g.manifestSHA)return fail('source-or-primary-unconfirmed');
  if(document.project.id!==g.projectId||document.updatedAt!==g.revision||document.levels.filter(l=>l.id===g.levelId).length!==1)return fail('source-scope-hold');
  const zone=document.zones[6];if(!zone||zone.id!==g.sourceId||zone.name!==g.sourceName||zone.kind!=='service'||zone.x!==.9||zone.y!==14.2||zone.width!==2.8||zone.depth!==1.6)return fail('native-zone7-unconfirmed');
  const m=JSON.parse(linkedManifestJson),z=m.continuation?.find((p:any)=>p.sheetNumber==='FP-01-Z01'),row=z?.rows?.find((r:any)=>r.sourceId===g.sourceId);
  if(m.profile!=='hibiki-linked-primary-reference-zip-v3'||m.primary?.sha256!==g.primarySHA||m.source?.documentSHA256!==g.sourceSHA||m.primary?.sheetNumber!=='FP-01'||m.primary?.scale!=='1:100'||!m.referencePageSetComplete||!m.primaryReferenceRendered||m.drawingSetComplete||m.publicExport||m.jisCertification||m.physicalAdmission||row?.mark!=='7'||row.source?.name!==g.sourceName||row.values?.[1]!=='サービスカウンター（袋詰め）')return fail('linked-row7-unconfirmed');
  let held=false;try{buildPlanSvg(structuredClone(document),{levelId:g.levelId});}catch(e){if(e instanceof Error&&e.message===ORDINARY_CONTINUATION_HOLD_V1)held=true;else return fail('ordinary-other-hold');}
  if(!held)return fail('ordinary-primary-not-held');
  // Taller, narrower card retains the exact text center and font, and must
  // remain inside both source zone and the pre-existing fixed raster ROI.
  const [x0,y0,x1,y1]=g.markerBox,[zx0,zy0,zx1,zy1]=g.zoneBox,[mx0,my0,mx1,my1]=g.fixedMasks[2],pad=g.markerStrokeWidth/2;
  const ink=[x0-pad,y0-pad,x1+pad,y1+pad];
  if((x0+x1)/2!==g.markerTextCenter[0]||(y0+y1)/2!==g.markerTextCenter[1]||x1-x0!==30||y1-y0!==20||
   Math.min(ink[0]!-zx0,ink[1]!-zy0,zx1-ink[2]!,zy1-ink[3]!)<g.minGeometryGap||
   ink[0]!<mx0||ink[1]!<my0||ink[2]!>mx1||ink[3]!>my1)return fail('marker-geometry-hold');

  if(primarySvg.split(OLD).length!==2||primarySvg.includes(NEW)||primarySvg.split('data-zone-label="7"').length!==2||primarySvg.split('data-zone-leader="7"').length!==2)return fail('original-row7-block-unconfirmed');
  const unoccluded=primarySvg.replace(OLD,'');
  const svg=primarySvg.replace(OLD,NEW);
  if(svg.split(NEW).length!==2||svg.replace(NEW,OLD)!==primarySvg||svg.split('data-zone-label="7"').length!==2||svg.includes('data-zone-leader="7"')||!svg.endsWith('</svg>')||unoccluded.replace('data-zone-label="7"','')!==unoccluded)return fail('row7-inverse-hold');
  const sha=await recoverySha(svg),unoccludedSHA=await recoverySha(unoccluded),oldBlockSHA=await recoverySha(OLD),newBlockSHA=await recoverySha(NEW),again=captureCanonicalDocument(document);
  if(!again||again.canonicalText!==before.canonicalText||again.ownShapeText!==before.ownShapeText)return fail('source-stale');
  return {ok:true as const,terminal:'HIBIKI_ROW7_INTERNAL_REFERENCE_V2_CANDIDATE_ONLY' as const,svg,unoccluded,sha,unoccludedSHA,manifest:{profile:'hibiki-row7-internal-reference-v2',source:g,sourcePrimarySHA:g.primarySHA,outputPrimarySHA:sha,unoccludedSHA,oldBlockSHA,newBlockSHA,oldOtherLabelsRawPreserved:true,removedOnlyRow7Leader:true,linkedSourceNamePreserved:true,ordinaryHold:ORDINARY_CONTINUATION_HOLD_V1,rasterAdmission:false as const,collisionAdmission:false as const,primaryReplacementAdmitted:false as const,drawingSetComplete:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const},diagnosticOnly:true as const,primaryReplacementAdmitted:false as const,publicExport:false as const,jisCertification:false as const,physicalAdmission:false as const,drawingSetComplete:false as const};
 }catch{return fail('row7-reference-hold')}
}
