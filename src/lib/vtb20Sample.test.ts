import {describe,it,expect,vi} from 'vitest';
import priorText from '../../assets/samples/ramen-mihl10-reference-trial.json?raw';
import trialText from '../../assets/samples/ramen-vtb20-estimated-ticket-trial.json?raw';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {BUSINESS_SAMPLE_CHOICES,loadBusinessSample} from './businessSampleLibrary';
import {vtb20Nominal} from './fixturePlacement';
describe('23rd ramen VT-B20 stationary estimated trial, not fulfillment',()=>{
 it('same old 24 equipment, five unresolved gaps, routes, zones, separate 25th trial',async()=>{
  const a=JSON.parse(priorText)as BusinessSampleManifest,b=JSON.parse(trialText)as BusinessSampleManifest;expect(b.fixtures.slice(0,-1)).toEqual(a.fixtures);expect(b.gaps).toEqual(a.gaps);expect(b.routes).toEqual(a.routes);expect(b.zones).toEqual(a.zones);expect(b.gaps.find(g=>g.key==='ticket')).toMatchObject({placementState:'unplaced',requiredRectMm:[350,9300,650,650],backlogIds:['BL-035']});const {document,diagnostics}=buildBusinessSampleDocument(b);expect(diagnostics.issues).toEqual([]);expect(document.fixtures).toHaveLength(25);expect(diagnostics.unplaced).toHaveLength(5);expect(diagnostics.routes[0]?.occupiedBy).toEqual([]);const f=document.fixtures.at(-1)!;expect([f.x,f.y,f.width,f.depth,f.height,f.rotation]).toEqual([1.25,9.3,.6,.36,1.6,180]);expect(vtb20Nominal(f)).toBe(true);expect(f.supportFixtureId).toBeUndefined();expect(document.project.notes).toContain('239mm不足');expect(BUSINESS_SAMPLE_CHOICES[22]).toMatchObject({id:b.id,fixtureCount:25,gapCount:5});const cb=vi.fn(()=>true);expect(await loadBusinessSample(b.id,true,cb)).toBe(false);expect(cb).not.toHaveBeenCalled();expect(await loadBusinessSample(b.id,false,cb)).toBe(true);
 });
});
