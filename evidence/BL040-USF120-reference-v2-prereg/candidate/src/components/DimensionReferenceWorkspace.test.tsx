import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {buildBusinessSampleDocument} from '../lib/businessSampleDocument';
import {parseDocument} from '../lib/storage';
import {blankReferenceDraft,entryFromDraft,pilotDraft,referenceVersionForEntries} from '../lib/dimensionReferenceWorkspaceState';
import {DimensionReferenceWorkspaceView,DimensionReferenceMeasurementCard,DimensionReferenceWorkspace} from './DimensionReferenceWorkspace';
import bakeryText from '../../assets/samples/business-samples-linked.json?raw';
import treText from '../../assets/samples/bakery-tre-nb-width-trial.json?raw';
import hrText from '../../assets/samples/ramen-hr120bt-cold-access-trial.json?raw';
const bakery=()=>buildBusinessSampleDocument(JSON.parse(bakeryText).scenes.find((s:{id:string})=>s.id==='bakery')).document;
const tre=()=>buildBusinessSampleDocument(JSON.parse(treText)).document;
const value=<T,>(r:{ok:true;value:T}|{ok:false;reason:string})=>{if(!r.ok)throw Error(r.reason);return r.value;};
const noop=()=>{};
const callbacks={onDraft:noop,onSubmit:noop,onSelect:noop,onNew:noop,onUndo:noop,onDelete:noop,onClose:noop,onDiscardClose:noop,onStay:noop,onExport:noop,onImport:noop};
describe('dimension reference workspace SSR candidate only; actual interactions separate',()=>{
 it('entry is opt-in empty; no seeded normal fixture and no normal export control',async()=>{
  const doc=bakery(),raw=JSON.stringify(doc),version=value(await referenceVersionForEntries(raw,doc,[]));
  const text=renderToStaticMarkup(<DimensionReferenceWorkspaceView doc={doc} draft={blankReferenceDraft('level_ground')} version={version} loading={false} stale={false} error="" canUndo={false} confirmClose={false} {...callbacks}/>);
  expect(text).toContain('まだ候補はありません');expect(text).toContain('元図面・通常什器・BOM・通常書類を変更しません');expect(text).toContain('参照試験JSONを保存');expect(text).not.toContain('data-reference-result');expect(text).not.toContain('GLB 3Dモデル');expect(JSON.stringify(doc)).toBe(raw);
  const initial=renderToStaticMarkup(<DimensionReferenceWorkspace document={doc} rawDocument={raw} onClose={noop}/>);expect(initial).toContain('参照条件を確認中');
 });
 it('BW selected reference presents actual dimension delta, source and non-registration',async()=>{
  const doc=bakery(),draft=pilotDraft(doc,'bw186n')!,entry=value(entryFromDraft(draft,'ref:r1')),version=value(await referenceVersionForEntries(JSON.stringify(doc),doc,[entry]));
  const text=renderToStaticMarkup(<DimensionReferenceMeasurementCard measurement={version.measured[0]}/>);
  for(const t of ['未採用・視覚HOLD','閉静止モデル W×D×H','元SKUとの別製品比較','±0 / ±0 / -50','88,000円','元メーカー参考価格','未照合','元の配置を置換・変更しません','数量、概算、書類の合計へ追加しません'])expect(text).toContain(t);
  expect(text).not.toContain('実寸確認済み');
  expect((text.match(/data-reference-summary=/g)||[]).length).toBe(4);
  for(const key of ['closed-dimensions','comparison-delta','frame-residual','reference-price'])expect(text).toContain('data-reference-summary="'+key+'"');
  expect(text).toContain('仮枠未指定');expect(text).toContain('実最大占有・可動・施工・支持・荷重未確認。元の設備要求は未充足。');
  expect(text).toMatch(/<details class="drw-result-details" data-reference-details="ref:r1">/);expect(text).not.toMatch(/<details[^>]*open=""[^>]*data-reference-details/);
  expect(text.indexOf('data-reference-summary="reference-price"')).toBeLessThan(text.indexOf('data-reference-details'));
 });
 it('TO reference shows residual 108/80 and price separate from unresolved 8 gaps',async()=>{
  const doc=tre(),raw=JSON.stringify(doc),draft=pilotDraft(doc,'to500-sa1208')!,entry=value(entryFromDraft(draft,'ref:r1')),version=value(await referenceVersionForEntries(raw,doc,[entry]));
  const text=renderToStaticMarkup(<DimensionReferenceWorkspaceView doc={doc} draft={draft} selectedId={entry.id} version={version} loading={false} stale={false} error="" canUndo={true} confirmClose={false} {...callbacks}/>);
  for(const t of ['既存未配置要件 8件','状態を変更しない','+108 / +80','190,000円','未採用・視覚HOLD','data-reference-id="ref:r1"','参考の元に戻す'])expect(text).toContain(t);
  expect(text).toContain('比較元なし');expect(text).toContain('data-reference-summary="frame-residual"');expect(text).toContain('data-reference-details="ref:r1"');expect(doc.fixtures).toHaveLength(9);expect(JSON.stringify(doc)).toBe(raw);
 });
 it('HR sidecar card separates nominal800 and closed833, deficit and other SKU; no normal adoption',async()=>{
  const doc=parseDocument(JSON.stringify(buildBusinessSampleDocument(JSON.parse(hrText)).document))!,raw=JSON.stringify(doc),draft=pilotDraft(doc,'hr120b3')!,entry=value(entryFromDraft(draft,'ref:r1')),version=value(await referenceVersionForEntries(raw,doc,[entry]));
  const text=renderToStaticMarkup(<DimensionReferenceWorkspaceView doc={doc} draft={draft} selectedId={entry.id} version={version} loading={false} stale={false} error="" canUndo={true} confirmClose={false} {...callbacks}/>);
  for(const t of ['既存未配置要件 5件','HR-120B3','HR-120BT','1,200×833×1,910','公称 1,200×800×1,910','固定閉取手＋33mm','±0 / +150 / ±0','+200 / -83','+50 / +150 / +50 / -133','1,463,000円','未採用・視覚HOLD','仮枠外','元の設備要求は未充足','閉参考','HR-120B3 深型比較を入力'])expect(text).toContain(t);
  expect(text).not.toContain('実寸確認済み');expect(JSON.stringify(doc)).toBe(raw);expect(doc.fixtures).toHaveLength(22);
 });
 it('MRS selected reference discloses nominal, closed, open drawing and keeps HOLD & exact old project',async()=>{
  const doc=buildBusinessSampleDocument(JSON.parse(bakeryText).scenes.find((x:{id:string})=>x.id==='mini-super')).document,raw=JSON.stringify(doc),draft=pilotDraft(doc,'mrs180fwtr2')!,entry=value(entryFromDraft(draft,'ref:r1')),version=value(await referenceVersionForEntries(raw,doc,[entry]));
  const text=renderToStaticMarkup(<DimensionReferenceWorkspaceView doc={doc} draft={draft} selectedId={entry.id} version={version} loading={false} stale={false} error="" canUndo={true} confirmClose={false} {...callbacks}/>);
  for(const t of ['MRS-180FWTR2','未採用・視覚HOLD','1,800×743.5×1,900','公称 1,800×650×1,900','開図D 1,262 mm（資料）','開図資料値（離隔ではない）','110°','横方向資料 227 mm','調整高資料値（未実装）','+2,000 / +256.5','2,314,000円','既存未配置要件 9件','MRS-180FWTR2 冷凍枠の参考を入力','元の設備要求は未充足'])expect(text).toContain(t);
  expect(text).not.toContain('実寸確認済み');expect(text).not.toContain('GLB 3Dモデル');expect(doc.fixtures).toHaveLength(60);expect(JSON.stringify(doc)).toBe(raw);
 });
 it('stale/close-confirmation state visible with disabled reference form',()=>{
  const doc=bakery(),draft=blankReferenceDraft('level_ground');const s=renderToStaticMarkup(<DimensionReferenceWorkspaceView doc={doc} draft={draft} loading={false} stale={true} error="" canUndo={false} confirmClose={true} {...callbacks}/>);
  expect(s).toContain('基準図面が更新されました');expect(s).toContain('保存・変更を停止');expect(s).toContain('参照だけ破棄して閉じる');expect(s).toContain('<fieldset disabled=""');
 });
});

