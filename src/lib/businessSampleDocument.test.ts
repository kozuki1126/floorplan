import {describe,it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {parseDocument} from './storage';
import {hasValidCimbaliM26Support,hasValidMod2Support,measureFixtureAuthoredEnvelope} from './fixturePlacement';
import {fixtureSpecificationAuditCsvBlob} from './fixtureSpecificationAudit';
const manifest=JSON.parse(readFileSync('assets/samples/business-samples.json','utf8')) as {scenes:BusinessSampleManifest[]};
describe('sample-driven food/retail documents',()=>{
 it('six scopes, stable IDs, exact source dimensions, round-trip and declared gaps',async()=>{
  expect(manifest.scenes).toHaveLength(6);const out=process.env.BUSINESS_SAMPLE_OUT;const summaries=[];
  if(out)mkdirSync(out,{recursive:true});
  for(const sample of manifest.scenes){
   const {document,diagnostics}=buildBusinessSampleDocument(sample);expect(diagnostics.issues,sample.id).toEqual([]);
   expect(diagnostics.placed).toBe(sample.fixtures.length);
   expect(document.fixtures.every(f=>f.assetPresetId&&f.phase==='new')).toBe(true);
   const parsed=parseDocument(JSON.stringify(document));expect(parsed?.fixtures.map(f=>[f.id,f.x,f.y,f.width,f.depth,f.height,f.rotation])).toEqual(document.fixtures.map(f=>[f.id,f.x,f.y,f.width,f.depth,f.height,f.rotation]));
   expect(parsed?.assets.length).toBe(document.assets.length);
   expect(diagnostics.unplaced.length).toBeGreaterThan(0);summaries.push({id:sample.id,placed:diagnostics.placed,registeredAssets:diagnostics.registeredAssets,gaps:diagnostics.unplaced.length,issues:diagnostics.issues,routes:diagnostics.routes});
   if(out){writeFileSync(out+'/'+sample.id+'.json',JSON.stringify(document,null,2));writeFileSync(out+'/'+sample.id+'-requirements.json',JSON.stringify(diagnostics,null,2));writeFileSync(out+'/'+sample.id+'-specification.csv',await fixtureSpecificationAuditCsvBlob(document).text());}
  }
  expect(summaries.reduce((a,b)=>a+b.placed,0)).toBe(161);
  if(out)writeFileSync(out+'/design-audit.json',JSON.stringify(summaries,null,2));
 });
 it('rejects fabricated nominal sizes and overlap rather than silently scaling',()=>{
  const s=structuredClone(manifest.scenes[0]);const first=s.fixtures[0];const bad={...first,nominalMm:[first.nominalMm[0]+1,first.nominalMm[1],first.nominalMm[2]] as const};const a=buildBusinessSampleDocument({...s,fixtures:[bad]});expect(a.document.fixtures).toHaveLength(0);expect(a.diagnostics.issues).toContain('nominal mismatch:'+first.key);
 });
});

describe('cafe espresso geometric support pilot',()=>{
 const sample=JSON.parse(readFileSync('assets/samples/cafe-espresso-extension.json','utf8')) as BusinessSampleManifest;
 const id=(key:string)=>'fixture-'+sample.id+'-'+key;
 it('preserves the original six sample scopes and adds 28 existing fixture rows with exact grounded supports',()=>{
  const {document,diagnostics}=buildBusinessSampleDocument(sample);
  expect(diagnostics.issues).toEqual([]);
  expect(diagnostics.placed).toBe(28);
  expect(diagnostics.unplaced.map(g=>g.key)).toEqual(['counter','pastry','milk','filtration']);
  const parsed=parseDocument(JSON.stringify(document))!;
  expect(parsed.fixtures.map(f=>[f.id,f.supportFixtureId])).toEqual(document.fixtures.map(f=>[f.id,f.supportFixtureId]));
  const a=parsed.fixtures.find(f=>f.id===id('m26'))!,b=parsed.fixtures.find(f=>f.id===id('mod2'))!;
  expect(a.supportFixtureId).toBe(id('prep'));expect(b.supportFixtureId).toBe(id('prep'));
  expect(hasValidCimbaliM26Support(a,parsed.fixtures)).toBe(true);
  expect(hasValidMod2Support(b,parsed.fixtures)).toBe(true);
  for(const [f,top] of [[a,1.408],[b,1.475]] as const){
   const fl=measureFixtureAuthoredEnvelope(f,parsed.fixtures,2.6)?.fl;
   expect(fl?.reference).toBe('surface');expect(fl?.bottom).toBeCloseTo(.85,9);expect(fl?.top).toBeCloseTo(top,9);
  }
 });
 it('refuses one millimeter overhang, unmatched support and authored floor misclassification',()=>{
  const changed=(key:string,patch:Partial<BusinessSampleManifest['fixtures'][number]>)=>({...sample,fixtures:sample.fixtures.map(f=>f.key===key?{...f,...patch}:f)});
  const overhang=buildBusinessSampleDocument(changed('m26',{yMm:249,rectMm:[3300,249,604,600]}));
  expect(overhang.diagnostics.issues).toContain('invalid grounded support:m26');expect(overhang.document.fixtures.some(f=>f.id===id('m26'))).toBe(false);
  expect(buildBusinessSampleDocument(changed('m26',{supportKey:'unknown'})).diagnostics.issues).toContain('unresolved non-floor support:m26');
  expect(buildBusinessSampleDocument(changed('m26',{placement:'floor',supportKey:undefined})).diagnostics.issues).toContain('placement mismatch:m26');
 });
 it('does not exempt sibling or unrelated collisions even when both children are valid on the deck',()=>{
  const changed={...sample,fixtures:sample.fixtures.map(f=>f.key==='mod2'?{...f,xMm:3400,rectMm:[3400,350,215,405] as const}:f)};
  const {document,diagnostics}=buildBusinessSampleDocument(changed);
  expect(hasValidMod2Support(document.fixtures.find(f=>f.id===id('mod2'))!,document.fixtures)).toBe(true);
  expect(diagnostics.issues).toContain('fixture overlap:'+id('m26')+' / '+id('mod2'));
 });
});

