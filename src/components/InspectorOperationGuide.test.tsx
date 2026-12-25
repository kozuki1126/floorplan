import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {InspectorOperationGuide} from './InspectorOperationGuide';

const editing=[
 'クリックで選択、ドラッグで移動',
 'ゾーン角のハンドルで寸法変更',
 '外/O・穴/H: 現在階へ外周/中庭を作図（Enter確定 / Backspace / Esc）',
 '◇またはB: 建物外形編集（Shift直交 / Ctrl・Cmd平行 / 両方で15°）',
 '矢印キー: 微移動（Shiftで5倍）',
 'R: 什器を30°回転',
 'Ctrl+D: 複製 / Delete: 削除',
 'Ctrl+Z / Ctrl+Y: 元に戻す / やり直す',
 'ホイール: ズーム / Alt+ドラッグ: パン',
];
const viewing=['クリックで要素を選択し、プロパティを確認','プリセットは検索・カテゴリで絞り込み可能','ホイール: ズーム / Alt+ドラッグ: パン'];
describe('no-selection native guide disclosure',()=>{
 it.each([[false,'操作ガイド（ショートカット）',editing],[true,'閲覧ガイド',viewing]] as const)('starts collapsed with complete original mode-specific help (%s)',(readOnly,label,expected)=>{
  const html=renderToStaticMarkup(<InspectorOperationGuide readOnly={readOnly}/>);
  expect(html).toContain('<details class="panel-disclosure inspector-operation-guide" data-role="inspector-operation-guide">');
  expect(html).not.toMatch(/<details[^>]*\bopen(?:=|\s|>)/);
  expect(html).toContain('<summary style="min-height:44px"><span>'+label+'</span></summary>');
  expect(html).toContain('<div class="panel-disclosure-content"><ul class="help-list">');
  expect([...html.matchAll(/<li>(.*?)<\/li>/g)].map(m=>m[1])).toEqual(expected);
  expect(html).not.toContain('aria-hidden');expect(html).not.toContain('tabindex');expect(html).not.toContain('<button');
 });
});
