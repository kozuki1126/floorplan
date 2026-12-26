import { useState } from 'react';
import './ValidationRuleIdCompact.css';
import './ValidationGoldenRepairDisclosure.css';
import './ValidationLocationDensity.css';
import './ValidationHeaderCompact.css';
import { AlertTriangle, CheckCircle2, Crosshair, Info, OctagonAlert, WandSparkles } from 'lucide-react';
import type { ValidationIssue, ValidationResult } from '../types';
import type { AnalysisScopeInfo } from '../lib/analysis';
import {
  validationIssueSourceSelection,
  validationIssueStableId,
  validationTargetTypeLabel,
} from '../lib/validationFocus';

interface ValidationPanelProps {
  result: ValidationResult;
  pending?: boolean;
  scope: AnalysisScopeInfo;
  onScopeChange: (scope: AnalysisScopeInfo['kind']) => void;
  activeIssueId?: string | null;
  levelLabels?: Readonly<Record<string, string>>;
  onLocate: (issue: ValidationIssue, issueId: string) => void;
  goldenRepair?: {
    mode: 'legacy-upgrade' | 'reference-replacement';
    buildingScore: number;
    disabled?: boolean;
    onApply: () => void;
  };
}

const ICONS = {
  error: <OctagonAlert size={15} className="issue-icon error" />,
  warn: <AlertTriangle size={15} className="issue-icon warn" />,
  info: <Info size={15} className="issue-icon info" />,
} as const;

const SEVERITY_PRIORITY: Record<ValidationIssue['severity'], number> = {
  error: 0,
  warn: 1,
  info: 2,
};

