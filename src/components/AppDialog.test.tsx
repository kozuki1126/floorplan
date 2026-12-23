import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { AppDialogPanel } from './AppDialog';

const productionSources = import.meta.glob(
  ['../**/*.ts', '../**/*.tsx', '!../**/*.test.ts', '!../**/*.test.tsx'],
  { eager: true, query: '?raw', import: 'default' },
) as Record<string, string>;

describe('application dialog contract', () => {
  it('renders a labelled modal with explicit impact and recovery copy', () => {
    const markup = renderToStaticMarkup(
      <AppDialogPanel
        pending={{
          id: 7,
          request: {
            kind: 'confirm',
            title: '完全に削除しますか？',
            message: '対象アセットを削除します。',
            impact: '参照できなくなります。',
            recovery: 'この操作はUndoできません。',
            tone: 'danger',
            confirmLabel: '完全に削除',
          },
        }}
        onSettle={vi.fn()}
      />,
    );

    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('aria-modal="true"');
    expect(markup).toContain('aria-labelledby="app-dialog-title-7"');
    expect(markup).toContain('aria-describedby="app-dialog-description-7 app-dialog-impact-7"');
    expect(markup).toContain('id="app-dialog-impact-7"');
    expect(markup).toContain('app-dialog-danger');
    expect(markup).toContain('<dt>影響</dt>');
    expect(markup).toContain('<dt>復旧</dt>');
    expect(markup).toContain('キャンセル');
    expect(markup).toContain('完全に削除');
    expect(markup.indexOf('キャンセル')).toBeLessThan(markup.lastIndexOf('完全に削除'));
  });

  it('exposes prompt validation and a finite input length', () => {
    const markup = renderToStaticMarkup(
      <AppDialogPanel
        pending={{
          id: 8,
          request: {
            kind: 'prompt',
            title: 'スナップショットを保存',
            message: '復元ポイントへ名前を付けます。',
            fieldLabel: 'スナップショット名',
            required: true,
            maxLength: 80,
            confirmLabel: '保存',
          },
        }}
        onSettle={vi.fn()}
      />,
    );

    expect(markup).toContain('aria-invalid="true"');
    expect(markup).toContain('aria-describedby="app-dialog-validation-8"');
    expect(markup).toContain('aria-errormessage="app-dialog-validation-8"');
    expect(markup).toContain('maxLength="80"');
    expect(markup).toContain('スナップショット名を入力してください。');
    expect(markup).toContain('disabled=""');
  });

  it('announces supplemental detail and labels a neutral confirmation as a confirmation', () => {
    const markup = renderToStaticMarkup(
      <AppDialogPanel
        pending={{
          id: 9,
          request: {
            kind: 'confirm',
            title: '表示を切り替えますか？',
            message: '現在の表示設定を切り替えます。',
            detail: '設計データは変更されません。',
            recovery: '同じ操作で元へ戻せます。',
          },
        }}
        onSettle={vi.fn()}
      />,
    );

    expect(markup).toContain('aria-describedby="app-dialog-description-9 app-dialog-detail-9 app-dialog-impact-9"');
    expect(markup).toContain('id="app-dialog-detail-9"');
    expect(markup).toContain('>確認<');
    expect(markup).not.toContain('>入力<');
  });

  it('contains no browser-native alert, confirm, or prompt calls in production source', () => {
    const nativeCall = /(?:^|[^\w$.])(?:(?:window|globalThis)\.)?(alert|confirm|prompt)\s*\(/gm;
    const violations = Object.entries(productionSources).flatMap(([file, source]) => (
      [...source.matchAll(nativeCall)].map((match) => `${file}:${match[1]}`)
    ));

    expect(violations).toEqual([]);
  });
});
