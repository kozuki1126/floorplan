import { createElement } from 'react';
import { readFileSync } from 'node:fs';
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
    const summary=markup.match(/<summary[^>]*validation-golden-repair-summary[^>]*>[\s\S]*?<\/summary>/)?.[0];
    expect(summary).toContain('別案へ置換・現案を自動修正しない');
    expect(summary).toContain('全館 82/100');
    expect(summary).not.toContain('golden-repair-action');
    const details=markup.match(/<details[^>]*data-role="validation-golden-repair-disclosure"[^>]*>/)?.[0];
    expect(details).toBeTruthy();expect(details).not.toContain(' open=');
    expect(markup).toContain('現在の図面内容は自動修正されません。');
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
    expect(markup.match(/<summary[^>]*validation-golden-repair-summary[^>]*>[\s\S]*?<\/summary>/)?.[0]).toContain('未編集の旧初期案を更新');
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*class="primary golden-repair-action"|<button[^>]*class="primary golden-repair-action"[^>]*disabled=""/);
  });

  it('keeps native summary activation non-destructive and original repair action semantics separate', () => {
    const source=readFileSync(new URL('./ValidationPanel.tsx',import.meta.url),'utf8');
    const css=readFileSync(new URL('./ValidationGoldenRepairDisclosure.css',import.meta.url),'utf8');
    const start=source.indexOf('<summary className="validation-golden-repair-summary"');
    const summary=source.slice(start,source.indexOf('</summary>',start));
    expect(summary).toContain("if (event.code === 'Space') event.stopPropagation()");
    expect(summary).not.toContain('preventDefault');expect(summary).not.toContain('onClick');
    expect(source).toContain('onClick={goldenRepair.onApply}');
    expect(source).toContain('disabled={goldenRepair.disabled}');
    expect(source).toContain('data-role="validation-rule-id-toggle"');
    expect(source).toContain("showRuleIds && issue.ruleId ? ` / ${issue.ruleId}` : ''");
    expect(css).toContain('.validation .validation-golden-repair-summary');
    expect(css).toContain('min-height: 44px');expect(css).toContain('.validation-golden-repair-details:not([open]) > .validation-golden-repair-content');expect(css).toContain('display: none');expect(css).not.toContain('.issue-list');expect(css).not.toContain('overflow: hidden');
  });

  it('does not advertise replacement when no repair proposal is supplied', () => {
    const markup = renderToStaticMarkup(createElement(ValidationPanel, baseProps));

    expect(markup).not.toContain('全館AAA基準案');
    expect(markup).not.toContain('golden-repair-action');
    expect(markup).not.toContain('validation-golden-repair-disclosure');
  });
});
