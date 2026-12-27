import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExportPanel, ExportFeedback, yieldToExportPaint,resolveEquipmentExportSelection,partitionPlanExportItems,fixtureSpecificationCsvForLevel } from './ExportPanel';
import { makeDocument } from '../lib/storage';
import { createDefaultProject } from '../data/templates';
import type { Fixture } from '../types';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {fixtureSpecificationAuditCsvBlob} from '../lib/fixtureSpecificationAudit';

describe('Plan export prototype presentation', () => {
  const standardLabels = ['JSON','SVG図面','PNG画像','3DビューPNG','DXF','A3設計図PDF','PDFレポート','面積表CSV','什器表CSV','仕様根拠CSV','全館什器台帳PDF','GLB 3Dモデル','ZIP一括'];
  const trialLabels = ['灰色図面SVG（試作）','灰色A3 PDF（試作）','A3寸法線ベクターPDF（試作）','壁展開図ZIP（試作）','壁展開図A3 PDF（試作）','壁展開図 Hybrid PDF（試作）'];
  it('partitions only six exact reviewed trials, preserving item identity and original subgroup order',()=>{
    const rows=[...standardLabels.slice(0,2),trialLabels[0],...standardLabels.slice(2,6),...trialLabels.slice(1,3),...standardLabels.slice(6,9),...trialLabels.slice(3),...standardLabels.slice(9),'将来出力（試作）'].map(label=>({label,handler:vi.fn()}));
    const {standard,prototype}=partitionPlanExportItems(rows);
    expect(standard.map(x=>x.label)).toEqual([...standardLabels,'将来出力（試作）']);
    expect(prototype.map(x=>x.label)).toEqual(trialLabels);
    expect([...standard,...prototype].every(x=>rows.includes(x))).toBe(true);
    expect(rows.every(x=>x.handler.mock.calls.length===0)).toBe(true);
  });
  it.each([false,true])('keeps standard and equipment actions outside closed prototype disclosure with all cautions (readOnly=%s)',readOnly=>{
    const d=makeDocument(createDefaultProject('retail'),[],[],[]);const before=JSON.stringify(d),noop=vi.fn();
    const markup=renderToStaticMarkup(createElement(ExportPanel,{readOnly,document:d,activeLevelId:d.levels[0]!.id,validation:{score:100,issues:[]},requestGlb:noop,requestThreePng:noop,onImport:noop}));
    const start=markup.indexOf('data-role="standard-plan-exports"'),trial=markup.indexOf('data-role="prototype-plan-exports"'),end=markup.indexOf('</details>',trial);
    expect(start).toBeGreaterThan(0);expect(trial).toBeGreaterThan(start);expect(end).toBeGreaterThan(trial);
    const standard=markup.slice(start,trial),prototype=markup.slice(trial,end);
    expect(markup.match(/<details[^>]*data-role="prototype-plan-exports"[^>]*>/)?.[0]).not.toContain('open=""');
    expect(prototype).toContain('非正本・規格／施工未認証');
    expect(prototype).toContain('試作出力（6件）');
    for(const label of standardLabels){expect(standard).toContain(label);expect(prototype).not.toContain(label+'<small>');}
    for(const label of trialLabels){expect(standard).not.toContain(label);expect(prototype).toContain(label);}
    expect(standard).toContain('R12・1単位=1m／取込時にm指定・自動倍率非保証');
    expect(standard).toContain('標準尺度・100%印刷用（規格適合未認証）');
    expect(standard.match(/仕様根拠CSV/g)).toHaveLength(1);
    expect(standard.indexOf('什器表CSV')).toBeLessThan(standard.indexOf('仕様根拠CSV'));
    expect(standard.indexOf('仕様根拠CSV')).toBeLessThan(standard.indexOf('全館什器台帳PDF'));
    expect(standard).toContain('現在階・登録寸法差／価格出典（参考）');
    const equipment=markup.slice(0,start);expect(equipment).toContain('単体機器DXF（試作）');expect(equipment).toContain('R12・原寸1 unit = 1 mm');
    expect(equipment).toContain('規格適合・施工図としての認証は未取得です');
    expect(markup.slice(end)).toContain('全出力は初期検討用です。施工・申請用の最終成果物ではありません。');
    expect(JSON.stringify(d)).toBe(before);expect(noop).not.toHaveBeenCalled();
  });
});

