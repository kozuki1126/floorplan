/** Source-only equipment service endpoint comparison. This is not a native
 * fixture, footprint, support host, clearance volume, cost, or animation.
 * Unlike openingSwingClearance and operationalReferenceAudit, there is no
 * authored room/door/sweep geometry or placement here. */
export const SERVICE_ENDPOINT_SCOPE_V1='manufacturer-static-endpoint-total-dimensions-only' as const;
type Extents=readonly [number,number,number]; // product-local W,D,H, mm
type SourceExtents=readonly [number|null,number|null,number|null];
type ReferenceId='star-mcp31ci-bk-jp-gen2-cover-rev190'|'hoshizaki-hr120bt-handle683-d39032'|'combiwith-bkw62k-open-reference-2026';
type Provenance={readonly sourceEvidenceGit:string;readonly sourceEvidenceSha256:string;readonly sourceNoteGit:string;readonly sourceNoteSha256:string;readonly url:string;readonly document:string;readonly revision:string;readonly page:number;readonly section:string;readonly identityPages:readonly number[];readonly manualUrl:string;readonly qualitativeDirection:'front-down-manual-illustration-only'};
type PrinterReference={readonly id:'star-mcp31ci-bk-jp-gen2-cover-rev190';readonly manufacturer:string;readonly sku:string;readonly generation:2;readonly region:'JP';readonly bluetooth:false;readonly registration:'not-registered';readonly closed:Extents;readonly open:Extents;readonly provenance:Provenance};
type RegisteredReference={readonly id:Exclude<ReferenceId,PrinterReference['id']>;readonly manufacturer:string;readonly sku:string;readonly registration:'integrated-development-reference';readonly closed:Extents;readonly open:SourceExtents;readonly openState:'door-open-plan-reference'|'folding-device-open-reference';readonly closedBasis:readonly [string,string,string];readonly openBasis:readonly [string,string,string];readonly provenance:{readonly sourceEvidenceGit:string;readonly sourceEvidenceSha256:string;readonly sourceNoteGit:string;readonly sourceNoteSha256:string;readonly url:string;readonly document:string;readonly revision:string|null;readonly page:number|null;readonly section:string;readonly qualitativeDirection:'shown-opposed-side-door-plan-no-sweep'|'wall-folding-open-storage-reference-no-sweep'};readonly registeredAsset:{readonly presetId:string;readonly revision:string;readonly nearSha256:string;readonly nearBytes:number;readonly modeledState:'closed-static'|'open-static'};readonly sourceCatalog:{readonly path:string;readonly git:string;readonly sha256:string}};
type EndpointReference=PrinterReference|RegisteredReference;
const reference:PrinterReference=Object.freeze({
 id:'star-mcp31ci-bk-jp-gen2-cover-rev190',manufacturer:'スター精密',sku:'MCP31CI BK JP',generation:2,region:'JP',bluetooth:false,registration:'not-registered',
 closed:Object.freeze([132,140,125] as const),open:Object.freeze([132,232,125] as const),
 provenance:Object.freeze({sourceEvidenceGit:'ab1b186b0e244304332b3283fa69e6b51f3f733f',sourceEvidenceSha256:'e1e7be686af6f2fca8f705db72aa030df25d26949e067b7d5ac1795e240be60e',sourceNoteGit:'35d90d4c3585dabe649eabd43bed5202136e072d',sourceNoteSha256:'2101fd5ce42cbcc643e2cd694a47334548e82538d0c2bc400e37406d8cd2bafd',url:'https://www.starasia.com.hk/Download/Manual/mc-print3-2_spc_en.pdf#page=15',document:'mC-Print3 2nd General Specification',revision:'1.90',page:15,section:'2.1 General specifications',identityPages:Object.freeze([1,10]),manualUrl:'https://www.star-m.jp/products/s_print/oml/mcprint3_gen2/manual/ja/basicOperations/installingPaper.htm',qualitativeDirection:'front-down-manual-illustration-only'}),
});
const hr120bt:RegisteredReference=Object.freeze({
 id:'hoshizaki-hr120bt-handle683-d39032',manufacturer:'ホシザキ',sku:'HR-120BT',registration:'integrated-development-reference',
 closed:Object.freeze([1200,683,1910] as const),open:Object.freeze([1316,1191,null] as const),openState:'door-open-plan-reference',
 closedBasis:Object.freeze(['dimensioned-nominal-width','derived-body-plus-closed-grip','fixed-lower-height-reference'] as const),
 openBasis:Object.freeze(['derived-body-plus-two-lateral-reference-projections','dimensioned-open-plan-depth-reference','unknown-open-height'] as const),
 provenance:Object.freeze({sourceEvidenceGit:'15f99b895be5bf0a1d7af9ab46ce7347ca903219',sourceEvidenceSha256:'c70e8b22e85ed9b10597a9d3929d5207e0cae273cd088cab62f8028fd1314ba5',sourceNoteGit:'8ddc9285a9b2cd41320da9e7481067dcc5df2f06',sourceNoteSha256:'32ff407b1d9e74ca95b525fd4fa31e0fbfdd65d04e9b281564b0f20193a68add',url:'https://www.epoch88.com/wp-content/item_spec/HR-120BT.pdf',document:'Hoshizaki manufacturer drawing D39032',revision:'2024-09-30',page:1,section:'closed side and shown open plan; H open not dimensioned',qualitativeDirection:'shown-opposed-side-door-plan-no-sweep'}),
 registeredAsset:Object.freeze({presetId:'hoshizaki-hr120bt-handle683',revision:'0.1.0',nearSha256:'53735430e5395689eca6fd531e28046a993c663cec7e5b0b499cde383439bd64',nearBytes:118700,modeledState:'closed-static'}),
 sourceCatalog:Object.freeze({path:'assets/catalog/hr120bt-source-research-20261225.json',git:'b79597ed8be9e36d1a5758c9931376d238badb84',sha256:'13acf068f5ee2c055cfc5364d67b0569dd22ef6da079572d63ccdef5d60a1317'}),
});
const bkw62k:RegisteredReference=Object.freeze({
 id:'combiwith-bkw62k-open-reference-2026',manufacturer:'コンビウィズ',sku:'BK-W62K',registration:'integrated-development-reference',
 closed:Object.freeze([286,98,676] as const),open:Object.freeze([286,280,676] as const),openState:'folding-device-open-reference',
 closedBasis:Object.freeze(['manufacturer-closed-total','manufacturer-closed-total','manufacturer-closed-total'] as const),
 openBasis:Object.freeze(['manufacturer-open-total','manufacturer-open-total','manufacturer-open-total'] as const),
 provenance:Object.freeze({sourceEvidenceGit:'43d2b9f447ec949a5edc1e34fae84dcfb9f0eff9',sourceEvidenceSha256:'aed930bd453191ffe27f502b8b0c809e8c3f3f2cedd85b29a825bee0e23576e8',sourceNoteGit:'8ddc9285a9b2cd41320da9e7481067dcc5df2f06',sourceNoteSha256:'32ff407b1d9e74ca95b525fd4fa31e0fbfdd65d04e9b281564b0f20193a68add',url:'https://www.combiwith.co.jp/biz/toilet/bk_w62k/',document:'Combiwith exact BK-W62K official product specification table',revision:null,page:null,section:'closed and open overall dimensions',qualitativeDirection:'wall-folding-open-storage-reference-no-sweep'}),
 registeredAsset:Object.freeze({presetId:'combiwith-bkw62k-open-reference',revision:'0.1.0',nearSha256:'40c3da706114fe808dc5be3e11751c490633683aa835e29f258287713c681d47',nearBytes:47824,modeledState:'open-static'}),
 sourceCatalog:Object.freeze({path:'assets/catalog/combiwith-bkw62k-open-reference.json',git:'a0c923f1afdac76b4db782854abeeff6f54ba3f2',sha256:'8dc3bfeca24cd31459a5ec3a9f5341fe5010cb81b9ee7de5d167ab9e6adf9b64'}),
});
const ALL_REFERENCES:readonly EndpointReference[]=Object.freeze([reference,hr120bt,bkw62k]);
const evidenceSizes:Readonly<Record<ReferenceId,number>>=Object.freeze({'star-mcp31ci-bk-jp-gen2-cover-rev190':3453,'hoshizaki-hr120bt-handle683-d39032':2375,'combiwith-bkw62k-open-reference-2026':2144});
/** Exact reviewed source descriptors, not arbitrary endpoint dimensions. */
export function equipmentServiceEndpointReferencesV1():readonly EndpointReference[]{return ALL_REFERENCES;}

