import {recoverySha} from './a3RecoveryCanonicalSource';
import {auditNominalOpeningProjectionV1,auditOpposingFrontBandsV1,OPERATIONAL_REFERENCE_SCOPE_V1,type OperationalReferenceSourceV1,type OperationalProjectionRequestV1,type OperationalFrontRequestV1,type OperationalProjectionResultV1,type OperationalFrontResultV1} from './operationalReferenceAuditV1';

/** Separate detached reference report, not an ordinary drawing, quantities, estimate,
 * validation issue, source mutation, movement, installation or approval. Caller must
 * supply current committed source + explicitly chosen requests at invocation, or null. */
export type OperationalReferenceExportInputV1={source:OperationalReferenceSourceV1|null;projectionRequest:OperationalProjectionRequestV1|null;frontRequest:OperationalFrontRequestV1|null};
export const OPERATIONAL_REFERENCE_EXPORT_PROFILE_V1='operational-reference-subset-json-sha256-v1' as const;
export const OPERATIONAL_REFERENCE_EXPORT_JSON_FILENAME_V1='operational-reference-audit.json';
export const OPERATIONAL_REFERENCE_EXPORT_CSV_FILENAME_V1='operational-reference-audit.csv';
export const OPERATIONAL_REFERENCE_EXPORT_NOTE_V1='配置時点の閉矩形・指定名目開口投影・登録前面参考帯のみ。0㎡は安全・通行可・実作業可を意味しません。固定・移動・開閉・施工・法令・承認・実運用は未評価。';
const UNKNOWN='未確認',NA='対象外',MAX_BYTES=2*1024*1024;
const sourceKeys=['app','version','project','levels','verticalConnections','walls','openings','fixtures','fixtureTypes','assets','updatedAt'] as const;
const projectionKeys=['levelId','openingId','toward','depthMm','basis'] as const;
const frontRefKeys=['fixtureId','presetId','revision','basis'] as const;
/** Canonical JSON semantics for native data only: sorted object keys, ordered arrays,
 * omitted undefined object properties, finite numbers, no holes/getters/cycles. */
