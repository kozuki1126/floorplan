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
  if(id==='convenience'){
   expect(m.mixed).toEqual({wideSku:'SAR-450TVC',narrowSku:'SAR-350TVC',wideCountHypothetical:6,narrowCountHypothetical:1,spacingCount:6,spacingMm:20,widthSumMm:8030,depthMm:600,widthWithHypotheticalSpacingMm:8150,nominalDifferenceMm:[370,250],hypotheticalDifferenceMm:[250,250],effectiveLitresArithmetic:2304,effectiveLitresDifferenceVsNine350:36,separateSourcePriceSumExTaxYen:10355000,physicalFit:null,quantity:null,placement:null,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false});
   expect(h).toContain('data-role="sar450-mixed-arithmetic"');expect(h).toContain('SAR-450TVC×6 ＋ SAR-350TVC×1（仮定）');expect(h).toContain('幅8030 ＋ 仮20×6 = 8150 mm');expect(h).toContain('+250 / +250 mm');expect(h).toContain('容量合算2304 L（350×9比 +36 L／等価未確認）');expect(h).toContain('税抜参考和 ¥10,355,000（見積外）');
   if(v.state!=='source-arithmetic-only')throw Error('expected original');
   expect(sar450PlanningReference({...v,originalRectMm:[3301,250,8400,850]} as unknown as typeof v)?.mixed).toBeNull();
   expect(sar450PlanningReference({...v,originalRectMm:[3300,250,8401,850]} as unknown as typeof v)).toBeNull();
  }else{expect(m.mixed).toBeNull();expect(h).not.toContain('data-role="sar450-mixed-arithmetic"');}
  expect(h.match(/<details/g)).toHaveLength(1);expect(h).not.toMatch(/<details[^>]* open(?:=|>)/);
  const hold=bl008ChilledReservationComparison(r,g,d.project,'edited-layout','level_ground')!;expect(sar450PlanningReference(hold)).toBeNull();expect(renderToStaticMarkup(<Sar450PlanningReferencePanel readout={hold}/>)).toBe('');
  for(const g2 of r.gaps.filter(x=>x.key==='deli'))expect(sar450PlanningReference(bl008ChilledReservationComparison(r,g2,d.project,planningReferenceStatus(d)!,'level_ground'))).toBeNull();
  expect(JSON.stringify(d)).toBe(before);
 });
});
