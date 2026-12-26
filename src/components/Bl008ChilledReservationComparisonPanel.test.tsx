import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {BL008_ORIGINS} from '../lib/bl008ChilledReservationComparison';
import {PlanningReservationPanel,PlanningReservationOverlay} from './PlanningReservationReference';
import {fixturesCsvBlob} from '../lib/exporters';
import {fixtureSpecificationAuditCsvBlob} from '../lib/fixtureSpecificationAudit';
import {summarizeManufacturerReferenceBudget} from '../lib/manufacturerReferenceBudget';
import type {FloorplanDocument} from '../types';
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
const cases=Object.keys(BL008_ORIGINS).flatMap(id=>id==='convenience'?[[id,'chilled']]:[[id,'chilled'],[id,'deli']]);
const noop=()=>{};
const panel=(d:FloorplanDocument,key:string,status=planningReferenceStatus(d)!,level='level_ground',visible=true)=>renderToStaticMarkup(<PlanningReservationPanel reference={d.project.planningReference!} status={status} project={d.project} activeLevelId={level} visible={visible} selectedKey={key} onToggle={noop} onSelect={noop}/>);
const disclosure=(html:string)=>html.match(/<details data-role="bl008-chilled-comparison"[\s\S]*?<\/details>/)?.[0];
describe('BL008 compact selected source disclosure',()=>{
 it.each(cases)('exact selected reference, no fixture/export mutation %s %s',async(id,key)=>{
  const doc=await load(id),r=doc.project.planningReference!,before=JSON.stringify(doc),csv=await fixturesCsvBlob(doc).text(),spec=await fixtureSpecificationAuditCsvBlob(doc).text(),budget=summarizeManufacturerReferenceBudget(doc.fixtures,doc.levels.map(l=>l.id)),deli=key==='deli',cvs=id==='convenience';
  const html=panel(doc,key);expect(html.match(/data-role="bl008-chilled-comparison"/g)).toHaveLength(1);
  const block=disclosure(html)!;expect(block).toBeTruthy();expect(block.slice(0,block.indexOf('>'))).not.toMatch(/\sopen(?:[=\s]|$)/);
  expect(block.match(/data-role="bl008-row"/g)).toHaveLength(deli?3:2);expect(block.match(/<summary/g)).toHaveLength(1);expect(block).toContain('min-height:44px');expect(block).not.toMatch(/<(button|input|select|form|textarea)\b/);
  expect(block).toContain('台数・配置・冷却・用途・離隔・施工は未確認。見積・要求充足には反映しません。');
  expect(block).toContain('メーカー税抜参考和');expect(block).toContain('公称差（W / D）');
  if(deli){
   for(const x of ['島型・惣菜用途の適合未確認','SAR-ES120FU × 2 ＋ SAR-ES90FU × 2','+120 / +130 mm','+60 / +130 mm','¥3,864,000','仮20mm間隔 × 3','no=SAR-ES120FU','no=SAR-ES90FU'])expect(block).toContain(x);
   expect(block).not.toContain('SAR-350TVC');expect(block.match(/data-role="bl008-source"/g)).toHaveLength(2);
  }else{
   for(const x of ['多段壁面・冷凍ケースとは別','SAR-350TVC × 9',cvs?'+390 / +250 mm':'+490 / +350 mm',cvs?'+230 / +250 mm':'+330 / +350 mm','¥12,357,000','仮20mm間隔 × 8','no=SAR-350TVC'])expect(block).toContain(x);
   expect(block).not.toContain('SAR-ES');expect(block.match(/data-role="bl008-source"/g)).toHaveLength(1);
  }
  expect(block).not.toContain('MRS-');expect(html).toContain('必要製品寸法・不足寸法：未確定');
  const overlay=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference:r,status:'original-layout',selectedKey:key}} project={doc.project} activeLevelId="level_ground" scale={100}/></svg>);
  expect(overlay).not.toContain('bl008-chilled-comparison');expect(overlay).toContain('data-rect-mm="'+r.gaps.find(g=>g.key===key)!.rectMm!.join(',')+'"');
  for(const [status,level] of [['edited-layout','level_ground'],['source-level-missing','level_ground'],['original-layout','other']] as const){const hold=disclosure(panel(doc,key,status,level))!;expect(hold).toContain('原本照合HOLD');expect(hold).not.toContain('data-role="bl008-row"');expect(hold).not.toContain('¥');}
  expect(disclosure(panel(doc,key,'original-layout','level_ground',false))).toBeUndefined();
  for(const gap of r.gaps.filter(g=>!['deli','chilled'].includes(g.key)))expect(disclosure(panel(doc,gap.key))).toBeUndefined();
  expect(await fixturesCsvBlob(doc).text()).toBe(csv);expect(await fixtureSpecificationAuditCsvBlob(doc).text()).toBe(spec);expect(summarizeManufacturerReferenceBudget(doc.fixtures,doc.levels.map(l=>l.id))).toEqual(budget);expect(JSON.stringify(doc)).toBe(before);
 });
 it.each(['convenience-open-chilled-trial','convenience-board-gondola-trial','convenience-mrs060-closed-freezer-trial','ramen-quick'])('other cases unchanged %s',async id=>{
  const d=await load(id);for(const g of d.project.planningReference!.gaps)expect(disclosure(panel(d,g.key))).toBeUndefined();
 });
});
