import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {KZ_LINK_ORIGINS,kzLinkedReservationComparison} from '../lib/kzLinkedReservationComparison';
import {KzLinkedReservationComparisonPanel} from './KzLinkedReservationComparisonPanel';
import {PlanningReservationPanel,PlanningReservationOverlay} from './PlanningReservationReference';
import type {FloorplanDocument} from '../types';
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const ids=Object.keys(KZ_LINK_ORIGINS)as(keyof typeof KZ_LINK_ORIGINS)[];
const noop=()=>{};
function mounted(doc:FloorplanDocument,key:string|null,visible=true,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',level='level_ground'){
 return renderToStaticMarkup(<PlanningReservationPanel reference={doc.project.planningReference!} project={doc.project} status={status} activeLevelId={level} visible={visible} selectedKey={key} onToggle={noop} onSelect={noop}/>);
}
function metricRows(markup:string,role:string){
 return Array.from(markup.matchAll(new RegExp('<tr[^>]*data-role="'+role+'"[^>]*>([\\s\\S]*?)</tr>','g')),m=>Array.from(m[1].matchAll(/<td[^>]*>([^<]*)<\/td>/g),c=>c[1]));
}
describe('KZ linked compact metric grid: closed original disclosure plus optional source detail, no frame or actual joined geometry',()=>{
 it.each(ids)('exact original %s, scope-only reference and no authored mutation',async id=>{
  const doc=await load(id),before=JSON.stringify(doc),r=doc.project.planningReference!,cvs=id.startsWith('convenience'),key=cvs?'gondola':'endcap',g=r.gaps.find(x=>x.key===key)!;
  expect(planningReferenceStatus(doc)).toBe('original-layout');expect(g.rectMm).toBeUndefined();
  expect(g.backlogIds).toEqual(['BL-001','BL-002','BL-003','BL-027']);expect(g.state).toBe('unplaced-reference');
  const v=kzLinkedReservationComparison(r,g,doc.project,'original-layout','level_ground');if(!v||v.state!=='source-arithmetic-no-frame')throw Error('source rejected');
  const standalone=renderToStaticMarkup(<KzLinkedReservationComparisonPanel readout={v}/>),html=mounted(doc,key);
  expect(html).toContain(standalone);expect(html).toContain('位置・寸法未確定（図示なし）');expect(html.match(/data-role="kz-linked-comparison"/g)).toHaveLength(1);
  expect(standalone).toContain('data-role="kz-linked-comparison" data-state="source-arithmetic-no-frame"');
  expect(standalone.match(/<details(?:\s|>)/g)).toHaveLength(2);expect(standalone.match(/data-role="kz-linked-details"/g)).toHaveLength(1);expect(standalone.match(/data-role="kz-link-source-details"/g)).toHaveLength(1);expect(standalone).not.toMatch(/<details[^>]*\sopen[= >]/);expect(standalone.match(/<summary[^>]*min-height:44px/g)).toHaveLength(2);
  expect(standalone).toContain('KZ 連結寸法比較（参考）');const closed=standalone.split('<details')[0];
  expect(closed).toContain(cvs?'実接合・設置適合未判定':'実接合未確認・エンド未解決');expect(closed).not.toMatch(/資料税抜|円|1826/);
  expect(standalone).toContain(cvs?'元予約は位置・寸法未確定。両面ゴンドラ・連結部材の資料参考。仮枠への適合差は算出しません。':'元予約は位置・寸法未確定。エンド部材は別要求で未解決。仮枠への適合差は算出しません。');
  expect(standalone.match(/data-kz-link-height=/g)).toHaveLength(2);
  expect(standalone).toContain('本体 W926／連結 W900 mm');expect(standalone).toContain('同一H1200／1650 mmのみ。');
  expect(metricRows(standalone,'kz-link-joined-nominal')).toEqual([['1826','876']]);
  expect(metricRows(standalone,'kz-link-two-body-nominal')).toEqual([['1852','876']]);
  expect(metricRows(standalone,'kz-link-source-price-joined')).toEqual([['46,350','49,860']]);
  expect(metricRows(standalone,'kz-link-source-price-independent')).toEqual([['51,940','55,920']]);
  expect(metricRows(standalone,'kz-link-source-price-difference')).toEqual([['−5,590','−6,060']]);
  expect(standalone).toContain('data-kz-metric-column="H1200"');expect(standalone).toContain('data-kz-metric-column="H1650"');
  expect(standalone).toContain('公称幅差 <strong');expect(standalone).toContain('−26 mm</strong>（実連結寸法ではない）');
  for(const [h,b,l,bp,lp]of [[1200,'61-651-3-1','61-651-4-1','25,970','20,380'],[1650,'61-651-3-4','61-651-4-4','27,960','21,900']]as const){
   expect(standalone).toContain('H'+h+' mm・同一高さ');expect(standalone).toContain('本体 '+b+'：926 × 876 × '+h+' mm／資料税抜 '+bp+' 円');
   expect(standalone).toContain('連結 '+l+'：900 × 876 × '+h+' mm／資料税抜 '+lp+' 円（未登録・単独不可）');
   expect(standalone).toContain('https://www.store-express.com/shop/g/g'+b+'/');expect(standalone).toContain('https://www.store-express.com/shop/g/g'+l+'/');
  }
  expect(standalone.match(/data-role="kz-link-model-reference"/g)).toHaveLength(1);
  expect(standalone.split('data-role="kz-link-source-details"')[0]).not.toContain('data-role="kz-link-model-reference"');
  expect(standalone).toContain('data-model-state="local-static-visual-reference-only"');
  expect(standalone).toContain('data-reference-raw-sha256="7d51340c68d0f58226f7af352eb77c68605d54b00dae687b108d479a2bd8f028"');
  expect(standalone).toContain('data-reference-front-sha256="5251e1af104bcec6399cec35f843aeacf3afec74154b74a357a53aa4500fddcb"');
  expect(standalone).toContain('data-reference-oblique-sha256="eac6c062fc3ea550f4597086b2fa0d78f221ce0c998eca518815dd10831025df"');
  expect(standalone).toContain('data-reference-h1650-raw-sha256="79ff04d8b3ee5157f6a135b6cd3c2b76622f0351d2a3a0e601ae4d10b79d94f1"');
  expect(standalone).toContain('data-reference-h1650-front-sha256="6f97884a3c66e25dabc67a8e38619348f341df57213de3fbbd30a85d0017da76"');
  expect(standalone).toContain('data-reference-h1650-oblique-sha256="9d9b5fcc3ac87951f720e04110c9206f513ac045689ee197c3476db9bd87f82a"');
  expect(standalone).toContain('H1200／1650：局所描画確認（公称W900／モデルW899.8、仮連結W1826・隙間0.2 mm）。実接合・施工未確認。');
  expect(standalone).toContain('算術例のみ・数量／概算へ加算なし。');expect(standalone).toContain('接合爪・締結・設置未確認。混高／ボード／エンド対象外。');
  expect(standalone).toContain('混高・ボード・エンドの適合は対象外。');expect(standalone).toContain('別棚BL-049（61-27-11-6）は既存柱参考形状との干渉HOLD（6 mm）');
  expect(standalone).toContain('https://www.store-express.com/img/goods/D2/61-651-4_d2.jpg');expect(standalone).toContain('https://www.store-express.com/pdf/KZKS_assembly-instructions.pdf#page=4');
  expect(standalone).toContain('現図の数量・概算・予約へ加算なし。');expect(standalone).not.toMatch(/<button|<input|<select|<form|施工適合済/);
  expect(mounted(doc,null)).not.toContain('data-role="kz-linked-comparison"');expect(mounted(doc,key,false)).not.toContain('data-role="kz-linked-comparison"');
  for(const other of r.gaps.filter(x=>x!==g))expect(mounted(doc,other.key)).not.toContain('data-role="kz-linked-comparison"');
  const overlay=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference:r,status:'original-layout',selectedKey:key}} project={doc.project} activeLevelId="level_ground" scale={45}/></svg>);
  expect(overlay).not.toContain('data-gap-key="'+key+'"');expect(overlay).not.toMatch(/data-role="kz-linked|data-fit-extent/);expect(JSON.stringify(doc)).toBe(before);
 });
 it.each(['convenience','mini-super'])('stale %s HOLD only, no source comparison rows',async id=>{
  const doc=await load(id),r=doc.project.planningReference!,key=id==='convenience'?'gondola':'endcap',g=r.gaps.find(x=>x.key===key)!;
  for(const v of [kzLinkedReservationComparison(r,g,doc.project,'edited-layout','level_ground'),kzLinkedReservationComparison(r,g,doc.project,'source-level-missing','level_ground'),kzLinkedReservationComparison(r,g,doc.project,'original-layout','other')]){
   expect(v?.state).toBe('hold');if(!v)throw Error('HOLD absent');
   const html=renderToStaticMarkup(<KzLinkedReservationComparisonPanel readout={v}/>);expect(html).toContain('data-state="hold" role="status"');expect(html).not.toMatch(/<details|<a |data-kz-link-height|kz-link-model-reference|円|1826/);
  }
 });
 it('existing source comparisons remain independent',async()=>{
  const ramen=await load('ramen-quick'),mini=await load('mini-super'),cvs=await load('convenience'),bakery=await load('bakery');
  expect(mounted(ramen,'noodle')).toContain('data-role="noodle-planning-comparison"');expect(mounted(ramen,'hood')).toContain('data-role="spf120-planning-dossier"');
  expect(mounted(cvs,'freezer')).toContain('data-role="mrs-high-reservation-comparison"');expect(mounted(mini,'checkout')).toContain('data-role="intrac-nsvd2680-checkout-comparison"');
  expect(mounted(bakery,'counter')).toContain('data-role="checkout-long-run-comparison"');expect(mounted(bakery,'oven')).toContain('data-role="mbco-catalog-comparison"');expect(mounted(bakery,'bread1')).toContain('data-role="nkb-width-comparison"');
  for(const [doc,key]of [[ramen,'noodle'],[cvs,'freezer'],[mini,'checkout'],[bakery,'oven'],[bakery,'bread1']]as const)expect(mounted(doc,key)).not.toContain('data-role="kz-linked-comparison"');
 });
});
