import type {Level,Point,StoreProject} from '../types';
import {normalizeFootprintModelV4,resolveFootprintSetV4} from './projectFootprintV4';
import {sanitizeTenantContextV1} from './tenantContextV1';

export type TenantExteriorScopeV1 =
 | {kind:'standalone'|'foreign-level'}
 | {kind:'coincident'|'not-identical'|'unconfirmed';scope:'ordinary-envelope-reference-only';ownership:'not-assessed';approval:'not-assessed'};

const ordinary=(kind:'coincident'|'not-identical'|'unconfirmed'):TenantExteriorScopeV1=>({kind,scope:'ordinary-envelope-reference-only',ownership:'not-assessed',approval:'not-assessed'});

/** Exact 0.1mm coordinate sequence, ignoring start and winding only.
 * Different collinear segmentation is conservatively not asserted identical.
 * No snapping, footprint migration, overlap, ownership or permissions inferred. */
function exactRingKey(points:readonly Point[]):string|null{
 if(points.length<3)return null;
 const tokens:string[]=[];
 for(const p of points){
  if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;
  const x=p.x*10000,y=p.y*10000,gx=Math.round(x),gy=Math.round(y);
  if(!Number.isSafeInteger(gx)||!Number.isSafeInteger(gy)||Math.abs(x-gx)>1e-6||Math.abs(y-gy)>1e-6)return null;
  tokens.push(gx+','+gy);
 }
 if(new Set(tokens).size!==tokens.length)return null;
 let first=0;for(let i=1;i<tokens.length;i++)if(tokens[i]<tokens[first])first=i;
 const forward=tokens.map((_,i)=>tokens[(first+i)%tokens.length]).join(';');
 const reverse=tokens.map((_,i)=>tokens[(first-i+tokens.length)%tokens.length]).join(';');
 return forward<reverse?forward:reverse;
}

/** Read-only disclosure of where the normal outer-facade generator gets its
 * boundary. A matching lease ring is only numeric identity, not a building
 * envelope, real lease, tenant ownership, placement or construction approval.
 * Keep ordinary facade/renderer/exports unchanged. */
export function deriveTenantExteriorScopeV1(project:Pick<StoreProject,'tenantContext'|'footprint'>,levels:readonly Pick<Level,'id'>[],activeLevelId:string):TenantExteriorScopeV1{
 if(project.tenantContext===undefined)return {kind:'standalone'};
 const ids=levels.map(l=>l.id);
 if(new Set(ids).size!==ids.length||ids.filter(id=>id===activeLevelId).length!==1)return ordinary('unconfirmed');
 const context=sanitizeTenantContextV1(project.tenantContext,new Set(ids));
 if(!context)return ordinary('unconfirmed');
 if(context.levelId!==activeLevelId)return {kind:'foreign-level'};
 // Legacy rectangle migration can be derived for ordinary drawing, but is not
 // explicit evidence of a current authored building outline for this disclosure.
 const raw=project.footprint;
 if(!raw)return ordinary('unconfirmed');
 const normalized=normalizeFootprintModelV4(raw,{knownLevelIds:ids});
 if(!normalized.ok)return ordinary('unconfirmed');
 const set=resolveFootprintSetV4(normalized.model,activeLevelId);
 if(set.regions.length!==1||set.regions[0].holes.length!==0)return ordinary('not-identical');
 if(!Array.isArray(raw.levelOverrides))return ordinary('unconfirmed');
 const original=resolveFootprintSetV4(raw,activeLevelId);
 if(!original||original.regions.length!==1||original.regions[0].holes.length!==0)return ordinary('unconfirmed');
 const originalKey=exactRingKey(original.regions[0].outer.points);
 const normalizedKey=exactRingKey(set.regions[0].outer.points);
 const leaseKey=exactRingKey(context.vertices);
 // Ordinary v4 normalization is 1mm; do not call a raw tenth-mm difference
 // identical because normalization rounded it into a shared boundary.
 if(!originalKey||!normalizedKey||!leaseKey||originalKey!==normalizedKey)return ordinary('unconfirmed');
 return ordinary(normalizedKey===leaseKey?'coincident':'not-identical');
}
