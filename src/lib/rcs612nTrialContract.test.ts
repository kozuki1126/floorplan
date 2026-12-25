// Candidate tests only, no test execution or authentication claim.
import {describe,it,expect} from 'vitest';
import type {Fixture,FixtureTypeDefinition,AssetModel} from '../types';
import type {VerifiedNativeAsset} from './verifiedImportRegistry';
import {RCS612N_TRIAL} from './rcs612nTrialDescriptor';
const FLOOR_TRIAL_EXAMPLES=[RCS612N_TRIAL];
import {nominalTrial,exactTrialAdmission,rejectTrialSupport} from './rcs612nTrialContract';
describe.each(FLOOR_TRIAL_EXAMPLES)('floor trial $key exact negative cases',c=>{
 const [w,d,h]=c.closedModelMm.map(x=>x/1000);
 const f={id:'trial',fixtureTypeId:'type',assetPresetId:c.presetId,shapeKey:c.shapeKey,manufacturer:c.maker,model:c.model,sourceUrl:c.sourceUrl,kind:c.kind,levelId:'ground',placementMode:'floor',phase:'new',width:w,depth:d,height:h,x:0,y:0,rotation:0,locked:false,color:'#777',name:'trial'} as Fixture;
 const n=c.lods.near,token=c.presetId+'-'+c.revision+'-near-'+n.sha256.slice(0,12);
 const t:FixtureTypeDefinition={id:'type',name:'trial',manufacturer:c.maker,model:c.model,width:w,depth:d,height:h,assetModelId:'builtin-'+token,frontClearance:0,sideClearance:0,utilities:[]};
 const a:AssetModel={id:'builtin-'+token,name:'trial',storageKey:'builtin:'+token,mimeType:'model/gltf-binary',byteLength:n.bytes,updatedAt:'2026-12-26T00:00:00.000Z'};
 const v={presetId:c.presetId,revision:c.revision,lod:'near',sha256:n.sha256,byteLength:n.bytes,placementMode:'floor',dimensionsMm:{width:c.closedModelMm[0],depth:c.closedModelMm[1],height:c.closedModelMm[2]}} as VerifiedNativeAsset;
 const admit=(x=f,y=t,z=a,m:VerifiedNativeAsset|undefined=v,fs:readonly Fixture[]=[f])=>exactTrialAdmission(c,x,y,z,m,['ground'],fs);
 it('positive metadata exact only',()=>expect(admit()).toBe(true));
 it('wrong source/model/identity/size',()=>{
  for(const x of [{sourceUrl:'https://example.invalid'}, {sourceUrl:undefined},{manufacturer:'wrong'},{model:'wrong'},{assetPresetId:'wrong'},{shapeKey:'wrong'},{kind:'chair'},{height:h+.000000001},{width:w+.000000001},{depth:d+.000000001}])expect(nominalTrial(c,{...f,...x}as Fixture,['ground'])).toBe(false);
 });
 it('reject host/support/adjustment/ownership/number/demolish',()=>{
  for(const x of [{placementMode:'surface'},{placementMode:undefined},{hostWallId:'wall'},{hostWallSide:1},{supportFixtureId:'parent'},{wallMountBaseElevation:0},{adjustment:{kind:'custom-dimension',reason:'override'}},{levelId:'wrong'},{levelId:''},{rotation:Infinity},{x:NaN},{phase:'demolish'}])expect(nominalTrial(c,{...f,...x}as Fixture,['ground'])).toBe(false);
 });
 it('reject wrong MIME/length/storage/hash/LOD',()=>{
  expect(admit(f,t,{...a,mimeType:'image/png'})).toBe(false);expect(admit(f,t,{...a,byteLength:n.bytes+1})).toBe(false);expect(admit(f,t,{...a,storageKey:'wrong'})).toBe(false);
  for(const x of [{lod:'mid'},{lod:'far'},{sha256:'wrong'},{revision:'0.1.1'},{dimensionsMm:{...v.dimensionsMm,height:v.dimensionsMm.height+1}},{placementMode:'wall'}])expect(admit(f,t,a,{...v,...x}as VerifiedNativeAsset)).toBe(false);
  expect(exactTrialAdmission(c,f,t,a,undefined,['ground'],[f])).toBe(false);
 });
 it('reject stale type, child, both support alias directions',()=>{
  expect(admit(f,{...t,id:'wrong'})).toBe(false);expect(admit(f,t,a,v,[f,{...f,id:'child',supportFixtureId:f.id}])).toBe(false);
  expect(admit(f,t,a,v,[])).toBe(false);expect(admit(f,t,a,v,[f,{...f}])).toBe(false);
  for(const id of ['', ' ']){const x={...f,id};expect(admit(x,t,a,v,[x])).toBe(false);}
  expect(rejectTrialSupport(c,f,{assetPresetId:'other'})).toBe(true);expect(rejectTrialSupport(c,{assetPresetId:'other'},{shapeKey:f.shapeKey})).toBe(true);
 });
});
