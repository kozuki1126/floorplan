import type {Ceiling,Fixture,Level,Opening,Point,TenantContextV1,TenantEvidenceV1,Wall} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {fixturePolygon,polygonIntersectionArea} from './geometry';
import {fixtureSupportPlane,measureFixtureAuthoredEnvelope} from './fixturePlacement';

/** A read-only geometric reference audit, not a compliance, lease or construction gate. */
const EPS=1e-9; // m: a 0.1mm intrusion is 100000 times larger.
const MAX_FIXTURES=512;
type PointClass='inside'|'boundary'|'outside';
type PlanRelation='inside'|'touching'|'crossing'|'outside';
type PairRelation='separated'|'touching'|'overlap';
const edges=(p:readonly Point[])=>p.map((a,i)=>[a,p[(i+1)%p.length]] as const);
const sub=(a:Point,b:Point)=>({x:a.x-b.x,y:a.y-b.y});
const dot=(a:Point,b:Point)=>a.x*b.x+a.y*b.y;
const cross=(a:Point,b:Point)=>a.x*b.y-a.y*b.x;
const len=(a:Point)=>Math.hypot(a.x,a.y);
const at=(a:Point,b:Point,t:number)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const clamp=(t:number)=>Math.min(1,Math.max(0,t));
const finitePt=(p:Point)=>Number.isFinite(p.x)&&Number.isFinite(p.y);
function distPointSegment(p:Point,a:Point,b:Point):number{
 const v=sub(b,a),n=dot(v,v);
 return n===0?len(sub(p,a)):len(sub(p,at(a,b,clamp(dot(sub(p,a),v)/n))));
}
function pointClass(p:Point,ring:readonly Point[]):PointClass{
 let inside=false;
 for(const [a,b] of edges(ring)){
  if(distPointSegment(p,a,b)<=EPS)return 'boundary';
  if((a.y>p.y)!==(b.y>p.y)&&p.x<a.x+(b.x-a.x)*(p.y-a.y)/(b.y-a.y))inside=!inside;
 }
 return inside?'inside':'outside';
}
type Intersections={ts:number[];collinearOverlap:boolean};
/** Distance-scaled intersection tolerance, not fixed t rounding (which can lose
 * sub-mm intervals on long edges). Parallel overlapping segments preserve endpoints. */
