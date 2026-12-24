import {describe,it,expect} from 'vitest';
import {createFixtureFromPreset,findAssetPreset,FIXTURE_ASSET_PRESETS,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {createFixture} from '../data/fixtures';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset,builtinManifestForPreset} from './builtinAssets';
import {planWallFixturePlacement} from './fixturePlacement';
import type {Wall} from '../types';
import {inspectFixtureModelReference,modelStatusMm,summarizeFixtureModelReference} from './fixtureModelStatus';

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


describe('compact summary keeps important warnings outside optional detail disclosure',()=>{
 it('summarizes exact nominal linked dimensions without a warning delta',()=>{
  const {f,state}=setup(ids[0]),summary=summarizeFixtureModelReference(inspectFixtureModelReference(f,state)!);
  expect(summary).toMatchObject({attention:false,dimensionLine:'登録外形一致：600×630×400 mm',deltaLine:null,showPlacement:false,showShape:false,showRegistration:true});
 });
 it('keeps out-of-tolerance signed differences and within-tolerance differences visible',()=>{
  const {f,state}=setup(ids[1]),edited={...f,width:f.width+.025,depth:f.depth-.0025};
  const summary=summarizeFixtureModelReference(inspectFixtureModelReference(edited,state)!);
  expect(summary.attention).toBe(true);expect(summary.dimensionLine).toContain('寸法不一致');expect(summary.deltaLine).toBe('編集差：幅 +25 mm / 奥行 −2.5 mm');
  const close=summarizeFixtureModelReference(inspectFixtureModelReference({...f,width:f.width+.0005},state)!);
  expect(close.attention).toBe(true);expect(close.dimensionLine).toContain('許容範囲内');expect(close.deltaLine).toContain('+0.5 mm');
 });
 it('keeps missing support, unassigned identity and old shape warnings visible when dimensions are exact',()=>{
  const {f,state}=setup(ids[0]),unsupported={...f,supportFixtureId:undefined};
  const s=summarizeFixtureModelReference(inspectFixtureModelReference(unsupported,{...state,fixtures:[unsupported]})!);
  expect(s).toMatchObject({attention:true,showPlacement:true,showRegistration:true});
  const l=setup(ids[2]),old={...l.f,shapeKey:'shelf-glass' as const,fixtureTypeId:undefined};
  const v=summarizeFixtureModelReference(inspectFixtureModelReference(old,{...l.state,fixtureTypes:[],assets:[],fixtures:[old]})!);
  expect(v).toMatchObject({attention:true,showRegistration:true,showShape:true});
 });
});


it('distinguishes Nocria X body D396 from installed drawing D401, old generic shape and wall-host geometry without editing the layout',()=>{
 const {f,state}=setup('fujitsu-as-x404r2');const wall:Wall={id:'wall-x',name:'壁',levelId:f.levelId,start:{x:0,y:1},end:{x:6,y:1},thickness:.1,height:3.2,baseOffset:0,phase:'new',locked:false};
 const mounted=planWallFixturePlacement(f,wall,3.2)!;const mountedState={...state,fixtures:[mounted]};const before=JSON.stringify(mountedState);
 const status=inspectFixtureModelReference(mounted,mountedState,{storeyHeight:3.2,walls:[wall]})!;
 expect(status.dimensionStatus).toBe('exact');expect(status.placementStatus).toBe('matched');expect(status.shapeStatus).toBe('matched');expect(status.referenceConditionsMatch).toBe(true);
 expect(status.rows.map(r=>r.registeredMm)).toEqual([798,396,293]);expect(status.referenceNote).toContain('据付図D401mm');
 const different={...mounted,depth:.401},edited=inspectFixtureModelReference(different,{...state,fixtures:[different]},{storeyHeight:3.2,walls:[wall]})!;
 expect(edited.dimensionStatus).toBe('mismatch');expect(edited.rows[1].deltaMm).toBe(5);expect(summarizeFixtureModelReference(edited).showReferenceNote).toBe(true);
 const legacy={...mounted,shapeKey:'aircon-wall' as const,model:'AS-X404R2-W',fixtureTypeId:undefined};
 const old=inspectFixtureModelReference(legacy,{...state,fixtures:[legacy],fixtureTypes:[],assets:[]},{storeyHeight:3.2,walls:[wall]})!;
 expect(old.shapeStatus).toBe('legacy');expect(old.registrationStatus).toBe('unassigned');expect(summarizeFixtureModelReference(old)).toMatchObject({showShape:true,showReferenceNote:true});
 const missing=inspectFixtureModelReference(mounted,mountedState,{storeyHeight:3.2,walls:[]})!;
 expect(missing.placementStatus).toBe('unconfirmed');expect(summarizeFixtureModelReference(missing).showPlacement).toBe(true);
 expect(JSON.stringify(mountedState)).toBe(before);
});


