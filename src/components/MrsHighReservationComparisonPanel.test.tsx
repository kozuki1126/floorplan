import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {MRS_HIGH_ORIGINS,mrsHighReservationComparison} from '../lib/mrsHighReservationComparison';
import {MrsHighReservationComparisonPanel} from './MrsHighReservationComparisonPanel';
import {PlanningReservationOverlay,PlanningReservationPanel} from './PlanningReservationReference';
import type {FloorplanDocument} from '../types';

async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(MRS_HIGH_ORIGINS)as(keyof typeof MRS_HIGH_ORIGINS)[];
describe('BL040 standalone reference panel before scoped integration: compact, exact, read-only',()=>{
 it.each(ids)('original %s: one collapsed disclosure, visible signed drawing differences and separate sources',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,cvs=id.startsWith('convenience'),gap=ref.gaps.find(g=>g.key===(cvs?'freezer':'frozen'))!,before=JSON.stringify(doc);
  expect(planningReferenceStatus(doc)).toBe('original-layout');
  const readout=mrsHighReservationComparison(ref,gap,doc.project,'original-layout','level_ground');
  if(!readout||readout.state!=='source-arithmetic-only')throw Error('source match failed');
  const markup=renderToStaticMarkup(<MrsHighReservationComparisonPanel readout={readout}/>);
  expect(markup).toContain('data-role="mrs-high-reservation-comparison" data-state="source-arithmetic-only"');
  expect(markup).toContain('冷凍リーチイン比較（参考）');
  expect(markup.match(/<details(?:\s|>)/g)).toHaveLength(1);
  expect(markup).not.toMatch(/<details[^>]*\sopen[= >]/);
  expect(markup).toMatch(/<summary[^>]*min-height:44px/);
  const outside=markup.split('</details>')[1];
  expect(outside).toContain('data-role="mrs-high-status"');
  expect(outside).toContain(cvs?'閉図差 長手 +400／奥行 +106.5 mm':'閉図差 長手 +200／奥行 +256.5 mm');
  expect(outside).toContain(cvs?'開図奥行差 −412 mm・適合／開閉未判定':'開図奥行差 −262 mm・適合／開閉未判定');
  expect(outside).not.toMatch(/資料税抜|円|data-mrs-high-stock/);
  expect(markup).toContain(cvs?'元の仮予約 W 850 × D 3400 mm':'元の仮予約 W 3800 × D 1000 mm');
  expect(markup).toContain(cvs?'比較の長手 × 奥行 3400 × 850 mm（原本の軸を90°読み替えた算術のみ、配置回転ではない）':'比較の長手 × 奥行 3800 × 1000 mm（原本の軸）');
  expect(markup).toContain('公称D 650／閉図D 743.5 mm（本体600＋背50＋前93.5）');
  expect(markup).toContain('右扉開図110°：D 1262／横 227 mm');
  expect(markup).toContain('扉軌跡・必要空間・開閉安全は未判定');
  expect(markup).toContain(cvs?'180 + 120（寸法加算のみ）':'180 + 180（寸法加算のみ）');
  expect(markup).toContain(cvs?'仮の間隔 20 mm（メーカー指定ではない）／長手差 +380 mm':'仮の間隔 20 mm（メーカー指定ではない）／長手差 +180 mm');
  expect(markup).toContain(cvs?'資料税抜価格の算術計 4,069,000 円':'資料税抜価格の算術計 4,628,000 円');
  expect(markup.match(/data-mrs-high-stock=/g)).toHaveLength(3);
  expect(markup.match(/data-mrs-high-combination=/g)).toHaveLength(4);
  for(const [sku,w,price]of [['MRS-060FWSR2',600,'1,044,000'],['MRS-120FWTR2',1200,'1,755,000'],['MRS-180FWTR2',1800,'2,314,000']]as const){
   expect(markup).toContain('公称 '+w+' × 650 × 1900 mm');expect(markup).toContain('閉図 '+w+' × 743.5 × 1900 mm');expect(markup).toContain('資料税抜 '+price+' 円');expect(markup).toContain('https://www.galilei.co.jp/Files/siyozu/'+sku+'.pdf');
  }
  expect(markup.match(/資料のみ・未登録/g)).toHaveLength(1);
  expect(markup.match(/未登録・形状検証PASS／外観HOLD/g)).toHaveLength(2);
  expect(markup.match(/data-role="mrs-high-120-proof"/g)).toHaveLength(1);
  expect(markup).toContain('グリル局所PASS／旧native HOLD・新未試験');
  expect(markup).toContain('120・180型写真はR2ページに関連付けられたR1名画像で、実機外観は未確証。');
  expect(markup).toContain('既存参考登録 MRS-060FWSR2-15（閉参考 602 × 743.5 × 1500 mm）は低型の別SKU。同等・置換未判定。');
  expect(markup).toContain('現図の数量・費用・設計変更への加算なし。');
  expect(markup).not.toMatch(/<button|<input|<select|<form|data-role="planning-reservation-outline"|適合済/);
  expect(JSON.stringify(doc)).toBe(before);
 });
 it.each(['convenience','mini-super'])('stale/other source level HOLD without rows, prices or links %s',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,g=ref.gaps.find(g=>g.key===(id==='convenience'?'freezer':'frozen'))!;
  for(const readout of [mrsHighReservationComparison(ref,g,doc.project,'edited-layout','level_ground'),mrsHighReservationComparison(ref,g,doc.project,'source-level-missing','level_ground'),mrsHighReservationComparison(ref,g,doc.project,'original-layout','level_other')]){
   expect(readout?.state).toBe('hold');if(!readout)throw Error('missing HOLD');
   const markup=renderToStaticMarkup(<MrsHighReservationComparisonPanel readout={readout}/>);
   expect(markup).toContain('data-state="hold" role="status"');expect(markup).not.toMatch(/<details|<a |data-mrs-high-stock|data-mrs-high-combination|円|743\.5/);
  }
 });
});

