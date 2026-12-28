import { describe, expect, it } from 'vitest';
import { catalogModelAvailability, Inspector, FixtureModelReferenceCard, FixtureAuthoredEnvelopeReadout, resolveInspectorSupportFixture, fixturePoseInputValue, fixturePoseInputPatch } from './Inspector';
import { createFixtureFromPreset, findAssetPreset } from '../data/fixtureAssets';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Fixture } from '../types';
import { inspectFixtureModelReference } from '../lib/fixtureModelStatus';
import { builtinAssetForPreset } from '../lib/builtinAssets';
import { fixtureTypeFromFixture } from '../data/architecture';

describe('authored projected envelope compact readout',()=>{
  const base={xMin:5.2501,xMax:6.4502,yMin:7.4001,yMax:8.0002,centerX:5.8502,centerY:7.7001,spanX:1.2001,spanY:.6001,height:1.5,fl:{bottom:0,top:1.5,reference:'floor' as const,withinStorey:true}};
  const read=(envelope:Parameters<typeof FixtureAuthoredEnvelopeReadout>[0]['envelope'],nominalReference=false)=>renderToStaticMarkup(<FixtureAuthoredEnvelopeReadout envelope={envelope} nominalReference={nominalReference}/>);
  const part=(markup:string,which:'summary'|'full'|'accessible')=>which==='summary'?markup.slice(markup.indexOf('<summary'),markup.indexOf('</summary>')+10):which==='full'?markup.slice(markup.indexOf('data-role="fixture-envelope-full-readout"'),markup.indexOf('</details>')):markup.slice(markup.indexOf('data-role="fixture-envelope-accessible-readout"'));
  it('keeps accurate mm projection, FL and uncertainty in the closed native summary, and exact original detail/accessibility text',()=>{
    const before=JSON.stringify(base),markup=read(base);const summary=part(markup,'summary');
    expect(markup).toMatch(/<details class="model-reference-details fixture-envelope-disclosure">/);
    expect(markup.match(/role="status" aria-label="回転後図面外形とFL"/g)).toHaveLength(1);
    expect(summary).toContain('回転後の図面外形（mm）');
    expect(summary).toContain('投影 X 1200.1 × Y 600.1 mm');
    expect(summary).toContain('FL 0 ～ 1500 mm（床置き）');
    expect(summary).toContain('実表面・動作範囲とは別');
    expect(summary).toContain('data-role="fixture-envelope-safety-note">施工・安全未確認');
    expect(summary).toContain('title="X/Y端・中心座標・FLと留意事項の詳細を開閉"');
    expect(summary).not.toContain('図面投影（');
    expect(summary).not.toContain('5250.1');expect(summary).not.toContain('中心 X');
    for(const body of [part(markup,'full'),part(markup,'accessible')]){
      expect(body).toContain('X 5250.1 ～ 6450.2 / 幅 1200.1');
      expect(body).toContain('Y 7400.1 ～ 8000.2 / 奥行 600.1');
      expect(body).toContain('中心 X 5850.2 / Y 7700.1');expect(body).toContain('FL 0 ～ 1500 mm（床置き）');
      expect(body).toContain('平面回転後の矩形外形を図面X/Y軸へ投影。入力幅・奥行や、実表面・動作範囲と異なります。FLは有効な設置参照のみ表示。施工・安全性は未確認です。');
    }
    expect(markup).toContain('class="sr-only fixture-envelope-closed-accessible"');expect(JSON.stringify(base)).toBe(before);
  });
  it.each([['floor','床置き'],['surface','支持面'],['wall','取付壁'],['ceiling','天井パネル']] as const)('keeps exact FL reference %s and storey violation visible without opening', (reference,label)=>{
    const markup=read({...base,fl:{bottom:.7501,top:3.0001,reference,withinStorey:false}});const summary=part(markup,'summary');
    expect(summary).toContain(`FL 750.1 ～ 3000.1 mm（${label}）・階高超過`);
    expect(summary).toContain('fixture-envelope-warning');
  });
  it('preserves negative projected coordinates and an unknown storey check without rounding to whole mm',()=>{
    const markup=read({...base,xMin:-.1001,xMax:1.1001,spanX:1.2002,centerX:.5,fl:{bottom:0,top:1.5001,reference:'floor',withinStorey:null}});
    expect(part(markup,'summary')).toContain('投影 X 1200.2 × Y 600.1 mm');
    expect(part(markup,'summary')).toContain('FL 0 ～ 1500.1 mm（床置き）');
    expect(part(markup,'summary')).not.toContain('階高超過');
    expect(part(markup,'full')).toContain('X -100.1 ～ 1100.1 / 幅 1200.2');
  });
  it('does not replace an unresolved FL with a provisional height and preserves nominal-reference distinction',()=>{
    const markup=read({...base,fl:null},true);const summary=part(markup,'summary');
    expect(summary).toContain('回転後の公称参考外形（mm）');
    expect(summary).toContain('FL範囲：取付・支持未確認');
    expect(summary).toContain('fixture-envelope-warning');expect(summary).not.toContain('FL 0 ～ 1500');
    expect(part(markup,'full')).toContain('FL範囲：取付・支持未確認');
    expect(read(null)).toBe('<small role="status" aria-label="回転後図面外形とFL">外形未確認</small>');
  });
});

