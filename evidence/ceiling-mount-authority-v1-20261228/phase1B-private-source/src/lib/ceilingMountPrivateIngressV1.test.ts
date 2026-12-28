import {describe,it,expect} from 'vitest';
import type {Fixture,Level,Ceiling} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {xfxLightNominal} from './fixturePlacement';
import {hasUnsupportedCeilingMountDocument,rawContainsUnsupportedCeilingMount} from './ceilingMountIngressProtection';
import {parseDocument} from './storage';
import {makeCeilingMountHostSnapshot,type CeilingMountV1} from './ceilingMountReferenceV1';
import {classifyPrivateDescriptor,classifyPrivateMountRaw,resolvePrivateMountAuthority,type PrivateAuthority} from './ceilingMountPrivateIngressV1';
const level:Level={id:'ground',name:'Ground',elevation:3.2,height:2.8,locked:false};
const ceiling:Ceiling={id:'ceiling',name:'Private source host',levelId:'ground',x:0,y:0,width:9,depth:11.5,elevation:2.74,thickness:.06,locked:false};
const host=makeCeilingMountHostSnapshot(ceiling)!;
// Synthetic test-only hashes: no real source/model identity or registry admission asserted.
const identity={sourceIdentity:'a'.repeat(64),modelIdentity:'b'.repeat(64)};
const body={widthDmm:12500,depthDmm:2300,heightDmm:500,assetPresetId:'panasonic-xfx450denle9',assetVersion:'private-test-v1'};
const unknown={kind:'unknown'} as const;
const ref:CeilingMountV1={schemaVersion:1,host,body,basis:{kind:'ceiling-to-body-bottom',dropDmm:500},sourceRange:unknown,state:'authored-geometric-reference'};
const fixture:Fixture={...createFixtureFromPreset(findAssetPreset('panasonic-xfx450denle9')!,3,2),id:'xfx-private',levelId:'ground'};
const xfxAuthority:PrivateAuthority={supportsExplicitCeilingMount:true,body,sourceRange:unknown,method:'direct-contact',...identity,mountOccupancy:'unknown',fixtureIdentity:{kind:'custom',manufacturer:'パナソニック エレクトリックワークス',model:'XFX450DEN LE9',shapeKey:'linear-led-base-light-surface'}};
const native=(d:unknown=ref)=>({app:'floorplan',version:4,fixtures:[{...fixture,ceilingMountV1:d}]});
const raw=(o:unknown)=>JSON.stringify(o);
const check=(o:unknown,issue:string,kind:'autosave'|'snapshots'='autosave')=>{const bytes=raw(o);expect(classifyPrivateMountRaw(bytes,kind)).toEqual({status:'protected',raw:bytes,issue});};
const resolve=(d:unknown=ref,f=fixture,cs:readonly Ceiling[]=[ceiling],ls:readonly Level[]=[level],table:readonly PrivateAuthority[]=[xfxAuthority],witness=identity)=>resolvePrivateMountAuthority(f,d,ls,cs,table,witness);
describe('PRIVATE ceiling mount canonical classifier; no runtime admission',()=>{
 it('absence versus own null/undefined, unknown schema and malformed keys',()=>{
  expect(classifyPrivateDescriptor(fixture)).toEqual({status:'absent'});
  for(const [v,issue] of [[null,'malformed-descriptor'],[undefined,'explicit-undefined'],[{...ref,schemaVersion:2},'unknown-schema'],[{...ref,extra:true},'malformed-descriptor']])expect(classifyPrivateDescriptor({...fixture,ceilingMountV1:v})).toEqual({status:'protected',issue});
  expect(classifyPrivateMountRaw(raw({fixtures:[fixture],notes:'ceilingMountV1'}),'autosave')).toMatchObject({status:'legacy-declaration-absent'});
 });
 it('roundtrip canonical field order and exact original raw separately retained',()=>{
  const reordered={state:ref.state,sourceRange:ref.sourceRange,basis:ref.basis,body:ref.body,host:ref.host,schemaVersion:1};
  const source=JSON.stringify(native(reordered),null,2)+'\n';
  const p=classifyPrivateMountRaw(source,'autosave');
  expect(p.status).toBe('known-structural-protected');
  if(p.status!=='known-structural-protected')throw Error('test');
  expect(p.raw).toBe(source);expect(p.references).toHaveLength(1);expect(p.references[0].reference).toEqual(ref);
  const canonical=p.references[0].canonical;
  expect(classifyPrivateDescriptor({ceilingMountV1:JSON.parse(canonical)})).toEqual({status:'known-structural',reference:ref,canonical});
  expect(rawContainsUnsupportedCeilingMount(source,'autosave')).toBe(true);
  expect(hasUnsupportedCeilingMountDocument(native())).toBe(true);expect(parseDocument(source)).toBeNull();
 });
 it('escaped decoded property and duplicate keys (including ignored overwritten fixtures) are not lost',()=>{
  const source=raw(native()).replace('"ceilingMountV1"','"ceilingMount\\u00561"');
  expect(classifyPrivateMountRaw(source,'autosave')).toMatchObject({status:'known-structural-protected',raw:source});
  const dup=source.replace('"ceilingMount\\u00561":','"ceilingMountV1":null,"ceilingMount\\u00561":');
  expect(classifyPrivateMountRaw(dup,'autosave')).toEqual({status:'protected',raw:dup,issue:'duplicate-key'});
  const hidden=source.slice(0,-1)+',"fixtures":[]}';
  expect(classifyPrivateMountRaw(hidden,'autosave')).toEqual({status:'protected',raw:hidden,issue:'duplicate-key'});
 });
 it('ordinary duplicate with no declaration remains legacy classifier, future malformed or oversized input unclassified',()=>{
  expect(classifyPrivateMountRaw('{"x":1,"x":2}','autosave').status).toBe('legacy-declaration-absent');
  for(const s of ['{"fixtures":', ' '.repeat(8*1024*1024+1)])expect(classifyPrivateMountRaw(s,'autosave')).toEqual({status:'unclassified-protected',raw:s,issue:'malformed-or-budget'});
 });
 it('canonical negative zero and non-grid/reference schema are rejected without clamp',()=>{
  expect(classifyPrivateDescriptor({ceilingMountV1:{...ref,basis:{kind:'bottom-fl',bottomDmm:-0}}})).toEqual({status:'protected',issue:'noncanonical-value'});
  check(native({...ref,basis:{kind:'ceiling-to-body-bottom',dropDmm:500.1}}),'malformed-descriptor');
  check(native({...ref,schemaVersion:2}),'unknown-schema');
  check({...native(),version:3},'non-native-v4');
 });
 it('duplicate fixture identity and ignored body/snapshot siblings protect entire collection',()=>{
  check({...native(),fixtures:[...native().fixtures,...native().fixtures]},'fixture-identity');
  check({...native(),document:{}},'ambiguous-envelope');
  check({document:native(),fixtures:[fixture]},'ambiguous-envelope');
  check([{document:{},data:native()}],'ambiguous-envelope','snapshots');
  check([{document:native(),data:native()}],'ambiguous-envelope','snapshots');
  check([{document:native()},{document:native({...ref,schemaVersion:9})}],'unknown-schema','snapshots');
 });
 it('valid direct/wrapped native and snapshot envelope share exact structural reference, current runtime still protects',()=>{
  for(const [o,k] of [[{document:native()},'autosave'],[[{document:native()}],'snapshots'],[[{data:{document:native()}}],'snapshots'],[[native()],'snapshots']] as const){
   const s=raw(o);expect(classifyPrivateMountRaw(s,k)).toMatchObject({status:'known-structural-protected',raw:s,references:[{fixtureId:fixture.id,reference:ref}]});
   expect(rawContainsUnsupportedCeilingMount(s,k)).toBe(true);
  }
 });
 it('actual existing XFX stock dimensions/identity only; private direct-contact local FL and world offset exactly',()=>{
  expect(xfxLightNominal(fixture)).toBe(true);
  expect(resolve()).toEqual({status:'private-geometric-reference',fl:{bottomDmm:26900,topDmm:27400,dropDmm:500},worldBottomDmm:58900,sourceRangeStatus:'unknown',mountOccupancy:'unknown',installation:'unverified'});
  expect(resolve({...ref,basis:{kind:'bottom-fl',bottomDmm:26900}})).toEqual(resolve());
  expect(resolve({...ref,basis:{kind:'ceiling-to-body-bottom',dropDmm:501}})).toEqual({status:'protected',issue:'direct-contact-required',fl:null});
 });
 it('private authority absent, duplicate, wrong source/model or exact fixture key, body change, adjustment and stale host rejected',()=>{
  expect(resolve(ref,fixture,[ceiling],[level],[])).toMatchObject({status:'protected',issue:'asset-authority-missing'});
  expect(resolve(ref,fixture,[ceiling],[level],[xfxAuthority,xfxAuthority])).toMatchObject({status:'protected',issue:'asset-authority-missing'});
  expect(resolve(ref,fixture,[ceiling],[level],[xfxAuthority],{...identity,modelIdentity:'c'.repeat(64)})).toMatchObject({status:'protected',issue:'source-model-identity'});
  expect(resolve(ref,{...fixture,manufacturer:'forged'})).toMatchObject({status:'protected',issue:'fixture-source-identity'});
  expect(resolve(ref,{...fixture,height:.051})).toMatchObject({status:'protected',issue:'asset-body-mismatch'});
  expect(resolve(ref,{...fixture,adjustment:{kind:'custom-dimension',reason:'synthetic'}})).toMatchObject({status:'protected',issue:'adjusted-body'});
  expect(resolve(ref,fixture,[{...ceiling,elevation:2.741}])).toMatchObject({status:'protected',issue:'host-snapshot-stale'});
 });
 it('synthetic suspended boundary is distinct and never admits FYY or source geometry, unknown mount envelope not zero',()=>{
  const b={widthDmm:11560,depthDmm:2680,heightDmm:610,assetPresetId:'synthetic-private',assetVersion:'test-v1'};
  const f={...fixture,assetPresetId:b.assetPresetId,width:1.156,depth:.268,height:.061};
  const range={kind:'catalog-reference',minDropDmm:4000,maxDropDmm:10000,sourceKey:'synthetic-only'} as const;
  const a:PrivateAuthority={...xfxAuthority,method:'suspended',body:b,sourceRange:range};
  const d:CeilingMountV1={...ref,body:b,sourceRange:range,basis:{kind:'ceiling-to-body-bottom',dropDmm:5000}};
  expect(resolve(d,f,[ceiling],[level],[a])).toMatchObject({status:'private-geometric-reference',fl:{bottomDmm:22400,topDmm:23010,dropDmm:5000},worldBottomDmm:54400,mountOccupancy:'unknown',installation:'unverified'});
  for(const dropDmm of [4000,10000])expect(resolve({...d,basis:{kind:'ceiling-to-body-bottom',dropDmm}},f,[ceiling],[level],[a]).status).toBe('private-geometric-reference');
  for(const dropDmm of [3999,10001])expect(resolve({...d,basis:{kind:'ceiling-to-body-bottom',dropDmm}},f,[ceiling],[level],[a])).toMatchObject({status:'protected',issue:'drop-outside-source-range'});
  expect(resolve(d,f,[ceiling],[level],[])).toMatchObject({status:'protected',issue:'asset-authority-missing'});
 });
});
