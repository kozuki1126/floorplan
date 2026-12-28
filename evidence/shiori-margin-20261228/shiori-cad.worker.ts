/** Private actual native CAD/export verification for authored fictional SHIORI. */
import {test,expect} from 'vitest';
import {readPinned,verifySource} from './contract.mjs';
import {readFileSync,writeFileSync,existsSync,mkdirSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {parseDocument} from '../../src/lib/storage';
import {buildPlanSvg} from '../../src/lib/planSvg';
import {dxfBlob,fixturesCsvBlob,zonesCsvBlob,jsonBlob} from '../../src/lib/exporters';
import {findAssetPreset} from '../../src/data/fixtureAssets';
import {builtinAssetForPreset,builtinManifestForPreset} from '../../src/lib/builtinAssets';
import {fixtureBounds} from '../../src/lib/geometry';
import {walkthroughSourceCanonicalV1} from '../../src/lib/walkthroughPlanV1';
const ROSTER={
  "projectId": "fictional-retail-shiori-margin-20261228",
  "version": 4,
  "registeredCeilingIds": [],
  "assets": [
    {
      "id": "builtin-ikea-billy-80-202-0.1.1-near-67f8b22806f2",
      "sha": "67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0",
      "size": 99820,
      "triangles": 2100,
      "file": "src/assets/builtin/ikea-billy-80-202-v0.1.1-near.glb"
    },
    {
      "id": "builtin-ikea-kallax-20351884-white-upright-0.1.0-near-60439b0b8e0f",
      "sha": "60439b0b8e0faa1c2d0f6d8ae9be3368fd21a942ffcbcd12d97dc321e2af574b",
      "size": 76888,
      "triangles": 1564,
      "file": "src/assets/builtin/ikea-kallax-20351884-white-upright-v0.1.0-near.glb"
    },
    {
      "id": "builtin-ikea-norden-70422394-white-one-leaf-0.1.1-near-79ee08f23fcf",
      "sha": "79ee08f23fcfcc62286af46b508a9d78ce02db5b17e9eec0ca58b32f1ccbba52",
      "size": 154192,
      "triangles": 3096,
      "file": "src/assets/builtin/ikea-norden-70422394-white-one-leaf-v0.1.1-near.glb"
    },
    {
      "id": "builtin-okamura-6h75lg-za75-single1240-0.1.1-near-83fa38b5e530",
      "sha": "83fa38b5e5305c686e83dc7d65e32c2f3cfdd4ce1da8811864c5796d55361b3f",
      "size": 69104,
      "triangles": 1212,
      "file": "src/assets/builtin/okamura-6h75lg-za75-single1240-v0.1.1-near.glb"
    },
    {
      "id": "builtin-storeexpress-61-778-61-2-black-net-basket-three-tier-0.1.2-near-a0a66e89ded6",
      "sha": "a0a66e89ded6a9fb079bd9472cf7575f27f7abea04fca525dc9bfc9dd6365c96",
      "size": 484000,
      "triangles": 10568,
      "file": "src/assets/builtin/storeexpress-61-778-61-2-black-net-basket-three-tier-v0.1.2-near.glb"
    },
    {
      "id": "builtin-storeexpress-61-830-18-1-white-smalltop-open-h1100-0.1.0-near-aa53d4ee1900",
      "sha": "aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2",
      "size": 85952,
      "triangles": 1832,
      "file": "src/assets/builtin/storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb"
    },
    {
      "id": "builtin-storeexpress-lateral-showcase-90-180-0.1.2-near-4b867f20384e",
      "sha": "4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2",
      "size": 299048,
      "triangles": 4072,
      "file": "src/assets/builtin/storeexpress-61-830-39-2-v0.1.2-near.glb"
    }
  ],
  "fixtures": [
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-stock-1",
      "assetId": "builtin-okamura-6h75lg-za75-single1240-0.1.1-near-83fa38b5e530",
      "assetSha": "83fa38b5e5305c686e83dc7d65e32c2f3cfdd4ce1da8811864c5796d55361b3f",
      "levelId": "level_ground",
      "rawTriangles": 1212
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-stock-2",
      "assetId": "builtin-okamura-6h75lg-za75-single1240-0.1.1-near-83fa38b5e530",
      "assetSha": "83fa38b5e5305c686e83dc7d65e32c2f3cfdd4ce1da8811864c5796d55361b3f",
      "levelId": "level_ground",
      "rawTriangles": 1212
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-packing-table",
      "assetId": "builtin-ikea-norden-70422394-white-one-leaf-0.1.1-near-79ee08f23fcf",
      "assetSha": "79ee08f23fcfcc62286af46b508a9d78ce02db5b17e9eec0ca58b32f1ccbba52",
      "levelId": "level_ground",
      "rawTriangles": 3096
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-books-left-1",
      "assetId": "builtin-ikea-billy-80-202-0.1.1-near-67f8b22806f2",
      "assetSha": "67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0",
      "levelId": "level_ground",
      "rawTriangles": 2100
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-books-left-2",
      "assetId": "builtin-ikea-billy-80-202-0.1.1-near-67f8b22806f2",
      "assetSha": "67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0",
      "levelId": "level_ground",
      "rawTriangles": 2100
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-books-left-3",
      "assetId": "builtin-ikea-billy-80-202-0.1.1-near-67f8b22806f2",
      "assetSha": "67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0",
      "levelId": "level_ground",
      "rawTriangles": 2100
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-books-left-4",
      "assetId": "builtin-ikea-billy-80-202-0.1.1-near-67f8b22806f2",
      "assetSha": "67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0",
      "levelId": "level_ground",
      "rawTriangles": 2100
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-stationery-right-1",
      "assetId": "builtin-ikea-kallax-20351884-white-upright-0.1.0-near-60439b0b8e0f",
      "assetSha": "60439b0b8e0faa1c2d0f6d8ae9be3368fd21a942ffcbcd12d97dc321e2af574b",
      "levelId": "level_ground",
      "rawTriangles": 1564
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-stationery-right-2",
      "assetId": "builtin-ikea-kallax-20351884-white-upright-0.1.0-near-60439b0b8e0f",
      "assetSha": "60439b0b8e0faa1c2d0f6d8ae9be3368fd21a942ffcbcd12d97dc321e2af574b",
      "levelId": "level_ground",
      "rawTriangles": 1564
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-pen-case",
      "assetId": "builtin-storeexpress-lateral-showcase-90-180-0.1.2-near-4b867f20384e",
      "assetSha": "4b867f20384e4611899b4cbc6d66217d600c5bc9ece6114648d677019e8590c2",
      "levelId": "level_ground",
      "rawTriangles": 4072
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-books-right",
      "assetId": "builtin-ikea-billy-80-202-0.1.1-near-67f8b22806f2",
      "assetSha": "67f8b22806f2d2907e3d4c1c7594a4f14dfc5025f8c5f6adc9d20cb68cf8abf0",
      "levelId": "level_ground",
      "rawTriangles": 2100
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-new-books-table",
      "assetId": "builtin-ikea-norden-70422394-white-one-leaf-0.1.1-near-79ee08f23fcf",
      "assetSha": "79ee08f23fcfcc62286af46b508a9d78ce02db5b17e9eec0ca58b32f1ccbba52",
      "levelId": "level_ground",
      "rawTriangles": 3096
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-stationery-table",
      "assetId": "builtin-ikea-norden-70422394-white-one-leaf-0.1.1-near-79ee08f23fcf",
      "assetSha": "79ee08f23fcfcc62286af46b508a9d78ce02db5b17e9eec0ca58b32f1ccbba52",
      "levelId": "level_ground",
      "rawTriangles": 3096
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-checkout",
      "assetId": "builtin-storeexpress-61-830-18-1-white-smalltop-open-h1100-0.1.0-near-aa53d4ee1900",
      "assetSha": "aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2",
      "levelId": "level_ground",
      "rawTriangles": 1832
    },
    {
      "id": "fixture-fictional-retail-shiori-margin-20261228-small-items",
      "assetId": "builtin-storeexpress-61-778-61-2-black-net-basket-three-tier-0.1.2-near-a0a66e89ded6",
      "assetSha": "a0a66e89ded6a9fb079bd9472cf7575f27f7abea04fca525dc9bfc9dd6365c96",
      "levelId": "level_ground",
      "rawTriangles": 10568
    }
  ],
  "openingIds": [
    "opening-fictional-retail-shiori-margin-20261228-glass-left",
    "opening-fictional-retail-shiori-margin-20261228-glass-right",
    "opening-fictional-retail-shiori-margin-20261228-main-entry",
    "opening-fictional-retail-shiori-margin-20261228-receiving-door",
    "opening-fictional-retail-shiori-margin-20261228-stock-door"
  ],
  "rawTriangles": 41812
};
const SHA='19af52d43eafdd823fb705c86f57bf4bd0a8bde8314811933e0cb625a7f526bc';
const SRC='f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb';
const ROOT='/tmp/offline-cg-source-package-shiori-1255';
const sha=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
test('SHIORI actual source native CAD only',async()=>{
 expect(process.cwd()).toBe(ROOT);expect(realpathSync(ROOT)).toBe(ROOT);expect(verifySource(ROOT).sha256).toBe(SRC);
 const input=process.env.FP_SHIORI_NATIVE!,out=process.env.FP_SHIORI_CAD_OUT!;
 expect(out).toBe('/tmp/shiori-1255-A-cad');expect(existsSync(out)).toBe(false);
 const raw=readPinned(input,SHA,2*1024*1024);const d=parseDocument(raw.toString('utf8'));if(!d)throw Error('native parser rejected source');
 expect(parseDocument(JSON.stringify(d))).toEqual(d);
 expect([d.project.id,d.project.storeType,d.project.frontage,d.project.depth,d.project.ceilingHeight]).toEqual([ROSTER.projectId,'retail',7.2,9.6,2.8]);
 expect([d.fixtures.length,d.assets.length,d.walls.length,d.openings.length,d.zones.length,d.ceilings.length]).toEqual([15,7,5,5,6,0]);expect(d.project.planningReference).toBeUndefined();expect(d.project.tenantContext).toBeUndefined();
 const authored=JSON.parse(raw.toString('utf8'));expect(d.project.footprint?.base.regions[0].outer.points).toEqual(authored.project.footprint.base.regions[0].outer.points);
 const fixtureProof=[];
 for(const f of d.fixtures){
  const p=findAssetPreset(f.assetPresetId!),t=d.fixtureTypes.find(t=>t.id===f.fixtureTypeId),a=builtinAssetForPreset(f.assetPresetId!),m=builtinManifestForPreset(f.assetPresetId!),r=ROSTER.fixtures.find(x=>x.id===f.id),orig=authored.fixtures.find((x:any)=>x.id===f.id);
  if(!p||!t||!a||!m||!r||!orig)throw Error('native exact fixture registry '+f.id);
  expect([f.width*1000,f.depth*1000,f.height!*1000]).toEqual([p.widthMm,p.depthMm,p.heightMm]);
  expect([f.x,f.y,f.rotation,f.kind,f.shapeKey,f.placementMode,f.name,f.model]).toEqual([orig.x,orig.y,orig.rotation,orig.kind,orig.shapeKey,orig.placementMode,orig.name,orig.model]);
  expect([t.assetModelId,a.id,m.sha256,r.assetId,r.assetSha]).toEqual([r.assetId,r.assetId,r.assetSha,r.assetId,r.assetSha]);
  expect(d.assets.find(x=>x.id===a.id)).toEqual(a);expect(f.unitCostYen).toBeUndefined();
  const b=fixtureBounds(f);fixtureProof.push({id:f.id,preset:f.assetPresetId,rectMm:[b.x*1000,b.y*1000,b.width*1000,b.depth*1000],nominalMm:[p.widthMm,p.depthMm,p.heightMm],nearSha:m.sha256,rotation:f.rotation});
 }
 const before=JSON.stringify(d),canonical=walkthroughSourceCanonicalV1(d);if(!canonical)throw Error('canonical');
 mkdirSync(out);const files=[];
 const put=(n:string,b:Buffer|string)=>{const bytes=Buffer.isBuffer(b)?b:Buffer.from(b);writeFileSync(join(out,n),bytes,{flag:'wx'});files.push({path:n,bytes:bytes.length,sha256:sha(bytes)});};
 put('parsed-source.json',before);put('canonical-source.json',canonical);
 const svg=buildPlanSvg(d,{drawingScaleMode:'jis'});expect(svg).toContain('<svg');put('plan-a3.svg',svg);
 const dxf=Buffer.from(await dxfBlob(d,{levelId:'level_ground'}).arrayBuffer());expect(dxf.toString('utf8')).toContain('AC1009');put('plan-r12.dxf',dxf);
 put('fixtures.csv',Buffer.from(await fixturesCsvBlob(d,{levelId:'level_ground'}).arrayBuffer()));
 put('zones.csv',Buffer.from(await zonesCsvBlob(d,{levelId:'level_ground'}).arrayBuffer()));
 put('native-export.json',Buffer.from(await jsonBlob(d).arrayBuffer()));
 expect(JSON.stringify(d)).toBe(before);expect(sha(readFileSync(input))).toBe(SHA);expect(verifySource(ROOT).sha256).toBe(SRC);
 put('receipt.json',JSON.stringify({terminal:'SHIORI_NATIVE_CAD_DESCRIPTOR_ONLY',sourceSha:SRC,authoredNativeSha:SHA,canonicalSha:sha(canonical),fixtureProof,files,browserAdmission:false,physicalAdmission:false,actualRawGLB:false},null,2)+'\n');
},120000);