describe('catalog model availability', () => {
  it('distinguishes the manufacturer-envelope originals from illustrative proxy presets', () => {
    const floor = catalogModelAvailability('hoshizaki-hr75bt3');
    expect(floor.label).toBe('内蔵実寸3D・独自近似');
    expect(floor.detail).toContain('外観・施工条件は未認証');
    const surface = catalogModelAvailability('maruzen-m822e');
    expect(surface.label).toBe('内蔵実寸3D・要支持面');
    expect(surface.detail).toContain('有効な支持面');
    expect(catalogModelAvailability('tanico-tre-wt180').label).toBe('汎用3D・寸法参照');
    expect(catalogModelAvailability('maruzen-bsm1-126r').label).toBe('汎用3D・旧天板高参照');
    expect(catalogModelAvailability('tanico-tre-wt180nb').label).toBe('内蔵実寸3D・独自近似');
    expect(catalogModelAvailability('missing-preset').label).toBe('汎用3D・寸法参照');
  });
});

describe('direct navigation to an overlapped support fixture', () => {
  const table = createFixtureFromPreset(findAssetPreset('tanico-tre-wt180nb')!, 3, 4);
  const stove = {...createFixtureFromPreset(findAssetPreset('maruzen-m822e')!, 3, 4), supportFixtureId:table.id};
  const fixtures = [table, stove];
  const noop=()=>{};
  function markup(child:Fixture, children:Fixture[], readOnly=false, unit?:'m'|'mm', precisionDuplicate=false) {
    return renderToStaticMarkup(<Inspector fixtureInputUnit={unit} readOnly={readOnly} zones={[]} fixtures={children} obstacles={[]} walls={[]} openings={[]} ceilings={[]} materials={[]} selection={{type:'fixture',id:child.id}} onCheckFloorFixtureDuplicate={precisionDuplicate?()=>({ok:false,reason:'invalid'}):undefined} onFloorFixtureDuplicate={precisionDuplicate?noop:undefined} onSelectSupportFixture={noop} onChangeFixtureSupport={noop} onRepeatFurniture={noop} onUpdateZone={noop} onUpdateFixture={noop} onUpdateObstacle={noop} onUpdateWall={noop} onUpdateOpening={noop} onUpdateCeiling={noop} onAddFixture={noop} onAddAssetPreset={noop} onAddObstacle={noop} onAddWall={noop} onAddOpening={noop} onAddCeiling={noop} onDuplicate={noop} onDelete={noop}/>);
  }
  it('resolves the authored parent without changing any design fields',()=>{
    const before=JSON.stringify(fixtures);
    expect(resolveInspectorSupportFixture(stove,fixtures,table.id)).toBe(table);
    expect(resolveInspectorSupportFixture(stove,fixtures,'stale')).toBeUndefined();
    expect(JSON.stringify(fixtures)).toBe(before);
    expect(markup(stove,fixtures)).toContain('支持什器を選択');
    expect(markup({...stove,locked:true},[table,{...stove,locked:true}])).toContain('支持什器を選択');
  });
  it('offers an explicit input-unit mode with a visible coordinate origin and fixture center',()=>{
    const ui=markup(stove,fixtures);
    expect(ui).toContain('aria-label="什器寸法の入力単位"');
    expect(ui).toContain('mm（ミリメートル）');
    expect(ui).toContain('X/Yは回転前の左上基準');
    expect(ui).toContain('グリッド間隔に依存しません');
  });
  it('puts numeric placement before identity and source details while retaining precise duplicate controls in a local closed disclosure',()=>{
    const before=JSON.stringify(table),ui=markup(table,[table],false,'mm',true);
    const quick=ui.indexOf('data-role="selected-fixture-quick-scope"'),basic=ui.indexOf('aria-label="基本配置"');
    const unit=ui.indexOf('aria-label="什器寸法の入力単位"'),x=ui.indexOf('<span>X</span>',basic),width=ui.indexOf('<span>幅</span>',basic),height=ui.indexOf('<span>高さ</span>',basic),name=ui.indexOf('<span>名称</span>',basic);
    const source=ui.indexOf('aria-label="製品寸法・調整・価格根拠"'),envelope=ui.indexOf('aria-label="回転後図面外形とFL"');
    const duplicate=ui.indexOf('data-role="selected-fixture-precision-duplicate"');
    expect(quick).toBeGreaterThan(-1);expect(ui.slice(quick,basic)).toContain('施工・安全未確認');
    expect(quick).toBeLessThan(basic);expect(basic).toBeLessThan(unit);expect(unit).toBeLessThan(x);expect(x).toBeLessThan(width);expect(width).toBeLessThan(height);expect(height).toBeLessThan(name);
    expect(name).toBeLessThan(source);expect(source).toBeLessThan(envelope);expect(envelope).toBeLessThan(duplicate);
    expect(ui).toMatch(/<details\b(?=[^>]*data-role="selected-fixture-precision-duplicate")[^>]*><summary>精密複製<\/summary>/);
    expect(ui.match(/aria-label="床置き精密複製方向"/g)).toHaveLength(1);expect(ui.match(/aria-label="床置き精密複製間隔"/g)).toHaveLength(1);
    expect(ui).toContain('指定投影間隔で1件複製');expect(ui).toContain('実使用クリアランス・施工条件は未確認です。');
    expect(markup({...table,locked:true},[{...table,locked:true}],false,'mm',true)).toMatch(/<fieldset\b(?=[^>]*aria-label="基本配置")(?=[^>]*disabled="")[^>]*>/);
    expect(JSON.stringify(table)).toBe(before);
  });
  it('uses the mounted parent session unit when supplied, and standalone defaults to metres',()=>{
    const mm=markup(stove,fixtures,false,'mm');
    const metres=markup(stove,fixtures,false,'m');
    const expectUnit=(html:string,unit:'m'|'mm')=>{
      const group=html.match(/<div\b(?=[^>]*role="radiogroup")(?=[^>]*aria-label="什器寸法の入力単位")[^>]*>[\s\S]*?<\/div>/)?.[0]??'';
      expect(group).not.toBe('');
      const radios=group.match(/<input\b(?=[^>]*type="radio")[^>]*>/g)??[];
      expect(radios).toHaveLength(2);
      for(const [value,name] of [['m','m（メートル）'],['mm','mm（ミリメートル）']] as const){
        const choices=radios.filter(radio=>radio.includes(` value="${value}"`)&&radio.includes(` aria-label="${name}"`));
        expect(choices).toHaveLength(1);
        expect(choices[0].includes(' checked=""')).toBe(value===unit);
      }
      expect(radios.filter(radio=>radio.includes(' checked=""'))).toHaveLength(1);
    };
    expectUnit(mm,'mm');
    expectUnit(metres,'m');
    expectUnit(markup(stove,fixtures),'m');
    const readOnlyMm=markup(stove,fixtures,true,'mm');
    expectUnit(readOnlyMm,'mm');
    expect(readOnlyMm).toMatch(/<fieldset\b(?=[^>]*aria-label="基本配置")(?=[^>]*disabled="")[^>]*>/);
  });
  it('offers exact-ID support change and same-plane reposition for existing tabletop fixtures',()=>{
    const sameName={...table,id:'other-table'};
    const ui=markup(stove,[table,sameName,stove]);
    expect(ui).toContain('aria-label="設置先"');
    expect(ui).toContain('aria-label="台上を再配置"');
    expect(ui).toContain(`value="${table.id}"`);
    expect(ui).toContain('value="other-table"');
    expect(ui).toContain('X');
    expect(ui).toContain('other-table'.slice(-6));
    expect(ui).toContain('支持面未設定（仮配置）');
    expect(ui).toContain('設備クリアランスや耐荷重の確認ではありません');
  });
  it('keeps one editable support selector beside the authored support measurement',()=>{
    for(const child of [stove,{...stove,supportFixtureId:undefined},{...stove,supportFixtureId:'missing'}]){
      const ui=markup(child,[table,child]);
      const measurement=ui.indexOf('aria-label="卓上支持寸法の確認"');
      const selector=ui.indexOf('aria-label="設置先"');
      expect(measurement).toBeGreaterThan(-1);
      expect(selector).toBeGreaterThan(measurement);
      expect(ui.slice(measurement,selector)).not.toContain('同面の卓上機器間測定');
      expect(ui.match(/aria-label="設置先"/g)).toHaveLength(1);
      expect(ui).toContain('aria-label="卓上設置先"');
    }
    const locked={...stove,locked:true};
    for(const ui of [markup(locked,[table,locked]),markup(stove,fixtures,true)]){
      expect(ui.match(/<select[^>]*aria-label="設置先"[^>]*>/)?.[0]).toContain('disabled');
    }
    expect(markup(table,fixtures)).not.toContain('aria-label="設置先"');
  });
  it('exposes the available countertop explicitly in the catalog without changing selection',()=>{
    const ui=markup(stove,fixtures);
    expect(ui).toContain('aria-label="卓上設置先"');
    expect(ui).toContain(`value="${table.id}"`);
    expect(ui).toContain('支持台未選択');
    expect(ui).toContain('卓上機器だけに適用');
  });
  it.each([false,true])('catalog opens search-first, retains visible support context before the same results (readOnly=%s)',(readOnly)=>{
    const sameName={...table,id:'other-table'};
    const before=JSON.stringify([table,sameName,stove]);
    const html=markup(stove,[table,sameName,stove],readOnly);
    const catalog=html.slice(html.indexOf('<details class="catalog-disclosure asset-catalog"'));
    const search=catalog.match(/<input[^>]*data-catalog-search="true"[^>]*>/)?.[0]??'';
    const support=catalog.match(/<select[^>]*aria-label="卓上設置先"[^>]*>[\s\S]*?<\/select>/)?.[0]??'';
    const markers=['aria-label="実寸プリセットを検索"','id="asset-result-count"','aria-label="実寸プリセットカテゴリ絞り込み。矢印キーで移動"','aria-label="3Dモデル種別"','id="asset-catalog-scope"','aria-label="卓上設置先"','id="asset-catalog-support-scope"','id="asset-preset-results"'];
    let last=-1;
    for(const marker of markers){const index=catalog.indexOf(marker);expect(index).toBeGreaterThan(last);last=index;expect(catalog.split(marker)).toHaveLength(2);}
    expect(catalog.slice(catalog.indexOf('</summary>')+10,catalog.indexOf(search))).not.toMatch(/<(input|select|button|textarea|details)\b/);
    expect(search).toContain('aria-controls="asset-preset-results"');
    expect(search).toContain('aria-describedby="asset-result-count"');
    expect(search).toContain('aria-keyshortcuts="/"');
    expect(search).toContain('style="min-height:44px"');
    expect(search).not.toContain('disabled');
    expect(support).toContain('aria-describedby="asset-catalog-support-scope"');
    expect(support).toContain('style="min-height:44px;min-width:0"');
    expect(support.includes('disabled=""')).toBe(readOnly);
    expect(support).toContain('<option value="" selected="">自動（支持台未選択）</option>');
    expect(support).toContain('value="'+table.id+'"');
    expect(support).toContain('value="other-table"');
    expect(support).toContain('other-table'.slice(-6));
    const selectedCatalog=markup(table,[table,sameName,stove],readOnly).match(/<select[^>]*aria-label="卓上設置先"[^>]*>[\s\S]*?<\/select>/)?.[0]??'';
    expect(selectedCatalog).toContain('<option value="" selected="">自動（'+table.name+'）</option>');
    expect(catalog).toContain('卓上機器だけに適用します。指定台の空き位置を探し、収まらない場合は追加しません。');
    expect(catalog).toContain('内蔵候補は登録情報の照合のみ。外観・表示・施工は未確認。');
    expect(catalog.match(/<button[^>]*class="asset-preset"[^>]*tabindex="0"[^>]*>/g)).toHaveLength(1);
    expect(catalog.match(/<button[^>]*class="asset-tab active"[^>]*tabindex="0"[^>]*>/g)).toHaveLength(1);
    const rows=catalog.match(/<button[^>]*class="asset-preset"[^>]*>/g)??[];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every(row=>row.includes('disabled=""')===readOnly)).toBe(true);
    expect(rows.every(row=>row.includes('title=')&&row.includes('aria-label=')&&row.includes('ミリメートルを追加'))).toBe(true);
    expect(JSON.stringify([table,sameName,stove])).toBe(before);
  });
  it('offers bounded add-count repeats for standalone chairs but not for tabletop equipment',()=>{
    const chair = {...table,kind:'chair' as const,assetPresetId:undefined,supportFixtureId:undefined};
    const standalone=markup(chair,[chair]);
    expect(standalone).toContain('追加複製数');
    expect(standalone).toContain('まとめて複製（+3件）');
    expect(standalone).toContain('追加4件（元は含まない）');
    expect(markup(stove,fixtures)).not.toContain('まとめて複製');
  });
  it('does not select an unresolved, invalid, other-floor or stale support',()=>{
    const invalids=[{...stove,supportFixtureId:'missing'},{...stove,x:99}];
    for(const child of invalids){
      expect(resolveInspectorSupportFixture(child,[table,child])).toBeUndefined();
      const invalidMarkup=markup(child,[table,child]);
      expect(invalidMarkup).not.toContain('支持什器を選択');
      expect(invalidMarkup).toContain('支持什器を確認できません');
    }
    expect(resolveInspectorSupportFixture(stove,[{...table,levelId:'other'},stove])).toBeUndefined();
    expect(resolveInspectorSupportFixture({...stove,supportFixtureId:undefined},fixtures)).toBeUndefined();
    expect(resolveInspectorSupportFixture(table,fixtures)).toBeUndefined();
  });
});


