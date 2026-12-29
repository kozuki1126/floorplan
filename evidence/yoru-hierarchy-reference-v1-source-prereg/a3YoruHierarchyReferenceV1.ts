import {recoverySha} from './a3RecoveryCanonicalSource';
import {YORU_HIERARCHY_PANEL_V1} from './yoruHierarchyPanelV1';
import {YORU_HIERARCHY_ZONES_V1,YORU_HIERARCHY_OPENINGS_V1,YORU_HIERARCHY_PLAN_LABELS_V1} from './yoruHierarchySourceDataV1';
export const YORU_HIERARCHY_REFERENCE_V1='yoru-hierarchy-reference-v1';
export const YORU_HIERARCHY_ORIGINAL_SVG_SHA256='35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296';
export const YORU_HIERARCHY_CANONICAL_SHA256='e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1';
const ORIGINAL_DRAWING_ID='floorplan:business-sample-fictional-ramen-yoru:level:level_ground:profile:a3-jis-plan';
const REFERENCE_DRAWING_ID=ORIGINAL_DRAWING_ID+':'+YORU_HIERARCHY_REFERENCE_V1;
type Edit={kind:'root-reference-metadata'|'plan-zone-display-name'|'right-schedule-display';sourcePath:string;before:string;after:string};
const unique=(s:string,t:string)=>s.indexOf(t)>=0&&s.indexOf(t)===s.lastIndexOf(t);
const replaceExactly=(s:string,before:string,after:string)=>{if(!before||!after||before===after||!unique(s,before))throw Error('hierarchy-exact-source-token-hold');return s.replace(before,()=>after);};
const FAIL=(issue:string,reason?:string)=>({ok:false as const,issue,reason,referenceProduced:false as const,ordinarySourceChanged:false as const,publicExport:false as const,jisCertification:false as const});
const rootPairs=[
 ['data-drafting-profile="jis-aligned"','data-drafting-profile="reference-only"'],
 ['data-drawing-profile="a3-jis-plan"','data-drawing-profile="'+YORU_HIERARCHY_REFERENCE_V1+'"'],
 ['data-drawing-identity="'+ORIGINAL_DRAWING_ID+'"','data-drawing-identity="'+REFERENCE_DRAWING_ID+'" data-source-ordinary-drawing-identity="'+ORIGINAL_DRAWING_ID+'" data-source-ordinary-svg-sha256="'+YORU_HIERARCHY_ORIGINAL_SVG_SHA256+'" data-source-document-sha256="'+YORU_HIERARCHY_CANONICAL_SHA256+'" data-whole-drawing-admission="false" data-reference-manifest-required="true"'],
] as const;
type CanonicalZone={id:string;name:string;kind:string;notes?:string;width:number;depth:number;color:string};
type CanonicalOpening={id:string;hostWallId:string;name:string;kind:string;operation:string;handing:string;width:number;height:number;offset:number;sillHeight:number;leafCount?:number;locked?:boolean};
type Canonical={project:{id:string;name:string;notes:string;frontage:number;depth:number;aisleWidth:number};updatedAt:string;zones:CanonicalZone[];openings:CanonicalOpening[];fixtures:unknown[];walls:unknown[];ceilings:unknown[];verticalConnections:unknown[]};
/** Exact historical ordinary source -> independent private reference.
 * Only enumerated root metadata, four plan name text nodes and the right
 * schedule content are edited; plan geometry, dimensions, cards, leaders,
 * phase legend, footer, and title warning are kept byte-for-byte. */
