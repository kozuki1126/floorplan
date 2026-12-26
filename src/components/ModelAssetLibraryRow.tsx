import { ChevronDown, Link2, Trash2 } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import type { AssetModel } from '../types';
import { isBuiltinAssetStorageKey } from '../lib/builtinAssets';
import './ModelAssetLibraryRow.css';

type Usage = { currentReferences: number; recoveryReferences: number };
type Admission = {
  readOnly: boolean;
  busy: boolean;
  selectedFixtureName?: string;
  modelImportDisabled: boolean;
  assigned: boolean;
  usage: Usage;
};

/** Exactly the former ViewPanel disabled predicates. A transient busy state
 * never collapses an otherwise actionable row while confirmation/import is live. */
export function modelAssetRowAdmission(a: Admission) {
  const referenced = a.usage.currentReferences + a.usage.recoveryReferences > 0;
  const canAssignWhenIdle = !a.readOnly && !!a.selectedFixtureName && !a.modelImportDisabled && !a.assigned;
  const canDeleteWhenIdle = !a.readOnly && !referenced;
  return {
    referenced,
    assignDisabled: a.readOnly || a.busy || !a.selectedFixtureName || a.modelImportDisabled || a.assigned,
    deleteDisabled: a.readOnly || a.busy || referenced,
    assignUnavailable: !canAssignWhenIdle,
    deleteUnavailable: !canDeleteWhenIdle,
    collapseUnavailable: !canAssignWhenIdle && !canDeleteWhenIdle,
  };
}
type Props = Admission & { asset: AssetModel; sizeLabel: string; onAssign: () => void; onDelete: () => void };

export function ModelAssetLibraryRow(p: Props) {
  const { asset, usage, sizeLabel, assigned } = p;
  const { referenced, assignDisabled, deleteDisabled, assignUnavailable, deleteUnavailable } = modelAssetRowAdmission(p);
  const builtin = isBuiltinAssetStorageKey(asset.storageKey);
  const summaryRef = useRef<HTMLElement>(null);
  const keyboardAssignRef = useRef(false);
  // The formerly direct button can move into the disabled disclosure after a
  // successful assignment. Restore its keyboard focus to the summary only
  // if the browser lost focus and the user has not moved elsewhere.
  useLayoutEffect(() => {
    if (!keyboardAssignRef.current) return;
    if (assigned && assignUnavailable) {
      keyboardAssignRef.current = false;
      if (document.activeElement === document.body || document.activeElement === document.documentElement) {
        summaryRef.current?.focus();
      }
    } else if (!p.busy) {
      keyboardAssignRef.current = false;
    }
  }, [assigned, assignUnavailable, p.busy]);
  const metadataId = `model-asset-meta-${asset.id}`;
  const nameId = `model-asset-name-${asset.id}`;
  const assignTitle = !p.selectedFixtureName
    ? '割り当て先の什器を選択してください'
    : p.modelImportDisabled
      ? '選択中の什器または階のロックを解除してください'
      : assigned ? '選択中の什器へ割り当て済みです' : '選択中の什器へ割り当て';
  const deleteTitle = referenced
    ? '現在の配置、Undo/Redo履歴、またはスナップショットで参照中です'
    : builtin ? '未使用の内蔵GLBの登録を解除' : '未使用のGLBを完全に削除';
  const assignReason = p.readOnly ? '閲覧モードでは割当不可'
    : p.busy ? 'アセット処理中' : assignTitle;
  const deleteReason = referenced ? deleteTitle : p.readOnly ? '閲覧モードでは削除不可'
    : p.busy ? 'アセット処理中' : deleteTitle;
  const title = <strong id={nameId} title={asset.name}>{asset.name}</strong>;
  const badges = <>
    {builtin && <span className="model-asset-badge">内蔵・外観未認証</span>}
    {assigned && <span className="model-asset-badge">割当中</span>}
  </>;
  const counts = <span id={metadataId} className="model-asset-meta">現在参照 {usage.currentReferences} · 履歴/保存参照 {usage.recoveryReferences}</span>;
  const assignAction = <button type="button" className="secondary" disabled={assignDisabled}
    title={assignTitle} aria-label={`${assigned ? '割当済み' : '選択什器へ割当'}：${asset.name}${p.selectedFixtureName ? ` → ${p.selectedFixtureName}` : ''}`} aria-describedby={`${nameId} ${metadataId}`}
    onClick={event => { keyboardAssignRef.current = event.detail === 0; p.onAssign(); }}>
    <Link2 size={13} aria-hidden="true" />{assigned ? '割当済み' : '選択什器へ割当'}
  </button>;
  const deleteAction = <button type="button" className="text-danger" disabled={deleteDisabled}
    title={deleteTitle} aria-label={`${builtin ? '登録解除' : '削除'}：${asset.name}`} aria-describedby={`${nameId} ${metadataId}`}
    onClick={p.onDelete}>
    <Trash2 size={13} aria-hidden="true" />{builtin ? '登録解除' : '削除'}
  </button>;
  const hasUnavailable = assignUnavailable || deleteUnavailable;
  // Only unavailable idle actions are folded. Available assignment and deletion
  // stay one step, including transient busy disablement during the original
  // confirmation / async operation. No action is triggered by toggling details.
  return <li className={assigned ? 'model-asset-card assigned model-asset-card-compact' : 'model-asset-card model-asset-card-compact'} data-asset-id={asset.id}>
    {hasUnavailable ? <details data-role="model-asset-unavailable-disclosure" className="model-asset-unavailable-disclosure">
      <summary ref={summaryRef} onKeyDown={event => { if (event.key === ' ' || event.key === 'Enter') event.stopPropagation(); }}>
        <span className="model-asset-compact-heading">{title}<span className="model-asset-disclosure-hint">詳細<ChevronDown size={12} aria-hidden="true" /></span></span>
        <span className="model-asset-compact-badges">{badges}</span>
        {counts}
      </summary>
      <div className="model-asset-compact-detail">
        <p className="model-asset-meta">{sizeLabel}</p>
        <div className="model-asset-actions">
          {assignUnavailable && assignAction}
          {deleteUnavailable && deleteAction}
        </div>
        {assignUnavailable && <p className="model-asset-unavailable-reason">割当：{assignReason}</p>}
        {deleteUnavailable && <p className="model-asset-unavailable-reason">{builtin ? '登録解除' : '削除'}：{deleteReason}</p>}
      </div>
    </details> : <>
      <div className="model-asset-compact-heading">{title}</div>
      <div className="model-asset-compact-badges">{badges}</div>
      <p className="model-asset-meta">{sizeLabel} · {counts}</p>
    </>}
    {(!assignUnavailable || !deleteUnavailable) && <div className="model-asset-actions" data-role="model-asset-direct-actions">
      {!assignUnavailable && assignAction}
      {!deleteUnavailable && deleteAction}
    </div>}
  </li>;
}