describe('exact fixture coordinate anchor',()=>{
  const fixture={...createFixtureFromPreset(findAssetPreset('ikea-sandsberg-09420394-black')!,3,3),x:1.025,y:2.1,width:1.1,depth:.67,rotation:30};
  it('keeps corner storage while accepting absolute center coordinates',()=>{
    expect(fixturePoseInputValue(fixture,'x','center')).toBeCloseTo(1.575,10);
    expect(fixturePoseInputValue(fixture,'y','center')).toBeCloseTo(2.435,10);
    const moved={...fixture,...fixturePoseInputPatch(fixture,'x',4.1235,'center')};
    expect(fixturePoseInputValue(moved,'x','center')).toBeCloseTo(4.1235,10);
    expect(moved.rotation).toBe(30);
  });
  it('keeps center fixed during one size patch and retains legacy corner resizing',()=>{
    const patch=fixturePoseInputPatch(fixture,'width',1.225,'center');
    expect(patch.width).toBe(1.225);
    expect(fixturePoseInputValue({...fixture,...patch},'x','center')).toBeCloseTo(fixturePoseInputValue(fixture,'x','center'),10);
    const depthPatch=fixturePoseInputPatch(fixture,'depth',.735,'center');
    expect(fixturePoseInputValue({...fixture,...depthPatch},'y','center')).toBeCloseTo(fixturePoseInputValue(fixture,'y','center'),10);
    expect(fixturePoseInputPatch(fixture,'width',1.225,'corner')).toEqual({width:1.225});
  });
});

