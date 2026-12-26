import {describe,it,expect} from 'vitest';
import type {FloorplanDocument} from '../types';
import {loadBusinessSample} from './businessSampleLibrary';
import {parseDocument} from './storage';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {beginCheckoutCustomPlateSession,checkoutCustomPlateTenths,emptyCheckoutCustomPlateDraft,quoteCheckoutCustomPlateResidual,validateCheckoutCustomPlate,type CheckoutCustomPlateContext,type CheckoutCustomPlateDraftV1,type CheckoutCustomPlateSession} from './checkoutCustomPlateReferenceV1';
import {buildCheckoutCustomPlateReferenceArtifacts} from './checkoutCustomPlateReferenceSvg';
import {CHECKOUT_LONG_ORIGINS,CHECKOUT_LONG_STOCK,checkoutLongRunComparison} from './checkoutLongRunComparison';
import {planningReferenceStatus} from './planningReservationReference';

async function load(id:string){
 let doc:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return doc!==null;})).toBe(true);
 if(!doc)throw Error('sample load failed');return doc as FloorplanDocument;
}
const context=(document:FloorplanDocument,epoch=0):CheckoutCustomPlateContext=>({document,visible:true,activeLevelId:'level_ground',selectedGapKey:'counter',scopeEpoch:epoch});
const qa=(alternate=false):CheckoutCustomPlateDraftV1=>({schemaVersion:1,designIntent:'both',seamScenario:alternate?'designer-explicit':'source-assumption',alternateJointEach:alternate?'20':'',width:alternate?'160':'180',depth:'600',topFl:'900',thickness:'30',leftMargin:'0',rightMargin:'0',end:'right',depthAlignment:'center'});
function requireSession(c:CheckoutCustomPlateContext):CheckoutCustomPlateSession{
 const b=beginCheckoutCustomPlateSession(c);expect(b.state).toBe('ready-session');
 if(b.state!=='ready-session')throw Error('scope not admitted');return b.session;
}
function requireRecipe(c:CheckoutCustomPlateContext,s:CheckoutCustomPlateSession,d:CheckoutCustomPlateDraftV1){
 const r=validateCheckoutCustomPlate(c,s,d);expect(r.state).toBe('ready-reference-only');
 if(r.state!=='ready-reference-only')throw Error('not ready');return r.recipe;
}
const find=(n:SvgNode,role:string):SvgNode[]=>[...(n.attributes['data-role']===role?[n]:[]),...n.children.flatMap(c=>find(c,role))];
const num=(n:SvgNode,k:string)=>Number(n.attributes[k]);
describe('independent custom plate reference: exact source, explicit fields, no product authority',()=>{
 it.each(['bakery','bakery-workline-width-variants','bakery-tre-nb-width-trial','bakery-nkb120-display-trial'])('existing four source cases, both QA alternatives, no document change: %s',async id=>{
  const doc=await load(id),c=context(doc),before=JSON.stringify(doc),s=requireSession(c);
  expect(planningReferenceStatus(doc)).toBe('original-layout');
  const blank=emptyCheckoutCustomPlateDraft();
  expect(Object.entries(blank).filter(([k])=>k!=='schemaVersion').every(([,v])=>v==='')).toBe(true);
  expect(validateCheckoutCustomPlate(c,s,blank)).toMatchObject({state:'incomplete',field:'seamScenario'});
  for(const isAlt of [false,true]){
   const d=Object.freeze(qa(isAlt)),draftBefore=JSON.stringify(d),r=requireRecipe(c,s,d),W=isAlt?1600:1800,X=isAlt?36900:36700;
   const quote=quoteCheckoutCustomPlateResidual(c,s,{...d,width:''});expect(quote).toMatchObject({state:'quote-only',maximumResidual10:W,sourceResidual10:1800,positive:true});expect(r.designer.designIntent).toBe('both');
   expect(r.source.sourceVersion).toBe(CHECKOUT_LONG_ORIGINS[id as keyof typeof CHECKOUT_LONG_ORIGINS].version);
   expect(r.source.sourceFrame10).toEqual([3500,52000,35000,6500]);
   expect(r.source.stock.map(st=>[st.key,st.sku,st.nominal10,st.staffFl10,st.modelEnvelopeTop10])).toEqual((['A','B','C'] as const).map(k=>{const q=CHECKOUT_LONG_STOCK[k];return [k,q.sku,q.nominalMm.map(n=>n*10),q.sourceWorktopHeightMm! *10,q.modelReferenceMm![2]*10];}));
   expect(r.source.sourceJointEach10).toBe(100);expect(r.source.sourceResidual10).toBe(1800);
   expect(r.designer.jointEach10).toBe(isAlt?200:100);
   expect(r.reference.maximumResidual10).toBe(W);expect(r.reference.localDimensions10).toEqual([W,6000,300]);
   expect(r.reference.plateRect10).toEqual([X,52250,W,6000]);expect(r.reference.bottomFl10).toBe(8700);expect(r.reference.topFl10).toBe(9000);
   expect(r.reference.staffPlaneDifferences10.map(q=>q.difference10)).toEqual([0,0,0]);expect(r.reference.bEnvelopeTopDifference10).toBe(-100);
   expect(r.reference.nominalBodyOutlines.map(o=>o.rect10[2])).toEqual([12000,12000,9000]);
   expect(r.reference.nominalBodyOutlines.at(-1)!.rect10[0]+r.reference.nominalBodyOutlines.at(-1)!.rect10[2]).toBe(X);
   expect(r.restrictions).toEqual({normalRegistration:false,physicalCertification:false,contributesToBudget:false,fulfillsDemand:false,admitsFixture:false,support:null,fixing:null,attachment:null,actualFit:null,safeLoad:null,customPriceExTaxYen:null,materialSpecification:null,installedEnvelope:null,actualContinuousTop:null,quantity:null,glbGenerated:false});
   expect(JSON.stringify(d)).toBe(draftBefore);expect(Object.isFrozen(r)).toBe(true);
  }
  const ref=doc.project.planningReference!,gap=ref.gaps.find(g=>g.key==='counter')!;
  expect(checkoutLongRunComparison(ref,gap,doc.project,'original-layout','level_ground')).toMatchObject({state:'source-arithmetic-only',rows:expect.arrayContaining([expect.objectContaining({sourceStockKeys:['A','B','C'],hypotheticalJointEachMm:10,widthDifferenceWithHypotheticalJointsMm:180,separateSourcePricesExTaxYen:245000})])});
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('strict decimal lexemes, no implicit zero or approximate rounding',()=>{
  for(const raw of ['',' ','-1','+1','.5','01','1.00','1.05','1e3','Infinity','NaN','1mm','１.２','1000000'])expect(checkoutCustomPlateTenths(raw)).toBeNull();
  expect(checkoutCustomPlateTenths('0')).toBe(0);expect(checkoutCustomPlateTenths('0.1')).toBe(1);expect(checkoutCustomPlateTenths('180.0')).toBe(1800);expect(checkoutCustomPlateTenths('20.1')).toBe(201);
 });
 it('reject absent, malformed, stale width and nonpositive residual; explicit top change and 0.1 mm',async()=>{
  const c=context(await load('bakery')),s=requireSession(c),d=qa(true);
  const invalid:Partial<CheckoutCustomPlateDraftV1>[]=[
   {width:'180'},{width:'0'},{width:'-1'},{width:'160.1'},{width:'159.9'},
   {alternateJointEach:'100',width:'1'},{alternateJointEach:'100.1',width:'1'},
   {alternateJointEach:'20.01'},{depth:'650.1'},{depth:'600.1'},{depth:'0'},
   {thickness:'0'},{thickness:'900.1'},{topFl:'29'},{topFl:'2800.1'},{topFl:'NaN'},
   {leftMargin:'-1'},{rightMargin:'1'},{width:'160.00'}
  ];
  for(const p of invalid)expect(validateCheckoutCustomPlate(c,s,{...d,...p}).state,JSON.stringify(p)).toBe('invalid');
  for(const p of [{width:''},{depth:''},{topFl:''},{thickness:''},{leftMargin:''},{rightMargin:''},{alternateJointEach:''},{end:'' as const},{depthAlignment:'' as const},{seamScenario:'' as const},{designIntent:'' as const}])
   expect(validateCheckoutCustomPlate(c,s,{...d,...p}).state,JSON.stringify(p)).toBe('incomplete');
  const r=requireRecipe(c,s,{...d,topFl:'920'});expect(r.reference.bottomFl10).toBe(8900);expect(r.reference.staffPlaneDifferences10.map(q=>q.difference10)).toEqual([200,200,200]);expect(r.reference.bEnvelopeTopDifference10).toBe(100);
  const v=requireRecipe(c,s,{...d,alternateJointEach:'20.1',width:'159.8'});expect(v.reference.localDimensions10).toEqual([1598,6000,300]);expect(v.reference.plateRect10[0]).toBe(36902);
  const source=requireRecipe(c,s,{...qa(),alternateJointEach:'NaN'});expect(source.designer.jointEach10).toBe(100); // inactive field cannot alter selected source assumption
  const withMargins=requireRecipe(c,s,{...d,width:'157',leftMargin:'1.5',rightMargin:'1.5'});expect(withMargins.reference.plateRect10).toEqual([36915,52250,1570,6000]);
 });
 it('wrong origins, off/selection/level/doc epoch; return cannot reuse session',async()=>{
  for(const id of ['ramen-quick','bakery-mixer-line','convenience','mini-super'])expect(beginCheckoutCustomPlateSession(context(await load(id))).state).toBe('not-applicable');
  const doc=await load('bakery'),c=context(doc),s=requireSession(c);
  for(const next of [{...c,visible:false},{...c,selectedGapKey:'flour'},{...c,activeLevelId:'level_other'},{...c,scopeEpoch:1},{...c,document:{...doc}}]){
   expect(validateCheckoutCustomPlate(next,s,qa()).state).toBe('hold-stale');
   expect(buildCheckoutCustomPlateReferenceArtifacts(next,s,qa()).state).toBe('hold-stale');
  }
  // Returning to an original selection still advances the UI host epoch.
  const returned={...c,scopeEpoch:2};expect(validateCheckoutCustomPlate(returned,s,qa()).state).toBe('hold-stale');
  expect(requireRecipe(returned,requireSession(returned),qa()).reference.localDimensions10).toEqual([1800,6000,300]);
  const ref=doc.project.planningReference!,stale={...doc,project:{...doc.project,planningReference:{...ref,origin:{...ref.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}}}};
  expect(beginCheckoutCustomPlateSession(context(stale)).state).toBe('hold-stale');
  const changed={...doc,fixtures:doc.fixtures.map((f,i)=>i===0?{...f,x:f.x+.001}:f)};
  expect(beginCheckoutCustomPlateSession(context(changed)).state).toBe('hold-stale');
 });
 it('deterministic reference-only XML plus recipe; independent plan/elevation scale extract',async()=>{
  const c=context(await load('bakery')),s=requireSession(c);
  for(const alt of [false,true]){
   const one=buildCheckoutCustomPlateReferenceArtifacts(c,s,qa(alt)),two=buildCheckoutCustomPlateReferenceArtifacts(c,s,qa(alt));
   expect(one).toEqual(two);if(one.state!=='ready-reference-only')throw Error('not ready');
   const root=parseSvg(one.svg),json=JSON.parse(one.recipeJson);
   expect(root.attributes['data-normal-export']).toBe('false');expect(root.attributes['data-conformity']).toBe('not-certified');
   expect(JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text)).toEqual(json);
   expect(json).toEqual(one.recipe);expect(json.purpose).toBe('non-stock-custom-plate-reference-only');
   const planDen=num(root,'data-plan-scale-denominator'),flDen=num(root,'data-elevation-scale-denominator');
   const f=find(root,'custom-plate-source-frame')[0],p=find(root,'custom-plate-plan')[0],e=find(root,'custom-plate-elevation')[0],fl=find(root,'custom-plate-fl-zero')[0];
   expect(find(root,'custom-plate-stock-nominal-outline')).toHaveLength(3);
   expect(num(p,'width')*planDen).toBeCloseTo(alt?160:180,5);expect(num(p,'height')*planDen).toBeCloseTo(600,5);
   expect((num(p,'x')-num(f,'x'))*planDen+350).toBeCloseTo(alt?3690:3670,5);
   expect((num(p,'y')-num(f,'y'))*planDen+5200).toBeCloseTo(5225,5);
   expect(num(e,'width')*flDen).toBeCloseTo(alt?160:180,5);expect(num(e,'height')*flDen).toBeCloseTo(30,5);
   expect((num(fl,'y1')-num(e,'y'))*flDen).toBeCloseTo(900,5);expect((num(fl,'y1')-num(e,'y')-num(e,'height'))*flDen).toBeCloseTo(870,5);
   expect(one.svg).toContain('特寸天板・設計参考（非商品・通常図面外）');expect(one.svg).toContain('登録外形差 −10');expect(one.svg).toContain('特寸価格未確認・見積外');
  }
  const invalid=buildCheckoutCustomPlateReferenceArtifacts(c,s,{...qa(),width:''});
  expect(invalid.state).toBe('incomplete');expect('svg'in invalid).toBe(false);expect('recipeJson'in invalid).toBe(false);
 });
});
