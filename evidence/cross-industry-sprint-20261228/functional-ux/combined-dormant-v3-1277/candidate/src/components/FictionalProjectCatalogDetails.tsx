import type {FictionalProjectChoice} from '../lib/fictionalProjectCatalog';
/** Display only; the parent reuses ordinary JSON replacement confirmation. */
export function FictionalProjectCatalogDetails({choice}:{choice:FictionalProjectChoice}){
 const cg=choice.kind==='cg-reference-only';
 return <div className="fictional-catalog-summary" data-role="fictional-project-catalog-details" aria-label="選択中の架空店舗資料">
  <span className="fictional-catalog-badges"><strong>{cg?'CG資料のみ':choice.group==='variant'?'正本・検討案':'正本・設計例'}</strong><span>{choice.verification}</span></span>
  {!cg&&<span>{choice.footprintMm[0]} × {choice.footprintMm[1]} mm · 配置 {choice.fixtureCount}件 · {choice.tenant?'商業テナント':'独立店舗'}{choice.nativeLedgerCount===null?' · 要件台帳なし':' · 元未配置 '+choice.nativeLedgerCount+'件'}</span>}
  <span>{choice.purpose}</span>
  {cg&&<small>CG参照は正本へ読み込めません。</small>}
  <details className="fictional-catalog-source"><summary onKeyDown={event=>{if(event.key==='Enter'||event.key===' '||event.code==='Space')event.stopPropagation();}}>出典・検証範囲</summary>
   <p>{choice.proofScope}</p>
   {!cg?<><p>正本JSON: 壁{choice.wallCount} · 開口{choice.openingCount} · 天井{choice.ceilingCount} · 資産参照{choice.assetCount}</p><p>{choice.nativeLedgerCount===null?'要件台帳なしは未配置0件を意味しません。':'元未配置は充足・見積・自動配置を意味しません。'}</p><p><small>原本ID: {choice.projectId}<br/>SHA-256: <code>{choice.rawSHA}</code><br/>Git原本: <code>{choice.gitSHA}</code></small></p></>:<p><small>対応する正本: {choice.parentId}<br/>正本 SHA-256: <code>{choice.baseNativeSHA}</code></small></p>}
   {choice.proofSha&&<p><small>検証記録 SHA-256: <code>{choice.proofSha}</code></small></p>}
   <p>現行実画面・法令・施工・実測・設備動作は未認証。</p>
  </details>
 </div>;
}