export function ValidationPanel({ result, pending = false, scope, onScopeChange, activeIssueId = null, levelLabels = {}, onLocate, goldenRepair }: ValidationPanelProps) {
  const errors = result.issues.filter((issue) => issue.severity === 'error').length;
  const warns = result.issues.filter((issue) => issue.severity === 'warn').length;
  const scoreClass = result.score >= 80 ? 'good' : result.score >= 55 ? 'fair' : 'poor';
  const orderedIssues = result.issues
    .map((issue, index) => {
      const source = validationIssueSourceSelection(issue);
      return {
        issue,
        index,
        issueId: validationIssueStableId(issue),
        source,
        navigable: Boolean(source || issue.levelId),
      };
    })
    .sort((first, second) => (
      SEVERITY_PRIORITY[first.issue.severity] - SEVERITY_PRIORITY[second.issue.severity]
      || Number(second.navigable) - Number(first.navigable)
      || first.index - second.index
    ));
  const navigableCount = orderedIssues.filter((item) => item.navigable).length;
  // Presentation-only diagnostic disclosure: no validation/source or project mutations.
  const [showRuleIds, setShowRuleIds] = useState(false);
  const hasRuleIds = orderedIssues.some(({ issue }) => Boolean(issue.category && issue.ruleId));

  return (
    <div className="validation">
      <section className={hasRuleIds ? 'panel-block validation-scope-compact' : 'panel-block'} aria-label="検証範囲">
        <div className={hasRuleIds ? 'block-header validation-rule-id-header' : 'block-header'}><h2>検証範囲</h2><span className="rule-tag">{scope.label}</span>
          {hasRuleIds && <button type="button" className={showRuleIds ? 'secondary active validation-rule-id-toggle' : 'secondary validation-rule-id-toggle'} aria-label="検証ルールIDを表示" aria-pressed={showRuleIds} data-role="validation-rule-id-toggle"
            onKeyDown={event => { if (event.code === 'Space') event.stopPropagation(); }}
            onClick={() => setShowRuleIds(value => !value)}>ルールID</button>}
        </div>
        <div className="shape-actions" role="group" aria-label="検証範囲を選択">
          <button type="button" className={scope.kind === 'active-level' ? 'secondary active' : 'secondary'} aria-pressed={scope.kind === 'active-level'} onClick={() => onScopeChange('active-level')}>現在階</button>
          <button type="button" className={scope.kind === 'building' ? 'secondary active' : 'secondary'} aria-pressed={scope.kind === 'building'} onClick={() => onScopeChange('building')}>全館</button>
        </div>
      </section>
      <div className="score-row">
        <div className={`score-ring ${scoreClass}`}>
          <strong>{result.score}</strong>
          <span>/100</span>
        </div>
        <div className="score-summary" role="status" aria-live="polite" aria-atomic="true">
          <p>
            自動検証スコア <span className="rule-tag">{scope.label}</span>{' '}
            {pending && <span className="dim">再検証中…前回結果を表示</span>}
          </p>
          <small>
            エラー {errors} ・ 警告 {warns} ・ 情報 {result.issues.length - errors - warns} ・ 移動可能 {navigableCount}
          </small>
        </div>
      </div>
      {goldenRepair && (
        <section className="panel-block golden-repair-card" aria-label="全館AAA基準案">
          <details className="validation-golden-repair-details" data-role="validation-golden-repair-disclosure">
            <summary className="validation-golden-repair-summary"
              aria-label={`全館AAA基準案、全館 ${goldenRepair.buildingScore}/100、${goldenRepair.mode === 'legacy-upgrade' ? '未編集の旧初期案を更新' : '別案へ置換・現案を自動修正しない'}`}
              onKeyDown={event => { if (event.code === 'Space') event.stopPropagation(); }}>
              <h2 className="validation-golden-repair-heading">
                <span className="validation-golden-repair-title"><WandSparkles size={15} aria-hidden="true" />全館AAA基準案</span>
                <span className="rule-tag">全館 {goldenRepair.buildingScore}/100</span>
                <span className="validation-golden-repair-warning">{goldenRepair.mode === 'legacy-upgrade' ? '未編集の旧初期案を更新' : '別案へ置換・現案を自動修正しない'}</span>
              </h2>
            </summary>
            <div className="validation-golden-repair-content">
              <p>
                {goldenRepair.mode === 'legacy-upgrade'
                  ? '未編集の旧初期案を、検証済みの2階・階段・EV・厨房動線を持つ基準案へ更新できます。'
                  : '現在案は保持用スナップショットを作成してから、検証済みの複層基準案へ置き換えられます。現在の図面内容は自動修正されません。'}
              </p>
              <button
                type="button"
                className="primary golden-repair-action"
                disabled={goldenRepair.disabled}
                onClick={goldenRepair.onApply}
              >
                <WandSparkles size={14} aria-hidden="true" />
                {goldenRepair.mode === 'legacy-upgrade' ? '基準案へ安全更新' : '保存して基準案を適用'}
              </button>
              <small>適用後はUndo、または自動作成されるスナップショットから元へ戻せます。</small>
            </div>
          </details>
        </section>
      )}
      {orderedIssues.some(({ source }) => Boolean(source)) && (
        <p className="validation-locate-legend" data-role="validation-locate-legend"><Crosshair size={12} aria-hidden="true" />項目を選ぶと位置を表示</p>
      )}
      <ul
        className="issue-list"
        aria-label="検証指摘（重大度順、移動可能な項目を優先）"
        aria-busy={pending || undefined}
      >
        {result.issues.length === 0 && (
          <li className="issue-item ok">
            <CheckCircle2 size={15} className="issue-icon good" />
            指摘事項はありません
          </li>
        )}
        {orderedIssues.map(({ issue, issueId, source, navigable }) => {
          const active = activeIssueId === issueId;
          const levelLabel = issue.levelId ? levelLabels[issue.levelId] ?? issue.levelId : null;
          const navigationLabel = source
            ? active ? '位置を表示中' : '位置を表示'
            : levelLabel
              ? active ? `${levelLabel}を表示中` : `${levelLabel}を開く`
              : null;
          const content = <>
            {ICONS[issue.severity]}
            <span className="issue-copy">
              <span>{issue.message}</span>
              <span className="issue-meta">
                {issue.category && <small className="rule-tag">{issue.category}{showRuleIds && issue.ruleId ? ` / ${issue.ruleId}` : ''}</small>}
                {source && <small className="issue-target-chip">{validationTargetTypeLabel(source.type)}</small>}
                {levelLabel && <small className="issue-level-chip">{levelLabel}</small>}
                {navigationLabel && <small className="issue-locate"><Crosshair size={12} aria-hidden="true" />{source && !active ? null : navigationLabel}</small>}
              </span>
            </span>
          </>;
          return <li key={issueId}>
            {navigable ? (
              <button
                type="button"
                className={`issue-item${active ? ' active' : ''}`}
                aria-current={active ? 'location' : undefined}
                aria-label={`${issue.message}、${navigationLabel}`}
                title={source && !active ? navigationLabel ?? undefined : undefined}
                data-validation-issue-id={issueId}
                data-validation-active={active || undefined}
                data-validation-action={source ? 'locate-target' : 'open-level'}
                onClick={() => onLocate(issue, issueId)}
              >
                {content}
              </button>
            ) : (
              <div
                className="issue-item"
                data-validation-issue-id={issueId}
                data-validation-action="none"
              >
                {content}
              </div>
            )}
          </li>
        })}
      </ul>
      <p className="hint" data-validation-basis>
        {pending
          ? `${scope.label}を再検証中です。完了までは直前の結果を表示しています。`
          : `${scope.label}の現在の設計正本を、形状・動線・設備・建具の基本計画ルールで検証しています。`}
        法規・消防・保健所等への適合は有資格者の確認を受けてください。
      </p>
    </div>
  );
}