function intersections(a:Point,b:Point,c:Point,d:Point):Intersections{
 const u=sub(b,a),v=sub(d,c),w=sub(c,a),lu=len(u),lv=len(v);
 if(lu<=EPS||lv<=EPS)return {ts:[],collinearOverlap:false};
 const denom=cross(u,v),te=EPS/lu,ve=EPS/lv;
 if(Math.abs(denom)>lu*lv*1e-13){
  const t=cross(w,v)/denom,q=cross(w,u)/denom;
  return {ts:t>=-te&&t<=1+te&&q>=-ve&&q<=1+ve?[clamp(t)]:[],collinearOverlap:false};
 }
 if(Math.abs(cross(w,u))/lu>EPS||Math.abs(cross(sub(d,a),u))/lu>EPS)return {ts:[],collinearOverlap:false};
 const t=dot(w,u)/(lu*lu),q=dot(sub(d,a),u)/(lu*lu),lo=Math.max(0,Math.min(t,q)),hi=Math.min(1,Math.max(t,q));
 if(hi<lo-te)return {ts:[],collinearOverlap:false};
 return {ts:[clamp(lo),clamp(hi)],collinearOverlap:(hi-lo)*lu>EPS};
}
function segmentDistance(a:Point,b:Point,c:Point,d:Point):number{
 if(intersections(a,b,c,d).ts.length)return 0;
 return Math.min(distPointSegment(a,c,d),distPointSegment(b,c,d),distPointSegment(c,a,b),distPointSegment(d,a,b));
}
function signedArea(p:readonly Point[]):number{
 const origin=p[0];
 return edges(p).reduce((sum,[a,b])=>sum+cross(sub(a,origin),sub(b,origin)),0)/2;
}
function sampleBoundary(a:readonly Point[],b:readonly Point[]):Set<PointClass>{
 const states=new Set<PointClass>();
 for(const p of a)states.add(pointClass(p,b));
 for(const [u,v] of edges(a)){
  const length=len(sub(v,u));
  const ts=[0,1,...edges(b).flatMap(([p,q])=>intersections(u,v,p,q).ts)].sort((x,y)=>x-y);
  for(let i=1;i<ts.length;i++){
   if((ts[i]-ts[i-1])*length<=EPS)continue;
   states.add(pointClass(at(u,v,(ts[i]+ts[i-1])/2),b));
  }
 }
 return states;
}
function pairTopology(a:readonly Point[],b:readonly Point[]){
 const sa=sampleBoundary(a,b),sb=sampleBoundary(b,a);
 let contact=false,coincidentInside=false,minDistance=Infinity;
 const orientation=Math.sign(signedArea(a))*Math.sign(signedArea(b));
 for(const [u,v] of edges(a))for(const [p,q] of edges(b)){
  const hit=intersections(u,v,p,q);
  const dist=segmentDistance(u,v,p,q);
  minDistance=Math.min(minDistance,dist);
  if(dist<=EPS)contact=true;
  // A shared edge with interiors on the same side gives positive area, even
  // when identical polygons have no strictly interior boundary sample.
  if(hit.collinearOverlap&&orientation*dot(sub(v,u),sub(q,p))>0)coincidentInside=true;
 }
 const positive=sa.has('inside')||sb.has('inside')||coincidentInside;
 return {positive,contact,minDistance:contact?0:minDistance,aOutside:sa.has('outside')};
}
function overlapMeasure(a:Point[],b:Point[],positive:boolean):number|null{
 if(!positive)return 0;
 // Existing ear-clipping area is diagnostic only; topology is independent.
 // Rebase to local origin to reduce floating cancellation. A failed/tiny area
 // estimate never changes a positive topology into no conflict.
 const origin=a[0];
 const area=polygonIntersectionArea(a.map(p=>sub(p,origin)),b.map(p=>sub(p,origin)));
 const limit=Math.min(Math.abs(signedArea(a)),Math.abs(signedArea(b)));
 return Number.isFinite(area)&&area>0&&area<=limit+1e-8?Math.min(limit,area)*1e6:null;
}
function refPair(a:Point[],b:Point[]){
 const t=pairTopology(a,b);
 return {relation:(t.positive?'overlap':t.contact?'touching':'separated') as PairRelation,
  distanceMm:t.minDistance*1000,overlapMm2:overlapMeasure(a,b,t.positive)};
}
export interface TenantConstraintAuditScene {
 context:TenantContextV1|undefined;activeLevelId:string;levels:readonly Level[];
 fixtures:readonly Fixture[];walls?:readonly Wall[];ceilings?:readonly Ceiling[];openings?:readonly Opening[];
}
type FlRange={bottomMm:number;topMm:number;reference:'floor'|'surface'|'wall'|'ceiling'};
type SourceState=TenantEvidenceV1['state'];
export type TenantConstraintRow={
 fixtureId:string;name:string;state:'geometric-conflict'|'review-required'|'no-geometric-conflict-reference';
 footprint:Point[]|null;fl:FlRange|null;
 lease:null|{relation:PlanRelation;contact:boolean;minBoundaryDistanceMm:number;outsideAreaMm2:number|null;source:SourceState;nearestEdgeIds:string[];
  edges:{edgeId:string;owner:TenantContextV1['edges'][number]['owner'];role:TenantContextV1['edges'][number]['role'];source:SourceState;distanceMm:number;contact:boolean}[]};
 common:{referenceId:string;source:SourceState;relation:PairRelation;distanceMm:number;overlapMm2:number|null}[];
 fixed:{referenceId:string;owner:'landlord';source:SourceState;relation:PairRelation;distanceMm:number;overlapMm2:number|null;
  vertical:'overlap'|'touching'|'separated'|'unknown'|'not-applicable';overlapFlMm:number|null;bottomFlMm:number|null;topFlMm:number|null}[];
 heights:{referenceId:string;source:SourceState;relation:PairRelation;maxFlMm:number|null;topFlMm:number|null;remainingMm:number|null;
  status:'exceeds'|'touching'|'within-reference'|'unknown'|'not-applicable'}[];
 conflicts:{kind:'lease-outside'|'common-area-overlap'|'fixed-volume-overlap'|'height-limit-exceeded'|'storey-height-exceeded';referenceId:string}[];
 uncertainties:string[];
};
export type TenantConstraintAudit=
 | {state:'not-applicable';reason:'standalone'|'different-level';rows:[]}
 | {state:'hold';reason:'invalid-context'|'invalid-level'|'complexity-limit';rows:[]}
 | {state:'reference-only';contextId:string;levelId:string;scope:'authored-fixture-footprints-and-fl-only';
    rows:TenantConstraintRow[];excludedDemolishIds:string[];excludedOtherLevelIds:string[];approval:'not-assessed'};
