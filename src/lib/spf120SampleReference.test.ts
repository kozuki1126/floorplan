import {describe,it,expect} from 'vitest';
import linkedText from '../../assets/samples/business-samples-linked.json?raw';
import fryerText from '../../assets/samples/ramen-fryer-extension.json?raw';
import bsText from '../../assets/samples/ramen-bs096-width-trial.json?raw';
import hrText from '../../assets/samples/ramen-hr120bt-cold-access-trial.json?raw';
import mryText from '../../assets/samples/ramen-mrycl06-fixed-trial.json?raw';
import mihlText from '../../assets/samples/ramen-mihl10-reference-trial.json?raw';
import vtbText from '../../assets/samples/ramen-vtb20-estimated-ticket-trial.json?raw';
import {buildBusinessSampleDocument,type BusinessSampleManifest} from './businessSampleDocument';
import {parseDocument} from './storage';
import {planningGeometryKey} from './planningReservationReference';
const label='SPF-120 D700/H850 未加工単体参考・未登録（取付/風量未確認）';
const prior=(JSON.parse(linkedText)as{scenes:BusinessSampleManifest[]}).scenes.find(s=>s.id==='ramen-quick')!;
const samples=[prior,...[fryerText,bsText,hrText,mryText,mihlText,vtbText].map(t=>JSON.parse(t)as BusinessSampleManifest)];
describe('BL-026 kitchen exhaust/supply unmet reference across seven ramen plans',()=>{
 it('candidate metadata only, every old fixture/route/zone/cost and unmet requirement retained',()=>{
  expect(samples.map(s=>s.fixtures.length)).toEqual([21,22,23,22,23,24,25]);
  for(const s of samples){
   const gap=s.gaps.find(g=>g.key==='hood')!;
   expect(gap.placementState).toBe('unplaced');expect(gap.backlogIds).toEqual(['BL-026']);expect(gap.candidateReference).toEqual({label,state:'unregistered-reference'});
   // Reconstruct exact prior source object by dropping only this new optional
   // metadata; no alias to a new product or fulfilled demand.
   const old={...s,gaps:s.gaps.map(g=>{if(g.key!=='hood')return g;const {candidateReference:_candidate,...rest}=g;return rest;})};
   const a=buildBusinessSampleDocument(old),b=buildBusinessSampleDocument(s);
   expect(a.diagnostics.issues).toEqual([]);expect(b.diagnostics.issues).toEqual([]);
   expect(b.diagnostics.placed).toBe(a.diagnostics.placed);expect(b.diagnostics.unplaced).toHaveLength(a.diagnostics.unplaced.length);
   expect(b.document.fixtures).toEqual(a.document.fixtures);expect(b.document.fixtureTypes).toEqual(a.document.fixtureTypes);
   expect(b.document.zones).toEqual(a.document.zones);expect(b.document.walls).toEqual(a.document.walls);expect(b.document.openings).toEqual(a.document.openings);expect(b.document.project.footprint).toEqual(a.document.project.footprint);
   expect(b.document.project.budgetYen).toBe(a.document.project.budgetYen);
   expect(planningGeometryKey(b.document)).toBe(planningGeometryKey(a.document));
   const normalized=parseDocument(JSON.stringify(b.document))!;
   expect(normalized.project.planningReference?.gaps.find(g=>g.key==='hood')).toMatchObject({state:'unplaced-reference',candidateReference:{label,state:'unregistered-reference'}});
   expect(normalized.fixtures.some(f=>f.assetPresetId?.includes('spf120'))).toBe(false);
  }
 });
});
