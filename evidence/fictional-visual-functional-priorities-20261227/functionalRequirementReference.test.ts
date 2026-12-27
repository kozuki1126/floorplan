import {describe,it,expect} from 'vitest';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import type {Fixture,Zone} from '../types';
import {assessFunctionalRequirementReference,classifyFunctionalSourceReference,describeFunctionalRequirementSource} from './functionalRequirementReference';
const fixture=(id:string):Fixture=>({...createFixtureFromPreset(findAssetPreset(id)!,3,3),id:'f-'+id,phase:'new'});
const zone:Zone={id:'z',name:'reference',kind:'custom',levelId:'level_ground',x:0,y:0,width:6,depth:6,color:'#aaa',locked:false,required:false,notes:''};
const pick=(r:ReturnType<typeof assessFunctionalRequirementReference>)=>r.signals[0];
describe('functional reference evidence only; no legacy validation change or demand approval',()=>{
 it.each([
 ['maruzen-bs2-126n','sink','direct-source-body'],
 ['storeexpress-61-830-18-1-white-smalltop-open-h1100','checkout','partial-source-body'],
 ['storeexpress-61-838-6-1-black-flat-open-h910-reference','checkout','partial-source-body'],
 ['aichi-display-nkb120-back-open-box-shelf-reference','display','direct-source-body'],
 ['storeexpress-61-535-29-1-black-board-double','sales','partial-source-body'],
 ['storeexpress-61-651-3-4-black-net-double','sales','partial-source-body'],
 ['tanico-tre-pr-150','storage','direct-source-body'],
 ['panasonic-sar350tvc-open-three-shelf-glass-sides','dairy','direct-source-body'],
 ['panasonic-sar-es120fu-open-glass','dairy','direct-source-body'],
 ['galilei-mrs060fwsr2-15-closed-rear7435-reference','frozen','direct-source-body'],
 ['jcm-jcmc310-closed','frozen','direct-source-body'],
 ['galilei-mrs060fwsr2-15-closed-rear7435-reference','dairy','different-source-role'],
 ['jcm-jcmc310-closed','dairy','different-source-role'],
 ] as const)('exact sources separated from legacy heuristic %s %s', (id,req,signal)=>{
 const f=fixture(id),before=JSON.stringify(f),r=assessFunctionalRequirementReference(zone,req,[f]);
 expect(r).toMatchObject({state:'source-evidence-only',capacity:null,fulfillsDemand:false,installationVerified:false});
 expect(pick(r)).toMatchObject({fixtureId:f.id,signal,insideZone:true,reference:{state:'source-reference-only',capacity:null,fulfillsDemand:false,installationVerified:false}});
 expect(JSON.stringify(f)).toBe(before);
 });
 it('known dimensions are not scaled to generic minima',()=>{
 for(const [id,req] of [['maruzen-bs2-126n','sink'],['storeexpress-61-830-18-1-white-smalltop-open-h1100','checkout'],['aichi-display-nkb120-back-open-box-shelf-reference','display'],['panasonic-sar350tvc-open-three-shelf-glass-sides','dairy']] as const){
 expect(pick(assessFunctionalRequirementReference(zone,req,[fixture(id)]))?.legacyWouldRecognize).toBe(false);
 }});
 it('rejects altered identity, dimensions, source, host and phase',()=>{
 const f=fixture('aichi-display-nkb120-back-open-box-shelf-reference');
 for(const m of [{width:f.width+.0001},{sourceUrl:'https://example.invalid'},{model:'other'},{manufacturer:'other'},{kind:'custom' as const},{shapeKey:'shelf-open' as const},{phase:'demolish' as const},{supportFixtureId:'host'},{placementMode:'surface' as const},{x:NaN}]){
 expect(classifyFunctionalSourceReference({...f,...m}).state).toBe('identity-hold');
 }
 expect(classifyFunctionalSourceReference({...f,assetPresetId:undefined}).state).toBe('unknown-source');
 expect(assessFunctionalRequirementReference(zone,'display',[f,f])).toMatchObject({state:'identity-hold',signals:[]});
 expect(pick(assessFunctionalRequirementReference(zone,'display',[{...f,x:20}]))?.signal).toBe('outside-zone');
 expect(assessFunctionalRequirementReference(zone,'display',[{...f,levelId:'another'}]).signals).toEqual([]);
 expect(pick(assessFunctionalRequirementReference(zone,'display',[{...f,rotation:90}]))?.signal).toBe('direct-source-body');
 });
});

describe('source wording only; same legacy error retains its severity and score',()=>{
 it('mentions a sink body while preserving the unknown connection/capacity',()=>{
 const f=fixture('maruzen-bs2-126n'),b=JSON.stringify(f);
 expect(describeFunctionalRequirementSource({...zone,name:'厨房'},'equipment.fixture.required-kitchen-sink',[f])).toBe('「厨房」：資料一致のシンク本体あり・給排水／必要能力未確認（充足未判定）');
 expect(JSON.stringify(f)).toBe(b);
 });
 it('distinguishes partial POS and KZ hardware from shelf evidence',()=>{
 const cash=fixture('storeexpress-61-830-18-1-white-smalltop-open-h1100'),board=fixture('storeexpress-61-535-29-1-black-board-double'),nkb=fixture('aichi-display-nkb120-back-open-box-shelf-reference');
 expect(describeFunctionalRequirementSource(zone,'equipment.fixture.required-checkout',[cash])).toContain('レジ台あり・POS／必要能力未確認');
 expect(describeFunctionalRequirementSource(zone,'equipment.fixture.required-sales',[board])).toContain('陳列本体あり・追加棚／必要陳列量未確認');
 expect(describeFunctionalRequirementSource(zone,'equipment.fixture.required-sales',[board,nkb])).toContain('陳列什器・本体あり');
 });
 it('freezer is not a refrigerated case, missing or modified source retains the original message',()=>{
 const f=fixture('galilei-mrs060fwsr2-15-closed-rear7435-reference'),n=fixture('aichi-display-nkb120-back-open-box-shelf-reference');
 expect(describeFunctionalRequirementSource(zone,'equipment.fixture.required-dairy',[f])).toBeNull();
 expect(describeFunctionalRequirementSource(zone,'equipment.fixture.required-frozen',[f])).toContain('冷凍ケースあり');
 expect(describeFunctionalRequirementSource(zone,'equipment.fixture.required-display',[{...n,width:n.width+.0001}])).toBeNull();
 expect(describeFunctionalRequirementSource(zone,'equipment.fixture.required-display',[{...n,x:20}])).toBeNull();
 expect(describeFunctionalRequirementSource(zone,'equipment.fixture.required-display',[n,n])).toBeNull();
 expect(describeFunctionalRequirementSource(zone,'equipment.fixture.required-service',[n])).toBeNull();
 });
});
