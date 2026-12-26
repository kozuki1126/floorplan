import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {ManufacturerReferenceBudgetSummary} from './ManufacturerReferenceBudgetSummary';

const counts={newFixtureRecordCount:63,pricedFixtureCount:0,unconfirmedPriceCount:63,conditionExcludedCount:0,duplicateExcludedCount:0,phaseExcludedCount:0};
describe('manufacturer reference visual summary',()=>{
  it('places exact supplied subtotal first, and condenses only the three all-zero exclusions',()=>{
    const before=JSON.stringify(counts);
    const html=renderToStaticMarkup(<ManufacturerReferenceBudgetSummary counts={counts} subtotalLabel="—（資料一致単価なし）"/>);
    expect(html.indexOf('manufacturer-reference-subtotal')).toBeLessThan(html.indexOf('manufacturer-reference-counts'));
    expect(html).toContain('—（資料一致単価なし）');
    expect(html).toContain('新設配置 63件');expect(html).toContain('価格資料一致 0台');expect(html).toContain('メーカー価格未確認 63件');
    expect(html).toContain('除外なし（参照条件外・重複ID・既設／撤去）');
    expect(html).toContain('class="sr-only">参照条件外 0件 / 重複ID除外 0件 / 既設・撤去除外 0件');
    expect(JSON.stringify(counts)).toBe(before);
  });
  it('does not hide any nonzero exclusions or round the supplied subtotal',()=>{
    for(const key of ['conditionExcludedCount','duplicateExcludedCount','phaseExcludedCount'] as const){
      const value={...counts,pricedFixtureCount:1,unconfirmedPriceCount:12,[key]:2};
      const html=renderToStaticMarkup(<ManufacturerReferenceBudgetSummary counts={value} subtotalLabel="1,234,567.89円"/>);
      expect(html).toContain('1,234,567.89円');expect(html).toContain('価格資料一致 1台');expect(html).toContain('メーカー価格未確認 12件');
      expect(html).toContain(`参照条件外 ${value.conditionExcludedCount}件 / 重複ID除外 ${value.duplicateExcludedCount}件 / 既設・撤去除外 ${value.phaseExcludedCount}件`);
      expect(html).not.toContain('除外なし');expect(html).not.toContain('sr-only');
    }
  });
});
