import type {ManufacturerReferenceBudget} from '../lib/manufacturerReferenceBudget';
import './ManufacturerReferenceBudgetSummary.css';

type SummaryCounts=Pick<ManufacturerReferenceBudget,'newFixtureRecordCount'|'pricedFixtureCount'|'unconfirmedPriceCount'|'conditionExcludedCount'|'duplicateExcludedCount'|'phaseExcludedCount'>;

/** Presentation only: supplied counts and formatted subtotal are never recomputed here. */
export function ManufacturerReferenceBudgetSummary({counts,subtotalLabel}: {counts:SummaryCounts;subtotalLabel:string}) {
  const zeroExclusions=counts.conditionExcludedCount===0&&counts.duplicateExcludedCount===0&&counts.phaseExcludedCount===0;
  const exclusionDetail=`参照条件外 ${counts.conditionExcludedCount}件 / 重複ID除外 ${counts.duplicateExcludedCount}件 / 既設・撤去除外 ${counts.phaseExcludedCount}件`;
  return <div className="manufacturer-reference-summary" data-role="manufacturer-reference-summary">
    <p className="manufacturer-reference-headline">資料小計：<strong data-role="manufacturer-reference-subtotal">{subtotalLabel}</strong></p>
    <div className="manufacturer-reference-counts" role="group" aria-label="参考価格の集計件数">
      <span data-role="manufacturer-reference-new-count">{`新設配置 ${counts.newFixtureRecordCount}件`}</span>
      <span data-role="manufacturer-reference-matched-count">{`価格資料一致 ${counts.pricedFixtureCount}台`}</span>
      <span data-role="manufacturer-reference-unknown-count">{`メーカー価格未確認 ${counts.unconfirmedPriceCount}件`}</span>
    </div>
    <p className="manufacturer-reference-exclusions" data-role="manufacturer-reference-exclusions">
      {zeroExclusions?<><span aria-hidden="true">除外なし（参照条件外・重複ID・既設／撤去）</span><span className="sr-only">{exclusionDetail}</span></>:exclusionDetail}
    </p>
  </div>;
}
