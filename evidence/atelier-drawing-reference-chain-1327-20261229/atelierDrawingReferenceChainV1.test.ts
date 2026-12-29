import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import type {FloorplanDocument} from '../types';
import {parseDocument} from './storage';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';
import {buildPlanSvg} from './planSvg';
import {ATELIER_DRAWING_REFERENCE_CHAIN_FLAG_V1,ATELIER_DRAWING_REFERENCE_CHAIN_ENABLED_V1,resolveAtelierDrawingReferenceChainBuildV1,buildAtelierDrawingReferenceChainV1} from './atelierDrawingReferenceChainV1';
const SAMPLE='assets/samples/fictional-projects/atelier-facility.floorplan.json';
// Exact append-only native B archive delta (241bb112e42ccf440687757b1dafd6045be5e379084f38249e341ad8c1df4465).
// Test fixture only, never imported into the runtime module or catalog.
const B_DELTA={
 "assets": [
  {
   "byteLength": 71212,
   "id": "builtin-panasonic-xfx450denle9-0.1.1-near-319c2fe0d1eb",
   "mimeType": "model/gltf-binary",
   "name": "XFX450DEN LE9（組込・直付・消灯）",
   "storageKey": "builtin:panasonic-xfx450denle9-0.1.1-near-319c2fe0d1eb",
   "updatedAt": "2026-12-23T00:00:00.000Z"
  }
 ],
 "fixtureTypes": [
  {
   "assetModelId": "builtin-panasonic-xfx450denle9-0.1.1-near-319c2fe0d1eb",
   "depth": 0.23,
   "frontClearance": 0.9,
   "height": 0.05,
   "id": "type-fictional-atelier-facility-xfx6-reference-v1",
   "manufacturer": "パナソニック エレクトリックワークス",
   "model": "XFX450DEN LE9",
   "name": "XFX450DEN LE9 iDシリーズ 40形 Dスタイル 天井直付型ベースライト（消灯）（架空配置参考）",
   "sideClearance": 0.1,
   "utilities": [],
   "width": 1.25
  }
 ],
 "fixtures": [
  {
   "assetPresetId": "panasonic-xfx450denle9",
   "color": "#e8e7e2",
   "depth": 0.23,
   "fixtureTypeId": "type-fictional-atelier-facility-xfx6-reference-v1",
   "height": 0.05,
   "id": "fixture-fictional-atelier-facility-xfx6-main-left-front",
   "kind": "custom",
   "levelId": "level_ground",
   "locked": false,
   "manufacturer": "パナソニック エレクトリックワークス",
   "model": "XFX450DEN LE9",
   "name": "XFX450DEN LE9 iDシリーズ 40形 Dスタイル 天井直付型ベースライト（消灯）（架空配置参考）",
   "phase": "new",
   "placementMode": "ceiling",
   "rotation": 0,
   "shapeKey": "linear-led-base-light-surface",
   "sourceUrl": "https://www2.panasonic.biz/jp/catalog/lighting/products/nsl/shiyouzu/2026/10/07/2026100700201508.PDF",
   "width": 1.25,
   "x": 1.675,
   "y": 4.185
  },
  {
   "assetPresetId": "panasonic-xfx450denle9",
   "color": "#e8e7e2",
   "depth": 0.23,
   "fixtureTypeId": "type-fictional-atelier-facility-xfx6-reference-v1",
   "height": 0.05,
   "id": "fixture-fictional-atelier-facility-xfx6-main-right-front",
   "kind": "custom",
   "levelId": "level_ground",
   "locked": false,
   "manufacturer": "パナソニック エレクトリックワークス",
   "model": "XFX450DEN LE9",
   "name": "XFX450DEN LE9 iDシリーズ 40形 Dスタイル 天井直付型ベースライト（消灯）（架空配置参考）",
   "phase": "new",
   "placementMode": "ceiling",
   "rotation": 0,
   "shapeKey": "linear-led-base-light-surface",
   "sourceUrl": "https://www2.panasonic.biz/jp/catalog/lighting/products/nsl/shiyouzu/2026/10/07/2026100700201508.PDF",
   "width": 1.25,
   "x": 5.475,
   "y": 4.185
  },
  {
   "assetPresetId": "panasonic-xfx450denle9",
   "color": "#e8e7e2",
   "depth": 0.23,
   "fixtureTypeId": "type-fictional-atelier-facility-xfx6-reference-v1",
   "height": 0.05,
   "id": "fixture-fictional-atelier-facility-xfx6-main-left-rear",
   "kind": "custom",
   "levelId": "level_ground",
   "locked": false,
   "manufacturer": "パナソニック エレクトリックワークス",
   "model": "XFX450DEN LE9",
   "name": "XFX450DEN LE9 iDシリーズ 40形 Dスタイル 天井直付型ベースライト（消灯）（架空配置参考）",
   "phase": "new",
   "placementMode": "ceiling",
   "rotation": 0,
   "shapeKey": "linear-led-base-light-surface",
   "sourceUrl": "https://www2.panasonic.biz/jp/catalog/lighting/products/nsl/shiyouzu/2026/10/07/2026100700201508.PDF",
   "width": 1.25,
   "x": 1.675,
   "y": 5.985
  },
  {
   "assetPresetId": "panasonic-xfx450denle9",
   "color": "#e8e7e2",
   "depth": 0.23,
   "fixtureTypeId": "type-fictional-atelier-facility-xfx6-reference-v1",
   "height": 0.05,
   "id": "fixture-fictional-atelier-facility-xfx6-main-right-rear",
   "kind": "custom",
   "levelId": "level_ground",
   "locked": false,
   "manufacturer": "パナソニック エレクトリックワークス",
   "model": "XFX450DEN LE9",
   "name": "XFX450DEN LE9 iDシリーズ 40形 Dスタイル 天井直付型ベースライト（消灯）（架空配置参考）",
   "phase": "new",
   "placementMode": "ceiling",
   "rotation": 0,
   "shapeKey": "linear-led-base-light-surface",
   "sourceUrl": "https://www2.panasonic.biz/jp/catalog/lighting/products/nsl/shiyouzu/2026/10/07/2026100700201508.PDF",
   "width": 1.25,
   "x": 5.475,
   "y": 5.985
  },
  {
   "assetPresetId": "panasonic-xfx450denle9",
   "color": "#e8e7e2",
   "depth": 0.23,
   "fixtureTypeId": "type-fictional-atelier-facility-xfx6-reference-v1",
   "height": 0.05,
   "id": "fixture-fictional-atelier-facility-xfx6-entry-seasonal",
   "kind": "custom",
   "levelId": "level_ground",
   "locked": false,
   "manufacturer": "パナソニック エレクトリックワークス",
   "model": "XFX450DEN LE9",
   "name": "XFX450DEN LE9 iDシリーズ 40形 Dスタイル 天井直付型ベースライト（消灯）（架空配置参考）",
   "phase": "new",
   "placementMode": "ceiling",
   "rotation": 0,
   "shapeKey": "linear-led-base-light-surface",
   "sourceUrl": "https://www2.panasonic.biz/jp/catalog/lighting/products/nsl/shiyouzu/2026/10/07/2026100700201508.PDF",
   "width": 1.25,
   "x": 0.875,
   "y": 8.585
  },
  {
   "assetPresetId": "panasonic-xfx450denle9",
   "color": "#e8e7e2",
   "depth": 0.23,
   "fixtureTypeId": "type-fictional-atelier-facility-xfx6-reference-v1",
   "height": 0.05,
   "id": "fixture-fictional-atelier-facility-xfx6-entry-cashier",
   "kind": "custom",
   "levelId": "level_ground",
   "locked": false,
   "manufacturer": "パナソニック エレクトリックワークス",
   "model": "XFX450DEN LE9",
   "name": "XFX450DEN LE9 iDシリーズ 40形 Dスタイル 天井直付型ベースライト（消灯）（架空配置参考）",
   "phase": "new",
   "placementMode": "ceiling",
   "rotation": 0,
   "shapeKey": "linear-led-base-light-surface",
   "sourceUrl": "https://www2.panasonic.biz/jp/catalog/lighting/products/nsl/shiyouzu/2026/10/07/2026100700201508.PDF",
   "width": 1.25,
   "x": 6.275,
   "y": 8.585
  }
 ]
} as const;
function native(arm:'a0'|'b'='a0'):FloorplanDocument{
 const d=JSON.parse(readFileSync(SAMPLE,'utf8'));
 if(arm==='b'){for(const k of ['assets','fixtureTypes','fixtures'] as const)d[k].push(...B_DELTA[k]);}
 const parsed=parseDocument(JSON.stringify(d));if(!parsed)throw Error('native parse HOLD');return parsed;
}

