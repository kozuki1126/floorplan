import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {equipmentServiceEndpointReferencesV1,encodeServiceEndpointRequestV1,inspectEquipmentServiceEndpointReferenceV1,type ServiceEndpointReferenceRequestV1} from './equipmentServiceEndpointReferenceV1';
import {verifiedNativeManifestForPreset} from './verifiedImportRegistry';
import {HR120BT_DRAWING} from './hr120btDrawingReference';

const refs=equipmentServiceEndpointReferencesV1(),printer=refs[0]!,hr=refs[1]!,bk=refs[2]!;
const b=(n:string)=>new Uint8Array(readFileSync(new URL('./__fixtures__/'+n,import.meta.url)));
const hb=()=>b('hr120bt-service-endpoint-source.json'),bb=()=>b('bkw62k-service-endpoint-source.json'),pb=()=>b('mcp31ci-gen2-open-cover-source.json');
const sha=(v:Uint8Array)=>createHash('sha256').update(v).digest('hex');
const git=(v:Uint8Array)=>createHash('sha1').update(`blob ${v.length}\0`).update(v).digest('hex');
const req=(r:typeof hr,widthMm:number|null,depthMm:number|null,heightMm:number|null):ServiceEndpointReferenceRequestV1=>({app:'floorplan-equipment-service-endpoint-reference',version:1,referenceId:r.id,sourceEvidenceSha256:r.provenance.sourceEvidenceSha256,frame:{kind:'hypothetical-unplaced-product-local-total-extents',widthMm,depthMm,heightMm}});
const inspect=(r:typeof hr,bytes:Uint8Array,w:number|null,d:number|null,h:number|null)=>inspectEquipmentServiceEndpointReferenceV1(encodeServiceEndpointRequestV1(req(r,w,d,h)),bytes);
const no={scope:'manufacturer-static-endpoint-total-dimensions-only',nativeAdmission:false,fixtureCreated:false,supportAdmission:false,physicalAdmission:false,rendererAdmission:false,operationAdmission:false,serviceClearanceAdmission:false,requirementFulfillment:false,budgetContribution:false,actualPosition:null,actualInstalledEnvelope:null,actualForwardProjectionMm:null,actualSweep:null,exactPivot:null,openingAngleDeg:null,actualServiceClearance:null,actualTopLoadVerified:false,paperRetrievalZone:null,rearCableAllowance:null,automaticExternalPrinterAddition:false,placementDirectionResolved:false};

