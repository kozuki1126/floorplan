import {describe,it,expect} from 'vitest';
import {ASSET_CATEGORY_ORDER,FIXTURE_ASSET_PRESETS,findAssetPreset} from '../data/fixtureAssets';
import {builtinManifestForPreset} from './builtinAssets';
import {buildCatalogSearchIndex,catalogNativeManifest,normalizeCatalogQuery,searchCatalog} from './catalogSearch';

const index=buildCatalogSearchIndex(FIXTURE_ASSET_PRESETS);
const ids=(query:string)=>searchCatalog(index,query,'all','all').results.map(e=>e.preset.id);
describe('read-only catalog search and availability facets',()=>{
 it('normalizes full width, Unicode hyphens, halfwidth kana, case and dimension punctuation without mutating display strings',()=>{
  expect(normalizeCatalogQuery('  ﾏﾙｾﾞﾝ　ＭＥＧ－０６６  ')).toBe('まるぜん meg-066');
  expect(normalizeCatalogQuery('６００ × ６３０ × ４００')).toBe('600x630x400');
  expect(normalizeCatalogQuery('MEGー066')).toBe('meg-066');
  expect(normalizeCatalogQuery('ショーケース')).toBe('しょーけーす');
  expect(normalizeCatalogQuery('AS‑X404R2−W')).toBe('as-x404r2-w');
 });
 it.each([
  ['マルゼン MEG066','maruzen-meg066'],
  ['ﾏﾙｾﾞﾝ　ＭＥＧ－０６６','maruzen-meg066'],
  ['マルゼン 二槽 しんく','maruzen-bs2-126n'],
  ['600 × 630 × 400','maruzen-meg066'],
  ['AS-X404R2-W','fujitsu-as-x404r2'],
  ['ストアエキスプレス 61830392','storeexpress-lateral-showcase-90-180'],
  ['ＷｅｂＳｐｅｅｚａＳＬーＳ','teraoka-webspeeza-sl-s'],
  ['マルゼン 前面保護棒','maruzen-meg066'],
  ['storeexpress-lateral-showcase-90-180','storeexpress-lateral-showcase-90-180'],
 ])('matches normalized / cross-field query %s',(query,id)=>expect(ids(query)).toContain(id));
 it('requires all terms, no fabricated fuzzy matches, retains source order for clear search',()=>{
  expect(ids('MEG066 架空メーカー不一致')).toEqual([]);
  expect(ids('WebSpeezaSL-S/W')).not.toContain('teraoka-webspeeza-sl-s');
  expect(ids('')).toEqual(FIXTURE_ASSET_PRESETS.map(p=>p.id));
  expect(ids('   ')).toEqual(ids(''));
 });
 it('prioritizes exact official model and independently tracks ambiguous legacy S/W',()=>{
  const matched=searchCatalog(index,'WebSpeezaSL-S','pos','all');
  expect(matched.results[0]?.preset.id).toBe('teraoka-webspeeza-sl-s');
  expect(searchCatalog(index,'寺岡精工 WebSpeezaSL-S','pos','all').results[0]?.preset.id).toBe('teraoka-webspeeza-sl-s');
  expect(matched.results.some(e=>e.preset.id==='teraoka-webspeeza-sl'&&!e.native)).toBe(true);
  expect(catalogNativeManifest(findAssetPreset('teraoka-webspeeza-sl-s'))).not.toBeNull();
  expect(catalogNativeManifest(findAssetPreset('teraoka-webspeeza-sl'))).toBeNull();
  const exact=findAssetPreset('teraoka-webspeeza-sl-s')!;
  expect(catalogNativeManifest({...exact,widthMm:1600})).toBeNull();
  expect(catalogNativeManifest(findAssetPreset('ikea-sandsberg-chair-80605430-black'))?.placementMode).toBe('floor');
  const allRegistered=FIXTURE_ASSET_PRESETS.filter(p=>builtinManifestForPreset(p.id)).map(p=>p.id);
  expect(index.filter(e=>e.native).map(e=>e.preset.id)).toEqual(allRegistered);

 });
 it('facets count only matches to the other active filters, partition exactly, and never mutate source',()=>{
  const before=JSON.stringify(FIXTURE_ASSET_PRESETS);
  for(const query of ['','マルゼン','WebSpeezaSL-S','架空不存在']){
   for(const category of ['all',...ASSET_CATEGORY_ORDER]as const){
    const all=searchCatalog(index,query,category,'all'),builtin=searchCatalog(index,query,category,'builtin'),generic=searchCatalog(index,query,category,'generic');
    expect(all.results.length).toBe(builtin.results.length+generic.results.length);
    expect(all.modelCounts.all).toBe(all.results.length);
    expect(all.modelCounts.builtin).toBe(builtin.results.length);expect(all.modelCounts.generic).toBe(generic.results.length);
    expect(builtin.results.every(entry=>entry.native)).toBe(true);expect(generic.results.every(entry=>!entry.native)).toBe(true);
    expect(Object.values(all.categoryCounts).reduce((a,b)=>a+b,0)).toBe(all.categoryAll);
    expect(Object.values(builtin.categoryCounts).reduce((a,b)=>a+b,0)).toBe(builtin.categoryAll);
    if(category!=='all')expect(builtin.results.length).toBe(builtin.categoryCounts[category]);
   }
  }
  expect(JSON.stringify(FIXTURE_ASSET_PRESETS)).toBe(before);
 });
 it('retains every current catalog model and preset identifier, including fullwidth-form inputs',()=>{
  const all=searchCatalog(index,'','all','all');expect(all.results.length).toBe(FIXTURE_ASSET_PRESETS.length);
  for(const {preset,native}of index){
   expect(ids(preset.model)).toContain(preset.id);
   expect(ids(preset.id)).toContain(preset.id);
   const wide=preset.model.replace(/[!-~]/g,c=>String.fromCharCode(c.charCodeAt(0)+0xFEE0));
   expect(ids(wide)).toContain(preset.id);
   if(native)expect(catalogNativeManifest(preset)?.dimensionsMm).toEqual({width:preset.widthMm,depth:preset.depthMm,height:preset.heightMm});
  }
 });
});

