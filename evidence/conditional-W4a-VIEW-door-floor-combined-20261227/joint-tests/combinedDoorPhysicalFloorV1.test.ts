import {describe,expect,it} from 'vitest';
import {historyReducer,historyStateFromDocument} from '../App';
import {createDefaultProject} from '../data/templates';
import {findAssetPreset,createFixtureFromPreset} from '../data/fixtureAssets';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {W900_TRIAL as C} from './w900TrialDescriptor';
import {inspectFixtureModelReference} from './fixtureModelStatus';
import {makeDocument,parseDocument} from './storage';
import {canonicalDocumentJson} from './a3RecoveryCanonicalSource';
import {prepareOpeningAppearanceCommitV1} from './doorLeafAppearanceV1';
import {floorFinishZoneCopyState} from './floorFinishRegionsV1';
import type {DoorLeafAppearanceV1,FloorFinishRegionV1,FloorFinishRegionsV1,Fixture,Opening,Wall,Zone} from '../types';

const polygon=(x:number,y:number,w:number,d:number)=>[{xMm:x,yMm:y},{xMm:x+w,yMm:y},{xMm:x+w,yMm:y+d},{xMm:x,yMm:y+d}];
const leaf:DoorLeafAppearanceV1={schemaVersion:1,kind:'glazed-frame',basis:'authored-design-reference'};
const wall:Wall={id:'wall-e01',name:'架空店舗正面',levelId:'level_ground',start:{x:0,y:11.5},end:{x:9,y:11.5},thickness:.12,height:2.8,baseOffset:0,phase:'new',locked:false};
const entry:Opening={id:'opening-e01',name:'E01 入口',kind:'door',hostWallId:wall.id,offset:4.5,width:1.6,height:2.1,sillHeight:0,handing:'right',operation:'sliding',opensToward:'negative-normal',leafCount:2,locked:false};
const zone:Zone={id:'kitchen',levelId:wall.levelId!,name:'厨房',kind:'kitchen',x:0,y:0,width:9,depth:3.25,color:'#c76f5c',locked:false,required:false,notes:''};
function source(withTrial=false){
 const project={...createDefaultProject('cafe'),id:'joint-cafe',frontage:9,depth:11.5,ceilingHeight:2.8,shellPolygon:undefined,footprint:undefined,floorFinish:'oak' as const};
 const fixtures:Fixture[]=[];
 const asset=withTrial?builtinAssetForPreset(C.presetId,'near',C.revision)!:null;
 if(withTrial)fixtures.push({...createFixtureFromPreset(findAssetPreset(C.presetId)!,3.45,3.75),id:'w900-isolated',phase:'new',fixtureTypeId:'w900-type'});
 const fixtureTypes=withTrial?[{...fixtureTypeFromFixture(fixtures[0]),id:'w900-type',assetModelId:asset!.id}]:[];
 const extras={walls:[wall],openings:[entry],fixtureTypes,assets:asset?[asset]:[]};
 const legacy=makeDocument(project,[zone],fixtures,[],extras);
 const row:FloorFinishRegionV1={id:'finish-kitchen',levelId:legacy.levels[0].id,footprintRegionId:legacy.project.footprint!.base.regions[0].id,polygonMm:polygon(0,0,9000,3250),material:{kind:'procedural',preset:'dark-tile'},origin:{kind:'zone-copy',zoneId:zone.id,snapshotPolygonMm:polygon(0,0,9000,3250)}};
 const assignment:FloorFinishRegionsV1={schemaVersion:1,coordinateUnit:'mm',regions:[row]};
 const authored=makeDocument({...legacy.project,floorFinishRegionsV1:assignment},[zone],fixtures,[],{...extras,levels:legacy.levels,materials:legacy.materials,openings:[{...entry,leafAppearance:leaf}]});
 return {legacy,authored,assignment,row};
}
const parse=(raw:unknown)=>parseDocument(JSON.stringify(raw));
describe('combined authored door metadata and physical floor source boundaries',()=>{
 it('valid native v4 both fields roundtrip; stripping only both fields restores canonical ordinary source; no new fields for ordinary source',()=>{
  const {legacy,authored,assignment}=source();
  const loaded=parse(authored)!;
  expect(loaded).not.toBeNull();
  expect(loaded.project.floorFinishRegionsV1).toEqual(assignment);
  expect(loaded.openings[0].leafAppearance).toEqual(leaf);
  expect(canonicalDocumentJson(loaded)).toBe(canonicalDocumentJson(authored));
  const {floorFinishRegionsV1:_floor,...project}=loaded.project;
  const {leafAppearance:_leaf,...opening}=loaded.openings[0];
  expect(canonicalDocumentJson({...loaded,project,openings:[opening],updatedAt:legacy.updatedAt})).toBe(canonicalDocumentJson(legacy));
  const ordinary=parse(legacy)!;
  expect(Object.hasOwn(ordinary.project,'floorFinishRegionsV1')).toBe(false);
  expect(Object.hasOwn(ordinary.openings[0],'leafAppearance')).toBe(false);
  expect(canonicalDocumentJson(ordinary)).toBe(canonicalDocumentJson(legacy));
 });
 it('rejects each malformed floor while valid door remains present; both invalid assignments reject save before replacement',()=>{
  const {authored,assignment,row}=source();
  const before=JSON.stringify(authored);
  for(const regions of [[row,{...row,id:'overlap'}],[{...row,material:{kind:'registered-floor',materialId:'missing'}}],[{...row,material:{kind:'procedural',preset:'kitchen'}}]]){
   expect(parse({...authored,project:{...authored.project,floorFinishRegionsV1:{...assignment,regions}}})).toBeNull();
  }
  expect(()=>makeDocument({...authored.project,floorFinishRegionsV1:{...assignment,regions:[row,{...row,id:'overlap'}]}},authored.zones,authored.fixtures,authored.obstacles,{walls:authored.walls,openings:authored.openings,levels:authored.levels,materials:authored.materials})).toThrow('Invalid physical floor finish regions');
  expect(JSON.stringify(authored)).toBe(before);
 });
 it('rejects invalid door metadata independently with exact valid floor, and blocks downgrade',()=>{
  const {authored}=source();
  const opening=authored.openings[0],before=JSON.stringify(authored);
  for(const patch of [{leafAppearance:null},{leafAppearance:{...leaf,basis:'certified'}},{leafAppearance:{...leaf,kind:'glass'}},{hostWallId:'missing'},{kind:'window'},{operation:'none'}]){
   expect(parse({...authored,openings:[{...opening,...patch}]})).toBeNull();
  }
  expect(()=>makeDocument(authored.project,authored.zones,authored.fixtures,authored.obstacles,{walls:authored.walls,openings:[{...opening,hostWallId:'missing'}],levels:authored.levels,materials:authored.materials})).toThrow('Invalid authored door leaf appearance');
  for(const version of [1,2,3])expect(parse({...authored,version})).toBeNull();
  expect(JSON.stringify(authored)).toBe(before);
 });
 it('valid W900 raw identity roundtrips alongside both fields; forbidden raw variants still reject, finite edited size stays editable but unadmitted',()=>{
  const {authored,assignment}=source(true);
  const original=parse(authored)!;
  expect(original.project.floorFinishRegionsV1).toEqual(assignment);
  expect(original.openings[0].leafAppearance).toEqual(leaf);
  expect(inspectFixtureModelReference(original.fixtures[0],original)!.registrationStatus).toBe('matched');
  const variant=(patch:Record<string,unknown>)=>({...authored,fixtures:[{...authored.fixtures[0],...patch}]});
  for(const patch of [{supportFixtureId:null},{hostWallId:'missing'},{hostWallSide:1},{wallMountBaseElevation:0},{adjustment:{}},{height:'0.9'},{rotation:360},{phase:'invalid'}]){
   expect(parse(variant(patch))).toBeNull();
  }
  expect(parse({...authored,assets:[{...authored.assets[0],mimeType:['model/gltf-binary']}]})).toBeNull();
  const edited=parse(variant({width:.901}))!;
  expect(edited.fixtures[0].width).toBe(.901);
  expect(inspectFixtureModelReference(edited.fixtures[0],edited)!.registrationStatus).toBe('invalid');
  expect(edited.project.floorFinishRegionsV1).toEqual(assignment);
  expect(edited.openings[0].leafAppearance).toEqual(leaf);
 });
 it('real App reducer + door helper preserves both sources across independent edits, undo/redo and native serialization; invalid floor action is atomic',()=>{
  const {authored,assignment,row}=source();
  const state=historyStateFromDocument(authored);
  const initial:Parameters<typeof historyReducer>[0]={past:[],present:state,future:[],lastKey:null,lastTime:0};
  const prepared=prepareOpeningAppearanceCommitV1(state.openings,new Set([wall.id]),entry.id,{width:1.8});
  if(!prepared.ok)throw Error('valid authored opening unexpectedly rejected');
  const door=historyReducer(initial,{type:'commit',next:{...state,openings:prepared.openings}});
  expect(door.present.openings[0].width).toBe(1.8);
  expect(door.present.openings[0].leafAppearance).toEqual(leaf);
  expect(door.present.project.floorFinishRegionsV1).toEqual(assignment);
  const moved=historyReducer(door,{type:'commit',next:{...door.present,zones:[{...zone,depth:3.1}]}});
  expect(floorFinishZoneCopyState(row,moved.present.zones)).toBe('changed-or-missing');
  expect(moved.present.project.floorFinishRegionsV1).toEqual(assignment);
  expect(moved.present.openings[0]).toEqual(door.present.openings[0]);
  expect(historyReducer(moved,{type:'commit',next:{...moved.present,project:{...moved.present.project,floorFinishRegionsV1:undefined}}})).toBe(moved);
  expect(historyReducer(moved,{type:'transient',next:{...moved.present,project:{...moved.present.project,floorFinishRegionsV1:undefined}}})).toBe(moved);
  const undo=historyReducer(moved,{type:'undo'});
  expect(undo.present).toBe(door.present);
  expect(historyReducer(undo,{type:'undo'}).present).toBe(state);
  expect(historyReducer(undo,{type:'redo'}).present).toBe(moved.present);
  const p=moved.present;
  const saved=makeDocument(p.project,p.zones,p.fixtures,p.obstacles,p);
  const restored=parse(saved)!;
  expect(restored.project.floorFinishRegionsV1).toEqual(assignment);
  expect(restored.openings[0]).toEqual(p.openings[0]);
  expect(restored.zones[0].depth).toBe(3.1);
  expect(prepareOpeningAppearanceCommitV1(state.openings,new Set([wall.id]),entry.id,{hostWallId:'missing'})).toEqual({ok:false,issue:'missing-host'});
 });
});
