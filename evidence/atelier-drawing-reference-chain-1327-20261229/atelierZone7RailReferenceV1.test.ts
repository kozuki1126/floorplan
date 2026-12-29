import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {buildPlanSvg} from './planSvg';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildAtelierSchedulePanelReferenceV2} from './atelierSchedulePanelReferenceV2';
import {buildAtelierZone7RailReferenceV1,ATELIER_ZONE7_RAIL_REFERENCE_V1} from './atelierZone7RailReferenceV1';
describe('private exact-ATELIER zone7 leader+card only, V2 upstream',()=>{
 it('baseline preserves the actual card, dimensions, schedule panel, warning and source bytes; isolates reference identity',async()=>{
  const d=parseDocument(readFileSync('assets/samples/fictional-projects/atelier-facility.floorplan.json','utf8'));if(!d)throw Error('ATELIER parse HOLD');
  const before=captureCanonicalDocument(d),ordinary=buildPlanSvg(d,{levelId:'level_ground'}),canonical=walkthroughSourceCanonicalV1(d)!;
  const v2=await buildAtelierSchedulePanelReferenceV2(ordinary,canonical);if(!v2.ok)throw Error(v2.issue);
  expect(v2.outputSHA256).toBe('83d5158e6d3548fc90a8c9a6f4a8123fc1fff7d6974a97b9e1b4ce7be0db9212');
  const r=await buildAtelierZone7RailReferenceV1(v2.svg,canonical);if(!r.ok)throw Error(r.issue);
  expect(r).toMatchObject({case:'baseline13',zone7CardProposedRelocation:false,sourceCardUnchanged:true,facadeTextUnchanged:true,canonicalGeometryUnchanged:true,schedulePanelV2Unchanged:true,p01LeaderCrossingHold:true,mixedLanguageCodesHold:true,physicalAdmission:false,publicExport:false,jisCertification:false,wholeDrawingSetComplete:false,layout:null});
  expect(r.outputSHA256).toBe('efb0201dfd4797a36252cba765cb12e81a652cd9e7a094d0f7140584633f8eef');
  expect(r.svg).toContain('data-drawing-profile="'+ATELIER_ZONE7_RAIL_REFERENCE_V1+'"');
  expect(r.svg).toContain('data-role="private-ceiling-continuation-card"');
  expect(r.svg).toContain('data-role="title-kallax-anchoring-warning"');
  expect(r.svg).toContain('data-facade-rail-repair="relocated"');
  expect(r.svg).toContain('data-opening-tag-leader="P01"');
  expect(r.svg).toContain('FACADE 10 BAY · GL 68% · 8400mm');
  expect(r.svg).toContain('7. 共用通路側入口');
  let inverse=r.svg;for(const [a,b]of [...r.edits].reverse()){expect(inverse.indexOf(b)).toBe(inverse.lastIndexOf(b));inverse=inverse.replace(b,()=>a);}
  expect(inverse).toBe(v2.svg);expect(await recoverySha(inverse)).toBe(v2.outputSHA256);
  expect(captureCanonicalDocument(d)).toEqual(before);
  expect(buildPlanSvg(d,{levelId:'level_ground'})).toBe(ordinary);
  expect(await buildAtelierZone7RailReferenceV1(v2.svg,canonical)).toEqual(r);
  for(const [svg,c]of [[ordinary,canonical],[r.svg,canonical],[v2.svg+'\n',canonical],[v2.svg,canonical+'\n']]){
   expect(await buildAtelierZone7RailReferenceV1(svg!,c!)).toMatchObject({ok:false,issue:'exact-upstream-source-pair-not-admitted'});
  }
 },30000);
 it('fails closed with no SVG on unsupported/modified sources',async()=>{
  for(const [svg,c]of [['<svg/>','{}'],['','{}'],['x'.repeat(2*1024*1024+1),'{}']]){const q=await buildAtelierZone7RailReferenceV1(svg!,c!);expect(q.ok).toBe(false);expect(Object.hasOwn(q,'svg')).toBe(false)}
 });
});
