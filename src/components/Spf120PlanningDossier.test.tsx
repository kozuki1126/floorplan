import {renderToStaticMarkup} from 'react-dom/server';
import {describe,it,expect} from 'vitest';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {SPF120_RAMEN_SOURCE_VERSIONS,spf120PlanningReadout} from '../lib/spf120PlanningReadout';
import {PlanningReservationOverlay,PlanningReservationPanel} from './PlanningReservationReference';
import type {FloorplanDocument,SamplePlanningGap,SamplePlanningReferenceV1} from '../types';

const ids=Object.keys(SPF120_RAMEN_SOURCE_VERSIONS);
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw new Error('sample failed');
 return result;
}
const noop=()=>{};
function panel(doc:FloorplanDocument,key:string|null,visible=true,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',activeLevelId='level_ground'){
 return renderToStaticMarkup(<PlanningReservationPanel reference={doc.project.planningReference!} status={status} project={doc.project} activeLevelId={activeLevelId} selectedKey={key} visible={visible} onToggle={noop} onSelect={noop}/>);
}
describe('SPF120 manufacturer source readout only, no geometry or admission',()=>{
 it.each(ids)('admits only exact original hood reservation: %s',async id=>{
  const doc=await load(id),ref=doc.project.planningReference!,gap=ref.gaps.find(g=>g.key==='hood')!;
  expect(ref.origin.sourceVersion).toBe(SPF120_RAMEN_SOURCE_VERSIONS[id as keyof typeof SPF120_RAMEN_SOURCE_VERSIONS]);
  expect(planningReferenceStatus(doc)).toBe('original-layout');
  expect(ref.gaps).toHaveLength(5);expect(gap.rectMm).toBeUndefined();
  const before=JSON.stringify(doc);
  const r=spf120PlanningReadout(ref,gap,doc.project,'original-layout','level_ground');
  expect(r?.state).toBe('source-reference-only');if(!r||r.state!=='source-reference-only')throw Error('not exact');
  expect(r.actual).toEqual({position:null,mountFlMm:null,host:null,fieldOpening:null,operationalAirflowM3h:null,actualClearance:null});
  expect([r.fulfillsDemand,r.admitsFixture,r.contributesToBudget,r.installationVerified]).toEqual([false,false,false,false]);
  const markup=panel(doc,'hood');
  expect(markup).toContain('data-role="spf120-planning-dossier" data-state="source-reference-only"');
  expect(markup).toContain('SPF-120 · 1200 × 700 × 850 mm');expect(markup).toContain('本体参考・未登録／取付・風量未確認');
  expect(markup).toContain('位置・寸法未確定（図示なし）');expect(markup).toContain('未配置予約（5）');
  expect(markup).toContain('天井 2300／前幕下 FL 2000／後部下端 FL 1450 mm');
  expect(markup).toContain('FO-150：500 × 150 × 8 mm');expect(markup).toContain('FO-250：500 × 250 × 8 mm');
  expect(markup).toContain('GV-FR一般吸込とは別製品');expect(markup).toContain('現図の位置・取付FL・固定先・開口・実風量・離隔：未確定。');
  expect(markup).not.toMatch(/<details[^>]*data-role="spf120-source-details"[^>]*\sopen[= >]/);
  const overlay=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference:ref,status:'original-layout',selectedKey:'hood'}} project={doc.project} activeLevelId="level_ground" scale={45}/></svg>);
  expect(overlay).not.toContain('data-gap-key="hood"');expect(overlay).not.toContain('data-role="spf120');expect(overlay).not.toContain('data-fit-extent');
  expect(panel(doc,null)).not.toContain('data-role="spf120-planning-dossier"');expect(panel(doc,'noodle')).not.toContain('data-role="spf120-planning-dossier"');expect(panel(doc,'hood',false)).not.toContain('data-role="spf120-planning-dossier"');
  expect(JSON.stringify(doc)).toBe(before);
 });
 it('does not advertise the reference for another sample or other gap',async()=>{
  const doc=await load('convenience');const ref=doc.project.planningReference!;
  expect(spf120PlanningReadout(ref,ref.gaps[0],doc.project,'original-layout','level_ground')).toBeNull();
  expect(panel(doc,ref.gaps[0].key)).not.toContain('data-role="spf120-planning-dossier"');
 });
 it('fails closed for source/version/current-level/edited/altered-gap evidence, with no source numbers',async()=>{
  const doc=await load('ramen-quick'),ref=doc.project.planningReference!,gap=ref.gaps.find(g=>g.key==='hood')!;
  const hold=(r:SamplePlanningReferenceV1,g:SamplePlanningGap,status:'original-layout'|'edited-layout'|'source-level-missing'='original-layout',level='level_ground')=>expect(spf120PlanningReadout(r,g,doc.project,status,level)?.state).toBe('hold');
  hold(ref,gap,'edited-layout');hold(ref,gap,'source-level-missing');hold(ref,gap,'original-layout','level_other');
  hold({...ref,origin:{...ref.origin,sourceVersion:'manifest-v1-fnv32-00000000-1'}},gap);
  const altered={...gap,rectMm:[1,2,1200,700] as const};hold({...ref,gaps:ref.gaps.map(g=>g===gap?altered:g)},altered);
  const wrong={...gap,backlogIds:['BL-052']};hold({...ref,gaps:ref.gaps.map(g=>g===gap?wrong:g)},wrong);
  for(const status of ['edited-layout','source-level-missing'] as const){
   const markup=panel(doc,'hood',true,status);expect(markup).toContain('data-state="hold"');expect(markup).not.toContain('data-role="spf120-source-details"');expect(markup).not.toContain('FO-150');
  }
 });
});