const unknownRow=(f:Fixture,reason:string):TenantConstraintRow=>({fixtureId:f.id,name:f.name,state:'review-required',footprint:null,fl:null,lease:null,common:[],fixed:[],heights:[],conflicts:[],uncertainties:[reason]});
const validGeometry=(f:Fixture)=>[f.x,f.y,f.width,f.depth,f.rotation].every(Number.isFinite)&&Math.abs(f.x)<=1000&&Math.abs(f.y)<=1000&&f.width>=.001&&f.depth>=.001&&f.width<=60&&f.depth<=60;
const hasNoWallRefs=(f:Fixture)=>f.hostWallId===undefined&&f.hostWallSide===undefined&&f.wallMountBaseElevation===undefined;
const explicitHeight=(f:Fixture)=>typeof f.height==='number'&&Number.isFinite(f.height)&&f.height>0;
function strictSurfaceChain(f:Fixture,fixtures:readonly Fixture[]):boolean{
 let child=f;const seen=new Set<string>();
 while(child.placementMode==='surface'){
  if(seen.has(child.id)||!child.supportFixtureId||!hasNoWallRefs(child)||!validGeometry(child)||!explicitHeight(child))return false;
  seen.add(child.id);
  const matches=fixtures.filter(p=>p.id===child.supportFixtureId);
  if(matches.length!==1)return false;
  const parent=matches[0],plane=fixtureSupportPlane(parent);
  if(parent.levelId!==f.levelId||parent.phase==='demolish'||!validGeometry(parent)||!explicitHeight(parent)||!plane||![plane.x,plane.y,plane.width,plane.depth,plane.rotation,plane.height].every(Number.isFinite)||plane.width<=0||plane.depth<=0||plane.height<=0)return false;
  const deck=fixturePolygon({...parent,...plane});
  if(pairTopology(fixturePolygon(child),deck).aOutside)return false;
  child=parent;
 }
 return child.placementMode==='floor'&&!seen.has(child.id)&&child.supportFixtureId===undefined&&hasNoWallRefs(child)&&explicitHeight(child);
}
function fixtureFl(f:Fixture,scene:TenantConstraintAuditScene,level:Level):FlRange|null{
 // Never use category-default height, implicit floor or provisional mount datum.
 if(!explicitHeight(f)||!f.placementMode||f.phase==='demolish')return null;
 if(f.placementMode==='floor'&&(!hasNoWallRefs(f)||f.supportFixtureId!==undefined))return null;
 if(f.placementMode==='surface'&&!strictSurfaceChain(f,scene.fixtures))return null;
 if(f.placementMode==='wall'&&(!f.hostWallId||(f.hostWallSide!==1&&f.hostWallSide!==-1)||!Number.isFinite(f.wallMountBaseElevation)||f.supportFixtureId!==undefined||scene.walls?.filter(w=>w.id===f.hostWallId).length!==1))return null;
 if(f.placementMode==='ceiling'&&(!hasNoWallRefs(f)||f.supportFixtureId))return null;
 const measured=measureFixtureAuthoredEnvelope(f,[...scene.fixtures],level.height,[...(scene.ceilings??[])],[...(scene.walls??[])],[...(scene.openings??[])]);
 const fl=measured?.fl;
 if(!fl||fl.reference!==f.placementMode||!Number.isFinite(fl.bottom)||!Number.isFinite(fl.top)||fl.top<=fl.bottom||fl.bottom<0)return null;
 return {bottomMm:fl.bottom*1000,topMm:fl.top*1000,reference:fl.reference};
}
const EPS_MM=EPS*1000;
/** Does not mutate input, add fixtures/obstacles, determine allowed placement,
 * occupancy, fire-code, clearance, or manufacturer installation compliance. */
