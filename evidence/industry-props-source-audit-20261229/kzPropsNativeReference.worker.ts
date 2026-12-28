import {test,expect} from 'vitest';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {FloorplanDocument} from '../../src/types';
import {inspectKzOptionalShelfPlanningV1} from '../../src/lib/kzOptionalShelfPlanningV1';

const sha=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
const read=(p:string)=>new Uint8Array(readFileSync(p));
test('real original LOCAL MART two W120 shelf reference; mount remains HOLD, no native writes',async()=>{
 const out=process.env.FP_KZ_PROP_OUT,req=process.env.FP_KZ_PROP_REQUEST,native=process.env.FP_KZ_PROP_NATIVE;
 if(!out||!req||!native||existsSync(out))throw Error('fresh explicit source paths required');
 const raw=read(native),host=read('src/assets/builtin/storeexpress-61-535-29-1-black-board-double-v0.1.0-near.glb'),shelf=read('src/lib/__fixtures__/kz-61-27-12-6-unmounted-near.glb');
 expect(sha(raw)).toBe('c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0');
 expect(sha(host)).toBe('e59d895709fce2bbef029a8c71dac5020213f3e09471970ec02dcade94575adf');
 expect(sha(shelf)).toBe('2bf1bac7f24815ab4c803f972a12662655f6c372b8433f4dc501354ba691f774');
 expect(sha(read('src/lib/kzOptionalShelfPlanningV1.ts'))).toBe('f7c0effc96490efd31a4a5b4770335d2ab1e82f2263edf81fef2598227a40926');
 const doc=JSON.parse(new TextDecoder().decode(raw)) as FloorplanDocument,original=JSON.stringify(doc),request=readFileSync(req,'utf8');
 const result=await inspectKzOptionalShelfPlanningV1(request,doc,{rawNative:raw,hostNear:host,shelfNear:shelf});
 const same=JSON.stringify(doc)===original&&sha(read(native))===sha(raw);
 writeFileSync(out,JSON.stringify({terminal:result.ok&&same?'REAL_NATIVE_REFERENCE_ARITHMETIC_ONLY_MOUNT_HOLD':'HOLD',sourceSha:sha(raw),requestSha:sha(read(req)),sourceUnchanged:same,result},null,2)+'\n',{flag:'wx'});
 expect(same).toBe(true);
 expect(result).toMatchObject({ok:true,state:'catalog-arithmetic-mount-hold-only',mount:'HOLD_UNVERIFIED_INTERFACE',nativeAdmission:false,supportAdmission:false,physicalAdmission:false,rendererAdmission:false,fixtureCreated:false,fulfillsDemand:false,contributesToBudget:false,quantityCommitted:0,budgetEffectYen:0,arithmetic:{selectedKitCount:4,requestedPlateCount:4,requestedBracketCount:8,nominalBareWidthMm:2274,conditionalWorstWidthMm:2260,conditionalStationWidthMm:2260,conditionalWorstResidualMm:710,conditionalStationResidualMm:710}});
},30000);
