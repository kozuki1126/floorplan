import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {compactThreeQualityFallbackLabel,ThreeQualityFallbackStatus} from './ThreePreview';
const software='この描画環境では高品質を安全に準備できないため、軽量表示を継続しています。';
const stabilization='描画プログラムの安定確認が完了しなかったため、安全な軽量表示を継続しています。';
const candidate='高品質候補を安全に確定できなかったため、軽量表示を継続しています。';
describe('3D quality fallback compact presentation (no render policy change)',()=>{
 it.each([[software,true,'軽量表示・GPU未認証'],[software,false,'軽量表示・環境未確認'],[stabilization,true,'軽量表示・安定未確認・GPU未認証'],[stabilization,false,'軽量表示・安定未確認'],[candidate,true,'軽量表示・品質未確定・GPU未認証'],[candidate,false,'軽量表示・品質未確定']] as const)('%s: exact known reason, safe label, original detail and native disclosure',(notice,isSoftware,label)=>{
  expect(compactThreeQualityFallbackLabel(notice,isSoftware)).toBe(label);
  const markup=renderToStaticMarkup(<ThreeQualityFallbackStatus notice={notice} software={isSoftware}/>);
  expect(markup).toContain(`data-quality-fallback-notice="${isSoftware?'software-webgl':'candidate-validation'}"`);
  expect(markup).toContain('role="status" aria-live="polite" aria-atomic="true"');
  expect(markup).toContain(`<span aria-hidden="true">${label}</span><span class="sr-only">${notice}`);
  expect(markup).toContain('<details data-quality-fallback-details="true"');
  expect(markup).toContain('aria-label="描画状態の詳細"');
  expect(markup).toContain('min-width:44px;min-height:44px');
  expect(markup).toContain(`<p style="margin:0">${notice}</p>`);
  expect(markup).not.toMatch(/<details[^>]*\bopen(?:=|\s|>)/);
  if(isSoftware)expect(markup).toContain('GPU性能・高品質描画は未認証です。');
 });
 it('unknown or future warning remains visibly full, not hidden by a speculative short label',()=>{
  const future='将来の描画警告・個別条件を確認してください。';
  expect(compactThreeQualityFallbackLabel(future,true)).toBeNull();
  const markup=renderToStaticMarkup(<ThreeQualityFallbackStatus notice={future} software/>);
  expect(markup).toContain(future);expect(markup).toContain('data-quality-fallback-notice="software-webgl"');
  expect(markup).not.toContain('data-quality-fallback-compact');expect(markup).not.toContain('<details');expect(markup).not.toContain('sr-only');
 });
 it('mobile layout hook preserves status-before-detail DOM order and original accessible full copy',()=>{
  const markup=renderToStaticMarkup(<ThreeQualityFallbackStatus notice={software} software/>);
  expect(markup.indexOf('three-quality-fallback-status-slot')).toBeLessThan(markup.indexOf('data-quality-fallback-details="true"'));
  expect(markup).toContain('role="status" aria-live="polite"');expect(markup).toContain(software);expect(markup).toContain('min-width:44px;min-height:44px');
 });
});
