import {recoverySha} from './a3RecoveryCanonicalSource';

/**
 * Opt-in standalone reference adapter for TWO exact, already rendered ATELIER
 * concept sources only. The old detail border stays byte exact: a separate ceiling continuation card avoids the V1 rounded-corner spill. No ordinary renderer/export integration, model writes,
 * source approval, construction authority, or formal JIS certification.
 */
export const ATELIER_SCHEDULE_PANEL_REFERENCE_V2='atelier-schedule-panel-reference-v2';
const PROFILE=ATELIER_SCHEDULE_PANEL_REFERENCE_V2;
const SOURCE_ID='floorplan:fiction-atelier-facility-reference-v1:level:level_ground:profile:a3-jis-plan';
const CASES=[
 {kind:'baseline13',svgSha:'0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42',canonicalSha:'e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4',fixtureCount:13,entranceRailHold:false},
 {kind:'alternate19',svgSha:'6e08152d646db5d6b184a8ec411ebae32bb7a1c2af08b8ce9c3819616ebfcb9a',canonicalSha:'b795da1d57931a9f42e73af5c2269717369b68c035d663d8372d731fb924e87d',fixtureCount:19,entranceRailHold:true},
] as const;
const PANEL='<rect x="940" y="70" width="390" height="706" rx="8" fill="#ffffff" stroke="#aeb7b4" stroke-width="1.2"/>';
const DETAIL='<rect x="956" y="424" width="358" height="276" rx="6" fill="#f8faf9" stroke="#cbd4d0"/>';
const CEILING_GROUP='<g id="ceiling-schedule">';
const CEILING_CARD='<rect data-role="private-ceiling-continuation-card" x="956" y="703" width="358" height="69" rx="6" fill="#f8faf9" stroke="#cbd4d0"/>';
const SEPARATOR='<line x1="956" y1="712" x2="1314" y2="712" stroke="#d4dad7"/>';
const PHASE=[
 '<g data-role="phase-legend" font-size="14" fill="#59655f" stroke-width="2">',
 '<rect x="960" y="725" width="28" height="11" fill="#dfe6e1" stroke="#31433d"/><text x="995" y="738" stroke="none">新設</text>',
 '<rect x="1052" y="725" width="28" height="11" fill="#e8ebe8" stroke="#697570" stroke-dasharray="10 5 2 5"/><text x="1087" y="738" stroke="none">既存</text>',
 '<rect x="1144" y="725" width="28" height="11" fill="#f5ddda" stroke="#b34943" stroke-dasharray="14 8"/><text x="1179" y="738" stroke="none">撤去</text>',
 '</g>',
].join('\n');
const FOOTER='<text data-role="zone-schedule-scale-footer" data-source-text="尺度 1:100（A3 100%） · 入口側を下 · 対象階 2F（架空） · 全ゾーン" data-safe-right="1310" data-line-count="2" x="960" y="752" font-size="14" fill="#697670"><tspan x="960" y="752">尺度 1:100（A3 100%） · 入口側を下</tspan><tspan x="960" y="768">対象階 2F（架空） · 全ゾーン</tspan></text>';
const once=(s:string,v:string)=>s.indexOf(v)!==-1&&s.indexOf(v)===s.lastIndexOf(v);
const issue=(value:string)=>({ok:false as const,issue:value,publicExport:false as const,physicalAdmission:false as const,jisCertification:false as const});
const XML_CAP=2*1024*1024;

/** Exact archived source bytes and matching canonical source string are required.
 * No generic fallback, no mutation of strings, no normal export action.
 */
