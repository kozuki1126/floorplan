import {describe,it,expect} from 'vitest';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {fixtureSpecificationAuditCsvBlob} from './fixtureSpecificationAudit';
import {parseDocument} from './storage';
describe('KZ and espresso pilot documents',()=>{
 it('independent exact retail width-height SKU and grounded cafe support',async()=>{
  for(const name of ['convenience-kz-pilot','cafe-espresso-extension']){
   const m=JSON.parse(readFileSync('assets/samples/'+name+'.json','utf8')) as BusinessSampleManifest;
   const {document,diagnostics}=buildBusinessSampleDocument(m);expect(diagnostics.issues).toEqual([]);
   expect(parseDocument(JSON.stringify(document))?.fixtures.map(f=>[f.id,f.height,f.supportFixtureId])).toEqual(document.fixtures.map(f=>[f.id,f.height,f.supportFixtureId]));
   if(name==='convenience-kz-pilot'){expect(document.fixtures.filter(f=>f.assetPresetId?.startsWith('storeexpress-61-651-3-'))).toHaveLength(12);expect(new Set(document.fixtures.filter(f=>f.assetPresetId?.startsWith('storeexpress-61-651-3-')).map(f=>f.height))).toEqual(new Set([1.2,1.65]));}
   const out=process.env.BUSINESS_PILOT_OUT;if(out){mkdirSync(out,{recursive:true});writeFileSync(out+'/'+name+'.json',JSON.stringify(document,null,2));writeFileSync(out+'/'+name+'-audit.json',JSON.stringify(diagnostics,null,2));writeFileSync(out+'/'+name+'-spec.csv',await fixtureSpecificationAuditCsvBlob(document).text());}
  }
 });
});
