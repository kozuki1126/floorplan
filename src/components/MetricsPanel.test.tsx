import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createFixture } from '../data/fixtures';
import { createDefaultProject } from '../data/templates';
import { analyzeDesign } from '../lib/analysis';
import type { Level, VerticalConnection, Zone } from '../types';
import { MetricsPanel, formatFixtureCostYenExact } from './MetricsPanel';

describe('MetricsPanel scope-aware global metrics', () => {
  it('defers register load and budget comparison on active floor while retaining building totals', () => {
    const project = createDefaultProject('convenience');
    const first = createFixture('register', 2, 2, 'level_ground');
    const second = { ...createFixture('register', 4, 2, 'level_upper'), id: 'upper_register' };
    const activeFixtures = [first];
    const buildingFixtures = [first, second];
    const active = renderToStaticMarkup(
      <MetricsPanel
        project={project}
        zones={[]}
        fixtures={activeFixtures}
        analysis={analyzeDesign({ project, zones: [], fixtures: activeFixtures, scopeKind: 'active-level' })}
        scope={{ kind: 'active-level', levelId: 'level_ground', label: '現在階: 1階', levelCount: 1 }}
        onScopeChange={vi.fn()}
      />,
    );
    const building = renderToStaticMarkup(
      <MetricsPanel
        project={project}
        zones={[]}
        fixtures={buildingFixtures}
        analysis={analyzeDesign({ project, zones: [], fixtures: buildingFixtures, scopeKind: 'building' })}
        scope={{ kind: 'building', label: '全館（2階）', levelCount: 2 }}
        onScopeChange={vi.fn()}
      />,
    );

    expect(active).toContain('需要負荷は全館で評価');
    expect(active).toContain('予算比較は全館で評価');
    expect(active).toContain('全館避難は全館で評価');
    expect(active).not.toContain('800人/台・日');
    expect(building).toContain('400人/台・日');
    expect(building).not.toContain('需要負荷は全館で評価');
  });

  it('never renders a green step-free status for an accessible-flagged EV with blocking dimensions', () => {
    const project = createDefaultProject('retail');
    const levels: Level[] = [
      { id: 'level_ground', name: '1階', elevation: 0, height: 3.5, locked: false },
      { id: 'level_upper', name: '2階', elevation: 3.5, height: 3.5, locked: false },
    ];
    const zones: Zone[] = [
      { id: 'entry', name: '入口', kind: 'entrance', levelId: 'level_ground', x: 4.25, y: 11.5, width: 1.5, depth: 1.5, color: '#668899', locked: false, required: false, notes: '' },
      { id: 'upper_sales', name: '2階売場', kind: 'sales', levelId: 'level_upper', x: 1, y: 1, width: 1.5, depth: 1.5, color: '#668899', locked: false, required: false, notes: '' },
    ];
    const verticalConnections: VerticalConnection[] = [{
      id: 'unsafe_accessible_ev',
      name: '寸法不足EV',
      kind: 'elevator',
      fromLevelId: 'level_ground',
      toLevelId: 'level_upper',
      from: { x: 5, y: 7 },
      to: { x: 5, y: 7 },
      width: 2,
      depth: 2,
      elevatorSpecification: {
        shaftWidth: 2,
        shaftDepth: 2,
        carClearWidth: 1.4,
        carClearDepth: 1.4,
        doorClearWidth: 0.7,
        frontClearDepth: 1.5,
      },
      direction: 'both',
      accessible: true,
      locked: false,
    }];
    const analysis = analyzeDesign({ project, levels, zones, fixtures: [], verticalConnections });
    const markup = renderToStaticMarkup(
      <MetricsPanel
        project={project}
        zones={zones}
        fixtures={[]}
        analysis={analysis}
        scope={{ kind: 'building', label: '全館（2階）', levelCount: 2 }}
        onScopeChange={vi.fn()}
      />,
    );

    expect(analysis.verticalRouteStatus).toBe('complete');
    expect(analysis.accessibleVerticalRouteStatus).toBe('partial');
    expect(markup).toContain('階間避難 接続済み / バリアフリー 未接続あり');
    expect(markup).not.toContain('階間避難 接続済み / バリアフリー 接続済み');
  });
});