describe('Explicit CG GLB opt-in disclosure',()=>{
  it('adds a separate closed CG action only with an explicit handler; leaves all normal actions and source unchanged',()=>{
    const d=makeDocument(createDefaultProject('retail'),[],[],[]);const before=JSON.stringify(d),normal=vi.fn(),cg=vi.fn(),png=vi.fn(),onImport=vi.fn();
    const props={document:d,activeLevelId:d.levels[0]!.id,validation:{score:100,issues:[]},requestGlb:normal,requestThreePng:png,onImport};
    const a=renderToStaticMarkup(createElement(ExportPanel,props)),b=renderToStaticMarkup(createElement(ExportPanel,{...props,requestCgGlb:cg}));
    const start=b.indexOf('data-role="cg-glb-disclosure"'),end=b.indexOf('</details>',start);
    expect(a).not.toContain('cg-glb-disclosure');expect(start).toBeGreaterThan(b.indexOf('data-role="prototype-plan-exports"'));expect(end).toBeGreaterThan(start);
    const cgSection=b.slice(start,end);expect(cgSection).toContain('CG用GLB（計画色なし）');expect(cgSection).toContain('天井未登録・補完なし');expect(cgSection).toContain('含む（登録のみ）');expect(cgSection).toContain('省略（断面表現）');expect(cgSection).toContain('CG用GLBを書き出す');expect(cgSection).toContain('標準白天井・補助発光なし（試作）');
    expect(b.match(/<details[^>]*data-role="cg-glb-disclosure"[^>]*>/)?.[0]).not.toContain('open=""');
    const ordinary=(html:string)=>html.slice(html.indexOf('data-role="standard-plan-exports"'),html.indexOf('data-role="prototype-plan-exports"'));
    expect(ordinary(b)).toBe(ordinary(a));expect(normal).not.toHaveBeenCalled();expect(cg).not.toHaveBeenCalled();expect(JSON.stringify(d)).toBe(before);
  });
});

describe('ExportPanel paint barrier', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('crosses one complete animation frame before synchronous export work resumes', async () => {
    const callbacks: FrameRequestCallback[] = [];
    const requestFrame = vi.fn((callback: FrameRequestCallback) => {
      callbacks.push(callback);
      return callbacks.length;
    });
    vi.stubGlobal('requestAnimationFrame', requestFrame);

    let resumed = false;
    const barrier = yieldToExportPaint().then(() => { resumed = true; });
    expect(requestFrame).toHaveBeenCalledTimes(1);
    expect(resumed).toBe(false);

    callbacks.shift()?.(0);
    await Promise.resolve();
    expect(requestFrame).toHaveBeenCalledTimes(2);
    expect(resumed).toBe(false);

    callbacks.shift()?.(16);
    await barrier;
    expect(resumed).toBe(true);
  });
});


it('requires an explicit current-floor equipment selection and refuses missing height or stale off-level IDs',()=>{
  const a:Fixture={id:'a',name:'fixture',kind:'custom',levelId:'level_ground',x:1,y:1,width:1,depth:.6,height:.8,rotation:0,color:'#ddd',locked:false};
  const d=makeDocument(createDefaultProject('retail'),[],[a,{...a,id:'unknown-h',height:undefined}],[]);
  d.levels.push({...d.levels[0]!,id:'level_second',name:'2階',elevation:3});d.fixtures.push({...a,id:'second',levelId:'level_second'});
  const empty=resolveEquipmentExportSelection(d,'level_ground',{levelId:'',fixtureId:''});expect(empty.enabled).toBe(false);expect(empty.options.map(f=>f.id)).toEqual(['a','unknown-h']);
  expect(resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:'a'}).enabled).toBe(true);
  expect(resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:'unknown-h'})).toMatchObject({enabled:false,error:'登録W/D/H寸法を確認してください'});
  expect(resolveEquipmentExportSelection(d,'level_second',{levelId:'level_ground',fixtureId:'a'})).toMatchObject({enabled:false,equipment:undefined});
  expect(resolveEquipmentExportSelection(d,'level_second',{levelId:'level_second',fixtureId:'second'}).enabled).toBe(true);
});

