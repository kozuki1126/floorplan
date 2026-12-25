import {describe,it,expect} from 'vitest';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {FAST_BUILTIN_PREVIEW_BUDGET,planFastBuiltinFixtureImports} from '../components/ThreePreview';
import {inspectExactAtomicRosterPilot,exactAtomicRosterPilotStillCurrent} from './exactAtomicRosterPilot';
async function setup(id='bakery-nkb120-display-trial'){
 let parsed:ReturnType<typeof parseDocument>=null;
 expect(await loadBusinessSample(id,false,raw=>{parsed=parseDocument(raw);return true;})).toBe(true);
 if(!parsed)throw Error('missing actual sample');
 const source=parsed as NonNullable<ReturnType<typeof parseDocument>>;
 const activeLevelId=source.levels[0].id;
 const plan=planFastBuiltinFixtureImports(source.fixtures,source.fixtureTypes,source.assets,activeLevelId,{walls:source.walls,levels:source.levels,ceilings:source.ceilings,openings:source.openings,defaultStoreyHeight:source.project.ceilingHeight});
 return {source,plan,activeLevelId,budget:FAST_BUILTIN_PREVIEW_BUDGET,experimentEnabled:true};
}
describe('unconnected default-off complete atomic roster pilot',()=>{
 it('never admits without explicit experiment enable',async()=>{
  const v=await setup();expect(inspectExactAtomicRosterPilot({...v,experimentEnabled:undefined})).toBeNull();expect(inspectExactAtomicRosterPilot({...v,experimentEnabled:false})).toBeNull();
 });
 it.each([['bakery',8,254016],['bakery-workline-width-variants',10,281120],['bakery-nkb120-display-trial',11,336412]] as const)('uses the frozen actual %s source and existing planner',async(id,count,bytes)=>{
  const v=await setup(id);
  expect(v.source.fixtures).toHaveLength(count);expect(v.plan.requests).toHaveLength(count);
  expect(v.plan.requests.reduce((n,r)=>n+(r.asset?.byteLength??0),0)).toBe(bytes);
  const lease=inspectExactAtomicRosterPilot(v);expect(lease).not.toBeNull();expect(exactAtomicRosterPilotStillCurrent(lease!,v)).toBe(true);
 });
 it.each(['skip','dup-plan','dup-fixture','missing','extra','twelve','support','host','adjustment','nonfloor','offlevel','wronglevel','multi-level','phase','shape','source','sku','kind','size','type-size','near-key','near-byte','far-key','far-byte','far-id','type-link','duplicate-type','duplicate-asset','cloned-fixture','cloned-type','budget','nonfinite','color'] as const)('rejects %s, never changes existing direct path',async mode=>{
  const v=await setup(),{plan,source}=v,r=plan.requests[0],f=r.fixture,t=r.type,near=source.assets.find(a=>a.id===t.assetModelId)!;
  switch(mode){
   case 'skip':plan.budgetSkippedFixtureIds.push('unknown');break;
   case 'dup-plan':plan.duplicateFixtureIds.push(f.id);break;
   case 'dup-fixture':source.fixtures[1]=f;break;
   case 'missing':plan.requests.pop();break;
   case 'extra':source.fixtures.push({...f,id:'extra'});break;
   case 'twelve':source.fixtures.push({...f,id:'extra'});plan.requests.push({...r,fixture:source.fixtures.at(-1)!});break;
   case 'support':f.supportFixtureId='other';break;
   case 'host':f.hostWallId='unknown';break;
   case 'adjustment':f.adjustment={kind:'custom-dimension',reason:'test'};break;
   case 'nonfloor':f.placementMode='surface';break;
   case 'offlevel':f.levelId='unseen';break;
   case 'wronglevel':v.activeLevelId='unseen';break;
   case 'multi-level':source.levels.push({...source.levels[0],id:'level_extra'});break;
   case 'phase':f.phase='existing';break;
   case 'shape':expect(f.shapeKey).not.toBe('worktable-open');f.shapeKey='worktable-open';break;
   case 'source':f.sourceUrl='https://example.invalid/';break;
   case 'sku':f.model='different';break;
   case 'kind':f.kind='table2';break;
   case 'size':f.width+=.001;break;
   case 'type-size':t.height+=.001;break;
   case 'near-key':source.assets[source.assets.indexOf(near)]={...near,storageKey:'external'};break;
   case 'near-byte':source.assets[source.assets.indexOf(near)]={...near,byteLength:near.byteLength+1};break;
   case 'far-key':r.asset={...r.asset!,storageKey:'external'};break;
   case 'far-byte':r.asset={...r.asset!,byteLength:r.asset!.byteLength+1};break;
   case 'far-id':r.asset={...r.asset!,id:'external'};break;
   case 'type-link':t.assetModelId='external';break;
   case 'duplicate-type':source.fixtureTypes.push({...t});break;
   case 'duplicate-asset':source.assets.push({...near});break;
   case 'cloned-fixture':r.fixture={...f};break;
   case 'cloned-type':r.type={...t};break;
   case 'budget':expect(inspectExactAtomicRosterPilot({...v,budget:{...v.budget,draws:101}})).toBeNull();return;
   case 'nonfinite':f.rotation=NaN;break;
   case 'color':f.color='#ff0000';break;
  }
  expect(inspectExactAtomicRosterPilot(v)).toBeNull();
 });
 it('invalidates a lease under geometry edits, changed source references or plan identity even if the new roster is otherwise exact',async()=>{
  const v=await setup(),lease=inspectExactAtomicRosterPilot(v)!;expect(lease).not.toBeNull();
  expect(exactAtomicRosterPilotStillCurrent(lease,{...v,plan:{...v.plan}})).toBe(false);
  expect(exactAtomicRosterPilotStillCurrent(lease,{...v,source:{...v.source,fixtures:[...v.source.fixtures]}})).toBe(false);
  v.source.fixtures[0].x+=.001;expect(inspectExactAtomicRosterPilot(v)).not.toBeNull();expect(exactAtomicRosterPilotStillCurrent(lease,v)).toBe(false);
 });
});
