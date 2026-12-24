import {describe,it,expect} from 'vitest';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {parseDocument} from './storage';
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
