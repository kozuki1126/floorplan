import { readFileSync } from 'node:fs';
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

  it('defaults to category-only diagnostic tags with one explicit native show-ID toggle, preserving warnings and target semantics', () => {
    const markup = renderToStaticMarkup(<ValidationPanel
      result={result}
      scope={{ kind: 'building', label: '全館', levelCount: 2 }}
      onScopeChange={vi.fn()} onLocate={vi.fn()} levelLabels={{l1:'1F',l2:'2F'}}
    />);
    expect(markup.match(/data-role="validation-rule-id-toggle"/g)).toHaveLength(1);
    expect(markup).toMatch(/<button[^>]*aria-label="検証ルールIDを表示"[^>]*aria-pressed="false"[^>]*>ルールID<\/button>/);
    expect(markup).toContain('<small class="rule-tag">experience</small>');
    expect(markup).not.toContain('experience / vertical.focus');
    expect(markup).toContain('EVロビーを確認してください');
    expect(markup).toContain('階段・EV');
    expect(markup).toContain('位置を表示');
    expect(markup).toContain('法規・消防・保健所等への適合は有資格者の確認を受けてください。');
    expect(markup).toContain('data-validation-action="locate-target"');
  });
  it('does not add a disclosure if no visible legacy category/rule pair exists', () => {
    const plain={score: 100,issues: [{severity:'info' as const,message:'参照',ruleId:'no-category'}, {severity:'warn' as const,message:'注意',category:'equipment' as const}]};
    const markup = renderToStaticMarkup(<ValidationPanel result={plain}
      scope={{ kind:'building',label:'全館',levelCount:1 }} onScopeChange={vi.fn()} onLocate={vi.fn()}/>);
    expect(markup).not.toContain('validation-rule-id-toggle');
    expect(markup).toContain('<small class="rule-tag">equipment</small>');
    expect(markup).not.toContain('no-category');
    expect(markup).toContain('注意');
  });
  it('uses native click and Space propagation only; expanded codes restore the exact legacy text without reducing type size', () => {
    const source=readFileSync(new URL('./ValidationPanel.tsx',import.meta.url),'utf8');
    const css=readFileSync(new URL('./ValidationRuleIdCompact.css',import.meta.url),'utf8');
    expect(source).toContain("if (event.code === 'Space') event.stopPropagation()");
    expect(source).not.toContain('event.preventDefault()');
    expect(source).toContain('setShowRuleIds(value => !value)');
    expect(source).toContain("showRuleIds && issue.ruleId ? ` / ${issue.ruleId}` : ''");
    expect(css).toContain('.validation .validation-rule-id-toggle');
    expect(css).toContain('min-height: 44px');expect(css).toContain('min-width: 44px');
    expect(css).not.toContain('font-size');expect(css).not.toContain('.issue-item');
    expect(css).not.toContain('overflow: hidden');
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
