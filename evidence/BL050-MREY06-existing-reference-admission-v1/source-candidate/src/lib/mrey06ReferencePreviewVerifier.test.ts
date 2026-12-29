import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {verifyMrey06ReferencePreview} from './mrey06ReferencePreviewVerifier';
import {FIXTURE_ASSET_PRESETS} from '../data/fixtureAssets';
import {builtinAssetForPreset} from './builtinAssets';
const original=()=>Uint8Array.from(readFileSync(new URL('./__fixtures__/mrey06-unadopted-near.glb',import.meta.url)));
const reject=async(b:ArrayBuffer|Uint8Array,reason:string)=>expect(await verifyMrey06ReferencePreview(b)).toEqual({ok:false,reason});
describe('MREY-06 archived v012 exact private preview authentication',()=>{
 it('actual source bytes, exact five material draws, closed static only; registry gas auto separate',async()=>{
  const b=original(),r=await verifyMrey06ReferencePreview(b);
  expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);
  expect(r.receipt).toMatchObject({scope:'unadopted-dimension-reference-preview-only',sku:'MREY-06',byteLength:98772,nominalMm:[450,600,800],knownBackGuardTopMm:950,estimatedModelTopMm:1040,triCount:2074,drawCount:5,roleTriangleCounts:[1206,736,44,44,44],closedShutters:6,modeledBaskets:0,visual:'HOLD',adoption:'not-registered',installation:'unverified',operation:'not-modeled',placement:null,support:null,fulfillsDemand:false,contributesToBudget:false,defaultExport:false});
  expect(r.receipt.minNormalDot).toBeGreaterThanOrEqual(.999);
  expect(FIXTURE_ASSET_PRESETS.some(x=>x.model==='MREY-06')).toBe(false);
  expect(FIXTURE_ASSET_PRESETS.some(x=>x.model==='MRY-CL06')).toBe(true);
  expect(builtinAssetForPreset('maruzen-mrey06-guard950-faucet1040-est','near')).toBeNull();
  expect(new Uint8Array(r.copyVerifiedBytes())).toEqual(b);
 });
 it('snapshot before digest, immutable copy, no caller byte contamination',async()=>{
  const b=original(),p=verifyMrey06ReferencePreview(b);b.fill(0);
  const r=await p;if(!r.ok)throw Error(r.reason);
  const c=new Uint8Array(r.copyVerifiedBytes());c.fill(0);expect(new Uint8Array(r.copyVerifiedBytes())).toEqual(original());
 });
 it('reject size, header, chunks, JSON profile, binary geometry and unavailable crypto',async()=>{
  await reject(original().slice(1),'invalid-length');
  const h=original();h[0]^=1;await reject(h,'invalid-header');
  const c=original();new DataView(c.buffer).setUint32(12,4264,true);await reject(c,'invalid-chunks');
  const j=original();j[20]^=1;await reject(j,'json-profile');
  const g=original();g[28+4268+100]^=1;await reject(g,'geometry');
  vi.stubGlobal('crypto',undefined);try{await reject(original(),'crypto-unavailable');}finally{vi.unstubAllGlobals();}
 });
});
