import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import type {FloorplanDocument} from '../types';
import {deriveWalkthroughSourceLinkV1} from './walkthroughPlanV1';
import {historyReducer,historyStateFromDocument} from '../App';
import {inspectKzBoardOneLinkIntentV1,parseKzBoardOneLinkIntentV1,type KzBoardOneLinkRequestV1 as Request} from './kzBoardOneLinkIntentV1';
const N='evidence/fictional-bakery-foodretail-20261227/food-retail.project.json';
const ID='fixture-fictional-mini-super-hibiki-20261227-low-1';
const read=(p:string)=>new Uint8Array(readFileSync(p));
const sha=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
async function prepare(override?:FloorplanDocument){
 const rawNative=override?new TextEncoder().encode(JSON.stringify(override)):read(N);
 if(!override)expect(sha(rawNative)).toBe('1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd');
 const d=JSON.parse(new TextDecoder().decode(rawNative)) as FloorplanDocument;
 const link=await deriveWalkthroughSourceLinkV1(d);expect(link).not.toBeNull();
 const r:Request={schema:'kz-board-one-link-intent-v1',source:{projectId:d.project.id,canonicalSha256:link!.sha256,rawNativeSha256:sha(rawNative)},parentFixtureId:ID,levelId:'level_ground',linkIntentId:'hibiki-link-reference-1',linkSku:'61-535-41-1',linkSide:'right',shelfSku:'61-27-12-6',shelves:[{bay:'body',face:'front',count:1,topFlMm:null,angleDeg:0},{bay:'link',face:'rear',count:2,topFlMm:null,angleDeg:0}],state:'planning-reference-only'};
 const bytes={rawNative,hostNear:read('src/assets/builtin/storeexpress-61-535-29-1-black-board-double-v0.1.0-near.glb'),shelfNear:read('src/lib/__fixtures__/kz-61-27-12-6-unmounted-near.glb')};
 return {d,r,bytes};
}
const inspect=(i:Awaited<ReturnType<typeof prepare>>)=>inspectKzBoardOneLinkIntentV1(JSON.stringify(i.r),i.bytes,{capturedEpoch:4,currentEpoch:()=>4,liveDocument:()=>i.d});
describe('exact black W120 one-link optional shelf reference (no fixture/physical mount)',()=>{
 it('actual HIBIKI authored host, original asset bytes and separate role IDs',async()=>{
  const i=await prepare(),before=JSON.stringify(i.d),r=await inspect(i);
  expect(r).toMatchObject({ok:true,physicalConnection:'HOLD_UNVERIFIED_INTERFACE',physicalMount:'HOLD_UNVERIFIED_INTERFACE',nativeAdmission:false,rendererAdmission:false,quantityCommitted:0,budgetEffectYen:0,actualConnectedEnvelopeMm:null,arithmetic:{nominalBodyPlusLinkMm:[2426,876,1200],nominalTwoBodiesMm:[2452,876,1200],nominalWidthDeltaMm:-26,bodyLinkSourcePriceExTaxYen:42050,twoBodiesSourcePriceExTaxYen:47760,nominalSourcePriceDeltaExTaxYen:-5710,selectedKitCount:3,requestedPlateCount:3,requestedBracketCount:6,grossPlateAreaMm2:1456785,optionalShelfSourcePriceExTaxYen:8640}});
  if(!r.ok)throw Error('reference unexpectedly held');
  expect(r.arithmetic.roles.map(x=>x.parentIntentId)).toEqual([ID,i.r.linkIntentId,i.r.linkIntentId]);
  expect(new Set(r.arithmetic.roles.flatMap(x=>x.componentIds)).size).toBe(9);
  expect(JSON.stringify(i.d)).toBe(before);expect(i.d.fixtures.some(f=>f.id===i.r.linkIntentId)).toBe(false);
 });
 it('optional shelf zero means no shelf asset required; no implicit inventory',async()=>{
  const i=await prepare();i.r.shelves=[];
  const r=await inspectKzBoardOneLinkIntentV1(JSON.stringify(i.r),{...i.bytes,shelfNear:null},{capturedEpoch:4,currentEpoch:()=>4,liveDocument:()=>i.d});
  expect(r).toMatchObject({ok:true,arithmetic:{selectedKitCount:0,requestedBracketCount:0,roles:[]},quantityCommitted:0});
 });
 it('wrong W90 shelf (888), link SKU, orphan, wrong bay, physical FL/angle, duplicate face, extra pose rejected',async()=>{
  const {r}=await prepare();
  for(const v of [{...r,shelfSku:'61-27-11-6'},{...r,linkSku:'61-651-4-1'},{...r,parentFixtureId:''},{...r,parentFixtureId:r.linkIntentId},{...r,shelves:[{...r.shelves[0],bay:'other'}]},{...r,shelves:[{...r.shelves[0],topFlMm:600}]},{...r,shelves:[{...r.shelves[0],angleDeg:15}]},{...r,shelves:[r.shelves[0],r.shelves[0]]},{...r,x:0}]){
   expect(parseKzBoardOneLinkIntentV1(JSON.stringify(v))).toBeNull();
  }
 });
 it('different actual W90 host and isolated connector do not become a starter',async()=>{
  const i=await prepare();i.r.parentFixtureId=ID.replace('low-1','high-1');expect(await inspect(i)).toMatchObject({ok:false,issue:'invalid-parent'});
  const d=(await prepare()).d;const f=d.fixtures.find(f=>f.id===ID)!;f.model='61-535-41-1';const j=await prepare(d);expect(await inspect(j)).toMatchObject({ok:false,issue:'invalid-parent'});
 });
 it('wrong near bytes and shelf model evidence rejected; original bytes not altered',async()=>{
  const i=await prepare();i.bytes.shelfNear[0]!^=1;expect(await inspect(i)).toMatchObject({ok:false,issue:'asset-mismatch'});
  const j=await prepare();j.bytes.hostNear[0]!^=1;expect(await inspect(j)).toMatchObject({ok:false,issue:'asset-mismatch'});
 });
 it('parent deletion via actual app history reducer and Undo never resurrect an in-flight intent',async()=>{
  const i=await prepare();let epoch=7;const original=historyStateFromDocument(i.d);let history={past:[],present:original,future:[],lastKey:null,lastTime:0} as Parameters<typeof historyReducer>[0];
  const live=()=>({...i.d,fixtures:history.present.fixtures});
  const pending=inspectKzBoardOneLinkIntentV1(JSON.stringify(i.r),i.bytes,{capturedEpoch:epoch,currentEpoch:()=>epoch,liveDocument:live});
  history=historyReducer(history,{type:'commit',next:{...history.present,fixtures:history.present.fixtures.filter(f=>f.id!==ID)}});epoch++;
  expect(history.present.fixtures.some(f=>f.id===ID)).toBe(false);
  expect(await inspectKzBoardOneLinkIntentV1(JSON.stringify(i.r),i.bytes,{capturedEpoch:epoch,currentEpoch:()=>epoch,liveDocument:live})).toMatchObject({ok:false,issue:'stale-source'});
  history=historyReducer(history,{type:'undo'});epoch++;expect(history.present).toBe(original);
  expect(await pending).toMatchObject({ok:false,issue:'stale-source'});
  expect(await inspectKzBoardOneLinkIntentV1(JSON.stringify(i.r),i.bytes,{capturedEpoch:epoch,currentEpoch:()=>epoch,liveDocument:live})).toMatchObject({ok:true,quantityCommitted:0});
 });
});
