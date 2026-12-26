import {describe,expect,it} from 'vitest';
import {loadBusinessSample,BUSINESS_SAMPLE_CHOICES} from './businessSampleLibrary';
import {parseDocument} from './storage';
import type {FloorplanDocument} from '../types';
import {CHECKOUT_1800_ORIGINS,CHECKOUT_1800_STOCK,CHECKOUT_1800_HYPOTHETICAL_BOX,checkout1800Reference} from './checkout1800Reference';
async function load(id:string):Promise<FloorplanDocument>{
 let doc:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return doc!==null;})).toBe(true);
 if(!doc)throw Error(id+' unavailable');return doc;
}
const direct=[['ramen-quick',1500,0],['ramen-bs096-width-trial',1500,0],['ramen-fryer-extension',1500,0],['ramen-hr120bt-cold-access-trial',1500,0],['ramen-mihl10-reference-trial',1500,0],['ramen-mrycl06-fixed-trial',1500,0],['ramen-vtb20-estimated-ticket-trial',1500,0],['bakery',1700,50],['bakery-workline-width-variants',1700,50],['bakery-tre-nb-width-trial',1700,50],['bakery-nkb120-display-trial',1700,50],['cafe-compact',1800,50],['cafe-espresso',1800,50],['apparel',0,0]] as const;
const secondary=[['mini-super',1000,200],['mini-super-mpr3-receiving-trial',1000,200],['mini-super-rcs612n-bagging-trial',1000,200],['mini-super-sar-es90fu-island-trial',1000,200]] as const;
const negative=[['convenience',-100,50],['convenience-open-chilled-trial',-100,50],['convenience-board-gondola-trial',-100,50],['convenience-mrs060-closed-freezer-trial',-100,50],['bakery-mixer-line',-800,50],['bakery-mbk4-stand-trial',-800,50],['bakery-equipment-line',-800,50],['apparel-cutaway-checkout',-1200,0]] as const;
describe('W1800 exact stock source arithmetic, not placement or budget',()=>{
 it('exact distinct 14/4/8 original scope; no menu rewriting',()=>{
  const expected=[...direct,...secondary,...negative].map(x=>x[0]).sort();
  expect(expected).toHaveLength(26);expect(new Set(expected).size).toBe(26);
  expect(Object.keys(CHECKOUT_1800_ORIGINS).sort()).toEqual(expected);
  expect(BUSINESS_SAMPLE_CHOICES).toHaveLength(27);
 });
 for(const [scope,rows] of [['direct',direct],['secondary',secondary],['negative',negative]] as const)
  for(const [id,w,d] of rows)it(scope+' exact '+id,async()=>{
   const doc=await load(id),before=JSON.stringify(doc),r=checkout1800Reference(doc,'level_ground');
   expect(r?.state).toBe('source-arithmetic-only');if(r?.state!=='source-arithmetic-only')throw Error(id+' HOLD');
   expect(r.scope).toBe(scope);expect(r.differenceMm).toEqual([w,d]);expect(r.reservationMm).toEqual([w+1800,d+600]);
   expect(r.hypotheticalCafeTwoWidthDifferenceMm).toBe(id.startsWith('cafe')?0:null);
   expect([r.placement,r.fulfillsDemand,r.admitsFixture,r.contributesToBudget]).toEqual([null,false,false,false]);
   expect(doc.project.planningReference?.gaps.filter(g=>g.state!=='unplaced-reference')).toEqual([]);
   expect(JSON.stringify(doc)).toBe(before);
  });
 it('exact SKU, price and actual raw proof distinct from inferred staff FL/operational maximum',()=>{
  const s=CHECKOUT_1800_STOCK,b=CHECKOUT_1800_HYPOTHETICAL_BOX;
  expect([s.sku,s.nominalMm,s.closedModelMm,s.sourceStaffWorktopFlMm,s.modelStaffWorktopFlMm,s.sourceSmalltopDepthMm]).toEqual(['61-830-21-2',[1800,600,1100],[1800,600,1100],null,900,200]);
  expect([s.sourceLeftBayMm,s.sourceRightBayMm,s.shelfCount,s.closedDrawerCount,s.rightLockCount]).toEqual([[1156,579,648],[568,579,648],[2,1],3,1]);
  expect([s.sourcePriceExTaxYen,s.priceObservedOn,s.visualState,s.actualMaximumEnvelope,s.registered,s.physicalFit]).toEqual([145000,'2026-12-26','HOLD',null,false,'not-assessed']);
  expect([s.rawProofGit,s.nearSha256,s.orthographicProofGit]).toEqual(['7f6df12d29cc8dfd9c7680699c690bdcf44dee2b','744e4c18dcbe837727c37bf06e54f55d1cfdc86b738406922e4c093929f5d7eb','207051c2cbbd87c549cc2adf8de94ff93494dd1a']);
  expect([b.boxMm,b.leftDifferenceMm,b.rightDifferenceMm,b.insertion,b.shelfClearance,b.placement]).toEqual([[900,500,250],[256,79,398],[-332,79,398],'not-assessed','not-assessed',null]);
 });
 it('edited, wrong level, duplicate/source/rect/label and ordinary no-source rejected',async()=>{
  const doc=await load('ramen-quick');const hold={state:'hold',reason:'source-or-layout-unverified'};
  expect(checkout1800Reference(doc,'upper')).toEqual(hold);
  const edit=structuredClone(doc);edit.fixtures[0].x+=.001;expect(checkout1800Reference(edit,'level_ground')).toEqual(hold);
  const wrong=structuredClone(doc);const origin=wrong.project.planningReference!;wrong.project.planningReference={...origin,origin:{...origin.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}};expect(checkout1800Reference(wrong,'level_ground')).toEqual(hold);
  const altered=structuredClone(doc);const ref=altered.project.planningReference!;const gap=ref.gaps.find(g=>g.key==='counter')!;
  altered.project.planningReference={...ref,gaps:ref.gaps.map(g=>g===gap?{...g,rectMm:[300,3000,3301,600]}:g)};expect(checkout1800Reference(altered,'level_ground')).toEqual(hold);
  altered.project.planningReference={...ref,gaps:ref.gaps.map(g=>g===gap?{...g,label:'別'}:g)};expect(checkout1800Reference(altered,'level_ground')).toEqual(hold);
  altered.project.planningReference={...ref,gaps:[...ref.gaps,gap]};expect(checkout1800Reference(altered,'level_ground')).toEqual(hold);
  altered.project.planningReference=undefined;expect(checkout1800Reference(altered,'level_ground')).toBeNull();
 });
 it('other exact sample has no reference',async()=>{
  const other=BUSINESS_SAMPLE_CHOICES.find(x=>!Object.prototype.hasOwnProperty.call(CHECKOUT_1800_ORIGINS,x.id))!;
  expect(other).toBeDefined();expect(checkout1800Reference(await load(other.id),'level_ground')).toBeNull();
 });
});
