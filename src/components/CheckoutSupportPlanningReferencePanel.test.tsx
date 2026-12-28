import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from '../lib/storage';
import {deriveWalkthroughSourceLinkV1} from '../lib/walkthroughPlanV1';
import {CHECKOUT_REFERENCE_V1,inspectCheckoutSupportPlanningRefV1,type CheckoutSupportPlanningRefV1,type CheckoutSurfaceRoleV1} from '../lib/checkoutSupportPlanningRefV1';
import type {Fixture} from '../types';
import {CheckoutSupportPlanningReferencePanel,type CheckoutSupportPlanningReferencePanelProps} from './CheckoutSupportPlanningReferencePanel';

const host:Fixture={id:'host-test',name:'BL005 synthetic host',kind:'counter',levelId:'level_ground',assetPresetId:CHECKOUT_REFERENCE_V1.host.presetId,manufacturer:'ストア・エキスプレス',model:'61-830-18-1',sourceUrl:'https://www.store-express.com/shop/g/g61-830-18-1/',shapeKey:'checkout-smalltop-open-reference',placementMode:'floor',x:2.95,y:3.45,width:1.2,depth:.6,height:1.1,rotation:0,color:'#e6e4df',phase:'new',locked:false};
const read=(path:string)=>new Uint8Array(readFileSync(path));
async function props(role:CheckoutSurfaceRoleV1='staff-main-exposed'){
 const d=makeDocument({...createDefaultProject('cafe'),id:'synthetic-checkout-panel'},[],[{...host}],[]);
 const doc={...d,fixtures:[{...host}]},before=JSON.stringify(doc),rawNative=new TextEncoder().encode(before),link=await deriveWalkthroughSourceLinkV1(doc);
 if(!link)throw Error('source link');
 const reference:CheckoutSupportPlanningRefV1={app:'floorplan-checkout-support-planning-reference',version:1,source:{projectId:doc.project.id,documentVersion:4,profile:'native-v4-scene-no-view-time-sha256-v1',canonicalSha256:link.sha256,rawNativeSha256:createHash('sha256').update(rawNative).digest('hex')},host:{...CHECKOUT_REFERENCE_V1.host,fixtureId:host.id,levelId:host.levelId,pose:{xMm:2950,yMm:3450,rotationDeg:0,widthMm:1200,depthMm:600,heightMm:1100}},role,device:{...CHECKOUT_REFERENCE_V1.device,envelopeMm:[359,280,419]},poseLocalMm:{centerX:0,centerY:role==='staff-main-exposed'?-100:200,rotationDeg:0},state:'planning-reference-only',limits:{load:'unknown',installation:'unknown',operation:'unknown',electrical:'unknown'}};
 const inspection=await inspectCheckoutSupportPlanningRefV1(JSON.stringify(reference),doc,{rawNative,hostNear:read('src/assets/builtin/storeexpress-61-830-18-1-white-smalltop-open-h1100-v0.1.0-near.glb'),deviceNear:read('src/assets/builtin/toshibatec-qt300-15-white-max419-v0.1.1-near.glb'),hostCatalog:read('assets/catalog/storeexpress-61-830-18-1-white-smalltop-open-h1100.json'),deviceCatalog:read('assets/catalog/toshibatec-qt300-15-white-max419.json')});
 const selection={hostId:host.id,role},contextKey='synthetic-reference-epoch-1-'+role;
 const p:CheckoutSupportPlanningReferencePanelProps={hosts:[{id:host.id,label:'BL005 レジ台 1'}],selection,contextKey,readout:{contextKey,selection,inspection},pending:false,onSelectionChange:()=>{throw Error('SSR must not invoke callback')}};
 return {p,doc,before,reference,rawNative};
}
const html=(p:CheckoutSupportPlanningReferencePanelProps)=>renderToStaticMarkup(<CheckoutSupportPlanningReferencePanel {...p}/>);
const warning='実載置未対応・荷重/施工未確認。';
describe('unmounted checkout reference panel (synthetic native source; actual verified assets)',()=>{
 it('staff surface exact source-derived W/D residual, real role choice, no write or affirmative placement',async()=>{
  const {p,doc,before,reference,rawNative}=await props(),r=JSON.stringify(reference),raw=createHash('sha256').update(rawNative).digest('hex'),ui=html(p);
  expect(p.readout?.inspection.ok).toBe(true);
  for(const s of ['POS載置の参考','カウンター候補','BL005 レジ台 1','スタッフ作業面 FL900 mm','お客様側小天板 FL1100 mm','投影内（参考のみ）','幅余り','796.6 mm','奥行余り','120 mm',warning,'投影の詳細','機器上端 FL1319 mm','配置・価格・通常出力には反映しません。'])expect(ui).toContain(s);
  expect(ui).toContain('<fieldset');expect(ui).toContain('<legend>参考面</legend>');expect(ui.match(/type="radio"/g)).toHaveLength(2);expect(ui.match(/min-height:44px/g)).toHaveLength(4);expect(ui).toContain('role="status"');expect(ui).toContain('aria-describedby');expect(ui).toContain('<details>');expect(ui).not.toContain('<details open');
  expect(ui).not.toMatch(/>配置する<|>保存<|>合格<|>安全<|<button/);
  expect(JSON.stringify(doc)).toBe(before);expect(JSON.stringify(reference)).toBe(r);expect(createHash('sha256').update(rawNative).digest('hex')).toBe(raw);
 });
 it('smalltop shows exact 80mm depth shortage, reference overhang and separate FL1100 not auto-adjust or placement',async()=>{
  const {p}=await props('customer-small-top'),ui=html(p);
  expect(p.readout?.inspection).toMatchObject({ok:false,issue:'overhang'});
  for(const s of ['投影はみ出し','幅余り','841 mm','奥行不足','80 mm','縁はみ出し','基準面 FL1100 mm','機器上端 FL1519 mm',warning])expect(ui).toContain(s);
  expect(ui).not.toContain('投影内（参考のみ）');
 });
 it.each(['unselected','wrong-host','wrong-role','stale-context','null-context','pending','missing','no-host','duplicate-host'] as const)('never leaks old metrics for %s',async(mode)=>{
  const {p}=await props();
  const cases:Record<typeof mode,CheckoutSupportPlanningReferencePanelProps>={
   unselected:{...p,selection:{...p.selection,hostId:''}},
   'wrong-host':{...p,hosts:[...p.hosts,{id:'other',label:'別の候補'}],selection:{...p.selection,hostId:'other'}},
   'wrong-role':{...p,selection:{...p.selection,role:'customer-small-top'}},
   'stale-context':{...p,contextKey:'source-replaced'},
   'null-context':{...p,contextKey:null},
   pending:{...p,pending:true},
   missing:{...p,readout:null},
   'no-host':{...p,hosts:[]},
   'duplicate-host':{...p,hosts:[...p.hosts,...p.hosts]},
  };
  const ui=html(cases[mode]);expect(ui).toContain(warning);
  for(const s of ['投影内（参考のみ）','796.6 mm','120 mm','投影の詳細','機器上端'])expect(ui).not.toContain(s);
  expect(ui).not.toContain('data-role="checkout-support-reference-metrics"');
 });
 it('source HOLD without geometry never treated as zero residual or proof',async()=>{
  const {p}=await props();if(!p.readout)throw Error('readout');
  for(const [issue,label] of [['stale-source','原本変更・再照合が必要'],['source-unconfirmed','原本未確認'],['asset-mismatch','モデル原本不一致']] as const){
   const {inspection}=p.readout;
   const ui=html({...p,readout:{...p.readout,inspection:{nativeAdmission:inspection.nativeAdmission,supportAdmission:inspection.supportAdmission,fixtureCreated:inspection.fixtureCreated,physicalAdmission:inspection.physicalAdmission,rendererAdmission:inspection.rendererAdmission,videoAdmission:inspection.videoAdmission,collision:'not-assessed',load:'unknown',installation:'unknown',operation:'unknown',electrical:'unknown',ok:false,issue}}});
   expect(ui).toContain(label);expect(ui).toContain(warning);expect(ui).not.toContain('data-role="checkout-support-reference-metrics"');expect(ui).not.toContain('投影内（参考のみ）');
  }
 });
});
