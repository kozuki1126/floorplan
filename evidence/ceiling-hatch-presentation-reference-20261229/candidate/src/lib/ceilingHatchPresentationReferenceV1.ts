import {recoverySha} from './a3RecoveryCanonicalSource';

/** Private two-case visualization trial ONLY. Not the ordinary plan renderer,
 * not a replacement member of an admitted pair, and not an import/export path.
 * Source inputs are exact previously admitted raw SVG files, not arbitrary uploads.
 */
export const CEILING_HATCH_REFERENCE_V1='ceiling-hatch-sparse-presentation-v1';
export const CEILING_HATCH_REFERENCE_CASES={
 fos6:{sha256:'064162d385ba8fd9100c5654770305b1ab133b623c7a99abce030e11905aedfb',sourceProfile:'opening-location-paired-primary-v1',identity:'floorplan:fiction-localmart:level:level_ground:profile:a3-jis-plan:opening-location-paired-primary-v1',ceilingId:'ceiling-mart-fitout-reference-ceil1'},
 mugi:{sha256:'3c536890bbe0119392a9e2751ff5190966967b6564a0b0cf46e436f7c6f855a1',sourceProfile:'a3-jis-plan',identity:'floorplan:fictional-bakery-mugi-20261227:level:level_ground:profile:a3-jis-plan',ceilingId:'ceiling-fictional-bakery-mugi-reference-v1'},
} as const;
export const CEILING_HATCH_DENSE='<pattern id="plan-ceiling-hatch" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M -3 3 L 3 -3 M 0 14 L 14 0 M 11 17 L 17 11" stroke="#526b79" stroke-opacity="0.38" stroke-width="1.35"/><circle cx="7" cy="7" r="1.15" fill="#526b79" fill-opacity="0.28"/></pattern>';
// One visual factor: doubled pitch, same line angle, opacity, stroke and dot
// size. On A3 this is 8.4mm tile (5.94mm perpendicular line spacing).
export const CEILING_HATCH_SPARSE='<pattern id="plan-ceiling-hatch" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M -3 3 L 3 -3 M 0 28 L 28 0 M 25 31 L 31 25" stroke="#526b79" stroke-opacity="0.38" stroke-width="1.35"/><circle cx="14" cy="14" r="1.15" fill="#526b79" fill-opacity="0.28"/></pattern>';
const once=(s:string,x:string)=>x.length>0&&s.indexOf(x)>=0&&s.indexOf(x)===s.lastIndexOf(x);
const fail=(issue:string)=>({ok:false as const,issue});
type Case=keyof typeof CEILING_HATCH_REFERENCE_CASES;
export async function buildSparseCeilingHatchReferenceTrialV1(caseId:Case,sourceSvg:string){
 const c=CEILING_HATCH_REFERENCE_CASES[caseId];
 if(!c||await recoverySha(sourceSvg)!==c.sha256)return fail('exact-prior-source-required');
 if(!once(sourceSvg,CEILING_HATCH_DENSE)||!once(sourceSvg,'id="ceilings" data-role="ceiling-reference-overlay" fill="url(#plan-ceiling-hatch)" stroke="#526b79" stroke-opacity="0.88" stroke-width="1.45" stroke-dasharray="12 6 2 6" stroke-linejoin="round"')||!once(sourceSvg,'data-ceiling-id="'+c.ceilingId+'"')||!once(sourceSvg,'data-ceiling-annotation="'+c.ceilingId+'"')||!once(sourceSvg,'天井投影:破線・!要確認')||!once(sourceSvg,'初期検討用図面（施工・申請用途不可）'))return fail('prior-reference-grammar-changed');
 const edits:[string,string][]=[
  [CEILING_HATCH_DENSE,CEILING_HATCH_SPARSE],
  ['data-drawing-profile="'+c.sourceProfile+'"','data-drawing-profile="'+CEILING_HATCH_REFERENCE_V1+'" data-source-drawing-profile="'+c.sourceProfile+'" data-source-svg-sha256="'+c.sha256+'" data-presentation-reference-only="true"'],
  ['data-drawing-identity="'+c.identity+'"','data-drawing-identity="'+c.identity+':'+CEILING_HATCH_REFERENCE_V1+'" data-source-drawing-identity="'+c.identity+'"'],
  ['初期検討用図面（施工・申請用途不可）','初期検討・天井簡略（施工・申請用途不可）'],
 ];
 if(caseId==='fos6')edits.push(['data-opening-location-pair-complete="true"','data-opening-location-pair-complete="false" data-source-opening-location-pair-complete="true"'],['data-role="opening-location-paired-contract"','data-role="opening-location-paired-contract-source-reference"']);
 else edits.push(['data-drafting-profile="jis-aligned"','data-drafting-profile="reference-only"'],['data-role="drawing-output-contract"','data-role="drawing-output-contract-source-reference"']);
 let svg=sourceSvg;
 for(const [a,b]of edits){if(!once(svg,a)||svg.includes(b))return fail('presentation-edit-anchor-hold');svg=svg.replace(a,()=>b);}
 let inverse=svg;
 for(const [a,b]of [...edits].reverse()){if(!once(inverse,b))return fail('presentation-inverse-anchor-hold');inverse=inverse.replace(b,()=>a);}
 if(inverse!==sourceSvg||await recoverySha(inverse)!==c.sha256)return fail('presentation-inverse-hold');
 return {ok:true as const,svg,sourceSHA256:c.sha256,outputSHA256:await recoverySha(svg),edits,ordinarySourceUnchanged:true,sourceGeometryUnchanged:true,pairedMemberReplacement:false,wholeDrawingSetComplete:false,jisCertification:false,physicalAdmission:false,publicExport:false};
}