it('permits exact and legacy lateral envelope output without treating old shape as an error or changing device selection',()=>{
 const ref:Fixture={id:'lateral',name:'61-830-39-2',kind:'shelf',levelId:'level_ground',x:1,y:1,width:.954,depth:.419,height:1.8,rotation:30,assetPresetId:'storeexpress-lateral-showcase-90-180',shapeKey:'lateral-glass-showcase-closed',placementMode:'floor',color:'#222',locked:false};
 const d=makeDocument(createDefaultProject('retail'),[],[ref,{...ref,id:'old',shapeKey:'shelf-glass'}],[]);const before=JSON.stringify(d);
 for(const id of ['lateral','old']){const result=resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:id});expect(result.enabled).toBe(true);expect(result.equipment?.id).toBe(id);expect(result.error).toBeNull();}
 expect(JSON.stringify(d)).toBe(before);
});

it('retains exact and official-body-only MEG equipment selection; both produce only their authored envelope in the correct fixture scope',()=>{
 const m:Fixture={id:'meg',name:'MEG-066',kind:'custom',levelId:'level_ground',x:1,y:1,width:.6,depth:.63,height:.4,rotation:0,assetPresetId:'maruzen-meg066',shapeKey:'electric-griddle-countertop',placementMode:'surface',color:'#ccc',locked:false};const d=makeDocument(createDefaultProject('retail'),[],[m,{...m,id:'body',depth:.6,height:.3}],[]);const before=JSON.stringify(d);
 for(const id of ['meg','body']){const selected=resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:id});expect(selected.enabled).toBe(true);expect(selected.equipment?.id).toBe(id);expect(selected.error).toBeNull();}
 expect(JSON.stringify(d)).toBe(before);
});

it('can select static Nocria and independent D401 or legacy envelope without mutating model',()=>{
 const f:Fixture={id:'nocria',name:'AS-X404R2W',kind:'aircon',levelId:'level_ground',x:1,y:1,width:.798,depth:.396,height:.293,rotation:0,assetPresetId:'fujitsu-as-x404r2',shapeKey:'aircon-wall-dual-side-pods',placementMode:'wall',color:'#ccc',locked:false};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'installed',depth:.401},{...f,id:'old',shapeKey:'aircon-wall'}],[]),before=JSON.stringify(d);
 for(const id of ['nocria','installed','old']){const selected=resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:id});expect(selected.enabled).toBe(true);expect(selected.equipment?.id).toBe(id);}
 expect(JSON.stringify(d)).toBe(before);
});

it('can select standalone checkout and separate legacy envelope without rewriting identity',()=>{
 const f:Fixture={id:'checkout',name:'WebSpeezaSL-S',kind:'register',levelId:'level_ground',x:1,y:1,width:1.7,depth:.45,height:1.38,rotation:0,assetPresetId:'teraoka-webspeeza-sl-s',shapeKey:'pos-checkout-lane-tower' as Fixture['shapeKey'],placementMode:'floor',color:'#ccc',locked:false};
 const d=makeDocument(createDefaultProject('retail'),[],[f,{...f,id:'legacy',assetPresetId:'teraoka-webspeeza-sl',shapeKey:'pos-self-checkout'}],[]),before=JSON.stringify(d);for(const id of ['checkout','legacy'])expect(resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:id}).equipment?.id).toBe(id);expect(JSON.stringify(d)).toBe(before);
});

