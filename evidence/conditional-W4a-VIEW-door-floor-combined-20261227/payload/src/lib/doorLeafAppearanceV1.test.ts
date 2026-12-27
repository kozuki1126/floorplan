import {describe,expect,it} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {canonicalDocumentJson} from './a3RecoveryCanonicalSource';
import {buildOpeningPlanGeometry,resolveOpeningPlanSemantics} from './openingGeometry2D';
import {makeDocument,parseDocument} from './storage';
import type {DoorLeafAppearanceV1,Opening,Wall} from '../types';
import {doorLeafAppearanceEqualV1,inspectDoorLeafAppearanceV1,prepareDoorLeafAppearanceOpeningsV1,prepareOpeningAppearanceCommitV1,prepareOpeningLeafAppearancePatchV1,preserveGeneratedDoorLeafAppearanceV1} from './doorLeafAppearanceV1';

const appearance=(kind:DoorLeafAppearanceV1['kind']='glazed-frame'):DoorLeafAppearanceV1=>({schemaVersion:1,kind,basis:'authored-design-reference'});
const wall:Wall={id:'wall-e01',name:'架空店舗正面',levelId:'level_ground',start:{x:0,y:11.5},end:{x:9,y:11.5},thickness:.12,height:2.8,baseOffset:0,phase:'new',locked:false};
const e01:Opening={id:'opening-e01',name:'E01 入口',kind:'door',hostWallId:wall.id,offset:4.5,width:1.6,height:2.1,sillHeight:0,handing:'right',operation:'sliding',opensToward:'negative-normal',leafCount:2,locked:false};
const doc=(opening:Opening=e01)=>makeDocument({...createDefaultProject('cafe'),id:'project-e01',frontage:9,depth:11.5,ceilingHeight:2.8},[],[],[],{walls:[wall],openings:[opening]});
const withAppearance=(kind:DoorLeafAppearanceV1['kind']='glazed-frame'):Opening=>({...e01,leafAppearance:appearance(kind)});
const parse=(raw:unknown)=>parseDocument(JSON.stringify(raw));
describe('authored door appearance native-v4 persistence',()=>{
 it('legacy omission remains absence and same legacy collection identity; old v1/v2/v3 documents migrate without new field',()=>{
  const rows=[e01],r=prepareDoorLeafAppearanceOpeningsV1(rows,[wall]);expect(r).toEqual({ok:true,openings:rows});if(r.ok)expect(r.openings).toBe(rows);
  const d=doc();expect(Object.hasOwn(d.openings[0],'leafAppearance')).toBe(false);
  for(const version of [1,2,3,4]){const restored=parse({...d,version});expect(restored?.openings[0]).toEqual(e01);expect(Object.hasOwn(restored!.openings[0],'leafAppearance')).toBe(false);}
 });
 it.each(['opaque','glazed-frame'] as const)('explicit %s roundtrips only the reference, with all raw native geometry and fields exact',kind=>{
  const original=doc(),opening=withAppearance(kind),before=JSON.stringify(opening);
  const authored=doc(opening);const restored=parse(authored);expect(restored?.openings[0]).toEqual(opening);expect(restored?.openings[0].leafAppearance).not.toBe(opening.leafAppearance);
  expect(JSON.stringify(opening)).toBe(before);
  const {leafAppearance:_removed,...rest}=restored!.openings[0];
  expect(rest).toEqual(e01);
  // Compare ordinary exact canonical input after removing just the new field.
  expect(canonicalDocumentJson({...restored!,openings:[rest],updatedAt:original.updatedAt})).toBe(canonicalDocumentJson(original));
  expect(resolveOpeningPlanSemantics(opening)).toEqual(resolveOpeningPlanSemantics(e01));
  expect(buildOpeningPlanGeometry(wall,opening)).toEqual(buildOpeningPlanGeometry(wall,e01));
 });
 it('invalid version, kind, basis, extra field, null and array reject whole native import, not silently drop opening',()=>{
  const d=doc();for(const bad of [
   {...appearance(),schemaVersion:2},{...appearance(),kind:'arbitrary-glass'},{...appearance(),basis:'certified-installation'},
   {...appearance(),color:'#ffffff'},null,[], 'glazed-frame',
  ])expect(parse({...d,openings:[e01,{...e01,id:'other',leafAppearance:bad}]})).toBeNull();
 });
 it('rejects wrong kind/no-leaf/invalid raw operation and missing host; fixed door leaf remains a visual reference',()=>{
  const d=doc(),a=appearance();
  for(const patch of [{kind:'window',operation:'fixed'},{kind:'passage',operation:'none'},{kind:'invalid'},{operation:'none'},{operation:'invalid'},{hostWallId:'missing'}])expect(parse({...d,openings:[{...e01,...patch,leafAppearance:a}]})).toBeNull();
  expect(parse({...d,openings:[{...e01,operation:'fixed',leafAppearance:a}]})?.openings[0].leafAppearance).toEqual(a);
 });
 it('explicit native-v4 leaf appearance cannot be silently discarded by old-version migration',()=>{
  const d=doc(withAppearance());for(const version of [1,2,3,undefined])expect(parse({...d,version})).toBeNull();
 });
 it('makeDocument rejects invalid authored field or missing host without touching supplied opening',()=>{
  const invalid={...e01,leafAppearance:{...appearance(),schemaVersion:2} as unknown as DoorLeafAppearanceV1};
  const before=JSON.stringify(invalid);expect(()=>doc(invalid)).toThrow('Invalid authored door leaf appearance');expect(JSON.stringify(invalid)).toBe(before);
  expect(()=>doc({...withAppearance(),hostWallId:'missing'})).toThrow('missing-host');
  const valid=withAppearance();const r=prepareDoorLeafAppearanceOpeningsV1([e01,valid],[wall]);if(!r.ok)throw Error('invalid fixture');
  expect(r.openings[0]).toBe(e01);expect(r.openings[1].leafAppearance).not.toBe(valid.leafAppearance);expect(r.openings[1]).toEqual(valid);
 });
});
describe('door-only lifecycle helpers (integration separate)',()=>{
 it('geometry/host/handing/leafCount patches retain authored reference, legacy patches unchanged',()=>{
  const original=withAppearance();const patch:Partial<Opening>={width:1.8,height:2.2,offset:4,hostWallId:'wall-2',handing:'left',leafCount:1};
  expect(prepareOpeningLeafAppearancePatchV1(original,patch)).toEqual({ok:true,opening:{...original,...patch}});
  expect(prepareOpeningLeafAppearancePatchV1(e01,patch)).toEqual({ok:true,opening:{...e01,...patch}});
  expect(inspectDoorLeafAppearanceV1(e01)).toEqual({ok:true});
 });
 it('explicit kind or no-leaf switch clears only the old reference; invalid explicit new field is rejected',()=>{
  const original=withAppearance(),before=JSON.stringify(original);
  expect(prepareOpeningLeafAppearancePatchV1(original,{kind:'window'})).toEqual({ok:true,opening:{...e01,kind:'window'}});
  expect(prepareOpeningLeafAppearancePatchV1(original,{operation:'none'})).toEqual({ok:true,opening:{...e01,operation:'none'}});
  expect(prepareOpeningLeafAppearancePatchV1(original,{leafAppearance:undefined})).toEqual({ok:true,opening:e01});
  expect(prepareOpeningLeafAppearancePatchV1(original,{kind:'window',leafAppearance:appearance()})).toEqual({ok:false,issue:'non-door'});
  expect(prepareOpeningLeafAppearancePatchV1(original,{operation:'none',leafAppearance:appearance()})).toEqual({ok:false,issue:'no-leaf'});
  expect(JSON.stringify(original)).toBe(before);
 });
  it('App commit helper applies only selected active-host row, rejects authored unresolved or out-of-level destination, preserves legacy path',()=>{
   const original=withAppearance(),other={...e01,id:'other',hostWallId:'outside'};
   const rows=[original,other],hosts=new Set([wall.id,'wall-2']),before=JSON.stringify(rows);
   const next=prepareOpeningAppearanceCommitV1(rows,hosts,original.id,{hostWallId:'wall-2',width:1.8});expect(next).toEqual({ok:true,openings:[{...original,hostWallId:'wall-2',width:1.8},other]});
   if(next.ok)expect(next.openings[1]).toBe(other);
   expect(prepareOpeningAppearanceCommitV1(rows,hosts,original.id,{hostWallId:'outside'})).toEqual({ok:false,issue:'missing-host'});
   expect(prepareOpeningAppearanceCommitV1(rows,hosts,original.id,{hostWallId:'outside',leafAppearance:undefined})).toEqual({ok:false,issue:'missing-host'});
   expect(prepareOpeningAppearanceCommitV1(rows,hosts,other.id,{kind:'window'})).toEqual({ok:true,openings:rows});
   expect(prepareOpeningAppearanceCommitV1([e01],hosts,e01.id,{hostWallId:'outside'})).toEqual({ok:true,openings:[{...e01,hostWallId:'outside'}]});
   expect(JSON.stringify(rows)).toBe(before);
  });
  it('App commit helper clears only authored appearance on door kind/operation transition and refuses invalid new authored data',()=>{
   const original=withAppearance(),hosts=new Set([wall.id]);
   expect(prepareOpeningAppearanceCommitV1([original],hosts,e01.id,{kind:'window'})).toEqual({ok:true,openings:[{...e01,kind:'window'}]});
   expect(prepareOpeningAppearanceCommitV1([original],hosts,e01.id,{operation:'none'})).toEqual({ok:true,openings:[{...e01,operation:'none'}]});
   expect(prepareOpeningAppearanceCommitV1([e01],hosts,e01.id,{kind:'window',leafAppearance:appearance()})).toEqual({ok:false,issue:'non-door'});
  });
 it('generated stable opening keeps explicit appearance by value, incompatible regeneration returns hold, no leaf is invented',()=>{
  const original=withAppearance(),generated={...e01,offset:4.7};
  expect(doorLeafAppearanceEqualV1(original.leafAppearance,{...original.leafAppearance!})).toBe(true);
  expect(doorLeafAppearanceEqualV1(undefined,appearance('opaque'))).toBe(false);
  expect(preserveGeneratedDoorLeafAppearanceV1(generated,original,e01)).toEqual({ok:true,opening:{...generated,leafAppearance:appearance()}});
  expect(preserveGeneratedDoorLeafAppearanceV1({...generated,kind:'window',operation:'fixed'},original,e01)).toEqual({ok:false,issue:'incompatible-generated-opening'});
  expect(preserveGeneratedDoorLeafAppearanceV1(generated,e01,e01)).toEqual({ok:true,opening:generated});
 });
});
