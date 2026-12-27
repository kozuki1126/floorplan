import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it,vi} from 'vitest';
import {ViewPanel} from './ViewPanel';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from '../lib/storage';
import type {ViewMode} from '../types';

describe('plan viewing only task-first display templates',()=>{
 const doc=makeDocument(createDefaultProject('restaurant'),[],[],[]);
 const render=(readOnly:boolean,viewMode?:ViewMode)=>{
  const level=doc.levels[0]!,noop=vi.fn();
  const html=renderToStaticMarkup(<ViewPanel readOnly={readOnly} viewMode={viewMode} project={doc.project} levels={[level]} verticalConnections={[]} activeLevelId={level.id}
   onActiveLevel={noop} assets={[]} underlays={[]} settings={doc.viewSettings} onUpdate={noop} onTemplate={noop}
   walkthroughSidecar={<section data-test-walkthrough-sidecar>動画計画参考</section>}
   onImportAsset={async()=>{}} modelImportDisabled={true} assetUsage={{}} onAssignModelAsset={noop} onDeleteModelAsset={async()=>false}
   onUpdateUnderlay={noop} onDeleteUnderlay={noop} onAddLevel={noop} onUpdateLevel={noop}
   onAddVerticalConnection={noop} onUpdateVerticalConnection={noop} onDeleteVerticalConnection={noop}/>);
  expect(noop).not.toHaveBeenCalled();return html;
 };
 it.each([false,true])('preserves all original design/template controls, plan only prioritized in viewer (readOnly=%s)',readOnly=>{
  const html=render(readOnly,'plan'),template=html.indexOf('表示テンプレート'),floor=html.indexOf('階・基準高さ'),facade=html.indexOf('data-role="facade-elevation-summary"'),vertical=html.indexOf('aria-label="階間接続"'),sidecar=html.indexOf('data-test-walkthrough-sidecar');
  expect(template).toBeGreaterThan(-1);expect(html.split('表示テンプレート')).toHaveLength(2);
  expect(floor).toBeGreaterThan(-1);expect(floor).toBeLessThan(facade);expect(facade).toBeLessThan(vertical);expect(vertical).toBeLessThan(sidecar);expect(template).toBeLessThan(sidecar);
  if(readOnly){
   expect(template).toBeLessThan(floor);const notice=html.slice(html.indexOf('class="mode-readonly-notice"'),template);
   expect(notice).toContain('aria-hidden="true">閲覧・編集保護｜表示・カメラ設定のみ');
   expect(notice).toContain('class="sr-only">閲覧モード中です。表示・カメラ設定だけを変更でき、階・開口・アセットなどの設計データは保護されます。');
  }else{expect(vertical).toBeLessThan(template);expect(html).not.toContain('class="mode-readonly-notice"');}
  const block=html.slice(template,html.indexOf('</section>',template));
  for(const label of ['作業','調整','プレゼン','歩行'])expect(block.split('>'+label+'</button>')).toHaveLength(2);
  expect((block.match(/aria-pressed="true"/g)??[])).toHaveLength(1);expect((block.match(/aria-pressed="false"/g)??[])).toHaveLength(3);expect(block).not.toContain('disabled=""');
  for(const label of ['投影方式','露出','影','輪郭','グリッド'])expect(block).toContain(label);
  expect(html).toContain('aria-label="階を追加"');expect(html).toContain('aria-label="編集する階"');expect(html).toContain('data-role="level-attributes-disclosure"');
 });
 it('uses one stable React key for the same relocated template section without adding DOM attributes',()=>{
  const source=readFileSync(new URL('./ViewPanel.tsx',import.meta.url),'utf8');
  expect(source.match(/key="display-template-controls"/g)).toHaveLength(1);
  expect(source).toContain('const displayTemplateControls = (\n      <section key="display-template-controls"');
  expect(render(true,'plan')).not.toContain('display-template-controls');
  expect(render(true,'three')).not.toContain('display-template-controls');
 });
 it('exact legacy markup in explicit 3D and split viewer, and all editing modes',()=>{
  const legacy=render(true);expect(render(true,'three')).toBe(legacy);expect(render(true,'split')).toBe(legacy);
  expect(legacy).toContain('<p class="mode-readonly-notice" role="status">閲覧モード中です。表示・カメラ設定だけを変更でき、階・開口・アセットなどの設計データは保護されます。</p>');
  expect(legacy.indexOf('aria-label="階間接続"')).toBeLessThan(legacy.indexOf('表示テンプレート'));
  expect(legacy.indexOf('表示テンプレート')).toBeLessThan(legacy.indexOf('data-test-walkthrough-sidecar'));
  const edit=render(false);for(const mode of ['plan','three','split'] as const)expect(render(false,mode)).toBe(edit);
 });
});
