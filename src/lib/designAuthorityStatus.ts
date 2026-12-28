/** Read-only source authority status. Not a renderer, requirement fulfilment or compliance. */
import type {FloorplanDocument,Zone} from '../types';
import {ZONE_KINDS} from '../data/templates';
import {deriveExteriorShellOwnership} from './exteriorShellOwnership';
import {zoneUsesExplicitFrontWallAuthorityV1} from './zoneFrontWallAuthorityV1';
import {planningReferenceStatus,sanitizePlanningReference} from './planningReservationReference';
export type BoundaryRow={id:string;name:string;state:'legacy-cg-reference-candidate'|'explicit-front-only'|'authority-unconfirmed';remainingReference:boolean;linkedOpeningIds:readonly string[];widthMm:string;depthMm:string};
type Needs={state:'no-native-ledger'|'source-unconfirmed'|'other-level'}|{state:'original-ledger'|'edited-ledger';count:number;p0:number;rows:readonly {key:string;label:string;priority:string;backlogIds:readonly string[];rectMm?:readonly number[]}[]};
export type DesignAuthorityStatus={status:'unavailable'}|{status:'source-reference';levelId:string;levelName:string;walls:number;openings:number;ceilings:number;demolishedWalls:number;unassignedOpenings:number;boundaries:readonly BoundaryRow[];referenceCandidates:number;unconfirmedBoundaries:number;needs:Needs;tenantDeclared:boolean};
const finite=(n:number)=>Number.isFinite(n);
const sourceMm=(m:number)=>finite(m)?String(Number((m*1000).toFixed(6))):'未確認';
const unique=(rows:readonly {id:string}[])=>rows.length===new Set(rows.map(r=>r.id)).size;
function needsFor(doc:FloorplanDocument,levelId:string):Needs{
 const raw=doc.project.planningReference;
 if(raw===undefined)return {state:'no-native-ledger'};
 const p=sanitizePlanningReference(raw);
 if(!p)return {state:'source-unconfirmed'};
 if(!doc.levels.some(l=>l.id===p.origin.sourceLevelId))return {state:'source-unconfirmed'};
 if(p.origin.sourceLevelId!==levelId)return {state:'other-level'};
 const status=planningReferenceStatus(doc);
 if(status!=='original-layout'&&status!=='edited-layout')return {state:'source-unconfirmed'};
 return {state:status==='original-layout'?'original-ledger':'edited-ledger',count:p.gaps.length,p0:p.gaps.filter(g=>g.priority==='P0').length,rows:p.gaps.map(g=>({key:g.key,label:g.label,priority:g.priority,backlogIds:g.backlogIds,...(g.rectMm?{rectMm:g.rectMm}:{})}))};
}
export function deriveDesignAuthorityStatus(doc:FloorplanDocument,levelId:string):DesignAuthorityStatus{
 const ls=doc.levels.filter(l=>l.id===levelId);
 if(ls.length!==1||!finite(ls[0].height)||ls[0].height<=0||!unique(doc.walls)||!unique(doc.openings)||!unique(doc.ceilings)||!unique(doc.zones))return {status:'unavailable'};
 const level=ls[0],allWalls=doc.walls.filter(w=>w.levelId===levelId),walls=allWalls.filter(w=>w.phase!=='demolish'),wallIds=new Set(walls.map(w=>w.id));
 const openings=doc.openings.filter(o=>wallIds.has(o.hostWallId));
 // Orphan/removed host cannot be assigned to an active level; report explicitly as document-wide unknown.
 const physicalIds=new Set(doc.walls.filter(w=>w.phase!=='demolish').map(w=>w.id));
 const zones=doc.zones.filter(z=>z.levelId===levelId&&ZONE_KINDS[z.kind]?.enclosed);
 let interior=walls,ownedKnown=true;
 try{
  const ownership=deriveExteriorShellOwnership({project:{...doc.project,ceilingHeight:level.height},levelId,zones:doc.zones.filter(z=>z.levelId===levelId),walls,openings});
  ownedKnown=!ownership.invalidAuthoritativeFootprint&&!ownership.hasComplexFootprint;
  interior=walls.filter(w=>!ownership.exteriorAuthoredWallIds.has(w.id));
  if(ownership.normalizedFootprint&&!ownership.normalizedFootprint.ok)ownedKnown=false;
 }catch{ownedKnown=false;}
 // Existing renderer suppresses legacy zones under complete za-wall coverage; do not duplicate
 // its geometric coverage test in this UI. Presence of this path is an explicit unknown.
 const generatedNative=allWalls.some(w=>w.id.startsWith('za-wall-'));
 const row=(z:Zone):BoundaryRow=>{
  const base={id:z.id,name:z.name,widthMm:sourceMm(z.width),depthMm:sourceMm(z.depth)};
  if(!ownedKnown||generatedNative||z.polygon!==undefined||![z.x,z.y,z.width,z.depth].every(finite)||z.width<=0||z.depth<=0)return {...base,state:'authority-unconfirmed',remainingReference:false,linkedOpeningIds:[]};
  let explicit=false;try{explicit=zoneUsesExplicitFrontWallAuthorityV1(z,interior,openings,level.height);}catch{return {...base,state:'authority-unconfirmed',remainingReference:false,linkedOpeningIds:[]};}
  if(explicit)return {...base,state:'explicit-front-only',remainingReference:true,linkedOpeningIds:[...(z.frontWallAuthorityV1?.openingIds??[])]};
  if(z.frontWallAuthorityV1!==undefined)return {...base,state:'authority-unconfirmed',remainingReference:false,linkedOpeningIds:Array.isArray(z.frontWallAuthorityV1.openingIds)?z.frontWallAuthorityV1.openingIds.filter(x=>typeof x==='string'):[]};
  return {...base,state:'legacy-cg-reference-candidate',remainingReference:true,linkedOpeningIds:[]};
 };
 const boundaries=zones.map(row);
 return {status:'source-reference',levelId,levelName:level.name,walls:walls.length,openings:openings.length,ceilings:doc.ceilings.filter(c=>c.levelId===levelId).length,demolishedWalls:allWalls.length-walls.length,unassignedOpenings:doc.openings.filter(o=>!physicalIds.has(o.hostWallId)).length,boundaries,referenceCandidates:boundaries.filter(r=>r.remainingReference).length,unconfirmedBoundaries:boundaries.filter(r=>r.state==='authority-unconfirmed').length,needs:needsFor(doc,levelId),tenantDeclared:doc.project.tenantContext!==undefined};
}
