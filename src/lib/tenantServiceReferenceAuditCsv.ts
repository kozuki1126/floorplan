import type {TenantEvidenceV1} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {parseTenantServiceReferenceMetadataV1} from './tenantServiceReferenceMetadataV1';
import {inspectTenantServiceReferenceLinksV1,type TenantServiceReferenceSceneV1,type TenantServiceReferenceLinkV1} from './tenantServiceReferenceCoordinationV1';

const columns=[
 ['rowKind','行種別'],['inspectionProject','検査プロジェクトID'],['inspectionLevel','検査階ID'],
 ['recordProject','記録プロジェクトID'],['tenant','記録区画ID'],['level','記録階ID'],['scope','現在範囲'],
 ['sourceKind','引渡し種別'],['sourceId','引渡しID'],['sourceName','引渡し名称'],
 ['x','記録X(mm)'],['y','記録Y(mm)'],['fl','記録階FL(mm)'],['locationState','位置状態'],
 ['capacityValue','資料容量値'],['capacityUnit','資料容量単位'],['capacityState','資料容量状態'],
 ['sourceOwner','引渡し所有(記録)'],['sourceEvidenceState','引渡し出典状態'],['sourceLabel','引渡し資料名'],['sourceRef','引渡し資料番号'],['sourceDate','引渡し資料記録日'],
 ['linkCount','明示リンク記録数'],['linkId','取り合い参照ID'],['targetKind','対象参照種別'],['targetId','対象参照ID'],['wallId','対象壁ID'],['targetOwner','対象所有(記録)'],
 ['targetEvidenceState','対象出典状態'],['targetLabel','対象資料名'],['targetRef','対象資料番号'],['targetDate','対象資料記録日'],
 ['linkEvidenceState','参照出典状態'],['linkLabel','参照資料名'],['linkRef','参照資料番号'],['linkDate','参照資料記録日'],
 ['state','参照状態'],['identity','記録照合一致'],['issues','未確認・不一致理由'],
 ['connection','接続状態'],['capacityEvaluation','容量評価'],['approval','承認判定'],['note','出力注記'],
] as const;
type Key=typeof columns[number][0];
type Cell=string|number|null;
type Row=Partial<Record<Key,Cell>>;
export const TENANT_SERVICE_REFERENCE_AUDIT_HEADERS=columns.map(c=>c[1]);
export const TENANT_SERVICE_REFERENCE_AUDIT_FILENAME='tenant-service-reference-audit.csv';
const SCOPE_NOTE='資料・IDの照合参考のみ。接続未設計・容量未評価・施工・法令・貸主承認未判定。一般還気は厨房排気の代替ではありません。';
const mm=(m:number):number=>Math.round(m*10000)/10;
const csvCell=(cell:Cell|undefined):string=>{
 if(cell===undefined||cell===null)return '';
 if(typeof cell==='number')return Number.isFinite(cell)?String(Object.is(cell,-0)?0:cell):'';
 // Text formula guard; numeric signed coordinates and source capacity are
 // numbers, not protected text. Preserve raw records in the unchanged JSON.
 const safe=/^(?:[\t\r\n]|[\s\uFEFF]*[=+\-@])/.test(cell)?`'${cell}`:cell;
 return /[",\r\n]/.test(safe)?`"${safe.replace(/"/g,'""')}"`:safe;
};
const sourceEvidence=(e:TenantEvidenceV1):Row=>({sourceEvidenceState:e.state,sourceLabel:e.state==='reference'?e.label:null,sourceRef:e.state==='reference'?e.documentRef??null:null,sourceDate:e.state==='reference'?e.recordedOn??null:null});
const targetEvidence=(e:TenantEvidenceV1):Row=>({targetEvidenceState:e.state,targetLabel:e.state==='reference'?e.label:null,targetRef:e.state==='reference'?e.documentRef??null:null,targetDate:e.state==='reference'?e.recordedOn??null:null});
const linkEvidence=(e:TenantEvidenceV1):Row=>({linkEvidenceState:e.state,linkLabel:e.state==='reference'?e.label:null,linkRef:e.state==='reference'?e.documentRef??null:null,linkDate:e.state==='reference'?e.recordedOn??null:null});
const target=(l:TenantServiceReferenceLinkV1)=>l.target.kind==='wall-location-reference'?{targetId:l.target.wallId,wallId:l.target.wallId}:l.target.kind==='opening-location-reference'?{targetId:l.target.openingId,wallId:l.target.hostWallId}:{targetId:l.target.mountId,wallId:null};
const hold=(issue:string)=>({ok:false as const,issue});
/** Export a detached audit of recorded facility handoffs and service references.
 * No connection, allocation, capacity calculation, recapture, write, placement
 * or approval. One source row per record and one link row per saved link;
 * current scope and out-of-scope records are distinguished rather than hidden.
 */
export function buildTenantServiceReferenceAuditCsv(scene:TenantServiceReferenceSceneV1,rawLinks:unknown){
 const active=scene.levels.filter(l=>l.id===scene.activeLevelId);
 if(!scene.projectId||active.length!==1||!Number.isFinite(active[0]!.elevation)||!Number.isFinite(active[0]!.height)||active[0]!.height<=0)return hold('invalid-inspection-level');
 const input={...(scene.airReturnHandoffs===undefined?{}:{tenantAirReturnHandoffReferencesV1:scene.airReturnHandoffs}),...(rawLinks===undefined?{}:{tenantServiceReferenceLinksV1:rawLinks})};
 const parsed=parseTenantServiceReferenceMetadataV1(input);
 if(!parsed.ok)return hold(parsed.issue);
 const links=parsed.metadata.tenantServiceReferenceLinksV1??[],air=parsed.metadata.tenantAirReturnHandoffReferencesV1??[];
 const ctx=scene.context===undefined?undefined:sanitizeTenantContextV1(scene.context,new Set(scene.levels.map(l=>l.id)));
 if(scene.context!==undefined&&!ctx)return hold('invalid-context');
 if(!ctx&&links.length===0&&air.length===0)return hold('standalone-no-reference');
 const inspected=inspectTenantServiceReferenceLinksV1(links,scene);
 if(!inspected.ok||inspected.rows.length!==links.length)return hold(inspected.ok?'canonical-row-mismatch':inspected.issue);
 if(inspected.rows.some((row,i)=>row.linkId!==links[i]!.id))return hold('canonical-row-mismatch');
 const rows:Row[]=[],common:Row={inspectionProject:scene.projectId,inspectionLevel:scene.activeLevelId,connection:'not-designed',capacityEvaluation:'not-assessed',approval:'not-assessed'};
 const current=(project:string,tenant:string,level:string)=>project===scene.projectId&&!!ctx&&ctx.id===tenant&&ctx.levelId===level&&scene.activeLevelId===level;
 const count=(tenant:string,level:string,kind:'utility-handoff'|'air-return-handoff',id:string,utilityKind?:string)=>links.filter(l=>l.projectId===scene.projectId&&l.tenantId===tenant&&l.levelId===level&&l.source.kind===kind&&l.source.handoffId===id&&(l.source.kind!=='utility-handoff'||l.source.utilityKind===utilityKind)).length;
 const location=(p:{x:number;y:number;flM:number}|null):Row=>p?{x:mm(p.x),y:mm(p.y),fl:mm(p.flM),locationState:'recorded'}:{locationState:'unknown'};
 const utilityIds=new Set(ctx?.utilityHandoffs.map(h=>h.id)??[]),airIds=new Set(air.map(a=>a.id));
 if(ctx)for(const h of ctx.utilityHandoffs){
  const inScope=current(scene.projectId,ctx.id,ctx.levelId),issues:string[]=['source-owner-not-in-schema'];
  if(!inScope)issues.push('out-of-scope');
  if(ctx.evidence.state==='unknown')issues.push('context-evidence-unknown');
  if(h.evidence.state==='unknown')issues.push('handoff-evidence-unknown');
  if(!h.location)issues.push('handoff-location-unknown');
  if(h.capacity===null)issues.push('handoff-capacity-unknown');
  if(airIds.has(h.id))issues.push('source-id-conflict');
  rows.push({...common,rowKind:'source',recordProject:scene.projectId,tenant:ctx.id,level:ctx.levelId,scope:inScope?'current':'out-of-scope',
   sourceKind:h.kind,sourceId:h.id,sourceName:h.name,...location(h.location),capacityValue:h.capacity?.value??null,capacityUnit:h.capacity?.unit??null,capacityState:h.capacity===null?'unknown':'recorded',
   sourceOwner:'unknown-not-in-source-schema',...sourceEvidence(h.evidence),linkCount:count(ctx.id,ctx.levelId,'utility-handoff',h.id,h.kind),
   state:!inScope?'source-out-of-scope':'source-unknown',issues:issues.join(' / '),note:SCOPE_NOTE+' 所有区分は引渡し資料にありません。資料容量は使用可否・必要量を示しません。'});
 }
 for(const h of air){
  const inScope=current(scene.projectId,h.tenantId,h.levelId),issues:string[]=['capacity-not-in-schema'];
  if(!inScope)issues.push('out-of-scope');
  if(inScope&&ctx?.evidence.state==='unknown')issues.push('context-evidence-unknown');
  if(h.evidence.state==='unknown')issues.push('handoff-evidence-unknown');
  if(!h.location)issues.push('handoff-location-unknown');
  if(h.owner==='unknown')issues.push('source-owner-unknown');
  if(utilityIds.has(h.id))issues.push('source-id-conflict');
  rows.push({...common,rowKind:'source',recordProject:scene.projectId,tenant:h.tenantId,level:h.levelId,scope:inScope?'current':'out-of-scope',
   sourceKind:'general-air-return',sourceId:h.id,...location(h.location),capacityState:'not-in-source-schema',sourceOwner:h.owner,...sourceEvidence(h.evidence),
   linkCount:count(h.tenantId,h.levelId,'air-return-handoff',h.id),state:!inScope?'source-out-of-scope':issues.length>1?'source-unknown':'source-recorded',
   issues:issues.join(' / '),note:SCOPE_NOTE+' 一般還気資料に容量項目はありません。'});
 }
 for(const [i,l] of links.entries()){
  const row=inspected.rows[i]!,inScope=current(l.projectId,l.tenantId,l.levelId);
  rows.push({...common,rowKind:'link',recordProject:l.projectId,tenant:l.tenantId,level:l.levelId,scope:inScope?'current':'out-of-scope',
   sourceKind:l.source.kind==='utility-handoff'?l.source.utilityKind:'general-air-return',sourceId:l.source.handoffId,locationState:'source-row-only',capacityState:'source-row-only',
   sourceOwner:l.source.kind==='utility-handoff'?l.source.owner:'source-row-only',linkId:l.id,targetKind:l.target.kind,...target(l),targetOwner:l.target.owner,...targetEvidence(l.target.evidence),...linkEvidence(l.evidence),
   state:row.state,identity:row.identityMatch?'true':'false',issues:row.issues.join(' / '),connection:row.connection,capacityEvaluation:row.capacity,approval:row.approval,
   note:SCOPE_NOTE+' 位置・資料容量は引渡し資料行を参照。記録値であり接続先ではありません。'});
 }
 const sourceCount=rows.filter(r=>r.rowKind==='source').length,linkCount=links.length;
 if(!rows.length)rows.push({...common,rowKind:'summary',recordProject:scene.projectId,tenant:ctx?.id??null,level:ctx?.levelId??null,scope:ctx&&current(scene.projectId,ctx.id,ctx.levelId)?'current':'out-of-scope',state:'no-registered-references',note:SCOPE_NOTE+' 未登録であり設備が存在しないことを示しません。'});
 const csv='\uFEFF'+[TENANT_SERVICE_REFERENCE_AUDIT_HEADERS.map(csvCell).join(','),...rows.map(row=>columns.map(([key])=>csvCell(row[key])).join(','))].join('\r\n');
 return {ok:true as const,csv,filename:TENANT_SERVICE_REFERENCE_AUDIT_FILENAME,sourceCount,linkCount,rowCount:rows.length};
}
