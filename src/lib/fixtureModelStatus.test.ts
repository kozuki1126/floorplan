import {describe,it,expect} from 'vitest';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from './builtinAssets';
import {inspectFixtureModelReference,modelStatusMm} from './fixtureModelStatus';

const support={...createFixture('counter',2,2),id:'table',width:1.2,depth:1.2,height:.85,x:1.4,y:1.4,rotation:0};
const ids=['maruzen-meg066','maruzen-bs2-126n','storeexpress-lateral-showcase-90-180'] as const;
function setup(id:string){
 const asset=builtinAssetForPreset(id)!;
 const f={...createFixtureFromPreset(findAssetPreset(id)!,2,2),id,fixtureTypeId:'type',...(id===ids[0]?{supportFixtureId:support.id}:{})};
 return {f,asset,state:{fixtures:[support,f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset]}};
}
describe('selected fixture model reference comparison (metadata only)',()=>{
 it.each(ids)('shows exact registered shape, dimensions and separate placement for %s, without modifying the document',id=>{
  const {f,state}=setup(id),before=JSON.stringify(state),result=inspectFixtureModelReference(f,state)!;
  expect(result.registrationStatus).toBe('matched');expect(result.dimensionStatus).toBe('exact');expect(result.referenceConditionsMatch).toBe(true);
  expect(result.rows.map(r=>r.deltaMm)).toEqual([0,0,0]);expect(result.registration).toContain('登録参照');
  expect(result.placement).toContain(id===ids[0]?'幾何条件一致':'現地設置は未確認');expect(JSON.stringify(state)).toBe(before);
 });
 it.each(ids)('reports edited dimensions and signed deltas when %s no longer matches registered outer dimensions',id=>{
  const {f,state}=setup(id);
  const edited={...f,width:f.width+.025,depth:f.depth-.0025,height:f.height!+.010};
  const changed={...state,fixtures:[support,edited]},before=JSON.stringify(changed),status=inspectFixtureModelReference(edited,changed)!;
  expect(status.registrationStatus).toBe('matched');expect(status.dimensionStatus).toBe('mismatch');expect(status.referenceConditionsMatch).toBe(false);
  expect(status.rows.map(r=>r.deltaMm)).toEqual([25,-2.5,10]);
  expect(status.rows[0].registeredMm).toBe(f.width*1000);expect(status.rows[0].editedMm).toBeCloseTo(edited.width*1000,6);
  expect(JSON.stringify(changed)).toBe(before);
 });
 it('separates nonzero ≤1mm native tolerance from exact nominal equality and missing height',()=>{
  const {f,state}=setup(ids[1]),within={...f,width:f.width+.001,depth:f.depth-.0005};
  const status=inspectFixtureModelReference(within,state)!;expect(status.dimensionStatus).toBe('within-tolerance');expect(status.rows.map(r=>r.deltaMm)).toEqual([1,-.5,0]);expect(status.referenceConditionsMatch).toBe(true);
  expect(inspectFixtureModelReference({...within,width:f.width+.0011},state)?.dimensionStatus).toBe('mismatch');
  expect(inspectFixtureModelReference({...f,height:undefined},state)?.dimensionStatus).toBe('unknown');
 });
 it('distinguishes old generic and unassigned/unknown metadata from present exact built-in registration',()=>{
  const {f,state,asset}=setup(ids[2]),legacy={...f,shapeKey:'shelf-glass' as const,fixtureTypeId:undefined};
  const old=inspectFixtureModelReference(legacy,{...state,fixtures:[legacy],fixtureTypes:[],assets:[]})!;
  expect(old.registrationStatus).toBe('unassigned');expect(old.shape).toContain('旧汎用形状');expect(old.dimensionStatus).toBe('exact');expect(old.referenceConditionsMatch).toBe(false);
  const forged={...state,assets:[{...asset,byteLength:asset.byteLength+1}]};expect(inspectFixtureModelReference(f,forged)?.registrationStatus).toBe('invalid');
  expect(inspectFixtureModelReference(f,{...state,assets:[]})?.registrationStatus).toBe('invalid');
  expect(inspectFixtureModelReference(f,{...state,assets:[asset,asset]})?.registrationStatus).toBe('invalid');
  expect(inspectFixtureModelReference(f,{...state,assets:[asset,{...asset,id:'duplicate-key'}]})?.registrationStatus).toBe('invalid');
  const noPreset=inspectFixtureModelReference({...f,assetPresetId:undefined},state)!;expect(noPreset.registrationStatus).toBe('matched');expect(noPreset.registration).toContain('未指定');expect(noPreset.referenceConditionsMatch).toBe(false);
  const missingType=inspectFixtureModelReference(f,{...state,fixtureTypes:[]})!;expect(missingType.registrationStatus).toBe('invalid');
  const foreign=builtinAssetForPreset(ids[0])!;expect(inspectFixtureModelReference(f,{...state,fixtureTypes:[{...state.fixtureTypes[0],assetModelId:foreign.id}],assets:[foreign]})?.registration).toContain('プリセットが不一致');
  const imported={...asset,id:'external',storageKey:'indexeddb:user-file'};expect(inspectFixtureModelReference(f,{...state,fixtureTypes:[{...state.fixtureTypes[0],assetModelId:imported.id}],assets:[imported]})?.registrationStatus).toBe('external');
 });
 it('reports actual geometric support mismatch separately from exact registered dimensions, without engineering certification',()=>{
  const {f,state}=setup(ids[0]),missing={...f,supportFixtureId:undefined};
  const result=inspectFixtureModelReference(missing,{...state,fixtures:[missing]})!;
  expect(result.dimensionStatus).toBe('exact');expect(result.placement).toContain('支持面が未確認');expect(result.referenceConditionsMatch).toBe(false);
  const floor={...f,placementMode:'floor' as const,supportFixtureId:undefined};expect(inspectFixtureModelReference(floor,state)?.placement).toContain('設置方式不一致');
  expect(inspectFixtureModelReference({...f,phase:'demolish'},state)?.referenceConditionsMatch).toBe(false);
 });
 it('uses an exact registered historical revision rather than assuming the latest near item',()=>{
  const {f,state}=setup('hoshizaki-hr75bt3'),far=builtinAssetForPreset('hoshizaki-hr75bt3','far','0.1.1')!;
  const result=inspectFixtureModelReference(f,{...state,fixtureTypes:[{...state.fixtureTypes[0],assetModelId:far.id}],assets:[far]})!;
  expect(result.registrationStatus).toBe('matched');expect(result.reference).toContain('v0.1.1 far');
 });
 it('formats exact millimeter deltas and explicit unknowns',()=>{
  expect(modelStatusMm(25,true)).toBe('+25');expect(modelStatusMm(-2.5,true)).toBe('−2.5');expect(modelStatusMm(0,true)).toBe('0');expect(modelStatusMm(null)).toBe('—');expect(modelStatusMm(.12345,true)).toBe('+0.123');
 });
});
