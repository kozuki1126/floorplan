import {describe,expect,it,vi} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createDefaultProject,generateZones} from '../data/templates';
import {Sidebar} from './Sidebar';
import {readFileSync} from 'node:fs';
const css=readFileSync(new URL('./SidebarProjectSummaryCompact.css', import.meta.url), 'utf8');
const normal=createDefaultProject('restaurant');
const p={...normal,frontage:120,depth:120,ceilingHeight:12,expectedCustomers:100000,staffCount:1000,facade:{...normal.facade!,style:'industrial' as const,materialPreset:'brushed-metal' as const,targetGlazingRatio:.92}};
const zones=generateZones(normal);
function render(readOnly=false,sharedStructureReadOnly=false){
 const cb=vi.fn(),before=JSON.stringify([p,zones]);
 const html=renderToStaticMarkup(<Sidebar project={p} zones={zones} selection={null} readOnly={readOnly} sharedStructureReadOnly={sharedStructureReadOnly} lockedLevelNames={sharedStructureReadOnly?['参考ロック階']:[]} onUpdateProject={cb} onGenerate={cb} onGenerateArchitecture={cb} onAutoFixtures={cb} onAddZone={cb} onSelect={cb}/>);
 expect(cb).not.toHaveBeenCalled();expect(JSON.stringify([p,zones])).toBe(before);return html;
}
describe('only the three persistent summary rows',()=>{
 it('keeps visible maximum readouts, old full accessible heading contents and native closed details',()=>{
  const html=render();
  const starts=Array.from(html.matchAll(/<details class="panel-disclosure project-summary-compact"[^>]*>/g),m=>m[0]);
  expect(starts).toHaveLength(3);expect(starts.every(x=>!x.includes(' open=""'))).toBe(true);
  expect(starts.map(x=>x.match(/data-role="([^"]+)"/)?.[1])).toEqual(['project-building-summary','facade-design-panel','project-operations-summary']);
  expect(html).toContain('<span class="project-summary-long project-summary-ax">建物・図面設定</span><span class="project-summary-short" aria-hidden="true">建物・図面</span>');
  expect(html).toContain('<span class="project-summary-long project-summary-ax">運用・予算・メモ</span><span class="project-summary-short" aria-hidden="true">運用・予算</span>');
  expect(html).toContain('120 × 120 m · H 12 m');expect(html).toContain('来店 100000人/日 · 1000名');
  expect(html).toContain('aria-label="外観・ファサード：インダストリアル · ヘアライン金属 · ガラス 92%"');
  expect(html).toContain('title="インダストリアル · ヘアライン金属 · ガラス 92%"');
  expect(html).toMatch(/data-role="facade-compact-summary"[^>]*>ガラス92% · 工業調 · ヘアライン金属<\/span>/);
  expect(html).toContain('<span class="project-summary-long">外観・ファサード</span><span class="project-summary-short" aria-hidden="true">ファサード</span>');expect(html).toContain('<span>配置・生成</span>');expect(html).toContain('用途の凡例');
  for(const label of ['間口','奥行','天井高','床レベル','主通路','床仕上げ','外形壁','意匠スタイル','外装材プリセット','来店/日','スタッフ','予算','条件メモ'])expect(html).toContain(label);
  expect(html.match(/data-zone-id=/g)).toHaveLength(zones.length);
 });
 it('locked and shared warnings and protected fields remain outside the compact preview',()=>{
  const locked=render(true);expect(locked).toContain('この階はロック中です。閲覧と選択のみ行えます。');expect(locked).toMatch(/<fieldset[^>]*class="panel-block"[^>]*disabled=""/);
  const shared=render(false,true);expect(shared).toContain('id="shared-structure-lock-hint"');expect(shared).toContain('参考ロック階');
  const frontage=shared.match(/<input[^>]*data-project-field="frontage"[^>]*>/)?.[0];expect(frontage).toContain('disabled=""');
  const operations=shared.match(/<summary>[\s\S]*?運用・予算・メモ[\s\S]*?<\/summary>/);expect(operations).toBeTruthy();
 });
 it('preserves native Space toggle by isolating both project summaries from global canvas pan',()=>{
  const source=readFileSync(new URL('./Sidebar.tsx', import.meta.url),'utf8');
  expect(source).toContain('{project.frontage} × {project.depth} m · H {project.ceilingHeight} m');
  expect(source).toContain('来店 {project.expectedCustomers}人/日 · {project.staffCount}名');
  expect(source).not.toContain('const buildingSummary');expect(source).not.toContain('const operationsSummary');
  for(const role of ['project-building-summary','project-operations-summary']){
   const at=source.indexOf('data-role="'+role+'"');
   expect(at).toBeGreaterThan(-1);
   const summary=source.slice(at,source.indexOf('</summary>',at));
   expect(summary).toContain("onKeyDown={(event) => { if (event.code === 'Space') event.stopPropagation(); }}");
   expect(summary).not.toContain('preventDefault');
  }
 });
 it('uses only locally scoped 44px minimum and never ellipsis or hidden overflow',()=>{
  expect(css).toContain('.sidebar .project-summary-compact > summary');expect(css).toContain('min-height: 44px');expect(css).toContain('grid-template-columns: max-content minmax(0, 1fr) auto');
  expect(css).toContain('@media (max-width: 480px), (min-width: 1281px)');
  const tablet=css.slice(0,css.indexOf('@media (max-width: 480px)'));expect(tablet).toContain('.project-summary-short');expect(tablet).toContain('display: none');expect(tablet).not.toContain('.project-summary-long');expect(tablet).not.toContain('position:');expect(tablet).not.toContain('grid-template-columns');expect(tablet).not.toContain('font-size');
  const visibleValue=css.slice(css.indexOf('.sidebar .project-summary-compact > summary > .disclosure-summary-value'));
  expect(visibleValue).toContain('white-space: normal');expect(visibleValue).toContain('overflow-wrap: anywhere');expect(visibleValue).toContain('overflow: visible');expect(visibleValue).toContain('text-overflow: clip');expect(visibleValue).not.toContain('overflow: hidden');expect(visibleValue).not.toContain('ellipsis');
  const axOnly=css.slice(css.indexOf('/* Match the existing global sr-only rule'),css.indexOf('  .sidebar .project-summary-compact > summary {',css.indexOf('/* Match the existing global sr-only rule')));
  expect(axOnly).toContain('.project-summary-long.project-summary-ax');expect(axOnly).toContain('clip: rect(0, 0, 0, 0) !important');
 });
});