describe('catalog exact/native versus generic metadata',()=>{
 it('does not label ambiguous S/W as the native exact S or infer installed wall support',()=>{
  expect(catalogModelAvailability('teraoka-webspeeza-sl').label).toBe('汎用3D・寸法参照');
  expect(catalogModelAvailability('teraoka-webspeeza-sl-s').label).toBe('内蔵実寸3D・独自近似');
  expect(catalogModelAvailability('fujitsu-as-x404r2').label).toBe('内蔵実寸3D・要壁面');
  expect(catalogModelAvailability('fujitsu-as-x404r2').detail).toContain('取付施工条件は未認証');
 });
});

it('distinguishes MSHC nominal legacy body from registered ramp configuration without claiming installation',()=>{
 const old=catalogModelAvailability('maruzen-mshc-30se'),next=catalogModelAvailability('maruzen-mshc30se-ramp-reference');
 expect(old.label).toContain('汎用3D・本体D1000');expect(next.label).toContain('参考スロープ');
 expect(next.detail).toContain('本体D1000');expect(next.detail).toContain('参考占有外形D1300');expect(next.detail).toContain('標準付属・固定・施工安全・動作は未確認');
});

it('describes XFX as static registered geometry requiring ceiling host, not emitted light',()=>{
 const status=catalogModelAvailability('panasonic-xfx450denle9');
 expect(status.label).toContain('要天井面・消灯');expect(status.detail).toContain('1250×230×50mm');expect(status.detail).toContain('発光・照度・配光・電気・取付施工は未認証');
});

it('QT300 new registered 15-inch white max419 static OFF differs from old generic',()=>{
 const legacy=catalogModelAvailability('toshibatec-qt300'),native=catalogModelAvailability('toshibatec-qt300-15-white-max419');
 expect(legacy.label).toContain('旧型番参照');expect(native.label).toContain('要支持面・消灯');expect(native.detail).toContain('ベース265×271mm');expect(native.detail).toContain('決済・印刷・電気・耐荷重・施工は未認証');
});

it('RFT MTCJ actual reference and older MNCJ dimensions are distinct, support remains geometry only',()=>{
 const old=catalogModelAvailability('hoshizaki-rft120mncj'),rft=catalogModelAvailability('hoshizaki-rft120mtcj-handle476');
 expect(old.label).toContain('旧寸法要確認');expect(old.detail).toContain('本体D600mm');expect(rft.detail).toContain('1200×476×800mm');expect(rft.detail).toContain('1200×450mm');expect(rft.detail).toContain('実耐荷重');
});