describe('profile-less exact SANDSBERG default shape reference only',()=>{
 const id='ikea-sandsberg-chair-80605430-black';
 it('audits profile-less registered near catalog candidates without allowing future unidentified defaults',()=>{
  const profileless=FIXTURE_ASSET_PRESETS.filter(p=>builtinManifestForPreset(p.id)&&!resolveAssetRenderProfile(p.id)?.shapeKey).map(p=>p.id);
  expect(profileless).toEqual([id]);
 });
 it('recognizes exact metadata and authored default chair (no shapeKey), not a visual/installation credential',()=>{
  const {f,state}=setup(id),before=JSON.stringify(state),status=inspectFixtureModelReference(f,state)!;
  expect(f.shapeKey).toBeUndefined();expect(f.kind).toBe('chair');expect(f.placementMode).toBeUndefined();
  expect(status).toMatchObject({registrationStatus:'matched',dimensionStatus:'exact',placementStatus:'matched',shapeStatus:'matched',referenceConditionsMatch:true});
  expect(status.shape).toContain('既定の椅子形状参照が一致');expect(status.shape).toContain('専用形状指定なし');
  expect(status.rows.map(r=>r.registeredMm)).toEqual([390,470,770]);expect(summarizeFixtureModelReference(status).attention).toBe(false);
  expect(JSON.stringify(state)).toBe(before);
 });
 it('keeps unassigned, foreign/forged references and incorrect identity/shape fail-closed',()=>{
  const {f,state,asset}=setup(id);
  const unassigned={...f,fixtureTypeId:undefined};
  const un=inspectFixtureModelReference(unassigned,{...state,fixtureTypes:[],assets:[]})!;
  expect(un.registrationStatus).toBe('unassigned');expect(un.shapeStatus).toBe('matched');expect(un.referenceConditionsMatch).toBe(false);expect(summarizeFixtureModelReference(un).attention).toBe(true);
  const invalid=inspectFixtureModelReference(f,{...state,assets:[{...asset,byteLength:asset.byteLength+1}]})!;
  expect(invalid.registrationStatus).toBe('invalid');expect(invalid.referenceConditionsMatch).toBe(false);
  for(const altered of [{...f,kind:'custom' as const},{...f,model:'SANDSBERG other'},{...f,manufacturer:'other'},{...f,shapeKey:'chair-counter-high' as const}]){
   const status=inspectFixtureModelReference(altered,state)!;
   expect(status.shapeStatus).toBe('mismatch');expect(status.referenceConditionsMatch).toBe(false);expect(summarizeFixtureModelReference(status).showShape).toBe(true);
  }
 });
 it('keeps resized, non-floor, unsupported and demolished conditions independent of default shape',()=>{
  const {f,state}=setup(id),changed={...f,width:.415},status=inspectFixtureModelReference(changed,state)!;
  expect(status.shapeStatus).toBe('matched');expect(status.dimensionStatus).toBe('mismatch');expect(status.rows[0].deltaMm).toBe(25);
  expect(status.referenceConditionsMatch).toBe(false);expect(summarizeFixtureModelReference(status).deltaLine).toContain('+25 mm');
  const tolerance=inspectFixtureModelReference({...f,width:.3905},state)!;
  expect(tolerance.dimensionStatus).toBe('within-tolerance');expect(tolerance.referenceConditionsMatch).toBe(true);
  for(const altered of [{...f,placementMode:'surface' as const},{...f,supportFixtureId:'other'},{...f,hostWallId:'wall'},{...f,phase:'demolish' as const}]){
   const mismatch=inspectFixtureModelReference(altered,state)!;expect(mismatch.shapeStatus).toBe('matched');expect(mismatch.placementStatus).toBe('unconfirmed');expect(mismatch.referenceConditionsMatch).toBe(false);
  }
 });
 it('retains all historical exact near chairs and does not soften dedicated legacy profiles',()=>{
  const {f,state}=setup(id);
  for(const revision of ['0.1.2','0.1.3']){
   const asset=builtinAssetForPreset(id,'near',revision)!;
   const result=inspectFixtureModelReference(f,{...state,fixtureTypes:[{...state.fixtureTypes[0],assetModelId:asset.id}],assets:[asset]})!;
   expect(result.reference).toContain('v'+revision);expect(result.referenceConditionsMatch).toBe(true);
  }
  for(const [preset,shape]of [['fujitsu-as-x404r2','aircon-wall'],['storeexpress-lateral-showcase-90-180','shelf-glass'],['teraoka-webspeeza-sl-s','pos-self-checkout']]as const){
   const {f,state}=setup(preset),old={...f,shapeKey:shape};
   const status=inspectFixtureModelReference(old,state)!;
   expect(status.registrationStatus).toBe('matched');expect(['legacy','mismatch']).toContain(status.shapeStatus);expect(status.referenceConditionsMatch).toBe(false);
  }
 });
});

