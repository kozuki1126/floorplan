import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Eye,
  History,
  LayoutTemplate,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  PencilRuler,
  Redo2,
  Rows2,
  Undo2,
  View,
} from 'lucide-react';
import type { Snapshot, ViewMode } from '../types';
import type { InteractionMode } from '../lib/renderingPolicy';
import {
  captureInteractionModeTransitionStart,
  recordOptimisticQualityTransitionFrame,
} from '../lib/qualityTransitionTiming';
import './HeaderInteractionModeCompact.css';

interface HeaderProps {
  inert?: boolean;
  projectName: string;
  canUndo: boolean;
  canRedo: boolean;
  interactionMode: InteractionMode;
  viewMode: ViewMode;
  leftPanelOpen: boolean;
  rightPanelOpen: boolean;
  focusMode: boolean;
  snapshots: Snapshot[];
  onUndo: () => void;
  onRedo: () => void;
  onInteractionMode: (mode: InteractionMode, startedAt: number) => void;
  onViewMode: (mode: ViewMode) => void;
  onToggleLeftPanel: () => void;
  onToggleRightPanel: () => void;
  onToggleFocusMode: () => void;
  onSaveSnapshot: () => void | Promise<void>;
  onRestoreSnapshot: (id: string) => void | Promise<void>;
  onDeleteSnapshot: (id: string) => void | Promise<void>;
}

