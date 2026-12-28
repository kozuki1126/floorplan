import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Header } from './Header';

describe('Header responsive contract', () => {
  it('keeps all view choices semantic while their labels remain single-line', () => {
    const noop = vi.fn();
    const markup = renderToStaticMarkup(<Header
      projectName="Responsive storefront"
      canUndo
      canRedo
      interactionMode="editing"
      viewMode="split"
      leftPanelOpen
      rightPanelOpen
      focusMode={false}
      snapshots={[]}
      onUndo={noop}
      onRedo={noop}
      onInteractionMode={noop}
      onViewMode={noop}
      onToggleLeftPanel={noop}
      onToggleRightPanel={noop}
      onToggleFocusMode={noop}
      onSaveSnapshot={noop}
      onRestoreSnapshot={noop}
      onDeleteSnapshot={noop}
    />);

    expect(markup).toContain('aria-label="ビュー切り替え。左右矢印キーで切り替え"');
    expect(markup).toContain('data-group-value="plan"');
    expect(markup).toContain('data-group-value="split"');
    expect(markup).toContain('data-group-value="three"');
    expect(markup).toContain('aria-pressed="true" aria-keyshortcuts="Alt+2"');
    expect(markup).toContain('分割');

    const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.view-button\s*\{[\s\S]*?flex:\s*0 0 auto;[\s\S]*?white-space:\s*nowrap;/);
    expect(css).toMatch(/\.app-menu summary\s*\{[\s\S]*?white-space:\s*nowrap;/);
  });

  it('applies the 768px menu override after the desktop menu rule and preserves the 390px icon mode', () => {
    const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
    const desktopMenuRule = css.lastIndexOf('.menu-bar {', css.indexOf('@media (max-width: 880px)', css.indexOf('.app-menu summary')));
    const compactStart = css.indexOf('@media (max-width: 880px)', desktopMenuRule);
    const compactEnd = css.indexOf('@media (max-width: 1280px)', compactStart);
    const compact = css.slice(compactStart, compactEnd);
    const phoneStart = css.indexOf('@media (max-width: 480px)', compactEnd);
    const phoneEnd = css.indexOf('@media (prefers-reduced-motion: reduce)', phoneStart);
    const phone = css.slice(phoneStart, phoneEnd);

    expect(desktopMenuRule).toBeGreaterThanOrEqual(0);
    expect(compactStart).toBeGreaterThan(desktopMenuRule);
    expect(compact).toMatch(/\.app-header \.menu-bar\s*\{[\s\S]*?display:\s*none;/);
    expect(compact).toMatch(/\.header-actions\s*\{[\s\S]*?min-width:\s*0;[\s\S]*?justify-content:\s*flex-end;/);
    expect(compact).toMatch(/\.history-controls\s*\{[\s\S]*?display:\s*none;/);
    expect(compact).toMatch(/\.view-button\s*\{[\s\S]*?padding-inline:\s*7px;/);
    expect(phone).toMatch(/\.app-header \.brand\s*\{[\s\S]*?display:\s*none;/);
    expect(phone).toMatch(/\.view-button\s*\{[\s\S]*?font-size:\s*0;/);
    expect(phone).toMatch(/\.app-header\s*\{[\s\S]*?height:\s*auto;[\s\S]*?min-height:\s*100px;/);
    expect(phone).toMatch(/\.header-actions\s*\{[\s\S]*?display:\s*grid;[\s\S]*?grid-template-columns:\s*max-content max-content max-content;[\s\S]*?width:\s*100%;/);
    expect(phone).toContain("'interaction interaction view'");
    expect(phone).toContain("'history snapshot workspace'");
    expect(phone).toMatch(/\.history-controls\s*\{[\s\S]*?display:\s*flex;[\s\S]*?grid-area:\s*history;/);
    expect(phone).toMatch(/\.popover\s*\{[\s\S]*?top:\s*104px;/);
  });

  it('compacts only desktop duplicate mode sublabels without changing accessible names or mobile touch contracts', () => {
    const source=readFileSync(new URL('./Header.tsx',import.meta.url),'utf8');
    const compact=readFileSync(new URL('./HeaderInteractionModeCompact.css',import.meta.url),'utf8');
    const css=readFileSync(new URL('../styles.css',import.meta.url),'utf8');
    expect(source).toContain("import './HeaderInteractionModeCompact.css';");
    expect(source).toContain('<span>編集</span><small>設計・編集</small>');
    expect(source).toContain('<span>閲覧</span><small>編集保護</small>');
    expect(source).toContain('<small>品質は3Dで確認</small>');
    expect(compact).toMatch(/@media\s*\(min-width:\s*1181px\)/);
    expect(compact).toMatch(/\.app-header \.interaction-switch \.interaction-button\s*\{[^}]*position:\s*relative;[^}]*display:\s*flex;[^}]*min-width:\s*64px;/);
    expect(compact).toMatch(/\.app-header \.interaction-switch \.interaction-button span\s*\{[^}]*font-size:\s*12\.5px;/);
    const sublabel=compact.match(/\.app-header \.interaction-switch \.interaction-button small\s*\{[^}]*\}/)?.[0]??'';
    expect(sublabel).toContain('position: absolute;');
    expect(sublabel).toContain('width: 1px;');
    expect(sublabel).toContain('height: 1px;');
    expect(sublabel).toContain('clip: rect(0, 0, 0, 0);');
    expect(sublabel.replace(/\/\*[\s\S]*?\*\//g,'')).not.toMatch(/display:\s*none|visibility:\s*hidden/);
    expect(compact.replace(/\/\*[\s\S]*?\*\//g,'')).not.toMatch(/interaction-mode-status|pointer-events|display:\s*none|visibility:\s*hidden/);
    const coarse=css.slice(css.indexOf('@media (pointer: coarse)'));
    expect(coarse).toMatch(/\.interaction-button\s*\{[^}]*min-height:\s*44px;/);
  });

  it('closes the snapshot popover and restores focus after destructive snapshot actions settle', () => {
    const source = readFileSync(new URL('./Header.tsx', import.meta.url), 'utf8');
    const deleteActionStart = source.indexOf('className="snapshot-delete"');
    const deleteActionEnd = source.indexOf('</button>', deleteActionStart);
    const deleteAction = source.slice(deleteActionStart, deleteActionEnd);

    expect(deleteActionStart).toBeGreaterThanOrEqual(0);
    expect(deleteAction).toContain('setSnapOpen(false)');
    expect(deleteAction).toContain('runSnapshotAction(() => onDeleteSnapshot(snapshot.id))');
  });
});
