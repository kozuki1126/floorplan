import type {Level,MaterialDefinition,Opening,StoreProject,VerticalConnection,Wall,Zone} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {normalizeProjectFootprintV4,resolveFootprintSetV4} from './projectFootprintV4';

/** Explicit diagnostic reference only. No owner/approval/physical corridor/Walkthrough admission. */
export type TenantAuthoredGeometryReferenceV1=Readonly<{profile:'tenant-authored-reference-only-v1';tenantId:string;levelId:string;frontEdgeId:string;unknownFacilityGeometry:'omit-and-report'}>;
export type TenantAuthoredGeometryEvidenceV1=Readonly<{profile:TenantAuthoredGeometryReferenceV1['profile'];tenantId:string;levelId:string;frontEdgeId:string;frontOwner:string;authoredWallIds:readonly string[];authoredOpeningIds:readonly string[];unmodeledBoundaryEdgeIds:readonly string[];unknownHeightReferenceIds:readonly string[];omittedFacilityReferenceIds:readonly string[];omittedGeneratedZoneBoundaryIds:readonly string[];construction:'unverified';corridor:'unverified';walkthrough:'not-admitted'}>;
const admittedEvidence=new WeakSet<object>();
export function assertTenantAuthoredEvidenceV1(evidence:TenantAuthoredGeometryEvidenceV1):void{if(!admittedEvidence.has(evidence))throw Error('商業テナントCG参照の原本確認が必要です');}
type Source={project:StoreProject;levels:readonly Level[];activeLevelId:string;walls:readonly Wall[];openings:readonly Opening[];zones:readonly Zone[];materials:readonly MaterialDefinition[];verticalConnections?:readonly VerticalConnection[]};
const bad=(reason:string):never=>{throw new Error('商業テナントCG参照未成立：'+reason);};
const grid=(n:number)=>Number.isFinite(n)&&Math.abs(n*10000-Math.round(n*10000))<1e-6;
const key=(p:{x:number;y:number})=>Math.round(p.x*10000)+','+Math.round(p.y*10000);
const ids=(rows:readonly {id:string}[])=>rows.map(x=>x.id).sort();
const uniq=(rows:readonly {id:string}[])=>rows.every(r=>typeof r.id==='string'&&r.id.length>0)&&new Set(ids(rows)).size===rows.length;
export function deriveTenantAuthoredGeometryReferenceV1(source:Source,choice:TenantAuthoredGeometryReferenceV1):TenantAuthoredGeometryEvidenceV1 {
 if(!choice||choice.profile!=='tenant-authored-reference-only-v1'||choice.unknownFacilityGeometry!=='omit-and-report'||Object.keys(choice).sort().join(',')!=='frontEdgeId,levelId,profile,tenantId,unknownFacilityGeometry')bad('explicit-policy-required');
 const {project,levels,walls,openings,zones,materials}=source;
 if(levels.length!==1||source.activeLevelId!==choice.levelId||levels[0]?.id!==choice.levelId||source.verticalConnections?.length)bad('single-level-reference-only');
 const level=levels[0]!;
 if(!grid(level.height)||level.height<=0||!grid(level.elevation))bad('level');
 const context=sanitizeTenantContextV1(project.tenantContext,new Set([level.id]));
 if(!context||context.id!==choice.tenantId||context.levelId!==choice.levelId||context.primaryFrontEdgeId!==choice.frontEdgeId)bad('tenant-source');
 const edge=context!.edges.find(e=>e.id===choice.frontEdgeId);
 if(!edge||edge.role!=='mall-front'||edge.evidence.state!=='reference')bad('front-source');
 // This is a reference artifact with explicit authored walls only, not a tenant
 // frontage-master/corridor admission. An unknown owner is reported, never promoted.
 const norm=project.footprint?normalizeProjectFootprintV4(project):null;
 if(!norm?.ok)bad('authored-footprint');
 const set=resolveFootprintSetV4((norm as Extract<NonNullable<typeof norm>,{ok:true}>).model,level.id);
 const region=set.regions[0];
 if(set.regions.length!==1||!region||region.holes.length||region.outer.points.length!==4||context!.vertices.length!==4||!grid(project.frontage)||!grid(project.depth)||project.frontage<=0||project.depth<=0)bad('rectangular-lease-reference-only');
 const rect=[{x:0,y:0},{x:project.frontage,y:0},{x:project.frontage,y:project.depth},{x:0,y:project.depth}],ks=rect.map(key).sort().join('|');
 if(region!.outer.points.map(key).sort().join('|')!==ks||context!.vertices.map(key).sort().join('|')!==ks)bad('lease-footprint-mismatch');
 const inside=(p:{x:number;y:number})=>grid(p.x)&&grid(p.y)&&p.x>=0&&p.y>=0&&p.x<=project.frontage&&p.y<=project.depth;
 if(!uniq(walls)||!uniq(openings)||!uniq(zones)||!uniq(materials)||!walls.length)bad('source-identity');
 const knownMats=new Set(materials.map(m=>m.id));
 const lengths=new Map<string,number>();
 for(const w of walls){const len=Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y);
  if(w.levelId!==level.id||w.phase==='demolish'||!inside(w.start)||!inside(w.end)||((w.start.x!==w.end.x)&&(w.start.y!==w.end.y))||len<.02||![w.thickness,w.height,w.baseOffset].every(grid)||w.thickness<=0||w.height<=0||w.baseOffset<0||w.height+w.baseOffset>level.height+1e-9||!w.materialId||!knownMats.has(w.materialId))bad('authored-wall-'+w.id);
  lengths.set(w.id,len);
 }
 // Need a complete wall authored along the chosen mall front, not a metadata rectangle.
 const start=context!.vertices.find(p=>p.id===edge!.startVertexId)!,end=context!.vertices.find(p=>p.id===edge!.endVertexId)!;
 const front=walls.filter(w=>[key(w.start),key(w.end)].sort().join('|')===[key(start),key(end)].sort().join('|'));
 if(front.length!==1)bad('front-wall-identity');
 for(const o of openings){const w=walls.find(w=>w.id===o.hostWallId),len=lengths.get(o.hostWallId);
  if(!w||len===undefined||![o.offset,o.width,o.height,o.sillHeight].every(grid)||o.width<=.02||o.height<=.02||o.sillHeight<0||o.offset-o.width/2< -1e-9||o.offset+o.width/2>len+1e-9||o.sillHeight+o.height>w.height+1e-9)bad('authored-opening-'+o.id);
  if((o.kind==='passage'&&o.operation!=='none')||(o.kind==='window'&&o.operation!=='fixed')||(o.kind==='door'&&o.operation!=='sliding'))bad('unsupported-opening-operation-'+o.id);
 }
 for(const w of walls){const os=openings.filter(o=>o.hostWallId===w.id).sort((a,b)=>a.offset-b.offset);
  for(let i=1;i<os.length;i++)if(os[i-1]!.offset+os[i-1]!.width/2>os[i]!.offset-os[i]!.width/2+1e-9)bad('overlapping-openings-'+w.id);
 }
 if(!openings.some(o=>o.hostWallId===front[0]!.id&&o.kind==='passage'))bad('authored-front-passage-required');
 // Existing inferred zone partition geometry is outside authored wall truth. Keep
 // zone objects in native design, explicitly report that only their generated walls
 // are suppressed in this artifact. Refuse advanced zone-authored wall linkage.
 if(zones.some(z=>z.levelId!==level.id||z.frontWallAuthorityV1))bad('advanced-zone-reference');
 const unmodeled=context!.edges.filter(e=>{const a=context!.vertices.find(p=>p.id===e.startVertexId)!,b=context!.vertices.find(p=>p.id===e.endVertexId)!;return !walls.some(w=>[key(w.start),key(w.end)].sort().join('|')===[key(a),key(b)].sort().join('|'));});
 const evidence:TenantAuthoredGeometryEvidenceV1={profile:choice.profile,tenantId:context!.id,levelId:level.id,frontEdgeId:edge!.id,frontOwner:edge!.owner,authoredWallIds:ids(walls),authoredOpeningIds:ids(openings),unmodeledBoundaryEdgeIds:ids(unmodeled),unknownHeightReferenceIds:ids(context!.heightLimits.filter(h=>h.maxFlM===null||h.evidence.state==='unknown')),omittedFacilityReferenceIds:ids([...context!.commonAreas,...context!.fixedReferences,...context!.heightLimits,...context!.utilityHandoffs]),omittedGeneratedZoneBoundaryIds:ids(zones),construction:'unverified',corridor:'unverified',walkthrough:'not-admitted'};
 for(const value of Object.values(evidence))if(Array.isArray(value))Object.freeze(value);
 Object.freeze(evidence);admittedEvidence.add(evidence);return evidence;
}
