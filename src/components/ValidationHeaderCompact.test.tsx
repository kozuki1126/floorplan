import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe,expect,it,vi } from 'vitest';
import { ValidationPanel } from './ValidationPanel';
import type { ValidationResult } from '../types';

const longLevel='QA・長い階名・'+'LongLevelNameWithoutSpaces'.repeat(3);
const result:ValidationResult={score:61,issues:[
 {diagnosticId:'source',severity:'error',category:'geometry',ruleId:'geometry.test',message:'閉室・扉・動線を確認',levelId:'l2',sourceSelection:{type:'zone',id:'z2'}},
 {diagnosticId:'level',severity:'warn',category:'experience',ruleId:'experience.test',message:'階全体の条件を確認',levelId:'l2'},
 {diagnosticId:'note',severity:'info',message:'法規・消防等は未確認'}
]};
const render=(pending=false,issues=result.issues)=>{
 const onLocate=vi.fn(),onScopeChange=vi.fn(),onApply=vi.fn();
 const html=renderToStaticMarkup(<ValidationPanel result={{...result,issues}} pending={pending}
    scope={{kind:'active-level',label:'現在階: '+longLevel,levelCount:2}} levelLabels={{l2:longLevel}}
    onScopeChange={onScopeChange} activeIssueId={null} onLocate={onLocate}
    goldenRepair={{mode:'reference-replacement',buildingScore:23,disabled:true,onApply}}/>);
 expect(onLocate).not.toHaveBeenCalled();expect(onScopeChange).not.toHaveBeenCalled();expect(onApply).not.toHaveBeenCalled();
 return html;
};

describe('mobile and desktop validation header, existing controls and score semantics',()=>{
 it('only adds the compact scope class when the existing rule-ID toggle exists and preserves DOM/tab order and full labels',()=>{
  const html=render(),section=html.match(/<section class="panel-block validation-scope-compact"[^>]*>[\s\S]*?<\/section>/)?.[0]??'';
  expect(section).toContain('aria-label="検証範囲"');expect(section).toContain('<h2>検証範囲</h2>');
  expect(section).toContain('現在階: '+longLevel);
  expect(section).toContain('role="group" aria-label="検証範囲を選択"');
  const buttons=section.match(/<button[^>]*>[\s\S]*?<\/button>/g)??[];
  expect(buttons).toHaveLength(3);
  expect(buttons[0]).toContain('aria-label="検証ルールIDを表示"'); expect(buttons[0]).toContain('aria-pressed="false"');
  expect(buttons[1]).toContain('aria-pressed="true">現在階</button>');
  expect(buttons[2]).toContain('aria-pressed="false">全館</button>');
 });
 it('keeps both current scope strings in DOM, complete score and pending live status, warning/repair/Undo and original existing issue/legend',()=>{
  const html=render(true);
  expect(html.match(new RegExp('現在階: '+longLevel,'g'))).toHaveLength(3);
  const scope=html.match(/<section class="panel-block validation-scope-compact"[^>]*>[\s\S]*?<\/section>/)?.[0]??'';
  const score=html.match(/<div class="score-summary"[^>]*>[\s\S]*?<\/div>/)?.[0]??'';
  const basis=html.match(/<p class="hint" data-validation-basis[^>]*>[\s\S]*?<\/p>/)?.[0]??'';
  expect(scope).toContain('現在階: '+longLevel);
  expect(score).toContain('現在階: '+longLevel);
  expect(basis).toContain('現在階: '+longLevel+'を再検証中です。');
  expect(html).toContain('role="status" aria-live="polite" aria-atomic="true"');
  expect(html).toContain('自動検証スコア');expect(html).toContain('再検証中…前回結果を表示');
  expect(html).toContain('score-ring fair');expect(html).toContain('<strong>61</strong>');
  expect(html).toContain('エラー 1 ・ 警告 1 ・ 情報 1 ・ 移動可能 2');
  expect(html).toContain('別案へ置換・現案を自動修正しない');
  expect(html).toContain('全館 23/100');expect(html).toContain('現在の図面内容は自動修正されません。');
  expect(html).toContain('保存して基準案を適用');expect(html).toContain('適用後はUndo');
  expect(html).toContain('data-role="validation-locate-legend"');
  expect(html).toContain('閉室・扉・動線を確認、位置を表示');
  expect(html).toContain('階全体の条件を確認、'+longLevel+'を開く');
  expect(html).toContain('法規・消防・保健所等への適合は有資格者の確認を受けてください。');
 });
 it('does not add the compact class or a new toggle when only non-rule issue/empty result exists',()=>{
  for(const issues of [result.issues.slice(2),[]]){
   const html=render(false,issues);
   expect(html).toContain('<section class="panel-block" aria-label="検証範囲">');
   expect(html).not.toContain('validation-scope-compact');expect(html).not.toContain('validation-rule-id-toggle');
  }
 });
 it('scopes known mobile and desktop ranges, retains original DOM order, 44px controls and no text/score/repair hiding',()=>{
  const css=readFileSync(new URL('./ValidationHeaderCompact.css',import.meta.url),'utf8');
  expect(css).toContain('@media (max-width: 480px), (min-width: 1281px)');
  expect(css).toContain('grid-template-columns: max-content minmax(0, 1fr)');
  expect(css).toContain('min-width: 44px');expect(css).toContain('min-height: 44px');
  expect(css).toContain('clip-path: inset(50%)');expect(css).toContain('white-space: normal');
  expect(css).not.toMatch(/(?:^|[;{])\s*order\s*:/);expect(css).not.toContain('font-size:');
  expect(css).not.toContain('display: none');expect(css).not.toContain('.issue-list');expect(css).not.toContain('.golden-repair-card');
  expect(css).not.toContain('text-overflow: ellipsis');expect(css).not.toContain('line-height:');
 });
});
