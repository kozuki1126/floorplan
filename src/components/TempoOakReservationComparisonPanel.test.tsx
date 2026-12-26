import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {TEMPO_ORIGINS} from '../lib/tempoOakReservationComparison';
import {PlanningReservationPanel} from './PlanningReservationReference';
import type {FloorplanDocument} from '../types';
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const noop=()=>{};
function panel(d:FloorplanDocument,key:string,status=planningReferenceStatus(d)!,visible=true){
 return renderToStaticMarkup(<PlanningReservationPanel reference={d.project.planningReference!} status={status} project={d.project} activeLevelId="level_ground" visible={visible} selectedKey={key} onToggle={noop} onSelect={noop}/>);
}
const extract=(html:string)=>html.match(/<details data-role="tempo-oak-comparison"[\s\S]*?<\/details>/)?.[0];
describe('single closed TEMPO source disclosure; previous comparisons untouched',()=>{
 it.each(Object.keys(TEMPO_ORIGINS) as (keyof typeof TEMPO_ORIGINS)[])('exact case %s',async id=>{
  const d=await load(id),before=JSON.stringify(d),known=TEMPO_ORIGINS[id],html=panel(d,known.key),block=extract(html)!;
  expect(block).toBeTruthy();expect(html.match(/data-role="tempo-oak-comparison"/g)).toHaveLength(1);
  expect(block.slice(0,block.indexOf('>'))).not.toMatch(/\sopen(?:[=\s]|$)/);expect(block).toContain('min-height:44px');expect(block.match(/<summary/g)).toHaveLength(1);
  expect(block).not.toMatch(/<(button|input|select|form|textarea)\b/);
  for(const term of ['TEMPO 木目・未採用','荷物棚込 W / D 差','視覚HOLD','税込参考和','（予算外）','荷物棚を省略して適合とは判定しません','スタッフ面 832 ／ 小天板上端 1000 mm'])expect(block).toContain(term);
  const delta=known.scope==='apparel'||known.scope==='ramen'?'0 / −18 mm':known.scope==='cvs'?'0 / +32 mm':known.scope==='cafe'?'+300 / +32 mm':'+200 / +32 mm';
  expect(block).toContain(delta);
  expect(block).toContain(known.scope==='apparel'?'¥32,890':known.scope==='cvs'?'¥83,380':'¥151,470');
  const hold=extract(panel(d,known.key,'edited-layout'))!;expect(hold).toContain('原本照合HOLD');expect(hold).not.toContain('¥');expect(hold).not.toContain('data-role="tempo-occupied"');
  expect(extract(panel(d,known.key,'original-layout',false))).toBeUndefined();
  for(const g of d.project.planningReference!.gaps.filter(g=>g.key!==known.key))expect(extract(panel(d,g.key))).toBeUndefined();
  expect(JSON.stringify(d)).toBe(before);
 });
});