describe('registered equipment static source endpoint comparisons, no native placements',()=>{
 it.each([{r:hr,raw:hb,near:'hoshizaki-hr120bt-handle683-v0.1.0-near.glb',dims:[1200,683,1910]},{r:bk,raw:bb,near:'combiwith-bkw62k-open-reference-v0.1.0-near.glb',dims:[286,280,676]}])('exact reviewed source bytes and existing registered Near pins, $near',({r,raw,near,dims})=>{
  if(r.registration!=='integrated-development-reference')throw Error('registered reference expected');
  const bytes=raw(),source=JSON.parse(new TextDecoder().decode(bytes));expect(sha(bytes)).toBe(r.provenance.sourceEvidenceSha256);expect(git(bytes)).toBe(r.provenance.sourceEvidenceGit);
  expect(source).toMatchObject({referenceId:r.id,registration:r.registration,closedMm:r.closed,openMm:r.open,closedBasis:r.closedBasis,openBasis:r.openBasis,physicalAdmission:false,operationAdmission:false,rendererAdmission:false,budgetContribution:false});
  const catalog=new Uint8Array(readFileSync(r.sourceCatalog.path));expect(sha(catalog)).toBe(r.sourceCatalog.sha256);expect(git(catalog)).toBe(r.sourceCatalog.git);
  const actualNear=new Uint8Array(readFileSync('src/assets/builtin/'+near));expect(sha(actualNear)).toBe(r.registeredAsset.nearSha256);expect(actualNear.length).toBe(r.registeredAsset.nearBytes);
  const m=verifiedNativeManifestForPreset(r.registeredAsset.presetId,'near',r.registeredAsset.revision);expect(m).toMatchObject({sha256:r.registeredAsset.nearSha256,byteLength:r.registeredAsset.nearBytes,dimensionsMm:{width:dims[0],depth:dims[1],height:dims[2]}});
 });
 it('HR-120BT exact source drawing components, no invented open height or forward direction',async()=>{
  const x=await inspect(hr,hb(),1300,1000,2000);
  expect(HR120BT_DRAWING).toMatchObject({id:'hoshizaki-hr120bt-handle683',width:1200,depth:683,height:1910,nominalDepth:650,handleProjection:33,openDepth:1191,openSideProjection:58});
  expect(x).toMatchObject({...no,ok:true,sourceEvidenceVerified:true,reference:{sku:'HR-120BT',registration:'integrated-development-reference',closed:[1200,683,1910],open:[1316,1191,null],openBasis:['derived-body-plus-two-lateral-reference-projections','dimensioned-open-plan-depth-reference','unknown-open-height']},closed:{status:'all-total-extents-nonnegative-reference-only',axes:[{axis:'width',residualMm:100},{axis:'depth',residualMm:317},{axis:'height',residualMm:90}]},openEndpoint:{state:'door-open-plan-reference',status:'known-axis-exceeds-total-extent',axes:[{axis:'width',endpointMm:1316,residualMm:-16},{axis:'depth',endpointMm:1191,residualMm:-191},{axis:'height',endpointMm:null,referenceExtentMm:2000,residualMm:null,status:'unknown-source-endpoint-extent'}]},endpointDifferenceMm:[116,508,null]});
  expect(x).not.toHaveProperty('coverOpen');
 });
 it('unknown open source height cannot be treated as pass when hypothetical known axes nonnegative',async()=>{
  expect(await inspect(hr,hb(),1500,1200,2500)).toMatchObject({...no,ok:true,openEndpoint:{status:'known-axes-nonnegative-source-extent-unknown',axes:[{residualMm:184},{residualMm:9},{endpointMm:null,residualMm:null}]}});
  expect(await inspect(hr,hb(),null,null,2000)).toMatchObject({...no,ok:true,closed:{status:'known-axes-nonnegative-other-extent-unknown'},openEndpoint:{status:'no-comparable-known-axis'}});
  expect(await inspect(hr,hb(),null,1190.99,null)).toMatchObject({...no,ok:true,openEndpoint:{status:'known-axis-exceeds-total-extent',axes:[{}, {residualMm:-.01},{}]}});
 });
 it('BK-W62K manufacturer exact closed/open static total shape, no inferred wall mount/access or child safety',async()=>{
  const x=await inspect(bk,bb(),null,200,null);
  expect(x).toMatchObject({...no,ok:true,reference:{sku:'BK-W62K',registration:'integrated-development-reference',closed:[286,98,676],open:[286,280,676],registeredAsset:{modeledState:'open-static'}},closed:{axes:[{}, {residualMm:102},{}]},openEndpoint:{state:'folding-device-open-reference',status:'known-axis-exceeds-total-extent',axes:[{}, {residualMm:-80},{}]},endpointDifferenceMm:[0,182,0]});
  expect(await inspect(bk,bb(),286,280,676)).toMatchObject({...no,ok:true,openEndpoint:{status:'all-total-extents-nonnegative-reference-only',axes:[{residualMm:0},{residualMm:0},{residualMm:0}]}});
  const source=JSON.parse(new TextDecoder().decode(bb()));expect(source).toMatchObject({sourceSeatFlMm:450,sourceSeatFlIsMountBase:false,requiredWallReinforcement:true,actualMountVerified:false,childSafetyVerified:false,accessibilityVerified:false});
 });
 it('strict source reference identity, crossed source bytes and unsupported SKU/extra actual fields rejected',async()=>{
  expect(await inspect(hr,bb(),null,1200,null)).toMatchObject({...no,ok:false,issue:'source-evidence-unconfirmed'});
  expect(await inspect(bk,hb(),null,200,null)).toMatchObject({...no,ok:false,issue:'source-evidence-unconfirmed'});
  expect(await inspect(hr,pb(),null,1200,null)).toMatchObject({...no,ok:false,issue:'source-evidence-unconfirmed'});
  const x=req(hr,null,1200,null);
  for(const id of ['hoshizaki-hrf120bt3','hoshizaki-hr120bt-ml','hoshizaki-hr120b3','combiwith-bkw62','combiwith-bkw62k-w31']){
   expect(await inspectEquipmentServiceEndpointReferenceV1(JSON.stringify({...x,referenceId:id},null,2)+'\n',hb())).toMatchObject({...no,ok:false,issue:'unknown-reference'});
  }
  expect(await inspectEquipmentServiceEndpointReferenceV1(JSON.stringify({...x,sourceEvidenceSha256:bk.provenance.sourceEvidenceSha256},null,2)+'\n',hb())).toMatchObject({ok:false,issue:'stale-source-reference'});
  for(const v of [{...x,open:[1316,1191,1910]},{...x,fixtureId:'native-id'},{...x,frame:{...x.frame,sourceHeight:1910}},{...x,frame:{...x.frame,hostId:'host'}},{...x,frame:{...x.frame,rotationDeg:90}}])expect(await inspectEquipmentServiceEndpointReferenceV1(JSON.stringify(v,null,2)+'\n',hb())).toMatchObject({...no,ok:false});
 });
 it('full historical MCP D200 response shape exact, no new openEndpoint field or descriptor fields',async()=>{
  const frame=req(printer,null,200,null).frame;
  const x=await inspect(printer,pb(),null,200,null);
  expect(x).toEqual({...no,ok:true,sourceEvidenceVerified:true,reference:printer,frame,
   closed:{state:'closed',totalExtentMm:[132,140,125],axes:[{axis:'width',endpointMm:132,referenceExtentMm:null,residualMm:null,status:'unknown-reference-extent'},{axis:'depth',endpointMm:140,referenceExtentMm:200,residualMm:60,status:'below-reference-extent'},{axis:'height',endpointMm:125,referenceExtentMm:null,residualMm:null,status:'unknown-reference-extent'}],status:'known-axes-nonnegative-other-extent-unknown'},
   coverOpen:{state:'cover-open',totalExtentMm:[132,232,125],axes:[{axis:'width',endpointMm:132,referenceExtentMm:null,residualMm:null,status:'unknown-reference-extent'},{axis:'depth',endpointMm:232,referenceExtentMm:200,residualMm:-32,status:'exceeds-reference-extent'},{axis:'height',endpointMm:125,referenceExtentMm:null,residualMm:null,status:'unknown-reference-extent'}],status:'known-axis-exceeds-total-extent'},endpointDifferenceMm:[0,92,0]});
  expect(x).not.toHaveProperty('openEndpoint');expect(Object.keys(printer)).toEqual(['id','manufacturer','sku','generation','region','bluetooth','registration','closed','open','provenance']);
 });
 it('source records and request bytes remain unmodified, nested descriptors immutable',async()=>{
  const raw=hb(),before=sha(raw),request=req(hr,null,1200,null),text=encodeServiceEndpointRequestV1(request);
  expect(await inspectEquipmentServiceEndpointReferenceV1(text,raw)).toMatchObject({...no,ok:true});
  expect(sha(raw)).toBe(before);expect(encodeServiceEndpointRequestV1(request)).toBe(text);
  for(const r of [hr,bk]){if(r.registration!=='integrated-development-reference')throw Error('registered');expect([r,r.closed,r.open,r.closedBasis,r.openBasis,r.provenance,r.registeredAsset,r.sourceCatalog].every(Object.isFrozen)).toBe(true);}
 });
});
