import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {BL008_ORIGINS,bl008ChilledReservationComparison} from '../lib/bl008ChilledReservationComparison';
import {sar450PlanningReference} from '../lib/sar450PlanningReference';
import {Sar450PlanningReferencePanel} from './Sar450PlanningReferencePanel';
import type {FloorplanDocument} from '../types';
async function load(id:string):Promise<FloorplanDocument>{let d:FloorplanDocument|null=null;expect(await loadBusinessSample(id,false,raw=>{d=parseDocument(raw);return d!==null;})).toBe(true);if(!d)throw Error('sample');return d;}
describe('SAR450 unregistered planning reference only',()=>{
 it.each(Object.keys(BL008_ORIGINS))('exact chilled %s',async id=>{
  const d=await load(id),r=d.project.planningReference!,g=r.gaps.find(x=>x.key==='chilled')!,before=JSON.stringify(d);
  const v=bl008ChilledReservationComparison(r,g,d.project,planningReferenceStatus(d)!,'level_ground')!,m=sar450PlanningReference(v)!;
  expect(m.nominalDifferenceMm).toEqual(id==='convenience'?[70,250]:[170,350]);expect(m.hypothetical20mmDifferenceMm).toEqual(id==='convenience'?[-50,250]:[50,350]);
  expect(m.proof).toMatchObject({visual:'HOLD',registration:'not-registered',live3D:false,normalPlacement:false,contributesToBudget:false,fulfillsDemand:false,actualInstalledEnvelopeMm:null,requiredInstallationHeightSourceMm:1520,nearDraws:5});
  expect(m.placement).toBeNull();expect(m.quantity).toBeNull();
  const h=renderToStaticMarkup(<Sar450PlanningReferencePanel readout={v}/>);expect(h).toContain('寸法計画の参考・外観未承認');expect(h).toContain('静止検証画像を見る（3D操作なし）');expect(h).not.toContain('<img');expect(h).not.toContain('<canvas');
  const hold=bl008ChilledReservationComparison(r,g,d.project,'edited-layout','level_ground')!;expect(sar450PlanningReference(hold)).toBeNull();expect(renderToStaticMarkup(<Sar450PlanningReferencePanel readout={hold}/>)).toBe('');
  for(const g2 of r.gaps.filter(x=>x.key==='deli'))expect(sar450PlanningReference(bl008ChilledReservationComparison(r,g2,d.project,planningReferenceStatus(d)!,'level_ground'))).toBeNull();
  expect(JSON.stringify(d)).toBe(before);
 });
});
