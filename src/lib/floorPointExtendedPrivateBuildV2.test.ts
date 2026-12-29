import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {findAssetPreset,resolveAssetRenderProfile} from '../data/fixtureAssets';
import {builtinAssetForPreset,builtinManifestForPreset} from './builtinAssets';
import {catalogNativeManifest} from './catalogSearch';
import {FLOOR_POINT_EXTENDED_FLAG_V2 as FLAG,FLOOR_POINT_EXISTING_FLAG_V1 as BASE,FLOOR_POINT_EXTENDED_OTHER_FLAGS_V2 as OTHER,FLOOR_POINT_EXTENDED_PINS_V2 as PINS,FLOOR_POINT_INTENT_SOURCE_SHA_V2 as INTENT,FLOOR_POINT_INSPECTOR_SOURCE_SHA_V2 as INSPECTOR,FLOOR_POINT_INTENT_EDITS_V2 as IE,FLOOR_POINT_INSPECTOR_EDITS_V2 as PE,resolveFloorPointExtendedPrivateBuildV2,transformFloorPointExtendedIntentV2,transformFloorPointExtendedInspectorV2} from './floorPointExtendedPrivateBuildV2';
const intent=()=>readFileSync(new URL('./floorPointPlacementIntentV1.ts',import.meta.url),'utf8');
const inspector=()=>readFileSync(new URL('../components/InspectorFloorPointPilot.tsx',import.meta.url),'utf8');
const hash=(s:string|Buffer)=>createHash('sha256').update(s).digest('hex');
describe('extended native floor-point exact opt-in composition',()=>{
 it('literal modifier requires original floor flag alone; default and original V1 unchanged',()=>{
  for(const flag of [undefined,'','0','true','01'])expect(resolveFloorPointExtendedPrivateBuildV2({[FLAG]:flag})).toBe(false);
  expect(resolveFloorPointExtendedPrivateBuildV2({[BASE]:'1'})).toBe(false);
  expect(()=>resolveFloorPointExtendedPrivateBuildV2({[FLAG]:'1'})).toThrow('require V1');
  expect(resolveFloorPointExtendedPrivateBuildV2({[FLAG]:'1',[BASE]:'1'})).toBe(true);
  expect(OTHER).toHaveLength(10);expect(OTHER).toContain('VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1');expect(OTHER).toContain('VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1');
  for(const k of OTHER)expect(()=>resolveFloorPointExtendedPrivateBuildV2({[FLAG]:'1',[BASE]:'1',[k]:'1'})).toThrow('cannot be combined');
 });
 it('all nine exact original registered floor source identities, revisions, dimensions and actual raw Near bytes',()=>{
  expect(PINS).toHaveLength(9);
  for(const p of PINS){
   const preset=findAssetPreset(p.presetId),native=catalogNativeManifest(preset),asset=builtinAssetForPreset(p.presetId);
   const raw=readFileSync(new URL('../assets/builtin/'+p.file,import.meta.url));
   expect(raw.byteLength).toBe(p.bytes);expect(hash(raw)).toBe(p.sha256);
   expect(native).toMatchObject({presetId:p.presetId,revision:p.revision,sha256:p.sha256,byteLength:p.bytes,lod:'near',placementMode:'floor',dimensionsMm:{width:p.mm[0],depth:p.mm[1],height:p.mm[2]}});
   expect(builtinManifestForPreset(p.presetId)).toEqual(native);expect(asset?.byteLength).toBe(p.bytes);
   expect(resolveAssetRenderProfile(p.presetId)?.placementMode).toBe('floor');
  }
  expect(PINS.find(p=>p.presetId==='rakudana-fos-900-470-1500-single-2shelf')?.revision).toBe('0.1.2');
  expect(PINS.find(p=>p.presetId==='aichi-display-nkb120-back-open-box-shelf-reference')?.revision).toBe('0.1.1');
 });
 it('exact inverse transform, six new preset identities only, explicit method mode and support control floor-only hiding',()=>{
  const a=intent(),b=inspector();expect(hash(a)).toBe(INTENT);expect(hash(b)).toBe(INSPECTOR);
  const i=transformFloorPointExtendedIntentV2(a,INTENT),p=transformFloorPointExtendedInspectorV2(b,INSPECTOR);
  for(const r of PINS.slice(3)){expect(a).not.toContain("'"+r.presetId+"'");expect(i).toContain("'"+r.presetId+"'");expect(i).toContain(r.sha256);}
  expect(i).toContain('n.revision!==pin.revision');expect(i).toContain('n.byteLength!==pin.bytes');
  expect(p).toContain('自動配置中 · 図面指定へ');expect(p).toContain('図面指定・床置き ');expect(p).toContain('{!floorPointMode&&<CatalogSupportPlacementDisclosure');expect(p).toContain('onAddAssetPreset(preset.id, explicitCatalogSupport?.id)');
  let ia=i,pa=p;for(const e of [...IE].reverse())ia=ia.replace(e.after,()=>e.before);for(const e of [...PE].reverse())pa=pa.replace(e.after,()=>e.before);expect(ia).toBe(a);expect(pa).toBe(b);
  expect(()=>transformFloorPointExtendedIntentV2(a,'0'.repeat(64))).toThrow('requalification required');
  expect(()=>transformFloorPointExtendedInspectorV2(b+PE[0]!.before,INSPECTOR)).toThrow('anchor mismatch');
 });
});
