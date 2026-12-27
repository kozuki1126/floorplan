import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {verifyDeluxe900ReferencePreview} from './deluxe900ReferencePreviewVerifier';
import {DELUXE900_REFERENCE as D,S145_REFERENCE as S} from './deluxe900ReservationComparison';
import {FIXTURE_ASSET_PRESETS} from '../data/fixtureAssets';
import {builtinAssetForPreset} from './builtinAssets';
const original=()=>Uint8Array.from(readFileSync(new URL('./__fixtures__/deluxe900-jc682k-unadopted-near.glb',import.meta.url)));
const JSON_LENGTH=3660,BIN_OFFSET=28+JSON_LENGTH;
const mutateJson=(mutate:(j:ReturnType<typeof JSON.parse>)=>void)=>{
 const b=original(),j=JSON.parse(new TextDecoder().decode(b.subarray(20,20+JSON_LENGTH)));mutate(j);
 const data=new TextEncoder().encode(JSON.stringify(j));if(data.length>JSON_LENGTH)throw Error('test fixture JSON exceeds fixed chunk');
 b.fill(0x20,20,20+JSON_LENGTH);b.set(data,20);return b;
};
const reject=async(b:ArrayBuffer|Uint8Array,reason:string)=>expect(await verifyDeluxe900ReferencePreview(b)).toEqual({ok:false,reason});
describe('DELUXE-900 exact unadopted textured reference preview bytes only',()=>{
 it('actual archived Near fixture exact authenticated, measured bbox/roles/UV/image provenance; no native registration',async()=>{
  const b=original(),r=await verifyDeluxe900ReferencePreview(b);
  expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);
  expect(r.receipt).toMatchObject({scope:'unadopted-dimension-reference-preview-only',sha256:D.nearSha256,byteLength:221104,sku:'119889',finishOption:'JC-682K',sourceUrl:D.productUrl,drawingUrl:D.drawingUrl,rawArchiveBlob:D.sourceRawArchive,visualHoldArchive:D.visualHoldArchive,nominalMm:[900,550,1100],actualGlbBoundsM:[[-.44999998807907104,0,-.2750000059604645],[.44999998807907104,1.100000023841858,.2750000059604645]],triCount:752,drawCount:3,roleTriangleCounts:[176,536,40],texture:{sha256:'590c262b3ecdf527f36ebd001af29e7990b5576657c943b4e623406da3525b91',bytes:157797,format:'image/png',width:512,height:1024,uvSha256:'ef07318c99952bac580ba52c8242a9d008db39b2435ec04767087596a46f122c'},visual:'HOLD',adoption:'not-registered',installation:'unverified',operation:'not-modeled',support:null,placement:null,fulfillsDemand:false,contributesToBudget:false,defaultExport:false});
  expect(Object.isFrozen(r.receipt)&&Object.isFrozen(r.receipt.actualGlbBoundsM)&&Object.isFrozen(r.receipt.texture)).toBe(true);
  expect(new Uint8Array(r.copyVerifiedBytes())).toEqual(b);
  expect(FIXTURE_ASSET_PRESETS.some(x=>x.model===D.model||x.model===S.model)).toBe(false);
  expect(builtinAssetForPreset('deluxe900-jc682k','near')).toBeNull();
 });
 it('input snapshot and returned copies remain independent of caller mutation',async()=>{
  const bytes=original(),pending=verifyDeluxe900ReferencePreview(bytes);bytes.fill(0);
  const r=await pending;if(!r.ok)throw Error(r.reason);
  const copy=new Uint8Array(r.copyVerifiedBytes());copy.fill(0);
  expect(new Uint8Array(r.copyVerifiedBytes())).toEqual(original());
  const wrong=await verifyDeluxe900ReferencePreview(copy);expect(wrong).toEqual({ok:false,reason:'invalid-header'});
 });
 it('bad input/size/chunks/JSON or wrong overall bytes cannot produce a preview',async()=>{
  await reject(null as unknown as Uint8Array,'invalid-input');await reject(original().slice(1),'invalid-length');
  const b=original();b[0]^=1;await reject(b,'invalid-header');
  const c=original();new DataView(c.buffer).setUint32(12,JSON_LENGTH-4,true);await reject(c,'invalid-chunks');
  const json=original();json[20]=0xff;await reject(json,'json-profile');
  const pad=original();expect(pad[20+JSON_LENGTH-1]).toBe(32);pad[20+JSON_LENGTH-1]=9;await reject(pad,'source-sha256');
 });
 it('strict role, scene orientation, material/UV/layout and external source restrictions',async()=>{
  await reject(mutateJson(j=>{j.nodes[3].extras.scope='';j.nodes[3].rotation=[0,1,0,0];}),'scene-role');
  await reject(mutateJson(j=>{j.scenes[0].extras.manufacturerSupportVerified=true;}),'scene-role');
  await reject(mutateJson(j=>{j.materials[0].pbrMetallicRoughness.baseColorFactor[0]=.5;}),'material-role');
  await reject(mutateJson(j=>{delete j.materials[2].doubleSided;j.materials[2].alphaMode='BLEND';}),'material-role');
  await reject(mutateJson(j=>{delete j.meshes[2].primitives[0].attributes.TEXCOORD_0;}),'vertex-layout');
  await reject(mutateJson(j=>{j.accessors[0].count=527;}),'vertex-layout');
  await reject(mutateJson(j=>{delete j.images[0].name;j.images[0].uri='x';}),'texture');
  await reject(mutateJson(j=>{j.samplers[0].wrapS=10497;}),'texture');
  await reject(mutateJson(j=>{delete j.asset.generator;j.animations=[];}),'json-profile');
  await reject(mutateJson(j=>{delete j.asset.generator;j.extensionsUsed=['KHR_materials_transmission'];}),'json-profile');
 });
 it('actual binary geometry, winding/orientation, UV, image header and image data tampering independently fail',async()=>{
  const pos=original();new DataView(pos.buffer).setFloat32(BIN_OFFSET,1,true);await reject(pos,'geometry');
  const normal=original();new DataView(normal.buffer).setFloat32(BIN_OFFSET+6336,100,true);await reject(normal,'geometry');
  const ix=original();const dv=new DataView(ix.buffer);dv.setUint16(BIN_OFFSET+12672,1,true);dv.setUint16(BIN_OFFSET+12672+2,0,true);await reject(ix,'geometry');
  const uv=original();new DataView(uv.buffer).setFloat32(BIN_OFFSET+58416,0.5,true);await reject(uv,'uv');
  const uvBounds=original();new DataView(uvBounds.buffer).setFloat32(BIN_OFFSET+58416,-1,true);await reject(uvBounds,'uv');
  const png=original();new DataView(png.buffer).setUint32(BIN_OFFSET+59616+16,511);await reject(png,'texture');
  const pngData=original();pngData[BIN_OFFSET+59616+100]^=1;await reject(pngData,'texture');
 });
 it('no hash capability is fail-closed, no generic fallback',async()=>{
  vi.stubGlobal('crypto',undefined);
  try{await reject(original(),'crypto-unavailable');}finally{vi.unstubAllGlobals();}
 });
});
