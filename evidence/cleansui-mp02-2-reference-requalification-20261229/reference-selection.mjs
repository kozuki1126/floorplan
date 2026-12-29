// Detached app-facing selection trial. No catalog/App imports, no persistence.
const pins=Object.freeze({
 descriptor:[1618,'61e54a9972fc18cbf6c279675b93dbbc38ef9c5cc6d360f35610b75030e76b47'],
 archive:[847440,'827e7b128cf6fdae6ca94b7944d10b0944f2456f039743fca621815f13d299de'],
 raw:[19468,'20f44ab76cc8fed9915222d21eed1475105a1d021ff53ac62a20657db11ac73b'],
 near:[137388,'9b749dec06f3a1c2ca26348bc430aa0ff679a8722d52ad40c29c4422da9040f6'],
 mid:[73824,'6d3642d4d782976fa766fc92d0f6b521f573ba1ad2617dd179d574c7287271f4'],
 far:[22412,'bb31d9ce47cced7c25d8576423696b7f5b4ee87a4b4c756d9e003d91e63ead01'],
 east34:[66223,'a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c']
});
const excluded=Object.freeze({nativeAdmission:false,placement:false,registration:false,renderAdmission:false,budgetContribution:false,requirementFulfillment:false,physicalAdmission:false,serviceClearanceAdmission:false});
const failure=issue=>({...excluded,ok:false,issue});
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const hasKeys=(o,k)=>obj(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const nativeMatches=['fixture-fictional-cafe-morning-light-prep','fixture-fictional-cafe-morning-light-m26','fixture-fictional-cafe-morning-light-mod2'];
export async function selectMp02Reference(requestText,evidence){
 try{
  if(typeof requestText!=='string'||requestText.length>1024)return failure('invalid-request');
  const q=JSON.parse(requestText);
  if(!hasKeys(q,['schema','sku','function','sourceDigest','selectedStore'])||JSON.stringify(q,null,2)+'\n'!==requestText)return failure('invalid-request');
  if(q.schema!=='mp02-2-isolated-selection-v1'||q.sku!=='MP02-2'||q.function!=='activated-carbon-chlorine-reduction'||q.selectedStore!=='East34')return failure('unsupported-reference-selection');
  if(q.sourceDigest!==pins.descriptor[1]||!hasKeys(evidence,Object.keys(pins))||!globalThis.crypto?.subtle)return failure('unconfirmed-source');
  const copy={};
  for(const [k,[len,sha]] of Object.entries(pins)){
   const v=evidence[k];if(!(v instanceof Uint8Array)||v.byteLength!==len)return failure('unconfirmed-source');
   copy[k]=new Uint8Array(v); // defensive snapshot
  }
  for(const [k,[,sha]] of Object.entries(pins)){
   const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',copy[k])),n=>n.toString(16).padStart(2,'0')).join('');
   if(digest!==sha)return failure('unconfirmed-source');
  }
  const d=JSON.parse(new TextDecoder().decode(copy.descriptor));
  const n=JSON.parse(new TextDecoder().decode(copy.east34));
  const fixtures=nativeMatches.map(id=>n.fixtures.find(f=>f.id===id));
  if(fixtures.some(x=>!x)||n.fixtures.length!==34)return failure('unconfirmed-native-comparison');
  const summary=fixtures.map(f=>({id:f.id,sku:f.model,placement:f.placementMode,host:f.supportFixtureId??null,rectMm:['x','y','width','depth'].map(k=>Math.round(f[k]*1000)),heightMm:Math.round(f.height*1000)}));
  return {...excluded,ok:true,sourceVerified:true,selectionStatus:'isolated-reference-HOLD',manufacturer:d.manufacturer,sku:d.sku,function:d.function,sourceWdhMm:d.sourceWdhMm,visualEnvelopeMm:d.visualEnvelopeMm,visual:'HOLD',knownSourceGuard:{floor:'support-cradle-required',wall:'L-and-body-cradle; bottom100mm minimum',horizontal:'L-and-body-cradle; side/rear100mm minimum',downstreamPipeReferenceMaxMm:1000,oneDevicePerFilterPrinciple:true,sourceRatedFlowLmin:10,actualPlumbingAndPressureVerified:false},nativeComparison:{sourceStore:'East34',fixtureCount:34,matchingSkuCount:n.fixtures.filter(f=>f.model==='MP02-2').length,planningReferencePresent:Object.hasOwn(n,'planningReference'),relevantFixtures:summary,hostSupportAndServiceVolume:null,actualEndpointPositions:null,physicalFit:null},label:'浄水器 MP02-2（未登録・参照のみ）',compactWarning:'奥行未確定 / 給水・支持・交換条件未検証'};
 }catch{return failure('invalid-request');}
}