export function inspectTenantLayoutAgainstLease(scene:TenantConstraintAuditScene):TenantConstraintAudit{
 if(scene.context===undefined)return {state:'not-applicable',reason:'standalone',rows:[]};
 const context=sanitizeTenantContextV1(scene.context);
 if(!context)return {state:'hold',reason:'invalid-context',rows:[]};
 const matches=scene.levels.filter(l=>l.id===context.levelId);
 if(matches.length!==1||!Number.isFinite(matches[0].height)||matches[0].height<=0||!Number.isFinite(matches[0].elevation))return {state:'hold',reason:'invalid-level',rows:[]};
 if(scene.levels.filter(l=>l.id===scene.activeLevelId).length!==1)return {state:'hold',reason:'invalid-level',rows:[]};
 if(scene.activeLevelId!==context.levelId)return {state:'not-applicable',reason:'different-level',rows:[]};
 const level=matches[0],fixtures=scene.fixtures.filter(f=>f.levelId===context.levelId&&f.phase!=='demolish');
 const edgesTotal=context.vertices.length+[...context.commonAreas,...context.fixedReferences,...context.heightLimits].reduce((n,a)=>n+a.polygon.length,0);
 if(scene.fixtures.length>4096||fixtures.length>MAX_FIXTURES||fixtures.length*edgesTotal*4>250000)return {state:'hold',reason:'complexity-limit',rows:[]};
 const ring=context.vertices.map(({x,y})=>({x,y}));
 const counts=new Map<string,number>();
 for(const f of scene.fixtures)counts.set(f.id,(counts.get(f.id)??0)+1);
 const rows=fixtures.map((f):TenantConstraintRow=>{
  if(!validGeometry(f)||!f.id||counts.get(f.id)!==1)return unknownRow(f,counts.get(f.id)!==1?'duplicate-fixture-id':'invalid-authored-footprint');
  const footprint=fixturePolygon(f);
  if(!footprint.every(finitePt))return unknownRow(f,'invalid-authored-footprint');
  const fl=fixtureFl(f,scene,level),p=pairTopology(footprint,ring);
  const relation:PlanRelation=!p.aOutside?(p.contact?'touching':'inside'):p.positive?'crossing':'outside';
  const overlaps=overlapMeasure(footprint,ring,p.positive);
  const outsideArea=relation==='inside'||relation==='touching'?0:overlaps===null?null:Math.max(0,Math.abs(signedArea(footprint))*1e6-overlaps);
  const measures=context.edges.map((e,i)=>{
   const a=ring[i],b=ring[(i+1)%ring.length];
   const distance=Math.min(...edges(footprint).map(([u,v])=>segmentDistance(a,b,u,v)));
   return {edgeId:e.id,owner:e.owner,role:e.role,source:e.evidence.state,distanceMm:distance<=EPS?0:distance*1000,contact:distance<=EPS};
  });
  const minDistance=Math.min(...measures.map(e=>e.distanceMm));
  const lease={relation,contact:p.contact,minBoundaryDistanceMm:minDistance,outsideAreaMm2:outsideArea,source:context.evidence.state,
   nearestEdgeIds:measures.filter(m=>Math.abs(m.distanceMm-minDistance)<=EPS_MM).map(m=>m.edgeId),edges:measures};
  const conflicts:TenantConstraintRow['conflicts']=[],uncertainties:string[]=[];
  if(relation==='outside'||relation==='crossing')conflicts.push({kind:'lease-outside',referenceId:context.id});
  if(context.evidence.state==='unknown')uncertainties.push('lease-evidence-unknown');
  for(const e of context.edges){
   if(e.owner==='unknown')uncertainties.push('boundary-owner-unknown:'+e.id);
   if(e.role==='unknown')uncertainties.push('boundary-role-unknown:'+e.id);
   if(e.evidence.state==='unknown')uncertainties.push('boundary-evidence-unknown:'+e.id);
   if((e.owner==='landlord'||e.owner==='shared')&&measures.some(m=>m.edgeId===e.id&&m.contact))uncertainties.push('ownership-boundary-contact:'+e.id);
  }
  if(!fl)uncertainties.push('fixture-fl-unknown');
  else if(fl.topMm>level.height*1000+EPS_MM)conflicts.push({kind:'storey-height-exceeded',referenceId:level.id});
  if(outsideArea===null)uncertainties.push('lease-area-unresolved');
  const common=context.commonAreas.map(a=>{
   const t=refPair(footprint,a.polygon);
   if(t.relation==='overlap')conflicts.push({kind:'common-area-overlap',referenceId:a.id});
   if(a.evidence.state==='unknown')uncertainties.push('common-evidence-unknown:'+a.id);
   if(t.overlapMm2===null)uncertainties.push('common-area-unresolved:'+a.id);
   return {referenceId:a.id,source:a.evidence.state,...t};
  });
  const fixed=context.fixedReferences.map(a=>{
   const t=refPair(footprint,a.polygon);
   const bottomFlMm=a.bottomFlM===null?null:a.bottomFlM*1000,topFlMm=a.topFlM===null?null:a.topFlM*1000;
   let vertical:TenantConstraintRow['fixed'][number]['vertical']='not-applicable',overlapFlMm:number|null=null;
   if(t.relation!=='separated'){
    if(!fl||bottomFlMm===null||topFlMm===null){vertical='unknown';uncertainties.push('fixed-fl-unknown:'+a.id);}
    else{
     const overlap=Math.min(fl.topMm,topFlMm)-Math.max(fl.bottomMm,bottomFlMm);
     vertical=overlap>EPS_MM?'overlap':overlap>=-EPS_MM?'touching':'separated';
     overlapFlMm=vertical==='overlap'?overlap:0;
     if(t.relation==='overlap'&&vertical==='overlap')conflicts.push({kind:'fixed-volume-overlap',referenceId:a.id});
    }
   }
   if(a.evidence.state==='unknown')uncertainties.push('fixed-evidence-unknown:'+a.id);
   if(t.overlapMm2===null)uncertainties.push('fixed-area-unresolved:'+a.id);
   return {referenceId:a.id,owner:a.owner,source:a.evidence.state,...t,vertical,overlapFlMm,bottomFlMm,topFlMm};
  });
  const heights=context.heightLimits.map(a=>{
   const t=refPair(footprint,a.polygon),maxFlMm=a.maxFlM===null?null:a.maxFlM*1000;
   let status:TenantConstraintRow['heights'][number]['status']='not-applicable',remainingMm:number|null=null;
   if(t.relation!=='separated'){
    if(maxFlMm===null||!fl){status='unknown';uncertainties.push('height-fl-unknown:'+a.id);}
    else{
     remainingMm=maxFlMm-fl.topMm;
     status=remainingMm<-EPS_MM?'exceeds':Math.abs(remainingMm)<=EPS_MM?'touching':'within-reference';
     if(t.relation==='overlap'&&status==='exceeds')conflicts.push({kind:'height-limit-exceeded',referenceId:a.id});
     if(t.relation==='touching'&&status==='exceeds')uncertainties.push('height-boundary-contact:'+a.id);
    }
   }
   if(a.evidence.state==='unknown')uncertainties.push('height-evidence-unknown:'+a.id);
   if(t.overlapMm2===null)uncertainties.push('height-area-unresolved:'+a.id);
   return {referenceId:a.id,source:a.evidence.state,relation:t.relation,maxFlMm,topFlMm:fl?.topMm??null,remainingMm,status};
  });
  return {fixtureId:f.id,name:f.name,state:conflicts.length?'geometric-conflict':uncertainties.length?'review-required':'no-geometric-conflict-reference',footprint,fl,lease,common,fixed,heights,conflicts,uncertainties};
 });
 return {state:'reference-only',contextId:context.id,levelId:context.levelId,scope:'authored-fixture-footprints-and-fl-only',rows,
  excludedDemolishIds:scene.fixtures.filter(f=>f.levelId===context.levelId&&f.phase==='demolish').map(f=>f.id),
  excludedOtherLevelIds:scene.fixtures.filter(f=>f.levelId!==context.levelId).map(f=>f.id),approval:'not-assessed'};
}

