import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {MBCO5E_ORIGINS,mbco5eReservationComparison} from '../lib/mbco5eReservationComparison';
import {mbcoCatalogPairReservationReadout} from '../lib/mbcoCatalogPairComparison';
import {MbcoCatalogComparison} from './MbcoCatalogComparison';
import {PlanningReservationPanel,PlanningReservationOverlay} from './PlanningReservationReference';
import type {FloorplanDocument} from '../types';
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(MBCO5E_ORIGINS)as(keyof typeof MBCO5E_ORIGINS)[];
const noop=()=>{};
function panel(doc:FloorplanDocument,key:string|null,visible=true,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',level='level_ground'){
 return renderToStaticMarkup(<PlanningReservationPanel reference={doc.project.planningReference!} project={doc.project} status={status} activeLevelId={level} selectedKey={key} visible={visible} onToggle={noop} onSelect={noop}/>);
}
function direct(doc:FloorplanDocument,key:string,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout'){
 const r=doc.project.planningReference!,g=r.gaps.find(x=>x.key===key)!,a=mbco5eReservationComparison(r,g,doc.project,status,'level_ground'),p=mbcoCatalogPairReservationReadout(r,g,doc.project,status,'level_ground');
 if(!a)throw Error('source absent');return renderToStaticMarkup(<MbcoCatalogComparison readout={a} pairReadout={p}/>);
}
describe('MBCO source comparison single new disclosure in existing dossier, never a new placement tile',()=>{
 it.each(ids)('seven exact original oven reservations %s',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,before=JSON.stringify(doc),markup=panel(doc,'oven'),standalone=direct(doc,'oven');
  expect(planningReferenceStatus(doc)).toBe('original-layout');expect(markup).toContain('data-role="mbco4e-source-dossier" data-scope="oven"');expect(markup).toContain('data-role="mbco4e-static-residual"');expect(markup).toContain('data-role="mbco4e-layout-readout"');
  expect(markup.match(/data-role="mbco-catalog-comparison"/g)).toHaveLength(1);expect(markup).toContain(standalone);
  expect(standalone.match(/<details(?:\s|>)/g)).toHaveLength(1);expect(standalone).not.toMatch(/<details[^>]*\sopen[= >]/);expect(standalone).toMatch(/<summary[^>]*min-height:44px/);
  expect(standalone).toContain('4E／5E 寸法比較（参考）');expect(standalone.split('</details>')[1]).toContain('5E 保守図幅差 −200／開図奥行差 −200 mm・適合未判定');
  expect(standalone.match(/data-mbco-oven-stock=/g)).toHaveLength(2);
  expect(standalone).toContain('元の焼成予約 1200 × 1200 mm');
  expect(standalone).toContain('欧州天板 450 × 350 mm × 4枚（資料）');expect(standalone).toContain('欧州天板 600 × 400 mm × 5枚（資料）');
  expect(standalone).toContain('公称 770 × 645 × 610 mm／差 +430／+555 mm');
  expect(standalone).toContain('独立閉参考 805 × 740 × 610 mm／差 +395／+460 mm');
  expect(standalone).toContain('公称 900 × 800 × 705 mm／差 +300／+400 mm');
  expect(standalone).toContain('旧承認図の固定投影加算 925 × 900 × 705 mm／差 +275／+300 mm');
  expect(standalone).toContain('公称＋保守図 左200／右300 mm：幅1400・差−200 mm。後50 mmは別。');
  expect(standalone).toContain('公称＋前方開図600 mm：D1400・差−200 mm（別図）。');
  expect(standalone).toContain('資料税抜 874,000 円（2026-12-25）');expect(standalone).toContain('資料税抜 990,000 円（2026-12-26）');
  expect(standalone).toContain('現型実最大・配管・作業空間・支持未確認');expect(standalone).not.toMatch(/data-mbco-pair-stock|data-mbco-pair-synthetic|<button|<input|<select|<form/);
  const overlay=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference:ref,status:'original-layout',selectedKey:'oven'}} project={doc.project} activeLevelId="level_ground" scale={45}/></svg>);
  expect(overlay).toContain('data-gap-key="oven" data-reference-state="unplaced-reference" data-rect-mm="3150,250,1200,1200"');expect(overlay).not.toMatch(/data-role="mbco-catalog|data-fit-extent/);
  expect(panel(doc,'oven',false)).not.toContain('data-role="mbco-catalog-comparison"');expect(panel(doc,null)).not.toContain('data-role="mbco-catalog-comparison"');
  for(const g of ref.gaps.filter(x=>x.key!=='oven'&&x.key!=='oven-proofer-assembly'))expect(panel(doc,g.key)).not.toContain('data-role="mbco-catalog-comparison"');
  expect(JSON.stringify(doc)).toBe(before);
 });
 it.each(ids.filter(id=>MBCO5E_ORIGINS[id].assembly))('three original assembly no-frame %s: source pair and visibly separate synthetic examples',async id=>{
  const doc=await load(id),before=JSON.stringify(doc),ref=doc.project.planningReference!,g=ref.gaps.find(x=>x.key==='oven-proofer-assembly')!,markup=panel(doc,g.key),standalone=direct(doc,g.key);
  expect(g.rectMm).toBeUndefined();expect(markup).toContain('位置・寸法未確定（図示なし）');expect(markup).toContain('data-role="mbco4e-source-dossier" data-scope="assembly"');expect(markup).toContain('data-role="mbco4e-combination-reference"');
  expect(markup).toContain(standalone);expect(standalone.match(/<details(?:\s|>)/g)).toHaveLength(1);expect(standalone).not.toMatch(/<details[^>]*\sopen[= >]/);expect(standalone).toMatch(/<summary[^>]*min-height:44px/);
  expect(standalone).toContain('4E／5E 組合せ比較（参考）');expect(standalone.split('</details>')[1]).toContain('元予約寸法なし・組合せ支持／適合未判定');
  expect(standalone).toContain('元の組合せ予約：位置・寸法未確定。別の焼成予約を転用せず、元予約に対する差は算出しません。');
  expect(standalone.match(/data-mbco-pair-stock=/g)).toHaveLength(2);expect(standalone).not.toMatch(/data-mbco-oven-stock|data-role="mbco-oven-original-frame"|<button|<input|<select|<form/);
  expect(standalone).toContain('MBCO-4E ＋ MBKH-4E');expect(standalone).toContain('MBCO-5E ＋ MBKH-5E');
  expect(standalone).toContain('欧州天板 450 × 350 mm：オーブン4枚／ホイロ10枚（資料）');expect(standalone).toContain('欧州天板 600 × 400 mm：オーブン5枚／ホイロ10枚（資料）');
  expect(standalone).toContain('公式組合せ公称 770 × 645 × 1560 mm');expect(standalone).toContain('公式組合せ公称 900 × 800 × 1655 mm');
  expect(standalone).toContain('単体公称高和 1610 mm／公称差 −50 mm（脚処理・支持未確認）');expect(standalone).toContain('単体公称高和 1705 mm／公称差 −50 mm（脚処理・支持未確認）');
  expect(standalone).toContain('資料税抜組合せ 1,422,000 円（単体価格和 1,422,000 円 と同額、二重加算不可）');expect(standalone).toContain('資料税抜組合せ 1,588,000 円（単体価格和 1,588,000 円 と同額、二重加算不可）');
  expect(standalone).toContain('合成例（元予約と無関係）');expect(standalone.match(/data-mbco-pair-synthetic=/g)).toHaveLength(2);expect(standalone.match(/data-mbco-synthetic-pair=/g)).toHaveLength(4);
  expect(standalone).toContain('合成枠 950 × 850 × 1600 mm');expect(standalone).toContain('合成枠 950 × 850 × 1680 mm');
  expect(standalone).toContain('4E：公式公称差 +180／+205／+40 mm／単体高和との差 −10 mm');expect(standalone).toContain('5E：公式公称差 +50／+50／−55 mm／単体高和との差 −105 mm');
  expect(standalone).toContain('4E：公式公称差 +180／+205／+120 mm／単体高和との差 +70 mm');expect(standalone).toContain('5E：公式公称差 +50／+50／+25 mm／単体高和との差 −25 mm');
  const overlay=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference:ref,status:'original-layout',selectedKey:g.key}} project={doc.project} activeLevelId="level_ground" scale={45}/></svg>);
  expect(overlay).not.toContain('data-gap-key="oven-proofer-assembly"');expect(overlay).not.toMatch(/data-role="mbco-catalog|data-fit-extent/);
  expect(JSON.stringify(doc)).toBe(before);
 });
 it.each(ids.filter(id=>!MBCO5E_ORIGINS[id].assembly))('four separate proofer reservations %s have no upper or assembly calculator',async id=>{
  const doc=await load(id);expect(panel(doc,'proofer')).not.toContain('data-role="mbco-catalog-comparison"');
 });
 it.each(['oven','oven-proofer-assembly'])('stale %s shows no new arithmetic or links but prior dossier retained',async key=>{
  const doc=await load('bakery-mixer-line'),html=panel(doc,key,true,'edited-layout'),standalone=direct(doc,key,'edited-layout');
  expect(html).toContain('data-role="mbco4e-source-dossier"');expect(standalone).toContain('data-state="hold" role="status"');expect(standalone).not.toMatch(/<details|<a |data-mbco-oven-stock|data-mbco-pair-stock|data-mbco-pair-synthetic/);
 });
 it('preserves unrelated source panels',async()=>{
  const ramen=await load('ramen-quick'),mini=await load('mini-super'),bakery=await load('bakery');
  expect(panel(ramen,'noodle')).toContain('data-role="noodle-planning-comparison"');expect(panel(ramen,'hood')).toContain('data-role="spf120-planning-dossier"');
  expect(panel(mini,'frozen')).toContain('data-role="mrs-high-reservation-comparison"');expect(panel(bakery,'counter')).toContain('data-role="checkout-long-run-comparison"');
  for(const [doc,key] of [[ramen,'noodle'],[mini,'frozen'],[bakery,'counter']]as const)expect(panel(doc,key)).not.toContain('data-role="mbco-catalog-comparison"');
 });
});