export type ServiceEndpointReferenceRequestV1={
 app:'floorplan-equipment-service-endpoint-reference';version:1;referenceId:ReferenceId;
 sourceEvidenceSha256:string;
 frame:{kind:'hypothetical-unplaced-product-local-total-extents';widthMm:number|null;depthMm:number|null;heightMm:number|null};
};
type Axis='width'|'depth'|'height';
type AxisReference={axis:Axis;endpointMm:number|null;referenceExtentMm:number|null;residualMm:number|null;status:'exceeds-reference-extent'|'equal-total-extent'|'below-reference-extent'|'unknown-reference-extent'|'unknown-source-endpoint-extent'};
type EndpointComparison={state:'closed'|'cover-open'|RegisteredReference['openState'];totalExtentMm:SourceExtents;axes:AxisReference[];status:'known-axis-exceeds-total-extent'|'known-axes-nonnegative-other-extent-unknown'|'all-total-extents-nonnegative-reference-only'|'known-axes-nonnegative-source-extent-unknown'|'no-comparable-known-axis'};
const noAdmission=Object.freeze({scope:SERVICE_ENDPOINT_SCOPE_V1,nativeAdmission:false,fixtureCreated:false,supportAdmission:false,physicalAdmission:false,rendererAdmission:false,operationAdmission:false,serviceClearanceAdmission:false,requirementFulfillment:false,budgetContribution:false,actualPosition:null,actualInstalledEnvelope:null,actualForwardProjectionMm:null,actualSweep:null,exactPivot:null,openingAngleDeg:null,actualServiceClearance:null,actualTopLoadVerified:false,paperRetrievalZone:null,rearCableAllowance:null,automaticExternalPrinterAddition:false,placementDirectionResolved:false} as const);
type Issue='invalid-request'|'unsupported-version'|'unknown-reference'|'stale-source-reference'|'source-evidence-unconfirmed'|'invalid-hypothetical-frame';
export type ServiceEndpointInspectionV1=typeof noAdmission&(
 |{ok:false;issue:Issue}
 |{ok:true;sourceEvidenceVerified:true;reference:PrinterReference;frame:ServiceEndpointReferenceRequestV1['frame'];closed:EndpointComparison;coverOpen:EndpointComparison;endpointDifferenceMm:Extents}
 |{ok:true;sourceEvidenceVerified:true;reference:RegisteredReference;frame:ServiceEndpointReferenceRequestV1['frame'];closed:EndpointComparison;openEndpoint:EndpointComparison;endpointDifferenceMm:SourceExtents});
