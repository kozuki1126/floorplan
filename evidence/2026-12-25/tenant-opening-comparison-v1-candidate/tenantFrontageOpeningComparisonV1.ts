import type { Level, Opening, TenantEvidenceV1, TenantFrontageRectMm, TenantReferenceOwnerV1, Wall } from '../types';
import { placeOpeningOnWall } from './openingGeometry2D';
import { sanitizeTenantContextV1 } from './tenantContextV1';
import { projectTenantFrontagePlan } from './tenantFrontageFrame';
import { inspectTenantFrontageLayoutsV1 } from './tenantFrontageLayoutsV1';

/** Read-only comparison of authored rectangles, NOT an entrance link, cutout, clear
 * opening width, door operation, lease/facility approval, egress or fire assessment. */
export const TENANT_OPENING_COMPARISON_PROFILE = 'tenant-frontage-authored-opening-reference-v1';
const EPS_MM = 1e-6; // Numerical noise only, not a physical tolerance or 0.1mm display rounding.
export interface TenantOpeningComparisonSceneV1 {
 projectId: string; activeLevelId: string; context: unknown; layouts: unknown;
 levels: readonly Pick<Level,'id'|'height'|'elevation'>[];
 walls: readonly Wall[]; openings: readonly Opening[];
}
export interface TenantOpeningComparisonSelectionV1 {
 projectId:string;tenantId:string;levelId:string;edgeId:string;layoutId:string;
 entranceId:string;wallId:string;openingId:string;
 /** Explicit comparison datum; the lease boundary might NOT be a wall centreline. */
 datum:'wall-centerline-reference'|'unknown';
 /** User-declared reference only. Built-in Wall/Opening do not confer ownership. */
 targetOwner:TenantReferenceOwnerV1;targetEvidence:TenantEvidenceV1;
}
export type TenantOpeningComparisonIssue =
 'standalone'|'selection-missing'|'invalid-selection'|'invalid-scene'|'foreign-project'|'foreign-tenant'|'foreign-level'|'invalid-context'|'invalid-level'|
 'invalid-layout-collection'|'layout-missing'|'layout-held'|'layout-edge-mismatch'|'entrance-missing'|'not-entrance'|
 'wall-missing'|'wall-ambiguous'|'opening-missing'|'opening-ambiguous'|'host-mismatch'|'wall-demolish'|'wall-invalid'|'not-door-or-passage'|'opening-invalid'|'raw-opening-clamped'|'projection-invalid'|
 'datum-unconfirmed'|'target-owner-unconfirmed'|'context-source-unknown'|'edge-source-unknown'|'layout-source-unknown'|'entrance-source-unknown'|'target-source-unknown'|'frontage-height-unknown'|
 'wall-not-parallel'|'wall-centreline-offset'|'opening-outside-frontage-stations'|'opening-outside-level-fl'|'authored-dimensions-differ';
