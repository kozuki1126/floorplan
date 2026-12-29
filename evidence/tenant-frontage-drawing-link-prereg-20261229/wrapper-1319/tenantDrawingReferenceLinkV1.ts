import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {deriveTenantFrontageFrame,projectTenantFrontagePlan} from './tenantFrontageFrame';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';
import {placeOpeningOnWall} from './openingGeometry2D';
import {observePlanOpeningSchedule,buildPlanSvg} from './planSvg';
import {buildGenericOpeningDetailReferenceV1} from './genericOpeningDetailReferenceV1';
import {buildTenantFrontageElevationSvg} from './tenantFrontageElevationSvg';
import {buildTenantLeaseReferenceSvg} from './tenantLeaseReferenceSvg';

const PROFILE='tenant-primary-opening-frontage-reference-packet-v1';
// No independently measured E01/L01 reference permit exists in this source-only
// revision. A separately reviewed actual receipt must be exact-pinned in a
// future private revision before any packet can escape; no arbitrary caller grant.
const APPROVED_PRIVATE_REFERENCE_MEASUREMENTS:ReadonlySet<string>=new Set();
type Pair={openingId:string;frontageElementId:string};
export type TenantDrawingReferenceSelection={projectId:string;tenantId:string;levelId:string;edgeId:string;layoutId:string;frontWallId:string;pairs:readonly Pair[]};
/** The private runner must independently verify actual source/raster artifacts
 * before supplying this witness. This envelope is an exact-byte binding, not
 * a trust token, user permission, physical measurement, or certification.
 * No public caller or UI wiring is admitted in this pilot. */
export type TenantDrawingReferenceWitness={profile:'private-reference-source-raster-witness-v1';sourceDocumentSHA256:string;tenantId:string;levelId:string;edgeId:string;layoutId:string;frontage:{svgSHA256:string;receiptSHA256:string;actualGlyphAndScaleReferencePass:true};lease:{svgSHA256:string;receiptSHA256:string;actualGlyphAndScaleReferencePass:true};permitReceiptSHA256:string};
const fail=(issue:string)=>({ok:false as const,issue,referencePacketComplete:false as const,drawingSetComplete:false as const,physicalAdmission:false as const,publicExport:false as const});
const assert=(ok:unknown,why:string)=>{if(!ok)throw Error(why)};
const near=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=1e-6; // mm, numerical only
const mm=(n:number)=>{const v=Math.round(n*10);assert(Number.isFinite(n)&&Math.abs(n-v/10)<=1e-6,'decimal-mm-hold');return(v/10).toFixed(v%10===0?0:1)};
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
const sha=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const unique=(v:string[])=>v.length===new Set(v).size;
const exactKeys=(x:unknown,names:string[])=>!!x&&typeof x==='object'&&Object.keys(x).length===names.length&&names.every(k=>Object.hasOwn(x,k));