it('keeps MSHC body-only and installed-reference catalog candidates separate',()=>{
 const all=searchCatalog(index,'MSHC-30SE','kitchen','all');
 expect(all.results.map(e=>e.preset.id)).toEqual(['maruzen-mshc30se-ramp-reference','maruzen-mshc-30se']);
 expect(searchCatalog(index,'MSHC-30SE','kitchen','builtin').results.map(e=>e.preset.id)).toEqual(['maruzen-mshc30se-ramp-reference']);
 expect(searchCatalog(index,'MSHC-30SE','kitchen','generic').results.map(e=>e.preset.id)).toEqual(['maruzen-mshc-30se']);
});

it('finds XFX by formal kit model and dedicated lighting category, not HVAC',()=>{
 expect(ids('ＸＦＸ４５０ＤＥＮ ＬＥ９')[0]).toBe('panasonic-xfx450denle9');
 expect(searchCatalog(index,'XFX450DEN LE9','lighting','builtin').results.map(e=>e.preset.id)).toEqual(['panasonic-xfx450denle9']);
 expect(searchCatalog(index,'XFX450DEN LE9','hvac','all').results).toHaveLength(0);
});

it('QT300 dedicated white max-height registered candidate and old generic stay distinct',()=>{
 const builtin=searchCatalog(index,'QT-300','pos','builtin').results.map(e=>e.preset.id);
 const generic=searchCatalog(index,'QT-300','pos','generic').results.map(e=>e.preset.id);
 expect(builtin).toContain('toshibatec-qt300-15-white-max419');expect(generic).toContain('toshibatec-qt300');expect(generic).not.toContain('toshibatec-qt300-15-white-max419');
});

it('RFT-120MTCJ exact native and old RFT-120MNCJ are not aliases',()=>{
 const exact=searchCatalog(index,'RFT-120MTCJ','refrigeration','builtin').results.map(e=>e.preset.id);
 const old=searchCatalog(index,'RFT-120MNCJ','refrigeration','generic').results.map(e=>e.preset.id);
 expect(exact).toEqual(['hoshizaki-rft120mtcj-handle476']);expect(old).toContain('hoshizaki-rft120mncj');
 expect(findAssetPreset('hoshizaki-rft120mncj')?.depthMm).toBe(450);
});

it('SAR open glass native is distinct from prior same-model generic',()=>{
 expect(searchCatalog(index,'SAR-ES120FU','refrigeration','builtin').results.map(e=>e.preset.id)).toEqual(['panasonic-sar-es120fu-open-glass']);
 expect(searchCatalog(index,'SAR-ES120FU','refrigeration','generic').results.map(e=>e.preset.id)).toContain('panasonic-sar-es120fu');
});

it('MGTX nominal F and prior E generic exact model results remain separate',()=>{
 expect(searchCatalog(index,'MGTX-126F','kitchen','builtin').results.map(e=>e.preset.id)).toEqual(['maruzen-mgtx126f-backguard1000']);
 expect(searchCatalog(index,'MGTX-126E','kitchen','generic').results.map(e=>e.preset.id)).toContain('maruzen-mgtx-126e');
 expect(findAssetPreset('maruzen-mgtx-126e')?.heightMm).toBe(800);
});

 it('QT30H exact black fixed18 native and old identical model label generic remain distinct',()=>{
 const native=searchCatalog(index,'QT-30H','pos','builtin').results.map(e=>e.preset.id);
 const legacy=searchCatalog(index,'QT-30H','pos','generic').results.map(e=>e.preset.id);
 expect(native).toContain('toshibatec-qt30h-12-black-18deg');expect(legacy).toContain('toshibatec-qt30h-12');expect(legacy).not.toContain('toshibatec-qt30h-12-black-18deg');
 });

it('BILLY same catalog ID has one native candidate with exact article query',()=>{
 const found=searchCatalog(index,'005.220.47','furniture','builtin').results.map(e=>e.preset.id);expect(found.filter(id=>id==='ikea-billy-80-202')).toHaveLength(1);
});

it('MEHX new closed632 native and old body600 generic remain distinct',()=>{
 const native=searchCatalog(index,'MEHX-T126','kitchen','builtin').results.map(e=>e.preset.id),old=searchCatalog(index,'MEHX-T126','kitchen','generic').results.map(e=>e.preset.id);
 expect(native).toContain('maruzen-mehx-t126-closed632');expect(old).toContain('maruzen-mehx-t126');expect(old).not.toContain('maruzen-mehx-t126-closed632');
});
