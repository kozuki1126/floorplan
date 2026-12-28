import type {FloorplanDocument,Point} from '../types';
import type {SvgNode} from './svgCanvasRenderer';
import {legacyCompatibleProjectShell} from './geometry';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';
import {placeOpeningOnWall} from './openingGeometry2D';
export const TENANT_VECTOR_CORRIDOR_LABEL='▼ 通路・入口側';
const ROAD='▼ 道路・入口側', EPS=1e-6;
type Result={root:SvgNode;state:'standalone'|'tenant-corridor-entry'|'tenant-unconfirmed-omitted'};
const near=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=EPS;
const point=(a:Point,b:Point)=>near(a.x,b.x)&&near(a.y,b.y);
const segment=(a:Point,b:Point,c:Point,d:Point)=>point(a,c)&&point(b,d)||point(a,d)&&point(b,c);
const edgeIn=(ring:readonly Point[],a:Point,b:Point)=>ring.some((p,i)=>segment(p,ring[(i+1)%ring.length]!,a,b));
/** The fixed bottom rail is only a known corridor-entry reference when current
 * explicit tenant metadata, canonical footprint, authored common-area boundary,
 * frontage entrance and coincident native opening all agree. Not approval,
 * physical clearance, connection, ownership transfer or construction authority. */
function corridorEntry(doc:FloorplanDocument,levelId:string):boolean{
 const ctx=sanitizeTenantContextV1(doc.project.tenantContext,new Set(doc.levels.map(l=>l.id)));
 if(!ctx||ctx.levelId!==levelId||ctx.evidence.state!=='reference'||!ctx.primaryFrontEdgeId)return false;
 const level=doc.levels.filter(l=>l.id===levelId);if(level.length!==1)return false;
 const fronts=ctx.edges.filter(e=>e.role==='mall-front');if(fronts.length!==1)return false;
 const e=fronts[0]!;if(e.id!==ctx.primaryFrontEdgeId||!['tenant','shared'].includes(e.owner)||e.evidence.state!=='reference')return false;
 const shell=legacyCompatibleProjectShell(doc.project,levelId);
 if(!shell||shell.length!==4||ctx.vertices.length!==4||!ctx.vertices.every(v=>shell.some(p=>point(p,v))))return false;
 const left=Math.min(...shell.map(p=>p.x)),right=Math.max(...shell.map(p=>p.x)),bottom=Math.max(...shell.map(p=>p.y));
 const a={x:left,y:bottom},b={x:right,y:bottom};
 if(!edgeIn(shell,a,b)||!edgeIn(ctx.vertices,a,b))return false;
 const start=ctx.vertices.find(v=>v.id===e.startVertexId),end=ctx.vertices.find(v=>v.id===e.endVertexId);
 if(!start||!end||!segment(start,end,a,b))return false;
 // Common-area schema is generic. Only explicit authored corridor wording +
 // exact exterior shared edge supports '通路'; no inference from name alone.
 const commons=ctx.commonAreas.filter(c=>c.evidence.state==='reference'&&(['共用通路','共用通路（仮定）'].includes(c.name))&&c.polygon.every(p=>p.y>=bottom-EPS)&&edgeIn(c.polygon,a,b));
 if(commons.length!==1)return false;
 const layouts=inspectTenantFrontageLayoutsV1(doc.project.tenantFrontageLayouts,ctx,doc.levels);
 if(!layouts.ok)return false;
 const row=layouts.rows.find(r=>r.layout.edgeId===e.id&&r.layout.levelId===levelId);
 if(!row||row.state!=='concept-valid'||row.layout.evidence.state!=='reference')return false;
 const entries=row.layout.elements.filter(x=>x.kind==='entrance');
 if(entries.length!==1||entries[0]!.evidence.state!=='reference')return false;
 const entry=entries[0]!,geometry=row.master.elements.find(g=>g.id===entry.id);
 if(!geometry?.planEndpoints||!geometry.rect||!near(geometry.rect.bottomFlMm,0))return false;
 const matching=doc.walls.filter(w=>w.levelId===levelId&&w.phase!=='demolish'&&near(w.baseOffset,0)&&segment(w.start,w.end,a,b)).flatMap(w=>doc.openings.filter(o=>o.hostWallId===w.id&&(o.kind==='door'||o.kind==='passage')).filter(o=>{
  const p=placeOpeningOnWall(w,o);return !!p&&near(p.placedWidthM,o.width)&&near(o.sillHeight,0)&&near(o.height*1000,geometry.rect!.topFlMm)&&segment(p.start,p.end,geometry.planEndpoints!.start,geometry.planEndpoints!.end);
 }));
 return matching.length===1;
}
/** Main vector preview only: preserve the existing fixed label seat, geometry,
 * paper scale and other drawing elements. Unknown tenant context suppresses
 * misleading road text instead of guessing another side. Standalone identity
 * remains exact. Call before vector split, not the ordinary SVG/PDF exporters. */
export function prepareTenantVectorStreetLabel(root:SvgNode,doc:FloorplanDocument,levelId:string):Result{
 if(doc.project.tenantContext===undefined)return {root,state:'standalone'};
 const nodes=root.children.filter(n=>n.attributes['data-role']==='street-label');
 const n=nodes[0],valid=nodes.length===1&&n?.name==='text'&&n.children.length===1&&n.children[0]?.name==='#text'&&n.children[0].text===ROAD;
 if(!valid||!corridorEntry(doc,levelId))return {root:{...root,children:root.children.filter(x=>!nodes.includes(x))},state:'tenant-unconfirmed-omitted'};
 const replacement={...n,children:[{...n.children[0]!,text:TENANT_VECTOR_CORRIDOR_LABEL}]};
 return {root:{...root,children:root.children.map(x=>x===n?replacement:x)},state:'tenant-corridor-entry'};
}
