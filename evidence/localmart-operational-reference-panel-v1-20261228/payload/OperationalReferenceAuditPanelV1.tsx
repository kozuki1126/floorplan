import {useId,type CSSProperties,type ReactNode} from 'react';
import {auditNominalOpeningProjectionV1,auditOpposingFrontBandsV1,type OperationalReferenceSourceV1,type OperationalProjectionRequestV1,type OperationalFrontRequestV1,type OperationalProjectionResultV1,type ReferenceAreaV1,type ReferenceRectMmV1} from '../lib/operationalReferenceAuditV1';

/** Read-only reference surface only. A future parent must supply the current committed
 * native source and explicitly selected request(s), or null. No default request,
 * stale cached result, selection/geometry mutation, severity or history integration. */
export interface OperationalReferenceAuditPanelPropsV1 {
  source:OperationalReferenceSourceV1|null;
  projectionRequest:OperationalProjectionRequestV1|null;
  frontRequest:OperationalFrontRequestV1|null;
}
type NotAssessed=Extract<OperationalProjectionResultV1,{status:'not-assessed'}>;
type Reason=NotAssessed['reason'];
const reasonLabel:Record<Reason,string>={
 'invalid-native-source':'原本形式未確認','unsupported-footprint':'平面形状は対象外','unknown-level':'階未確認','ambiguous-id':'識別子が重複',
 'unknown-opening':'開口未確認','unsupported-opening':'開口形式は対象外','raw-opening-clamped':'開口補正が必要','unsupported-projection':'投影基準は対象外','projection-outside-footprint':'投影が平面外',
 'unknown-fixture':'什器未確認','unsupported-fixture-envelope':'什器矩形は対象外','unsupported-orientation':'角度は対象外','unknown-front-basis':'前面基準未確認',
 'unknown-fixture-type':'什器種別未確認','type-dimension-mismatch':'種別寸法が不一致','unknown-clearance':'参照帯寸法未確認','native-reference-mismatch':'登録参照が不一致','not-opposing-faces':'対向する前面ではない',
};
const reasonState=(reason:Reason)=>reason==='invalid-native-source'?'未算定':reason.startsWith('unsupported-')||reason==='raw-opening-clamped'||reason==='projection-outside-footprint'||reason==='not-opposing-faces'?'対象外':'不明';
const compact:CSSProperties={display:'grid',gap:6,minWidth:0,maxWidth:'100%',overflowWrap:'anywhere'};
const header:CSSProperties={display:'flex',alignItems:'baseline',justifyContent:'space-between',gap:6,flexWrap:'wrap',minWidth:0};
const row:CSSProperties={display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:6,margin:0,minWidth:0};
const cell:CSSProperties={display:'grid',gap:2,minWidth:0,margin:0};
const badge:CSSProperties={border:'1px solid currentColor',borderRadius:4,padding:'1px 5px',fontSize:11,whiteSpace:'normal',maxWidth:'100%'};
const detailSummary:CSSProperties={minHeight:44,minWidth:44,boxSizing:'border-box',alignContent:'center',overflowWrap:'anywhere',cursor:'pointer'};
const areaText=(a:ReferenceAreaV1)=>`${a.exactM2}㎡`;
const mmText=(n:number)=>`${n} mm`;
const rectText=(r:ReferenceRectMmV1)=>`X ${r.minX}〜${r.maxX} / Y ${r.minY}〜${r.maxY} mm`;
function Metric({label,value,role}:{label:string;value:string;role:string}){
 return <div style={cell}><dt className="hint" style={{margin:0}}>{label}</dt><dd data-role={role} style={{margin:0,fontVariantNumeric:'tabular-nums',fontWeight:600,overflowWrap:'anywhere'}}>{value}</dd></div>;
}
function Card({title,role,state,detail,scopeId,children}:{title:string;role:string;state:string;detail:string;scopeId:string;children?:ReactNode}){
 return <section data-role={role} data-state={state} aria-label={title} aria-describedby={`${scopeId} ${scopeId}-limits`} style={{...compact,border:'1px solid var(--border)',borderRadius:6,padding:8}}>
  <div style={header}><strong>{title}</strong><span role="status" style={badge}>{detail}</span></div>{children}
 </section>;
}
function EmptyCard({title,role,state,detail,scopeId,reason,note}:{title:string;role:string;state:string;detail:string;scopeId:string;reason?:Reason;note?:string}){
 return <Card title={title} role={role} state={state} detail={detail} scopeId={scopeId}>{reason&&<small className="hint" data-reason={reason}>{reasonLabel[reason]}</small>}{note&&<small className="hint">{note}</small>}</Card>;
}
function resolve<T,R>(source:OperationalReferenceSourceV1|null,request:T|null,run:(s:OperationalReferenceSourceV1,r:T)=>R){
 if(request===null)return {kind:'unselected'} as const;
 if(source===null)return {kind:'source-unavailable'} as const;
 try{return {kind:'result',value:run(source,request),source} as const;}catch{return {kind:'calculation-unavailable'} as const;}
}
const labelFor=(source:OperationalReferenceSourceV1,id:string)=>source.fixtures.find(f=>f.id===id)?.name||id;
function ProjectionCard({source,request,scopeId}:{source:OperationalReferenceSourceV1|null;request:OperationalProjectionRequestV1|null;scopeId:string}){
 const title='入口投影',role='operational-reference-projection';
 const result=resolve(source,request,auditNominalOpeningProjectionV1);
 if(result.kind!=='result')return <EmptyCard title={title} role={role} state={result.kind} detail={result.kind==='unselected'?'未選択':'未算定'} scopeId={scopeId} note={result.kind==='source-unavailable'?'原本未確認':result.kind==='calculation-unavailable'?'参照計算不可':undefined}/>;
 const r=result.value;
 if(r.status==='not-assessed')return <EmptyCard title={title} role={role} state={r.status} detail={reasonState(r.reason)} scopeId={scopeId} reason={r.reason}/>;
 const partial=r.status==='partial-reference';
 return <Card title={title} role={role} state={r.status} detail={partial?'部分参照':'参照計算'} scopeId={scopeId}>
  <dl style={row}><Metric label={partial?'重複面積（既知分）':'矩形重複面積'} value={areaText(r.knownIntersectionUnion)} role="projection-known-union"/><Metric label="開口呼称幅" value={mmText(r.opening.nominalWidthMm)} role="projection-nominal-width"/></dl>
  <small className="hint" data-role="projection-coverage">矩形対象 {r.evaluatedFixtureIds.length}件{partial?` ／ 未確認 ${r.unknownFixtures.length}件`:''}</small>
  <details><summary style={detailSummary} aria-label="入口投影の基準・内訳">基準・内訳</summary><div style={compact}>
   <small>名目開口の壁面から指定方向へ投影。配置時点の床置き閉矩形のみ。</small>
   <dl style={row}><Metric label="投影奥行" value={mmText(r.opening.depthMm)} role="projection-depth"/><Metric label="開口高さ" value={mmText(r.opening.heightMm)} role="projection-height"/><Metric label="下端FL" value={mmText(r.opening.sillFlMm)} role="projection-sill"/><Metric label="個別重複の合計" value={areaText(r.knownIntersectionSum)} role="projection-known-sum"/></dl>
   <small>方向：{r.opening.toward==='positive-normal'?'壁の正法線':'壁の負法線'} ／ {rectText(r.projectionMm)}</small>
   <small>開口ID：{r.opening.id} ／ 壁ID：{r.opening.hostWallId} ／ 階：{r.snapshot.levelId}</small>
   {r.hits.length>0&&<ul aria-label="既知矩形重複の内訳" style={{margin:0,paddingInlineStart:16}}>{r.hits.map(h=><li key={h.fixtureId}>{labelFor(result.source,h.fixtureId)}：{areaText(h.area)}<small style={{display:'block'}}>ID：{h.fixtureId}</small></li>)}</ul>}
   {r.unknownFixtures.length>0&&<ul aria-label="未確認什器" style={{margin:0,paddingInlineStart:16}}>{r.unknownFixtures.map(f=><li key={f.fixtureId}>{labelFor(result.source,f.fixtureId)}：{reasonLabel[f.reason]}<small style={{display:'block'}}>ID：{f.fixtureId}</small></li>)}</ul>}
   {r.excludedDemolitionFixtureIds.length>0&&<small>撤去指定を除外：{r.excludedDemolitionFixtureIds.map(id=>`${labelFor(result.source,id)}（${id}）`).join('、')}</small>}
   <small>重複面積は和集合。個別合計とは別。固定・移動、出入口の開閉、通行や搬入は未評価。</small>
  </div></details>
 </Card>;
}
function FrontCard({source,request,scopeId}:{source:OperationalReferenceSourceV1|null;request:OperationalFrontRequestV1|null;scopeId:string}){
 const title='対向什器',role='operational-reference-front';const result=resolve(source,request,auditOpposingFrontBandsV1);
 if(result.kind!=='result')return <EmptyCard title={title} role={role} state={result.kind} detail={result.kind==='unselected'?'未選択':'未算定'} scopeId={scopeId} note={result.kind==='source-unavailable'?'原本未確認':result.kind==='calculation-unavailable'?'参照計算不可':undefined}/>;
 const r=result.value;
 if(r.status==='not-assessed')return <EmptyCard title={title} role={role} state={r.status} detail={reasonState(r.reason)} scopeId={scopeId} reason={r.reason}/>;
 return <Card title={title} role={role} state={r.status} detail="参照のみ" scopeId={scopeId}>
  <dl style={row}><Metric label="前面帯重複面積" value={areaText(r.simultaneousReferenceOverlap)} role="front-overlap"/><Metric label="閉矩形間隔" value={mmText(r.facingGapMm)} role="front-gap"/></dl>
  <small className="hint">前面参照帯 {r.first.declaredFrontClearanceMm} / {r.second.declaredFrontClearanceMm} mm</small>
  <details><summary style={detailSummary} aria-label="対向什器の基準・内訳">基準・内訳</summary><div style={compact}>
   <small>登録平面の−Yを指定前面基準にした閉矩形。種別の参考寸法であり、実機の前面・操作限界ではありません。</small>
   {[r.first,r.second].map((f,i)=><div key={f.fixtureId} style={compact}><strong>{i+1}. {labelFor(result.source,f.fixtureId)}</strong><small>ID：{f.fixtureId} ／ 方向：{f.frontDirection} ／ 型式ID：{f.fixtureTypeId}</small><dl style={row}><Metric label="前面参照帯" value={mmText(f.declaredFrontClearanceMm)} role={`front-${i+1}-depth`}/><Metric label="側面参考寸法" value={mmText(f.declaredSideClearanceMm)} role={`front-${i+1}-side`}/></dl><small>{rectText(f.bandMm)}</small></div>)}
   <dl style={row}><Metric label="1帯と2閉矩形" value={areaText(r.firstBandAgainstSecondClosed)} role="front-first-vs-second"/><Metric label="2帯と1閉矩形" value={areaText(r.secondBandAgainstFirstClosed)} role="front-second-vs-first"/></dl>
   <small>階：{r.snapshot.levelId}。重複が0㎡でも実作業・開閉・通行・同時利用の判定ではありません。</small>
  </div></details>
 </Card>;
}
export function OperationalReferenceAuditPanelV1({source,projectionRequest,frontRequest}:OperationalReferenceAuditPanelPropsV1){
 const scopeId=useId();
 return <section data-role="operational-reference-audit-v1" aria-label="運用参考" style={compact}>
  <div style={header}><strong>運用参考</strong><span id={scopeId} style={badge}>実運用未評価</span></div>
  <small id={`${scopeId}-limits`} className="hint">配置矩形・登録参考帯のみ。0㎡も通行・施工の判定ではありません。</small>
  <ProjectionCard source={source} request={projectionRequest} scopeId={scopeId}/><FrontCard source={source} request={frontRequest} scopeId={scopeId}/>
 </section>;
}
