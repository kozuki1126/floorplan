import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {ThreeFastBuiltinBudgetStatus} from './ThreeFastBuiltinBudgetStatus';

describe('3D lightweight built-in budget status copy',()=>{
 it('keeps status, live attributes, existing telemetry/title, visible reason/count/proxy and single spoken full text',()=>{
  const html=renderToStaticMarkup(<ThreeFastBuiltinBudgetStatus skipped={6}/>);
  expect(html).toContain('class="model-asset-badge" role="status" aria-live="polite" aria-atomic="true" data-fast-builtin-budget-notice="true"');
  expect(html).toContain('title="軽量表示の合計資源予算を超えたため、モデルの代わりに登録寸法のプロキシを表示しています"');
  expect(html).toContain('<span aria-hidden="true">予算超過：実寸プロキシ6件</span>');
  expect(html).toContain('<span class="sr-only">軽量表示予算により6件を実寸プロキシ表示</span>');
  expect(html.match(/role="status"/g)).toHaveLength(1);
  expect(html.match(/軽量表示予算により6件を実寸プロキシ表示/g)).toHaveLength(1);
  expect(html).not.toContain('<button');expect(html).not.toContain('tabindex');
 });
 it('does not clamp or round the caller count',()=>{
  for(const count of [1,12,109]){
   const html=renderToStaticMarkup(<ThreeFastBuiltinBudgetStatus skipped={count}/>);
   expect(html).toContain('予算超過：実寸プロキシ'+count+'件');
   expect(html).toContain('軽量表示予算により'+count+'件を実寸プロキシ表示');
  }
 });
});
