import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {MobileFootprintTools2D,mobileFootprintToolsExpanded} from './MobileFootprintTools2D';
describe('mobile footprint toolbar presentation',()=>{
 it('forces controls open on active draft/shell even without manual opening',()=>{
  expect(mobileFootprintToolsExpanded(false,false)).toBe(false);
  expect(mobileFootprintToolsExpanded(true,false)).toBe(true);
  expect(mobileFootprintToolsExpanded(false,true)).toBe(true);
  expect(mobileFootprintToolsExpanded(true,true)).toBe(true);
 });
 it.each([false,true])('keeps a single set of original child buttons and exact disclosure linkage (active=%s)',active=>{
  const html=renderToStaticMarkup(<MobileFootprintTools2D active={active}><button type="button" aria-label="現在階に外周リングを追加" aria-keyshortcuts="O" disabled={true}>外周</button><button type="button" aria-label="現在階に穴リングを追加" aria-keyshortcuts="H">穴</button><button type="button" aria-label="建物外形をキャンバス編集" aria-keyshortcuts="B">◇</button></MobileFootprintTools2D>);
  const button=html.match(/<button[^>]+mobile-footprint-tools-trigger[^>]*>/)![0];
  expect(button).toContain('aria-expanded="'+active+'"');
  expect(button.includes('disabled=""')).toBe(active);
  expect(button).toContain(active?'外形編集中：外形編集ツール表示中':'外形編集ツールを開く');
  const id=button.match(/aria-controls="([^"]+)"/)![1];
  expect(html).toContain('id="'+id+'" role="group" aria-label="外形編集ツール" class="mobile-footprint-tools-group" data-expanded="'+active+'"');
  for(const key of ['O','H','B'])expect(html.match(new RegExp('aria-keyshortcuts="'+key+'"','g'))).toHaveLength(1);
  expect(html).toContain('aria-keyshortcuts="O" disabled=""');
  expect(html).not.toContain('aria-hidden="true" role="group"');
 });
});
