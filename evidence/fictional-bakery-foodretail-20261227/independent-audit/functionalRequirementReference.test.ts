import {describe,it,expect} from 'vitest';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import type {Fixture,Zone} from '../types';
import {assessFunctionalRequirementReference,classifyFunctionalSourceReference} from './functionalRequirementReference';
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
