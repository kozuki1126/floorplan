/** NORDEN 804.238.83 nominal pose envelope + stable reference body datum.
 * PURE SYNTHETIC PLANNING. Does not accept StoreProject/Fixture, create a
 * placement, mutate existing WHITE SKU, mirror native geometry, or imply fit.
 * All poses are source nominal width arithmetic; only right-open raw model
 * exists as unregistered static reference. Left/right symmetry is an envelope
 * hypothesis, not a measured operation or physical collision/clearance check.
 */
export const NORDEN_BIRCH_REFERENCE_SKU='804.238.83' as const;
export const NORDEN_BIRCH_BODY_ANCHOR_SCOPE='nominal-body-anchor-synthetic-pose-envelope-only' as const;
export const NORDEN_BIRCH_POSE_SOURCE=Object.freeze({
 product:'https://www.ikea.com/jp/ja/p/norden-gateleg-table-birch-80423883/',
 assembly:'https://www.ikea.com/jp/ja/assembly_instructions/norden-gateleg-table-birch__AA-2580705-1-2.pdf',
 assemblySha256:'96a038a898d8ac52e7f1df1777f96fdf166054987811cbfe2217db4b99dd4138',
 sourcePassportGit:'2215512f92eb6d9492322079be3f9219c5bffbbb',
 staticRawProofGit:'1d18822d982493a4884d8c51232d49d002478d57',
 staticNearSha256:'2c04509039c776df1d9720a2ad638427ccf020f3a9325712ecf5189cd6b43423',
 staticMidSha256:'5863a871987a4f511dc26d5a03ec0af16c1ed1115accf71ae8291bd9053c2ecf',
 staticFarSha256:'a61a017ec0239720ef0fafc8ac7ea8b0c14ca793eabf18f9a0a8b5bb7153ff5e',
 provenance:'Manufacturer W260/890/1520 × D800 × H740. Side-specific one-leaf bounds are nominal symmetric arithmetic, not measured individual component dimensions.',
});
export type NordenBirchPose='folded'|'left-open'|'right-open'|'both-open';
export type NordenBirchReferenceQuarterTurn=0|90|180|270;
export type NordenReferencePointMm=Readonly<{x:number;y:number}>;
export type NordenReferenceBoundsMm=Readonly<{minX:number;minY:number;maxX:number;maxY:number}>;
export type NordenSyntheticObstacleMm=Readonly<{id:string;scope:'synthetic-assumption-only';bounds:NordenReferenceBoundsMm}>;
export type NordenBirchAnchorPlanningInput=Readonly<{
 sku:typeof NORDEN_BIRCH_REFERENCE_SKU;scope:'synthetic-reference-only';
 /** Nominal folded-footprint midpoint, not the physical center of support. */
 bodyReferenceMm:NordenReferencePointMm;
 /** Independent plane convention: positive CCW from +X. NOT app rotation. */
 quarterTurnCCW:NordenBirchReferenceQuarterTurn;
 obstacles:readonly NordenSyntheticObstacleMm[];
 /** Explicit comparable old exterior-center datum; no implicit pose changes. */
 exteriorCenterReferencePose:NordenBirchPose|null;
}>;
const ORDER=Object.freeze(['folded','left-open','right-open','both-open']as const);
const NOMINAL=Object.freeze({
 folded:Object.freeze({minX:-130,maxX:130,centerX:0,width:260}),
 'left-open':Object.freeze({minX:-760,maxX:130,centerX:-315,width:890}),
 'right-open':Object.freeze({minX:-130,maxX:760,centerX:315,width:890}),
 'both-open':Object.freeze({minX:-760,maxX:760,centerX:0,width:1520}),
});
type T=readonly [number,number];
type B=readonly [number,number,number,number];
const CLAMP_MM=1_000_000;
const tick=(x:number)=>Number.isFinite(x)&&Math.abs(x)<=CLAMP_MM&&Math.abs(x*10-Math.round(x*10))<1e-6?Math.round(x*10):null;
function point(p:NordenReferencePointMm):T|null{
 if(!p)return null;const x=tick(p.x),y=tick(p.y);return x===null||y===null?null:[x,y];
}
function bound(b:NordenReferenceBoundsMm):B|null{
 if(!b)return null;const x=tick(b.minX),y=tick(b.minY),X=tick(b.maxX),Y=tick(b.maxY);
 return x===null||y===null||X===null||Y===null||x>=X||y>=Y?null:[x,y,X,Y];
}
function rotate(p:T,q:NordenBirchReferenceQuarterTurn):T{
 const [x,y]=p;switch(q){case 0:return [x,y];case 90:return [-y,x];case 180:return [-x,-y];case 270:return [y,-x];}
}
const add=(a:T,b:T):T=>[a[0]+b[0],a[1]+b[1]];
const subtract=(a:T,b:T):T=>[a[0]-b[0],a[1]-b[1]];
const mm=(n:number)=>n===0?0:n/10; // canonicalize negative zero from exact quarter turn
const pmm=(p:T):NordenReferencePointMm=>Object.freeze({x:mm(p[0]),y:mm(p[1])});
const bmm=(b:B):NordenReferenceBoundsMm=>Object.freeze({minX:mm(b[0]),minY:mm(b[1]),maxX:mm(b[2]),maxY:mm(b[3])});
const corners=(x0:number,x1:number):readonly T[]=>[[x0*10,-4000],[x1*10,-4000],[x1*10,4000],[x0*10,4000]];
function bounds(ps:readonly T[]):B{
 return [Math.min(...ps.map(p=>p[0])),Math.min(...ps.map(p=>p[1])),Math.max(...ps.map(p=>p[0])),Math.max(...ps.map(p=>p[1]))];
}
function relation(a:B,b:B){
 const x=Math.min(a[2],b[2])-Math.max(a[0],b[0]),y=Math.min(a[3],b[3])-Math.max(a[1],b[1]);
 const kind=x<0||y<0?'separated-nominal-envelopes':x===0||y===0?'touching-nominal-envelopes':'positive-nominal-envelope-overlap';
 // ticks unit .1mm; area exact 0.01mm², no arbitrary epsilon.
 return Object.freeze({kind,overlapWidthMm:Math.max(0,x)/10,overlapDepthMm:Math.max(0,y)/10,overlapAreaMm2:kind==='positive-nominal-envelope-overlap'?x*y/100:0});
}
/** Conservative, explicit, no auto-pose or project writes. Fail closed on stale
 * SKU/scope, non-grid coordinates, arbitrary angle, duplicate/unbounded obstacle.
 * This helper deliberately cannot answer collision, walking or access clearance.
 */