it('keeps equipment CAD scope distinct from building DXF and refuses stale floor target',async()=>{
 const {equipmentDrawingDxfBlob}=await import('../lib/fixtureDrawingDxf');
 const f:Fixture={id:'cad-entity',name:'機器',kind:'custom',levelId:'level_ground',x:1,y:2,width:.8,depth:.5,height:.9,rotation:30,color:'#bbb',locked:false};
 const d=makeDocument(createDefaultProject('retail'),[],[f],[]);const selection=resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:f.id});
 expect(selection.enabled).toBe(true);expect(await equipmentDrawingDxfBlob(d,selection.equipment!.id).text()).toContain('1 UNIT = 1 MM');expect(resolveEquipmentExportSelection(d,'level_second',{levelId:'level_ground',fixtureId:f.id}).enabled).toBe(false);
});

it('keeps non-associative equipment dimensional-object DXF an independent selection-scoped preview',async()=>{
 const {equipmentDrawingDimensionDxfBlob}=await import('../lib/fixtureDrawingDxfDimension');
 const {equipmentDrawingDxfBlob}=await import('../lib/fixtureDrawingDxf');
 const f:Fixture={id:'dim-object',name:'機器',kind:'custom',levelId:'level_ground',x:1,y:2,width:.8,depth:.5,height:.9,rotation:30,color:'#bbb',locked:false};
 const d=makeDocument(createDefaultProject('retail'),[],[f],[]),before=JSON.stringify(d),selection=resolveEquipmentExportSelection(d,'level_ground',{levelId:'level_ground',fixtureId:f.id});
 expect(selection.enabled).toBe(true);
 const base=await equipmentDrawingDxfBlob(d,selection.equipment!.id).text(),dim=await equipmentDrawingDimensionDxfBlob(d,selection.equipment!.id).text();
 expect(dim).toContain('PROFILE_VARIANT=R12_DIMENSION_OBJECT_PREVIEW');expect(dim).toContain('ASSOCIATIVITY=NON_ASSOCIATIVE');expect(base).not.toContain('PROFILE_VARIANT=R12_DIMENSION_OBJECT_PREVIEW');
 expect(await equipmentDrawingDxfBlob(d,f.id).text()).toBe(base);expect(JSON.stringify(d)).toBe(before);
 expect(resolveEquipmentExportSelection(d,'level_second',{levelId:'level_ground',fixtureId:f.id}).enabled).toBe(false);
});

it('standalone specification CSV is exact existing floor audit, empty floor header only, invalid floor rejected',async()=>{
 const known={...createFixtureFromPreset(findAssetPreset('maruzen-bw096-bg950')!,1,1),id:'ground-known',phase:'new' as const};
 const upper={...known,id:'upper-edited',levelId:'level_upper',width:known.width+.0005,adjustment:{kind:'custom-dimension' as const,reason:'比較用'}};
 const d=makeDocument(createDefaultProject('retail'),[],[known],[]);
 d.levels.push({...d.levels[0]!,id:'level_upper',name:'2階',elevation:3},{...d.levels[0]!,id:'level_empty',name:'3階',elevation:6});d.fixtures.push(upper);
 const prior=JSON.stringify(d);
 for(const id of ['level_ground','level_upper','level_empty']){
  const csv=fixtureSpecificationCsvForLevel(d,id),existing=fixtureSpecificationAuditCsvBlob(d,{levelId:id});
  expect(csv.type).toBe('text/csv;charset=utf-8');
  const bytes=new Uint8Array(await csv.arrayBuffer());
  expect([...bytes.slice(0,3)]).toEqual([239,187,191]);expect(bytes).toEqual(new Uint8Array(await existing.arrayBuffer()));
  const text=await csv.text();
  if(id==='level_ground'){expect(text).toContain('ground-known,level_ground');expect(text).toContain('reference-listed,53000');expect(text).not.toContain('upper-edited');}
  if(id==='level_upper'){expect(text).toContain('upper-edited,level_upper');expect(text).toContain('900,900.5,0.5');expect(text).toContain('identity-dimensions-unconfirmed,');expect(text).not.toContain('ground-known');}
  if(id==='level_empty')expect(text).not.toContain('\r\n');
 }
 for(const id of ['','missing'])expect(()=>fixtureSpecificationCsvForLevel(d,id)).toThrow('現在階を確認してください');
 expect(JSON.stringify(d)).toBe(prior);
 expect(()=>fixtureSpecificationCsvForLevel({...d,levels:[...d.levels,d.levels[0]!]},'level_ground')).toThrow('現在階を確認してください');
});