describe('one private ATELIER drawing reference action, no normal export wiring',()=>{
 it('default off, exact process flag only, conflicts fail closed before reading any document',async()=>{
  expect(ATELIER_DRAWING_REFERENCE_CHAIN_ENABLED_V1).toBe(false);
  const flag=ATELIER_DRAWING_REFERENCE_CHAIN_FLAG_V1;
  for(const value of [undefined,'','0','true','01',' 1','1 '])expect(resolveAtelierDrawingReferenceChainBuildV1({[flag]:value})).toBe(false);
  expect(resolveAtelierDrawingReferenceChainBuildV1({[flag]:'1'})).toBe(true);
  for(const other of ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE']){
   expect(()=>resolveAtelierDrawingReferenceChainBuildV1({[flag]:'1',[other]:'1'})).toThrow('cannot be combined');
   expect(resolveAtelierDrawingReferenceChainBuildV1({[other]:'1'})).toBe(false);
  }
  const invalid=new Proxy({} as FloorplanDocument,{get(){throw Error('must not read disabled document')}});
  const off=await buildAtelierDrawingReferenceChainV1(invalid,'level_ground');expect(off).toMatchObject({ok:false,issue:'private-disabled'});
  expect(Object.hasOwn(off,'svg')).toBe(false);
  expect(Object.hasOwn(await buildAtelierDrawingReferenceChainV1(invalid,'level_ground',false),'filename')).toBe(false);
 });
 for(const arm of ['a0','b'] as const)it('exact native '+arm+' produces only the final localized SVG, repeated exact; source remains unchanged',async()=>{
  const d=native(arm),before=captureCanonicalDocument(d),ordinary=buildPlanSvg(d,{levelId:'level_ground'}),canonical=walkthroughSourceCanonicalV1(d)!;
  const pin=arm==='a0'?['e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4','0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42','3640ec989e3d82aa79739a3edc831e9009d3186091c91bd30609796cb5cacb15']:['b795da1d57931a9f42e73af5c2269717369b68c035d663d8372d731fb924e87d','6e08152d646db5d6b184a8ec411ebae32bb7a1c2af08b8ce9c3819616ebfcb9a','9544cdbfabd8c8acb53b452b2de9501005c65b5ffef72b9f47ac11b48680936b'];
  expect(await recoverySha(canonical)).toBe(pin[0]);expect(await recoverySha(ordinary)).toBe(pin[1]);
  const result=await buildAtelierDrawingReferenceChainV1(d,'level_ground',true);if(!result.ok)throw Error(result.issue);
  expect(result).toMatchObject({case:arm==='a0'?'baseline13':'alternate19',sourceCanonicalSHA256:pin[0],sourceOrdinarySHA256:pin[1],outputSHA256:pin[2],filename:'ATELIER-FP-01-private-japanese-reference.svg',mimeType:'image/svg+xml',nativeSnapshotUnchanged:true,clonedSnapshotUnchanged:true,allStageInversesExact:true,ordinaryExportsUntouched:true,privateReferenceOnly:true,wholeDrawingSetComplete:false,publicExport:false,physicalAdmission:false,jisCertification:false});
  expect(await recoverySha(result.svg)).toBe(pin[2]);
  expect(result.svg).toContain('data-role="private-japanese-label-source-map"');
  expect(result.svg).toContain('data-role="source-ordinary-drawing-output-contract"');
  expect(result.svg).toContain('data-role="private-ceiling-continuation-card"');
  expect(result.svg).toContain('data-reference-nearby-tag="proposed"');
  expect(result.svg).toContain('data-role="title-kallax-anchoring-warning"');
  expect(result.svg).toContain('目標ガラス率68%｜幅8400mm');
  expect(result.svg).not.toBe(ordinary);
  for(const k of ['edits','canonical','ordinarySvg','panelSvg','zone7Svg','p01Svg','pdf','png','zip','dxf','blob'])expect(Object.hasOwn(result,k)).toBe(false);
  expect(captureCanonicalDocument(d)).toEqual(before);
  expect(buildPlanSvg(d,{levelId:'level_ground'})).toBe(ordinary);
  expect(await buildAtelierDrawingReferenceChainV1(d,'level_ground',true)).toEqual(result);
 },30000);
 it('rejects unsupported project/level, changed design, and unchanged canonical with changed ordinary revision',async()=>{
  const d=native();
  expect(await buildAtelierDrawingReferenceChainV1(d,'other_level',true)).toMatchObject({ok:false,issue:'native-project-level-not-admitted'});
  const unrelated=native();unrelated.project.id='other-project';
  expect(await buildAtelierDrawingReferenceChainV1(unrelated,'level_ground',true)).toMatchObject({ok:false,issue:'native-project-level-not-admitted'});
  const changed=native();changed.fixtures[0]!.x+=.001;
  const nope=await buildAtelierDrawingReferenceChainV1(changed,'level_ground',true);expect(nope).toMatchObject({ok:false,issue:'native-canonical-not-pinned'});expect(Object.hasOwn(nope,'svg')).toBe(false);
  const revised=native();revised.updatedAt='2026-12-28T00:00:00.000Z';
  expect(walkthroughSourceCanonicalV1(revised)).toBe(walkthroughSourceCanonicalV1(d));
  expect(await buildAtelierDrawingReferenceChainV1(revised,'level_ground',true)).toMatchObject({ok:false,issue:'ordinary-source-not-pinned'});
 },30000);
 it('fails closed when the native caller object changes while the asynchronous chain is in flight',async()=>{
  const d=native(),pending=buildAtelierDrawingReferenceChainV1(d,'level_ground',true);
  d.project.name+=' changed';
  const q=await pending;expect(q).toMatchObject({ok:false,issue:'native-snapshot-changed'});expect(Object.hasOwn(q,'svg')).toBe(false);
 },30000);
});
