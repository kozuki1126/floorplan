import { describe,expect,it } from 'vitest';
import type { Fixture, FixtureTypeDefinition, AssetModel, Zone, FloorplanDocument } from '../types';
import { diagnoseExactFixturePresence } from './fixturePresenceDiagnostic';
import { loadBusinessSample } from './businessSampleLibrary';
import { parseDocument } from './storage';
import { validateDesignScope } from './validate';

async function apparel(id='apparel-cutaway-checkout'):Promise<FloorplanDocument>{
 let doc:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return !!doc;})).toBe(true);
 if(!doc)throw Error('sample missing');
 return doc;
}

function setup(d:FloorplanDocument){
 const f=d.fixtures.find(f=>f.assetPresetId==='okamura-63y6am-za75')!;
 const z=d.zones.find(z=>z.kind==='storage')!;
 const t=d.fixtureTypes.find(t=>t.id===f.fixtureTypeId)!;
 const a=d.assets.find(a=>a.id===t.assetModelId)!;
 expect([f,z,t,a].every(Boolean)).toBe(true);
 return {f,z,t,a,check:(fixture:Fixture=f,zone:Zone=z,type:FixtureTypeDefinition=t,asset:AssetModel=a)=>
  diagnoseExactFixturePresence({...d,fixtures:d.fixtures.map(row=>row===f?fixture:row),
   zones:d.zones.map(row=>row===z?zone:row),fixtureTypes:d.fixtureTypes.map(row=>row===t?type:row),
   assets:d.assets.map(row=>row===a?asset:row)},fixture.id,zone.id)};
}
describe('exact source reference presence, diagnostic only',()=>{
 it.each(['apparel','apparel-smalltop-checkout','apparel-cutaway-checkout'])('finds only 1+9+1 actual references and changes no project nor validation: %s',async id=>{
  const d=await apparel(id),original=JSON.stringify(d);
  const baseline=validateDesignScope(d);
  const rows=d.fixtures.flatMap(f=>d.zones.flatMap(z=>diagnoseExactFixturePresence(d,f.id,z.id)??[]));
  expect(rows.filter(r=>r.zoneKind==='storage')).toHaveLength(1);
  expect(rows.filter(r=>r.zoneKind==='sales')).toHaveLength(9);
  expect(rows.filter(r=>r.zoneKind==='display')).toHaveLength(1);
  expect(rows).toHaveLength(11);
  expect(rows.every(r=>r.state==='document-reference-presence'&&!r.byteAuthentication&&!r.operationalCertification)).toBe(true);
  expect(rows.some(r=>r.presetId.includes('kallax')||r.zoneKind==='checkout')).toBe(false);
  expect(JSON.stringify(d)).toBe(original);
  expect(validateDesignScope(d)).toEqual(baseline);
  // The diagnostic has not changed legacy warnings; the actual true POS shortage stays.
  expect(baseline.result.issues.some(i=>i.ruleId==='equipment.fixture.required-checkout')).toBe(true);
  expect(baseline.result.issues.some(i=>i.ruleId==='equipment.fixture.required-storage')).toBe(true);
  expect(baseline.result.issues.some(i=>i.ruleId==='equipment.fixture.required-sales')).toBe(true);
  expect(baseline.result.issues.some(i=>i.ruleId==='equipment.fixture.required-display')).toBe(true);
 });
 it('fails closed on precision changes, different source, type, posture, floor or explicit adjustment',async()=>{
  const {f,check}=setup(await apparel());
  expect(check()).not.toBeNull();
  const edits:Partial<Fixture>[]=[
   {width:f.width+.0001},{depth:f.depth+.0001},{height:f.height!+.0001},{height:undefined},{height:NaN},
   {assetPresetId:'unknown'},{assetPresetId:undefined},{manufacturer:'foreign'},{model:'other'},{sourceUrl:'https://example.invalid'},
   {shapeKey:'shelf-glass'},{kind:'rack'},{placementMode:undefined},{placementMode:'surface'},
   {supportFixtureId:'missing'},{hostWallId:'a'},{hostWallSide:1},{wallMountBaseElevation:0},
   {phase:'demolish'},{fixtureTypeId:undefined},{fixtureTypeId:'unknown'},
   {levelId:'elsewhere'},{x:100},{rotation:NaN},{adjustment:{kind:'custom-dimension',reason:'test'}}
  ];
  for(const patch of edits)expect(check({...f,...patch}),JSON.stringify(patch)).toBeNull();
 });
 it('fails closed on missing/edited/duplicate metadata or wrong containment and role',async()=>{
  const d=await apparel(),{f,z,t,a,check}=setup(d);
  for(const edit of [{assetModelId:undefined},{assetModelId:'foreign'},{width:t.width+.0001},{model:'foreign'}])
   expect(check(f,z,{...t,...edit})).toBeNull();
  for(const edit of [{storageKey:'foreign'},{byteLength:a.byteLength+1},{mimeType:'image/png' as const},{id:'foreign'}])
   expect(check(f,z,t,{...a,...edit})).toBeNull();
  expect(check(f,{...z,kind:'display'})).toBeNull();
  expect(check(f,{...z,levelId:'other'})).toBeNull();
  expect(check(f,{...z,x:100})).toBeNull();
  expect(check(f,{...z,polygon:[{x:0,y:0},{x:.1,y:0},{x:0,y:.1}]})).toBeNull();
  for(const edit of [
   {fixtures:[...d.fixtures,{...f}]},{zones:[...d.zones,{...z}]},{fixtureTypes:[...d.fixtureTypes,{...t}]},
   {assets:[...d.assets,{...a}]},{assets:[...d.assets,{...a,id:'another'}]},{assets:undefined},{fixtureTypes:undefined}
  ]) expect(diagnoseExactFixturePresence({...d,...edit},f.id,z.id)).toBeNull();
 });
});