export function inspectTenantDrawingReferenceLinkV1(doc:FloorplanDocument,s:TenantDrawingReferenceSelection){
 const snap=captureCanonicalDocument(doc);if(!snap)return fail('canonical-source-hold');
 try{
  const context=doc.project.tenantContext,layouts=doc.project.tenantFrontageLayouts;
  if(!context)return fail('standalone-not-applicable');
  assert(context.mode==='commercial-tenant'&&s.projectId===doc.project.id&&s.tenantId===context.id&&s.levelId===context.levelId&&s.edgeId===context.primaryFrontEdgeId,'tenant-selection-hold');
  assert(exactKeys(s,['projectId','tenantId','levelId','edgeId','layoutId','frontWallId','pairs'])&&Array.isArray(s.pairs)&&s.pairs.length===3&&s.pairs.every(p=>exactKeys(p,['openingId','frontageElementId']))&&unique(s.pairs.map(p=>p.openingId))&&unique(s.pairs.map(p=>p.frontageElementId)),'explicit-pair-roster-hold');
  assert(doc.levels.length===1&&doc.levels[0]!.id===s.levelId&&doc.openings.length===4&&doc.verticalConnections.length===0&&doc.underlays.length===0,'four-opening-private-pilot-hold');
  const level=doc.levels[0]!,frameResult=deriveTenantFrontageFrame(context,level,s.edgeId);if(!frameResult.ok)throw Error(frameResult.issue);
  const frame=frameResult.frame;
  // Shared edge is a source reference, not actual wall ownership or works rights.
  assert(frame.owner==='shared','shared-frontage-pilot-hold');
  const inspected=inspectTenantFrontageLayoutsV1(layouts,context,doc.levels);if(!inspected.ok)throw Error(inspected.issue);
  const row=inspected.rows.find(r=>r.layout.id===s.layoutId);if(!row||row.state!=='concept-valid'||row.layout.edgeId!==s.edgeId||row.layout.tenantId!==s.tenantId||row.layout.levelId!==s.levelId)throw Error('frontage-source-hold');
  const layout=row.layout;
  assert(layout.elements.length===4&&layout.elements.filter(e=>e.kind==='sign').length===1&&layout.elements.filter(e=>e.kind==='entrance').length===1&&layout.elements.filter(e=>e.kind==='panel'&&e.panelKind==='glass').length===2,'frontage-roster-hold');
  assert(context.evidence.state==='reference'&&layout.evidence.state==='reference'&&context.edges.find(e=>e.id===s.edgeId)?.evidence.state==='reference','source-evidence-hold');
  const walls=doc.walls.filter(w=>w.id===s.frontWallId);if(walls.length!==1)throw Error('front-host-hold');const wall=walls[0]!;
  assert(wall.levelId===s.levelId&&wall.phase!=='demolish'&&wall.name.trim()&&Number.isFinite(wall.thickness)&&wall.thickness>0,'front-wall-source-hold');
  const aa=projectTenantFrontagePlan(frame,wall.start),bb=projectTenantFrontagePlan(frame,wall.end);
  assert(aa&&bb&&near(aa.normalMm,0)&&near(bb.normalMm,0)&&near(Math.min(aa.stationMm,bb.stationMm),0)&&near(Math.max(aa.stationMm,bb.stationMm),frame.lengthMmExact),'numeric-wall-edge-coincidence-hold');
  // Deliberately do not call the prior approval/owner-gated entrance coordination
  // API: this source has no actual host ownership, selection datum or work rights.
  const front=doc.openings.filter(o=>o.hostWallId===wall.id);assert(front.length===3&&front.every(o=>s.pairs.some(p=>p.openingId===o.id)),'all-frontage-openings-hold');
  const counters={door:0,window:0,passage:0};const marks=new Map(doc.openings.map(o=>[o.id,({door:'D',window:'W',passage:'P'}[o.kind])+String(++counters[o.kind]).padStart(2,'0')]));
  assert(marks.size===4,'opening-id-hold');
  const pairs=s.pairs.map(p=>{
   const o=front.find(x=>x.id===p.openingId),i=layout.elements.findIndex(e=>e.id===p.frontageElementId),e=layout.elements[i];
   if(!o||!e||!e.rect||e.evidence.state!=='reference')throw Error('pair-source-hold');
   assert((o.kind==='passage'&&o.operation==='none'&&e.kind==='entrance')||(o.kind==='window'&&o.operation==='fixed'&&e.kind==='panel'&&e.panelKind==='glass'),'pair-kind-hold');
   const placement=placeOpeningOnWall(wall,o);if(!placement)throw Error('opening-host-hold');
   assert(near(placement.placedWidthM*1000,o.width*1000)&&near(placement.centerOffsetM*1000,o.offset*1000),'opening-clamp-hold');
   const a=projectTenantFrontagePlan(frame,placement.start),b=projectTenantFrontagePlan(frame,placement.end);if(!a||!b)throw Error('project-hold');
   const start=Math.min(a.stationMm,b.stationMm),end=Math.max(a.stationMm,b.stationMm),bottom=(wall.baseOffset+o.sillHeight)*1000,top=bottom+o.height*1000;
   assert(near(a.normalMm,0)&&near(b.normalMm,0)&&near(start,e.rect.startStationMm)&&near(end,e.rect.endStationMm)&&near(bottom,e.rect.bottomFlMm)&&near(top,e.rect.topFlMm),'numeric-station-or-fl-mismatch');
   return {openingId:o.id,openingMark:marks.get(o.id)!,frontageElementId:e.id,frontageMark:'E'+String(i+1).padStart(2,'0'),kind:o.kind,stationStartMm:mm(start),stationEndMm:mm(end),bottomFlMm:mm(bottom),topFlMm:mm(top),numericReferenceOnly:true as const,physicalLink:false as const,ownershipConfirmed:false as const};
  }).sort((a,b)=>Number(a.stationStartMm)-Number(b.stationStartMm));
  const unmatchedOpeningIds=doc.openings.filter(o=>!s.pairs.some(p=>p.openingId===o.id)).map(o=>({id:o.id,mark:marks.get(o.id)!}));
  const unmatchedConceptIds=layout.elements.filter(e=>!s.pairs.some(p=>p.frontageElementId===e.id)).map(e=>({id:e.id,mark:'E'+String(layout.elements.indexOf(e)+1).padStart(2,'0'),kind:e.kind}));
  assert(unmatchedOpeningIds.length===1&&unmatchedConceptIds.length===1&&unmatchedConceptIds[0]!.kind==='sign','unmatched-source-role-hold');
  const after=captureCanonicalDocument(doc);assert(after&&after.canonicalText===snap.canonicalText&&after.ownShapeText===snap.ownShapeText,'source-mutated');
  return {ok:true as const,snap,source:{projectId:doc.project.id,tenantId:context.id,levelId:level.id,edgeId:s.edgeId,layoutId:layout.id,frontWallId:wall.id,revision:doc.updatedAt},pairs,unmatchedOpeningIds,unmatchedConceptIds,edgeOwnerSource:frame.owner,wallOwnershipConfirmed:false as const,workRightsConfirmed:false as const,physicalDatumConfirmed:false as const,edgeWallCenterlineNumericCoincident:true as const,wallNominalHalfThicknessMm:mm(wall.thickness*500),buildingFL0Mm:mm(frame.levelElevationM*1000),heightLimitUnknownCount:context.heightLimits.filter(x=>x.maxFlM===null).length,utilityUnknownCount:context.utilityHandoffs.filter(x=>x.location===null||x.capacity===null).length,referencePacketComplete:false as const,physicalAdmission:false as const};
 }catch(e){return fail(e instanceof Error?e.message:'tenant-source-hold')}
}
const once=(s:string,a:string)=>a.length>0&&s.indexOf(a)>=0&&s.indexOf(a)===s.lastIndexOf(a);
type Edit=readonly[string,string];
function replaceExact(s:string,edits:readonly Edit[]){
 let out=s;
 for(const [a,b]of edits){assert(once(out,a)&&!out.includes(b),'reference-edit-anchor-hold');out=out.replace(a,()=>b)}
 let inv=out;for(const [a,b]of [...edits].reverse()){assert(once(inv,b),'reference-inverse-anchor-hold');inv=inv.replace(b,()=>a)}
 assert(inv===s,'reference-inverse-hold');return out;
}
const text=(x:number,y:number,s:string,extra='')=>'<text x="'+x+'" y="'+y+'" font-size="14" fill="#30423c" '+extra+'>'+esc(s)+'</text>';
const textWidth=(s:string)=>[...s].reduce((n,c)=>n+(/^[\x20-\x7e]$/.test(c)?.72:1),0)*14;
const safeText=(s:string)=>!/[\r\n\t]/.test(s)&&textWidth(s)<=418;