it('distinguishes MSHC exact registered installed-reference envelope and old body-only shape, with fail-closed identity',()=>{
 const {f,state}=setup('maruzen-mshc30se-ramp-reference'),status=inspectFixtureModelReference(f,state)!;
 expect(status).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',shapeStatus:'matched',placementStatus:'matched'});
 expect(status.rows.map(r=>r.registeredMm)).toEqual([1350,1300,2000]);expect(status.referenceNote).toContain('本体D1000');
 const changed=inspectFixtureModelReference({...f,depth:1.325},state)!;
 expect(changed.dimensionStatus).toBe('mismatch');expect(changed.rows[1].deltaMm).toBe(25);expect(changed.referenceConditionsMatch).toBe(false);
 const half=inspectFixtureModelReference({...f,depth:1.3005},state)!;
 expect(half.dimensionStatus).toBe('mismatch');expect(half.rows[1].deltaMm).toBe(.5);expect(half.referenceConditionsMatch).toBe(false);
 for(const fake of [{...f,shapeKey:'cabinet-solid' as const},{...f,kind:'register' as const},{...f,model:'other'}]){
   expect(inspectFixtureModelReference(fake,state)?.shapeStatus).toBe('mismatch');expect(inspectFixtureModelReference(fake,state)?.referenceConditionsMatch).toBe(false);
 }
 const old={...f,assetPresetId:'maruzen-mshc-30se',shapeKey:'cabinet-solid' as const,depth:1,fixtureTypeId:undefined};
 const legacy=inspectFixtureModelReference(old,{...state,fixtureTypes:[],assets:[]})!;
 expect(legacy.registrationStatus).toBe('none');expect(legacy.referenceConditionsMatch).toBe(false);
});