export function Header({
  inert = false,
  projectName,
  canUndo,
  canRedo,
  interactionMode,
  viewMode,
  leftPanelOpen,
  rightPanelOpen,
  focusMode,
  snapshots,
  onUndo,
  onRedo,
  onInteractionMode,
  onViewMode,
  onToggleLeftPanel,
  onToggleRightPanel,
  onToggleFocusMode,
  onSaveSnapshot,
  onRestoreSnapshot,
  onDeleteSnapshot,
}: HeaderProps) {
  const [snapOpen, setSnapOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'file' | 'edit' | 'view' | null>(null);
  const [displayInteractionMode, setDisplayInteractionMode] = useState(interactionMode);
  const popRef = useRef<HTMLDivElement>(null);
  const snapTriggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const interactionFeedbackFrameRef = useRef<number | null>(null);
  const requestInteractionMode = (mode: InteractionMode) => {
    if (mode === displayInteractionMode) return;
    const previousMode = displayInteractionMode;
    const startedAt = captureInteractionModeTransitionStart();
    setDisplayInteractionMode(mode);
    onInteractionMode(mode, startedAt);
    if (interactionFeedbackFrameRef.current !== null) cancelAnimationFrame(interactionFeedbackFrameRef.current);
    interactionFeedbackFrameRef.current = requestAnimationFrame((paintedAt) => {
      interactionFeedbackFrameRef.current = null;
      const canvas = document.querySelector<HTMLCanvasElement>('canvas[aria-label="店舗3Dプレビュー"]');
      if (canvas) recordOptimisticQualityTransitionFrame(canvas, previousMode, mode, startedAt, paintedAt);
    });
  };

  useEffect(() => {
    setDisplayInteractionMode(interactionMode);
  }, [interactionMode]);

  useEffect(() => () => {
    if (interactionFeedbackFrameRef.current !== null) cancelAnimationFrame(interactionFeedbackFrameRef.current);
  }, []);

  useEffect(() => {
    if (!snapOpen) return undefined;
    const close = (event: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(event.target as Node)) setSnapOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSnapOpen(false);
        requestAnimationFrame(() => snapTriggerRef.current?.focus());
      }
    };
    window.addEventListener('mousedown', close);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      window.removeEventListener('mousedown', close);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [snapOpen]);

  useEffect(() => {
    if (!openMenu) return undefined;
    const closeOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpenMenu(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      const summary = menuRef.current?.querySelector<HTMLElement>('details[open] > summary');
      setOpenMenu(null);
      requestAnimationFrame(() => summary?.focus());
    };
    window.addEventListener('mousedown', closeOutside);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      window.removeEventListener('mousedown', closeOutside);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [openMenu]);

  const runSnapshotAction = (action: () => void | Promise<void>) => {
    void Promise.resolve()
      .then(action)
      .finally(() => requestAnimationFrame(() => snapTriggerRef.current?.focus({ preventScroll: true })));
  };

  const viewButtons: { mode: ViewMode; label: string; icon: React.ReactNode }[] = [
    { mode: 'plan', label: '2D', icon: <LayoutTemplate size={14} /> },
    { mode: 'split', label: '分割', icon: <Rows2 size={14} /> },
    { mode: 'three', label: '3D', icon: <View size={14} /> },
  ];

  const moveWithinGroup = <Value extends string>(
    event: React.KeyboardEvent<HTMLDivElement>,
    values: readonly Value[],
    current: Value,
    onSelect: (value: Value) => void,
  ) => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const currentIndex = Math.max(0, values.indexOf(current));
    const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
    const nextIndex = event.key === 'Home'
      ? 0
      : event.key === 'End'
        ? values.length - 1
        : (currentIndex + (backward ? -1 : 1) + values.length) % values.length;
    const next = values[nextIndex];
    const group = event.currentTarget;
    onSelect(next);
    requestAnimationFrame(() => {
      group.querySelector<HTMLButtonElement>(`[data-group-value="${next}"]`)?.focus();
    });
  };

  return (
    <header className="app-header" inert={inert || undefined}>
      <div className="brand">
        <span className="brand-mark">▦</span>
        <h1>
          floorplan <span className="version">v3.0</span>
        </h1>
        <span className="project-name" title={projectName}>
          {projectName}
        </span>
        <nav ref={menuRef} className="menu-bar" aria-label="アプリケーションメニュー">
          <details className="app-menu" open={openMenu === 'file'} onToggle={(event) => setOpenMenu(event.currentTarget.open ? 'file' : (current) => current === 'file' ? null : current)}><summary>ファイル</summary><div className="menu-pop"><button type="button" onClick={() => { setOpenMenu(null); runSnapshotAction(onSaveSnapshot); }}>スナップショット保存</button><span>JSON/PDF/GLBは「出力」タブ</span></div></details>
          <details className="app-menu" open={openMenu === 'edit'} onToggle={(event) => setOpenMenu(event.currentTarget.open ? 'edit' : (current) => current === 'edit' ? null : current)}><summary>編集</summary><div className="menu-pop"><button type="button" disabled={!canUndo} onClick={() => { onUndo(); setOpenMenu(null); }}>元に戻す <kbd>Ctrl+Z</kbd></button><button type="button" disabled={!canRedo} onClick={() => { onRedo(); setOpenMenu(null); }}>やり直す <kbd>Ctrl+Y</kbd></button></div></details>
          <details className="app-menu" open={openMenu === 'view'} onToggle={(event) => setOpenMenu(event.currentTarget.open ? 'view' : (current) => current === 'view' ? null : current)}><summary>表示</summary><div className="menu-pop">{viewButtons.map((item) => <button type="button" key={item.mode} aria-current={viewMode === item.mode ? 'true' : undefined} onClick={() => { onViewMode(item.mode); setOpenMenu(null); }}>{item.label}ビュー</button>)}</div></details>
        </nav>
      </div>
      <div className="header-actions">
        <div className="interaction-cluster">
          <div
            className="tool-group interaction-switch"
            role="group"
            aria-label="操作モード。左右矢印キーで切り替え"
            onKeyDown={(event) => moveWithinGroup(event, ['editing', 'viewing'] as const, displayInteractionMode, requestInteractionMode)}
          >
            <button
              type="button"
              data-group-value="editing"
              className={displayInteractionMode === 'editing' ? 'interaction-button editing active' : 'interaction-button editing'}
              aria-pressed={displayInteractionMode === 'editing'}
              aria-describedby="interaction-mode-status"
              tabIndex={displayInteractionMode === 'editing' ? 0 : -1}
              title="編集モード：設計を編集できます。実描画品質は3D画面で確認してください"
              onClick={() => requestInteractionMode('editing')}
            >
              <PencilRuler size={14} aria-hidden="true" />
              <span>編集</span><small>設計・編集</small>
            </button>
            <button
              type="button"
              data-group-value="viewing"
              className={displayInteractionMode === 'viewing' ? 'interaction-button viewing active' : 'interaction-button viewing'}
              aria-pressed={displayInteractionMode === 'viewing'}
              aria-describedby="interaction-mode-status"
              tabIndex={displayInteractionMode === 'viewing' ? 0 : -1}
              title="閲覧モード：設計データを編集から保護します。実描画品質は3D画面で確認してください"
              onClick={() => requestInteractionMode('viewing')}
            >
              <Eye size={14} aria-hidden="true" />
              <span>閲覧</span><small>編集保護</small>
            </button>
          </div>
          <div
            id="interaction-mode-status"
            className={`interaction-mode-status ${displayInteractionMode}`}
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            <span className="interaction-mode-dot" aria-hidden="true" />
            <span>
              <strong>{displayInteractionMode === 'editing' ? '編集可能' : '編集保護'}</strong>
              <small>品質は3Dで確認</small>
            </span>
          </div>
        </div>
        <div className="tool-group history-controls">
          <button type="button" className="icon-tool" title="元に戻す (Ctrl+Z)" aria-label="元に戻す" aria-keyshortcuts="Control+Z" disabled={!canUndo} onClick={onUndo}>
            <Undo2 size={16} />
          </button>
          <button type="button" className="icon-tool" title="やり直す (Ctrl+Y)" aria-label="やり直す" aria-keyshortcuts="Control+Y" disabled={!canRedo} onClick={onRedo}>
            <Redo2 size={16} />
          </button>
        </div>
        <div className="tool-group snapshot-controls" ref={popRef} style={{ position: 'relative' }}>
          <button
            ref={snapTriggerRef}
            type="button"
            className="icon-tool"
            title="スナップショット"
            aria-label="スナップショット"
            aria-haspopup="dialog"
            aria-expanded={snapOpen}
            aria-controls="snapshot-popover"
            onClick={() => setSnapOpen((open) => !open)}
          >
            <History size={16} />
            {snapshots.length > 0 && <span className="count-badge">{snapshots.length}</span>}
          </button>
          {snapOpen && (
            <div className="popover" id="snapshot-popover" role="dialog" aria-label="スナップショット">
              <button
                type="button"
                className="secondary wide"
                onClick={() => {
                  setSnapOpen(false);
                  runSnapshotAction(onSaveSnapshot);
                }}
              >
                <Camera size={14} /> 現在の状態を保存
              </button>
              <ul className="snapshot-list">
                {snapshots.map((snapshot) => (
                  <li key={snapshot.id}>
                    <button type="button" className="snapshot-item" onClick={() => { setSnapOpen(false); runSnapshotAction(() => onRestoreSnapshot(snapshot.id)); }}>
                      <span>{snapshot.label}</span>
                      <small>{new Date(snapshot.savedAt).toLocaleString('ja-JP')}</small>
                    </button>
                    <button type="button" className="snapshot-delete" title="削除" aria-label={`${snapshot.label}を削除`} onClick={() => { setSnapOpen(false); runSnapshotAction(() => onDeleteSnapshot(snapshot.id)); }}>
                      ×
                    </button>
                  </li>
                ))}
                {snapshots.length === 0 && <li className="empty">保存済みスナップショットはありません</li>}
              </ul>
            </div>
          )}
        </div>
        <div className="tool-group workspace-controls" role="group" aria-label="ワークスペース表示">
          <button
            type="button"
            className={leftPanelOpen && !focusMode ? 'icon-tool active' : 'icon-tool'}
            title={`${leftPanelOpen && !focusMode ? '条件パネルを閉じる' : '条件パネルを開く'} (Alt+[)`}
            aria-label={leftPanelOpen && !focusMode ? '条件パネルを閉じる' : '条件パネルを開く'}
            aria-keyshortcuts="Alt+["
            aria-pressed={leftPanelOpen && !focusMode}
            onClick={onToggleLeftPanel}
          >
            {leftPanelOpen && !focusMode ? <PanelLeftClose size={16} /> : <PanelLeftOpen size={16} />}
          </button>
          <button
            type="button"
            className={rightPanelOpen && !focusMode ? 'icon-tool active' : 'icon-tool'}
            title={`${rightPanelOpen && !focusMode ? '編集パネルを閉じる' : '編集パネルを開く'} (Alt+])`}
            aria-label={rightPanelOpen && !focusMode ? '編集パネルを閉じる' : '編集パネルを開く'}
            aria-keyshortcuts="Alt+]"
            aria-pressed={rightPanelOpen && !focusMode}
            onClick={onToggleRightPanel}
          >
            {rightPanelOpen && !focusMode ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
          </button>
          <button
            type="button"
            className={focusMode ? 'icon-tool active' : 'icon-tool'}
            title={`${focusMode ? '集中表示を終了' : '集中表示'} (Ctrl+Shift+F)`}
            aria-label={focusMode ? '集中表示を終了' : '集中表示'}
            aria-keyshortcuts="Control+Shift+F"
            aria-pressed={focusMode}
            onClick={onToggleFocusMode}
          >
            {focusMode ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
        <div
          className="tool-group view-switch"
          role="group"
          aria-label="ビュー切り替え。左右矢印キーで切り替え"
          onKeyDown={(event) => moveWithinGroup(event, ['plan', 'split', 'three'] as const, viewMode, onViewMode)}
        >
          {viewButtons.map((item) => (
            <button
              key={item.mode}
              type="button"
              data-group-value={item.mode}
              className={viewMode === item.mode ? 'view-button active' : 'view-button'}
              aria-pressed={viewMode === item.mode}
              aria-keyshortcuts={item.mode === 'plan' ? 'Alt+1' : item.mode === 'split' ? 'Alt+2' : 'Alt+3'}
              tabIndex={viewMode === item.mode ? 0 : -1}
              onClick={() => onViewMode(item.mode)}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
