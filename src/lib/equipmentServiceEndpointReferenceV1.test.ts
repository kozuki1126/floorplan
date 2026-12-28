import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {equipmentServiceEndpointReferencesV1,encodeServiceEndpointRequestV1,inspectEquipmentServiceEndpointReferenceV1,type ServiceEndpointReferenceRequestV1} from './equipmentServiceEndpointReferenceV1';

const bytes=()=>new Uint8Array(readFileSync(new URL('./__fixtures__/mcp31ci-gen2-open-cover-source.json',import.meta.url)));
const reference=equipmentServiceEndpointReferencesV1()[0]!;
const make=(widthMm:number|null=null,depthMm:number|null=200,heightMm:number|null=null):ServiceEndpointReferenceRequestV1=>{
 return {app:'floorplan-equipment-service-endpoint-reference',version:1,referenceId:reference.id,sourceEvidenceSha256:reference.provenance.sourceEvidenceSha256,frame:{kind:'hypothetical-unplaced-product-local-total-extents',widthMm,depthMm,heightMm}};
};
const inspect=(r:ServiceEndpointReferenceRequestV1=make(),b=bytes())=>inspectEquipmentServiceEndpointReferenceV1(encodeServiceEndpointRequestV1(r),b);
const blocked={scope:'manufacturer-static-endpoint-total-dimensions-only',nativeAdmission:false,fixtureCreated:false,supportAdmission:false,physicalAdmission:false,rendererAdmission:false,operationAdmission:false,serviceClearanceAdmission:false,requirementFulfillment:false,budgetContribution:false,actualPosition:null,actualInstalledEnvelope:null,actualForwardProjectionMm:null,actualSweep:null,exactPivot:null,openingAngleDeg:null,actualServiceClearance:null,actualTopLoadVerified:false,paperRetrievalZone:null,rearCableAllowance:null,automaticExternalPrinterAddition:false,placementDirectionResolved:false};

