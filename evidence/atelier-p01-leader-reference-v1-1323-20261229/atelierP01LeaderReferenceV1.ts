import {recoverySha} from './a3RecoveryCanonicalSource';

/** Exact ATELIER zone7 rail reference source only, P01 opening-tag leader
 * route-only detour. The original anchor, tag, text, plan dimensions and source
 * geometry stay exact. The detour is long; whole-sheet visual HOLD remains.
 */
export const ATELIER_P01_LEADER_REFERENCE_V1='atelier-p01-leader-reference-v1';
const PROFILE=ATELIER_P01_LEADER_REFERENCE_V1;
const UPSTREAM='atelier-zone7-rail-reference-v1';
const ID='floorplan:fiction-atelier-facility-reference-v1:level:level_ground:profile:a3-jis-plan:atelier-schedule-panel-reference-v2:'+UPSTREAM;
const CASES=[
 {kind:'baseline13',svgSha:'efb0201dfd4797a36252cba765cb12e81a652cd9e7a094d0f7140584633f8eef',canonicalSha:'e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4'},
 {kind:'alternate19',svgSha:'1ce1bac3a345a6d7cd920c4da138cfa02f3c77f28dfbc559cc4553d89e5b8cc4',canonicalSha:'b795da1d57931a9f42e73af5c2269717369b68c035d663d8372d731fb924e87d'},
] as const;
const OLD=`<path data-role="opening-tag-leader-knockout" d="M 447 584 L 448.3214285714286 745.0000000000001" stroke="#fffef9" stroke-width="5" stroke-linecap="round"/>
<path data-role="opening-tag-leader" data-opening-tag-leader="P01" d="M 447 584 L 448.3214285714286 745.0000000000001" stroke="#5c746b" stroke-width="1.25" stroke-linecap="round"/>`;
const NEW=`<path data-role="opening-tag-leader-knockout" d="M 447 584 L 447 596 L 431 598 L 338 633 L 226 649 L 226 671 L 448.3214285714286 745.0000000000001" stroke="#fffef9" stroke-width="5" stroke-linecap="round"/>
<path data-role="opening-tag-leader" data-opening-tag-leader="P01" data-reference-route="leader-only-detour" data-reference-route-length-svg="496.94" data-source-route-length-svg="161.01" d="M 447 584 L 447 596 L 431 598 L 338 633 L 226 649 L 226 671 L 448.3214285714286 745.0000000000001" stroke="#5c746b" stroke-width="1.25" stroke-linecap="round"/>`;

const once=(s:string,v:string)=>s.indexOf(v)!==-1&&s.indexOf(v)===s.lastIndexOf(v);
const reject=(issue:string)=>({ok:false as const,issue,publicExport:false as const,physicalAdmission:false as const,jisCertification:false as const});
export async function buildAtelierP01LeaderReferenceV1(upstreamSvg:string,canonicalText:string){
 try{
  if(typeof upstreamSvg!=='string'||typeof canonicalText!=='string'||!upstreamSvg.length||!canonicalText.length||upstreamSvg.length>2*1024*1024||canonicalText.length>2*1024*1024)return reject('source-size-or-type-hold');
  const [svgSha,canonicalSha]=await Promise.all([recoverySha(upstreamSvg),recoverySha(canonicalText)]);
  const known=CASES.find(c=>c.svgSha===svgSha&&c.canonicalSha===canonicalSha);
  if(!known)return reject('exact-upstream-source-pair-not-admitted');
  if(!once(upstreamSvg,OLD)||!once(upstreamSvg,'data-opening-tag="P01"')||!once(upstreamSvg,'data-role="private-ceiling-continuation-card"')||!once(upstreamSvg,'data-role="title-kallax-anchoring-warning"')||!once(upstreamSvg,'data-zone-label="7"')||!once(upstreamSvg,'data-role="frontage-dimension"'))return reject('required-source-roster-hold');
  const contract='<metadata data-role="drawing-output-contract">';
  const meta=contract+'{&quot;profile&quot;:&quot;'+PROFILE+'&quot;,&quot;sourceZone7RailSvgSHA256&quot;:&quot;'+svgSha+'&quot;,&quot;sourceCanonicalSHA256&quot;:&quot;'+canonicalSha+'&quot;,&quot;sheet&quot;:&quot;A3 landscape&quot;,&quot;scale&quot;:&quot;1:100&quot;,&quot;dimensionUnit&quot;:&quot;mm&quot;,&quot;printCondition&quot;:&quot;A3 100%&quot;,&quot;privateReferenceOnly&quot;:true,&quot;conformityClaim&quot;:&quot;not-certified&quot;,&quot;physicalAdmission&quot;:false}</metadata>\n';
  const edits:ReadonlyArray<readonly[string,string]>=[
   ['data-drawing-profile="'+UPSTREAM+'"','data-drawing-profile="'+PROFILE+'" data-source-zone7-rail-svg-sha256="'+svgSha+'" data-source-zone7-rail-profile="'+UPSTREAM+'"'],
   ['data-drawing-identity="'+ID+'"','data-drawing-identity="'+ID+':'+PROFILE+'" data-source-zone7-rail-drawing-identity="'+ID+'"'],
   [contract,meta+'<metadata data-role="source-zone7-rail-drawing-output-contract">'],
   [OLD,NEW],
  ];
  let svg=upstreamSvg;
  for(const [a,b]of edits){if(!once(svg,a)||svg.includes(b))return reject('replace-anchor-hold');svg=svg.replace(a,()=>b)}
  let inverse=svg;
  for(const [a,b]of [...edits].reverse()){if(!once(inverse,b))return reject('inverse-anchor-hold');inverse=inverse.replace(b,()=>a)}
  if(inverse!==upstreamSvg||await recoverySha(inverse)!==svgSha)return reject('inverse-exact-source-hold');
  return {ok:true as const,terminal:'ATELIER_PRIVATE_P01_LEADER_REFERENCE_ONLY' as const,svg,edits,case:known.kind,filename:'ATELIER-FP-01-p01-leader-reference.svg',sourceZone7RailSHA256:svgSha,sourceCanonicalSHA256:canonicalSha,outputSHA256:await recoverySha(svg),tagAndAnchorUnchanged:true as const,facadeTextUnchanged:true as const,canonicalGeometryUnchanged:true as const,schedulePanelV2Unchanged:true as const,zone7RailReferenceUnchanged:true as const,longLeaderVisualHold:true as const,mixedLanguageCodesHold:true as const,physicalAdmission:false as const,publicExport:false as const,jisCertification:false as const,wholeDrawingSetComplete:false as const,layout:{anchor:[447,584],tagEnd:[448.3214285714286,745.0000000000001],oldLengthSVG:161.005423,proposedLengthSVG:496.943106,strokeAndKnockoutUnchanged:true as const}};
 }catch{return reject('p01-private-reference-hold')}
}