it('SAR new open glass static candidate and prior generic are distinct; cavity does not provide support',()=>{
 const old=catalogModelAvailability('panasonic-sar-es120fu'),newref=catalogModelAvailability('panasonic-sar-es120fu-open-glass');
 expect(old.label).toContain('旧型番参照');expect(newref.label).toContain('上部開放・支持対象外');expect(newref.detail).toContain('1170×870×830mm');expect(newref.detail).toContain('内寸1090×697mm');expect(newref.detail).toContain('ガラス強度');
});

it('MGTX nominal body and fixed backguard candidate never claims actual knob projection or certified occupied depth',()=>{
 const old=catalogModelAvailability('maruzen-mgtx-126e'),next=catalogModelAvailability('maruzen-mgtx126f-backguard1000');
 expect(old.label).toContain('旧型番参照');expect(next.label).toContain('前面突出未確認');expect(next.detail).toContain('全占有奥行未確認');expect(next.detail).toContain('燃焼・接続・熱・荷重・離隔・安全・施工未認証');
});

 it('QT30H fixed18 OFF native and old generic have distinct availability/caveats',()=>{
 const old=catalogModelAvailability('toshibatec-qt30h-12'),exact=catalogModelAvailability('toshibatec-qt30h-12-black-18deg');
 expect(old.label).toContain('旧型番参照');expect(exact.label).toContain('18°固定・要支持面・消灯');expect(exact.detail).toContain('295×265×142mm');expect(exact.detail).toContain('4:3近似');expect(exact.detail).toContain('施工は未認証');
 });

it('BILLY catalog mandatory wall anchoring warning does not certify attachment',()=>{
 const ref=catalogModelAvailability('ikea-billy-80-202');expect(ref.label).toContain('壁固定必須');expect(ref.detail).toContain('固定状態');expect(ref.detail).toContain('施工安全は未確認');expect(ref.detail).toContain('自動変更しません');
});

it('MEHX catalog closed handle scope and old nominal reference remain distinct',()=>{
 const old=catalogModelAvailability('maruzen-mehx-t126'),fresh=catalogModelAvailability('maruzen-mehx-t126-closed632');expect(old.label).toContain('旧公称本体参照');expect(fresh.label).toContain('閉扉参考D632');expect(fresh.detail).toContain('設置占有');expect(fresh.detail).toContain('支持対象外');
});

it('DAIKIN catalog states closed body separate from plate and panel opening, legacy remains generic',()=>{
 const old=catalogModelAvailability('daikin-e-series-f40ztep'),fresh=catalogModelAvailability('daikin-f40ztep-w-indoor-closed');expect(old.label).toContain('旧型番参照');expect(fresh.label).toContain('壁参照必須');expect(fresh.detail).toContain('770×233×285mm');expect(fresh.detail).toContain('D235mm');expect(fresh.detail).toContain('D414mm');expect(fresh.detail).toContain('施工未認証');
});


it('MEHX mobile disclosure keeps primary warnings visible in both scopes and retains full reference text',()=>{
 const base=createFixtureFromPreset(findAssetPreset('maruzen-mehx-t126-closed632')!,3,4);
 const fixture={...base,width:1.2005};const noop=()=>{};
 const ui=renderToStaticMarkup(<Inspector readOnly={false} zones={[]} fixtures={[fixture]} obstacles={[]} walls={[]} openings={[]} ceilings={[]} materials={[]} selection={{type:'fixture',id:fixture.id}} onSelectSupportFixture={noop} onChangeFixtureSupport={noop} onRepeatFurniture={noop} onUpdateZone={noop} onUpdateFixture={noop} onUpdateObstacle={noop} onUpdateWall={noop} onUpdateOpening={noop} onUpdateCeiling={noop} onAddFixture={noop} onAddAssetPreset={noop} onAddObstacle={noop} onAddWall={noop} onAddOpening={noop} onAddCeiling={noop} onDuplicate={noop} onDelete={noop}/>);
 const critical=ui.match(/<div[^>]*aria-label="MEHX-T126閉扉参考外形"[^>]*>[\s\S]*?<\/div>/)?.[0]??'';
 expect(critical).toContain('開扉・設置占有未確認');
 expect(critical).toContain('専用閉扉外形条件外');
 expect(critical).toContain('載置支持対象外／動作・設備接続・荷重・施工未認証');
 const disclosure=ui.match(/<details[^>]*aria-label="MEHXメーカー参考と未認証範囲"[^>]*>[\s\S]*?<\/details>/)?.[0]??'';
 expect(disclosure).toContain('開扉411/392mm');expect(disclosure).toContain('庫内745×520×460mm');
 expect(disclosure).not.toMatch(/^<details[^>]* open[=>]/);
 expect(ui.indexOf('回転後図面外形とFL')).toBeLessThan(ui.indexOf('MEHXメーカー参考と未認証範囲'));
 const legacy=createFixtureFromPreset(findAssetPreset('maruzen-mehx-t126')!,3,4);
 expect(legacy.shapeKey).toBe('cabinet-solid');
});

