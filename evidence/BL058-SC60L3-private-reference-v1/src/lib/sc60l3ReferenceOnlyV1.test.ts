import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {verifySc60l3ReferenceOnlyV1 as verify,describeSc60l3OriginalFunctionMismatch as compare,SC60L3_REFERENCE_V1 as S} from './sc60l3ReferenceOnlyV1';
const bytes=()=>Uint8Array.from(readFileSync(new URL('./__fixtures__/sc60l3-closed-unadopted-near.glb',import.meta.url)));
const gap={key:'warmer',label:'カウンターフーズ',placementState:'unplaced',backlogIds:['BL-023']};
describe('SC60L-3 exact, unregistered static-only reference',()=>{
 it('authenticates archived actual bytes and independently checks raw geometry; no placement, budget or installation',async()=>{
  const b=bytes(),r=await verify(b);
  expect(r.ok).toBe(true);if(!r.ok)throw Error(r.reason);
  expect(r.receipt).toMatchObject({scope:'unadopted-closed-static-reference-preview-only',sku:'SC60L-3',sha256:S.nearSha256,byteLength:149064,closedChassisMm:[610,456,622],actualBoundsM:[[-.3050000071525574,0,-.2280000001192093],[.3050000071525574,.621999979019165,.2280000001192093]],triangleCount:2756,drawCount:5,roleTriangleCounts:[312,180,180,1908,176],rawGeometryStatus:'PASS_STATIC_CHASSIS_ONLY',visual:'HOLD',adoption:'not-registered',actualMaximumFixedEnvelopeMm:null,support:null,placement:null,installation:'unverified',operation:'not-modeled',fulfillsDemand:false,contributesToBudget:false,defaultExport:false});
  expect(new Uint8Array(r.copyVerifiedBytes())).toEqual(b);
  expect(Object.isFrozen(r.receipt)&&Object.isFrozen(r.receipt.closedChassisMm)&&Object.isFrozen(r.receipt.actualBoundsM)&&Object.isFrozen(r.receipt.actualBoundsM[0])).toBe(true);
 });
 it('immutable private verified snapshot and defensive copies',async()=>{
  const b=bytes(),pending=verify(b);b.fill(0);const r=await pending;if(!r.ok)throw Error(r.reason);
  new Uint8Array(r.copyVerifiedBytes()).fill(0);expect(new Uint8Array(r.copyVerifiedBytes())).toEqual(bytes());
 });
 it('rejects bad header, length, chunk, input and any altered JSON or BIN byte',async()=>{
  expect(await verify(null as unknown as Uint8Array)).toEqual({ok:false,reason:'invalid-input'});
  expect(await verify(bytes().subarray(1))).toEqual({ok:false,reason:'invalid-length'});
  const h=bytes();h[0]^=1;expect(await verify(h)).toEqual({ok:false,reason:'invalid-header'});
  const c=bytes();c[12]^=1;expect(await verify(c)).toEqual({ok:false,reason:'invalid-chunks'});
  for(const i of [20,1000,5659,5700,100000,149063]){const b=bytes();b[i]^=1;expect(await verify(b)).toEqual({ok:false,reason:'source-sha256'});}
 });
 it('disabled crypto is fail closed',async()=>{
  vi.stubGlobal('crypto',undefined);try{expect(await verify(bytes())).toEqual({ok:false,reason:'crypto-unavailable'});}finally{vi.unstubAllGlobals();}
 });
 it('only the four explicitly provenance-bound original no-rectangle requests are diagnosed without mutation',()=>{
  const rows=JSON.parse(readFileSync(new URL('./__fixtures__/sc60l3-original-gap-rows.json',import.meta.url),'utf8')) as {sceneId:string;gap:typeof gap}[];
  const before=JSON.stringify(rows);expect(rows).toHaveLength(4);
  for(const row of rows){
   expect(compare(row.sceneId,row.gap)).toMatchObject({legacyBacklogId:'BL-023',legacyFunction:'fryer-cooking',candidateBacklogId:'BL-058',candidateSku:'SC60L-3',candidateFunction:'counter-food-warm-display',classification:'generated-but-unregistered-function-mismatch',reservationRectangleMm:null,host:null,fit:null,visual:'HOLD',fulfillsDemand:false,placement:null,quantity:null,contributesToBudget:false});
  }
  expect(JSON.stringify(rows)).toBe(before);
  for(const scene of ['convenience-kz-pilot','LOCAL MART','localmart-original','business-samples-linked'])expect(compare(scene,gap)).toBeNull();
  for(const x of [{...gap,requiredRectMm:[1,2,3,4]},{...gap,placementState:'placed'},{...gap,backlogIds:['BL-058']},{...gap,backlogIds:['BL-023','BL-058']},{...gap,label:'フライヤー'},null])expect(compare('convenience',x)).toBeNull();
 });
});
