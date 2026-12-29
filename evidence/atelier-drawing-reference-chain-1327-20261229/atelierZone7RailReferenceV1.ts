import {recoverySha} from './a3RecoveryCanonicalSource';

/** Exact archived ATELIER schedule-panel V2 source only; no generic annotation
 * relocation, public integration, construction admission, or layout mutation.
 * Original unresolved route status is retained: this fixes ONLY zone7 card/leader
 * collision. Existing P01 opening-tag leader and language codes remain separate HOLD.
 */
export const ATELIER_ZONE7_RAIL_REFERENCE_V1='atelier-zone7-rail-reference-v1';
const PROFILE=ATELIER_ZONE7_RAIL_REFERENCE_V1;
const UPSTREAM='atelier-schedule-panel-reference-v2';
const ID='floorplan:fiction-atelier-facility-reference-v1:level:level_ground:profile:a3-jis-plan:'+UPSTREAM;
const CASES=[
 {kind:'baseline13',svgSha:'83d5158e6d3548fc90a8c9a6f4a8123fc1fff7d6974a97b9e1b4ce7be0db9212',canonicalSha:'e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4',repair:false},
 {kind:'alternate19',svgSha:'daa11650386f83be0fc093a07e4a0bfc1a93c38b3e0857bd84f3097bc6578c9a',canonicalSha:'b795da1d57931a9f42e73af5c2269717369b68c035d663d8372d731fb924e87d',repair:true},
] as const;
const OLD=`<path data-role="zone-leader-knockout" d="M 487 548 L 487 639.551724137931" fill="none" stroke="#fffef9" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<path data-role="zone-leader" data-zone-leader="7" data-route-mode="orthogonal" data-route-clear="false" data-route-length="91.55" data-route-bends="0" data-route-clearance="0.00" data-anchor-world-x="4.2000" data-anchor-world-y="9.7200" data-anchor-screen-x="487.00" data-anchor-screen-y="548.00" data-end-screen-x="487.00" data-end-screen-y="639.55" data-label-radius="15.00" d="M 487 548 L 487 639.551724137931" fill="none" stroke="#52675f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="487" cy="548" r="2.6" fill="#52675f" stroke="#fffef9" stroke-width="1.2"/>
<g data-zone-label="7" data-label-mode="reference" data-label-x="2.0627" data-label-y="12.4666" data-label-width="4.0512" data-label-depth="0.9000" data-label-screen-x="415.76" data-label-screen-y="639.55" data-label-screen-width="135.04" data-label-screen-height="30.00" data-facade-rail-repair="unresolved">
<rect data-role="zone-label-knockout" x="415.7558620689655" y="639.551724137931" width="135.04000000000002" height="30" rx="15" fill="#fffef9" fill-opacity="0.97" stroke="#75877f" stroke-opacity="0.92" stroke-width="1.2"/>
<text x="483.2758620689655" y="655.551724137931" text-anchor="middle" dominant-baseline="central" font-size="14" fill="#26332d" font-weight="bold">7. 共用通路側入口</text>
</g>`;
const NEW=`<path data-role="zone-leader-knockout" d="M 487 548 L 487 537" fill="none" stroke="#fffef9" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
<path data-role="zone-leader" data-zone-leader="7" data-route-mode="orthogonal" data-route-clear="false" data-route-length="11.00" data-source-route-length="91.55" data-route-bends="0" data-route-clearance="0.00" data-anchor-world-x="4.2000" data-anchor-world-y="9.7200" data-anchor-screen-x="487.00" data-anchor-screen-y="548.00" data-end-screen-x="487.00" data-end-screen-y="537.00" data-source-end-screen-y="639.55" data-label-radius="15.00" d="M 487 548 L 487 537" fill="none" stroke="#52675f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="487" cy="548" r="2.6" fill="#52675f" stroke="#fffef9" stroke-width="1.2"/>
<g data-zone-label="7" data-label-mode="reference" data-label-x="2.2500" data-label-y="8.4900" data-label-width="3.9000" data-label-depth="0.9000" data-label-screen-x="422.00" data-label-screen-y="507.00" data-label-screen-width="130.00" data-label-screen-height="30.00" data-facade-rail-repair="unresolved" data-reference-zone7-card-relocation="proposed" data-source-label-screen-box="415.76 639.55 135.04 30.00">
<rect data-role="zone-label-knockout" x="422" y="507" width="130" height="30" rx="15" fill="#fffef9" fill-opacity="0.97" stroke="#75877f" stroke-opacity="0.92" stroke-width="1.2"/>
<text x="487" y="523" text-anchor="middle" dominant-baseline="central" font-size="14" fill="#26332d" font-weight="bold">7. 共用通路側入口</text>
</g>`;