describe('individual fixture cost row exact yen display',()=>{
 it('does not round amounts or fractions, preserves zero and exponent representation',()=>{
  for(const [input,expected] of [[15000,'15,000円'],[10001,'10,001円'],[0,'0円'],[12.34567,'12.34567円'],[1e9,'1,000,000,000円'],[1e-7,'1e-7円'],[NaN,'—']] as const)expect(formatFixtureCostYenExact(input)).toBe(expected);
 });
 it('limits exact display to individual new fixture rows, preserving aggregate and filtering',()=>{
  const project=createDefaultProject('retail');
  const a={...createFixture('shelf',1,1),id:'exact-price',name:'exact',unitCostYen:15000,phase:'new' as const};
  const b={...createFixture('shelf',4,1),id:'fraction-price',name:'fraction',unitCostYen:12.34567,phase:'new' as const};
  const retired={...createFixture('shelf',6,1),id:'retired-price',name:'retired',unitCostYen:1000000000,phase:'demolish' as const};
  const fixtures=[a,b,retired],analysis=analyzeDesign({project,zones:[],fixtures});
  const markup=renderToStaticMarkup(<MetricsPanel project={project} zones={[]} fixtures={fixtures} analysis={analysis} scope={{kind:'building',label:'全館',levelCount:1}} onScopeChange={vi.fn()}/>);
  expect(markup.match(/data-role="fixture-cost-unit-exact"/g)).toHaveLength(2);
  expect(markup.match(/data-role="fixture-cost-subtotal-exact"/g)).toHaveLength(2);
  expect(markup).toContain('aria-label="概算単価 15,000円"');
  expect(markup).toContain('aria-label="概算小計 12.34567円"');
  expect(markup).not.toContain('1,000,000,000円');
  expect(markup.match(/<tfoot[^>]*>[\s\S]*?<\/tfoot>/)?.[0]).toContain('2万円');
  const start=markup.indexOf('data-role="fixture-estimate-cost-table"'),end=markup.indexOf('</table>',start);
  expect(start).toBeGreaterThan(0);expect(end).toBeGreaterThan(start);
  const estimate=markup.slice(start,end);
  expect(estimate).toContain('role="table" aria-label="新設什器の登録概算内訳"');
  expect(estimate).toContain('<thead class="sr-only" role="rowgroup">');
  expect(estimate).toContain('scope="col" role="columnheader">単価');
  expect(estimate.match(/data-cost-label="単価"/g)).toHaveLength(2);
  expect(estimate.match(/data-cost-label="小計"/g)).toHaveLength(2);
  expect(estimate).toContain('<span class="fixture-cost-value">12.34567円</span>');
  expect(estimate).toContain('<span class="fixture-cost-value">15,000円</span>');
  expect(estimate).toContain('aria-label="合計数量 2"');
  expect(estimate).toContain('aria-label="概算合計 2万円"');
  expect(markup.slice(end)).not.toContain('fixture-estimate-cost-table');
 });
});

describe('cost summary compact label / amount grouping',()=>{
 it('keeps exact total and scope warning together semantically without fragmenting the amount into a third column',()=>{
  const project=createDefaultProject('retail'),fixtures=[{...createFixture('shelf',1,1),unitCostYen:950000,phase:'new' as const}];
  const analysis=analyzeDesign({project,zones:[],fixtures,scopeKind:'active-level'}),before=JSON.stringify({project,fixtures,analysis});
  const onScopeChange=vi.fn(),ui=renderToStaticMarkup(<MetricsPanel project={project} zones={[]} fixtures={fixtures} analysis={analysis} scope={{kind:'active-level',levelId:'level_ground',label:'現在階: 1階',levelCount:1}} onScopeChange={onScopeChange}/>);
  const start=ui.indexOf('data-role="metrics-cost-summary"'),end=ui.indexOf('</div>',start),summary=ui.slice(start,end);
  expect(start).toBeGreaterThan(0);expect(end).toBeGreaterThan(start);
  expect(summary).toContain('flex-wrap:wrap');expect(summary).toContain('data-role="metrics-cost-total"');
  expect(summary).toMatch(/data-role="metrics-cost-total"[\s\S]*?登録範囲合計<\/span><strong[^>]*>95万円<\/strong><\/span><span data-role="metrics-cost-route-status"/);
  expect(summary).toContain('全館避難は全館で評価');expect(summary).not.toContain('aria-hidden');
  expect(onScopeChange).not.toHaveBeenCalled();expect(JSON.stringify({project,fixtures,analysis})).toBe(before);
 });
 it.each(['unevaluated','partial','complete'] as const)('retains building route value and warning: %s',routeStatus=>{
  const project=createDefaultProject('retail'),fixtures:ReturnType<typeof createFixture>[]=[],zones:Zone[]=[],base=analyzeDesign({project,zones,fixtures});
  const analysis={...base,routeStatus,routeCoverage:.375,verticalRouteStatus:'partial' as const,accessibleVerticalRouteStatus:'unevaluated' as const};
  const ui=renderToStaticMarkup(<MetricsPanel project={project} zones={zones} fixtures={fixtures} analysis={analysis} scope={{kind:'building',label:'全館',levelCount:2}} onScopeChange={vi.fn()}/>);
  const start=ui.indexOf('data-role="metrics-cost-summary"'),end=ui.indexOf('</div>',start),summary=ui.slice(start,end);
  expect(summary).toContain(routeStatus==='unevaluated'?'動線 未評価':routeStatus==='partial'?'動線到達 38%（要確認）':'動線到達 38%');
  if(routeStatus!=='partial')expect(summary).not.toContain('（要確認）');
  expect(summary).toContain('階間避難 未接続あり / バリアフリー 未評価');
  expect(summary).toContain('data-role="metrics-cost-vertical-status"');
 });
});