it('MEHX reference-card compact duplicate retains full desktop/source detail and mismatch text, other fixtures unchanged',()=>{
 const fixture={...createFixtureFromPreset(findAssetPreset('maruzen-mehx-t126-closed632')!,3,4),width:1.2005};
 const status=inspectFixtureModelReference(fixture,{fixtures:[fixture],fixtureTypes:[],assets:[]})!;
 const text=renderToStaticMarkup(<FixtureModelReferenceCard status={status}/>);
 expect(text).toContain('開扉・設置占有／動作・荷重・施工未確認。');
 expect(text).toContain('編集差：幅 +0.5 mm');
 expect(text.match(/開扉411\/392mm/g)?.length).toBe(2); // desktop original + mobile expanded detail
 const other=createFixtureFromPreset(findAssetPreset('ikea-billy-80-202')!,3,4);
 const old=inspectFixtureModelReference(other,{fixtures:[other],fixtureTypes:[],assets:[]})!;
 const otherHtml=renderToStaticMarkup(<FixtureModelReferenceCard status={old}/>);
 expect(otherHtml).not.toContain('mehx-mobile-only');
 expect(otherHtml).toContain('壁への固定必須');
});

it('SS-U1 catalog separates exact fractional height and footprint from old rounded generic',()=>{
 const old=catalogModelAvailability('toshibatec-willpos-one-ssu1'),fresh=catalogModelAvailability('toshibatec-ssu1-156-20deg');expect(old.detail).toContain('H658mm');expect(fresh.label).toContain('20°固定');expect(fresh.detail).toContain('237×200×657.5mm');expect(fresh.detail).toContain('150×200mm');expect(fresh.detail).toContain('全投影外形');expect(fresh.detail).toContain('施工未認証');
});

it('BSM1-126R total backguard reference distinct from worktop and no upper support, old and RN distinct',()=>{
 const old=catalogModelAvailability('maruzen-bsm1-126r'),fresh=catalogModelAvailability('maruzen-bsm1-126r-bg950'),rn=catalogModelAvailability('maruzen-bsm1-126rn');
 expect(old.label).toContain('旧天板高参照');expect(fresh.label).toContain('BG込H950');expect(fresh.detail).toContain('天板高800mm');expect(fresh.detail).toContain('載置支持対象外');expect(fresh.detail).toContain('施工未認証');expect(rn.label).not.toContain('BG込H950');
});

it('FRBC121EB nominal closed separate from older generic and 12-stage source fact, not inner rack',()=>{
 const old=catalogModelAvailability('fujimak-frbc121e'),fresh=catalogModelAvailability('fujimak-frbc121eb-closed');expect(old.label).toContain('旧型番参照');expect(fresh.label).toContain('閉扉停止');expect(fresh.detail).toContain('840×880×1950mm');expect(fresh.detail).toContain('部品寸法図未取得');expect(fresh.detail).toContain('庫内ラック未モデル');expect(fresh.detail).toContain('施工未認証');
});

it('FOS shelf shows exact outer and shelf dimensions but adjustable height reference, old generic distinct',()=>{
 const old=catalogModelAvailability('rakutana-fos-900-470-1500'),fresh=catalogModelAvailability('rakudana-fos-900-470-1500-single-2shelf');expect(old.label).toContain('旧型番参照');expect(fresh.label).toContain('参考棚高');expect(fresh.detail).toContain('900×470×1500mm');expect(fresh.detail).toContain('875×360mm×2');expect(fresh.detail).toContain('独自参考姿勢');expect(fresh.detail).toContain('施工未認証');
});

it('VEDBO white table-only catalog has no chairs, no support and separate generic estimate',()=>{
 const old=catalogModelAvailability('ikea-vedbo-table'),fresh=catalogModelAvailability('ikea-vedbo-10417456-white');expect(old.label).toContain('旧型番参照');expect(fresh.label).toContain('椅子なし');expect(fresh.detail).toContain('1600×950×750mm');expect(fresh.detail).toContain('明示席0');expect(fresh.detail).toContain('載置支持');expect(fresh.detail).toContain('施工未認証');
});

it('TRE standard worktop differs from full backguard H1000 with source depth but approximate inner dimensions',()=>{
 const old=catalogModelAvailability('tanico-tre-3s-120'),fresh=catalogModelAvailability('tanico-tre3s120-bg1000');expect(old.label).toContain('旧天板高参照');expect(fresh.label).toContain('BG込H1000');expect(fresh.detail).toContain('天板850mm');expect(fresh.detail).toContain('三槽深280mm');expect(fresh.detail).toContain('槽W/D/位置近似');expect(fresh.detail).toContain('施工未認証');
});

it('ZAP A25706 catalog shows standalone actual dimensions, supplied base only, old catalog generic',()=>{
 const fresh=catalogModelAvailability('zap-a25706-single-mesh-925515'),old=catalogModelAvailability('zap-gondola-900-450-1200');expect(fresh.detail).toContain('925×515×1200mm');expect(fresh.detail).toContain('呼称900×450mm');expect(fresh.detail).toContain('基台FL110mm');expect(fresh.detail).toContain('上段棚・フック別売');expect(fresh.detail).toContain('独自参考形状');expect(old.label).not.toContain('内蔵実寸3D');
});

it('AGV-G390X closed depth 474.5 exact and 3-pane appearance separate from old generic',()=>{
 const fresh=catalogModelAvailability('sdrs-agvg390x-handle4745'),old=catalogModelAvailability('sanden-agv90x');expect(fresh.detail).toContain('423×460×1378mm');expect(fresh.detail).toContain('取手14.5mm込みD474.5mm');expect(fresh.detail).toContain('網棚317×367mm×4');expect(fresh.detail).toContain('三面ガラス');expect(fresh.detail).toContain('光学');expect(old.label).not.toContain('内蔵実寸3D');
});

