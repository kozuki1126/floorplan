import {recoverySha} from './a3RecoveryCanonicalSource';

/** Exact private ATELIER P01 nearby-tag source only. Localized display words
 * retain raw source strings, numbers, canonical IDs, generic preset uncertainty
 * and source annotation geometry; only the passage glyph moves upward 3 SVG.
 * No general translation, ordinary rendering, certification or physical admission.
 */
export const ATELIER_JAPANESE_LABEL_REFERENCE_V1='atelier-japanese-label-reference-v1';
const PROFILE=ATELIER_JAPANESE_LABEL_REFERENCE_V1;
const UPSTREAM='atelier-p01-nearby-tag-reference-v1';
const ID='floorplan:fiction-atelier-facility-reference-v1:level:level_ground:profile:a3-jis-plan:atelier-schedule-panel-reference-v2:atelier-zone7-rail-reference-v1:'+UPSTREAM;
const CASES=[
 {kind:'baseline13',svgSha:'cc88ee38f639fc1f1798b05644c6cefa9bc9763c55dd86b743c7ca940a7e8ba0',canonicalSha:'e05fd22069eebdd71f63f327f55206bd3163447cd64b8d1b9b56335f6e1c92e4'},
 {kind:'alternate19',svgSha:'c3f6519cdd5099ff7f9fb04070752c06c60aa453eadd72db135e2f5d42ab6469',canonicalSha:'b795da1d57931a9f42e73af5c2269717369b68c035d663d8372d731fb924e87d'},
] as const;
const LABELS=[
 {
  "role": "passage",
  "source": "OPEN",
  "display": "開放",
  "oldBlock": "<text data-role=\"passage-label\" data-passage-tag=\"P01\" data-collision-tags=\"4\" data-tag-clearance=\"132.12\" data-label-x=\"464.40\" data-label-y=\"554.55\" data-label-width=\"45.20\" data-label-height=\"24.90\" x=\"487\" y=\"567\" text-anchor=\"middle\" dominant-baseline=\"central\" transform=\"rotate(0 487 567)\" font-size=\"14\" font-weight=\"bold\" fill=\"#315b53\" stroke=\"#fffef9\" stroke-width=\"3\" paint-order=\"stroke fill\">OPEN</text>",
  "newBlock": "<text data-role=\"passage-label\" data-passage-tag=\"P01\" data-collision-tags=\"4\" data-tag-clearance=\"132.12\" data-label-x=\"464.40\" data-label-y=\"554.55\" data-label-width=\"45.20\" data-label-height=\"24.90\" x=\"487\" y=\"564\" text-anchor=\"middle\" dominant-baseline=\"central\" transform=\"rotate(0 487 564)\" font-size=\"14\" font-weight=\"bold\" fill=\"#315b53\" stroke=\"#fffef9\" stroke-width=\"3\" paint-order=\"stroke fill\" data-source-display-text=\"OPEN\" data-reference-visible-text=\"開放\" data-reference-display-shift-y=\"-3\" data-source-display-y=\"567\">開放</text>"
 },
 {
  "role": "facade1",
  "source": "FACADE 10 BAY · GL 68% · 8400mm",
  "display": "正面 10区画｜目標ガラス率68%｜幅8400mm",
  "oldBlock": "<text data-role=\"facade-design-label\" data-annotation-rail=\"bottom-exterior\" data-annotation-outward-offset-px=\"59.00\" x=\"487\" y=\"643\" text-anchor=\"middle\" font-size=\"14\" font-weight=\"bold\" fill=\"#5b452d\" stroke=\"#fffef9\" stroke-width=\"3\" paint-order=\"stroke fill\">FACADE 10 BAY · GL 68% · 8400mm</text>",
  "newBlock": "<text data-role=\"facade-design-label\" data-annotation-rail=\"bottom-exterior\" data-annotation-outward-offset-px=\"59.00\" x=\"487\" y=\"643\" text-anchor=\"middle\" font-size=\"14\" font-weight=\"bold\" fill=\"#5b452d\" stroke=\"#fffef9\" stroke-width=\"3\" paint-order=\"stroke fill\" data-source-display-text=\"FACADE 10 BAY · GL 68% · 8400mm\" data-reference-visible-text=\"正面 10区画｜目標ガラス率68%｜幅8400mm\">正面 10区画｜目標ガラス率68%｜幅8400mm</text>"
 },
 {
  "role": "facade2",
  "source": "MATERIAL warm-stone · GLASS clear-low-e · SIGN ATELIER 8.4 · halo · H420mm",
  "display": "外装 暖色石調（仮）｜透明Low-E（仮）｜サイン ATELIER 8.4 背面発光 文字高420mm",
  "oldBlock": "<text data-role=\"facade-material-signage-schedule\" data-annotation-rail=\"bottom-exterior\" data-annotation-outward-offset-px=\"81.00\" x=\"487\" y=\"665\" text-anchor=\"middle\" font-size=\"14\" fill=\"#5b452d\" stroke=\"#fffef9\" stroke-width=\"3\" paint-order=\"stroke fill\">MATERIAL warm-stone · GLASS clear-low-e · SIGN ATELIER 8.4 · halo · H420mm</text>",
  "newBlock": "<text data-role=\"facade-material-signage-schedule\" data-annotation-rail=\"bottom-exterior\" data-annotation-outward-offset-px=\"81.00\" x=\"487\" y=\"665\" text-anchor=\"middle\" font-size=\"14\" fill=\"#5b452d\" stroke=\"#fffef9\" stroke-width=\"3\" paint-order=\"stroke fill\" data-source-display-text=\"MATERIAL warm-stone · GLASS clear-low-e · SIGN ATELIER 8.4 · halo · H420mm\" data-reference-visible-text=\"外装 暖色石調（仮）｜透明Low-E（仮）｜サイン ATELIER 8.4 背面発光 文字高420mm\">外装 暖色石調（仮）｜透明Low-E（仮）｜サイン ATELIER 8.4 背面発光 文字高420mm</text>"
 },
 {
  "role": "zones",
  "source": "7 ZONES",
  "display": "7件",
  "oldBlock": "<text x=\"1314\" y=\"101\" text-anchor=\"end\" font-size=\"14\" fill=\"#74817c\">7 ZONES</text>",
  "newBlock": "<text x=\"1314\" y=\"101\" text-anchor=\"end\" font-size=\"14\" fill=\"#74817c\" data-source-display-text=\"7 ZONES\" data-reference-visible-text=\"7件\">7件</text>"
 },
 {
  "role": "opening-header",
  "source": "建具表　MARK / 名称・種別 / W×H / 壁端位置 / 仕様",
  "display": "建具表　記号／名称・種別／幅×高／壁端位置／仕様",
  "oldBlock": "<text x=\"970\" y=\"481\" font-size=\"14\" font-weight=\"bold\" fill=\"#29473f\">建具表　MARK / 名称・種別 / W×H / 壁端位置 / 仕様</text>",
  "newBlock": "<text x=\"970\" y=\"481\" font-size=\"14\" font-weight=\"bold\" fill=\"#29473f\" data-source-display-text=\"建具表　MARK / 名称・種別 / W×H / 壁端位置 / 仕様\" data-reference-visible-text=\"建具表　記号／名称・種別／幅×高／壁端位置／仕様\">建具表　記号／名称・種別／幅×高／壁端位置／仕様</text>"
 },
 {
  "role": "p01-line2",
  "source": "OPEN",
  "display": "扉なし",
  "oldBlock": "<tspan data-role=\"opening-schedule-line\" data-line-text=\"OPEN\" data-estimated-width=\"35.84\" x=\"970\" y=\"553\">OPEN</tspan>",
  "newBlock": "<tspan data-role=\"opening-schedule-line\" data-line-text=\"OPEN\" data-estimated-width=\"35.84\" x=\"970\" y=\"553\" data-source-display-text=\"OPEN\" data-reference-visible-text=\"扉なし\" data-estimated-width-basis=\"source-original-only\">扉なし</tspan>"
 },
 {
  "role": "w01-line2",
  "source": "@1500 / SL200 FIX",
  "display": "@1500／窓下端高200・固定窓",
  "oldBlock": "<tspan data-role=\"opening-schedule-line\" data-line-text=\"@1500 / SL200 FIX\" data-estimated-width=\"136.64\" x=\"970\" y=\"585\">@1500 / SL200 FIX</tspan>",
  "newBlock": "<tspan data-role=\"opening-schedule-line\" data-line-text=\"@1500 / SL200 FIX\" data-estimated-width=\"136.64\" x=\"970\" y=\"585\" data-source-display-text=\"@1500 / SL200 FIX\" data-reference-visible-text=\"@1500／窓下端高200・固定窓\" data-estimated-width-basis=\"source-original-only\">@1500／窓下端高200・固定窓</tspan>"
 },
 {
  "role": "w02-line2",
  "source": "@6900 / SL200 FIX",
  "display": "@6900／窓下端高200・固定窓",
  "oldBlock": "<tspan data-role=\"opening-schedule-line\" data-line-text=\"@6900 / SL200 FIX\" data-estimated-width=\"136.64\" x=\"970\" y=\"617\">@6900 / SL200 FIX</tspan>",
  "newBlock": "<tspan data-role=\"opening-schedule-line\" data-line-text=\"@6900 / SL200 FIX\" data-estimated-width=\"136.64\" x=\"970\" y=\"617\" data-source-display-text=\"@6900 / SL200 FIX\" data-reference-visible-text=\"@6900／窓下端高200・固定窓\" data-estimated-width-basis=\"source-original-only\">@6900／窓下端高200・固定窓</tspan>"
 },
 {
  "role": "vertical-header",
  "source": "垂直動線表 MARK/種別・名称/外形W×D/施工仕様",
  "display": "垂直動線 記号・種別・名称／外寸幅×奥行／施工仕様",
  "oldBlock": "<text x=\"970\" y=\"654\" font-size=\"14\" font-weight=\"bold\" fill=\"#315b53\">垂直動線表 MARK/種別・名称/外形W×D/施工仕様</text>",
  "newBlock": "<text x=\"970\" y=\"654\" font-size=\"14\" font-weight=\"bold\" fill=\"#315b53\" data-source-display-text=\"垂直動線表 MARK/種別・名称/外形W×D/施工仕様\" data-reference-visible-text=\"垂直動線 記号・種別・名称／外寸幅×奥行／施工仕様\">垂直動線 記号・種別・名称／外寸幅×奥行／施工仕様</text>"
 },
 {
  "role": "ceiling-header",
  "source": "天井表　MARK / 名称 / レベル / 厚さ",
  "display": "天井表　記号／名称／レベル／厚さ",
  "oldBlock": "<text x=\"970\" y=\"714\" font-size=\"14\" font-weight=\"bold\" fill=\"#405f70\">天井表　MARK / 名称 / レベル / 厚さ</text>",
  "newBlock": "<text x=\"970\" y=\"714\" font-size=\"14\" font-weight=\"bold\" fill=\"#405f70\" data-source-display-text=\"天井表　MARK / 名称 / レベル / 厚さ\" data-reference-visible-text=\"天井表　記号／名称／レベル／厚さ\">天井表　記号／名称／レベル／厚さ</text>"
 }
] as const;

