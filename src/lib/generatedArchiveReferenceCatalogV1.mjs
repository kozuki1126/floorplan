/** Generated-but-unregistered archive catalog: metadata inspection only.
 * No Vite/App dependency, no runtime catalog/registry import or GLB exposure.
 * Byte proofs are caller-provided exact reviewed files, checked before readout.
 */
function freeze(v){if(v&&typeof v==='object'){for(const x of Object.values(v))freeze(x);Object.freeze(v);}return v;}
const records=freeze({
 'BL031':{
  reservation:'BL031',archiveReferenceId:'sdrs-tsr-b090xb-v001-closed',sku:'TSR-B090XB',maker:'サンデン・リテールシステム',function:'rear-access-refrigerated-display',
  product:'冷蔵ショーケース',sourceWdhMm:[900,493,1000],modelWdhMm:[900,493,1000],modelState:'closed-static',depthBasis:'source-dimensioned',
  support:'床強度・水平・通風・後方サービス未確認',sourceUseGuard:'商品包装・電源・排水・温度条件未確認',
  oldManifestGit:'1e56782565589baa26d76d5b115d8ee0e18b9830',archiveGit:'73c3b3968ab94d2c44103867da81035c9905cab9',
  sourceUrls:['https://www.sdrs.inc/product/showcase/facetoface.html','https://www.sdrs.inc/product/showcase/sprati0000000eec-att/TSR-B090XB.pdf','https://www.sdrs.inc/product/showcase/qiaskd0000002vu8-att/TSR-B090XBser.pdf'],
  pins:{descriptor:[1219,'a8f96f8ba1353c928fd0045d260371ee96a591a0456e497c508bbd9c5b8afa15'],archive:[925062,'8a389a16f900e5b46675635758cbd36aab58067df2c584e5dd5e0d0bf0e50379'],raw:[67393,'e2b7e5f0234f34d8a472835e4870b8f0b85e97af1ee19917239d7ab61c2e5f3c'],near:[98212,'96ff958b81388e2e77bd832c9d9c4416ebcdbb02cb306e4c876355bf498e19ad'],mid:[75508,'d93c7e4e276a020f40c5059c043d838e3a7ca805e6a6712bebaeab0df5c68894'],far:[29428,'9f46e88100a9414cc90df963fe6e33fe3b589ddeb4338fe9429d77bdf7b2d4d6']},
  triangles:[1960,1440,488],draws:[5,5,5],visual:'HOLD'
 },
 'BL032':{
  reservation:'BL032',archiveReferenceId:'cleansui-mp02-2-v002-external',sku:'MP02-2',maker:'三菱ケミカル・クリンスイ',function:'activated-carbon-chlorine-reduction',
  product:'活性炭業務用浄水器',sourceWdhMm:[160,null,300],modelWdhMm:[160,160,300],modelState:'closed-external-static',depthBasis:'model-estimate-not-source',
  support:'床・壁・横置き支持と交換余裕未確認',sourceUseGuard:'給水接続・流量・水質・機器適合未確認',
  oldManifestGit:'a205e09ac14b5058e0db5955fc3969ef806ef654',archiveGit:'c34e8d0738acec3297cd7718ba8b32617f93e31c',
  sourceUrls:['https://cleansui.com/products/mp02-2','https://cleansui.com/cms_cleansui/wp-content/uploads/2023/05/a1ea411d6ed7f3134069aaaff0b15ea8.pdf','https://cleansui.com/cms_cleansui/wp-content/uploads/2023/05/mp02_manual.pdf'],
  pins:{descriptor:[1618,'61e54a9972fc18cbf6c279675b93dbbc38ef9c5cc6d360f35610b75030e76b47'],archive:[847440,'827e7b128cf6fdae6ca94b7944d10b0944f2456f039743fca621815f13d299de'],raw:[19468,'20f44ab76cc8fed9915222d21eed1475105a1d021ff53ac62a20657db11ac73b'],near:[137388,'9b749dec06f3a1c2ca26348bc430aa0ff679a8722d52ad40c29c4422da9040f6'],mid:[73824,'6d3642d4d782976fa766fc92d0f6b521f573ba1ad2617dd179d574c7287271f4'],far:[22412,'bb31d9ce47cced7c25d8576423696b7f5b4ee87a4b4c756d9e003d91e63ead01']},
  triangles:[3528,1800,456],draws:[4,4,3],visual:'HOLD'
 }
});
const authority=freeze({nativeAssetPresetId:null,actualPlacement:null,actualInstalledEnvelope:null,nativeAdmission:false,placement:false,renderAdmission:false,registration:false,requirementFulfillment:false,budgetContribution:false,installation:false,operation:false,serviceClearanceAdmission:false,modelDownloadEnabled:false});
const keys=(v,k)=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&Object.keys(v).length===k.length&&k.every(x=>Object.hasOwn(v,x));
const fail=issue=>freeze({...authority,ok:false,issue});
const digest=async v=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',v)),x=>x.toString(16).padStart(2,'0')).join('');
export function listGeneratedArchiveReferences(){
 return freeze(Object.values(records).map(r=>({reservation:r.reservation,archiveReferenceId:r.archiveReferenceId,sku:r.sku,maker:r.maker,product:r.product,function:r.function,classification:'generated-unregistered',proofStatus:'unverified-in-current-session',visual:'HOLD',...authority})));
}
export async function inspectGeneratedArchiveReference(requestText,evidence){
 try{
  if(typeof requestText!=='string'||requestText.length>1024)return fail('invalid-request');
  const v=JSON.parse(requestText);
  if(!keys(v,['schema','reservation','archiveReferenceId','sku','function','descriptorSHA256'])||JSON.stringify(v,null,2)+'\n'!==requestText||v.schema!=='generated-archive-reference-selection-v1')return fail('invalid-request');
  const r=typeof v.reservation==='string'&&Object.hasOwn(records,v.reservation)?records[v.reservation]:null;
  if(!r||v.archiveReferenceId!==r.archiveReferenceId||v.sku!==r.sku||v.function!==r.function||v.descriptorSHA256!==r.pins.descriptor[1])return fail('reference-identity-mismatch');
  if(!keys(evidence,Object.keys(r.pins))||!globalThis.crypto?.subtle)return fail('source-unverified');
  // Copy before awaiting to protect against mutation of caller buffers.
  const copies={};
  for(const [k,[length]] of Object.entries(r.pins)){
   if(!(evidence[k] instanceof Uint8Array)||evidence[k].byteLength!==length)return fail('source-unverified');
   copies[k]=new Uint8Array(evidence[k]);
  }
  for(const [k,[,sha]] of Object.entries(r.pins))if(await digest(copies[k])!==sha)return fail('source-unverified');
  return freeze({...authority,ok:true,proofStatus:'exact-archive/raw/3LOD-byte-identity-confirmed',classification:'generated-unregistered',reservation:r.reservation,archiveReferenceId:r.archiveReferenceId,sku:r.sku,maker:r.maker,product:r.product,function:r.function,sourceWdhMm:[...r.sourceWdhMm],modelWdhMm:[...r.modelWdhMm],depthBasis:r.depthBasis,modelState:r.modelState,sourceUseGuard:r.sourceUseGuard,support:r.support,triangles:[...r.triangles],draws:[...r.draws],visual:r.visual,sourceUrls:[...r.sourceUrls],oldManifestGit:r.oldManifestGit,archiveGit:r.archiveGit,label:r.product+' '+r.sku+'（未登録・参照のみ）',compactWarning:r.support});
 }catch{return fail('invalid-request');}
}