it('XFX static direct-ceiling reference distinguishes registered exact data from unconfirmed host and edit',()=>{
 const {f,state}=setup('panasonic-xfx450denle9'),ceiling={id:'c',name:'ceiling',levelId:f.levelId,x:0,y:0,width:4,depth:4,elevation:2.4,thickness:.08,locked:false};
 const context={storeyHeight:3,ceilings:[ceiling]};
 expect(inspectFixtureModelReference(f,state,context)).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',shapeStatus:'matched',placementStatus:'matched'});
 expect(inspectFixtureModelReference(f,state,{storeyHeight:3,ceilings:[]})).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'exact',placementStatus:'unconfirmed'});
 expect(inspectFixtureModelReference({...f,width:1.2505},state,context)).toMatchObject({dimensionStatus:'mismatch',placementStatus:'unconfirmed',referenceConditionsMatch:false});
 for(const patch of [{kind:'aircon' as const},{model:'other'},{shapeKey:'aircon-cassette-panel' as const},{manufacturer:'other'}])
   expect(inspectFixtureModelReference({...f,...patch},state,context)).toMatchObject({shapeStatus:'mismatch',referenceConditionsMatch:false});
 expect(inspectFixtureModelReference(f,state,{...context,ceilings:[ceiling,{...ceiling,id:'duplicate'}]})).toMatchObject({placementStatus:'unconfirmed',referenceConditionsMatch:false});
});

it('QT300 geometric support remains distinct from exact static max-height model conditions',()=>{
 const {f,state}=setup('toshibatec-qt300-15-white-max419');
 const supported={...f,supportFixtureId:support.id},base={...state,fixtures:[support,supported]};
 expect(inspectFixtureModelReference(supported,base)).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',shapeStatus:'matched',placementStatus:'matched'});
 const resized={...supported,width:.3595},edited={...base,fixtures:[support,resized]};
 expect(inspectFixtureModelReference(resized,edited)).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch',placementStatus:'matched'});
 expect(inspectFixtureModelReference({...supported,supportFixtureId:undefined},base)).toMatchObject({referenceConditionsMatch:false,placementStatus:'unconfirmed'});
 for(const change of [{kind:'counter' as const},{manufacturer:'other'},{model:'other'},{shapeKey:'pos-compact' as const}])expect(inspectFixtureModelReference({...supported,...change},base)).toMatchObject({referenceConditionsMatch:false,shapeStatus:'mismatch'});
});

it('RFT exact registered new closed-envelope and geometric floor state are separate from arbitrary dimensions or external metadata',()=>{
 const {f,state}=setup('hoshizaki-rft120mtcj-handle476');expect(inspectFixtureModelReference(f,state)).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',shapeStatus:'matched',placementStatus:'matched'});
 expect(inspectFixtureModelReference({...f,depth:.4765},state)).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch'});
 for(const patch of [{shapeKey:'fridge-counter' as const},{kind:'counter' as const},{manufacturer:'other'},{model:'other'}])expect(inspectFixtureModelReference({...f,...patch},state)).toMatchObject({referenceConditionsMatch:false,shapeStatus:'mismatch'});
 expect(inspectFixtureModelReference({...f,hostWallSide:1},state)).toMatchObject({referenceConditionsMatch:false,placementStatus:'unconfirmed'});
});

it('SAR exact open-glass reference remains separate from generic and edited envelope',()=>{
 const {f,state}=setup('panasonic-sar-es120fu-open-glass');
 expect(inspectFixtureModelReference(f,state)).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',shapeStatus:'matched',placementStatus:'matched'});
 expect(inspectFixtureModelReference({...f,width:1.1705},state)).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch'});
 for(const patch of [{shapeKey:'showcase-island' as const},{kind:'counter' as const},{manufacturer:'other'},{model:'other'}])expect(inspectFixtureModelReference({...f,...patch},state)).toMatchObject({referenceConditionsMatch:false,shapeStatus:'mismatch'});
 expect(inspectFixtureModelReference({...f,hostWallSide:1},state)).toMatchObject({referenceConditionsMatch:false,placementStatus:'unconfirmed'});
});

