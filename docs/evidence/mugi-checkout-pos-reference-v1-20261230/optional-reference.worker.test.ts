/** Future root-only one actual sidecar reference test. No native fixture creation or app mutation. */
import {it,expect} from 'vitest';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {FloorplanDocument} from '../src/types';
import {deriveWalkthroughSourceLinkV1} from '../src/lib/walkthroughPlanV1';
import {fixtureSupportPlane} from '../src/lib/fixturePlacement';
import {CHECKOUT_REFERENCE_V1,inspectCheckoutSupportPlanningRefV1,parseCheckoutSupportPlanningRefV1,type CheckoutPlanningSourceBytesV1,type CheckoutSupportPlanningRefV1} from '../src/lib/checkoutSupportPlanningRefV1';
const read=(p:string)=>new Uint8Array(readFileSync(p));
const sha=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
it('actual MUGI optional checkout sidecar projection only; native support remains excluded',async()=>{
 const input=process.env.MUGI_POS_REFERENCE_NATIVE!,out=process.env.MUGI_POS_REFERENCE_OUT!;expect(existsSync(out)).toBe(false);
 const rawNative=read(input);expect(sha(rawNative)).toBe('fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b');
 const doc=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(rawNative))as FloorplanDocument;const before=JSON.stringify(doc);expect(doc.fixtures).toHaveLength(30);
 const host=doc.fixtures.find(f=>f.id==='fixture-fictional-bakery-mugi-20261227-cash')!;expect(host.assetPresetId).toBe(CHECKOUT_REFERENCE_V1.host.presetId);expect(fixtureSupportPlane(host)).toBeNull();expect(doc.fixtures.filter(f=>f.assetPresetId===CHECKOUT_REFERENCE_V1.device.presetId)).toHaveLength(0);
 const link=await deriveWalkthroughSourceLinkV1(doc);expect(link).not.toBeNull();
 const ref:CheckoutSupportPlanningRefV1={app:'floorplan-checkout-support-planning-reference',version:1,source:{projectId:doc.project.id,documentVersion:4,profile:'native-v4-scene-no-view-time-sha256-v1',canonicalSha256:link!.sha256,rawNativeSha256:sha(rawNative)},host:{...CHECKOUT_REFERENCE_V1.host,fixtureId:host.id,levelId:host.levelId,pose:{xMm:7050,yMm:10700,rotationDeg:180,widthMm:1200,depthMm:600,heightMm:1100}},role:'staff-main-exposed',device:{...CHECKOUT_REFERENCE_V1.device,envelopeMm:[359,280,419]},poseLocalMm:{centerX:300,centerY:-100,rotationDeg:0},state:'planning-reference-only',limits:{load:'unknown',installation:'unknown',operation:'unknown',electrical:'unknown'}};
 const assets='src/assets/builtin/',bytes:CheckoutPlanningSourceBytesV1={rawNative,hostNear:read(assets+'storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb'),deviceNear:read(assets+'toshibatec-qt300-15-white-max419-v0.1.1-near.glb'),hostCatalog:read('assets/catalog/storeexpress-61-830-18-1-white-smalltop-open-h1100.json'),deviceCatalog:read('assets/catalog/toshibatec-qt300-15-white-max419.json')};
 expect(sha(bytes.hostNear)).toBe(CHECKOUT_REFERENCE_V1.host.nearSha256);expect(sha(bytes.deviceNear)).toBe(CHECKOUT_REFERENCE_V1.device.nearSha256);
 const text=JSON.stringify(ref,null,2)+'\n';expect(parseCheckoutSupportPlanningRefV1(text).ok).toBe(true);const result=await inspectCheckoutSupportPlanningRefV1(text,doc,bytes);
 expect(result).toMatchObject({ok:true,status:'reference-projection-contained-only',nativeAdmission:false,supportAdmission:false,fixtureCreated:false,physicalAdmission:false,rendererAdmission:false,videoAdmission:false,collision:'not-assessed',load:'unknown',installation:'unknown',operation:'unknown',electrical:'unknown',geometry:{baseFlMm:900,topFlMm:1319,marginsMm:{left:698.3,right:98.29999999999995,front:60,rear:60},boundaryContact:false,deviceScreenDirectionPlan:{x:0,y:1}}});
 expect(JSON.stringify(doc)).toBe(before);expect(sha(rawNative)).toBe(ref.source.rawNativeSha256);expect(fixtureSupportPlane(host)).toBeNull();
 mkdirSync(out,{recursive:false});writeFileSync(out+'/optional-checkout-reference-v1.json',text,{flag:'wx'});writeFileSync(out+'/receipt.json',JSON.stringify({terminal:'MUGI_OPTIONAL_CHECKOUT_SIDECAR_PROJECTION_ONLY',sourceRawSHA:sha(rawNative),canonicalSha:link!.sha256,sourceNativeUnchanged:true,nativeFixtures:30,sourceNativeQT300Count:0,result,checkoutOperationUnknown:true,pricingAdmission:false,purchaseAdmission:false,backgroundGlazingOcclusionUnverified:true,actualBlender:false,actualRender:false},null,2)+'\n',{flag:'wx'});
});