const noop=()=>{};
function mounted(doc:FloorplanDocument,key:string|null,visible=true,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',level='level_ground'){
 return renderToStaticMarkup(<PlanningReservationPanel reference={doc.project.planningReference!} status={status} project={doc.project} activeLevelId={level} selectedKey={key} visible={visible} onToggle={noop} onSelect={noop}/>);
}
describe('BL040 exact selected original hook only',()=>{
 it.each(ids)('selected freezer only, origin overlay unchanged %s',async id=>{
  const doc=await load(id),r=doc.project.planningReference!,cvs=id.startsWith('convenience'),key=cvs?'freezer':'frozen',g=r.gaps.find(g=>g.key===key)!,before=JSON.stringify(doc);
  const html=mounted(doc,key);
  expect(html).toContain('data-role="mrs-high-reservation-comparison" data-state="source-arithmetic-only"');
  expect(html).toContain(cvs?'元仮枠 W 850 × D 3400 mm（参考）':'元仮枠 W 3800 × D 1000 mm（参考）');
  expect(html).toContain('data-role="planning-reservation-selected-source"');
  expect(html.match(/data-role="mrs-high-reservation-comparison"/g)).toHaveLength(1);
  expect(html).not.toMatch(/data-role="(?:checkout-long-run-comparison|intrac-nsvd2680-checkout-comparison|spf120-planning-dossier|noodle-planning-comparison)"/);
  expect(mounted(doc,null)).not.toContain('data-role="mrs-high-reservation-comparison"');
  expect(mounted(doc,key,false)).not.toContain('data-role="mrs-high-reservation-comparison"');
  for(const other of r.gaps.filter(g=>g.key!==key))expect(mounted(doc,other.key)).not.toContain('data-role="mrs-high-reservation-comparison"');
  const overlay=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference:r,status:'original-layout',selectedKey:key}} project={doc.project} activeLevelId="level_ground" scale={45}/></svg>);
  expect(overlay).toContain('data-gap-key="'+key+'" data-reference-state="unplaced-reference" data-rect-mm="'+g.rectMm!.join(',')+'"');
  expect(overlay).not.toMatch(/data-role="mrs-high|data-fit-extent/);
  const held=mounted(doc,key,true,'edited-layout');
  expect(held).toContain('data-role="mrs-high-reservation-comparison" data-state="hold"');
  expect(held).not.toMatch(/data-role="mrs-high-details"|data-mrs-high-stock|data-mrs-high-combination/);
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('preserves legacy source-specific scopes',async()=>{
  const ramen=await load('ramen-quick'),bakery=await load('bakery'),cvs=await load('convenience'),mini=await load('mini-super');
  expect(mounted(ramen,'noodle')).toContain('data-role="noodle-planning-comparison"');expect(mounted(ramen,'hood')).toContain('data-role="spf120-planning-dossier"');
  expect(mounted(ramen,'counter')).toContain('data-role="checkout-long-run-comparison"');
  expect(mounted(bakery,'counter')).toContain('data-role="checkout-long-run-comparison"');
  expect(mounted(cvs,'cash')).toContain('data-role="checkout-reservation-comparison"');
  expect(mounted(mini,'checkout')).toContain('data-role="intrac-nsvd2680-checkout-comparison"');
 });
});
