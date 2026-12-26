import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {CHECKOUT_LONG_ORIGINS,checkoutLongRunComparison} from '../lib/checkoutLongRunComparison';
import {PlanningReservationOverlay,PlanningReservationPanel} from './PlanningReservationReference';
import {CheckoutLongRunComparisonPanel} from './CheckoutLongRunComparisonPanel';
import type {FloorplanDocument} from '../types';
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(CHECKOUT_LONG_ORIGINS)as (keyof typeof CHECKOUT_LONG_ORIGINS)[];
const noop=()=>{};
function panel(doc:FloorplanDocument,key:string|null,visible=true,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',activeLevelId='level_ground'){
 return renderToStaticMarkup(<PlanningReservationPanel reference={doc.project.planningReference!} status={status} project={doc.project} activeLevelId={activeLevelId} selectedKey={key} visible={visible} onToggle={noop} onSelect={noop}/>);
}
describe('long checkout comparison compact disclosure, separate arithmetic and source prices',()=>{
 it.each(ids)('exact original source %s with no authored mutation',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,gap=ref.gaps.find(g=>g.key==='counter')!,ramen=CHECKOUT_LONG_ORIGINS[id].scope==='ramen-3300';
  expect(planningReferenceStatus(doc)).toBe('original-layout');expect(ref.gaps).toHaveLength(ramen?5:8);
  const before=JSON.stringify(doc),markup=panel(doc,'counter');
  expect(markup).toContain('data-role="checkout-long-run-comparison" data-state="source-arithmetic-only"');
  expect(markup).toContain('長尺カウンター比較（参考）');expect(markup).toContain('寸法比較のみ・連結／適合未判定');
  expect(markup).not.toMatch(/<details[^>]*data-role="(?:checkout-long-run-details|long-checkout-alternatives)"[^>]*\sopen[= >]/);
  expect(markup).toContain(ramen?'元仮枠 W 3300 × D 600 mm（参考）':'元仮枠 W 3500 × D 650 mm（参考）');
  expect(markup).toContain(ramen?'元の仮予約 W 3300 × D 600 mm':'元の仮予約 W 3500 × D 650 mm');
  expect(markup).toContain('A + B + C（寸法加算のみ）');expect(markup).toContain('公称合計W 3300／最大D 600 mm');
  expect(markup).toContain('最大公称H 1100 mm（連続天板高ではない）');
  expect(markup).toContain(ramen?'継ぎ目0の差 W 0／D 0 mm':'継ぎ目0の差 W +200／D +50 mm');
  expect(markup).toContain(ramen?'仮の継ぎ目 10 mm × 2（計20 mm）／想定W 3320 mm・幅差 −20 mm':'仮の継ぎ目 10 mm × 2（計20 mm）／想定W 3320 mm・幅差 +180 mm');
  expect(markup).toContain('仮の継ぎ目はメーカー指定ではありません。');expect(markup).toContain('資料税抜価格の算術計 245,000 円');
  expect(markup).toContain('参考モデルH 910 mm（公称差 +10 mm、実調整ではない）');
  expect(markup).toContain('未登録の独立候補／外観HOLD');expect(markup).toContain('公称 900 × 600 × 900 mm');
  expect(markup).toContain('小天板なし・同等未判定');expect(markup).toContain('作業天板H 未確認');
  expect(markup).toContain('現図の数量・費用・設計変更への加算なし。');expect(markup).toContain('別の加算例（6件）');
  expect(markup.match(/data-long-checkout-combination=/g)).toHaveLength(7);expect(markup.match(/data-long-checkout-stock=/g)).toHaveLength(6);
  expect(markup).toContain('https://www.store-express.com/shop/g/g61-830-18-1/');expect(markup).toContain('https://www.store-express.com/shop/g/g61-838-5-1/');
  const result=checkoutLongRunComparison(ref,gap,doc.project,'original-layout','level_ground')!;
  const standalone=renderToStaticMarkup(<CheckoutLongRunComparisonPanel readout={result}/>);
  expect(standalone).not.toMatch(/<button|<input|<select|<form|data-role="planning-reservation-outline"|適合済/);
  const overlay=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference:ref,status:'original-layout',selectedKey:'counter'}} project={doc.project} activeLevelId="level_ground" scale={45}/></svg>);
  expect(overlay).toContain('data-gap-key="counter" data-reference-state="unplaced-reference" data-rect-mm="'+gap.rectMm!.join(',')+'"');
  expect(overlay).not.toMatch(/data-role="checkout-long-run|data-role="long-checkout|data-fit-extent|data-rect-mm="[^"]*,3320,[^"]*"/);
  expect(panel(doc,null)).not.toContain('data-role="checkout-long-run-comparison"');
  expect(panel(doc,'counter',false)).not.toContain('data-role="checkout-long-run-comparison"');
  const other=ref.gaps.find(g=>g.key!=='counter')!;
  expect(panel(doc,other.key)).not.toContain('data-role="checkout-long-run-comparison"');
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('fails closed edited/missing level, no numeric/source/alternative rows',async()=>{
  const doc=await load('ramen-quick');
  for(const markup of [panel(doc,'counter',true,'edited-layout'),panel(doc,'counter',true,'source-level-missing'),panel(doc,'counter',true,'original-layout','level_other')]){
   expect(markup).toContain('data-role="checkout-long-run-comparison" data-state="hold"');
   expect(markup).not.toMatch(/data-long-checkout-stock=|data-long-checkout-combination=|data-role="checkout-long-run-details"|245,000 円/);
  }
 });
 it('preserves prior noodle/SPF and unrelated counter disclosure scopes',async()=>{
  const doc=await load('ramen-quick');
  expect(panel(doc,'noodle')).toContain('data-role="noodle-planning-comparison"');expect(panel(doc,'hood')).toContain('data-role="spf120-planning-dossier"');
  for(const id of ['convenience','bakery-mixer-line','apparel-cutaway-checkout','mini-super']){
   const other=await load(id),ref=other.project.planningReference!;
   for(const g of ref.gaps)expect(panel(other,g.key)).not.toContain('data-role="checkout-long-run-comparison"');
  }
 });
});
