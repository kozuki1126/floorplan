import { describe, expect, it } from 'vitest';
import type { Ceiling, Fixture, Level } from '../types';
import { makeCeilingMountHostSnapshot, metresToExactDeciMm, parseCeilingMountV1, resolveCeilingMountV1, type CeilingMountAuthorityV1, type CeilingMountBodyV1, type CeilingMountRangeV1, type CeilingMountV1 } from './ceilingMountReferenceV1';

const fixture:Fixture={id:'synthetic-body',name:'Fixture geometry reference ONLY',kind:'custom',levelId:'ground',assetPresetId:'private-body',placementMode:'ceiling',x:3.922,y:6.866,width:1.156,depth:.268,height:.061,rotation:0,color:'#888888',phase:'new',locked:false};
const ceiling:Ceiling={id:'host',name:'Authored ceiling',levelId:'ground',x:0,y:0,width:9,depth:11.5,elevation:2.74,thickness:.06,locked:false};
const level:Level={id:'ground',name:'Ground',elevation:0,height:2.8,locked:false};
const stock:CeilingMountBodyV1={widthDmm:11560,depthDmm:2680,heightDmm:610,assetPresetId:'private-body',assetVersion:'test-only-v1'};
const known:CeilingMountRangeV1={kind:'catalog-reference',minDropDmm:4000,maxDropDmm:10000,sourceKey:'synthetic-test-datum'};
const unknown:CeilingMountRangeV1={kind:'unknown'};
const auth:CeilingMountAuthorityV1={supportsExplicitCeilingMount:true,body:stock,sourceRange:known};
function base():CeilingMountV1 {
 const host=makeCeilingMountHostSnapshot(ceiling);if(!host)throw Error('fixture test snapshot');
 return {schemaVersion:1,host,basis:{kind:'ceiling-to-body-bottom',dropDmm:5000},body:stock,sourceRange:known,state:'authored-geometric-reference'};
}
function run(value:unknown,f=fixture,ls:readonly Level[]=[level],cs:readonly Ceiling[]=[ceiling],a:readonly CeilingMountAuthorityV1[]=[auth]){
 return resolveCeilingMountV1(value,f,ls,cs,a);
}
function review(value:unknown,issue:string,f=fixture,ls:readonly Level[]=[level],cs:readonly Ceiling[]=[ceiling],a:readonly CeilingMountAuthorityV1[]=[auth]){
 expect(run(value,f,ls,cs,a)).toMatchObject({status:'needs-review',fl:null,issue,storedReference:value});
}
describe('PRIVATE ceiling mount descriptor phase0; no runtime integration or SKU admission',()=>{
 it('absent bypasses every source geometry check, without a fallback numeric position',()=>{
  expect(run(undefined,{...fixture,width:NaN,placementMode:'floor'},[],[],[])).toEqual({status:'legacy',fl:null});
  expect(parseCeilingMountV1(undefined)).toEqual({status:'legacy'});
 });
 it('exact body/drop/bottom and separate local FL, original unchanged',()=>{
  const ref=base();const b=JSON.stringify([ref,fixture,level,ceiling,auth]);
  const r=run(ref);expect(r).toMatchObject({status:'valid-geometric-reference',fl:{bottomDmm:22400,topDmm:23010,dropDmm:5000},levelFloorDmm:0,sourceRangeStatus:'known-in-range',installation:'unverified'});
  expect(JSON.stringify([ref,fixture,level,ceiling,auth])).toBe(b);
  expect(run({...ref,basis:{kind:'bottom-fl',bottomDmm:22400}})).toMatchObject({status:'valid-geometric-reference',fl:{bottomDmm:22400,topDmm:23010,dropDmm:5000}});
 });
 it('level offset is separate and local authored FL never includes it twice',()=>{
  const r=run(base(),fixture,[{...level,elevation:3.2}]);expect(r.status).toBe('valid-geometric-reference');
  if(r.status==='valid-geometric-reference'){expect(r.fl.bottomDmm).toBe(22400);expect(r.levelFloorDmm+r.fl.bottomDmm).toBe(54400);}
 });
 it('exact deci-mm parser rejects genuine finer precision and nonfinite input',()=>{
  expect(metresToExactDeciMm(1.156,0,600000)).toBe(11560);
  expect(metresToExactDeciMm(.061,0,600000)).toBe(610);
  expect(metresToExactDeciMm(2.2401,0,300000)).toBe(22401);
  for(const v of [2.24005,NaN,Infinity,'2.24',-1])expect(metresToExactDeciMm(v,0,300000)).toBeNull();
 });
 it('known range inclusive boundaries and no out-of-range clamp',()=>{
  for(const dropDmm of [4000,10000])expect(run({...base(),basis:{kind:'ceiling-to-body-bottom',dropDmm}}).status).toBe('valid-geometric-reference');
  for(const dropDmm of [3999,10001])review({...base(),basis:{kind:'ceiling-to-body-bottom',dropDmm}},'drop-outside-source-range');
 });
 it('unknown range remains explicitly unknown; cannot override trusted registry range',()=>{
  const r={...base(),sourceRange:unknown};expect(run(r,fixture,[level],[ceiling],[{...auth,sourceRange:unknown}])).toMatchObject({status:'valid-geometric-reference',sourceRangeStatus:'unknown',installation:'unverified'});
  review(r,'source-range-mismatch');
  review(base(),'source-range-mismatch',fixture,[level],[ceiling],[{...auth,sourceRange:unknown}]);
 });
 it('invalid/malformed source-shaped records are not legacy, no clamp or field dropping',()=>{
  const r=base();
  for(const q of [null,{}, {...r,schemaVersion:2},{...r,extra:true},{...r,basis:{kind:'bottom-fl',bottomDmm:22400,dropDmm:5000}},{...r,basis:{kind:'ceiling-to-body-bottom',dropDmm:5000.1}},{...r,basis:{kind:'ceiling-to-body-bottom',dropDmm:0}},{...r,basis:{kind:'bottom-fl',bottomDmm:NaN}},{...r,body:{...r.body,widthDmm:1e99}},{...r,sourceRange:{kind:'catalog-reference',minDropDmm:10000,maxDropDmm:4000,sourceKey:'x'}},{...r,sourceRange:{kind:'unknown',sourceKey:'fake'}},{...r,host:{...r.host,footprintKey:'[[0,0],[1,1],[0,1],[1,0]]'}}]) {
   expect(parseCeilingMountV1(q)).toEqual({status:'malformed'});expect(run(q)).toEqual({status:'malformed',fl:null,issue:'malformed-descriptor'});
  }
 });
 it('serialized descriptor canonical roundtrip without normalizing away intent',()=>{
  const r=base();expect(parseCeilingMountV1(JSON.parse(JSON.stringify(r)))).toEqual({status:'parsed',reference:r});
 });
 it('registry absence, duplicates, source/version/body identity cannot self-certify',()=>{
  review(base(),'asset-authority-missing',fixture,[level],[ceiling],[]);
  review(base(),'asset-authority-missing',fixture,[level],[ceiling],[auth,auth]);
  review(base(),'asset-authority-missing',fixture,[level],[ceiling],[{...auth,body:{...stock,assetVersion:'other'}}]);
  review(base(),'asset-body-mismatch',fixture,[level],[ceiling],[{...auth,body:{...stock,heightDmm:620}}]);
  review(base(),'asset-body-mismatch',{...fixture,assetPresetId:'other'});
  review(base(),'asset-body-mismatch',{...fixture,height:.5});
  review(base(),'fixture-body-invalid',{...fixture,height:undefined});
  review(base(),'fixture-body-invalid',{...fixture,width:1.15605});
  review(base(),'source-range-mismatch',fixture,[level],[ceiling],[{...auth,sourceRange:{...known,sourceKey:'wrong-test-source'}}]);
 });
 it('placement conflicting modes/host/support and demolition fail closed',()=>{
  for(const f of [{...fixture,placementMode:'floor' as const},{...fixture,placementMode:undefined},{...fixture,phase:'demolish' as const},{...fixture,supportFixtureId:''},{...fixture,hostWallId:'wall'},{...fixture,hostWallSide:1 as const},{...fixture,wallMountBaseElevation:2.24}])review(base(),'fixture-mode-conflict',f);
 });
 it('missing/duplicate/different level host and level fail closed without inferred nearest',()=>{
  review(base(),'host-missing-or-ambiguous',fixture,[level],[]);
  review(base(),'host-missing-or-ambiguous',fixture,[level],[ceiling,ceiling]);
  review(base(),'host-missing-or-ambiguous',fixture,[level],[{...ceiling,levelId:'upper'}]);
  review(base(),'level-missing-or-invalid',fixture,[],[ceiling]);
  review(base(),'level-missing-or-invalid',fixture,[level,level],[ceiling]);
  review(base(),'level-missing-or-invalid',{...fixture,levelId:'upper'},[{...level,id:'upper'}],[ceiling]);
 });
 it('host edits invalidate authored snapshot, no auto rebase; preserve stale datum',()=>{
  const r=base();
  for(const c of [{...ceiling,elevation:2.75},{...ceiling,thickness:.061},{...ceiling,x:.1}])review(r,'host-snapshot-stale',fixture,[level],[c]);
  review(r,'host-invalid',fixture,[{...level,height:2.7}],[ceiling]);
  review(r,'host-invalid',fixture,[level],[{...ceiling,elevation:2.74005}]);
  review(r,'host-invalid',fixture,[level],[{...ceiling,polygon:[{x:0,y:0},{x:9,y:11.5},{x:0,y:11.5},{x:9,y:0}]}]);
 });
 it('exact rect/polygon canonical winding/start identity, invalid/backtracking/non-grid polygons rejected',()=>{
  const a=makeCeilingMountHostSnapshot(ceiling);
  const polygon=[{x:0,y:0},{x:9,y:0},{x:9,y:11.5},{x:0,y:11.5}];
  expect(makeCeilingMountHostSnapshot({...ceiling,polygon:[...polygon.slice(2),...polygon.slice(0,2)].reverse()})).toEqual(a);
  expect(makeCeilingMountHostSnapshot({...ceiling,polygon:[{x:0,y:0},{x:9,y:0},{x:4,y:0},{x:9,y:11.5},{x:0,y:11.5}]})).toBeNull();
  expect(makeCeilingMountHostSnapshot({...ceiling,polygon:[{x:0,y:0},{x:9,y:0},{x:9,y:11.50005},{x:0,y:11.5}]})).toBeNull();
 });
 it('rotated footprint contained, outside or concave notch rejected',()=>{
  expect(run(base(),{...fixture,rotation:37.5}).status).toBe('valid-geometric-reference');
  review(base(),'body-outside-host',{...fixture,x:-.1});
  const c={...ceiling,polygon:[{x:0,y:0},{x:9,y:0},{x:9,y:11.5},{x:6,y:11.5},{x:6,y:6},{x:4,y:6},{x:4,y:11.5},{x:0,y:11.5}]};const h=makeCeilingMountHostSnapshot(c);expect(h).not.toBeNull();
  if(h)review({...base(),host:h},'body-outside-host',fixture,[level],[c]);
 });
 it('other overlapping ceiling explicit conflict and nonoverlap allowed; invalid same-level source conservative HOLD',()=>{
  review(base(),'other-ceiling-overlap',fixture,[level],[ceiling,{...ceiling,id:'other'}]);
  review(base(),'other-ceiling-invalid',fixture,[level],[ceiling,{...ceiling,id:'other',elevation:NaN}]);
  expect(run(base(),fixture,[level],[ceiling,{...ceiling,id:'other',x:20}]).status).toBe('valid-geometric-reference');
  expect(run(base(),fixture,[level],[ceiling,{...ceiling,id:'other',levelId:'upper'}]).status).toBe('valid-geometric-reference');
 });
 it('body above host, below floor, bottom inside body, special range not mechanical approval',()=>{
  for(const basis of [{kind:'ceiling-to-body-bottom' as const,dropDmm:500},{kind:'ceiling-to-body-bottom' as const,dropDmm:30000},{kind:'bottom-fl' as const,bottomDmm:27400}])review({...base(),basis},'vertical-outside-host');
  const ref={...base(),basis:{kind:'ceiling-to-body-bottom' as const,dropDmm:610},sourceRange:unknown};
  expect(run(ref,fixture,[level],[ceiling],[{...auth,sourceRange:unknown}])).toMatchObject({status:'valid-geometric-reference',fl:{bottomDmm:26790,topDmm:27400,dropDmm:610},installation:'unverified'});
 });
});