describe('BL039 scope-specific notice, registered scale is not an unregistered candidate',()=>{
 const old='候補は未登録・視覚HOLD。図上閉静止参考のみ（実占有・施工・機能・支持・AAA品質は未確認）。通常の見積・図面・要求充足とは別です。';
 const current='未採用候補のみ未登録・視覚HOLD。既登録秤は参考位置のみ。図上閉静止参考のみ（実占有・施工・機能・支持・AAA品質は未確認）。通常の見積・図面・要求充足とは別です。';
 async function ready(doc:ReturnType<typeof bakery>,levelId='level_ground',stale=false,loading=false){
  const version=value(await referenceVersionForEntries(JSON.stringify(doc),doc,[]));
  return renderToStaticMarkup(<DimensionReferenceWorkspaceView doc={doc} draft={blankReferenceDraft(levelId)} version={version} loading={loading} stale={stale} error="" canUndo={false} confirmClose={false} {...callbacks}/>);
 }
 it('exact source ready only: differentiates reference position from other unregistered candidates and keeps every caution',async()=>{
  const doc=parseDocument(JSON.stringify(bakery()))!,before=JSON.stringify(doc),html=await ready(doc);
  expect(html).toContain('<p class="drw-notice">'+current+'</p>');
  expect(html).toContain('data-role="uds-tabletop-reference"');
  expect(html).not.toContain('<p class="drw-notice">'+old+'</p>');
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('unready/other industry preserve complete original notice exactly',async()=>{
  const doc=parseDocument(JSON.stringify(bakery()))!;
  for(const html of [await ready(doc,'level_ground',true),await ready(doc,'level_ground',false,true),await ready(doc,'level_upper'),await ready(parseDocument(JSON.stringify(buildBusinessSampleDocument(JSON.parse(hrText)).document))!)]){
   expect(html).toContain('<p class="drw-notice">'+old+'</p>');
   expect(html).not.toContain('data-role="uds-tabletop-reference"');
   expect(html).not.toContain(current);
  }
  const changed=structuredClone(doc);changed.fixtures[0].x+=.0001;
  const edited=await ready(changed);
  expect(edited).toContain('<p class="drw-notice">'+old+'</p>');
  expect(edited).not.toContain('data-role="uds-tabletop-reference"');
 });
});

describe('RSC provisional nominal reference, not an ordinary product',()=>{
 it('explicit draft and reference result keep assumed closed pose, unknown price, source and non-admission visible',async()=>{
  const doc=bakery(),raw=JSON.stringify(doc),draft={...blankReferenceDraft('level_ground'),candidateKey:'rsc-d150kh' as const,xMm:'350',yMm:'5200',frameEnabled:true,frameX:'350',frameY:'5200',frameW:'3500',frameD:'650'};
  const entry=value(entryFromDraft(draft,'ref:rsc')),version=value(await referenceVersionForEntries(raw,doc,[entry]));
  const text=renderToStaticMarkup(<DimensionReferenceMeasurementCard measurement={version.measured[0]}/>);
  for(const t of ['RSC-D150KH','未登録・視覚HOLD','原寸参考 W×D×H','1,500×450×800','閉姿勢は推定','価格未確認','積算対象外','胴部 W×D（資料）','1,460 × 410','系列写真・寸法図（部分開）','元の設備要求は未充足','+2,000 / +200','数量、概算、書類の合計へ追加しません'])expect(text).toContain(t);
  expect(text).not.toContain('0円');expect(text).not.toContain('>価格資料</a>');expect(text).not.toContain('実寸確認済み');
  expect((text.match(/data-reference-summary=/g)||[]).length).toBe(4);
  expect(text.indexOf('価格未確認')).toBeLessThan(text.indexOf('data-reference-details'));
  expect(text).not.toMatch(/<details[^>]*open=""[^>]*data-reference-details/);
  const full=renderToStaticMarkup(<DimensionReferenceWorkspaceView doc={doc} draft={draft} version={version} loading={false} stale={false} error="" canUndo={true} confirmClose={false} {...callbacks}/>);
  for(const t of ['RSC-D150KH 1500×450×800 mm（原寸参考・閉推定）','閉姿勢は推定・視覚HOLD・価格未確認（積算対象外）','data-reference-id="ref:rsc"','寸法参考に追加','参照試験JSONを保存'])expect(full).toContain(t);
  expect(full).not.toContain('GLB 3Dモデル');expect(pilotDraft(doc,'rsc-d150kh')).toBeNull();expect(JSON.stringify(doc)).toBe(raw);
 });
});

describe('SAR-V660K is explicitly front-open empty, not a closed cabinet',()=>{
 it('shows 670 modeled versus 650 nominal and no closed-pose or unknown-price confusion',async()=>{
  const doc=buildBusinessSampleDocument(JSON.parse(bakeryText).scenes.find((x:{id:string})=>x.id==='convenience')).document,raw=JSON.stringify(doc),
   draft={...blankReferenceDraft('level_ground'),candidateKey:'sar-v660k' as const,xMm:'3300',yMm:'250',frameEnabled:true,frameX:'3300',frameY:'250',frameW:'8400',frameD:'850'};
  const entry=value(entryFromDraft(draft,'ref:sar')),version=value(await referenceVersionForEntries(raw,doc,[entry]));
  const card=renderToStaticMarkup(<DimensionReferenceMeasurementCard measurement={version.measured[0]}/>);
  for(const t of ['SAR-V660K','未登録・視覚HOLD','原寸参考 W×D×H','1,790×670×1,650','前面開放・空・消灯','公称D650 / 上部＋20mm','価格未確認','積算対象外','前面開放・静止モデル W×D×H','1,790 × 650 × 1,650','図面上部奥行（離隔ではない）','メーカー個別寸法図','上棚左右5組10枚＋下デッキ','元の設備要求は未充足','+6,610 / +180'])expect(card).toContain(t);
  for(const t of ['閉参考','閉姿勢は推定','閉静止モデル','0円','>価格資料</a>','実寸確認済み'])expect(card).not.toContain(t);
  expect(card).toContain('data-reference-summary="open-dimensions"');expect(card).not.toContain('data-reference-summary="closed-dimensions"');
  expect((card.match(/data-reference-summary=/g)||[]).length).toBe(4);
  expect(card.indexOf('公称D650 / 上部＋20mm')).toBeLessThan(card.indexOf('data-reference-details'));
  expect(card.indexOf('価格未確認')).toBeLessThan(card.indexOf('data-reference-details'));
  const full=renderToStaticMarkup(<DimensionReferenceWorkspaceView doc={doc} draft={draft} version={version} loading={false} stale={false} error="" canUndo={true} confirmClose={false} {...callbacks}/>);
  for(const t of ['SAR-V660K 1790×670×1650 mm（前面開放・原寸参考）','前面開放・空・消灯・視覚HOLD・価格未確認（積算対象外）','公称D650 / 図面上部D670（＋20mm）','図上静止参考のみ','data-reference-id="ref:sar"','寸法参考に追加','参照試験JSONを保存'])expect(full).toContain(t);
  expect(full).not.toContain('図上閉静止参考のみ');expect(full).not.toContain('GLB 3Dモデル');
  const changedDraft=renderToStaticMarkup(<DimensionReferenceWorkspaceView doc={doc} draft={blankReferenceDraft('level_ground')} version={version} loading={false} stale={false} error="" canUndo={true} confirmClose={false} {...callbacks}/>);
  expect(changedDraft).toContain('図上静止参考のみ');expect(changedDraft).not.toContain('図上閉静止参考のみ');
  expect(pilotDraft(doc,'sar-v660k')).toBeNull();expect(JSON.stringify(doc)).toBe(raw);
 });
});


describe('USF reference is a closed model, open drawing separate, no ordinary product or price admission',()=>{
 it('keeps source offset, negative open-drawing residual, electrical and visual limits visible without modifying current CVS',async()=>{
  const doc=buildBusinessSampleDocument(JSON.parse(bakeryText).scenes.find((x:{id:string})=>x.id==='convenience')).document,raw=JSON.stringify(doc),draft=pilotDraft(doc,'usf120at3')!,entry=value(entryFromDraft(draft,'ref:usf')),v=value(await referenceVersionForEntries(raw,doc,[entry]));
  const html=renderToStaticMarkup(<DimensionReferenceMeasurementCard measurement={v.measured[0]}/>);
  for(const t of ['USF-120AT3','未採用・視覚HOLD','1,200×735×1,945','公称D700 / 閉取手＋35mm','+115 / +2,200','価格は別資料','積算対象外','資料上2電源が必要','アイスクリームは専用冷凍庫','モデルローカル公称中心 → 閉外形中心','Y -17.5 mm','1,222 × 1,246 mm','左右各11mm','開図外接寸法の仮枠残（作動余裕ではない）','-396 / +2,178','1,945〜1,975 mm','メーカー個別寸法図','元の設備要求は未充足'])expect(html).toContain(t);
  expect(html).toContain('開図残 幅 -396 mm（作動余裕未確認）');expect(html.indexOf('data-reference-open-deficit')).toBeLessThan(html.indexOf('data-reference-details'));
  expect(html).not.toContain('° / 横方向資料');expect(html).not.toContain('実寸確認済み');expect(html).not.toContain('2,122,000円');expect(html).not.toContain('GLB 3Dモデル');expect((html.match(/data-reference-summary=/g)||[]).length).toBe(4);
  const full=renderToStaticMarkup(<DimensionReferenceWorkspaceView doc={doc} draft={draft} version={v} loading={false} stale={false} error="" canUndo={true} confirmClose={false} {...callbacks}/>);
  for(const t of ['USF-120AT3 1200×735×1945 mm（閉参考）','公称 1,200×700×1,945 mm / 開図D 1,246 mm（資料、作動余裕ではない）','閉静止・視覚HOLD・価格は別資料（積算対象外）','USF-120AT3 冷凍枠の参考を入力','MRS-180FWTR2 冷凍枠の参考を入力','data-reference-id="ref:usf"'])expect(full).toContain(t);
  expect(JSON.stringify(doc)).toBe(raw);
 });
});


describe('USF illustrated open-drawing deficit is visible before the closed disclosure, not a physical fit verdict',()=>{
 it('mini original source with negative depth shows source-axis deficit; no warning for unframed or non-quarter reference',async()=>{
  const doc=buildBusinessSampleDocument(JSON.parse(bakeryText).scenes.find((x:{id:string})=>x.id==='mini-super')).document,raw=JSON.stringify(doc),draft=pilotDraft(doc,'usf120at3')!,entry=value(entryFromDraft(draft,'ref:usf'));
  const card=async(e:typeof entry)=>renderToStaticMarkup(<DimensionReferenceMeasurementCard measurement={value(await referenceVersionForEntries(raw,doc,[e])).measured[0]}/>);
  const negative=await card(entry);expect(negative).toContain('開図残 奥行 -246 mm（作動余裕未確認）');expect(negative.indexOf('data-reference-open-deficit')).toBeLessThan(negative.indexOf('data-reference-details'));expect(negative).toContain('+2,578 / -246');
  const positive=await card({...entry,frameMm:[13800,4050,3800,1500]});expect(positive).not.toContain('data-reference-open-deficit');expect(positive).toContain('+2,578 / +254');
  expect(await card({...entry,rotationDeg:45})).not.toContain('data-reference-open-deficit');
  const {frameMm:ignoredFrame,...unframed}=entry;expect(ignoredFrame).toBeDefined();expect(await card(unframed)).not.toContain('data-reference-open-deficit');
  expect(JSON.stringify(doc)).toBe(raw);
 });
});
