import type { Level,Opening,StoreProject,Wall,Zone } from '../types';
import {deriveExteriorShellOwnership,wallIntervalOnExteriorEdge3D} from './exteriorShellOwnership';

/** Read-only nominal shell representation comparison; not a clearance or whole-facade geometry audit. */
export type ShellDimensionReadout =
 | {state:'hidden'}
 | {state:'hold';reason:'source'|'geometry'|'opening'}
 | {state:'difference';wallId:string;openingId:string;levelId:string;datumMm:number;registeredThicknessMm:number;normalThicknessMm:number;registeredHeightMm:number;normalHeightMm:number;registeredLintelMm:number;normalLintelMm:number;openingWidthMm:number;openingHeightMm:number};

type Source={project:StoreProject;levels:readonly Level[];levelId:string;walls:readonly Wall[];openings:readonly Opening[];zones:readonly Zone[];selection:{type:'wall'|'opening';id:string}};
const hidden={state:'hidden'} as const;
const mm=(n:number)=>Math.round(n*10000)/10;
const eps=0.0001;
const finite=(...n:number[])=>n.every(Number.isFinite);
export function deriveTenantShellDimensionReadout(s:Source):ShellDimensionReadout {
 const hold=(reason:'source'|'geometry'|'opening'):ShellDimensionReadout=>({state:'hold',reason});
 const levelMatches=s.levels.filter(l=>l.id===s.levelId);
 if(levelMatches.length!==1)return hold('source');
 const level=levelMatches[0];
 const selectedOpening=s.selection.type==='opening'?s.openings.filter(o=>o.id===s.selection.id):[];
 if(s.selection.type==='opening'&&selectedOpening.length!==1)return hold('source');
 const hostId=s.selection.type==='wall'?s.selection.id:selectedOpening[0].hostWallId;
 const matches=s.walls.filter(w=>w.id===hostId);
 if(matches.length!==1)return hold('source');
 const wall=matches[0];
 if(wall.levelId!==s.levelId)return hidden;
 if(!finite(level.elevation,level.height,wall.height,wall.thickness,wall.baseOffset,wall.start.x,wall.start.y,wall.end.x,wall.end.y)
  ||level.height<=0||wall.height<=0||wall.thickness<=0||wall.phase==='demolish')return hold('source');
 const walls=s.walls.filter(w=>w.levelId===s.levelId);
 const wallIds=new Set(walls.map(w=>w.id));
 const openings=s.openings.filter(o=>wallIds.has(o.hostWallId));
 const project={...s.project,floorElevation:level.elevation,ceilingHeight:level.height};
 const owner=deriveExteriorShellOwnership({project,levelId:s.levelId,zones:s.zones.filter(z=>z.levelId===s.levelId),walls,openings});
 if(owner.invalidAuthoritativeFootprint)return hold('geometry');
 if(!owner.exteriorAuthoredWallIds.has(wall.id))return hidden;
 if(owner.hasComplexFootprint||wall.baseOffset!==0)return hold('geometry');
 const edges=owner.facadeBoundaryEdges.filter(e=>wallIntervalOnExteriorEdge3D(wall,e));
 if(edges.length!==1)return hold('geometry');
 const edge=edges[0];
 if(Math.abs(edge.tangent.x)>eps&&Math.abs(edge.tangent.y)>eps)return hold('geometry');
 const distance=(p:{x:number;y:number})=>Math.abs((p.x-edge.start.x)*edge.tangent.y-(p.y-edge.start.y)*edge.tangent.x);
 const station=(p:{x:number;y:number})=>(p.x-edge.start.x)*edge.tangent.x+(p.y-edge.start.y)*edge.tangent.y;
 const ws=[station(wall.start),station(wall.end)].sort((a,b)=>a-b);
 if(distance(wall.start)>eps||distance(wall.end)>eps||ws[0]<-eps||ws[1]>edge.length+eps||ws[1]-ws[0]<=eps)return hold('geometry');
 if(walls.some(w=>w.id!==wall.id&&(()=>{const span=wallIntervalOnExteriorEdge3D(w,edge);return span!==null&&Math.min(span.end,ws[1])-Math.max(span.start,ws[0])>eps;})()))return hold('geometry');
 // Restrict readout to one real FL0 passage and one shell plan on this edge. Other cases need
 // explicit vertical-cell and facade assembly provenance; don't guess lintel from a union.
 const wallOpenings=openings.filter(o=>o.hostWallId===wall.id);
 const edgePlans=owner.exteriorOpeningPlans3D.filter(p=>p.gap.shellEdgeIndex===edge.index);
 if(wallOpenings.length!==1||edgePlans.length!==1)return hold('opening');
 const opening=wallOpenings[0],plan=edgePlans[0];
 const direction=Math.sign(station(wall.end)-station(wall.start));
 const expectedCenter=station(wall.start)+direction*opening.offset;
 if(openings.filter(o=>o.id===opening.id).length!==1||plan.source!=='authored'||plan.opening.id!==opening.id||plan.wall.id!==wall.id||opening.kind!=='passage'||opening.sillHeight!==0
  ||!finite(opening.height,opening.width,opening.offset,plan.gap.startStation,plan.gap.endStation)
  ||opening.height<=0||opening.width<=0||opening.height>=Math.min(wall.height,owner.wallHeight)
  ||plan.gap.startStation<=ws[0]+eps||plan.gap.endStation>=ws[1]-eps
  ||Math.abs(plan.gap.endStation-plan.gap.startStation-opening.width)>eps
  ||Math.abs(plan.gap.startStation-(expectedCenter-opening.width/2))>eps
  ||Math.abs(plan.gap.endStation-(expectedCenter+opening.width/2))>eps)return hold('opening');
 if(s.selection.type==='opening'&&s.selection.id!==opening.id)return hold('source');
 const registeredThicknessMm=mm(wall.thickness),normalThicknessMm=mm(owner.wallThickness);
 const registeredHeightMm=mm(wall.height),normalHeightMm=mm(owner.wallHeight);
 // Actual vertical shell solid uses integer-mm cell boundaries. Source lintel remains authored.
 const registeredLintelMm=mm(wall.height-opening.height);
 const normalLintelMm=Math.round(owner.wallHeight*1000)-Math.round(opening.height*1000);
 if(registeredThicknessMm===normalThicknessMm&&registeredHeightMm===normalHeightMm&&registeredLintelMm===normalLintelMm)return hidden;
 return {state:'difference',wallId:wall.id,openingId:opening.id,levelId:level.id,datumMm:mm(level.elevation),registeredThicknessMm,normalThicknessMm,registeredHeightMm,normalHeightMm,registeredLintelMm,normalLintelMm,openingWidthMm:mm(opening.width),openingHeightMm:mm(opening.height)};
}
