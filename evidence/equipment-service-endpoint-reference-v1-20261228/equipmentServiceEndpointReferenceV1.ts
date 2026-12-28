/** Source-only equipment service endpoint comparison. This is not a native
 * fixture, footprint, support host, clearance volume, cost, or animation.
 * Unlike openingSwingClearance and operationalReferenceAudit, there is no
 * authored room/door/sweep geometry or placement here. */
export const SERVICE_ENDPOINT_SCOPE_V1='manufacturer-static-endpoint-total-dimensions-only' as const;
type Extents=readonly [number,number,number]; // product-local W,D,H, mm
type ReferenceId='star-mcp31ci-bk-jp-gen2-cover-rev190';
type Provenance={readonly sourceEvidenceGit:string;readonly sourceEvidenceSha256:string;readonly sourceNoteGit:string;readonly sourceNoteSha256:string;readonly url:string;readonly document:string;readonly revision:string;readonly page:number;readonly section:string;readonly identityPages:readonly number[];readonly manualUrl:string;readonly qualitativeDirection:'front-down-manual-illustration-only'};
type EndpointReference={readonly id:ReferenceId;readonly manufacturer:string;readonly sku:string;readonly generation:2;readonly region:'JP';readonly bluetooth:false;readonly registration:'not-registered';readonly closed:Extents;readonly open:Extents;readonly provenance:Provenance};
const reference:EndpointReference=Object.freeze({
 id:'star-mcp31ci-bk-jp-gen2-cover-rev190',manufacturer:'スター精密',sku:'MCP31CI BK JP',generation:2,region:'JP',bluetooth:false,registration:'not-registered',
 closed:Object.freeze([132,140,125] as const),open:Object.freeze([132,232,125] as const),
 provenance:Object.freeze({sourceEvidenceGit:'ab1b186b0e244304332b3283fa69e6b51f3f733f',sourceEvidenceSha256:'e1e7be686af6f2fca8f705db72aa030df25d26949e067b7d5ac1795e240be60e',sourceNoteGit:'35d90d4c3585dabe649eabd43bed5202136e072d',sourceNoteSha256:'2101fd5ce42cbcc643e2cd694a47334548e82538d0c2bc400e37406d8cd2bafd',url:'https://www.starasia.com.hk/Download/Manual/mc-print3-2_spc_en.pdf#page=15',document:'mC-Print3 2nd General Specification',revision:'1.90',page:15,section:'2.1 General specifications',identityPages:Object.freeze([1,10]),manualUrl:'https://www.star-m.jp/products/s_print/oml/mcprint3_gen2/manual/ja/basicOperations/installingPaper.htm',qualitativeDirection:'front-down-manual-illustration-only'}),
});
/** The only reviewed source descriptor today. Future equipment is a separate
 * reviewed source entry, not user-authored arbitrary endpoint dimensions. */
