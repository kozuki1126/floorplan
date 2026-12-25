import {describe,it,expect} from 'vitest';
import type {Fixture} from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {kzDoubleNominal,isKzDoubleReference,fixtureSupportPlane,measureFixtureAuthoredEnvelope,isValidFixtureSupport} from './fixturePlacement';
import {fixtureSeatCapacity} from './seating';
import {makeDocument,parseDocument} from './storage';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {fixturesCsvBlob,dxfBlob,svgBlob} from './exporters';
const ids=['storeexpress-61-651-3-1-black-net-double','storeexpress-61-651-3-4-black-net-double'] as const;
const make=(id:string)=>({...createFixtureFromPreset(findAssetPreset(id)!,2,2),id,phase:'new' as const,rotation:37.125});
describe('KZ exact separate catalog heights',()=>{
 it('isolates height, identity, support and seat semantics',()=>{
  for(const id of ids){const f=make(id);expect(kzDoubleNominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(fixtureSeatCapacity(f)).toBe(0);
   const other=make(ids.find(x=>x!==id)!);
   for(const q of [{height:other.height},{assetPresetId:other.assetPresetId},{model:other.model},{width:.9265},{depth:.8755},{placementMode:'surface' as const},{hostWallId:'fake'},{supportFixtureId:'fake'},{phase:'demolish' as const}])expect(kzDoubleNominal({...f,...q})).toBe(false);
   const spoof:Fixture={...f,kind:'chair'};expect(isKzDoubleReference(spoof)).toBe(true);expect(fixtureSeatCapacity(spoof)).toBe(0);expect(fixtureSupportPlane({...f,kind:'counter'})).toBeNull();expect(isValidFixtureSupport([f,other],{...other,placementMode:'surface',supportFixtureId:f.id},f)).toBe(false);
   expect(measureFixtureAuthoredEnvelope(f,[f],3.2,[],[])?.fl?.bottom).toBe(0);
  }
 });
 it('same plan exact nominal and edited generic drawing/export distinction',async()=>{
  const a=make(ids[0]),b={...make(ids[1]),x:4};const edited={...a,id:'edited',height:1.2+0.0005,x:6};
  const doc=makeDocument(createDefaultProject('retail'),[],[a,b,edited],[]),snapshot=JSON.stringify(doc);
  expect(parseDocument(snapshot)?.fixtures.map(f=>[f.assetPresetId,f.height,f.rotation])).toEqual(doc.fixtures.map(f=>[f.assetPresetId,f.height,f.rotation]));
  for(const f of[a,b]){const s=buildEquipmentDrawingSvg(doc,f.id);expect(s).toContain('equipment-reference-kz-stage');expect(s).toContain('independent-kz-double-net-empty-v0.1.0');expect(s).toContain('data-conformity="not-certified"');expect(buildEquipmentDrawingDxf(doc,f.id)).toContain('KZ_DOUBLE_STAGE_D_MM=400');}
  expect(buildEquipmentDrawingSvg(doc,edited.id)).not.toContain('equipment-reference-kz-stage');
  expect(await fixturesCsvBlob(doc).text()).toContain('KZ両面空ネット');
  expect(await dxfBlob(doc).text()).toContain('KZ_DOUBLE_REFERENCE_STATUS=VALID');
  expect(await (await svgBlob(doc)).text()).toContain('data-kz-double-reference-status="valid"');
  expect(JSON.stringify(doc)).toBe(snapshot);
 });
});
