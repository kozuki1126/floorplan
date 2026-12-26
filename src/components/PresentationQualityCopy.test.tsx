import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Header } from './Header';
import { ExportPanel, downloadCurrentThreeViewPng } from './ExportPanel';
import { createDefaultProject } from '../data/templates';
import { makeDocument } from '../lib/storage';

describe('viewing mode is editing protection, not a render-quality promise', () => {
  it.each(['editing', 'viewing'] as const)('never advertises unconfirmed quality for %s', interactionMode => {
    const noop = vi.fn();
    const markup = renderToStaticMarkup(<Header
      projectName="QA" canUndo={false} canRedo={false}
      interactionMode={interactionMode} viewMode="three" leftPanelOpen={false}
      rightPanelOpen={true} focusMode={false} snapshots={[]}
      onUndo={noop} onRedo={noop} onInteractionMode={noop} onViewMode={noop}
      onToggleLeftPanel={noop} onToggleRightPanel={noop} onToggleFocusMode={noop}
      onSaveSnapshot={noop} onRestoreSnapshot={noop} onDeleteSnapshot={noop}
    />);
    expect(markup).not.toContain('高品質');
    expect(markup).not.toContain('軽量描画');
    expect(markup).toContain('<span>閲覧</span><small>編集保護</small>');
    expect(markup).toContain('<small>品質は3Dで確認</small>');
    expect(markup).toContain('実描画品質は3D画面で確認してください');
    expect(markup).toContain(interactionMode === 'viewing' ? '<strong>編集保護</strong>' : '<strong>編集可能</strong>');
    expect(markup).toMatch(new RegExp(`data-group-value="${interactionMode}"[^>]*aria-pressed="true"[^>]*tabindex="0"`));
  });

  it('direct 3D PNG advertises that lightweight or proxy imagery may be included', () => {
    const doc = makeDocument(createDefaultProject('retail'), [], [], []);
    const markup = renderToStaticMarkup(<ExportPanel
      document={doc} activeLevelId={doc.levels[0]!.id}
      validation={{ score: 100, issues: [] }}
      requestGlb={vi.fn()} requestThreePng={vi.fn()} onImport={vi.fn()}
    />);
    expect(markup).toContain('<span data-role="standard-export-format">3DビューPNG</span><small data-role="standard-export-metadata">現在の3D視点画像・軽量／代理表示の場合あり</small>');
    expect(markup).toContain('<span data-role="standard-export-format">GLB 3Dモデル</span><small data-role="standard-export-metadata">単位m・内蔵実寸モデルは表示LODに関わらず近景原本</small>');
  });

  it('downloads original PNG Blob and filename unchanged while returning an explicit unconfirmed-quality warning', async () => {
    const original = new Blob([new Uint8Array([137,80,78,71])], { type: 'image/png' });
    const request = vi.fn(async () => original);
    const save = vi.fn();
    const result = await downloadCurrentThreeViewPng(request, 'QA_3d.png', save);
    expect(request).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledExactlyOnceWith(original, 'QA_3d.png');
    expect(result).toContain('警告: 描画品質は未確認');
    expect(result).toContain('軽量・代理表示の場合があります');
  });

  it('does not report or download a successful PNG when capture failed', async () => {
    const save = vi.fn();
    await expect(downloadCurrentThreeViewPng(async () => { throw new Error('capture failed'); }, 'QA_3d.png', save)).rejects.toThrow('capture failed');
    expect(save).not.toHaveBeenCalled();
  });
});
