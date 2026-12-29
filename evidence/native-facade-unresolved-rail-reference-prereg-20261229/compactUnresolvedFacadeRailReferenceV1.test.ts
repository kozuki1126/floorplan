import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {loadBusinessSample} from './businessSampleLibrary';
import {captureCanonicalDocument} from './a3RecoveryCanonicalSource';
import {parseDocument} from './storage';
import {buildPlanSvg} from './planSvg';
import {solveCompactUnresolvedRailCardsV1,solveAuditedMugiUnresolvedFacadeRailV1,buildCompactUnresolvedFacadeRailReferenceV1} from './compactUnresolvedFacadeRailReferenceV1';
const opts=(levelId:string)=>({levelId,drawingScaleMode:'jis' as const,respectLayerVisibility:false});
const native=(name:string)=>{const v=parseDocument(readFileSync(name,'utf8'));if(!v)throw Error('source parse HOLD');return v};
describe('explicit compact source-reference solver only after unresolved bottom facade rail',()=>{
 it('reproduces the two real MUGI conservative audited card choices, no alternate fallback',()=>{
  const a=solveAuditedMugiUnresolvedFacadeRailV1(),b=solveAuditedMugiUnresolvedFacadeRailV1();expect(a).toEqual(b);expect(a.ok).toBe(true);
  if(!a.ok||a.mode!=='two')throw Error('MUGI audited two-card HOLD');
  expect(a.targetCandidateCount).toBe(22);expect(a.partnerCandidateCount).toBe(2075);expect(a.target.box).toEqual([412,576,479,598]);expect(a.partner.box).toEqual([348,548,406,570]);
  expect(a.target.clearance).toBeGreaterThanOrEqual(2);expect(a.partner.clearance).toBeGreaterThanOrEqual(2);
 });
 it('uses only target when possible, preserves optional partner original',()=>{
  const a=solveCompactUnresolvedRailCardsV1({zones:{a:[0,0,100,100],b:[200,0,300,100]},physicalAndFixedBlockers:[[150,0,160,10]],target:{kind:'a',width:50,height:22},partner:{kind:'b',width:50,height:22,originalCard:[220,20,270,42]}});
  expect(a.ok).toBe(true);if(!a.ok)throw Error(a.issue);expect(a.mode).toBe('one');expect(a.partner).toBeNull();
 });
 it('no legal location or invalid bounds means explicit HOLD, never forced fallback',()=>{
  const a=solveCompactUnresolvedRailCardsV1({zones:{a:[0,0,100,100]},physicalAndFixedBlockers:[[0,0,100,100]],target:{kind:'a',width:50,height:22}});expect(a).toMatchObject({ok:false,issue:'no-legal-internal-card'});
  const b=solveCompactUnresolvedRailCardsV1({zones:{a:[0,0,100,100]},physicalAndFixedBlockers:[[0,0,100,100]],target:{kind:'a',width:1,height:1}});expect(b).toMatchObject({ok:false,issue:'card-size-hold'});
 });
 it('MRS already relocated by existing native solver: strict ordinary no-op and source unchanged',async()=>{
  let checked=false;await loadBusinessSample('convenience-mrs060-closed-freezer-trial',false,async raw=>{
   const d=parseDocument(raw);if(!d)throw Error('MRS source parse');const level=d.levels[0]!.id,before=captureCanonicalDocument(d),ordinary=buildPlanSvg(d,opts(level));expect(ordinary).toContain('data-facade-rail-repair="relocated"');expect(ordinary).not.toContain('data-facade-rail-repair="unresolved"');
   const v=await buildCompactUnresolvedFacadeRailReferenceV1(d,level);expect(v.ok).toBe(true);if(!v.ok)throw Error(v.issue);expect(v.noOpControl).toBe(true);expect(v.svg).toBe(ordinary);expect(buildPlanSvg(d,opts(level))).toBe(ordinary);expect(captureCanonicalDocument(d)).toEqual(before);checked=true;return true;
  });expect(checked).toBe(true);
 },30000);
 it('dense 34 unresolved source is not audited; retains the ordinary 34 labels, emits no variant',async()=>{
  const d=native('evidence/round14/fixtures/round14-34-zone.floorplan.json'),level=d.levels[0]!.id,before=captureCanonicalDocument(d),ordinary=buildPlanSvg(d,opts(level));
  expect(ordinary).toContain('data-facade-rail-repair="unresolved"');expect([...ordinary.matchAll(/<g data-zone-label="/g)]).toHaveLength(34);
  const r=await buildCompactUnresolvedFacadeRailReferenceV1(d,level);expect(r).toMatchObject({ok:false,issue:'unresolved-source-geometry-not-audited'});expect(Object.hasOwn(r,'svg')).toBe(false);expect(buildPlanSvg(d,opts(level))).toBe(ordinary);expect(captureCanonicalDocument(d)).toEqual(before);
 });
 it('bundled localmart-ceil1 five-opening control stays ordinary byte-exact if rail already clear',async()=>{
  const d=native('assets/samples/fictional-projects/localmart-ceil1.floorplan.json'),level=d.levels[0]!.id,before=captureCanonicalDocument(d),ordinary=buildPlanSvg(d,opts(level));expect(ordinary).not.toContain('data-facade-rail-repair="unresolved"');
  const r=await buildCompactUnresolvedFacadeRailReferenceV1(d,level);expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);expect(r.noOpControl).toBe(true);expect(r.svg).toBe(ordinary);expect(captureCanonicalDocument(d)).toEqual(before);
 });
});
