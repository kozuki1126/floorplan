import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { ValidationResult } from '../types';
import { ValidationPanel } from './ValidationPanel';

const sourceMessage='閉室の扉・通路開口を確認してください';
const levelMessage='階全体の参照条件を確認してください';
const noteMessage='法規・消防等は未確認';
const longLevel='QA・長い階名・'+ 'LongLevelNameWithoutSpaces'.repeat(3);
const result:ValidationResult={score:61,issues:[
  {diagnosticId:'qa-source',severity:'error',category:'geometry',ruleId:'geometry.test',message:sourceMessage,levelId:'l2',sourceSelection:{type:'zone',id:'z2'}},
  {diagnosticId:'qa-level',severity:'warn',category:'experience',ruleId:'experience.test',message:levelMessage,levelId:'l2'},
  {diagnosticId:'qa-note',severity:'info',message:noteMessage},
]};
describe('validation location glyph, single legend and source-only density',()=>{
  function render(activeIssueId:string|null,issues=result.issues){
    const onLocate=vi.fn();
    const html=renderToStaticMarkup(<ValidationPanel result={{...result,issues}} scope={{kind:'building',label:'全館',levelCount:2}}
      onScopeChange={vi.fn()} activeIssueId={activeIssueId} levelLabels={{l2:longLevel}} onLocate={onLocate}/>);
    expect(onLocate).not.toHaveBeenCalled();
    return html;
  }
  function row(html:string,id:string){
    const item=(html.match(/<li(?:\s[^>]*)?>[\s\S]*?<\/li>/g)??[]).find(x=>x.includes(`data-validation-issue-id="${id}"`))??'';
    expect(item).not.toBe('');
    return item;
  }
  function actionBadge(html:string){
    return html.match(/<small class="issue-locate">[\s\S]*?<\/svg>([^<]*)<\/small>/)?.[1];
  }
  it('only inactive source uses existing glyph; source title and original full AX, level-only unchanged',()=>{
    const html=render(null),s=row(html,'qa-source'),l=row(html,'qa-level'),n=row(html,'qa-note');
    expect(actionBadge(s)).toBe('');expect(actionBadge(l)).toBe(`${longLevel}を開く`);
    expect(s).toContain(`aria-label="${sourceMessage}、位置を表示"`);
    expect(s).toContain('title="位置を表示"');
    expect(l).toContain(`aria-label="${levelMessage}、${longLevel}を開く"`);
    expect(l).not.toContain('title=');
    expect(html.match(/data-role="validation-locate-legend"/g)).toHaveLength(1);
    expect(html).toContain('項目を選ぶと位置を表示');
    expect(html.indexOf('validation-locate-legend')).toBeLessThan(html.indexOf('class="issue-list"'));
    expect(s).toContain('data-validation-action="locate-target"');expect(l).toContain('data-validation-action="open-level"');
    expect(s).toContain(`class="issue-level-chip">${longLevel}</small>`);
    expect(l).toContain(`class="issue-level-chip">${longLevel}</small>`);
    expect(s).toContain('class="issue-target-chip">ゾーン</small>');
    expect(s).not.toContain('aria-current');expect(l).not.toContain('aria-current');
    expect(n).toContain('data-validation-action="none"');expect(n).toContain(noteMessage);expect(actionBadge(n)).toBeUndefined();
    expect(n).not.toContain('<button');expect(n).not.toContain('title=');
    expect(html).toContain('法規・消防・保健所等への適合は有資格者の確認を受けてください。');
  });
  for(const id of ['qa-source','qa-level']){
    it(`keeps the full active label and location state for ${id}`,()=>{
      const html=render(id),active=row(html,id),inactive=row(html,id==='qa-source'?'qa-level':'qa-source');
      const label=id==='qa-source'?'位置を表示中':`${longLevel}を表示中`;
      expect(actionBadge(active)).toBe(label);expect(active).not.toContain('title=');
      expect(active).toContain(`aria-label="${id==='qa-source'?sourceMessage:levelMessage}、${label}"`);
      expect(active).toContain('aria-current="location"');expect(active).toContain('data-validation-active="true"');
      expect(actionBadge(inactive)).toBe(id==='qa-source'?`${longLevel}を開く`:'');
      expect(inactive).not.toContain('aria-current');expect(inactive).not.toContain('data-validation-active="true"');
    });
  }

  it('does not create a legend or new location glyph on level-only/unknown/empty data',()=>{
    for(const issues of [result.issues.slice(1),result.issues.slice(2),[]]){
      const h=render(null,issues);
      expect(h).not.toContain('validation-locate-legend');
      expect(h).not.toContain('data-validation-action="locate-target"');
    }
  });
  it('shows exactly one noninteractive legend for many source rows',()=>{
    const h=render(null,[...result.issues,{...result.issues[0],diagnosticId:'qa-source-other'}]);
    expect(h.match(/data-role="validation-locate-legend"/g)).toHaveLength(1);
    expect(row(h,'qa-source')).toContain('aria-label');
    expect(row(h,'qa-source-other')).toContain('title="位置を表示"');
    expect(h.match(/<p[^>]*data-role="validation-locate-legend"[^>]*>[\s\S]*?<\/p>/)?.[0]).not.toContain('<button');
  });
});
