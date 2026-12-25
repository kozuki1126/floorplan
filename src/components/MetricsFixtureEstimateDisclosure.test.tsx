import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createDefaultProject } from '../data/templates';
import { createFixture } from '../data/fixtures';
import { analyzeDesign } from '../lib/analysis';
import { MANUFACTURER_REFERENCE_SCOPE_NOTE } from '../lib/manufacturerReferenceBudget';
import { formatYen } from '../lib/geometry';
import { MetricsPanel } from './MetricsPanel';

describe('fixture estimate overview native disclosure',()=>{
  const project=createDefaultProject('retail');
  const fixtures=[
    {...createFixture('shelf',1,1),id:'unit-a',name:'精密単価A',unitCostYen:15000,phase:'new' as const},
    {...createFixture('shelf',4,1),id:'unit-b',name:'精密単価B',unitCostYen:12.34567,phase:'new' as const},
    {...createFixture('shelf',6,1),id:'excluded',name:'撤去対象',unitCostYen:1000000000,phase:'demolish' as const},
  ];
  it('keeps only the item table in the closed detail and shows the exact same aggregate summary',()=>{
    const analysis=analyzeDesign({project,zones:[],fixtures}),scope={kind:'building' as const,label:'全館',levelCount:1};
    const onScopeChange=vi.fn();
    const html=renderToStaticMarkup(<MetricsPanel project={project} zones={[]} fixtures={fixtures} analysis={analysis} scope={scope} onScopeChange={onScopeChange}/>);
    const lines=analysis.costLines.filter(l=>l.category==='fixture');
    const qty=lines.reduce((s,l)=>s+l.quantity,0),total=formatYen(Math.round(lines.reduce((s,l)=>s+l.subtotalYen,0)));
    const start=html.indexOf('data-role="fixture-estimate-disclosure"'),end=html.indexOf('</details>',start);
    expect(start).toBeGreaterThan(0);expect(end).toBeGreaterThan(start);
    const disclosure=html.slice(html.lastIndexOf('<details',start),end);
    expect(disclosure.slice(0,disclosure.indexOf('>'))).not.toContain('open=""');
    expect(disclosure).toContain(`aria-label="新設什器の登録概算内訳：合計数量 ${qty}、概算合計 ${total}"`);
    expect(disclosure).toContain(`<span>数 ${qty}</span><strong>${total}</strong>`);
    expect(disclosure).toContain(`aria-label="合計数量 ${qty}"`);expect(disclosure).toContain(`aria-label="概算合計 ${total}"`);
    expect(disclosure.match(/data-role="fixture-estimate-cost-table"/g)).toHaveLength(1);
    expect(disclosure).toContain('aria-label="概算単価 15,000円"');expect(disclosure).toContain('aria-label="概算小計 12.34567円"');
    expect(disclosure).not.toContain('1,000,000,000円');
    expect(html.indexOf('登録範囲合計')).toBeLessThan(start);
    expect(html.indexOf('data-role="manufacturer-reference-budget"')).toBeGreaterThan(end);
    expect(html.indexOf(MANUFACTURER_REFERENCE_SCOPE_NOTE)).toBeGreaterThan(end);
    expect(html.indexOf('設備要求')).toBeGreaterThan(end);
    expect(onScopeChange).not.toHaveBeenCalled();
  });
  it('does not manufacture a disclosure or totals for an empty estimate',()=>{
    const empty=analyzeDesign({project,zones:[],fixtures:[]});
    const html=renderToStaticMarkup(<MetricsPanel project={project} zones={[]} fixtures={[]} analysis={empty} scope={{kind:'active-level',levelId:'level_ground',label:'現在階',levelCount:1}} onScopeChange={vi.fn()}/>);
    expect(html).not.toContain('data-role="fixture-estimate-disclosure"');
    expect(html).toContain('新設什器の概算対象がありません');
    expect(html).toContain('全館避難は全館で評価');
    expect(html).toContain('data-role="manufacturer-reference-budget"');
  });
});