export async function buildAtelierSchedulePanelReferenceV2(ordinarySvg:string,canonicalText:string){
 try{
  if(typeof ordinarySvg!=='string'||typeof canonicalText!=='string'||ordinarySvg.length>XML_CAP||canonicalText.length>XML_CAP||!ordinarySvg.length||!canonicalText.length)
   return issue('source-size-or-type-hold');
  const [svgSha,canonicalSha]=await Promise.all([recoverySha(ordinarySvg),recoverySha(canonicalText)]);
  const known=CASES.find(c=>c.svgSha===svgSha&&c.canonicalSha===canonicalSha);
  if(!known)return issue('exact-source-pair-not-admitted');
  const row='data-ceiling-schedule-row="C01" data-source-text="C01 架空内装・天井FL2740（設計仮定） FL+2.74m t=60mm" data-line-count="2" data-safe-right="1288" data-row-bottom="759" x="970" y="737" font-size="14"';
  const title='<rect data-role="title-block" x="70" y="858" width="1260" height="122"';
  const zoneStart='<g id="zone-schedule" data-schedule-columns="1">';
  const detailStart='<g id="architectural-schedules" data-detail-top="424" data-detail-bottom="700" data-row-step="15" data-opening-columns="1" data-vertical-columns="1" data-ceiling-columns="1">';
  if(![PANEL,DETAIL,CEILING_GROUP,SEPARATOR,PHASE,FOOTER,row,title,zoneStart,detailStart].every(x=>once(ordinarySvg,x)))
   return issue('exact-source-layout-anchors-hold');
  const sequence=[zoneStart,PANEL,detailStart,DETAIL,CEILING_GROUP,row,SEPARATOR,PHASE,FOOTER,title].map(v=>ordinarySvg.indexOf(v));
  if(sequence.some((v,i)=>i>0&&v<=sequence[i-1]!))return issue('source-layout-order-hold');
  // Required source rows and independent B-only unresolved entrance annotation.
  const zoneCount=[...ordinarySvg.matchAll(/data-schedule-zone="[1-7]"/g)].length;
  const openingMarks=[...ordinarySvg.matchAll(/data-opening-schedule-row="([^"]+)"/g)].map(m=>m[1]);
  if(zoneCount!==7||openingMarks.join(',')!=='D01,P01,W01,W02'||[...ordinarySvg.matchAll(/data-ceiling-schedule-row="/g)].length!==1||!once(ordinarySvg,'data-role="title-kallax-anchoring-warning"')||
     (ordinarySvg.includes('data-facade-rail-repair="unresolved"')!==known.entranceRailHold))
   return issue('source-row-roster-hold');
  const oldContract='<metadata data-role="drawing-output-contract">';
  const referenceMetadata='<metadata data-role="drawing-output-contract">{&quot;profile&quot;:&quot;'+PROFILE+'&quot;,&quot;sourceOrdinarySvgSHA256&quot;:&quot;'+svgSha+'&quot;,&quot;sourceCanonicalSHA256&quot;:&quot;'+canonicalSha+'&quot;,&quot;sheet&quot;:&quot;A3 landscape&quot;,&quot;scale&quot;:&quot;1:100&quot;,&quot;dimensionUnit&quot;:&quot;mm&quot;,&quot;printCondition&quot;:&quot;A3 100%&quot;,&quot;conformityClaim&quot;:&quot;not-certified&quot;,&quot;privateReferenceOnly&quot;:true,&quot;physicalAdmission&quot;:false}</metadata>\n';
  const edits:ReadonlyArray<readonly[string,string]>=[
   ['data-drafting-profile="jis-aligned" data-drawing-profile="a3-jis-plan"','data-drafting-profile="reference-only" data-drawing-profile="'+PROFILE+'" data-source-ordinary-svg-sha256="'+svgSha+'" data-source-document-sha256="'+canonicalSha+'" data-whole-drawing-admission="false"'],
   ['data-drawing-identity="'+SOURCE_ID+'"','data-drawing-identity="'+SOURCE_ID+':'+PROFILE+'" data-source-ordinary-drawing-identity="'+SOURCE_ID+'"'],
   [oldContract,referenceMetadata+'<metadata data-role="source-ordinary-drawing-output-contract">'],
   [PANEL,PANEL.replace('height="706"','height="778"')],
   [detailStart,detailStart.replace('data-detail-bottom="700"','data-detail-bottom="700" data-reference-ceiling-card-top="703" data-reference-ceiling-card-bottom="772"')],
   [CEILING_GROUP,CEILING_CARD+'\n<g id="ceiling-schedule" data-reference-shift-y="4" transform="translate(0 4)">'],
   [SEPARATOR,SEPARATOR.replace('y1="712"','y1="784"').replace('y2="712"','y2="784"')],
   [PHASE,PHASE.replaceAll('y="725"','y="793"').replaceAll('y="738"','y="806"')],
   [FOOTER,FOOTER.replaceAll('y="752"','y="824"').replaceAll('y="768"','y="840"')],
  ];
  let svg=ordinarySvg;
  for(const [oldBlock,newBlock] of edits){
   if(!once(svg,oldBlock)||svg.includes(newBlock))return issue('replace-anchor-hold');
   svg=svg.replace(oldBlock,()=>newBlock);
  }
  let inverse=svg;
  for(const [oldBlock,newBlock] of [...edits].reverse()){
   if(!once(inverse,newBlock))return issue('inverse-anchor-hold');
   inverse=inverse.replace(newBlock,()=>oldBlock);
  }
  if(inverse!==ordinarySvg||await recoverySha(inverse)!==svgSha)return issue('inverse-exact-source-hold');
  return {ok:true as const,terminal:'ATELIER_PRIVATE_SCHEDULE_PANEL_REFERENCE_ONLY' as const,svg,filename:'ATELIER-FP-01-schedule-panel-reference-v2.svg',case:known.kind,sourceOrdinarySHA256:svgSha,sourceCanonicalSHA256:canonicalSha,outputSHA256:await recoverySha(svg),edits,sourceRowsUnchanged:true as const,sourcePlanGeometryUnchanged:true as const,ordinarySourceUnchanged:true as const,physicalAdmission:false as const,publicExport:false as const,jisCertification:false as const,wholeDrawingSetComplete:false as const,entranceRailHold:known.entranceRailHold,layout:{deltaSVG:72,panelBottom:848,detailBottom:700,ceilingCardTop:703,ceilingCardBottom:772,ceilingShiftSVG:4,phaseShiftSVG:68,footerShiftSVG:72,ceilingBottomClearanceSVG:9,titleBoundaryClearanceSVG:10,fontSizeUnchanged:true as const,scaleUnchanged:true as const}};
 }catch{return issue('private-schedule-reference-hold')}
}