type ComparisonBase={
 profile:typeof TENANT_OPENING_COMPARISON_PROFILE;
 approval:'not-assessed';construction:'not-assessed';egress:'not-assessed';fire:'not-assessed';
 usableOpeningWidth:'not-assessed';operation:'not-assessed';
};
type NoComparison=ComparisonBase&{state:'not-applicable'|'not-compared'|'hold';issue:TenantOpeningComparisonIssue;reason?:string};
export type TenantOpeningComparisonGeometry='same-authored-envelope-reference'|'different-envelope-reference'|'different-plane-reference'|'datum-unconfirmed';
export type TenantOpeningComparisonResult=NoComparison|ComparisonBase&{
 state:'reference-comparison';geometry:TenantOpeningComparisonGeometry;
 evidenceState:'reference'|'unknown';referenceReviewRequired:boolean;
 ids:{projectId:string;tenantId:string;levelId:string;edgeId:string;layoutId:string;entranceId:string;wallId:string;openingId:string};
 datum:TenantOpeningComparisonSelectionV1['datum'];
 edgeOwner:'tenant'|'shared';targetOwner:TenantReferenceOwnerV1;
 levelElevationMm:number;edgeLengthMm:number;
 entrance:TenantFrontageRectMm&{widthMm:number;heightMm:number};
 opening:TenantFrontageRectMm&{widthMm:number;heightMm:number;stationSpanMm:number;startNormalMm:number;endNormalMm:number;wallThicknessMm:number};
 /** Signed authored building opening minus conceptual entrance; raw mm. */
 delta:{startStationMm:number;endStationMm:number;bottomFlMm:number;topFlMm:number;widthMm:number;heightMm:number;stationSpanMm:number};
 parallelWallReference:boolean;issues:TenantOpeningComparisonIssue[];frontageReviewIssues:readonly string[];
};
type Obj=Record<string,unknown>;
const obj=(v:unknown):v is Obj=>!!v&&typeof v==='object'&&!Array.isArray(v);
const id=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=128&&/^[a-zA-Z0-9_.:-]+$/.test(v);
const text=(v:unknown):v is string=>typeof v==='string'&&v.length>0&&v.length<=256&&v.trim()===v;
const numeric=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=2000;
const point=(v:unknown):v is {x:number;y:number}=>obj(v)&&numeric(v.x)&&numeric(v.y);
const owner=(v:unknown):v is TenantReferenceOwnerV1=>v==='tenant'||v==='landlord'||v==='shared'||v==='unknown';
function evidence(v:unknown):v is TenantEvidenceV1{
 if(!obj(v))return false;
 if(v.state==='unknown')return Object.keys(v).length===1;
 if(v.state!=='reference'||!Object.keys(v).every(k=>['state','label','documentRef','recordedOn'].includes(k))||!text(v.label)
  ||(Object.hasOwn(v,'documentRef')&&!text(v.documentRef)))return false;
 if(!Object.hasOwn(v,'recordedOn'))return true;
 if(typeof v.recordedOn!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v.recordedOn))return false;
 const date=new Date(v.recordedOn+'T00:00:00Z');
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===v.recordedOn;
}
function validSelection(v:unknown):v is TenantOpeningComparisonSelectionV1{
 if(!obj(v))return false;
 const ids=['projectId','tenantId','levelId','edgeId','layoutId','entranceId','wallId','openingId'];
 const keys=[...ids,'datum','targetOwner','targetEvidence'];
 return Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))&&ids.every(k=>id(v[k]))
  &&(v.datum==='wall-centerline-reference'||v.datum==='unknown')&&owner(v.targetOwner)&&evidence(v.targetEvidence);
}
const base:ComparisonBase={profile:TENANT_OPENING_COMPARISON_PROFILE,approval:'not-assessed',construction:'not-assessed',egress:'not-assessed',fire:'not-assessed',usableOpeningWidth:'not-assessed',operation:'not-assessed'};
const no=(state:NoComparison['state'],issue:TenantOpeningComparisonIssue,reason?:string):NoComparison=>({...base,state,issue,...(reason?{reason}:{})});
const hold=(issue:TenantOpeningComparisonIssue,reason?:string)=>no('hold',issue,reason);
const mm=(m:number)=>m*1000;
const small=(n:number)=>Math.abs(n)<=EPS_MM;
const mmZero=(n:number)=>small(n)?0:n;
const extent=(r:TenantFrontageRectMm)=>({widthMm:r.endStationMm-r.startStationMm,heightMm:r.topFlMm-r.bottomFlMm});

/** Canonical station (persisted edge direction), actual projected wall centreline
 * endpoints and wall-base+sill FL. No fallback to primary/nearest/opening defaults.
 * Never compare drawing-clamped geometry to an authored entrance. */