export function compareNordenBirchBodyAnchoredPoses(input:NordenBirchAnchorPlanningInput){
 const hold=(reason:string)=>({ok:false as const,status:'hold' as const,reason});
 if(!input||input.sku!==NORDEN_BIRCH_REFERENCE_SKU||input.scope!=='synthetic-reference-only')return hold('norden-birch-source-scope-hold');
 if(![0,90,180,270].includes(input.quarterTurnCCW)||input.exteriorCenterReferencePose!==null&&!ORDER.includes(input.exteriorCenterReferencePose))return hold('norden-birch-orientation-reference-hold');
 const anchor=point(input.bodyReferenceMm);if(!anchor)return hold('norden-birch-grid-hold');
 if(!Array.isArray(input.obstacles)||input.obstacles.length>64)return hold('norden-birch-obstacle-scope-hold');
 const ids=new Set<string>(),obstacles:{id:string;bounds:B}[]=[];
 for(const o of input.obstacles){
  if(!o||typeof o.id!=='string'||!o.id.trim()||o.id.length>100||ids.has(o.id)||o.scope!=='synthetic-assumption-only')return hold('norden-birch-obstacle-source-hold');
  const b=bound(o.bounds);if(!b)return hold('norden-birch-obstacle-geometry-hold');ids.add(o.id);obstacles.push({id:o.id,bounds:b});
 }
 const q=input.quarterTurnCCW,ref=input.exteriorCenterReferencePose;
 const refExterior=ref===null?null:add(anchor,rotate([NOMINAL[ref].centerX*10,0],q));
 const rows=ORDER.map(pose=>{
  const n=NOMINAL[pose],offset=rotate([n.centerX*10,0],q),exterior=add(anchor,offset);
  const b=bounds(corners(n.minX,n.maxX).map(p=>add(anchor,rotate(p,q))));
  const bodyIfExteriorFixed=refExterior===null?null:subtract(refExterior,offset);
  const raw=pose==='right-open'?Object.freeze({
   state:'raw-static-reference-only-not-registered' as const,
   assetId:'ikea-norden-80423883-birch-one-leaf-reference',
   localBodyReferenceFromRawExteriorCenterMm:Object.freeze({x:-315,y:0}),
   worldRawExteriorCenterMm:pmm(exterior),
   nearSha256:NORDEN_BIRCH_POSE_SOURCE.staticNearSha256,midSha256:NORDEN_BIRCH_POSE_SOURCE.staticMidSha256,farSha256:NORDEN_BIRCH_POSE_SOURCE.staticFarSha256,
   motion:false as const,normalPlacementEligible:false as const,
  }):null;
  return Object.freeze({
   pose,sourceState:pose==='right-open'?'nominal-envelope-plus-raw-right-static-unregistered':'nominal-envelope-only-no-model',
   sourceNominalWidthDepthHeightMm:Object.freeze([n.width,800,740]as const),
   localBodyRelativeBoundsMm:bmm([n.minX*10,-4000,n.maxX*10,4000]),worldNominalBoundsMm:bmm(b),
   worldBodyReferenceMm:pmm(anchor),worldExteriorCenterMm:pmm(exterior),worldExteriorOffsetFromBodyMm:pmm(offset),
   hypotheticalBodyIfReferenceExteriorCenterHeldMm:bodyIfExteriorFixed===null?null:pmm(bodyIfExteriorFixed),
   hypotheticalBodyShiftIfReferenceExteriorCenterHeldMm:bodyIfExteriorFixed===null?null:pmm(subtract(bodyIfExteriorFixed,anchor)),
   syntheticObstacleRelations:Object.freeze(obstacles.map(o=>Object.freeze({obstacleId:o.id,...relation(b,o.bounds)}))),rawReference:raw,
  });
 });
 return {ok:true as const,status:'reference-ready' as const,manifest:Object.freeze({
  scope:NORDEN_BIRCH_BODY_ANCHOR_SCOPE,sku:NORDEN_BIRCH_REFERENCE_SKU,source:NORDEN_BIRCH_POSE_SOURCE,
  worldBodyReferenceMm:pmm(anchor),quarterTurnCCW:q,exteriorCenterReferencePose:ref,rows:Object.freeze(rows),
  bodyReferenceMeaning:'nominal folded-footprint midpoint; not measured load/stability datum',
  syntheticObstacleScope:'axis-aligned envelope intersection only; no actual fit, movement, clearance or physical collision proof',
  rawModelRegistration:false as const,geometryWrites:0 as const,documentWrites:0 as const,normalPlacementWrites:0 as const,ordinaryExportChanges:0 as const,
  unverified:Object.freeze(['componentDimensions','left/rightMirrorGeometry','foldingKinematics','stability','support','actualCollision','walkingClearance','commercialUse','installation','physicalFinish','JISConformity']as const),
 })};
}