function canonical(v:unknown,ancestors=new Set<object>()):unknown{
 if(v===null||typeof v==='string'||typeof v==='boolean')return v;
 if(typeof v==='number'){if(!Number.isFinite(v))throw Error('nonfinite');return Object.is(v,-0)?0:v;}
 if(typeof v!=='object'||ancestors.has(v))throw Error('not native JSON');
 ancestors.add(v);
 try{
  const array=Array.isArray(v),proto=Object.getPrototypeOf(v),keys=Reflect.ownKeys(v);
  if((array&&proto!==Array.prototype)||(!array&&proto!==Object.prototype&&proto!==null)||keys.some(k=>typeof k!=='string'||k==='__proto__'))throw Error('nonplain');
  if(array){if(keys.length!==v.length+1||keys.some((k,i)=>i<v.length?k!==String(i):k!=='length'))throw Error('array shape');const out:unknown[]=[];for(let i=0;i<v.length;i++){const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d||!('value'in d)||!d.enumerable)throw Error('array property');out.push(canonical(d.value,ancestors));}return out;}
  const out:Record<string,unknown>=Object.create(null);
  for(const k of (keys as string[]).sort()){const d=Object.getOwnPropertyDescriptor(v,k);if(!d||!('value'in d)||!d.enumerable)throw Error('object property');if(d.value!==undefined)out[k]=canonical(d.value,ancestors);}
  return out;
 }finally{ancestors.delete(v);}
}
function pick(v:unknown,keys:readonly string[]):Record<string,unknown>{
 if(!v||typeof v!=='object'||Array.isArray(v))throw Error('missing input');
 const out:Record<string,unknown>=Object.create(null);for(const k of keys){const d=Object.getOwnPropertyDescriptor(v,k);if(!d||!('value'in d)||!d.enumerable||d.value===undefined)throw Error('missing input field');out[k]=d.value;}return out;
}
function capture<T>(v:unknown):{value:T;text:string}{const text=JSON.stringify(canonical(v));if(new TextEncoder().encode(text).byteLength>MAX_BYTES)throw Error('source cap');return {text,value:JSON.parse(text) as T};}
type Captured<T>={state:'selected';value:T}|{state:'not-selected'}|{state:'unconfirmed'};
function captureRequest<T>(v:T|null,select:(v:T)=>unknown):Captured<T>{if(v===null)return{state:'not-selected'};try{return{state:'selected',value:capture<T>(select(v)).value};}catch{return{state:'unconfirmed'};}}
const selectFront=(v:OperationalFrontRequestV1)=>{const f=pick(v,['levelId','first','second']);return{levelId:f.levelId,first:pick(f.first,frontRefKeys),second:pick(f.second,frontRefKeys)};};
type SourceLink={state:'captured';profile:typeof OPERATIONAL_REFERENCE_EXPORT_PROFILE_V1;sha256:string;projectId:string;updatedAt:string}|{state:'unconfirmed';profile:typeof OPERATIONAL_REFERENCE_EXPORT_PROFILE_V1;reason:'source-unavailable'|'source-not-json'|'source-fingerprint-unavailable'};
type Result=OperationalProjectionResultV1|OperationalFrontResultV1;
type Detached<T> = T extends {snapshot:infer S}?Omit<T,'snapshot'>&{snapshot:Omit<S,'referenceGeometryKey'>&{referenceGeometrySha256:string}}:T extends {snapshot?:infer S}?Omit<T,'snapshot'>&{snapshot?:Omit<NonNullable<S>,'referenceGeometryKey'>&{referenceGeometrySha256:string}}:T;
type Assessment<T,R>={request:Captured<T>;status:'not-selected'|'not-calculated';reason:'not-selected'|'request-unconfirmed'|'source-unconfirmed'|'calculation-unavailable'}|{request:Extract<Captured<T>,{state:'selected'}>;status:'reference-result';result:Detached<R>};
async function assess<T,R extends Result>(source:OperationalReferenceSourceV1|null,request:Captured<T>,run:(s:OperationalReferenceSourceV1,r:T)=>R):Promise<Assessment<T,R>>{
 if(request.state==='not-selected')return{request,status:'not-selected',reason:'not-selected'};
 if(request.state==='unconfirmed')return{request,status:'not-calculated',reason:'request-unconfirmed'};
 if(!source)return{request,status:'not-calculated',reason:'source-unconfirmed'};
 try{const result=run(source,request.value);if(result.snapshot){const {referenceGeometryKey,...rest}=result.snapshot;return{request,status:'reference-result',result:{...result,snapshot:{...rest,referenceGeometrySha256:await recoverySha(referenceGeometryKey)}} as Detached<R>};}return{request,status:'reference-result',result:result as Detached<R>};}catch{return{request,status:'not-calculated',reason:'calculation-unavailable'};}
}
type ProjectionAssessment=Assessment<OperationalProjectionRequestV1,OperationalProjectionResultV1>;
type FrontAssessment=Assessment<OperationalFrontRequestV1,OperationalFrontResultV1>;
export type OperationalReferenceExportReportV1={schemaVersion:1;kind:'operational-reference-audit';scope:typeof OPERATIONAL_REFERENCE_SCOPE_V1;source:SourceLink;units:{length:'mm';area:'m2';exactArea:'mm2'};actualOperation:'not-assessed';installation:'not-assessed';legal:'not-assessed';approval:'not-assessed';note:string;projection:ProjectionAssessment;front:FrontAssessment};
const headers=['参照種別','原本SHA256','原本状態','プロジェクトID','原本更新日時','階ID','状態コード','開口ID','壁ID','什器ID','対向什器ID','項目','値','単位','理由','範囲・未評価注記'] as const;
type Cell={kind:'text'|'number';value:string};
const text=(v:unknown):Cell=>({kind:'text',value:typeof v==='string'&&v.length?v:UNKNOWN});
const num=(v:unknown):Cell=>{const s=typeof v==='number'&&Number.isFinite(v)?String(Object.is(v,-0)?0:v):typeof v==='string'?v:'';return /^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s)?{kind:'number',value:s}:text(UNKNOWN);};
/** Protect untrusted source text from spreadsheet formula execution, including
 * leading control/whitespace/BOM. Exact numeric strings are emitted as numerics,
 * never parsed back through Number; original text stays exact in the JSON report. */
