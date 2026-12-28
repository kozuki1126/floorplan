import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {observePlanOpeningSchedule} from './planSvg';
import {buildOpeningLocationReferenceSheetV1} from './openingLocationReferenceSheetV1';

const PROFILE='opening-location-paired-drawing-v1';
const MARKS=['D01','D02','W01','W02','D03'] as const;
const PRIMARY='FP-01',DETAIL='FP-01-O01';
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const xmlEntities:Readonly<Record<string,string>>={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"};
const decoded=(s:string)=>s.replace(/&(?:amp|lt|gt|quot|apos);/g,x=>xmlEntities[x]!);
const assert=(ok:unknown,issue:string)=>{if(!ok)throw Error(issue);};
const size=(s:string)=>new TextEncoder().encode(s).length;
const once=(s:string,part:string)=>part.length>0&&s.indexOf(part)>=0&&s.indexOf(part)===s.lastIndexOf(part);
const matchOne=(s:string,re:RegExp,issue:string)=>{const matches=[...s.matchAll(re)];assert(matches.length===1,issue);return matches[0]!;};
const equals=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
type Edit={before:string;after:string;role:string};
type SourceRow={mark:string;openingId:string;hostWallId:string;widthM:number;heightM:number;offsetM:number;sillM:number};
type Failure={ok:false;issue:string;pairComplete:false;drawingSetComplete:false;physicalAdmission:false};
const fail=(issue:string):Failure=>({ok:false,issue,pairComplete:false,drawingSetComplete:false,physicalAdmission:false});
const num='[-+0-9.eE]+';
const finite=(xs:readonly string[])=>xs.every(v=>v!==''&&Number.isFinite(Number(v)));
/** Generated SVG only; validate exact narrow line grammar before removing legacy overlay.
 * No general-purpose parser or caller-supplied SVG is admitted. */
function stackedLegacyOverlay(svg:string,rows:readonly SourceRow[]){
 const lines=svg.split('\n'),leaders='<g id="opening-tag-leaders" fill="none">',tags='<g id="opening-tags">';
 const start=lines.indexOf(leaders),tagStart=lines.indexOf(tags);
 assert(start>=0&&lines.lastIndexOf(leaders)===start&&tagStart===start+12&&lines.lastIndexOf(tags)===tagStart,'primary-overlay-wrapper-unconfirmed');
 const boxes:string[][]=[];
 for(const [i,row]of rows.entries()){
  const a=lines[start+1+i*2]!,b=lines[start+2+i*2]!;
  const path=a.match(new RegExp('^<path data-role="opening-tag-leader-knockout" d="M ('+num+') ('+num+') L ('+num+') ('+num+')" stroke="#fffef9" stroke-width="5" stroke-linecap="round"/>$'));
  assert(path&&finite(path.slice(1)),'primary-leader-grammar');
  assert(b===a.replace('data-role="opening-tag-leader-knockout"','data-role="opening-tag-leader" data-opening-tag-leader="'+row.mark+'"').replace('stroke="#fffef9" stroke-width="5"','stroke="#5c746b" stroke-width="1.25"'),'primary-leader-mark-or-geometry');
  const at=tagStart+1+i*5,tagLabel=row.mark+' W'+Math.round(row.widthM*1000)+' @'+Math.round(row.offsetM*1000);
  const head=lines[at]!;
  const tagRE=new RegExp('^<g data-role="opening-tag" data-opening-tag="'+row.mark+'" data-tag-mode="reference" data-tag-x="('+num+')" data-tag-y="('+num+')" data-tag-width="('+num+')" data-tag-depth="('+num+')" data-tag-screen-x="('+num+')" data-tag-screen-y="('+num+')" data-tag-screen-width="('+num+')" data-tag-screen-height="('+num+')" data-tag-detail="'+tagLabel+'" transform="translate\\(('+num+') ('+num+')\\) rotate\\(0\\)">$');
  const m=head.match(tagRE);assert(m&&finite(m.slice(1)),'primary-tag-grammar');
  if(!m)throw Error('primary-tag-grammar');
  assert(Number(m[3])>0&&Number(m[4])>0&&Number(m[7])===48&&Number(m[8])===25,'primary-tag-size');
  assert(lines[at+1]==='<title>'+tagLabel+'</title>'&&lines[at+2]==='<rect x="-24" y="-12.5" width="48" height="25" rx="4" fill="#fffef9" fill-opacity="0.98" stroke="#5c746b" stroke-width="1"/>'&&lines[at+3]==='<text x="0" y="1" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="bold" fill="#29473f">'+row.mark+'</text>'&&lines[at+4]==='</g>','primary-tag-body-unconfirmed');
  boxes.push(m.slice(5,9));
 }
 assert(lines[start+11]==='</g>'&&lines[tagStart+26]==='</g>'&&lines[tagStart+27]?.startsWith('<g data-role="overall-dimensions" '),'primary-overlay-boundary-unconfirmed');
 assert(boxes.length===5&&boxes.every(b=>equals(b,boxes[0])),'primary-five-way-stacked-mark-trigger-not-proven');
 const fragment=lines.slice(start,tagStart+27).join('\n')+'\n';
 assert(once(svg,fragment),'primary-overlay-ambiguous');
 return{fragment,boxes};
}
/** Balanced contiguous group from our line-based generated SVG, strict unique opener. */
function group(svg:string,prefix:string){
 const lines=svg.split('\n'),at=lines.reduce<number[]>((a,x,i)=>{if(x.startsWith(prefix))a.push(i);return a;},[]);
 assert(at.length===1,'group-identity-unconfirmed:'+prefix);
 const start=at[0]!;let depth=0;
 for(let i=start;i<lines.length;i++){
  const line=lines[i]!;for(const m of line.matchAll(/<g(?:\s[^>]*|)>|<\/g>/g)){if(m[0]==='</g>')depth--;else depth++;assert(depth>=0,'group-nesting');}
  if(depth===0)return lines.slice(start,i+1).join('\n');
 }
 throw Error('group-unclosed');
}
function sameProjection(a:string,b:string){
 for(const prefix of ['<g id="walls"','<g id="openings"','<g data-role="overall-dimensions"','<g data-role="scale-bar"','<g id="opening-schedule"','<g id="ceiling-schedule"']){
  assert(group(a,prefix)===group(b,prefix),'paired-source-group-diff:'+prefix);
 }
 const floor=/<path data-role="footprint-floor"[^>\n]*\/>/g;
 assert(matchOne(a,floor,'primary-floor-unconfirmed')[0]===matchOne(b,floor,'detail-floor-unconfirmed')[0],'paired-footprint-diff');
 for(const key of ['width','height','viewBox','data-scale-mode','data-scale-denominator','data-scale-svg-units-per-meter','data-physical-mm-per-meter','data-project-id','data-level-id']){
  const attribute=new RegExp(' '+key+'="([^"]+)"','g');
  const ra=a.slice(0,a.indexOf('>')+1),rb=b.slice(0,b.indexOf('>')+1);
  assert(matchOne(ra,attribute,'primary-root-attr:'+key)[1]===matchOne(rb,attribute,'detail-root-attr:'+key)[1],'paired-root-attr-diff:'+key);
 }
}
function applyExact(original:string,edits:readonly Edit[]){
 let output=original;
 for(const e of edits){
  assert(once(output,e.before),'edit-source-not-unique:'+e.role);
  // Empty replacement is reversible only through the known unique successor.
  assert(e.after.length>0&&!output.includes(e.after),'edit-destination-not-unique:'+e.role);
  output=output.replace(e.before,()=>e.after);
 }
 let inverse=output;
 for(const e of [...edits].reverse()){assert(once(inverse,e.after),'edit-inverse-not-unique:'+e.role);inverse=inverse.replace(e.after,()=>e.before);}
 assert(inverse===original,'exact-inverse-failure');
 return output;
}
/** Conservative single-line width bound: 1em per non-space glyph, 0.5em per ASCII space.
 * Actual raster glyph extents remain a separate gate. No wrapping/shrinking.
 */
const bound=(text:string,font:number)=>[...decoded(text)].reduce((sum,c)=>sum+(c===' '?0.5:1),0)*font;
function titleGap(svg:string,projectName:string,proposedRight:string){
 const left=matchOne(svg,/<text x="90" y="892" font-size="24" font-weight="bold" fill="#1e262b">([^<]*)<\/text>/g,'single-line-project-title-unconfirmed')[1]!;
 assert(left===esc(projectName),'project-title-source-mismatch');
 const gap=1310-90-bound(left,24)-bound(proposedRight,14);
 assert(gap>=16,'title-cross-reference-width-hold');return gap;
}
function noteGap(svg:string,proposedRight:string){
 const left=matchOne(svg,/<text[^<>\n]* x="90" y="944" font-size="15" fill="[^"]+">([^<]*)<\/text>/g,'title-count-line-unconfirmed')[1]!;
 const gap=1310-90-bound(left,15)-bound(proposedRight,14);
 assert(gap>=16,'detail-cross-reference-width-hold');return gap;
}
function meta(role:string,value:unknown){return '<metadata data-role="'+role+'">'+esc(JSON.stringify(value))+'</metadata>';}
const warningNote='本図 FP-01 と併用（施工・申請用途不可）';
const rightTitle='図名 平面図 建具位置 FP-01-O01 · 図番 FP-01 · 尺度 1:50 · 単位 mm';

/** Explicit opt-in reference pair, source only. No default exporter, download or public UI.
 * First slice: exact five-way stacked legacy MARKs on a one-level/one-ceiling 1:50 source.
 * All main geometry/schedules/warnings remain bytes; only the faulty overlay and
 * explicit pair metadata/title links differ. Whole drawing/JIS/installation not admitted.
 */
export async function buildOpeningLocationPairedDrawingSetV1(document:FloorplanDocument,levelId:string){
 const before=captureCanonicalDocument(document);if(!before)return fail('source-unconfirmed');
 const sameSource=()=>{const cur=captureCanonicalDocument(document);return cur!==null&&cur.canonicalText===before.canonicalText&&cur.ownShapeText===before.ownShapeText;};
 if(document.levels.length!==1||document.levels[0]!.id!==levelId||document.ceilings.length!==1||document.verticalConnections.length!==0||document.openings.length!==5||document.openings.some(o=>o.kind==='passage'))return fail('unsupported-first-pair-scope');
 try{
  const sourceSHA=await recoverySha(before.canonicalText);assert(sameSource(),'source-changed-after-digest');
  const main=observePlanOpeningSchedule(document,{levelId,drawingScaleMode:'jis',respectLayerVisibility:false});
  const o=main.observation;if(!o)throw Error('primary-schedule-unconfirmed');
  assert(o.projectId===document.project.id&&o.levelId===levelId&&o.revision===document.updatedAt&&o.allPlans===5&&o.geometryEntries===5&&o.rows.length===5&&equals(o.rows.map(r=>r.mark),MARKS)&&o.rows.every(r=>r.origin==='registered'),'primary-authored-mark-scope');
  const overlay=stackedLegacyOverlay(main.svg,o.rows);
  const detail=await buildOpeningLocationReferenceSheetV1(document,levelId);
  assert(sameSource(),'source-changed-after-detail');if(!detail.ok)throw Error('detail:'+detail.issue);
  assert(detail.manifest.source.documentSHA256===sourceSHA&&detail.manifest.source.projectId===document.project.id&&detail.manifest.source.levelId===levelId&&detail.manifest.sheetNumber===DETAIL&&detail.manifest.parentDrawingNumber===PRIMARY&&detail.manifest.scale==='1:50'&&equals(o.rows,detail.manifest.rows),'paired-source-row-mismatch');
  assert(await recoverySha(detail.svg)===detail.manifest.outputSHA256&&size(detail.svg)===detail.manifest.bytes,'detail-byte-mismatch');
  assert(sameSource(),'source-changed-after-detail-digest');
  sameProjection(main.svg,detail.svg);
  const primaryContract=matchOne(main.svg,/<metadata data-role="drawing-output-contract">[^<]*<\/metadata>/g,'primary-contract-unconfirmed')[0];
  const detailContract=matchOne(detail.svg,/<metadata data-role="opening-location-reference-contract">[^<]*<\/metadata>/g,'detail-contract-unconfirmed')[0];
  const ids=o.rows.map(r=>({openingId:r.openingId,hostWallId:r.hostWallId,mark:r.mark,widthM:r.widthM,heightM:r.heightM,offsetM:r.offsetM,sillM:r.sillM,operation:r.operation,variant:r.variant,handing:r.handing,opensToward:r.opensToward,leafCount:r.leafCount}));
  const common={profile:PROFILE,source:{projectId:document.project.id,levelId,revision:document.updatedAt,documentSHA256:sourceSHA},primaryNumber:PRIMARY,detailNumber:DETAIL,scale:'1:50',openings:ids,pairComplete:true as const,drawingSetComplete:false as const,jisCertification:false as const,physicalAdmission:false as const};
  const primaryTitleGap=titleGap(main.svg,document.project.name,rightTitle);
  const detailTitleGap=titleGap(detail.svg,document.project.name,'図名 建具位置参照図 · 図番 FP-01-O01 · 尺度 1:50 · 単位 mm');
  const detailNoteGap=noteGap(detail.svg,warningNote);
  const originalIdentity=matchOne(main.svg.slice(0,main.svg.indexOf('>')+1),/data-drawing-identity="([^"]+)"/g,'primary-identity-unconfirmed')[1]!;
  const detailIdentity=matchOne(detail.svg.slice(0,detail.svg.indexOf('>')+1),/data-drawing-identity="([^"]+)"/g,'detail-identity-unconfirmed')[1]!;
  assert(detailIdentity===originalIdentity+':opening-location-reference-v1','pair-lineage-mismatch');
  const primaryEdits:Edit[]=[
   {role:'primary-profile',before:'data-drafting-profile="jis-aligned" data-drawing-profile="a3-jis-plan"',after:'data-drafting-profile="reference-only" data-drawing-profile="opening-location-paired-primary-v1" data-source-document-sha256="'+sourceSHA+'" data-opening-location-pair-complete="true" data-drawing-set-complete="false"'},
   {role:'primary-identity',before:'data-drawing-identity="'+originalIdentity+'"',after:'data-drawing-identity="'+originalIdentity+':opening-location-paired-primary-v1"'},
   {role:'primary-contract',before:primaryContract,after:primaryContract.replace('data-role="drawing-output-contract"','data-role="ordinary-drawing-output-contract-reference"')+'\n'+meta('opening-location-paired-contract',{...common,sheetRole:'primary',openingMarkLocation:'detail-only',ordinaryContractReferencePreserved:true})},
   {role:'primary-invalid-mark-overlay',before:overlay.fragment,after:'<g data-role="opening-location-paired-cross-reference" data-detail-sheet="'+DETAIL+'" data-mark-count="5"><title>建具位置は '+DETAIL+' を参照</title></g>\n'},
   {role:'primary-visible-cross-reference',before:'<tspan data-role="drawing-title">図名 平面図</tspan>',after:'<tspan data-role="drawing-title">図名 平面図 建具位置 '+DETAIL+'</tspan>'},
  ];
  const detailEdits:Edit[]=[
   {role:'detail-profile',before:'data-drafting-profile="reference-only" data-drawing-profile="opening-location-reference-v1"',after:'data-drafting-profile="reference-only" data-drawing-profile="opening-location-paired-detail-v1" data-opening-location-pair-complete="true"'},
   {role:'detail-primary-link',before:'data-primary-plan-rendered="false"',after:'data-primary-plan-rendered="true"'},
   {role:'detail-identity',before:'data-drawing-identity="'+detailIdentity+'"',after:'data-drawing-identity="'+originalIdentity+':opening-location-paired-detail-v1"'},
   {role:'detail-contract',before:detailContract,after:meta('opening-location-paired-contract',{...common,sheetRole:'detail',standaloneReferenceManifest:detail.manifest})},
   {role:'detail-desc',before:'<desc>建具位置参照図。什器・ゾーン・天井等は別図。登録開口のみ。本図未生成。施工・申請用途不可。</desc>',after:'<desc>建具位置参照図。什器・ゾーン・天井等は本図 FP-01 と併用。登録開口のみ。施工・申請用途不可。</desc>'},
   {role:'detail-visible-cross-reference',before:'本図未生成・什器/天井別図（施工不可）',after:warningNote},
  ];
  const primarySvg=applyExact(main.svg,primaryEdits),detailSvg=applyExact(detail.svg,detailEdits);
  sameProjection(primarySvg,detailSvg);
  assert(!primarySvg.includes('id="opening-tags"')&&!primarySvg.includes('id="opening-tag-leaders"')&&primarySvg.includes('data-detail-sheet="'+DETAIL+'"')&&detailSvg.includes(warningNote),'pair-visible-reference-unconfirmed');
  const [aSha,bSha,legacySha,removedSha]=await Promise.all([recoverySha(primarySvg),recoverySha(detailSvg),recoverySha(main.svg),recoverySha(overlay.fragment)]);
  assert(sameSource(),'source-changed-after-pair-hashes');
  const manifest={...common,files:[{name:PRIMARY+'.svg',sha256:aSha,bytes:size(primarySvg)},{name:DETAIL+'.svg',sha256:bSha,bytes:size(detailSvg)}],ordinaryPrimarySHA256:legacySha,standaloneDetailSHA256:detail.manifest.outputSHA256,removedLegacyOverlaySHA256:removedSha,legacyFiveStackedBoxes:overlay.boxes,primaryExactInverse:true as const,detailExactInverse:true as const,primaryChangedRoles:primaryEdits.map(e=>e.role),detailChangedRoles:detailEdits.map(e=>e.role),conservativeTitleGapsSVGUnits:{primaryTitleGap,detailTitleGap,detailNoteGap}};
  // Return both complete files or no file at all. No public download or ZIP/PDF fallback.
  return{ok:true as const,terminal:'OPENING_LOCATION_PAIRED_SVG_ONLY' as const,primarySvg,detailSvg,manifest,pairComplete:true as const,drawingSetComplete:false as const,physicalAdmission:false as const};
 }catch(e){return fail(e instanceof Error?e.message:'opening-location-pair-hold');}
}
