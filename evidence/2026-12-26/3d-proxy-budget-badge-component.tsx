/** Render-only wording change for the existing lightweight built-in budget status.
 * The caller's exact nonzero count and admission condition remain the renderer's responsibility. */
export function ThreeFastBuiltinBudgetStatus({skipped}:{skipped:number}){
 return <span className="model-asset-badge" role="status" aria-live="polite" aria-atomic="true" data-fast-builtin-budget-notice="true" title="軽量表示の合計資源予算を超えたため、モデルの代わりに登録寸法のプロキシを表示しています">
  <span aria-hidden="true">予算超過：実寸プロキシ{skipped}件</span><span className="sr-only">軽量表示予算により{skipped}件を実寸プロキシ表示</span>
 </span>;
}