export function compareTenantEntranceOpeningV1(scene:TenantOpeningComparisonSceneV1, selection:TenantOpeningComparisonSelectionV1|null|undefined):TenantOpeningComparisonResult{
 if(!scene||typeof scene!=='object')return hold('invalid-scene');
 if(scene.context===undefined)return no('not-applicable','standalone');
 if(selection===null||selection===undefined)return no('not-compared','selection-missing');
 if(!validSelection(selection))return hold('invalid-selection');
 if(!Array.isArray(scene.levels)||!Array.isArray(scene.walls)||!Array.isArray(scene.openings))return hold('invalid-scene');
 if(selection.projectId!==scene.projectId)return hold('foreign-project');
 const context=sanitizeTenantContextV1(scene.context);
 if(!context)return hold('invalid-context');
 if(selection.tenantId!==context.id)return hold('foreign-tenant');
 if(selection.levelId!==scene.activeLevelId||context.levelId!==scene.activeLevelId)return hold('foreign-level');
 const levels=scene.levels.filter(l=>l?.id===selection.levelId);
 if(levels.length!==1||!numeric(levels[0].height)||levels[0].height<=0||!numeric(levels[0].elevation))return hold('invalid-level');
 const level=levels[0];
 const inspected=inspectTenantFrontageLayoutsV1(scene.layouts,context,scene.levels);
 if(!inspected.ok)return hold('invalid-layout-collection',inspected.issue);
 const rows=inspected.rows.filter(r=>r.layout.id===selection.layoutId);
 if(rows.length!==1)return hold('layout-missing');
 const row=rows[0];
 if(row.layout.edgeId!==selection.edgeId||row.layout.tenantId!==selection.tenantId||row.layout.levelId!==selection.levelId)return hold('layout-edge-mismatch');
 if(row.state!=='concept-valid')return hold('layout-held',row.frameIssue??row.layoutIssue??row.issue);
 const master=row.master,frame=master.frame;
 const entries=row.layout.elements.filter(e=>e.id===selection.entranceId);
 if(entries.length!==1)return hold('entrance-missing');
 const entrance=entries[0];
 if(entrance.kind!=='entrance')return hold('not-entrance');
 const wallRows=scene.walls.filter(w=>w?.id===selection.wallId);
 const openingRows=scene.openings.filter(o=>o?.id===selection.openingId);
 if(wallRows.length===0)return hold('wall-missing');
 if(wallRows.length!==1)return hold('wall-ambiguous');
 if(openingRows.length===0)return hold('opening-missing');
 if(openingRows.length!==1)return hold('opening-ambiguous');
 const wall=wallRows[0],opening=openingRows[0];
 if(wall.levelId!==selection.levelId)return hold('foreign-level');
 if(opening.hostWallId!==wall.id)return hold('host-mismatch');
 if(wall.phase==='demolish')return hold('wall-demolish');
 if((wall.phase!=='new'&&wall.phase!=='existing')||!point(wall.start)||!point(wall.end)||!numeric(wall.thickness)||wall.thickness<=0||!numeric(wall.height)||wall.height<=0||!numeric(wall.baseOffset))return hold('wall-invalid');
 const wallLength=Math.hypot(wall.end.x-wall.start.x,wall.end.y-wall.start.y);
 if(!Number.isFinite(wallLength)||mm(wallLength)<=EPS_MM)return hold('wall-invalid');
 if(!(opening.kind==='door'&&['swing-in','swing-out','sliding'].includes(opening.operation)||opening.kind==='passage'&&opening.operation==='none'))return hold('not-door-or-passage');
 if(![opening.offset,opening.width,opening.height,opening.sillHeight].every(numeric)||opening.width<=0||opening.height<=0||opening.sillHeight<0||mm(opening.sillHeight+opening.height-wall.height)>EPS_MM)return hold('opening-invalid');
 if(mm(opening.offset-opening.width/2)<-EPS_MM||mm(opening.offset+opening.width/2-wallLength)>EPS_MM)return hold('raw-opening-clamped');
 const p=placeOpeningOnWall(wall,opening);
 if(!p)return hold('opening-invalid');
 if(!small(mm(p.placedWidthM-opening.width))||!small(mm(p.centerOffsetM-opening.offset)))return hold('raw-opening-clamped');
 // Use raw metre endpoints, NEVER the drawing helper's rounded integer-mm fields.
 const a=projectTenantFrontagePlan(frame,p.start),b=projectTenantFrontagePlan(frame,p.end);
 const wa=projectTenantFrontagePlan(frame,wall.start),wb=projectTenantFrontagePlan(frame,wall.end);
 if(!a||!b||!wa||!wb)return hold('projection-invalid');
 const start=a.stationMm<=b.stationMm?a:b,end=a.stationMm<=b.stationMm?b:a;
 const rect={startStationMm:start.stationMm,endStationMm:end.stationMm,bottomFlMm:mm(wall.baseOffset+opening.sillHeight),topFlMm:mm(wall.baseOffset+opening.sillHeight+opening.height)};
 if(!Object.values(rect).every(Number.isFinite))return hold('projection-invalid');
 const e={...entrance.rect,...extent(entrance.rect)};
 const projected=extent(rect);
 const o={...rect,widthMm:mm(opening.width),heightMm:mm(opening.height),stationSpanMm:projected.widthMm,
  startNormalMm:start.normalMm,endNormalMm:end.normalMm,wallThicknessMm:mm(wall.thickness)};
 const delta={startStationMm:mmZero(o.startStationMm-e.startStationMm),endStationMm:mmZero(o.endStationMm-e.endStationMm),
  bottomFlMm:mmZero(o.bottomFlMm-e.bottomFlMm),topFlMm:mmZero(o.topFlMm-e.topFlMm),
  widthMm:mmZero(o.widthMm-e.widthMm),heightMm:mmZero(o.heightMm-e.heightMm),stationSpanMm:mmZero(o.stationSpanMm-e.widthMm)};
 const issues:TenantOpeningComparisonIssue[]=[];
 const edge=context.edges.find(e=>e.id===frame.edgeId)!;
 if(selection.datum==='unknown')issues.push('datum-unconfirmed');
 if(selection.targetOwner==='unknown')issues.push('target-owner-unconfirmed');
 if(context.evidence.state==='unknown')issues.push('context-source-unknown');
 if(edge.evidence.state==='unknown')issues.push('edge-source-unknown');
 if(row.layout.evidence.state==='unknown')issues.push('layout-source-unknown');
 if(entrance.evidence.state==='unknown')issues.push('entrance-source-unknown');
 if(selection.targetEvidence.state==='unknown')issues.push('target-source-unknown');
 if(row.layout.heightMm===null)issues.push('frontage-height-unknown');
 const evidenceState=issues.some(i=>i.endsWith('-source-unknown'))?'unknown':'reference';
 const parallelWallReference=small(wb.normalMm-wa.normalMm);
 const onPlane=parallelWallReference&&[o.startNormalMm,o.endNormalMm].every(small);
 if(!parallelWallReference)issues.push('wall-not-parallel');
 if(![o.startNormalMm,o.endNormalMm].every(small))issues.push('wall-centreline-offset');
 const withinStations=o.startStationMm>=-EPS_MM&&o.endStationMm<=frame.lengthMmExact+EPS_MM;
 const withinLevel=o.bottomFlMm>=-EPS_MM&&o.topFlMm<=mm(level.height)+EPS_MM;
 if(!withinStations)issues.push('opening-outside-frontage-stations');
 if(!withinLevel)issues.push('opening-outside-level-fl');
 const sameDimensions=Object.values(delta).every(small);
 if(!sameDimensions)issues.push('authored-dimensions-differ');
 const geometry:TenantOpeningComparisonGeometry=selection.datum==='unknown'?'datum-unconfirmed':!onPlane?'different-plane-reference':
   sameDimensions&&withinStations&&withinLevel?'same-authored-envelope-reference':'different-envelope-reference';
 return {...base,state:'reference-comparison',geometry,evidenceState,referenceReviewRequired:issues.length>0||master.status==='needs-review',
  ids:{projectId:selection.projectId,tenantId:selection.tenantId,levelId:selection.levelId,edgeId:selection.edgeId,layoutId:selection.layoutId,entranceId:selection.entranceId,wallId:wall.id,openingId:opening.id},
  datum:selection.datum,edgeOwner:frame.owner,targetOwner:selection.targetOwner,levelElevationMm:mm(level.elevation),edgeLengthMm:frame.lengthMmExact,
  entrance:e,opening:o,delta,parallelWallReference,issues,frontageReviewIssues:[...master.reviewIssues]};
}