const SOURCE_SEMANTICS={
 facade:{bayCount:10,widthMm:8400,targetGlazingRatio:0.68,materialPreset:'warm-stone',glassType:'clear-low-e',signText:'ATELIER 8.4',signIllumination:'halo',signLetterHeightM:0.42,materialAndGlassStatus:'generic planning presets; manufacturer/material/installation not verified',glazingRatioStatus:'target, not measured'},
 openings:[
  {mark:'P01',id:'opening-atelier-entry',hostWallId:'wall-atelier-front',kind:'passage',operation:'none',widthM:2.4,heightM:2.25,offsetM:4.2,sillHeightM:0,raw:'OPEN'},
  {mark:'W01',id:'opening-atelier-left-glass',hostWallId:'wall-atelier-front',kind:'window',operation:'fixed',widthM:2.4,heightM:2.05,offsetM:1.5,sillHeightM:0.2,raw:'SL200 FIX'},
  {mark:'W02',id:'opening-atelier-right-glass',hostWallId:'wall-atelier-front',kind:'window',operation:'fixed',widthM:2.4,heightM:2.05,offsetM:6.9,sillHeightM:0.2,raw:'SL200 FIX'},
 ],
 zones:7,measurementUnitMm:true,sourceOffsetSymbol:'@',sourceArchitecturalFLAndThicknessCodesRetained:true,passageDisplayShift:{sourceY:567,referenceY:564,sourcePlacementMetadataRetained:true}
} as const;
const once=(s:string,v:string)=>s.indexOf(v)!==-1&&s.indexOf(v)===s.lastIndexOf(v);
const esc=(v:string)=>v.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const reject=(issue:string)=>({ok:false as const,issue,publicExport:false as const,physicalAdmission:false as const,jisCertification:false as const});
export async function buildAtelierJapaneseLabelReferenceV1(upstreamSvg:string,canonicalText:string){
 try{
  if(typeof upstreamSvg!=='string'||typeof canonicalText!=='string'||!upstreamSvg.length||!canonicalText.length||upstreamSvg.length>2*1024*1024||canonicalText.length>2*1024*1024)return reject('source-size-or-type-hold');
  const [svgSha,canonicalSha]=await Promise.all([recoverySha(upstreamSvg),recoverySha(canonicalText)]);
  const known=CASES.find(c=>c.svgSha===svgSha&&c.canonicalSha===canonicalSha);
  if(!known)return reject('exact-upstream-source-pair-not-admitted');
  if(!LABELS.every(v=>once(upstreamSvg,v.oldBlock))||!once(upstreamSvg,'data-role="title-kallax-anchoring-warning"')||!once(upstreamSvg,'data-role="private-ceiling-continuation-card"')||!once(upstreamSvg,'data-reference-nearby-tag="proposed"'))return reject('required-source-roster-hold');
  const mapping=LABELS.map(({role,source,display})=>({role,source,display}));
  const manifest={profile:PROFILE,sourceNearbyTagSvgSHA256:svgSha,sourceCanonicalSHA256:canonicalSha,mapping,sourceSemantics:SOURCE_SEMANTICS,privateReferenceOnly:true,conformityClaim:'not-certified',physicalAdmission:false};
  const contract='<metadata data-role="drawing-output-contract">';
  const meta=contract+esc(JSON.stringify({profile:PROFILE,sourceNearbyTagSvgSHA256:svgSha,sourceCanonicalSHA256:canonicalSha,sheet:'A3 landscape',scale:'1:100',dimensionUnit:'mm',printCondition:'A3 100%',privateReferenceOnly:true,conformityClaim:'not-certified',physicalAdmission:false}))+'</metadata>\n<metadata data-role="private-japanese-label-source-map">'+esc(JSON.stringify(manifest))+'</metadata>\n';
  const edits:ReadonlyArray<readonly[string,string]>=[
   ['data-drawing-profile="'+UPSTREAM+'"','data-drawing-profile="'+PROFILE+'" data-source-nearby-tag-svg-sha256="'+svgSha+'" data-source-nearby-tag-profile="'+UPSTREAM+'"'],
   ['data-drawing-identity="'+ID+'"','data-drawing-identity="'+ID+':'+PROFILE+'" data-source-nearby-tag-drawing-identity="'+ID+'"'],
   [contract,meta+'<metadata data-role="source-nearby-tag-drawing-output-contract">'],
   ...LABELS.map(({oldBlock,newBlock})=>[oldBlock,newBlock] as const),
  ];
  let svg=upstreamSvg;
  for(const [a,b]of edits){if(!once(svg,a)||svg.includes(b))return reject('replace-anchor-hold');svg=svg.replace(a,()=>b)}
  let inverse=svg;
  for(const [a,b]of [...edits].reverse()){if(!once(inverse,b))return reject('inverse-anchor-hold');inverse=inverse.replace(b,()=>a)}
  if(inverse!==upstreamSvg||await recoverySha(inverse)!==svgSha)return reject('inverse-exact-source-hold');
  return {ok:true as const,terminal:'ATELIER_PRIVATE_JAPANESE_LABEL_REFERENCE_ONLY' as const,svg,edits,case:known.kind,filename:'ATELIER-FP-01-japanese-label-reference.svg',sourceNearbyTagSHA256:svgSha,sourceCanonicalSHA256:canonicalSha,outputSHA256:await recoverySha(svg),manifest,sourceNumbersAndIdentifiersUnchanged:true as const,canonicalGeometryUnchanged:true as const,schedulePanelV2GeometryUnchanged:true as const,zone7RailAndP01AnnotationGeometryUnchanged:true as const,passageGlyphShiftY:-3,wholeVisualReviewRequired:true as const,physicalAdmission:false as const,publicExport:false as const,jisCertification:false as const,wholeDrawingSetComplete:false as const};
 }catch{return reject('japanese-label-private-reference-hold')}
}