export function equipmentServiceEndpointReferencesV1():readonly EndpointReference[]{return Object.freeze([reference]);}
export type ServiceEndpointReferenceRequestV1={
 app:'floorplan-equipment-service-endpoint-reference';version:1;referenceId:ReferenceId;
 sourceEvidenceSha256:string;
 frame:{kind:'hypothetical-unplaced-product-local-total-extents';widthMm:number|null;depthMm:number|null;heightMm:number|null};
};
type Axis='width'|'depth'|'height';
type AxisReference={axis:Axis;endpointMm:number;referenceExtentMm:number|null;residualMm:number|null;status:'exceeds-reference-extent'|'equal-total-extent'|'below-reference-extent'|'unknown-reference-extent'};
type EndpointComparison={state:'closed'|'cover-open';totalExtentMm:Extents;axes:AxisReference[];status:'known-axis-exceeds-total-extent'|'known-axes-nonnegative-other-extent-unknown'|'all-total-extents-nonnegative-reference-only'};
const noAdmission=Object.freeze({scope:SERVICE_ENDPOINT_SCOPE_V1,nativeAdmission:false,fixtureCreated:false,supportAdmission:false,physicalAdmission:false,rendererAdmission:false,operationAdmission:false,serviceClearanceAdmission:false,requirementFulfillment:false,budgetContribution:false,actualPosition:null,actualInstalledEnvelope:null,actualForwardProjectionMm:null,actualSweep:null,exactPivot:null,openingAngleDeg:null,actualServiceClearance:null,actualTopLoadVerified:false,paperRetrievalZone:null,rearCableAllowance:null,automaticExternalPrinterAddition:false,placementDirectionResolved:false} as const);
type Issue='invalid-request'|'unsupported-version'|'unknown-reference'|'stale-source-reference'|'source-evidence-unconfirmed'|'invalid-hypothetical-frame';
export type ServiceEndpointInspectionV1=typeof noAdmission&(
 |{ok:false;issue:Issue}
 |{ok:true;sourceEvidenceVerified:true;reference:EndpointReference;frame:ServiceEndpointReferenceRequestV1['frame'];closed:EndpointComparison;coverOpen:EndpointComparison;endpointDifferenceMm:Extents});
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
  if(v.referenceId!==reference.id)return 'unknown-reference';
  if(v.sourceEvidenceSha256!==reference.provenance.sourceEvidenceSha256)return 'stale-source-reference';
  const f=v.frame;
  if(!obj(f)||!keys(f,['kind','widthMm','depthMm','heightMm'])||f.kind!=='hypothetical-unplaced-product-local-total-extents')return 'invalid-hypothetical-frame';
  const ds=[f.widthMm,f.depthMm,f.heightMm];
  if(ds.every(x=>x===null)||ds.some(x=>x!==null&&ticks(x)===null))return 'invalid-hypothetical-frame';
  return v as unknown as ServiceEndpointReferenceRequestV1;
 }catch{return 'invalid-request';}
}
function endpoint(state:EndpointComparison['state'],e:Extents,f:ServiceEndpointReferenceRequestV1['frame']):EndpointComparison{
 const ds=[f.widthMm,f.depthMm,f.heightMm],axes=(['width','depth','height'] as const).map((axis,i):AxisReference=>{
  const available=ds[i],req=e[i]!;
  if(available===null||available===undefined)return {axis,endpointMm:req,referenceExtentMm:null,residualMm:null,status:'unknown-reference-extent'};
  const diff=ticks(available)!-req*100; // integer hundredth-mm arithmetic, no negative tolerance
  return {axis,endpointMm:req,referenceExtentMm:available,residualMm:diff/100,status:diff<0?'exceeds-reference-extent':diff===0?'equal-total-extent':'below-reference-extent'};
 });
 return {state,totalExtentMm:e,axes,status:axes.some(x=>x.status==='exceeds-reference-extent')?'known-axis-exceeds-total-extent':axes.some(x=>x.status==='unknown-reference-extent')?'known-axes-nonnegative-other-extent-unknown':'all-total-extents-nonnegative-reference-only'};
}
/** Hash the exact reviewed source ledger bytes, not a caller-provided
 * dimension tuple. The official source evidence provides only endpoints.
 * A signed residual is arithmetic, not a directional clearance or fit result. */
export async function inspectEquipmentServiceEndpointReferenceV1(requestText:string,sourceEvidence:Uint8Array):Promise<ServiceEndpointInspectionV1>{
 const p=parse(requestText);if(typeof p==='string')return fail(p);
 try{
  if(!(sourceEvidence instanceof Uint8Array)||sourceEvidence.byteLength!==3453||!globalThis.crypto?.subtle)return fail('source-evidence-unconfirmed');
  const bytes=new Uint8Array(sourceEvidence);const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
  if(digest!==reference.provenance.sourceEvidenceSha256)return fail('source-evidence-unconfirmed');
  // Exact pinned source ledger includes independently reviewed Gen2 identity,
  // closed 132×140×125 and open 132×232×125; no model or native host authority.
  const closed=endpoint('closed',reference.closed,p.frame),coverOpen=endpoint('cover-open',reference.open,p.frame);
  return {...noAdmission,ok:true,sourceEvidenceVerified:true,reference,frame:{...p.frame},closed,coverOpen,endpointDifferenceMm:[reference.open[0]-reference.closed[0],reference.open[1]-reference.closed[1],reference.open[2]-reference.closed[2]]};
 }catch{return fail('source-evidence-unconfirmed');}
}