it('AGV selected meta-row retains exact half-mm depth, rather than rounded legacy 475',()=>{
 const fixture=createFixtureFromPreset(findAssetPreset('sdrs-agvg390x-handle4745')!,2,2);
 const noop=()=>{};
 const ui=renderToStaticMarkup(<Inspector readOnly={false} zones={[]} fixtures={[fixture]} obstacles={[]} walls={[]} openings={[]} ceilings={[]} materials={[]} selection={{type:'fixture',id:fixture.id}} onSelectSupportFixture={noop} onChangeFixtureSupport={noop} onRepeatFurniture={noop} onUpdateZone={noop} onUpdateFixture={noop} onUpdateObstacle={noop} onUpdateWall={noop} onUpdateOpening={noop} onUpdateCeiling={noop} onAddFixture={noop} onAddAssetPreset={noop} onAddObstacle={noop} onAddWall={noop} onAddOpening={noop} onAddCeiling={noop} onDuplicate={noop} onDelete={noop}/>);
 expect(ui).toMatch(/class="meta-row"[^>]*>.*?423×474\.5×1378mm/);
});
it('SSC fixed-components drawing reference clearly separates published body and maintenance',()=>{
 const status=catalogModelAvailability('maruzen-ssc05msd-fixed740625715');expect(status.detail).toContain('680×560×685mm');expect(status.detail).toContain('740×625×715mm');expect(status.detail).toContain('付属網3');expect(status.detail).toContain('後300/左500mm');expect(status.detail).toContain('現行占有');
});

it('Cimbali shown fixed handle envelope separates body depth, tray and real support scope',()=>{
 const status=catalogModelAvailability('cimbali-m26dt2cptts-handle600');expect(status.detail).toContain('604×547×558mm');expect(status.detail).toContain('604×600×558mm');expect(status.detail).toContain('トレーFL190mm');expect(status.detail).toContain('上121mm');expect(status.detail).toContain('全外形支持必要');expect(status.detail).toContain('施工未確認');
});

it('KALLAX upright catalog retains mandatory unconfirmed wall fixing and no support',()=>{
 const status=catalogModelAvailability('ikea-kallax-20351884-white-upright');expect(status.detail).toContain('765×390×1465mm');expect(status.detail).toContain('8区画');expect(status.detail).toContain('壁固定必須');expect(status.detail).toContain('固定状態・耐荷重・安定・施工未確認');
});

it('labels wire wagon one static lowest shelf and does not promise physical loading or adjustment',()=>{
 const status=catalogModelAvailability('storeexpress-61-753-26-4-black-wire-maxdepth');
 expect(status.detail).toContain('600×450×860mm');
 expect(status.detail).toContain('最大カゴ深710mm');
 expect(status.detail).toContain('FL150mm固定棚は独自近似');
 expect(status.detail).toContain('載置支持・荷重');
});

it('labels JCMC closed-lid reference, distinct internal/open values and no support',()=>{
 const status=catalogModelAvailability('jcm-jcmc310-closed');
 expect(status.detail).toContain('1104×743×852mm');
 expect(status.detail).toContain('1100×690×716mm');
 expect(status.detail).toContain('庫内/開蓋は資料値のみ未モデル');
 expect(status.detail).toContain('載置支持・荷重');
});

it('labels the stationary three-basket stand and its independent reference basket heights',()=>{
 const status=catalogModelAvailability('storeexpress-61-778-61-2-black-net-basket-three-tier');
 expect(status.detail).toContain('320×345×900mm');
 expect(status.detail).toContain('290×330×200mm×3');
 expect(status.detail).toContain('FL90/350/610mm独自参考');
 expect(status.detail).toContain('載置支持・荷重');
});

describe('NKB-120 exact reference inspector hierarchy (presentation pilot only)',()=>{
  const id='aichi-display-nkb120-back-open-box-shelf-reference';
  const original=()=>createFixtureFromPreset(findAssetPreset(id)!,3,4);
  function actualStatus(fixture:Fixture) {
    // Use the exact existing source-backed built-in registration, not a fabricated matched status.
    const asset=builtinAssetForPreset(id)!;
    const f={...fixture,fixtureTypeId:'nkb120-inspector-qa'};
    return inspectFixtureModelReference(f,{fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'nkb120-inspector-qa',assetModelId:asset.id}],assets:[asset]})!;
  }
  it('makes numeric outer dimensions and all material safety limits visible, retains original source words in the closed native detail',()=>{
    const status=actualStatus(original());expect(status.referenceConditionsMatch).toBe(true);expect(status.dimensionStatus).toBe('exact');
    const before=JSON.stringify(status);
    const html=renderToStaticMarkup(<FixtureModelReferenceCard status={status} compactProfile="nkb120"/>);
    expect(html).toContain('data-presentation="compact-nkb120"');
    const [closed,detail]=html.split('<details');
    expect(closed).toContain('登録・図面一致');expect(closed).toContain('登録外形一致：1200×600×1500 mm');
    for(const value of ['幅（mm）','奥行（mm）','高さ（mm）','1200','600','1500','棚位置・枠・車輪・色は推定','メーカー棚30kg/段・資料値のみ','メーカー価格未確認','支持・荷重・移動・施工ほか','未認証','3D・現物は別確認'])expect(closed).toContain(value);
    expect(closed).not.toContain(status.referenceNote!);expect(detail).toContain(status.referenceNote!);expect(detail).toContain('支持・荷重・移動・扉可動・安定・衛生・施工未認証');expect(detail).toContain(status.headline);expect(detail).toContain(status.registration);
    expect(detail).toContain('登録・編集寸法の詳細');expect(detail).toContain('メーカー資料・留意事項');expect(detail).not.toMatch(/^[^>]* open[=>]/);
    expect((html.match(/data-model-dimension=/g)??[]).length).toBe(3);expect(JSON.stringify(status)).toBe(before);
  });
  it('preserves complete existing output byte-for-byte for mismatch and unrelated models, even if compact profile requested',()=>{
    const fixture=original();
    for(const edited of [{...fixture,width:fixture.width+.0001},{...fixture,model:'NKB-150'},{...fixture,placementMode:'surface' as const},{...fixture,phase:'demolish' as const}]){
      const status=actualStatus(edited);expect(status.referenceConditionsMatch).toBe(false);
      expect(renderToStaticMarkup(<FixtureModelReferenceCard status={status} compactProfile="nkb120"/>)).toBe(renderToStaticMarkup(<FixtureModelReferenceCard status={status}/>));
    }
    for(const id of ['ikea-billy-80-202','maruzen-mehx-t126-closed632','storeexpress-lateral-showcase-90-180']){
      const f=createFixtureFromPreset(findAssetPreset(id)!,3,4);
      const status=inspectFixtureModelReference(f,{fixtures:[f],fixtureTypes:[],assets:[]})!;
      expect(renderToStaticMarkup(<FixtureModelReferenceCard status={status} compactProfile="nkb120"/>)).toBe(renderToStaticMarkup(<FixtureModelReferenceCard status={status}/>));
    }
  });
  it('fails closed on missing warning source or legacy-block reason, without suppressing the old notice',()=>{
    const status=actualStatus(original());const noNote={...status,referenceNote:null};
    expect(renderToStaticMarkup(<FixtureModelReferenceCard status={noNote} compactProfile="nkb120"/>)).toBe(renderToStaticMarkup(<FixtureModelReferenceCard status={noNote}/>));
    const blocked=renderToStaticMarkup(<FixtureModelReferenceCard status={status} compactProfile="nkb120" legacyUpgradeBlockReason="要確認"/>);
    expect(blocked).not.toContain('compact-nkb120');expect(blocked).toContain('専用モデル切替不可：要確認');expect(blocked).toContain(status.referenceNote!);
  });
});