const once=(s:string,v:string)=>s.indexOf(v)!==-1&&s.indexOf(v)===s.lastIndexOf(v);
const reject=(issue:string)=>({ok:false as const,issue,publicExport:false as const,physicalAdmission:false as const,jisCertification:false as const});
export async function buildAtelierZone7RailReferenceV1(upstreamSvg:string,canonicalText:string){
 try{
  if(typeof upstreamSvg!=='string'||typeof canonicalText!=='string'||!upstreamSvg.length||!canonicalText.length||upstreamSvg.length>2*1024*1024||canonicalText.length>2*1024*1024)return reject('source-size-or-type-hold');
  const [svgSha,canonicalSha]=await Promise.all([recoverySha(upstreamSvg),recoverySha(canonicalText)]);
  const known=CASES.find(c=>c.svgSha===svgSha&&c.canonicalSha===canonicalSha);
  if(!known)return reject('exact-upstream-source-pair-not-admitted');
  if(known.repair!==upstreamSvg.includes('data-facade-rail-repair="unresolved"')||known.repair!==once(upstreamSvg,OLD))return reject('source-zone7-status-hold');
  if(!once(upstreamSvg,'data-role="private-ceiling-continuation-card"')||!once(upstreamSvg,'data-role="title-kallax-anchoring-warning"')||!once(upstreamSvg,'data-zone-label="7"')||!once(upstreamSvg,'data-zone-leader="7"')||!once(upstreamSvg,'data-opening-tag-leader="P01"'))return reject('required-source-roster-hold');
  const contract='<metadata data-role="drawing-output-contract">';
  const meta=contract+'{&quot;profile&quot;:&quot;'+PROFILE+'&quot;,&quot;sourceSchedulePanelSvgSHA256&quot;:&quot;'+svgSha+'&quot;,&quot;sourceCanonicalSHA256&quot;:&quot;'+canonicalSha+'&quot;,&quot;sheet&quot;:&quot;A3 landscape&quot;,&quot;scale&quot;:&quot;1:100&quot;,&quot;dimensionUnit&quot;:&quot;mm&quot;,&quot;printCondition&quot;:&quot;A3 100%&quot;,&quot;privateReferenceOnly&quot;:true,&quot;conformityClaim&quot;:&quot;not-certified&quot;,&quot;physicalAdmission&quot;:false}</metadata>\n';
  const edits:Array<readonly[string,string]>=[
   ['data-drawing-profile="'+UPSTREAM+'"','data-drawing-profile="'+PROFILE+'" data-source-schedule-panel-svg-sha256="'+svgSha+'" data-source-schedule-panel-profile="'+UPSTREAM+'"'],
   ['data-drawing-identity="'+ID+'"','data-drawing-identity="'+ID+':'+PROFILE+'" data-source-schedule-panel-drawing-identity="'+ID+'"'],
   [contract,meta+'<metadata data-role="source-schedule-panel-drawing-output-contract">'],
  ];
  if(known.repair)edits.push([OLD,NEW]);
  let svg=upstreamSvg;
  for(const [a,b]of edits){if(!once(svg,a)||svg.includes(b))return reject('replace-anchor-hold');svg=svg.replace(a,()=>b);}
  let inverse=svg;
  for(const [a,b]of [...edits].reverse()){if(!once(inverse,b))return reject('inverse-anchor-hold');inverse=inverse.replace(b,()=>a);}
  if(inverse!==upstreamSvg||await recoverySha(inverse)!==svgSha)return reject('inverse-exact-source-hold');
  return {ok:true as const,terminal:'ATELIER_PRIVATE_ZONE7_RAIL_REFERENCE_ONLY' as const,svg,edits,case:known.kind,filename:'ATELIER-FP-01-zone7-rail-reference.svg',sourceSchedulePanelSHA256:svgSha,sourceCanonicalSHA256:canonicalSha,outputSHA256:await recoverySha(svg),zone7CardProposedRelocation:known.repair,sourceCardUnchanged:!known.repair,facadeTextUnchanged:true as const,canonicalGeometryUnchanged:true as const,schedulePanelV2Unchanged:true as const,p01LeaderCrossingHold:true as const,mixedLanguageCodesHold:true as const,physicalAdmission:false as const,publicExport:false as const,jisCertification:false as const,wholeDrawingSetComplete:false as const,layout:known.repair?{anchorWorld:[4.2,9.72],anchorScreen:[487,548],endScreen:[487,537],leaderLengthSVG:11,card:[422,507,552,537],fontUnchanged:true as const}:null};
 }catch{return reject('zone7-private-reference-hold')}
}
