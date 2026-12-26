import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {FloorplanDocument} from '../types';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {beginCheckoutCustomPlateSession,type CheckoutCustomPlateDraftV1} from '../lib/checkoutCustomPlateReferenceV1';
import {buildCheckoutCustomPlateReferenceArtifacts} from '../lib/checkoutCustomPlateReferenceSvg';
import {CheckoutCustomPlateReferenceEntry,saveCheckoutCustomPlateReference,customPlateTabBoundary} from './CheckoutCustomPlateReferenceDialog';
import {CheckoutLongRunComparisonPanel} from './CheckoutLongRunComparisonPanel';
import {checkoutLongRunComparison} from '../lib/checkoutLongRunComparison';
async function docOf(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('missing sample');return result;
}
const context=(document:FloorplanDocument)=>({document,visible:true,activeLevelId:'level_ground',selectedGapKey:'counter',scopeEpoch:1});
const draft:CheckoutCustomPlateDraftV1={schemaVersion:1,seamScenario:'designer-explicit',designIntent:'both',alternateJointEach:'20',width:'160',depth:'600',topFl:'900',thickness:'30',leftMargin:'0',rightMargin:'0',end:'right',depthAlignment:'center'};
describe('custom plate explicit isolated launcher and reviewed SVG save port',()=>{
 it('only wraps native tab endpoints and heading reverse; middle traversal and dynamic disabled save use live eligible order',()=>{
  const heading='heading',blank=['intent','seam','W','D','FL','T','left','right','position','preview','close'];
  expect(customPlateTabBoundary('close',blank,false,heading)).toBe('intent');
  expect(customPlateTabBoundary('intent',blank,true,heading)).toBe('close');
  expect(customPlateTabBoundary(heading,blank,true,heading)).toBe('close');
  expect(customPlateTabBoundary(heading,blank,false,heading)).toBeNull();
  expect(customPlateTabBoundary('intent',blank,false,heading)).toBeNull();
  expect(customPlateTabBoundary('close',blank,true,heading)).toBeNull();
  for(const f of blank.slice(1,-1))for(const reverse of [false,true])expect(customPlateTabBoundary(f,blank,reverse,heading)).toBeNull();
  const ready=['intent','seam','alternateJoint',...blank.slice(2,-1),'save','close'];
  expect(customPlateTabBoundary('save',ready,false,heading)).toBeNull();
  expect(customPlateTabBoundary('close',ready,false,heading)).toBe('intent');
  expect(customPlateTabBoundary('intent',ready,true,heading)).toBe('close');
  expect(customPlateTabBoundary('outside',ready,false,heading)).toBeNull();
  expect(customPlateTabBoundary(null,ready,true,heading)).toBeNull();
  expect(customPlateTabBoundary('close',[],false,heading)).toBeNull();
 });
 it('one source entry only, in primary disclosure, no modal on initial SSR, old standalone comparison unchanged',async()=>{
  const document=await docOf('bakery'),c=context(document),ref=document.project.planningReference!,g=ref.gaps.find(x=>x.key==='counter')!,r=checkoutLongRunComparison(ref,g,document.project,'original-layout','level_ground');
  expect(r?.state).toBe('source-arithmetic-only');if(!r)throw Error('scope missing');
  const old=renderToStaticMarkup(<CheckoutLongRunComparisonPanel readout={r}/>);
  expect(old).not.toContain('特寸天板を検討');
  const {scopeEpoch:_,...entry}=c;void _;
  const html=renderToStaticMarkup(<CheckoutLongRunComparisonPanel readout={r} customPlateContext={entry}/>);
  expect(html.match(/特寸天板を検討/g)).toHaveLength(1);expect(html).not.toContain('<dialog');expect(html).toContain('幅差 +180 mm');
  for(const other of [{...entry,visible:false},{...entry,selectedGapKey:'flour'},{...entry,activeLevelId:'other'}])expect(renderToStaticMarkup(<CheckoutCustomPlateReferenceEntry context={other}/>)).toBe('');
  const ramen=await docOf('ramen-quick');
  expect(renderToStaticMarkup(<CheckoutCustomPlateReferenceEntry context={{...entry,document:ramen}}/>)).toBe('');
 });
 it('explicitly reviewed recipe only; no regular document mutation, stale/change/blank reason reject without download',async()=>{
  const document=await docOf('bakery'),c=context(document),before=JSON.stringify(document),d={...draft};
  const start=beginCheckoutCustomPlateSession(c);if(start.state!=='ready-session')throw Error('session missing');
  const s=start.session,reviewed=buildCheckoutCustomPlateReferenceArtifacts(c,s,d);
  if(reviewed.state!=='ready-reference-only')throw Error('reference missing');
  expect(reviewed.recipe.designer.designIntent).toBe('both');expect(reviewed.svg).toContain('設計目的：残幅・天板高さの参考比較');
  const saves:{blob:Blob;file:string}[]=[];const save=(blob:Blob,file:string)=>{saves.push({blob,file});};
  for(const changed of [{...c,visible:false},{...c,scopeEpoch:2},{...c,selectedGapKey:'flour'}])expect(saveCheckoutCustomPlateReference(changed,s,d,reviewed.recipeJson,save).ok).toBe(false);
  for(const data of [{...d,designIntent:'' as const},{...d,topFl:'920'},{...d,width:'180'}])expect(saveCheckoutCustomPlateReference(c,s,data,reviewed.recipeJson,save).ok).toBe(false);
  expect(saves).toHaveLength(0);
  expect(saveCheckoutCustomPlateReference(c,s,d,reviewed.recipeJson,save).ok).toBe(true);
  expect(saves).toHaveLength(1);expect(saves[0].file).toBe('custom-checkout-plate-reference.svg');expect(await saves[0].blob.text()).toBe(reviewed.svg);
  expect(JSON.stringify(document)).toBe(before);expect(d).toEqual(draft);
 });
});
