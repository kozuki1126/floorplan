import {describe,it,expect}from 'vitest';
import {compareNordenBirchBodyAnchoredPoses,NORDEN_BIRCH_REFERENCE_SKU,NORDEN_BIRCH_BODY_ANCHOR_SCOPE,type NordenBirchAnchorPlanningInput,type NordenReferenceBoundsMm}from './nordenBirchBodyAnchorReference';
const obs=(id:string,bounds:NordenReferenceBoundsMm)=>({id,scope:'synthetic-assumption-only' as const,bounds});
const base:NordenBirchAnchorPlanningInput={
 sku:NORDEN_BIRCH_REFERENCE_SKU,scope:'synthetic-reference-only',
 bodyReferenceMm:{x:0,y:0},quarterTurnCCW:0,exteriorCenterReferencePose:'right-open',
 obstacles:[obs('right', {minX:400,minY:-100,maxX:550,maxY:100})],
};
function get(input:NordenBirchAnchorPlanningInput=base){
 const result=compareNordenBirchBodyAnchoredPoses(input);if(!result.ok)throw Error(result.reason);return result.manifest;
}
describe('NORDEN birch stable reference body anchor / nominal pose bounds only',()=>{
 it('official external widths, distinct arithmetic envelope, no new raw availability or position writes',()=>{
  const before=JSON.stringify(base),m=get(),rows=m.rows;
  expect(m.scope).toBe(NORDEN_BIRCH_BODY_ANCHOR_SCOPE);
  expect(rows.map(x=>x.sourceNominalWidthDepthHeightMm)).toEqual([[260,800,740],[890,800,740],[890,800,740],[1520,800,740]]);
  expect(rows.map(x=>x.localBodyRelativeBoundsMm)).toEqual([
   {minX:-130,minY:-400,maxX:130,maxY:400},
   {minX:-760,minY:-400,maxX:130,maxY:400},
   {minX:-130,minY:-400,maxX:760,maxY:400},
   {minX:-760,minY:-400,maxX:760,maxY:400},
  ]);
  expect(rows.map(x=>x.worldExteriorCenterMm)).toEqual([{x:0,y:0},{x:-315,y:0},{x:315,y:0},{x:0,y:0}]);
  expect(rows.every(x=>x.worldBodyReferenceMm.x===0&&x.worldBodyReferenceMm.y===0)).toBe(true);
  expect(rows.map(x=>x.rawReference!==null)).toEqual([false,false,true,false]);
  expect(rows[2]?.rawReference).toMatchObject({state:'raw-static-reference-only-not-registered',localBodyReferenceFromRawExteriorCenterMm:{x:-315,y:0},worldRawExteriorCenterMm:{x:315,y:0},nearSha256:'2c04509039c776df1d9720a2ad638427ccf020f3a9325712ecf5189cd6b43423',normalPlacementEligible:false,motion:false});
  expect(m).toMatchObject({rawModelRegistration:false,geometryWrites:0,documentWrites:0,normalPlacementWrites:0,ordinaryExportChanges:0});
  expect(m.unverified).toContain('actualCollision');expect(m.unverified).toContain('walkingClearance');expect(m.unverified).toContain('foldingKinematics');expect(JSON.stringify(base)).toBe(before);
 });
 it('synthetic X+400..550 obstacle differs for left/right, Y overlap explicit',()=>{
  const rows=get().rows;expect(rows.map(r=>r.syntheticObstacleRelations[0])).toEqual([
   {obstacleId:'right',kind:'separated-nominal-envelopes',overlapWidthMm:0,overlapDepthMm:200,overlapAreaMm2:0},
   {obstacleId:'right',kind:'separated-nominal-envelopes',overlapWidthMm:0,overlapDepthMm:200,overlapAreaMm2:0},
   {obstacleId:'right',kind:'positive-nominal-envelope-overlap',overlapWidthMm:150,overlapDepthMm:200,overlapAreaMm2:30000},
   {obstacleId:'right',kind:'positive-nominal-envelope-overlap',overlapWidthMm:150,overlapDepthMm:200,overlapAreaMm2:30000},
  ]);
  const yOutside=get({...base,obstacles:[obs('outside',{minX:400,minY:400.1,maxX:550,maxY:500})]});
  expect(yOutside.rows.every(r=>r.syntheticObstacleRelations[0]?.kind==='separated-nominal-envelopes')).toBe(true);
 });
 it('same exterior center would displace body: right→folded315, left630, both315; no change made',()=>{
  expect(get().rows.map(x=>x.hypotheticalBodyShiftIfReferenceExteriorCenterHeldMm)).toEqual([{x:315,y:0},{x:630,y:0},{x:0,y:0},{x:315,y:0}]);
  expect(get({...base,exteriorCenterReferencePose:'left-open'}).rows.map(x=>x.hypotheticalBodyShiftIfReferenceExteriorCenterHeldMm)).toEqual([{x:-315,y:0},{x:0,y:0},{x:-630,y:0},{x:-315,y:0}]);
  expect(get({...base,exteriorCenterReferencePose:null}).rows.every(x=>x.hypotheticalBodyIfReferenceExteriorCenterHeldMm===null&&x.hypotheticalBodyShiftIfReferenceExteriorCenterHeldMm===null)).toBe(true);
 });
 it('exact 0.1mm nonzero body reference and CCW90 rotates source extension to +Y',()=>{
  const r=get({...base,bodyReferenceMm:{x:123.4,y:-56.7},quarterTurnCCW:90,obstacles:[obs('top',{minX:23.4,minY:343.3,maxX:223.4,maxY:493.3})]});
  const row=r.rows[2]!;
  expect(row.worldNominalBoundsMm).toEqual({minX:-276.6,minY:-186.7,maxX:523.4,maxY:703.3});
  expect(row.worldExteriorCenterMm).toEqual({x:123.4,y:258.3});expect(row.worldExteriorOffsetFromBodyMm).toEqual({x:0,y:315});
  expect(row.rawReference?.worldRawExteriorCenterMm).toEqual({x:123.4,y:258.3});
  expect(r.rows.map(x=>x.syntheticObstacleRelations[0]?.kind)).toEqual(['separated-nominal-envelopes','separated-nominal-envelopes','positive-nominal-envelope-overlap','positive-nominal-envelope-overlap']);
  expect(r.rows[1]?.hypotheticalBodyShiftIfReferenceExteriorCenterHeldMm).toEqual({x:0,y:630});
 });
 it.each([180,270]as const)('orthogonal orientation %s exact and local pose unchanged',q=>{
  const m=get({...base,quarterTurnCCW:q,obstacles:[]});const rr=m.rows[2]!;
  expect(rr.localBodyRelativeBoundsMm).toEqual({minX:-130,minY:-400,maxX:760,maxY:400});
  expect(rr.worldExteriorCenterMm).toEqual(q===180?{x:-315,y:0}:{x:0,y:-315});
  expect(rr.worldNominalBoundsMm).toEqual(q===180?{minX:-760,minY:-400,maxX:130,maxY:400}:{minX:-400,minY:-760,maxX:400,maxY:130});
  expect(rr.worldBodyReferenceMm).toEqual({x:0,y:0});
 });
 it('exact touch vs one 0.1-mm tick overlap/separation, not a clearance conclusion',()=>{
  const m=get({...base,obstacles:[obs('touch',{minX:760,minY:0,maxX:761,maxY:1}),obs('thin',{minX:759.9,minY:0,maxX:761,maxY:.1}),obs('gap',{minX:760.1,minY:0,maxX:761,maxY:1})]});
  expect(m.rows[2]?.syntheticObstacleRelations).toEqual([
   {obstacleId:'touch',kind:'touching-nominal-envelopes',overlapWidthMm:0,overlapDepthMm:1,overlapAreaMm2:0},
   {obstacleId:'thin',kind:'positive-nominal-envelope-overlap',overlapWidthMm:.1,overlapDepthMm:.1,overlapAreaMm2:.01},
   {obstacleId:'gap',kind:'separated-nominal-envelopes',overlapWidthMm:0,overlapDepthMm:1,overlapAreaMm2:0},
  ]);
 });
 it.each([
  {sku:'704.223.94'},
  {scope:'project-placement'},
  {bodyReferenceMm:{x:Infinity,y:0}},
  {bodyReferenceMm:{x:.01,y:0}},
  {bodyReferenceMm:{x:1000000.1,y:0}},
  {quarterTurnCCW:45},
  {exteriorCenterReferencePose:'moving'},
  {obstacles:[obs('dup',{minX:1,minY:0,maxX:2,maxY:1}),obs('dup',{minX:2,minY:0,maxX:3,maxY:1})]},
  {obstacles:[obs('empty',{minX:1,minY:0,maxX:1,maxY:1})]},
  {obstacles:[obs('bad-grid',{minX:.01,minY:0,maxX:1,maxY:1})]},
  {obstacles:[{...obs('real',{minX:1,minY:0,maxX:2,maxY:1}),scope:'actual-application-obstacle'}]},
 ])('rejects mismatched source or noncanonical assumption %o',patch=>expect(compareNordenBirchBodyAnchoredPoses({...base,...patch}as NordenBirchAnchorPlanningInput).ok).toBe(false));
 it('zero obstacles explicit, all readonly reference rows, no implicit placement',()=>{
  const m=get({...base,obstacles:[]});expect(m.rows.every(x=>x.syntheticObstacleRelations.length===0)).toBe(true);expect(Object.isFrozen(m)).toBe(true);expect(Object.isFrozen(m.rows)).toBe(true);expect(m.rows.every(x=>Object.isFrozen(x)&&Object.isFrozen(x.worldNominalBoundsMm))).toBe(true);
 });
});
