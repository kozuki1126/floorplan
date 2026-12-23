import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { createFixture } from '../data/fixtures';
import { createDefaultProject } from '../data/templates';
import { analyzeDesign } from '../lib/analysis';
import type { Level, VerticalConnection, Zone } from '../types';
import { MetricsPanel } from './MetricsPanel';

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
