import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createDefaultProject } from '../data/templates';
import { createFixture } from '../data/fixtures';
import { makeDocument } from '../lib/storage';
import { ExportPanel, EquipmentDrawingOverview, resolveEquipmentExportSelection } from './ExportPanel';

describe('equipment drawing overview default-closed native parent',()=>{
  const warning='非正本・規格／加工・施工未認証';
  const items=[
    ['什器照合図SVG（参考）','現在階・設備表番号・非正本／外側番号・指示線'],
    ['単体機器SVG（試作）','A3・正面/上面/右側面・登録包絡と参考線'],
    ['単体機器PDF（試作）','A3 100%印刷・線/寸法値ベクター、他文字ラスタ'],
    ['単体機器DXF（試作）','R12・原寸1 unit = 1 mm・CAD取込単位mm（建築DXFはm）'],
    ['単体寸法オブジェクトDXF（試作）','R12・原寸mm・W/D/H選択計測・非連動、再編集/施工未認証'],
  ]as const;
  it.each([false,true])('preserves original mounted equipment controls and normal output outside parent, readonly=%s',readOnly=>{
    const f={...createFixture('shelf',1,1),id:'named-device',name:'機器A',model:'MODEL-X'};
    const doc=makeDocument(createDefaultProject('retail'),[],[f],[]);
    const before=JSON.stringify(doc),noop=vi.fn();
    const html=renderToStaticMarkup(<ExportPanel readOnly={readOnly} document={doc} activeLevelId={doc.levels[0]!.id} validation={{score:100,issues:[]}} requestGlb={noop} requestThreePng={noop} onImport={noop}/>);
    const start=html.indexOf('data-role="equipment-drawing-overview"'),detailStart=html.lastIndexOf('<details',start);
    expect(start).toBeGreaterThan(0);
    const summaryEnd=html.indexOf('</summary>',start),inner=html.indexOf('<section class="panel-block" aria-label="単体機器外形図（試作）">',summaryEnd),innerEnd=html.indexOf('</section>',inner);
    expect(inner).toBeGreaterThan(summaryEnd);expect(innerEnd).toBeGreaterThan(inner);
    const parentOpen=html.slice(detailStart,html.indexOf('>',detailStart));
    expect(parentOpen).not.toContain('open=""');expect(parentOpen).toContain('aria-busy="false"');
    const summary=html.slice(start,summaryEnd);
    expect(summary).toContain('設備未選択');expect(summary).toContain(warning);
    const original=html.slice(inner,innerEnd);
    expect(original).toContain('機械製図 JIS B 0001・正投影 Z 8315-2 の参照候補。建築平面図・全館什器台帳とは別の機器包絡図です。規格適合・加工/施工用途未認証。');
    expect(original).toContain('対象設備（現在階）');expect(original).toContain('設備を選択');expect(original).toContain('MODEL-X [named-device]');
    const buttons=Array.from(original.matchAll(/<button[^>]*class="export-item"[^>]*>[\s\S]*?<\/button>/g),x=>x[0]);
    expect(buttons).toHaveLength(5);
    items.forEach(([label,note],i)=>{expect(buttons[i]).toContain(label);expect(buttons[i]).toContain(note);expect(buttons[i]).toContain('disabled=""');});
    expect(original.match(/data-role="equipment-title-native-disclosure"/g)).toHaveLength(1);
    expect(original).not.toContain('data-role="equipment-title-native-action"');
    expect(html.indexOf('data-role="standard-plan-exports"')).toBeGreaterThan(innerEnd);
    expect(html.indexOf('data-role="prototype-plan-exports"')).toBeGreaterThan(innerEnd);
    expect(html.slice(innerEnd)).toContain('全出力は初期検討用です。施工・申請用の最終成果物ではありません。');
    expect(JSON.stringify(doc)).toBe(before);expect(noop).not.toHaveBeenCalled();
  });
  it('truthfully distinguishes no options, no selection, exact selected identity, invalid condition and busy without starting actions',()=>{
    const f={id:'fixture-exact',name:'長い実在機器名',model:'MODEL-EXACT'};
    const render=(options:number,equipment:typeof f|undefined,error:string|null,busy:string|null)=>renderToStaticMarkup(<EquipmentDrawingOverview levelName="2階" optionCount={options} equipment={equipment} error={error} busy={busy}><section data-role="unchanged-child">既存操作</section></EquipmentDrawingOverview>);
    for(const [count,equipment,error,busy,expected]of [
      [0,undefined,null,null,'現在階に設備なし'],
      [2,undefined,null,null,'設備未選択'],
      [2,f,null,null,'選択: MODEL-EXACT'],
      [2,f,'登録W/D/H寸法を確認してください',null,'出力不可: 登録W/D/H寸法を確認してください'],
      [2,f,null,'単体機器PDF（試作）','出力中: 単体機器PDF（試作）'],
      [2,f,null,'A3設計図PDF','出力中: A3設計図PDF'],
    ]as const){
      const html=render(count,equipment,error,busy);
      expect(html).toContain(expected);expect(html).toContain('2階');expect(html).toContain(warning);
      expect(html).toContain('<section data-role="unchanged-child">既存操作</section>');
      expect(html.slice(0,html.indexOf('>'))).not.toContain('open=""');
      expect(html).toContain(`aria-busy="${busy!==null}"`);
      if(equipment)expect(html).toContain('選択設備: 長い実在機器名 / ID fixture-exact');
    }
  });
  it('reflects the unchanged explicit level selection resolver, never promotes stale or invalid device',()=>{
    const f={...createFixture('shelf',1,1,'level_ground'),id:'ground',name:'元機器',model:'MODEL-G'};
    const bad={...f,id:'unknown',height:undefined};
    const doc=makeDocument(createDefaultProject('retail'),[],[f,bad],[]);
    doc.levels.push({...doc.levels[0]!,id:'level_upper',name:'2階',elevation:3.5});
    const before=JSON.stringify(doc);
    const old=resolveEquipmentExportSelection(doc,'level_ground',{levelId:'level_ground',fixtureId:'ground'});
    expect(old.enabled).toBe(true);
    const stale=resolveEquipmentExportSelection(doc,'level_upper',{levelId:'level_ground',fixtureId:'ground'});
    expect(stale.equipment).toBeUndefined();expect(stale.enabled).toBe(false);expect(stale.options).toHaveLength(0);
    const invalid=resolveEquipmentExportSelection(doc,'level_ground',{levelId:'level_ground',fixtureId:'unknown'});
    expect(invalid.error).toBe('登録W/D/H寸法を確認してください');expect(invalid.enabled).toBe(false);
    const html=renderToStaticMarkup(<EquipmentDrawingOverview levelName="2階" optionCount={stale.options.length} equipment={stale.equipment} error={stale.error} busy={null}><span>既存操作</span></EquipmentDrawingOverview>);
    expect(html).toContain('現在階に設備なし');expect(html).not.toContain('MODEL-G');expect(JSON.stringify(doc)).toBe(before);
  });
});