/** Audit only the complete authored wall work envelope, not actual wall solids,
 * openings, demolition quantities, physical clashes, permission or compliance.
 * Wall phase is an authored work category; lock is an editor flag, never owner.
 * Reuse the original fixture audit's topology predicates without changing it. */
export interface TenantWallWorkAuditSceneV1 {
 context:TenantContextV1|undefined;activeLevelId:string;levels:readonly Level[];walls:readonly Wall[];
}
type WallPhase=Wall['phase']|'unknown';
type WallReferenceContact={referenceId:string;source:SourceState;relation:PairRelation;distanceMm:number;overlapMm2:number|null};
type WallFixedContact=WallReferenceContact&{owner:'landlord';vertical:'overlap'|'touching'|'separated'|'unknown'|'not-applicable';overlapFlMm:number|null;bottomFlMm:number|null;topFlMm:number|null};
export interface TenantWallWorkAuditRowV1 {
 wallId:string;name:string;phase:WallPhase;locked:boolean|null;owner:'unrecorded';
 workScope:'existing-reference'|'proposed-work'|'unknown';
 state:'envelope-intersection-reference'|'review-required'|'no-envelope-intersection-reference';
 footprintM:Point[]|null;sourceGeometry:{start:Point;end:Point;thicknessMm:number;lengthMm:number;bottomFlMm:number;topFlMm:number}|null;
 lease:null|{relation:PlanRelation;contact:boolean;outsideAreaMm2:number|null;source:SourceState;edges:{edgeId:string;role:TenantContextV1['edges'][number]['role'];owner:TenantContextV1['edges'][number]['owner'];source:SourceState;contact:boolean;distanceMm:number}[]};
 common:WallReferenceContact[];fixed:WallFixedContact[];
 intersections:{kind:'lease-outside'|'common-envelope-overlap'|'fixed-envelope-overlap';referenceId:string}[];
 reviewReasons:string[];
 coordination:'not-assessed';approval:'not-assessed';
}
export type TenantWallWorkAuditV1 =
 | {state:'not-applicable';reason:'standalone'|'different-level';rows:[]}
 | {state:'hold';reason:'invalid-context'|'invalid-level'|'complexity-limit';rows:[]}
 | {state:'reference-only';contextId:string;levelId:string;scope:'authored-wall-work-envelopes-only';rows:TenantWallWorkAuditRowV1[];otherLevelWallIds:string[];heightLimitsAssessed:false;openingsSubtracted:false;approval:'not-assessed'};