describe('exact KZ board compact reference family, two standalone variants only',()=>{
  const variants=[
    {id:'storeexpress-61-535-29-1-black-board-double',profile:'kz-board-double' as const,model:'61-535-29-1',dims:'1226×876×1200',facts:['呼称W1200／単体+26mm']},
    {id:'storeexpress-61-26-5-1-white-board-single',profile:'kz-board-single' as const,model:'61-26-5-1',dims:'926×478×1200',facts:['呼称W900／単体+26mm']},
  ];
  function actualStatus(id:string,edit:Partial<Fixture>={},external=false) {
    const builtin=builtinAssetForPreset(id)!,asset=external?{...builtin,id:'external-kz',storageKey:'indexeddb:external-kz'}:builtin;
    const f={...createFixtureFromPreset(findAssetPreset(id)!,3,4),fixtureTypeId:'kz-inspector-qa',...edit};
    return inspectFixtureModelReference(f,{fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'kz-inspector-qa',assetModelId:asset.id}],assets:[asset]})!;
  }
  it.each(variants)('shows catalog call-width vs exact standalone $model, estimated facts and caution without losing original note',v=>{
    const status=actualStatus(v.id);expect(status.referenceConditionsMatch).toBe(true);expect(status.dimensionStatus).toBe('exact');
    const before=JSON.stringify(status);
    const html=renderToStaticMarkup(<FixtureModelReferenceCard status={status} compactProfile={v.profile}/>);
    expect(html).toContain('data-presentation="compact-kz-board"');const [closed,detail]=html.split('<details');
    expect(closed).toContain(v.model);expect(closed).toContain('登録・図面一致');expect(closed).toContain(v.dims);
    for(const fact of v.facts)expect(closed).toContain(fact);
    expect(closed).toContain('支持・荷重・固定・安定・施工');expect(closed).toContain('未認証');
    expect(closed).not.toContain(status.referenceNote!);expect(closed).not.toContain('床板D400');expect(closed).not.toContain('FL110');expect(detail).toContain(status.referenceNote!);expect(detail).toContain('上段棚・連結・キャスターなし');expect(detail).toContain('FL110');expect(detail).toContain('床板D400');
    expect(detail).toContain('aria-label="登録・編集寸法の詳細"');expect(detail).toContain('aria-description="メーカー資料・留意事項"');
    expect(detail).not.toMatch(/^[^>]* open[=>]/);expect((html.match(/data-model-dimension=/g)??[]).length).toBe(3);
    expect(JSON.stringify(status)).toBe(before);
  });
  it('never condenses mismatched, unsupported, wrong-profile or old net references',()=>{
    for(const v of variants){
      const f=createFixtureFromPreset(findAssetPreset(v.id)!,3,4);
      const cases=[actualStatus(v.id,{width:f.width+.0001}),actualStatus(v.id,{model:'legacy-net'}),actualStatus(v.id,{placementMode:'surface'}),actualStatus(v.id,{phase:'demolish'}),actualStatus(v.id,{},true)];
      for(const s of cases){expect(s.referenceConditionsMatch).toBe(false);expect(renderToStaticMarkup(<FixtureModelReferenceCard status={s} compactProfile={v.profile}/>)).toBe(renderToStaticMarkup(<FixtureModelReferenceCard status={s}/>));}
      const matched=actualStatus(v.id);const other=v.profile==='kz-board-double'?'kz-board-single':'kz-board-double';
      expect(renderToStaticMarkup(<FixtureModelReferenceCard status={matched} compactProfile={other}/>)).toBe(renderToStaticMarkup(<FixtureModelReferenceCard status={matched}/>));
      const noNote={...matched,referenceNote:null};expect(renderToStaticMarkup(<FixtureModelReferenceCard status={noNote} compactProfile={v.profile}/>)).toBe(renderToStaticMarkup(<FixtureModelReferenceCard status={noNote}/>));
    }
    const net=actualStatus('storeexpress-61-651-3-1-black-net-double');
    expect(renderToStaticMarkup(<FixtureModelReferenceCard status={net} compactProfile="kz-board-double"/>)).toBe(renderToStaticMarkup(<FixtureModelReferenceCard status={net}/>));
  });
});