function csvCell(c:Cell):string{
 const value=c.kind==='number'?c.value:/^(?:[\u0000-\u0020]|[\s\uFEFF\u0000-\u001f]*[=+\-@])/.test(c.value)?`'${c.value}`:c.value;
 return /[",\r\n]/.test(value)?`"${value.replace(/"/g,'""')}"`:value;
}
type RowContext={section:string;level?:string;status:string;opening?:string;wall?:string;fixture?:string;opposite?:string};
function buildCsv(report:OperationalReferenceExportReportV1){
 const rows:Cell[][]=[];const src=report.source;const common=[text(src.state==='captured'?src.sha256:UNKNOWN),text(src.state),text(src.state==='captured'?src.projectId:UNKNOWN),text(src.state==='captured'?src.updatedAt:UNKNOWN)];
 const row=(c:RowContext,item:string,value:Cell,unit=NA,reason=NA)=>rows.push([text(c.section),...common,text(c.level??UNKNOWN),text(c.status),text(c.opening??NA),text(c.wall??NA),text(c.fixture??NA),text(c.opposite??NA),text(item),value,text(unit),text(reason),text(report.note)]);
 const t=(c:RowContext,item:string,v:unknown,reason=NA)=>row(c,item,text(v),NA,reason);const n=(c:RowContext,item:string,v:unknown,unit:string,reason=NA)=>row(c,item,num(v),unit,reason);
 t({section:'原本',status:src.state},'原本指紋プロファイル',src.profile,src.state==='captured'?NA:src.reason);
 const pa=report.projection,pr=pa.request.state==='selected'?pa.request.value:undefined;const rr=pa.status==='reference-result'?pa.result:undefined;
 const pc:RowContext={section:'入口投影',level:pr?.levelId,status:rr?.status??pa.status,opening:pr?.openingId,wall:rr&&rr.status!=='not-assessed'?rr.opening.hostWallId:UNKNOWN};
 if(pr){t(pc,'指定方向',pr.toward);t(pc,'指定基準',pr.basis);n(pc,'指定投影奥行',pr.depthMm,'mm');}
 if(!rr||rr.status==='not-assessed')t(pc,'参照計算結果',UNKNOWN,rr?.reason??(pa.status!=='reference-result'?pa.reason:UNKNOWN));
 else{
  t(pc,'参照形状SHA256',rr.snapshot.referenceGeometrySha256);n(pc,'既知矩形重複面積（和集合）',rr.knownIntersectionUnion.exactM2,'㎡');n(pc,'個別既知重複面積合計',rr.knownIntersectionSum.exactM2,'㎡');n(pc,'開口呼称幅',rr.opening.nominalWidthMm,'mm');n(pc,'開口高さ',rr.opening.heightMm,'mm');n(pc,'開口下端FL',rr.opening.sillFlMm,'mm');
  n(pc,'既知矩形対象数',rr.evaluatedFixtureIds.length,'件');n(pc,'未確認什器数',rr.unknownFixtures.length,'件');n(pc,'撤去指定除外数',rr.excludedDemolitionFixtureIds.length,'件');
  for(const k of ['minX','minY','maxX','maxY'] as const)n(pc,'投影矩形 '+k,rr.projectionMm[k],'mm');
  const hits=new Map(rr.hits.map(h=>[h.fixtureId,h.area.exactM2]));for(const id of rr.evaluatedFixtureIds)n({...pc,status:'known-closed-rectangle',fixture:id},'個別既知矩形重複面積',hits.get(id)??'0','㎡');
  for(const u of rr.unknownFixtures)row({...pc,status:'unknown-fixture',fixture:u.fixtureId},'個別矩形重複面積',text(UNKNOWN),'㎡',u.reason);
  for(const id of rr.excludedDemolitionFixtureIds)row({...pc,status:'excluded-demolition',fixture:id},'個別矩形重複面積',text(NA),'㎡','demolition-excluded');
 }
 const fa=report.front,fr=fa.request.state==='selected'?fa.request.value:undefined;const f=fa.status==='reference-result'?fa.result:undefined;
 const fc:RowContext={section:'対向什器',level:fr?.levelId,status:f?.status??fa.status,fixture:fr?.first.fixtureId,opposite:fr?.second.fixtureId};
 if(fr)for(const [i,x]of [fr.first,fr.second].entries()){const c={...fc,fixture:x.fixtureId,opposite:i===0?fr.second.fixtureId:fr.first.fixtureId};t(c,'指定プリセットID',x.presetId);t(c,'指定リビジョン',x.revision);t(c,'指定前面基準',x.basis);}
 if(!f||f.status==='not-assessed')t(fc,'参照計算結果',UNKNOWN,f?.reason??(fa.status!=='reference-result'?fa.reason:UNKNOWN));
 else{
  t(fc,'参照形状SHA256',f.snapshot.referenceGeometrySha256);n(fc,'前面帯重複面積',f.simultaneousReferenceOverlap.exactM2,'㎡');n(fc,'閉矩形間隔',f.facingGapMm,'mm');
  for(const [i,x]of [f.first,f.second].entries()){const c={...fc,fixture:x.fixtureId,opposite:i===0?f.second.fixtureId:f.first.fixtureId};t(c,'登録什器種別ID',x.fixtureTypeId);t(c,'登録アセットID',x.assetId);t(c,'参照前面方向',x.frontDirection);n(c,'前面参照帯',x.declaredFrontClearanceMm,'mm');n(c,'側面参考寸法',x.declaredSideClearanceMm,'mm');n(c,'前面帯と相手閉矩形の重複面積',(i===0?f.firstBandAgainstSecondClosed:f.secondBandAgainstFirstClosed).exactM2,'㎡');for(const k of ['minX','minY','maxX','maxY']as const)n(c,'前面参照帯 '+k,x.bandMm[k],'mm');}
 }
 return '\uFEFF'+[headers.map(x=>csvCell(text(x))).join(','),...rows.map(r=>r.map(csvCell).join(','))].join('\r\n')+'\r\n';
}
/** Snapshot every input synchronously before first await; no stale cached result.
 * Fingerprint is this explicit source subset, not a complete project hash or auth token.
 * If fingerprint capture fails, report unconfirmed and no numeric assessment. */
export async function buildOperationalReferenceAuditExportV1(input:OperationalReferenceExportInputV1){
 const projectionRequest=captureRequest(input.projectionRequest,v=>pick(v,projectionKeys));const frontRequest=captureRequest(input.frontRequest,selectFront);
 let captured:{value:OperationalReferenceSourceV1;text:string}|null=null;let source:SourceLink={state:'unconfirmed',profile:OPERATIONAL_REFERENCE_EXPORT_PROFILE_V1,reason:input.source===null?'source-unavailable':'source-not-json'};
 try{if(input.source!==null)captured=capture<OperationalReferenceSourceV1>(pick(input.source,sourceKeys));}catch{/* explicit unconfirmed only */}
 let assessed:OperationalReferenceSourceV1|null=null;
 if(captured){try{const sha256=await recoverySha(captured.text);if(typeof captured.value.project?.id!=='string'||!captured.value.project.id||typeof captured.value.updatedAt!=='string'||!captured.value.updatedAt)throw Error('identity missing');source={state:'captured',profile:OPERATIONAL_REFERENCE_EXPORT_PROFILE_V1,sha256,projectId:captured.value.project.id,updatedAt:captured.value.updatedAt};assessed=captured.value;}catch{source={state:'unconfirmed',profile:OPERATIONAL_REFERENCE_EXPORT_PROFILE_V1,reason:'source-fingerprint-unavailable'};}}
 const projection=await assess(assessed,projectionRequest,auditNominalOpeningProjectionV1),front=await assess(assessed,frontRequest,auditOpposingFrontBandsV1);
 const report:OperationalReferenceExportReportV1={schemaVersion:1,kind:'operational-reference-audit',scope:OPERATIONAL_REFERENCE_SCOPE_V1,source,units:{length:'mm',area:'m2',exactArea:'mm2'},actualOperation:'not-assessed',installation:'not-assessed',legal:'not-assessed',approval:'not-assessed',note:OPERATIONAL_REFERENCE_EXPORT_NOTE_V1,projection,front};
 return{report,json:JSON.stringify(report,null,2)+'\n',csv:buildCsv(report),jsonFilename:OPERATIONAL_REFERENCE_EXPORT_JSON_FILENAME_V1,csvFilename:OPERATIONAL_REFERENCE_EXPORT_CSV_FILENAME_V1};
}