const wallPhase=(w:Wall):WallPhase=>w.phase==='existing'||w.phase==='new'||w.phase==='demolish'?w.phase:'unknown';
function wallSourceEnvelope(w:Wall){
 if(!w.start||!w.end||!finitePt(w.start)||!finitePt(w.end)||![w.start.x,w.start.y,w.end.x,w.end.y].every(n=>Math.abs(n)<=1000)
 ||!Number.isFinite(w.thickness)||w.thickness<.03||w.thickness>2||!Number.isFinite(w.height)||w.height<.001||w.height>100||!Number.isFinite(w.baseOffset)||Math.abs(w.baseOffset)>100)return null;
 const u=sub(w.end,w.start),length=len(u);if(length<.001)return null;
 const n={x:-u.y/length*w.thickness/2,y:u.x/length*w.thickness/2};
 const footprintM=[{x:w.start.x+n.x,y:w.start.y+n.y},{x:w.end.x+n.x,y:w.end.y+n.y},{x:w.end.x-n.x,y:w.end.y-n.y},{x:w.start.x-n.x,y:w.start.y-n.y}];
 if(!footprintM.every(finitePt))return null;
 return {footprintM,sourceGeometry:{start:{...w.start},end:{...w.end},thicknessMm:w.thickness*1000,lengthMm:length*1000,bottomFlMm:w.baseOffset*1000,topFlMm:(w.baseOffset+w.height)*1000}};
}
export function inspectTenantWallWorkAgainstReferences(scene:TenantWallWorkAuditSceneV1):TenantWallWorkAuditV1{
 if(scene.context===undefined)return {state:'not-applicable',reason:'standalone',rows:[]};
 const context=sanitizeTenantContextV1(scene.context,new Set(scene.levels.map(l=>l.id)));
 if(!context)return {state:'hold',reason:'invalid-context',rows:[]};
 const active=scene.levels.filter(l=>l.id===scene.activeLevelId),levels=scene.levels.filter(l=>l.id===context.levelId);
 if(active.length!==1||levels.length!==1||![active[0],levels[0]].every(l=>Number.isFinite(l.height)&&l.height>0&&Number.isFinite(l.elevation)))return {state:'hold',reason:'invalid-level',rows:[]};
 if(scene.activeLevelId!==context.levelId)return {state:'not-applicable',reason:'different-level',rows:[]};
 const level=levels[0],walls=scene.walls.filter(w=>w.levelId===context.levelId),edgeTotal=context.vertices.length+[...context.commonAreas,...context.fixedReferences].reduce((n,a)=>n+a.polygon.length,0);
 if(scene.walls.length>4096||walls.length>512||walls.length*edgeTotal*4>250000)return {state:'hold',reason:'complexity-limit',rows:[]};
 const ring=context.vertices.map(({x,y})=>({x,y})),counts=new Map<string,number>();for(const w of scene.walls)counts.set(w.id,(counts.get(w.id)??0)+1);
 const rows=walls.map((w):TenantWallWorkAuditRowV1=>{
  const phase=wallPhase(w),workScope:TenantWallWorkAuditRowV1['workScope']=phase==='existing'?'existing-reference':phase==='unknown'?'unknown':'proposed-work',locked=typeof w.locked==='boolean'?w.locked:null;
  const base={wallId:w.id,name:w.name,phase,locked,owner:'unrecorded' as const,workScope,coordination:'not-assessed' as const,approval:'not-assessed' as const};
  const evidenceReasons:string[]=[];
  if(phase==='unknown')evidenceReasons.push('wall-phase-unknown');
  if(locked===null)evidenceReasons.push('wall-lock-unknown');
  if(context.evidence.state==='unknown')evidenceReasons.push('lease-evidence-unknown');
  const geom=wallSourceEnvelope(w);
  if(!w.id||counts.get(w.id)!==1||!geom||phase==='unknown')return {...base,state:'review-required',footprintM:null,sourceGeometry:null,lease:null,common:[],fixed:[],intersections:[],reviewReasons:[...evidenceReasons,...(!w.id||counts.get(w.id)!==1?['invalid-or-duplicate-wall-id']:[]),...(!geom?['invalid-authored-wall-envelope']:[])]};
  const {footprintM,sourceGeometry}=geom,fl=sourceGeometry,t=pairTopology(footprintM,ring);
  const relation:PlanRelation=!t.aOutside?(t.contact?'touching':'inside'):t.positive?'crossing':'outside';
  const overlap=overlapMeasure(footprintM,ring,t.positive);
  const outsideAreaMm2=relation==='inside'||relation==='touching'?0:overlap===null?null:Math.max(0,Math.abs(signedArea(footprintM))*1e6-overlap);
  const intersections:TenantWallWorkAuditRowV1['intersections']=[],reviewReasons=[...evidenceReasons];
  if(relation==='crossing'||relation==='outside')intersections.push({kind:'lease-outside',referenceId:context.id});
  if(outsideAreaMm2===null)reviewReasons.push('lease-area-unresolved');
  if(fl.bottomFlMm<0||fl.topFlMm>level.height*1000+EPS_MM)reviewReasons.push('wall-fl-outside-storey-reference');
  const boundary=context.edges.map((e,i)=>{
   const a=ring[i],b=ring[(i+1)%ring.length],d=Math.min(...edges(footprintM).map(([u,v])=>segmentDistance(a,b,u,v))),contact=d<=EPS;
   if(e.owner==='unknown')reviewReasons.push('boundary-owner-unknown:'+e.id);
   if(e.role==='unknown')reviewReasons.push('boundary-role-unknown:'+e.id);
   if(e.evidence.state==='unknown')reviewReasons.push('boundary-evidence-unknown:'+e.id);
   if(contact)reviewReasons.push('boundary-envelope-contact:'+e.id);
   return {edgeId:e.id,role:e.role,owner:e.owner,source:e.evidence.state,contact,distanceMm:contact?0:d*1000};
  });
  const common=context.commonAreas.map(a=>{
   const r=refPair(footprintM,a.polygon);
   if(r.relation==='overlap')intersections.push({kind:'common-envelope-overlap',referenceId:a.id});
   if(r.relation==='touching')reviewReasons.push('common-envelope-contact:'+a.id);
   if(a.evidence.state==='unknown')reviewReasons.push('common-evidence-unknown:'+a.id);
   if(r.overlapMm2===null)reviewReasons.push('common-area-unresolved:'+a.id);
   return {referenceId:a.id,source:a.evidence.state,...r};
  });
  const fixed=context.fixedReferences.map((a):WallFixedContact=>{
   const r=refPair(footprintM,a.polygon),bottomFlMm=a.bottomFlM===null?null:a.bottomFlM*1000,topFlMm=a.topFlM===null?null:a.topFlM*1000;
   let vertical:WallFixedContact['vertical']='not-applicable',overlapFlMm:number|null=null;
   if(r.relation!=='separated'){
    if(bottomFlMm===null||topFlMm===null){vertical='unknown';reviewReasons.push('fixed-fl-unknown:'+a.id);}
    else{
     const over=Math.min(fl.topFlMm,topFlMm)-Math.max(fl.bottomFlMm,bottomFlMm);
     vertical=over>EPS_MM?'overlap':over>=-EPS_MM?'touching':'separated';overlapFlMm=vertical==='overlap'?over:0;
     if(r.relation==='overlap'&&vertical==='overlap')intersections.push({kind:'fixed-envelope-overlap',referenceId:a.id});
     else if((r.relation==='touching'&&vertical!=='separated')||vertical==='touching')reviewReasons.push('fixed-envelope-contact:'+a.id);
    }
   }
   if(a.evidence.state==='unknown')reviewReasons.push('fixed-evidence-unknown:'+a.id);
   if(r.overlapMm2===null)reviewReasons.push('fixed-area-unresolved:'+a.id);
   return {referenceId:a.id,owner:a.owner,source:a.evidence.state,...r,vertical,overlapFlMm,bottomFlMm,topFlMm};
  });
  return {...base,state:intersections.length?'envelope-intersection-reference':reviewReasons.length?'review-required':'no-envelope-intersection-reference',footprintM,sourceGeometry,lease:{relation,contact:t.contact,outsideAreaMm2,source:context.evidence.state,edges:boundary},common,fixed,intersections,reviewReasons};
 });
 return {state:'reference-only',contextId:context.id,levelId:context.levelId,scope:'authored-wall-work-envelopes-only',rows,otherLevelWallIds:scene.walls.filter(w=>w.levelId!==context.levelId).map(w=>w.id),heightLimitsAssessed:false,openingsSubtracted:false,approval:'not-assessed'};
}