describe('source-bound service endpoint total dimensions only',()=>{
 it('exact reviewed Gen2 identity, source ledger and both static endpoint tuples; no inferred directional geometry',async()=>{
  const b=bytes(),source=JSON.parse(new TextDecoder().decode(b));
  expect(createHash('sha256').update(b).digest('hex')).toBe(reference.provenance.sourceEvidenceSha256);
  expect(createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex')).toBe(reference.provenance.sourceEvidenceGit);
  expect(source.product).toMatchObject({sku:'MCP31CI BK JP',generation:2,bluetooth:false,region:'JP'});expect(source.source).toMatchObject({document:reference.provenance.document,revision:'1.90',page:15,section:'2.1 General specifications'});
  expect(source.closedNominalMm).toEqual([132,140,125]);expect(source.coverOpenNominalMm).toEqual([132,232,125]);
  expect(await inspect()).toMatchObject({...blocked,ok:true,sourceEvidenceVerified:true,reference:{sku:'MCP31CI BK JP',generation:2,registration:'not-registered',closed:[132,140,125],open:[132,232,125],provenance:{qualitativeDirection:'front-down-manual-illustration-only'}},endpointDifferenceMm:[0,92,0]});
 });
 it.each([[200,60,-32],[175,35,-57],[375,235,143],[400,260,168]])('synthetic D%s closed/open residual +/− is total-depth arithmetic only',async(d,c,o)=>{
  const x=await inspect(make(null,d,null));expect(x).toMatchObject({...blocked,ok:true,closed:{status:'known-axes-nonnegative-other-extent-unknown',axes:[{axis:'width',referenceExtentMm:null,residualMm:null},{axis:'depth',residualMm:c},{axis:'height',referenceExtentMm:null,residualMm:null}]},coverOpen:{status:o<0?'known-axis-exceeds-total-extent':'known-axes-nonnegative-other-extent-unknown',axes:[{axis:'width',residualMm:null},{axis:'depth',residualMm:o},{axis:'height',residualMm:null}]}});
 });
 it('exact all-axis numeric comparison still cannot certify any fit or clearances',async()=>{
  const x=await inspect(make(132,232,125));expect(x).toMatchObject({...blocked,ok:true,closed:{status:'all-total-extents-nonnegative-reference-only'},coverOpen:{status:'all-total-extents-nonnegative-reference-only',axes:[{axis:'width',residualMm:0,status:'equal-total-extent'},{axis:'depth',residualMm:0,status:'equal-total-extent'},{axis:'height',residualMm:0,status:'equal-total-extent'}]}});
  const y=await inspect(make(131.99,1000,124.99));expect(y).toMatchObject({...blocked,ok:true,closed:{status:'known-axis-exceeds-total-extent',axes:[{axis:'width',residualMm:-.01},{axis:'depth',residualMm:860},{axis:'height',residualMm:-.01}]}});
 });
 it('strict signed 0.01mm arithmetic preserves negative and exact-zero; never rotates or rounds offsets',async()=>{
  const x=await inspect(make(null,231.99,null));expect(x).toMatchObject({ok:true,coverOpen:{axes:[{}, {residualMm:-.01,status:'exceeds-reference-extent'},{}]}});
  const y=await inspect(make(null,232.01,null));expect(y).toMatchObject({ok:true,coverOpen:{axes:[{}, {residualMm:.01,status:'below-reference-extent'},{}]}});
 });
 it.each([0,-1,NaN,Infinity,200.001,100000.01])('invalid or off-grid frame %s fails closed, no healed default',async(n)=>{
  const r=make(null,n,null); // JSON nonfinite becomes null => still an invalid all-unknown frame.
  expect(await inspect(r)).toMatchObject({...blocked,ok:false,issue:'invalid-hypothetical-frame'});
 });
 it('null unknown axes allowed only when a genuine positive numeric extent exists',async()=>{
  expect(await inspect(make(null,null,null))).toMatchObject({ok:false,issue:'invalid-hypothetical-frame'});
  expect(await inspect(make(120,null,null))).toMatchObject({...blocked,ok:true,closed:{status:'known-axis-exceeds-total-extent',axes:[{axis:'width',residualMm:-12},{axis:'depth',residualMm:null},{axis:'height',residualMm:null}]}});
 });
 it('wrong source version, older generation/alternative model and stale evidence pin fail',async()=>{
  const r=make();
  for(const [v,issue] of [[{...r,version:2},'unsupported-version'],[{...r,referenceId:'star-mcp31l-old'},'unknown-reference'],[{...r,referenceId:'star-mcp31cbi-bk-jp-gen2'},'unknown-reference'],[{...r,referenceId:'mPOP'},'unknown-reference'],[{...r,sourceEvidenceSha256:'0'.repeat(64)},'stale-source-reference']] as const){
   expect(await inspectEquipmentServiceEndpointReferenceV1(JSON.stringify(v,null,2)+'\n',bytes())).toMatchObject({...blocked,ok:false,issue});
  }
 });
 it('extra native support/fixture/actual frame ids, direction or raw nominal geometry rejected',async()=>{
  const r=make();
  for(const v of [{...r,fixtureId:'native-fixture'},{...r,closed:[132,140,125]},{...r,frame:{...r.frame,hostId:'actual-lip'}},{...r,frame:{...r.frame,rotationDeg:90}},{...r,frame:{...r.frame,kind:'actual-installed-plane'}},{...r,frame:{...r.frame,depthMm:'200'}}]){
   expect(await inspectEquipmentServiceEndpointReferenceV1(JSON.stringify(v,null,2)+'\n',bytes())).toMatchObject({...blocked,ok:false});
  }
  const dup=encodeServiceEndpointRequestV1(r).replace('"version": 1,','"version": 2,\n  "version": 1,');
  expect(await inspectEquipmentServiceEndpointReferenceV1(dup,bytes())).toMatchObject({...blocked,ok:false,issue:'invalid-request'});
 });
 it('source byte tamper, absent and malformed evidence denied',async()=>{
  const b=bytes();b[0]!^=1;expect(await inspect(make(),b)).toMatchObject({...blocked,ok:false,issue:'source-evidence-unconfirmed'});
  expect(await inspect(make(),new Uint8Array())).toMatchObject({...blocked,ok:false,issue:'source-evidence-unconfirmed'});
 });
 it('no mutation of caller data or raw source, descriptor is immutable and no automatic printer addition',async()=>{
  const r=make(),b=bytes(),before=encodeServiceEndpointRequestV1(r),sha=createHash('sha256').update(b).digest('hex');
  expect(Object.isFrozen(reference)).toBe(true);expect(Object.isFrozen(reference.closed)).toBe(true);expect(Object.isFrozen(reference.provenance)).toBe(true);
  expect(await inspect(r,b)).toMatchObject({...blocked,ok:true});
  expect(encodeServiceEndpointRequestV1(r)).toBe(before);expect(createHash('sha256').update(b).digest('hex')).toBe(sha);
 });
});