it('MGTX nominal model matching never claims occupied envelope, visible exact caveat and strict resize',()=>{
 const {f,state}=setup('maruzen-mgtx126f-backguard1000'),status=inspectFixtureModelReference(f,state)!;
 expect(status).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',shapeStatus:'matched',placementStatus:'matched',dimensionScope:'nominal-body-with-fixed-backguard-front-projection-unverified'});
 expect(status.headline).toContain('全占有未確認');expect(status.referenceNote).toContain('実つまみ突出・全奥行・施工離隔未確認');
 const summary=summarizeFixtureModelReference(status);expect(summary.dimensionLine).toContain('登録公称参考一致');expect(summary.showReferenceNote).toBe(true);
 expect(inspectFixtureModelReference({...f,depth:.6005},state)).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch'});
 expect(inspectFixtureModelReference({...f,model:'MGTX-126E'},state)).toMatchObject({referenceConditionsMatch:false,shapeStatus:'mismatch'});
});

it('QT30H geometric support remains distinct from exact fixed18 model conditions',()=>{
 const {f,state}=setup('toshibatec-qt30h-12-black-18deg');
 const supported={...f,supportFixtureId:support.id},base={...state,fixtures:[support,supported]};
 expect(inspectFixtureModelReference(supported,base)).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',shapeStatus:'matched',placementStatus:'matched'});
 const resized={...supported,width:.2955},edited={...base,fixtures:[support,resized]};
 expect(inspectFixtureModelReference(resized,edited)).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch',placementStatus:'matched'});
 expect(inspectFixtureModelReference({...supported,supportFixtureId:undefined},base)).toMatchObject({referenceConditionsMatch:false,placementStatus:'unconfirmed'});
 for(const change of [{kind:'counter' as const},{manufacturer:'other'},{model:'other'},{shapeKey:'pos-flat' as const}])expect(inspectFixtureModelReference({...supported,...change},base)).toMatchObject({referenceConditionsMatch:false,shapeStatus:'mismatch'});
});


it('BILLY exact dedicated same-ID candidate and historic generic both keep mandatory anchoring caveat',()=>{
 const {f,state}=setup('ikea-billy-80-202');const exact=inspectFixtureModelReference(f,state)!;
 expect(exact).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',shapeStatus:'matched',anchoringRequired:true});expect(exact.referenceNote).toContain('壁への固定必須');expect(summarizeFixtureModelReference(exact).showReferenceNote).toBe(true);
 for(const old of [{...f,shapeKey:'shelf-open' as const,model:'BILLY 80×28×202'},{...f,shapeKey:undefined,model:undefined}]){const status=inspectFixtureModelReference(old,{...state,fixtures:[support,old]})!;expect(status).toMatchObject({referenceConditionsMatch:false,shapeStatus:'legacy',anchoringRequired:true});expect(status.referenceNote).toContain('壁への固定必須');expect(summarizeFixtureModelReference(status).showReferenceNote).toBe(true);}
 expect(inspectFixtureModelReference({...f,width:.8005},state)).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch',anchoringRequired:true});
});

it('MEHX closed-derived scope differs from actual installation envelope, all existing MGTX labels unaffected',()=>{
 const {f,state}=setup('maruzen-mehx-t126-closed632');const status=inspectFixtureModelReference(f,state)!;
 expect(status).toMatchObject({referenceConditionsMatch:true,dimensionStatus:'exact',dimensionScope:'derived-closed-body-with-handle-open-installation-clearance-unverified'});expect(status.headline).toContain('開扉・設置占有未確認');expect(status.referenceNote).toContain('1200×600×800mm');expect(summarizeFixtureModelReference(status).showReferenceNote).toBe(true);expect(summarizeFixtureModelReference(status).dimensionLine).toContain('登録閉扉参考一致');
 expect(inspectFixtureModelReference({...f,depth:.6325},state)).toMatchObject({referenceConditionsMatch:false,dimensionStatus:'mismatch'});
 const m=setup('maruzen-mgtx126f-backguard1000'),ms=inspectFixtureModelReference(m.f,m.state)!;expect(ms.dimensionScope).toBe('nominal-body-with-fixed-backguard-front-projection-unverified');expect(ms.headline).toContain('公称寸法モデル');
});
