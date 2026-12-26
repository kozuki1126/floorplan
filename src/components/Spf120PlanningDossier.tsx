import type { Spf120PlanningReadout } from '../lib/spf120PlanningReadout';

/** Optional manufacturer dossier. No authoring action, native asset or
 * geometry/fit extent, approval or project-specific ventilation calculation. */
export function Spf120PlanningDossier({readout:r}:{readout:Spf120PlanningReadout}){
 if(r.state==='hold')return <p data-role="spf120-planning-dossier" data-state="hold" role="status">現図との原本照合HOLD・資料表示を保留。</p>;
 const {body:b,sourceExample:s}=r,e=s.catalogueExampleMm;
 const dim=(x:readonly number[])=>x.join(' × ')+' mm';
 return <section data-role="spf120-planning-dossier" data-state={r.state} aria-label="SPF-120 資料参考（未配置）" style={{marginTop:6,overflowWrap:'anywhere'}}>
  <details data-role="spf120-source-details">
   <summary style={{boxSizing:'border-box',minHeight:44,padding:'10px 0',lineHeight:1.45,cursor:'pointer'}}>
    <strong>SPF-120 · {b.nominalMm.width} × {b.nominalMm.depth} × {b.nominalMm.height} mm</strong>
   </summary>
   <p>サンタ株式会社／W・D・H、未加工の本体参考。SUS430 t{b.sheetThicknessMm}、前幕{b.frontApronMm} mm。別姿勢 {b.alternateMm.width} × {b.alternateMm.depth} × {b.alternateMm.height} mm は独立原寸候補・外観HOLD／未登録。</p>
   <p data-role="spf120-source-mount-example"><strong>メーカー断面の図示例（現場値ではない）</strong><br/>
    天井 {e.ceiling}／前幕下 FL {e.frontUndersideFl}／後部下端 FL {e.rearLowestFlH850} mm（H850例）。フィルター変更時の別天井例 {e.conditionalChangedFilterCeiling} mm、資料記載の火源とフィルター間 {e.filterHeatSourceDistance} mm以上。実際の適用・離隔は未評価。</p>
   <p data-role="spf120-source-machine-example">資料中の加工開口例 {s.fieldMachiningChoicesMm.map(dim).join(' ／ ')}。現モデルの上板は未加工・閉状態。上部幕板 {s.upperApron}、フィルター・ダンパ・ダクトは別・未採用。</p>
   <p data-role="spf120-source-supply-example"><strong>別売給気カバー（資料のみ）</strong><br/>
    {s.optionalSupply.map(x=><span key={x.sku} style={{display:'block'}}>{x.sku}：{dim(x.sourceEnvelopeMm)}（資料L・D・t）／開口例 {dim(x.sourceOpeningMm)}</span>)}
    個別外観・取付・実風量未確認。GV-FR一般吸込とは別製品、代替・油煙排気の認定なし。</p>
   <p data-role="spf120-actual-unset"><strong>現図の位置・取付FL・固定先・開口・実風量・離隔：未確定。</strong> 施工・消防・法令・機能を判定しません。</p>
   <p style={{display:'flex',flexWrap:'wrap',gap:8,margin:'4px 0'}}>{[
    [s.sourceProduct,'メーカー製品'],[s.mountExample,'取付例PDF'],[s.modelTable,'寸法表PDF'],[s.optionsTable,'別売品PDF'],
   ].map(([url,label])=><a key={url} href={url} target="_blank" rel="noreferrer" style={{color:'var(--accent-strong)',display:'inline-flex',alignItems:'center',minHeight:44}}>{label}</a>)}</p>
   <small>資料2023.7。什器登録・配置・需要充足・費用への加算なし。</small>
  </details>
  <small data-role="spf120-placement-status" style={{color:'var(--warn)'}}>本体参考・未登録／取付・風量未確認</small>
 </section>;
}
