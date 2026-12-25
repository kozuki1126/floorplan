import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {CatalogPresetIdentity,catalogLabelAlreadyShowsModel} from './CatalogPresetIdentity';
describe('catalog exact already-visible model deduplication',()=>{
 it.each([
  ['MIH-02C 業務用IH調理器（後部突出・静止参考）','MIH-02C'],
  ['TRE-WT-150NB ステンレス作業台','TRE-WT-150NB'],
  ['棚（KALLAX 203.518.84）','KALLAX 203.518.84'],
  ['設備 XFX450DEN LE9','XFX450DEN LE9'],
  ['61-830-2-1','61-830-2-1'],
 ])('matches only full separated literal model (%s)',(label,model)=>expect(catalogLabelAlreadyShowsModel(label,model)).toBe(true));
 it.each([
  ['HR-120BT3 冷蔵庫','HR-120BT'],
  ['A61-830-2-1 棚','61-830-2-1'],
  ['61-830-2-10 棚','61-830-2-1'],
  ['61-830-2-1/2','61-830-2-1'],
  ['61-830-2-1+追加','61-830-2-1'],
  ['MIH-02C調理器','MIH-02C'],
  ['mih-02c 調理器','MIH-02C'],
  ['MIH－02C 調理器','MIH-02C'],
  ['MOD-2 MAGNUM ON DEMAND','MOD-2 (MAGNUM ON DEMAND)'],
  ['台',''],
  ['装置（ABC）','ABC'],
 ])('keeps near, composite, ambiguous or non-code identity (%s)',(label,model)=>expect(catalogLabelAlreadyShowsModel(label,model)).toBe(false));
 it('keeps title full and exact old markup for non-matching rows',()=>{
  const label='MIH-02C 業務用IH調理器',manufacturer='マルゼン',model='MIH-02C';
  const html=renderToStaticMarkup(<CatalogPresetIdentity label={label} manufacturer={manufacturer} model={model}/>);
  expect(html).toBe('<span class="asset-preset-model" title="マルゼン / MIH-02C" data-catalog-model-in-name="true" style="flex:0 1 auto">マルゼン</span>');
  expect(renderToStaticMarkup(<CatalogPresetIdentity label="旧汎用機種" manufacturer={manufacturer} model={model}/>)).toBe('<span class="asset-preset-model" title="マルゼン / MIH-02C">マルゼン / MIH-02C</span>');
  expect(renderToStaticMarkup(<CatalogPresetIdentity label={label} manufacturer="" model={model}/>)).toBe('<span class="asset-preset-model" title=" / MIH-02C"> / MIH-02C</span>');
 });
});
