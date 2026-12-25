import {describe,it,expect,vi} from 'vitest';
import priorText from '../../assets/samples/bakery-tre-nb-width-trial.json?raw';
import trialText from '../../assets/samples/bakery-nkb120-display-trial.json?raw';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import {nkb120Nominal,fixtureSupportPlane} from './fixturePlacement';
import {manufacturerReferencePriceAudit} from './manufacturerReferenceBudget';
describe('24th NKB-120 stationary display trial, not fulfillment',()=>{
 it('same nine old fixtures, all eight unplaced gaps, original rectangles/memo/routes/zones retained, two static refs',async()=>{
  const a=JSON.parse(priorText)as BusinessSampleManifest,b=JSON.parse(trialText)as BusinessSampleManifest;expect(b.fixtures.slice(0,-2)).toEqual(a.fixtures);expect(b.gaps).toEqual(a.gaps);expect(b.routes).toEqual(a.routes);expect(b.zones).toEqual(a.zones);expect(b.planningMemos?.slice(0,-1)).toEqual(a.planningMemos);for(const [i,y] of [6500,8700].entries())expect(b.gaps.find(g=>g.key==='bread'+(i+1))).toMatchObject({placementState:'unplaced',requiredRectMm:[350,y,1400,650],backlogIds:['BL-028']});
  const {document,diagnostics}=buildBusinessSampleDocument(b);expect(diagnostics.issues).toEqual([]);expect(document.fixtures).toHaveLength(11);expect(diagnostics.unplaced).toHaveLength(8);for(const [i,y] of [7.4,9.6].entries()){const f=document.fixtures.at(-2+i)!;expect([f.x,f.y,f.width,f.depth,f.height,f.rotation]).toEqual([5.25,y,1.2,.6,1.5,180]);expect(nkb120Nominal(f)).toBe(true);expect(fixtureSupportPlane(f)).toBeNull();expect(manufacturerReferencePriceAudit(f).status).toBe('price-unconfirmed');}expect(document.project.notes).toContain('元8未配置要件');expect(BUSINESS_SAMPLE_CHOICES[23]).toMatchObject({id:b.id,fixtureCount:11,gapCount:8});const cb=vi.fn(()=>true);expect(await loadBusinessSample(b.id,true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();expect(await loadBusinessSample(b.id,false,cb)).toBe(true);
 });
});
