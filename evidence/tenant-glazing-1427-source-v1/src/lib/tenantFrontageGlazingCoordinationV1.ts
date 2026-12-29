import type {FloorplanDocument,TenantFrontageRectMm} from '../types';
import {deriveWalkthroughSourceLinkV1,walkthroughSourceCanonicalV1,type WalkthroughSourceLinkV1} from './walkthroughPlanV1';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';
import {projectTenantFrontagePlan} from './tenantFrontageFrame';
import {placeOpeningOnWall} from './openingGeometry2D';

/** Read-only coordination of explicitly selected conceptual glass panels with
 * native fixed-window rectangles. Never claims a physical glazing system,
 * construction approval/ownership or an entrance link, never writes a document
 * or changes standalone facade. Source identity follows existing W5 profile. */
export const TENANT_GLAZING_COORDINATION_PROFILE_V1='tenant-glazing-pair-reference-v1';
const EPS=1e-6;
const finite=(x:unknown):x is number=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=2000;
const id=(x:unknown):x is string=>typeof x==='string'&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x);
const mm=(x:number)=>x*1000;
const near=(x:number)=>Math.abs(x)<=EPS;
const zero=(x:number)=>near(x)?0:x;
const fixed={profile:TENANT_GLAZING_COORDINATION_PROFILE_V1,targetOwner:'unknown' as const,targetEvidence:'unconfirmed' as const,approval:'not-assessed' as const,construction:'not-assessed' as const,glassSpecification:'not-assessed' as const,actualVisibility:'not-assessed' as const,walkthroughAdmission:false as const,exportAdmission:false as const,referenceReviewRequired:true as const};
export interface TenantGlazingPairSelectionV1 {
 projectId:string;tenantId:string;levelId:string;edgeId:string;layoutId:string;wallId:string;
 panelId:string;windowId:string;datum:'wall-centerline-reference'|'unknown';
}
export type TenantGlazingPairResultV1=typeof fixed & (
 {state:'not-applicable'|'hold';issue:string}|
 {state:'reference-comparison';source:WalkthroughSourceLinkV1;ids:TenantGlazingPairSelectionV1;geometry:'same-authored-envelope-reference'|'different-envelope-reference'|'different-plane-reference'|'datum-unconfirmed';
  edgeOwner:'tenant'|'shared';levelElevationMm:number;edgeLengthMm:number;wallPhase:'new'|'existing';
  panel:TenantFrontageRectMm&{widthMm:number;heightMm:number};
  window:TenantFrontageRectMm&{widthMm:number;heightMm:number;stationSpanMm:number;startNormalMm:number;endNormalMm:number};
  delta:TenantFrontageRectMm&{widthMm:number;heightMm:number;stationSpanMm:number};
  issues:string[];frontageReviewIssues:readonly string[]}
);
const hold=(issue:string):TenantGlazingPairResultV1=>({...fixed,state:'hold',issue});
const dims=(r:TenantFrontageRectMm)=>({...r,widthMm:r.endStationMm-r.startStationMm,heightMm:r.topFlMm-r.bottomFlMm});
function exactSelection(s:TenantGlazingPairSelectionV1):boolean{
 if(!s||typeof s!=='object')return false;const names=['projectId','tenantId','levelId','edgeId','layoutId','wallId','panelId','windowId'] as const;
 return Object.keys(s).length===9&&names.every(k=>Object.hasOwn(s,k)&&id(s[k]))&&(s.datum==='wall-centerline-reference'||s.datum==='unknown');
}
export async function compareTenantGlazingWindowV1(doc:FloorplanDocument,expected:WalkthroughSourceLinkV1,rawSelection:TenantGlazingPairSelectionV1):Promise<TenantGlazingPairResultV1>{
 if(!doc?.project)return hold('source-missing');
 if(doc.project.tenantContext===undefined)return {...fixed,state:'not-applicable',issue:'standalone'};
 if(!exactSelection(rawSelection))return hold('selection-invalid');
 const selection={...rawSelection},expectedSnapshot=expected?{...expected}:null;
 const before=walkthroughSourceCanonicalV1(doc);if(before===null)return hold('source-invalid');
 const source=await deriveWalkthroughSourceLinkV1(doc);
 if(!source||!expectedSnapshot||source.projectId!==expectedSnapshot.projectId||source.documentVersion!==expectedSnapshot.documentVersion||source.profile!==expectedSnapshot.profile||source.sha256!==expectedSnapshot.sha256||walkthroughSourceCanonicalV1(doc)!==before)return hold('source-stale');
 if(selection.projectId!==doc.project.id)return hold('foreign-project');
 if(!Array.isArray(doc.levels)||!Array.isArray(doc.walls)||!Array.isArray(doc.openings))return hold('source-invalid');
 const context=sanitizeTenantContextV1(doc.project.tenantContext);
 if(!context||context.id!==selection.tenantId||context.levelId!==selection.levelId)return hold('tenant-level-mismatch');
 const levels=doc.levels.filter(x=>x.id===selection.levelId);if(levels.length!==1||!finite(levels[0].elevation)||!finite(levels[0].height)||levels[0].height<=0)return hold('level-invalid');
 const level=levels[0],inspected=inspectTenantFrontageLayoutsV1(doc.project.tenantFrontageLayouts,context,doc.levels);
 if(!inspected.ok)return hold('layout-collection-invalid');
 const row=inspected.rows.find(x=>x.layout.id===selection.layoutId);
 if(!row||row.state!=='concept-valid'||row.layout.edgeId!==selection.edgeId||row.layout.tenantId!==selection.tenantId||row.layout.levelId!==selection.levelId)return hold('layout-not-current');
 const panel=row.layout.elements.find(x=>x.id===selection.panelId);if(!panel||panel.kind!=='panel'||panel.panelKind!=='glass')return hold('not-explicit-glass-panel');
 const walls=doc.walls.filter(x=>x.id===selection.wallId),windows=doc.openings.filter(x=>x.id===selection.windowId);
 if(walls.length!==1||windows.length!==1)return hold('native-id-missing-or-ambiguous');
 const wall=walls[0],win=windows[0];
 if(wall.levelId!==selection.levelId||win.hostWallId!==wall.id)return hold('wall-host-level-mismatch');
 if(win.kind!=='window'||win.operation!=='fixed')return hold('not-fixed-window');
 if((wall.phase!=='new'&&wall.phase!=='existing')||!wall.start||!wall.end||![wall.start.x,wall.start.y,wall.end.x,wall.end.y,wall.thickness,wall.height,wall.baseOffset].every(finite)||wall.thickness<=0||wall.height<=0)return hold('wall-invalid');
 const L=Math.hypot(wall.end.x-wall.start.x,wall.end.y-wall.start.y);
 if(L<=EPS/1000||![win.width,win.height,win.offset,win.sillHeight].every(finite)||win.width<=0||win.height<=0||win.sillHeight<0||mm(win.sillHeight+win.height-wall.height)>EPS)return hold('window-invalid');
 if(mm(win.offset-win.width/2)<-EPS||mm(win.offset+win.width/2-L)>EPS)return hold('raw-opening-clamped');
 const p=placeOpeningOnWall(wall,win);
 if(!p||!near(mm(p.placedWidthM-win.width))||!near(mm(p.centerOffsetM-win.offset)))return hold('raw-opening-clamped');
 const frame=row.master.frame,a=projectTenantFrontagePlan(frame,p.start),b=projectTenantFrontagePlan(frame,p.end),wa=projectTenantFrontagePlan(frame,wall.start),wb=projectTenantFrontagePlan(frame,wall.end);
 if(!a||!b||!wa||!wb)return hold('projection-invalid');
 const [start,end]=a.stationMm<=b.stationMm?[a,b]:[b,a];
 const rect={startStationMm:start.stationMm,endStationMm:end.stationMm,bottomFlMm:mm(wall.baseOffset+win.sillHeight),topFlMm:mm(wall.baseOffset+win.sillHeight+win.height)};
 const glass=dims(panel.rect),window={...rect,widthMm:mm(win.width),heightMm:mm(win.height),stationSpanMm:rect.endStationMm-rect.startStationMm,startNormalMm:start.normalMm,endNormalMm:end.normalMm};
 const delta={startStationMm:zero(window.startStationMm-glass.startStationMm),endStationMm:zero(window.endStationMm-glass.endStationMm),bottomFlMm:zero(window.bottomFlMm-glass.bottomFlMm),topFlMm:zero(window.topFlMm-glass.topFlMm),widthMm:zero(window.widthMm-glass.widthMm),heightMm:zero(window.heightMm-glass.heightMm),stationSpanMm:zero(window.stationSpanMm-glass.widthMm)};
 const issues=['native-wall-owner-unconfirmed','native-window-evidence-unconfirmed'];
 const edge=context.edges.find(x=>x.id===selection.edgeId)!;
 if([context.evidence,edge.evidence,row.layout.evidence,panel.evidence].some(x=>x.state==='unknown'))issues.push('concept-source-unknown');
 if(selection.datum==='unknown')issues.push('datum-unconfirmed');
 if(row.layout.heightMm===null)issues.push('frontage-height-unknown');
 const parallel=near(wb.normalMm-wa.normalMm),onPlane=parallel&&near(start.normalMm)&&near(end.normalMm);
 if(!parallel)issues.push('wall-not-parallel');
 if(!near(start.normalMm)||!near(end.normalMm))issues.push('wall-centreline-offset');
 const inside=rect.startStationMm>=-EPS&&rect.endStationMm<=frame.lengthMmExact+EPS&&rect.bottomFlMm>=-EPS&&rect.topFlMm<=mm(level.height)+EPS&&(row.layout.heightMm===null||rect.topFlMm<=row.layout.heightMm+EPS);
 if(!inside)issues.push('outside-frontage-domain');
 const equal=Object.values(delta).every(near);
 if(!equal)issues.push('authored-dimensions-differ');
 const geometry=selection.datum==='unknown'?'datum-unconfirmed':!onPlane?'different-plane-reference':inside&&equal?'same-authored-envelope-reference':'different-envelope-reference';
 return {...fixed,state:'reference-comparison',source,ids:{...selection},geometry,edgeOwner:frame.owner,levelElevationMm:mm(level.elevation),edgeLengthMm:frame.lengthMmExact,wallPhase:wall.phase,panel:glass,window,delta,issues,frontageReviewIssues:[...row.master.reviewIssues]};
}
