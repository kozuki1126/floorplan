import {useMemo} from 'react';
import type {FloorplanDocument} from '../types';
import {deriveDesignAuthorityStatus} from '../lib/designAuthorityStatus';
import './DesignAuthorityDisclosure.css';
/** Local native disclosure only; no design/export, score or placement mutation. */
export function DesignAuthorityDisclosure({document,activeLevelId,pending=false}:{document:FloorplanDocument;activeLevelId:string;pending?:boolean}){
 const r=useMemo(()=>deriveDesignAuthorityStatus(document,activeLevelId),[document,activeLevelId]);
 if(!document.zones.some(z=>z.levelId===activeLevelId)&&!document.fixtures.some(f=>f.levelId===activeLevelId)&&!document.project.planningReference&&!document.project.tenantContext)return null;
 if(pending||r.status==='unavailable')return <p className="design-authority-pending" role="status" data-role="design-authority-pending">{pending?'設計資料を照合中…':'設計資料・要確認'}</p>;
 const needs=r.needs,known=needs.state==='original-ledger'||needs.state==='edited-ledger';
 const needLabel=needs.state==='original-ledger'?`元未配置 ${needs.count}・P0 ${needs.p0}`:needs.state==='edited-ledger'?`元未配置 ${needs.count}・要照合・P0 ${needs.p0}`:needs.state==='other-level'?'要件は他階':needs.state==='source-unconfirmed'?'要件要確認':'要件台帳なし';
 const cgLabel=`CG参考候補 ${r.referenceCandidates}区画${r.unconfirmedBoundaries?`・不明 ${r.unconfirmedBoundaries}`:''}`;
 return <details className="design-authority-disclosure" data-role="design-authority-disclosure" aria-label="現在階の設計正本と参考資料">
  <summary className="design-authority-summary" aria-label={`現在階 ${r.levelName}、正本壁 ${r.walls}、開口 ${r.openings}、天井 ${r.ceilings}、${r.unassignedOpenings?`所属不明開口 ${r.unassignedOpenings} 全館、`:''}${cgLabel}、${needLabel}。描画・施工未確認。詳細`}
   onKeyDown={event=>{if(event.key==='Enter'||event.key===' '||event.code==='Space')event.stopPropagation();}}>
   <span className="design-authority-summary-lines">
    <span><strong>正本</strong> 壁{r.walls} · 開口{r.openings} · 天井{r.ceilings}{r.ceilings===0?'（なし）':''}{r.unassignedOpenings?` · 開口不明${r.unassignedOpenings}（全館）`:''}</span>
    <span data-role="design-authority-summary-reference">{cgLabel} · {needLabel}</span>
    <small>描画・施工未確認</small>
   </span>
  </summary>
  <div className="design-authority-details">
   <p>正本件数は保存記録。CG参考候補は通常3Dの生成条件で、実描画・通路・安全の確認ではありません。</p>
   {!!r.demolishedWalls&&<p>解体壁 {r.demolishedWalls}件（件数外）</p>}
   {!!r.unassignedOpenings&&<p role="status">所属不明の開口 {r.unassignedOpenings}件（全館・件数外）</p>}
   {r.ceilings===0&&<p>正本天井なし。天井不要・設置可を意味しません。</p>}
   {r.boundaries.length>0&&<ul aria-label="閉室の壁・開口参照" className="design-authority-list">{r.boundaries.map(row=><li key={row.id}>
    <strong>{row.name}</strong>
    <span>{row.state==='explicit-front-only'?'正面・明示正本／他辺はCG参考候補':row.state==='legacy-cg-reference-candidate'?'CG参考候補／開口の正本連携なし':'正本連携・要確認'}</span>
    <small>ゾーン W{row.widthMm} × D{row.depthMm} mm</small>
    {!!row.linkedOpeningIds.length&&<small>開口ID: {row.linkedOpeningIds.join(' / ')}</small>}
   </li>)}</ul>}
   {r.tenantDeclared&&<p>商業テナントの明示CG参照は別。施設・共用部は未確認。</p>}
   {known?<section aria-label="元の未配置予約"><strong>元未配置 {needs.count}件 · P0 {needs.p0}件</strong><p>{needs.state==='edited-ledger'?'編集済：元予約の要再照合。':'元予約の資料参照。'}充足・機器動作は未判定。</p>
    <ul className="design-authority-list">{needs.rows.map(g=><li key={g.key}><strong>{g.priority} {g.label}</strong><span>未配置参考 {g.rectMm?`W${g.rectMm[2]} × D${g.rectMm[3]} mm`:'位置・寸法未確定'}</span><small>{g.backlogIds.join(' / ')||'台帳IDなし'}</small></li>)}</ul>
   </section>:<p>{needs.state==='no-native-ledger'?'正本に要件台帳なし。未配置0件を意味しません。':needs.state==='other-level'?'元の要件台帳は別階にあります。現在階の不足は未確認。':'要件の元資料・階を確認してください。不足数は未確認。'}</p>}
  </div>
 </details>;
}
