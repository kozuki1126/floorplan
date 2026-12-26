import {describe,it,expect} from 'vitest';
import {historyReducer,historyStateFromDocument} from '../App';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {nkb120PlacementTrial,type NkbTrialRequest} from './nkb120PlacementTrial';
import {nkbTrialAuthoringDocument,prepareNkbTrialCommit} from './nkb120PlacementTransaction';
import {planningReferenceStatus} from './planningReservationReference';
import {nkb120Nominal} from './fixturePlacement';
import type {FloorplanDocument} from '../types';
const issued='2026-12-26T07:40:00.000Z';
async function setup(id:string){
 let doc:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return doc!==null;})).toBe(true);
 if(!doc)throw Error('sample failed');
 const initial=historyStateFromDocument(doc),h0={past:[],present:initial,future:[],lastKey:null,lastTime:0};
 const request:NkbTrialRequest={activeLevelId:'level_ground',gapKey:'bread1',rotationDeg:180,readOnly:false};
 const current=nkbTrialAuthoringDocument(initial,issued),preview=nkb120PlacementTrial(current,request);
 if(preview.state!=='preview-only')throw Error(preview.reason);
 const action={type:'commitNkbPlacementTrial' as const,requestId:1,expectedHistory:h0,issuedUpdatedAt:issued,request,preview,fixtureId:'fix_nkb_trial_1'};
 return {h0,initial,current,request,preview,action};
}
describe('NKB explicit real fixture trial: exact single history transaction',()=>{
 it.each(['bakery','bakery-nkb120-display-trial'])('one trial only, old objects and gaps unchanged; native link reuse, Undo and Redo %s',async id=>{
  const {h0,initial,current,request,preview,action}=await setup(id),original=JSON.stringify(h0);
  const prepared=prepareNkbTrialCommit(current,request,preview,action.fixtureId);
  if(!prepared.ok)throw Error(prepared.issue);
  const h1=historyReducer(h0,action);expect(h1.nkbTrialReceipt).toEqual({requestId:1,ok:true,fixtureId:action.fixtureId});
  expect(h1.past).toEqual([initial]);expect(h1.future).toEqual([]);expect(h1.lastKey).toBeNull();
  expect(h1.present.fixtures).toEqual(prepared.patch.fixtures);expect(h1.present.fixtures.slice(0,-1)).toEqual(initial.fixtures);
  expect(h1.present.fixtureTypes.slice(0,-1)).toEqual(initial.fixtureTypes);
  expect(h1.present.assets.slice(0,initial.assets.length)).toEqual(initial.assets);
  expect(h1.present.assets.length-initial.assets.length).toBe(id==='bakery'?1:0);
  for(const key of ['project','levels','walls','openings','ceilings','zones','obstacles','materials','verticalConnections','underlays','viewSettings']as const)expect(h1.present[key]).toBe(initial[key]);
  const f=h1.present.fixtures.at(-1)!;expect(nkb120Nominal(f)).toBe(true);expect(f).toMatchObject({id:action.fixtureId,fixtureTypeId:'type_'+action.fixtureId,x:.45,y:6.525,rotation:180,width:1.2,depth:.6,height:1.5,placementMode:'floor'});expect(f.unitCostYen).toBeUndefined();
  expect(h1.present.fixtureTypes.at(-1)!.assetModelId).toMatch(/^builtin-aichi-display-nkb120/);
  expect(planningReferenceStatus(nkbTrialAuthoringDocument(h1.present,issued))).toBe('edited-layout');
  expect(initial.project.planningReference!.gaps.every(g=>g.state==='unplaced-reference')).toBe(true);
  expect(JSON.stringify(h0)).toBe(original);
  const undo=historyReducer(h1,{type:'undo'});expect(undo.present).toBe(initial);
  expect(historyReducer(undo,{type:'redo'}).present).toBe(h1.present);
  expect(historyReducer(undo,{...action,expectedHistory:h0,requestId:2}).nkbTrialReceipt?.ok).toBe(false);
 });
 it('stale CAS, same-turn repeat, forged preview, readonly and old UID fail without history step',async()=>{
  const {h0,initial,action}=await setup('bakery');
  const changed=historyReducer(h0,{type:'commit',next:{...initial,project:{...initial.project,notes:'別編集'}}});
  const stale=historyReducer(changed,action);expect(stale.present).toBe(changed.present);expect(stale.past).toBe(changed.past);expect(stale.nkbTrialReceipt?.ok).toBe(false);
  const first=historyReducer(h0,action),repeat=historyReducer(first,{...action,requestId:2});expect(repeat.present).toBe(first.present);expect(repeat.past).toBe(first.past);expect(repeat.nkbTrialReceipt?.ok).toBe(false);
  for(const a of [{...action,request:{...action.request,readOnly:true}},{...action,issuedUpdatedAt:'2026-12-20T00:00:00Z'},{...action,fixtureId:initial.fixtures[0]!.id},{...action,request:{...action.request,rotationDeg:90}},{...action,preview:{...action.preview,fingerprint:'forged'}}]){
   const rejected=historyReducer(h0,a);expect(rejected.present).toBe(initial);expect(rejected.past).toBe(h0.past);expect(rejected.nkbTrialReceipt?.ok).toBe(false);
  }
 });
});
