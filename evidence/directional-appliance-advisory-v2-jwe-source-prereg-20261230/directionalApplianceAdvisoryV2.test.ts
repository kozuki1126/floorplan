import { describe, expect, it } from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {directionalApplianceAdvisoryV1} from './directionalApplianceAdvisoryV1';
import type {FloorplanDocument} from '../types';
import type { AssetModel, Fixture, FixtureTypeDefinition, Obstacle, StoreProject, Wall } from '../types';
import { createDefaultProject } from '../data/templates';
import { directionalApplianceAdvisoryV2, type DirectionalApplianceAdvisoryContext } from './directionalApplianceAdvisoryV2';
type SKU='mrs'|'rt'|'rts'|'jwe';
const products={
 mrs:{preset:'galilei-mrs060fwsr2-15-closed-rear7435-reference',revision:'0.1.0',hash:'c2494bf24e7d',bytes:41032,maker:'フクシマガリレイ株式会社',model:'MRS-060FWSR2-15',kind:'fridge',shapeKey:'freezer-single-glass-door-six-shelf-closed-reference',url:'https://www.galilei.co.jp/Files/siyozu/MRS-060FWSR2-15.pdf',w:.602,d:.7435,h:1.5},
 rt:{preset:'hoshizaki-rt120mncgml',revision:'0.1.2',hash:'807cd04e8f52',bytes:104100,maker:'ホシザキ',model:'RT-120MNCG-ML',kind:'custom',shapeKey:'cold-worktable-closed',url:'https://www.hoshizaki.co.jp/dimensions/RT-120MNCG-ML_D22287.PDF#page=1',w:1.2,d:.626,h:.8},
 rts:{preset:'hoshizaki-rts90std-front459',revision:'0.1.2',hash:'e1e1e298b218',bytes:108428,maker:'ホシザキ',model:'RTS-90STD',kind:'fridge',shapeKey:'showcase-sliding-glass-left-unit-closed',url:'https://www.hoshizaki.co.jp/dimensions/RTS-90STD_D27314.PDF',w:.9,d:.459,h:.8},
 jwe:{preset:'hoshizaki-jwe400tuc',revision:'0.1.2',hash:'0a858b39a2e2',bytes:106360,maker:'ホシザキ',model:'JWE-400TUC',kind:'custom',shapeKey:'dishwasher-undercounter',url:'https://www.hoshizaki.co.jp/dimensions/JWE-400TUC_D33654.PDF',w:.6,d:.6,h:.8},
} as const;
function project(w:number,h:number):StoreProject{
 return {...createDefaultProject('retail'),frontage:w,depth:h,shellPolygon:undefined,tenantContext:undefined,footprint:{schemaVersion:4,coordinateUnit:'m',base:{id:'floor-set',regions:[{id:'source-region',outer:{id:'source-ring',points:[{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}]},holes:[]}]},levelOverrides:[]}};
}
function example(sku:SKU,x:number,y:number,rot:number,w:number,h:number,eastThickness=0,authoredFront=.9,authoredSide=.1):DirectionalApplianceAdvisoryContext{
 const p=products[sku],id='known',token=p.preset+'-'+p.revision+'-near-'+p.hash;
 const asset:AssetModel={id:'builtin-'+token,name:p.model,mimeType:'model/gltf-binary',storageKey:'builtin:'+token,byteLength:p.bytes,updatedAt:'2026-12-30T00:00:00Z'};
 const t:FixtureTypeDefinition={id:'type-known',name:p.model,manufacturer:p.maker,model:p.model,width:p.w,depth:p.d,height:p.h,assetModelId:asset.id,unitCostYen:123,frontClearance:authoredFront,sideClearance:authoredSide,utilities:[]};
 const f:Fixture={id,name:p.model,kind:p.kind,shapeKey:p.shapeKey,assetPresetId:p.preset,fixtureTypeId:t.id,manufacturer:p.maker,model:p.model,sourceUrl:p.url,placementMode:'floor',levelId:'level_ground',phase:'new',locked:false,x,y,width:p.w,depth:p.d,height:p.h,rotation:rot,color:'#fff',unitCostYen:123};
 const walls:Wall[]=eastThickness?[{id:'east',name:'東壁',levelId:f.levelId,start:{x:w,y:0},end:{x:w,y:h},thickness:eastThickness,height:2.8,baseOffset:0,phase:'new',locked:false}]:[];
 return {project:project(w,h),levelId:f.levelId,levels:[{id:f.levelId,name:'1F',elevation:0,height:2.8,locked:false}],fixtures:[f],fixtureTypes:[t],assets:[asset],walls,obstacles:[],verticalConnections:[]};
}
function hit(c:DirectionalApplianceAdvisoryContext){
 const before=JSON.stringify(c),r=directionalApplianceAdvisoryV2(c,'known');
 expect(JSON.stringify(c)).toBe(before);
 if(c.fixtures[0]?.assetPresetId!==products.jwe.preset)expect(r).toEqual(directionalApplianceAdvisoryV1(c,'known'));
 expect(r.status==='review'||r.status==='no-positive-overlap-in-scoped-reference').toBe(true);
 if(r.status!=='review'&&r.status!=='no-positive-overlap-in-scoped-reference')throw Error('unexpected scope hold');
 expect(r).toMatchObject({physicalApproved:false,airflowApproved:false,routeApproved:false,automaticRotation:false});
 return r;
}
function openFloorSum(r:ReturnType<typeof hit>){
 return r.hits.filter(h=>h.region.startsWith('open-')&&h.kind==='floor-boundary').reduce((s,x)=>s+x.overlapAreaMm2,0);
}
describe('exact directional source advisory V2, no writes or rotation action',()=>{
 it('MRS LOCAL source opening fits static wall by 13mm but authored 900-band is not an installation condition',()=>{
  const a=hit(example('mrs',9.52075,5.72925,90,10.8,9.6,.15));
  expect(a.frontDirection).toBe('+X');expect(a.manufacturerFrontExtraMm).toBe(518.5);expect(a.manufacturerAirflowFrontMm).toBeNull();
  expect(a.flags).toMatchObject({openingFront:false,openingSide:false,authoredFront:true,wall:true,boundary:true});
  const b=hit(example('mrs',9.52075,5.72925,270,10.8,9.6,.15));
  expect(b.frontDirection).toBe('-X');expect(b.hits).toEqual([]);
  expect(b.product.referenceNote).toContain('50mm');
  expect(b.status).toBe('no-positive-overlap-in-scoped-reference');
 });
 it('MRS HIBIKI 90° hits east wall and floor in disjoint manufacturer front/side strips; 270° does not',()=>{
  const a=hit(example('mrs',11.72075,6.22925,90,12.8,16.4,.16));
  expect(a.flags).toMatchObject({closed:false,openingFront:true,openingSide:true,wall:true,boundary:true});
  expect(openFloorSum(a)).toBeCloseTo(118272,2);
  expect(a.hits.filter(h=>h.region.startsWith('open-')&&h.kind==='wall-projection').reduce((s,x)=>s+x.overlapAreaMm2,0)).toBeCloseTo(168960,2);
  expect(hit(example('mrs',11.72075,6.22925,270,12.8,16.4,.16)).hits).toEqual([]);
 });
 it('East34 existing RT120 north floor overrun, 131mm source opening and 650mm authored strip; south reference no overlap',()=>{
  const a=hit(example('rt',4.75,.25,0,9,11.5));
  expect(a.frontDirection).toBe('-Y');expect(a.manufacturerFrontExtraMm).toBe(381);
  expect(openFloorSum(a)).toBeCloseTo(195452,2);
  expect(a.hits).toContainEqual(expect.objectContaining({region:'authored-front',kind:'floor-boundary',overlapAreaMm2:780000}));
  expect(a.flags.wall).toBe(false); // north footprint is not a wall
  const b=hit(example('rt',4.75,.25,180,9,11.5));
  expect(b.frontDirection).toBe('+Y');expect(b.hits).toEqual([]);
 });
 it('RTS distinct manufacturer manual 500mm front band, unknown sliding operation envelope is null',()=>{
  const c=example('rts',6.9,.25,180,9,11.5,0,0,0);
  let a=hit(c);expect(a.product.nominalDepthMm).toBe(450);expect(a.product.closedDepthMm).toBe(459);
  expect(a.manufacturerFrontExtraMm).toBeNull();expect(a.product.openDepthMm).toBeNull();
  expect(a.manufacturerAirflowFrontMm).toBe(500);expect(a.hits).toEqual([]);
  const o:Obstacle={id:'block',name:'前方障害',levelId:c.levelId,kind:'equipment',x:7.05,y:.9,width:.2,depth:.2,locked:false};
  a=hit({...c,obstacles:[o]});expect(a.flags).toMatchObject({openingFront:false,openingSide:false,sourceAirflowFront:true,authoredFront:false});
  expect(a.hits).toContainEqual(expect.objectContaining({region:'source-airflow-front',kind:'obstacle',overlapAreaMm2:40000}));
  expect(a.summary).toContain('給排気');
 });
 it('an edge touch, zero authored reference, floor obstacle on other level do not create positive source overlap',()=>{
  const c=example('rts',6.9,.25,180,9,11.5,0,0,0);
  const obstacles:Obstacle[]=[{id:'touch',name:'接触',levelId:c.levelId,kind:'equipment',x:7,y:1.209,width:.25,depth:.1,locked:false},{id:'other',name:'別階',levelId:'upper',kind:'equipment',x:7,y:.9,width:.25,depth:.1,locked:false}];
  expect(hit({...c,obstacles}).hits).toEqual([]);
 });
 it('ordinary/unknown presets are not assessed and no guessed opening band or generic 500mm rule is emitted',()=>{
  const c=example('rt',4.75,.25,0,9,11.5),f=c.fixtures[0];
  const missing={...f,assetPresetId:undefined};expect(directionalApplianceAdvisoryV2({...c,fixtures:[missing]},'known')).toEqual({status:'not-applicable'});
  const sibling={...f,assetPresetId:'hoshizaki-rt150mncj-handle626'};expect(directionalApplianceAdvisoryV2({...c,fixtures:[sibling]},'known')).toEqual({status:'not-applicable'});
 });
 it('known product without exact dimensions/metadata/near link/cardinal heading is HOLD',()=>{
  const c=example('rt',4.75,.25,0,9,11.5),f=c.fixtures[0],asset=c.assets[0];
  for(const x of [{...f,depth:.6},{...f,rotation:17.5},{...f,sourceUrl:undefined},{...f,fixtureTypeId:undefined},{...f,adjustment:{kind:'custom-dimension' as const,reason:'test'}}]){
   expect(directionalApplianceAdvisoryV2({...c,fixtures:[x]},'known')).toMatchObject({status:'not-assessed'});
  }
  expect(directionalApplianceAdvisoryV2({...c,assets:[{...asset,storageKey:'wrong'}]},'known')).toMatchObject({status:'not-assessed'});
  expect(directionalApplianceAdvisoryV2({...c,assets:[asset,{...asset,id:'duplicate'}]},'known')).toMatchObject({status:'not-assessed'});
  expect(directionalApplianceAdvisoryV2({...c,fixtures:[f,{...f}]},'known')).toMatchObject({status:'not-assessed'});
 });
 it('zero authored clearance is not filled in; malformed/unsupported footage is not a clean result',()=>{
  const c=example('rt',4.75,.25,180,9,11.5,0,0,0),a=hit(c);
  expect(a.authoredReference).toEqual({frontMm:0,sideMm:0});expect(a.manufacturerAirflowFrontMm).toBeNull();
  const malformed={...c,project:{...c.project,footprint:undefined}};expect(directionalApplianceAdvisoryV2(malformed,'known')).toMatchObject({status:'not-assessed'});
  const badWall:Wall={id:'bad',name:'壁',levelId:c.levelId,start:{x:0,y:0},end:{x:1,y:0},thickness:0,height:2.8,baseOffset:0,phase:'new',locked:false};
  expect(directionalApplianceAdvisoryV2({...c,walls:[badWall]},'known')).toMatchObject({status:'not-assessed'});
 });
});

