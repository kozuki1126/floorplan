import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ValidationPanel } from './ValidationPanel';

const baseProps = {
  result: { score: 82, issues: [] },
  pending: false,
  scope: { kind: 'active-level' as const, levelId: 'level_ground', label: '現在階: 1階', levelCount: 1 },
  onScopeChange: vi.fn(),
  onLocate: vi.fn(),
};

describe('ValidationPanel whole-building repair path', () => {
  it('surfaces the independent building score and a recoverable authored-plan replacement action', () => {
    const markup = renderToStaticMarkup(createElement(ValidationPanel, {
      ...baseProps,
      result: { score: 100, issues: [] },
      goldenRepair: {
        mode: 'reference-replacement',
        buildingScore: 82,
        onApply: vi.fn(),
      },
    }));

    expect(markup).toContain('aria-label="全館AAA基準案"');
    expect(markup).toContain('全館 82/100');
    expect(markup).toContain('保存して基準案を適用');
    expect(markup).toContain('保持用スナップショット');
    expect(markup).toContain('適用後はUndo');
  });

  it('labels the exact untouched legacy path as a safe upgrade and respects editing protection', () => {
    const markup = renderToStaticMarkup(createElement(ValidationPanel, {
      ...baseProps,
      goldenRepair: {
        mode: 'legacy-upgrade',
        buildingScore: 34,
        disabled: true,
        onApply: vi.fn(),
      },
    }));

    expect(markup).toContain('基準案へ安全更新');
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*class="primary golden-repair-action"|<button[^>]*class="primary golden-repair-action"[^>]*disabled=""/);
  });

  it('does not advertise replacement when no repair proposal is supplied', () => {
    const markup = renderToStaticMarkup(createElement(ValidationPanel, baseProps));

    expect(markup).not.toContain('全館AAA基準案');
    expect(markup).not.toContain('golden-repair-action');
  });
});
