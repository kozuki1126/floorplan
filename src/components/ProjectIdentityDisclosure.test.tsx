import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createDefaultProject, generateZones, STORE_TEMPLATES } from '../data/templates';
import { Sidebar } from './Sidebar';
import { makeDocument } from '../lib/storage';
import { isDefaultEmptyProjectIdentityDraft } from '../lib/projectIdentityDraft';

describe('project identity disclosure',()=>{
  const name='既存区画の長い設計名 '+ 'LongProjectNameWithoutSpaces'.repeat(6);
  const project={...createDefaultProject('restaurant'),name};
  const kind=STORE_TEMPLATES[project.storeType].label;
  const zones=generateZones(project);
  const render=(empty:boolean,readOnly=false,shared=false)=>{
    const noop=vi.fn();
    const current=empty?createDefaultProject('restaurant'):project;
    const doc=makeDocument(current,empty?[]:zones,[],[]);
    const html=renderToStaticMarkup(<Sidebar project={current} zones={empty?[]:zones} selection={null} identityEditorOpen={isDefaultEmptyProjectIdentityDraft(doc)}
      readOnly={readOnly} sharedStructureReadOnly={shared} lockedLevelNames={shared?['参考ロック階']:[]}
      onUpdateProject={noop} onGenerate={noop} onGenerateArchitecture={noop} onAutoFixtures={noop}
      onAddZone={noop} onSelect={noop}/>);
    expect(noop).not.toHaveBeenCalled();
    return html;
  };
  const head=(html:string)=>html.match(/<details\b(?=[^>]*data-role="project-identity-disclosure")[^>]*>/)?.[0]??'';
  it('starts collapsed for populated projects and exposes full untruncated identity and one original editor',()=>{
    const html=render(false);
    expect(head(html)).not.toBe('');
    expect(head(html)).not.toContain(' open=""');
    expect(html).toContain(`aria-label="プラン名・業態：${name} ／ ${kind}"`);
    expect(html).toContain(`data-role="project-identity-name">${name}</span>`);
    expect(html.match(/data-project-field="name"/g)).toHaveLength(1);
    expect(html.match(/<span>業態<\/span>/g)).toHaveLength(1);
    expect(html).toContain(`value="${name}"`);
    expect(html).toContain(`<option value="${project.storeType}" selected="">${kind}</option>`);
  });
  it('starts open on an initially empty project and does not remove generation or other disclosures',()=>{
    const html=render(true);
    expect(head(html)).toContain(' open=""');
    expect(html).toContain('<span>配置・生成</span>');
    const initial=createDefaultProject('restaurant');
    expect(html).toContain('<span class="project-summary-long project-summary-ax">建物・図面設定</span><span class="project-summary-short" aria-hidden="true">建物・図面</span>');
    expect(html).toContain(`${initial.frontage} × ${initial.depth} m · H ${initial.ceilingHeight} m`);
    expect(html).toContain('<span class="project-summary-long project-summary-ax">運用・予算・メモ</span><span class="project-summary-short" aria-hidden="true">運用・予算</span>');
    expect(html).toContain(`来店 ${initial.expectedCustomers}人/日 · ${initial.staffCount}名`);
    expect(html).toContain('<span>プラン名</span>');
  });
  it('keeps read-only and shared building warnings outside before the identity disclosure',()=>{
    const locked=render(false,true);
    expect(locked.indexOf('この階はロック中です。閲覧と選択のみ行えます。')).toBeGreaterThan(-1);
    expect(locked.indexOf('この階はロック中です。閲覧と選択のみ行えます。')).toBeLessThan(locked.indexOf('data-role="project-identity-disclosure"'));
    expect(locked).toMatch(/<fieldset[^>]*class="panel-block"[^>]*disabled=""/);
    const shared=render(false,false,true);
    expect(shared.indexOf('id="shared-structure-lock-hint"')).toBeGreaterThan(-1);
    expect(shared.indexOf('id="shared-structure-lock-hint"')).toBeLessThan(shared.indexOf('data-role="project-identity-disclosure"'));
    expect(shared).toContain('参考ロック階');
  });
});
