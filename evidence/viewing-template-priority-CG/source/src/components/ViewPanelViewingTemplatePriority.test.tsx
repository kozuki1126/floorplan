import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it,vi} from 'vitest';
import {ViewPanel} from './ViewPanel';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from '../lib/storage';

describe('viewing-only task-first display templates',()=>{
 const doc=makeDocument(createDefaultProject('restaurant'),[],[],[]);
 const render=(readOnly:boolean)=>{
  const level=doc.levels[0]!,noop=vi.fn();
  const html=renderToStaticMarkup(<ViewPanel readOnly={readOnly} project={doc.project} levels={[level]} verticalConnections={[]} activeLevelId={level.id}
   onActiveLevel={noop} assets={[]} underlays={[]} settings={doc.viewSettings} onUpdate={noop} onTemplate={noop}
   walkthroughSidecar={<section data-test-walkthrough-sidecar>動画計画参考</section>}
   onImportAsset={async()=>{}} modelImportDisabled={true} assetUsage={{}} onAssignModelAsset={noop} onDeleteModelAsset={async()=>false}
   onUpdateUnderlay={noop} onDeleteUnderlay={noop} onAddLevel={noop} onUpdateLevel={noop}
   onAddVerticalConnection={noop} onUpdateVerticalConnection={noop} onDeleteVerticalConnection={noop}/>);
  expect(noop).not.toHaveBeenCalled();
  return html;
 };
 it.each([false,true])('keeps one template group and original section semantics (readOnly=%s)',readOnly=>{
  const html=render(readOnly),template=html.indexOf('data-role="view-template-controls"'),floor=html.indexOf('階・基準高さ'),facade=html.indexOf('data-role="facade-elevation-summary"'),vertical=html.indexOf('aria-label="階間接続"'),sidecar=html.indexOf('data-test-walkthrough-sidecar');
  expect(template).toBeGreaterThan(-1);expect(html.split('data-role="view-template-controls"')).toHaveLength(2);
  expect(floor).toBeGreaterThan(-1);expect(floor).toBeLessThan(facade);expect(facade).toBeLessThan(vertical);expect(vertical).toBeLessThan(sidecar);
  expect(template).toBeLessThan(sidecar);
  if(readOnly){
   expect(template).toBeLessThan(floor);
   const notice=html.slice(html.indexOf('class="mode-readonly-notice"'),template);
   expect(notice).toContain('aria-hidden="true">閲覧・編集保護｜表示・カメラ設定のみ');
   expect(notice).toContain('class="sr-only">閲覧モード中です。表示・カメラ設定だけを変更でき、階・開口・アセットなどの設計データは保護されます。');
  }else{
   expect(vertical).toBeLessThan(template);expect(html).not.toContain('class="mode-readonly-notice"');
  }
  const block=html.slice(template,html.indexOf('</section>',template));
  for(const label of ['作業','調整','プレゼン','歩行'])expect(block.split('>'+label+'</button>')).toHaveLength(2);
  expect((block.match(/aria-pressed="true"/g)??[])).toHaveLength(1);
  expect((block.match(/aria-pressed="false"/g)??[])).toHaveLength(3);
  expect(block).not.toContain('disabled=""');
  for(const label of ['投影方式','露出','影','輪郭','グリッド'])expect(block).toContain(label);
  // All original design controls remain in their existing section, protected in viewing.
  expect(html).toContain('aria-label="階を追加"');expect(html).toContain('aria-label="編集する階"');expect(html).toContain('data-role="level-attributes-disclosure"');
 });
});