const fail=(issue:Issue):ServiceEndpointInspectionV1=>({...noAdmission,ok:false,issue});
const obj=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const keys=(v:Record<string,unknown>,n:readonly string[])=>Object.keys(v).length===n.length&&n.every(k=>Object.hasOwn(v,k));
const MAX_MM=100000;
const ticks=(v:unknown):number|null=>{
 if(typeof v!=='number'||!Number.isFinite(v)||v<=0||v>MAX_MM)return null;
 const n=Math.round(v*100);
 return Number.isSafeInteger(n)&&n>0&&Math.abs(v*100-n)<=1e-8?n:null;
};
export function encodeServiceEndpointRequestV1(v:ServiceEndpointReferenceRequestV1):string{return JSON.stringify(v,null,2)+'\n';}
function parse(text:string):ServiceEndpointReferenceRequestV1|Issue{
 if(typeof text!=='string'||text.length>8192)return 'invalid-request';
 try{
  const v:unknown=JSON.parse(text);
  // Exact canonical representation excludes duplicate JSON keys and hidden fields.
  if(!obj(v)||JSON.stringify(v,null,2)+'\n'!==text||v.app!=='floorplan-equipment-service-endpoint-reference')return 'invalid-request';
  if(v.version!==1)return 'unsupported-version';
  if(!keys(v,['app','version','referenceId','sourceEvidenceSha256','frame']))return 'invalid-request';
  const selected=ALL_REFERENCES.find(r=>r.id===v.referenceId);if(!selected)return 'unknown-reference';
  if(v.sourceEvidenceSha256!==selected.provenance.sourceEvidenceSha256)return 'stale-source-reference';
  const f=v.frame;
  if(!obj(f)||!keys(f,['kind','widthMm','depthMm','heightMm'])||f.kind!=='hypothetical-unplaced-product-local-total-extents')return 'invalid-hypothetical-frame';
  const ds=[f.widthMm,f.depthMm,f.heightMm];
  if(ds.every(x=>x===null)||ds.some(x=>x!==null&&ticks(x)===null))return 'invalid-hypothetical-frame';
  return v as unknown as ServiceEndpointReferenceRequestV1;
 }catch{return 'invalid-request';}
}
function endpoint(state:EndpointComparison['state'],e:SourceExtents,f:ServiceEndpointReferenceRequestV1['frame']):EndpointComparison{
 const ds=[f.widthMm,f.depthMm,f.heightMm],axes=(['width','depth','height'] as const).map((axis,i):AxisReference=>{
  const available=ds[i],req=e[i]??null;
  if(req===null)return {axis,endpointMm:null,referenceExtentMm:available??null,residualMm:null,status:'unknown-source-endpoint-extent'};
  if(available===null||available===undefined)return {axis,endpointMm:req,referenceExtentMm:null,residualMm:null,status:'unknown-reference-extent'};
  const diff=ticks(available)!-req*100; // integer hundredth-mm arithmetic, no negative tolerance
  return {axis,endpointMm:req,referenceExtentMm:available,residualMm:diff/100,status:diff<0?'exceeds-reference-extent':diff===0?'equal-total-extent':'below-reference-extent'};
 });
 return {state,totalExtentMm:e,axes,status:axes.some(x=>x.status==='exceeds-reference-extent')?'known-axis-exceeds-total-extent':axes.every(x=>x.residualMm===null)?'no-comparable-known-axis':axes.some(x=>x.status==='unknown-source-endpoint-extent')?'known-axes-nonnegative-source-extent-unknown':axes.some(x=>x.status==='unknown-reference-extent')?'known-axes-nonnegative-other-extent-unknown':'all-total-extents-nonnegative-reference-only'};
}
/** Hash the exact reviewed source ledger bytes, not a caller-provided
 * dimension tuple. The official source evidence provides only endpoints.
 * A signed residual is arithmetic, not a directional clearance or fit result. */
