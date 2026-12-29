import {describe,it,expect} from 'vitest';
import raw from '../../evidence/fictional-store-audit-20261227/ramen.floorplan.json?raw';
import {mrey06NativeReferenceTrial} from './mrey06NativeReferenceTrial';
describe('existing MREY06 historical exact source read-only trial',()=>{
 it('separates real existing MRY from manual closed reference, source height and all four front proxy negatives',async()=>{
  const r=await mrey06NativeReferenceTrial(raw,'level_ground');
  expect(r.state).toBe('reference-only');if(r.state!=='reference-only')throw Error('HOLD');
  expect(r.candidate).toMatchObject({product:'MREY-06',nominalMm:[450,600,800],knownBackGuardTopMm:950,estimatedModelTopMm:1040,actualInstalledMaximumMm:null,closedShutters:6,sourceBaskets:6,modeledBaskets:0,status:'raw-pass-visual-hold-unregistered',normalPlacement:false,normalExport:false,normalBudget:false,fulfillment:false,physicalCertification:false});
  expect(r.existingSeparateMryPreserved).toBe(true);
  expect(r.variants.map(x=>[x.rotation,x.closedFrameResidualMm,x.frontProjectionOutsideFootprintMm,x.frontProjectionOutsideFrameMm])).toEqual([[0,[450,50],155,405],[90,[300,200],0,280],[180,[450,50],0,405],[270,[300,200],0,280]]);
  expect(r.variants.every(x=>x.closedOverlaps.length===0 && !x.physicalFit && x.actualSwing===null)).toBe(true);
  expect(r.variants[1].frontProjectionOverlaps).toContainEqual({fixtureId:'fixture-fictional-ramen-yoru-prep',positiveAabbAreaMm2:58500});
  expect(r.variants[3].frontProjectionOverlaps).toContainEqual({fixtureId:'fixture-fictional-ramen-yoru-range',positiveAabbAreaMm2:81000});
 });
 it('rejects stale, altered, wrong-level and non-original byte source',async()=>{
  for(const [value,level] of [[raw+' ','level_ground'],[raw,'other'],[raw.replace('MRY-CL06','MREY-06'),'level_ground'],['{}','level_ground']])expect(await mrey06NativeReferenceTrial(value,level)).toEqual({state:'hold',reason:'source-or-layout-unverified'});
 });
});
