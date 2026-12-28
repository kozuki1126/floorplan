import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {NOODLE_RAMEN_SOURCE_VERSIONS,noodlePlanningComparison} from '../lib/noodlePlanningComparison';
import {PlanningReservationOverlay,PlanningReservationPanel} from './PlanningReservationReference';
import {NoodlePlanningComparisonPanel} from './NoodlePlanningComparisonPanel';
import type {FloorplanDocument} from '../types';
const ids=Object.keys(NOODLE_RAMEN_SOURCE_VERSIONS);
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const noop=()=>{};
function panel(doc:FloorplanDocument,key:string|null,visible=true,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',activeLevelId='level_ground'){
 return renderToStaticMarkup(<PlanningReservationPanel reference={doc.project.planningReference!} status={status} project={doc.project} activeLevelId={activeLevelId} selectedKey={key} visible={visible} onToggle={noop} onSelect={noop}/>);
}
describe('noodle comparison compact disclosure / original reservation stays unplaced',()=>{
 it.each(ids)('exact original %s, independent synthetic example and source figures',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,gap=ref.gaps.find(g=>g.key==='noodle')!;
  expect(planningReferenceStatus(doc)).toBe('original-layout');expect(gap.state).toBe('unplaced-reference');expect(gap.rectMm).toEqual([1550,250,900,650]);
  const before=JSON.stringify(doc);
  const markup=panel(doc,'noodle');
  expect(markup).toContain('data-role="noodle-planning-comparison" data-state="source-comparison-only"');
  expect(markup).toContain('P0　麺ゆで機・元未配置予約');expect(markup).toContain('元仮枠 W 900 × D 650 mm（参考）');
  expect(markup).toContain('未配置予約（5）');expect(markup).toContain('比較のみ・未配置／適合未判定');
  expect(markup).toContain('麺ゆで機：寸法・方式比較（6機種）');
  expect(markup).not.toMatch(/<details[^>]*data-role="noodle-(comparison|synthetic)-details"[^>]*\sopen[= >]/);
  expect(markup).toContain('元の設計仮予約 900 × 650 mm');
  expect(markup).toContain('合成例：500 × 650 mm・自動6籠以上');
  expect(markup).toContain('現図の条件ではない仮想例');
  expect(markup.match(/data-noodle-sku=/g)).toHaveLength(6);
  expect(markup.match(/data-noodle-example-sku=/g)).toHaveLength(6);
  expect(markup).toContain('600 × 600 × 800 mm');
  expect(markup).toContain('400 × 600 × 800 mm');
  expect(markup).toContain('600 × 450 × 800 mm');
  expect(markup).toContain('450 × 600 × 800 mm');
  expect(markup).toContain('600 × 700 × 800 mm');
  expect(markup).toContain('図示リフト上端 1215 mm');expect(markup).toContain('図示リフト上端 未寸法');
  expect(markup).toContain('図示リフト上端 1190 mm');expect(markup).toContain('排気筒 1145 mm');
  expect(markup).toContain('手動・自動なし');expect(markup).toContain('自動・2籠同時');
  expect(markup).toContain('2籠不足');expect(markup).toContain('手動・自動条件不足');
  expect(markup).toContain('公称差 W −100／D +50 mm');expect(markup).toContain('公称差 W +300／D +50 mm');
  expect(markup).toContain('https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MREY-L04W.pdf');
  const cl04=markup.split('data-noodle-sku="MRY-CL04"')[1]?.split('</article>')[0];
  expect(cl04).toContain('ガス／自動・側面リフト／4籠・36 L');
  expect(cl04).toContain('公称差 W +300／D +50 mm');
  expect(cl04).toContain('図示リフト上端 1190 mm');expect(cl04).toContain('排気筒 1145 mm');
  expect(cl04).toContain('扉前開き 未確認');
  expect(cl04).toContain('原寸参考形状合格／外観HOLD・未登録');
  expect(cl04).toContain('https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MRY-CL04.pdf');
  const l04w=markup.split('data-noodle-sku="MREY-L04W"')[1]?.split('</article>')[0];
  expect(l04w).toContain('図示リフト上端 未寸法');
  expect(l04w).toContain('原寸参考形状合格／外観HOLD・未登録');
  const hypotheticalCl04=markup.split('data-noodle-example-sku="MRY-CL04"')[1]?.split('</li>')[0];
  expect(hypotheticalCl04).toContain('公称差 W −100／D +50 mm');
  expect(hypotheticalCl04).toContain('2籠不足／自動（製品分類）');
  const result=noodlePlanningComparison(ref,gap,doc.project,'original-layout','level_ground')!;
  const standalone=renderToStaticMarkup(<NoodlePlanningComparisonPanel readout={result}/>);
  expect(standalone).not.toMatch(/<button|<input|<select|<form|data-role="planning-reservation-outline"/);
  expect(standalone).not.toMatch(/価格|円|費用|適合済|設置可能/);
  const overlay=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference:ref,status:'original-layout',selectedKey:'noodle'}} project={doc.project} activeLevelId="level_ground" scale={45}/></svg>);
  expect(overlay).toContain('data-gap-key="noodle" data-reference-state="unplaced-reference" data-rect-mm="1550,250,900,650"');
  expect(overlay).not.toMatch(/500,650|data-role="noodle|data-fit-extent/);
  expect(panel(doc,null)).not.toContain('data-role="noodle-planning-comparison"');expect(panel(doc,'hood')).not.toContain('data-role="noodle-planning-comparison"');expect(panel(doc,'noodle',false)).not.toContain('data-role="noodle-planning-comparison"');
  if(id!=='ramen-quick'){expect(gap.candidateReference?.state).toBe('unregistered-reference');expect(markup).toContain('参考候補：MREY参考・未登録（元記録：登録・配置なし）');}
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('fails closed edited/missing level reference, no source rows or synthetic examples',async()=>{
  const doc=await load('ramen-quick');
  for(const markup of [panel(doc,'noodle',true,'edited-layout'),panel(doc,'noodle',true,'source-level-missing'),panel(doc,'noodle',true,'original-layout','level_other')]){
   expect(markup).toContain('data-role="noodle-planning-comparison" data-state="hold"');
   expect(markup).not.toMatch(/data-noodle-(sku|example-sku)=|data-role="noodle-(comparison|synthetic)-details"/);
   expect(markup).not.toContain('500 × 650 mm');
  }
 });
 it('keeps independent SPF and unrelated sample scopes unchanged',async()=>{
  const doc=await load('ramen-quick');expect(panel(doc,'hood')).toContain('data-role="spf120-planning-dossier"');expect(panel(doc,'hood')).not.toContain('data-role="noodle-planning-comparison"');
  const other=await load('convenience');const ref=other.project.planningReference!;
  expect(panel(other,ref.gaps[0].key)).not.toContain('data-role="noodle-planning-comparison"');
 });
});