export async function deriveA3YoruHierarchyReferenceV1(svg:string,canonical:string,enabled=false){
 if(enabled!==true)return FAIL('private-disabled');
 try{
  if(typeof svg!=='string'||svg.length>350000||await recoverySha(svg)!==YORU_HIERARCHY_ORIGINAL_SVG_SHA256||typeof canonical!=='string'||await recoverySha(canonical)!==YORU_HIERARCHY_CANONICAL_SHA256)return FAIL('hierarchy-source-authority-hold');
  const d=JSON.parse(canonical) as Canonical;
  if(d.project.id!=='business-sample-fictional-ramen-yoru'||d.project.frontage!==8||d.project.depth!==11.5||d.project.aisleWidth!==1.4||d.zones.length!==5||d.openings.length!==3||d.fixtures.length!==24||d.walls.length!==1||d.ceilings.length!==0||d.verticalConnections.length!==0)return FAIL('hierarchy-canonical-contract-hold');
  for(const [i,z]of YORU_HIERARCHY_ZONES_V1.entries()){
   const c=d.zones[i];if(!c||c.id!==z.sourceZoneId||c.name!==z.sourceName||c.kind!==z.sourceKindCode||c.notes!==z.sourceNotes||c.width!==z.sourceWidthM||c.depth!==z.sourceDepthM||c.width*c.depth!==z.sourceAreaM2Unrounded)return FAIL('hierarchy-source-zone-row-hold');
  }
  for(const [i,o]of YORU_HIERARCHY_OPENINGS_V1.entries()){
   const c=d.openings[i];if(!c||c.id!==o.sourceOpeningId||c.hostWallId!==o.sourceHostWallId||c.name!==o.sourceName||c.kind!==o.sourceKind||c.operation!==o.sourceOperation||c.handing!==o.sourceHanding||c.width!==o.sourceWidthM||c.height!==o.sourceHeightM||c.offset!==o.sourceOffsetM||c.sillHeight!==o.sourceSillHeightM)return FAIL('hierarchy-source-opening-row-hold');
  }
  if(!d.project.notes.includes('法令・施工・実測・機能・荷重は未確認')||!d.openings[0]?.name.includes('施工未確認')||!svg.includes('初期検討用図面（施工・申請用途不可）'))return FAIL('hierarchy-warning-source-hold');
  if(svg.includes('data-zone-label="5"'))return FAIL('hierarchy-inherited-missing-mark-hold');
  const edits:Edit[]=[];const end=svg.indexOf('>');if(!svg.startsWith('<svg ')||end<0||end>5000)return FAIL('hierarchy-root-hold');
  const oldRoot=svg.slice(0,end+1);let newRoot=oldRoot;for(const [a,b]of rootPairs)newRoot=replaceExactly(newRoot,a,b);
  edits.push({kind:'root-reference-metadata',sourcePath:'root',before:oldRoot,after:newRoot});
  for(const [i,p]of YORU_HIERARCHY_PLAN_LABELS_V1.entries()){
   const needle='<g data-zone-label="'+(i+1)+'"';if(!unique(svg,needle))return FAIL('hierarchy-plan-zone-source-hold');
   const start=svg.indexOf(needle),stop=svg.indexOf('</g>',start);if(start<0||stop<start)return FAIL('hierarchy-plan-zone-source-hold');
   const old=svg.slice(start,stop+4),before='>'+p.sourceText+'</text>',after='>'+p.displayText+'</text>';
   const next=replaceExactly(old,before,after);
   edits.push({kind:'plan-zone-display-name',sourcePath:p.sourcePath,before:old,after:next});
  }
  const panelStart='<text x="1314" y="101" text-anchor="end" font-size="14" fill="#74817c">5 ZONES</text>';
  const divider='<line x1="956" y1="712" x2="1314" y2="712" stroke="#d4dad7"/>';
  if(!unique(svg,panelStart)||!unique(svg,divider))return FAIL('hierarchy-panel-source-boundary-hold');
  const start=svg.indexOf(panelStart),stop=svg.indexOf(divider,start);if(stop<=start)return FAIL('hierarchy-panel-source-boundary-hold');
  const oldPanel=svg.slice(start,stop);
  if(!oldPanel.includes('data-schedule-zone="5"')||!oldPanel.includes('data-opening-schedule-row="W02"')||!oldPanel.includes('施工未確認'))return FAIL('hierarchy-panel-row-source-hold');
  edits.push({kind:'right-schedule-display',sourcePath:'39/1–3',before:oldPanel,after:YORU_HIERARCHY_PANEL_V1});
  let reference=svg;for(const e of edits)reference=replaceExactly(reference,e.before,e.after);
  let inverse=reference;for(const e of [...edits].reverse())inverse=replaceExactly(inverse,e.after,e.before);
  if(inverse!==svg||await recoverySha(inverse)!==YORU_HIERARCHY_ORIGINAL_SVG_SHA256)return FAIL('hierarchy-inverse-hold');
  const referenceSHA256=await recoverySha(reference);
  return {ok:true as const,referenceSvg:reference,edits,manifest:{profile:YORU_HIERARCHY_REFERENCE_V1,sourceSvgSHA256:YORU_HIERARCHY_ORIGINAL_SVG_SHA256,sourceDocumentSHA256:YORU_HIERARCHY_CANONICAL_SHA256,referenceSvgSHA256:referenceSHA256,sourceDrawingIdentity:ORIGINAL_DRAWING_ID,referenceDrawingIdentity:REFERENCE_DRAWING_ID,sourceRevision:d.updatedAt,sourceProjectId:d.project.id,paperMm:[420,297],scale:'1:100',sourceProjectNotes:d.project.notes,sourceCanonicalZoneRows:d.zones,sourceCanonicalOpeningRows:d.openings,zoneDisplayMap:YORU_HIERARCHY_ZONES_V1,openingDisplayMap:YORU_HIERARCHY_OPENINGS_V1,planLabelDisplayMap:YORU_HIERARCHY_PLAN_LABELS_V1,sourceNativeCounts:{zones:5,openings:3,fixtures:24,walls:1,ceilings:0,verticalConnections:0},sourcePlanZoneMarks:[1,2,3,4],inheritedMissingZone5Mark:true,missingZone5VisibleScheduleNote:true,sourceDimensionsAndPhaseFooterUnchanged:true,sourceTitleWarningUnchanged:true,sourceCanonicalUnchanged:true,sourceOriginalCssFontFamilyUnchanged:true,sourceFontMetricPackSHA256:'4f8e83e1608b4b670f13b30cc1c719cbcad6f83d3c14c01a6aaa6c0557b13071',inverseSourceByteExact:true,manifestRequired:true,privateReferenceOnly:true,referenceApproved:false,ordinarySourceChanged:false,publicExport:false,jisCertification:false,physicalPrintTested:false},referenceProduced:true as const,ordinarySourceChanged:false as const,publicExport:false as const,jisCertification:false as const};
 }catch(e){return FAIL('hierarchy-source-transform-hold',e instanceof Error?e.message:'unknown');}
}
/** Fail closed unless inverse reproduces the exact historical original.
 * This cannot be used as a generic SVG rewrite/restore path. */
export async function restoreA3YoruHierarchyReferenceV1(reference:string,edits:readonly Edit[],expectedReferenceSHA256:string){
 try{
  if(edits.length!==6||await recoverySha(reference)!==expectedReferenceSHA256)return null;
  let source=reference;for(const e of [...edits].reverse())source=replaceExactly(source,e.after,e.before);
  return await recoverySha(source)===YORU_HIERARCHY_ORIGINAL_SVG_SHA256?source:null;
 }catch{return null;}
}