describe('JWE D33654 versioned source extension, no live operation or installation admission',()=>{
 it('closed 600×600, 391mm manufacturer open-front and separate authored 900 band; side and airflow remain unknown',()=>{
  const a=hit(example('jwe',2.65,.25,0,9,11.5));
  expect(a.frontDirection).toBe('-Y');expect(a.product.nominalDepthMm).toBe(600);expect(a.product.closedDepthMm).toBe(600);expect(a.product.heightMm).toBe(800);
  expect(a.product.openDepthMm).toBe(991);expect(a.manufacturerFrontExtraMm).toBe(391);expect(a.product.documentedSideProjectionMm).toBeNull();expect(a.manufacturerAirflowFrontMm).toBeNull();
  expect(a.flags).toMatchObject({closed:false,openingFront:true,openingSide:false,sourceAirflowFront:false,authoredFront:true,wall:false,boundary:true});
  expect(a.hits).toContainEqual(expect.objectContaining({region:'open-front',kind:'floor-boundary',overlapAreaMm2:84600}));
  expect(a.hits).toContainEqual(expect.objectContaining({region:'authored-front',kind:'floor-boundary',overlapAreaMm2:390000}));
  const b=hit(example('jwe',2.65,.25,180,9,11.5));expect(b.frontDirection).toBe('+Y');expect(b.hits).toEqual([]);
  expect(b.status).toBe('no-positive-overlap-in-scoped-reference');
 });
 it('only exact registered minimum-height JWE; missing/unknown dishwasher preset, mismatched occupied dimensions/metadata/asset remain HOLD',()=>{
  const c=example('jwe',2.65,.25,0,9,11.5),f=c.fixtures[0],a=c.assets[0],ft=c.fixtureTypes[0];
  for(const x of [{...f,assetPresetId:undefined},{...f,assetPresetId:'hoshizaki-other-jwe'},{...f,assetPresetId:'unknown',model:'unknown'},{...f,rotation:45},{...f,height:.82},{...f,depth:.991},{...f,sourceUrl:'https://example.invalid/'},{...f,model:'JWE-400TUC-other'},{...f,manufacturer:'unknown'},{...f,shapeKey:undefined}]){
   const r=directionalApplianceAdvisoryV2({...c,fixtures:[x]},'known');expect(r).toMatchObject({status:'not-assessed'});
   expect(r).not.toHaveProperty('manufacturerFrontExtraMm');
  }
  for(const bad of [{...c,assets:[]},{...c,assets:[{...a,byteLength:1}]},{...c,fixtureTypes:[{...ft,height:.82}]},{...c,fixtures:[f,{...f}]}]){
   expect(directionalApplianceAdvisoryV2(bad,'known')).toMatchObject({status:'not-assessed'});
  }
 });
 it('authored zero values stay zero and source-only opening obstacle stays distinct from unknown airflow',()=>{
  const c=example('jwe',2.65,.25,180,9,11.5,0,0,0);
  const o:Obstacle={id:'door-forward',name:'独立障害',levelId:'level_ground',kind:'equipment',x:2.75,y:.9,width:.2,depth:.1,locked:false};
  const r=hit({...c,obstacles:[o]});
  expect(r.authoredReference).toEqual({frontMm:0,sideMm:0});expect(r.flags).toMatchObject({openingFront:true,openingSide:false,sourceAirflowFront:false,authoredFront:false,authoredSide:false});
  expect(r.hits).toContainEqual(expect.objectContaining({region:'open-front',kind:'obstacle',overlapAreaMm2:20000}));
 });
 it('exact current East34 native from known source, static candidate only; no project or fixture is changed',()=>{
  const raw=readFileSync('assets/samples/fictional-projects/east-court.floorplan.json','utf8');expect(createHash('sha256').update(raw).digest('hex')).toBe('a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c');
  const d=JSON.parse(raw) as FloorplanDocument,known='fixture-fictional-cafe-morning-light-dish';
  const c:DirectionalApplianceAdvisoryContext={project:d.project,levelId:'level_ground',levels:d.levels,fixtures:d.fixtures,fixtureTypes:d.fixtureTypes,assets:d.assets,walls:d.walls,obstacles:d.obstacles,verticalConnections:d.verticalConnections};
  const before=JSON.stringify(d),a=directionalApplianceAdvisoryV2(c,known);
  if(a.status!=='review')throw Error('exact East34 A source qualification HOLD');
  expect(a.frontDirection).toBe('-Y');expect(a.hits).toContainEqual(expect.objectContaining({region:'open-front',kind:'floor-boundary',overlapAreaMm2:84600}));
  expect(a.hits).toContainEqual(expect.objectContaining({region:'authored-front',kind:'floor-boundary',overlapAreaMm2:390000}));
  const b=directionalApplianceAdvisoryV2({...c,fixtures:c.fixtures.map(x=>x.id===known?{...x,rotation:180}:x)},known);
  expect(b.status==='review'||b.status==='no-positive-overlap-in-scoped-reference').toBe(true);
  if(b.status!=='review'&&b.status!=='no-positive-overlap-in-scoped-reference')throw Error('B shadow fixture scope HOLD');
  expect(b.frontDirection).toBe('+Y');expect(b.flags).toMatchObject({closed:false,openingFront:false,openingSide:false,sourceAirflowFront:false,authoredFront:false,boundary:false,wall:false});
  expect(b.physicalApproved).toBe(false);expect(b.routeApproved).toBe(false);expect(b.automaticRotation).toBe(false);expect(JSON.stringify(d)).toBe(before);
 });
});
