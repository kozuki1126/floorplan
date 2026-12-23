import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ValidationResult } from '../types';
import { validationIssueStableId } from '../lib/validationFocus';
import { ValidationPanel } from './ValidationPanel';

const result: ValidationResult = {
  score: 72,
  issues: [
    {
      diagnosticId: 'diag-vertical', severity: 'warn', category: 'experience', ruleId: 'vertical.focus',
      message: 'EVロビーを確認してください', levelId: 'l2',
      sourceSelection: { type: 'vertical-connection', id: 'ev-a' },
    },
    { severity: 'error', message: 'ゾーン形状を確認', levelId: 'l1' },
    { severity: 'info', message: '参照情報のみ' },
  ],
};

describe('ValidationPanel focus cards', () => {
  it('renders stable active identity, target/floor chips and an accurate current-location state', () => {
    const markup = renderToStaticMarkup(<ValidationPanel
      result={result}
      scope={{ kind: 'building', label: '全館', levelCount: 2 }}
      onScopeChange={vi.fn()}
      activeIssueId="diag-vertical"
      levelLabels={{ l1: '1F', l2: '2F' }}
      onLocate={vi.fn()}
    />);

    expect(markup).toContain('data-validation-issue-id="diag-vertical"');
    expect(markup).toContain('data-validation-active="true"');
    expect(markup).toContain('aria-current="location"');
    expect(markup).toContain('data-validation-action="locate-target"');
    expect(markup).toContain('階段・EV');
    expect(markup).toContain('>2F<');
    expect(markup).toContain('位置を表示中');
    expect(markup).toMatch(/<button[^>]*data-validation-issue-id="diag-vertical"/);
    expect(markup).toMatch(/<div[^>]*data-validation-action="none"[^>]*>[^]*?参照情報のみ[^]*?<\/div>/);
    expect(markup).not.toMatch(/<button[^>]*disabled=""[^>]*aria-label="参照情報のみ"/);
  });

  it('orders severe and actionable findings first without changing their stable ids', () => {
    const markup = renderToStaticMarkup(<ValidationPanel
      result={result}
      scope={{ kind: 'building', label: '全館', levelCount: 2 }}
      onScopeChange={vi.fn()}
      levelLabels={{ l1: '1F', l2: '2F' }}
      onLocate={vi.fn()}
    />);

    expect(markup.indexOf('ゾーン形状を確認')).toBeLessThan(markup.indexOf('EVロビーを確認してください'));
    expect(markup.indexOf('EVロビーを確認してください')).toBeLessThan(markup.indexOf('参照情報のみ'));
    expect(markup).toContain('data-validation-action="open-level"');
    expect(markup).toContain('1Fを開く');
    expect(markup).toContain('aria-label="検証指摘（重大度順、移動可能な項目を優先）"');
  });

  it('states the exact scope, stale-result state and navigation count while validation is pending', () => {
    const markup = renderToStaticMarkup(<ValidationPanel
      result={result}
      pending
      scope={{ kind: 'active-level', levelId: 'l1', label: '現在階: 1F', levelCount: 1 }}
      onScopeChange={vi.fn()}
      levelLabels={{ l1: '1F', l2: '2F' }}
      onLocate={vi.fn()}
    />);

    expect(markup).toContain('role="status"');
    expect(markup).toContain('aria-live="polite"');
    expect(markup).toContain('再検証中…前回結果を表示');
    expect(markup).toContain('移動可能 2');
    expect(markup).toContain('aria-busy="true"');
    expect(markup).toContain('現在階: 1Fを再検証中です。完了までは直前の結果を表示しています。');
  });

  it('keeps fallback card ids stable when issue order changes', () => {
    const ids = result.issues.map(validationIssueStableId);
    const reversed = [...result.issues].reverse().map(validationIssueStableId).reverse();
    expect(ids).toEqual(reversed);
    expect(new Set(ids).size).toBe(result.issues.length);
  });
});