export async function inspectEquipmentServiceEndpointReferenceV1(requestText:string,sourceEvidence:Uint8Array):Promise<ServiceEndpointInspectionV1>{
 const p=parse(requestText);if(typeof p==='string')return fail(p);
 const selected=ALL_REFERENCES.find(r=>r.id===p.referenceId)!;
 try{
  if(!(sourceEvidence instanceof Uint8Array)||sourceEvidence.byteLength!==evidenceSizes[selected.id]||!globalThis.crypto?.subtle)return fail('source-evidence-unconfirmed');
  const bytes=new Uint8Array(sourceEvidence);const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  if(digest!==selected.provenance.sourceEvidenceSha256)return fail('source-evidence-unconfirmed');
  // Keep the prior MCP response byte-shape exactly; new registered references use a distinct openEndpoint state and unknown source dimensions.
  const closed=endpoint('closed',selected.closed,p.frame);
  if(selected.registration==='not-registered'){
   const coverOpen=endpoint('cover-open',selected.open,p.frame);
   return {...noAdmission,ok:true,sourceEvidenceVerified:true,reference:selected,frame:{...p.frame},closed,coverOpen,endpointDifferenceMm:[selected.open[0]-selected.closed[0],selected.open[1]-selected.closed[1],selected.open[2]-selected.closed[2]]};
  }
  const openEndpoint=endpoint(selected.openState,selected.open,p.frame);
  const delta=(i:0|1|2)=>selected.open[i]===null?null:selected.open[i]!-selected.closed[i];
  return {...noAdmission,ok:true,sourceEvidenceVerified:true,reference:selected,frame:{...p.frame},closed,openEndpoint,endpointDifferenceMm:[delta(0),delta(1),delta(2)]};
 }catch{return fail('source-evidence-unconfirmed');}
}
