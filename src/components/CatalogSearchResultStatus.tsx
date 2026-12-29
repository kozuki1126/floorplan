/** Catalog search-only presentation. Reset never adds, moves or edits a fixture.
 * Keep the same recovery control in the same search row even when no result
 * exists; the parent owns filters and returns keyboard focus to search. */
type Props=Readonly<{resultCount:number;totalCount:number;activeFilters:boolean;readOnly:boolean;onReset:()=>void}>;
export function CatalogSearchResultStatus({resultCount,totalCount,activeFilters,readOnly,onReset}:Props){
 const mayNavigate=resultCount>0&&!readOnly;
 return <div className="asset-filter-meta" data-role="catalog-search-result-status">
  <span id="asset-result-count" className="asset-result-count" role="status" aria-live="polite" aria-atomic="true">{resultCount} / {totalCount}件</span>
  {(readOnly||mayNavigate||activeFilters)&&<span style={{display:'inline-flex',alignItems:'center',gap:6,minWidth:0}}>
   {readOnly?<span>閲覧専用</span>:mayNavigate?<kbd aria-label="下矢印キーで結果へ移動" title="下矢印キーで結果へ移動">↓</kbd>:null}
   {activeFilters&&<button type="button" className="asset-reset-filter" style={{minHeight:44,minWidth:44}} aria-label="検索・カテゴリ・3Dモデル絞り込みを解除" aria-controls="asset-preset-results" onKeyDown={e=>{if(e.key===' '||e.key==='Enter'||e.code==='Space')e.stopPropagation();}} onClick={onReset}>全解除</button>}
  </span>}
 </div>;
}
/** No duplicate reset at the bottom of a zero-result list. */
export function CatalogSearchEmptyState(){
 return <div className="asset-empty" role="status"><p className="empty">一致するプリセットがありません</p></div>;
}