/** Explicit private packet only. No default downloads, no inferred permissions.
 * An absent/stale external actual-measurement witness yields no SVG/manifest.
 * Independent runner must check its receipt provenance and raw hashes before call. */
export async function buildTenantDrawingReferencePacketV1(doc:FloorplanDocument,s:TenantDrawingReferenceSelection,witness:TenantDrawingReferenceWitness|null){
 const checked=inspectTenantDrawingReferenceLinkV1(doc,s);if(!checked.ok)return checked;
 if(!witness)return fail('frontage-and-lease-actual-witness-required');
 try{
  const sourceSHA=await recoverySha(checked.snap.canonicalText),still=()=>{const x=captureCanonicalDocument(doc);return !!x&&x.canonicalText===checked.snap.canonicalText&&x.ownShapeText===checked.snap.ownShapeText};
  assert(still(),'source-changed-before-packet');
  assert(exactKeys(witness,['profile','sourceDocumentSHA256','tenantId','levelId','edgeId','layoutId','frontage','lease','permitReceiptSHA256'])&&witness.profile==='private-reference-source-raster-witness-v1'&&witness.sourceDocumentSHA256===sourceSHA&&witness.tenantId===s.tenantId&&witness.levelId===s.levelId&&witness.edgeId===s.edgeId&&witness.layoutId===s.layoutId&&sha(witness.permitReceiptSHA256),'actual-witness-source-hold');
  assert(APPROVED_PRIVATE_REFERENCE_MEASUREMENTS.has(witness.permitReceiptSHA256),'reference-measurement-not-admitted');
  for(const a of [witness.frontage,witness.lease])assert(exactKeys(a,['svgSHA256','receiptSHA256','actualGlyphAndScaleReferencePass'])&&sha(a.svgSHA256)&&sha(a.receiptSHA256)&&a.actualGlyphAndScaleReferencePass===true,'actual-witness-reference-hold');
  const context=doc.project.tenantContext,layouts=doc.project.tenantFrontageLayouts;
  const front=buildTenantFrontageElevationSvg(context,doc.levels,layouts,s.edgeId);
  if(!front.ok)return fail('existing-frontage:'+front.issue);
  const lease=buildTenantLeaseReferenceSvg({context,activeLevelId:s.levelId,levels:doc.levels,fixtures:doc.fixtures,walls:doc.walls,openings:doc.openings,ceilings:doc.ceilings});
  if(!lease.ok)return fail('existing-lease:'+lease.issue);
  assert(lease.auditState==='reference-only'&&front.edgeId===s.edgeId&&front.layoutId===s.layoutId&&lease.contextId===s.tenantId,'reference-generator-scope-hold');
  const [frontSHA,leaseSHA]=await Promise.all([recoverySha(front.svg),recoverySha(lease.svg)]);
  assert(still()&&frontSHA===witness.frontage.svgSHA256&&leaseSHA===witness.lease.svgSHA256,'measured-reference-bytes-hold');
  const options={levelId:s.levelId,drawingScaleMode:'jis' as const,respectLayerVisibility:false};
  const oldPrimary=buildPlanSvg(doc,options),observed=observePlanOpeningSchedule(doc,options),obs=observed.observation;
  assert(obs&&observed.svg===oldPrimary&&obs.rows.length===4&&obs.allPlans===4&&obs.geometryEntries===4&&obs.rows.every(r=>r.origin==='registered'),'primary-opening-source-hold');
  assert(oldPrimary.includes('data-drawing-number="FP-01"')&&oldPrimary.includes('data-scale-denominator="100"')&&oldPrimary.includes('初期検討用図面（施工・申請用途不可）'),'primary-reference-anchor-hold');
  const generic=await buildGenericOpeningDetailReferenceV1(doc,s.levelId);if(!generic.ok)return fail('existing-opening-reference:'+generic.issue);
  assert(still()&&generic.manifest.source.documentSHA256===sourceSHA&&generic.manifest.rows.length===4&&generic.manifest.rowLayout.revision==='header-separated-v2'&&generic.manifest.rowLayout.rowTop+3*generic.manifest.rowLayout.pitch+generic.manifest.rowLayout.height===689,'opening-reference-source-hold');
  const expectedMarks=new Map(generic.manifest.rows.map(r=>[r.openingId,r.mark]));
  assert(obs&&obs.rows.every(r=>expectedMarks.get(r.openingId)===r.mark)&&checked.pairs.every(p=>expectedMarks.get(p.openingId)===p.openingMark),'mark-bijection-hold');
  const primarySHA=await recoverySha(oldPrimary),openingSHA=await recoverySha(generic.svg);
  assert(still(),'source-changed-before-layout');
  const links={profile:PROFILE,sourceDocumentSHA256:sourceSHA,source:checked.source,referenceFiles:['FP-01-reference.svg','FP-01-O01.svg','FP-01-E01.svg','FP-01-L01.svg'],pairs:checked.pairs,unmatchedOpeningIds:checked.unmatchedOpeningIds,unmatchedConceptIds:checked.unmatchedConceptIds,wallOwnershipConfirmed:false,workRightsConfirmed:false,physicalDatumConfirmed:false,physicalAdmission:false,jisCertification:false,publicExport:false};
  const primaryMeta='<metadata data-role="tenant-reference-packet-links">'+esc(JSON.stringify({...links,sourceOrdinarySvgSHA256:primarySHA}))+'</metadata>';
  const openingMeta='<metadata data-role="tenant-reference-packet-links">'+esc(JSON.stringify({...links,sourceStandaloneSvgSHA256:openingSHA}))+'</metadata>';
  const rail='別図 O01 建具｜E01 正面｜L01 区画';
  assert(safeText(rail),'primary-link-width-hold');
  const pEdits:Edit[]=[
   ['data-drafting-profile="jis-aligned" data-drawing-profile="a3-jis-plan"','data-drafting-profile="reference-only" data-drawing-profile="tenant-linked-primary-reference-v1"'],
   ['<tspan data-role="drawing-title">図名 平面図</tspan>','<tspan data-role="drawing-title">図名 参考平面図</tspan>'],
   ['</svg>',primaryMeta+text(1310,965,rail,'text-anchor="end" data-role="tenant-reference-crosslinks"')+'</svg>']
  ];
  // ATELIER four-row V3 panel ends y689; keep existing row/mark/geometry unchanged.
  const lines=['正面対応 E01（数値参考・権利未確認）',...checked.pairs.map(p=>p.openingMark+' ↔ '+p.frontageMark+'　位置 '+p.stationStartMm+'–'+p.stationEndMm+' / FL '+p.bottomFlMm+'–'+p.topFlMm),checked.unmatchedOpeningIds[0]!.mark+' 内部／'+checked.unmatchedConceptIds[0]!.mark+' 看板（別種）'];
  assert(lines.length===5&&lines.every(safeText),'opening-cross-index-text-hold');
  const strip='<g data-role="tenant-frontage-correspondence-reference">'+lines.map((v,i)=>text(882,707+i*16,v,i===0?'font-weight="bold"':'')).join('')+'</g>';
  const oEdits:Edit[]=[
   ['</g><g data-role="scale-bar">',strip+'</g><g data-role="scale-bar">'],
   ['初期検討用・単独参照図（主図未生成／施工・申請用途不可）','主図 FP-01 と併用（参考・施工／申請用途不可）'],
   ['</svg>',openingMeta+'</svg>']
  ];
  const primary=replaceExact(oldPrimary,pEdits),opening=replaceExact(generic.svg,oEdits);
  const named=[{name:'FP-01-reference.svg',svg:primary,scale:100,role:'reference-primary'},{name:'FP-01-O01.svg',svg:opening,scale:100,role:'opening-reference-copy'},{name:'FP-01-E01.svg',svg:front.svg,scale:front.scale,role:'tenant-frontage-concept-unchanged'},{name:'FP-01-L01.svg',svg:lease.svg,scale:lease.scale,role:'tenant-lease-reference-unchanged'}];
  const files=await Promise.all(named.map(async f=>({name:f.name,scale:f.scale,role:f.role,sha256:await recoverySha(f.svg),bytes:new TextEncoder().encode(f.svg).length})));
  assert(still()&&files[2]!.sha256===frontSHA&&files[3]!.sha256===leaseSHA,'reference-packet-final-source-hold');
  const manifest={...links,files,ordinarySourceSHA256:primarySHA,standaloneOpeningSourceSHA256:openingSHA,primaryEdits:pEdits,openingEdits:oEdits,referenceMeasurementWitness:witness,referencePacketComplete:true as const,independentPacketGlyphReviewPending:true as const,drawingSetComplete:false as const,physicalAdmission:false as const,publicExport:false as const};
  return {ok:true as const,files:named.map(f=>({name:f.name,svg:f.svg})),manifest,referencePacketComplete:true as const,drawingSetComplete:false as const,physicalAdmission:false as const,publicExport:false as const};
 }catch(e){return fail(e instanceof Error?e.message:'reference-packet-hold')}
}
