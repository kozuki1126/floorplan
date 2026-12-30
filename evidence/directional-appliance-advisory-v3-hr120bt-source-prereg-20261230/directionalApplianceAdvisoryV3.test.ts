import {describe,expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import type {FloorplanDocument} from '../types';
import {directionalApplianceAdvisoryV2} from './directionalApplianceAdvisoryV2';
import {directionalApplianceAdvisoryV3,type DirectionalApplianceAdvisoryContext} from './directionalApplianceAdvisoryV3';

/** Isolated focused runner must materialize these exact existing raw sources,
 * never synthesize them or substitute a different sample revision. No fallback. */
const FIXTURES=process.env.FLOORPLAN_HR120BT_FIXTURE_DIR;
const sources={
 mugi:{name:'mugi-A-source.json',sha:'fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b',id:'fixture-fictional-bakery-mugi-20261227-fridge'},
 mugiB:{name:'mugi-B-actual.json',sha:'5505e1c16bf0edde73fce80f63c37664fa033d644b1f292ca3a15c2d44d60846',id:'fixture-fictional-bakery-mugi-20261227-fridge'},
 hibiki:{name:'hibiki-A-source.json',sha:'4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c',id:'fixture-fictional-mini-super-hibiki-20261227-fridge-back'},
 hibikiMRSB:{name:'hibiki-MRS-B-source.json',sha:'e74d351c967085b28ee04e85a617aaa0640c93e35276dad8a643eb388703bf2f',id:'fixture-fictional-mini-super-hibiki-20261227-fridge-back'},
 yoru:{name:'yoru-A-source.json',sha:'e85f66ab7ce5a68e66d261b12add0f8e51218c124f46802ed3e9bf2cdfc871f1',id:'fixture-fictional-ramen-yoru-fridge'},
} as const;
function ctx(d:FloorplanDocument):DirectionalApplianceAdvisoryContext{return {project:d.project,levelId:'level_ground',levels:d.levels,fixtures:d.fixtures,fixtureTypes:d.fixtureTypes,assets:d.assets,walls:d.walls,obstacles:d.obstacles,verticalConnections:d.verticalConnections};}
function load(k:keyof typeof sources){
 if(!FIXTURES)throw Error('exact HR120BT source fixture directory required');
 const check=sources[k],raw=readFileSync(join(FIXTURES,check.name));expect(createHash('sha256').update(raw).digest('hex')).toBe(check.sha);
 const d=JSON.parse(raw.toString('utf8')) as FloorplanDocument;
 return {c:ctx(d),id:check.id,d};
}
function get(c:DirectionalApplianceAdvisoryContext,id:string){
 const snapshot=JSON.stringify(c),r=directionalApplianceAdvisoryV3(c,id);expect(JSON.stringify(c)).toBe(snapshot);
 if(r.status!=='review'&&r.status!=='no-positive-overlap-in-scoped-reference')throw Error('source qualification HOLD');
 expect(r).toMatchObject({manufacturerFrontExtraMm:508,manufacturerAirflowFrontMm:null,authoredReference:{frontMm:900,sideMm:100},physicalApproved:false,airflowApproved:false,routeApproved:false,automaticRotation:false});
 expect(r.product).toMatchObject({model:'HR-120BT',widthMm:1200,nominalDepthMm:650,closedDepthMm:683,heightMm:1910,openDepthMm:1191,documentedSideProjectionMm:58});
 return r;
}
function staticA(c:DirectionalApplianceAdvisoryContext,id:string){
 const a=get(c,id);
 expect(a.frontDirection).toBe('-Y');expect(a.status).toBe('review');expect(a.flags).toMatchObject({closed:false,openingFront:true,openingSide:true,authoredFront:true,sourceAirflowFront:false,boundary:true,wall:true});
 for(const [kind,area] of [['floor-boundary',207928],['wall-projection',210560]] as const){
  expect(a.hits.filter(h=>h.kind===kind&&h.region.startsWith('open-')).reduce((s,v)=>s+v.overlapAreaMm2,0)).toBeCloseTo(area,2);
 }
 expect(a.hits).toContainEqual(expect.objectContaining({region:'authored-front',kind:'floor-boundary',overlapAreaMm2:660000}));
 expect(a.hits).toContainEqual(expect.objectContaining({region:'authored-front',kind:'wall-projection',overlapAreaMm2:192000}));
 return a;
}
function shadow(c:DirectionalApplianceAdvisoryContext,id:string){return {...c,fixtures:c.fixtures.map(f=>f.id===id?{...f,rotation:180}:f)};}
describe('HR-120BT directional advisory V3 — source-only tests, separate from native orientation proof',()=>{
 it('MUGI exact source A vs actual independently archived native B, not a synthetic new actual',()=>{
  const a=load('mugi'),b=load('mugiB');
  staticA(a.c,a.id);const v=get(b.c,b.id);expect(v.frontDirection).toBe('+Y');expect(v.status).toBe('no-positive-overlap-in-scoped-reference');expect(v.hits).toEqual([]);
  expect({...b.d,fixtures:b.d.fixtures.map(f=>f.id===b.id?{...f,rotation:0}:f)}).toEqual(a.d);
 });
 it('HIBIKI exact A and separate MRS-only B both show HR overlap; HR heading180 shadow only is clean',()=>{
  for(const k of ['hibiki','hibikiMRSB'] as const){
   const a=load(k);staticA(a.c,a.id);
   const b=get(shadow(a.c,a.id),a.id);expect(b.frontDirection).toBe('+Y');expect(b.hits).toEqual([]);expect(b.status).toBe('no-positive-overlap-in-scoped-reference');
  }
 });
 it('YORU original already clear in static boundary scope and no rotation suggestion',()=>{
  const a=load('yoru'),v=get(a.c,a.id);expect(v.frontDirection).toBe('-Y');expect(v.hits).toEqual([]);expect(v.status).toBe('no-positive-overlap-in-scoped-reference');
 });
 it('missing and sibling SKU or altered nominal dimensions/metadata/asset link fail closed without source numbers',()=>{
  const a=load('mugi'),f=a.c.fixtures.find(f=>f.id===a.id)!;const t=a.c.fixtureTypes.find(t=>t.id===f.fixtureTypeId)!;
  for(const change of [{assetPresetId:undefined},{assetPresetId:'unknown',model:'unknown'},{assetPresetId:'hoshizaki-hrf120bt3-handle683',model:'HRF-120BT3'},{assetPresetId:'hoshizaki-hr120bt-ml',model:'HR-120BT-ML'},{rotation:45},{depth:.65},{height:1.94},{sourceUrl:undefined},{shapeKey:undefined},{manufacturer:'unknown'}]){
   const bad={...a.c,fixtures:a.c.fixtures.map(x=>x.id===a.id?{...x,...change}:x)};
   const v=directionalApplianceAdvisoryV3(bad,a.id);expect(v).toMatchObject({status:'not-assessed'});expect(v).not.toHaveProperty('manufacturerFrontExtraMm');expect(v).not.toHaveProperty('product');
  }
  for(const bad of [{...a.c,assets:a.c.assets.filter(x=>x.id!==t.assetModelId)},{...a.c,assets:a.c.assets.map(x=>x.id===t.assetModelId?{...x,byteLength:x.byteLength+1}:x)},{...a.c,fixtureTypes:a.c.fixtureTypes.map(x=>x.id===t.id?{...x,depth:.65}:x)}]){
   expect(directionalApplianceAdvisoryV3(bad,a.id)).toMatchObject({status:'not-assessed'});
  }
 });
 it('old V2 results byte-equivalent for exact HIBIKI MRS, East34 JWE/RT and unrelated unknown no inferred values',()=>{
  const h=load('hibiki'),m='fixture-fictional-mini-super-hibiki-20261227-freezer-shop';
  expect(directionalApplianceAdvisoryV3(h.c,m)).toEqual(directionalApplianceAdvisoryV2(h.c,m));
  const raw=readFileSync('assets/samples/fictional-projects/east-court.floorplan.json');expect(createHash('sha256').update(raw).digest('hex')).toBe('a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c');
  const east=ctx(JSON.parse(raw.toString('utf8')) as FloorplanDocument);
  for(const id of ['fixture-fictional-cafe-morning-light-dish','fixture-fictional-cafe-morning-light-cold-table-reference'])expect(directionalApplianceAdvisoryV3(east,id)).toEqual(directionalApplianceAdvisoryV2(east,id));
  const f=east.fixtures.find(x=>x.id==='fixture-fictional-cafe-morning-light-cold-table-reference')!;
  const unknown={...east,fixtures:east.fixtures.map(x=>x.id===f.id?{...x,assetPresetId:'unknown',model:'unrelated'}:x)};
  expect(directionalApplianceAdvisoryV3(unknown,f.id)).toEqual({status:'not-applicable'}); // no claim; legacy unrelated scope remains unchanged
 });
});