it('floor filtering preserves global duplicate manufacturer price exclusion',async()=>{
 const f={...createFixtureFromPreset(findAssetPreset('maruzen-bw096-bg950')!,1,1),id:'duplicated-price-id',phase:'new' as const};
 const d=makeDocument(createDefaultProject('retail'),[],[f],[]);
 d.levels.push({...d.levels[0]!,id:'level_upper',name:'2階',elevation:3});
 // Intentionally malformed in-memory records; ordinary document import rejects duplicate IDs.
 d.fixtures.push({...f,levelId:'level_upper'});
 const prior=JSON.stringify(d);
 for(const id of ['level_ground','level_upper']){
  const csv=await fixtureSpecificationCsvForLevel(d,id).text();
  expect(csv).toContain('duplicated-price-id,'+id);expect(csv).toContain('duplicate-instance-excluded,');expect(csv).not.toContain('reference-listed,53000');
 }
 expect(JSON.stringify(d)).toBe(prior);
});

describe('Eligible recovery sticky feedback only',()=>{
  it('preserves exact ordinary message markup; absent and normal statuses never render recovery action',()=>{
    const click=vi.fn();
    expect(renderToStaticMarkup(createElement(ExportFeedback,{message:null}))).toBe('');
    for(const tone of ['success','warning','neutral','error'] as const){
      const msg={text:'実際の出力結果',tone};
      const expected='<p class="export-message '+tone+'" role="'+(tone==='error'?'alert':'status')+'" aria-atomic="true">実際の出力結果</p>';
      expect(renderToStaticMarkup(createElement(ExportFeedback,{message:msg}))).toBe(expected);
      if(tone!=='error')expect(renderToStaticMarkup(createElement(ExportFeedback,{message:msg,offer:{busy:false,onClick:click}}))).toBe(expected);
    }
    expect(click).not.toHaveBeenCalled();
  });
  it('renders one native CTA as sibling of alert in sticky group, 44px and mandatory accessible warning, no automatic action',()=>{
    const click=vi.fn(),message={text:'A3設計図PDFの書き出しに失敗: SVG worker request 3 exceeded 15000ms',tone:'error' as const};
    const normal=renderToStaticMarkup(createElement(ExportFeedback,{message,offer:{busy:false,onClick:click}}));
    expect(normal).toContain('data-role="a3-recovery-sticky"');
    expect(normal).toContain('<p class="export-message error" role="alert" aria-atomic="true">'+message.text+'</p><div data-role="a3-recovery-offer">');
    expect(normal.match(/data-role="a3-recovery-offer"/g)).toHaveLength(1);
    expect(normal.match(/別経路で再試行（試作）/g)).toHaveLength(1);
    expect(normal).toContain('style="min-height:44px"');
    expect(normal).toContain('aria-describedby="a3-recovery-warning"');
    expect(normal).toContain('<small id="a3-recovery-warning">最大15秒・端末負荷増の可能性／成功保証なし</small>');
    expect(normal).not.toContain('disabled=""');
    const busy=renderToStaticMarkup(createElement(ExportFeedback,{message,offer:{busy:true,onClick:click}}));
    expect(busy).toContain('disabled=""');
    expect(click).not.toHaveBeenCalled();
  });
});
