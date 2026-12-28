import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it,vi} from 'vitest';
import {ExportPanel} from './ExportPanel';
import {makeDocument} from '../lib/storage';
import {createDefaultProject} from '../data/templates';
import {BUSINESS_SAMPLE_CHOICES} from '../lib/businessSampleLibrary';

describe('Alternate sample load disclosure, not an output change',()=>{
 it.each([false,true])('keeps JSON import external, original choices and warning ahead of guarded action (readOnly=%s)',readOnly=>{
  const doc=makeDocument(createDefaultProject('retail'),[],[],[]),before=JSON.stringify(doc),noop=vi.fn();
  const html=renderToStaticMarkup(createElement(ExportPanel,{document:doc,activeLevelId:doc.levels[0]!.id,validation:{score:100,issues:[]},requestGlb:noop,requestThreePng:noop,onImport:noop,readOnly}));
  const start=html.indexOf('data-role="business-sample-disclosure"'),end=html.indexOf('</details>',start),summaryEnd=html.indexOf('</summary>',start);
  expect(start).toBeGreaterThan(0);expect(end).toBeGreaterThan(summaryEnd);expect(summaryEnd).toBeGreaterThan(start);
  expect(html.match(/<details[^>]*data-role="business-sample-disclosure"[^>]*>/)?.[0]).not.toContain('open=""');
  const summary=html.slice(start,summaryEnd),body=html.slice(summaryEnd,end),outside=html.slice(0,start);
  expect(summary).toContain('業態別設計サンプル（'+BUSINESS_SAMPLE_CHOICES.length+'件）');
  expect(summary).toContain('全体置換・Undo消失／先に保存');expect(summary).toContain('法令・施工・実測未確認');
  expect(summary).not.toContain('<select');expect(summary).not.toContain('<button');
  expect(outside).toContain('JSONを読み込む');expect(outside).toContain('floorplan v2 / 旧StoreDraft Studio形式のJSONに対応しています。');
  expect(body.match(/<option /g)).toHaveLength(BUSINESS_SAMPLE_CHOICES.length);
  for(const x of BUSINESS_SAMPLE_CHOICES)expect(body).toContain('value="'+x.id+'"');
  const x=BUSINESS_SAMPLE_CHOICES[0]!;
  expect(body).toContain('初期サンプル: '+x.footprintMm[0]/1000+' × '+x.footprintMm[1]/1000+' m／登録什器 '+x.fixtureCount+' 件／未配置・要調査 '+x.gapCount+' 件。未配置は設備や見積数量に含めません。');
  const warning=body.match(/<p class="hint business-sample-warning" id="([^"]+)">全体置換・元のUndo履歴は失われます。先にJSONやスナップショットを保存してください。法令・施工・実測未確認の設計例です。<\/p>/)!;
  expect(warning).not.toBeNull();
  const action=body.match(/<button[^>]*aria-label="選択中の業態サンプルを読み込む"[^>]*>/)![0]!;
  expect(body.indexOf(warning[0])).toBeLessThan(body.indexOf(action));
  expect(action).toContain('aria-describedby="'+warning[1]+'"');
  expect(action.includes('disabled=""')).toBe(readOnly);
  const select=body.match(/<select[^>]*aria-label="業態別設計サンプル"[^>]*>/)![0]!;
  expect(select.includes('disabled=""')).toBe(readOnly);
  expect(html.slice(end)).toContain('data-role="standard-plan-exports"');
  expect(JSON.stringify(doc)).toBe(before);expect(noop).not.toHaveBeenCalled();
 });
});
