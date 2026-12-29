import {useMemo} from 'react';
import type {FloorplanDocument,UtilityKind} from '../types';
import {inspectTenantHandoffCoverageV1,type TenantHandoffCoverageKeyV1,type TenantHandoffCoverageStateV1} from '../lib/tenantHandoffCoverageV1';
const label:Record<TenantHandoffCoverageKeyV1,string>={boundary:'賃貸境界・所有区分','shared-area':'共用エリア','landlord-fixed':'貸主固定物','height-limit':'高さ制約','front-entrance':'正面出入口（概念）','front-sign':'サイン（概念）',utility:'設備引渡し', 'air-return':'一般還気引渡し','service-link':'設備参照ID照合'};
const stateLabel:Record<TenantHandoffCoverageStateV1,string>={'reference-recorded':'参考記録あり','not-recorded':'未記録・要否未判定','review-fields':'未確認項目あり',hold:'照合保留'};
const utilities:Record<UtilityKind,string>={power:'電気',water:'給水',drain:'排水',gas:'ガス',exhaust:'排気',refrigerant:'冷媒',data:'通信'};
const fields:Record<string,string>={'source-unknown':'出典未確認','primary-front-not-recorded':'指定正面未記録','owner-unknown':'所有未確認','role-unknown':'役割未確認','fl-range-unknown':'上下FL未確認','upper-fl-unknown':'上限FL未確認','frontage-height-unknown':'正面高さ未確認','element-kind-unknown':'要素種別未確認','location-unknown':'位置未確認','capacity-unknown':'容量未確認','reference-review-required':'参照要確認','source-owner-unknown':'引渡し所有未確認','target-owner-unknown':'対象所有未確認','handoff-location-unknown':'引渡し位置未確認','handoff-evidence-unknown':'引渡し出典未確認','fingerprint-mismatch':'記録と現状不一致','uncaptured':'照合未記録'};
/** Future check-tab-only reference coverage disclosure. No commands, no geometry writes. */
export function TenantHandoffCoveragePanelV1({document,activeLevelId}:{document:Pick<FloorplanDocument,'project'|'levels'|'walls'|'openings'|'ceilings'>;activeLevelId:string}){
 const readout=useMemo(()=>inspectTenantHandoffCoverageV1(document,activeLevelId),[document,activeLevelId]);if(readout.state==='not-applicable')return null;
 if(readout.state==='hold')return <p data-role="tenant-handoff-coverage-hold" role="status">施設協議参照：照合保留（参照データ／階情報を確認）。未検査であり、承認・安全性は未判定です。</p>;
 return <details className="panel-disclosure" data-role="tenant-handoff-coverage" aria-label="施設協議資料の記録状況"><summary style={{minHeight:44}}><span>施設協議資料（参考）</span><span className="disclosure-summary-value">要確認 {readout.reviewGroupCount}区分</span></summary>
  <p className="tap-audit-notice">記録状況のみ。貸主承認・要否・実有効幅・接続・容量・施工は未判定です。</p>
  <ul className="tenant-handoff-coverage-rows">{readout.rows.map(r=><li key={r.key} data-coverage-key={r.key} data-coverage-state={r.state}><strong>{label[r.key]}</strong><small> ／ {stateLabel[r.state]}{r.recordIds.length?` ${r.recordIds.length}件`:''}</small>
    {(r.review.length>0||r.holdReason||r.missingKinds?.length)&&<details><summary style={{minHeight:44}}>未確認の内訳</summary>
     {r.review.map(x=><p key={x.id} data-reference-id={x.id}>ID {x.id} ／ {x.fields.map(f=>fields[f]??'参照要確認').join('、')}</p>)}
     {r.holdReason&&<p>現在の原本との照合保留（詳細は既存の参照パネル）。{r.recordIds.length>0&&<> ID {r.recordIds.join('、')}</>}</p>}
     {!!r.missingKinds?.length&&<p>未記録の設備種別（要否未判定）：{r.missingKinds.map(k=>utilities[k]).join('、')}</p>}
    </details>}
   </li>)}</ul>
  <p className="tap-audit-muted">未記録＝設備・部材がないという意味ではありません。一般還気は厨房排気に読み替えません。詳細・更新は既存の施設／正面／設備参照パネルで行います。</p>
 </details>;
}
