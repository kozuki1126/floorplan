import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {buildHibikiZone6BoundaryMarkReferenceV1,HIBIKI_ZONE6_BOUNDARY_REFERENCE_V1 as g} from './hibikiZone6BoundaryMarkReferenceV1';
import {ORDINARY_CONTINUATION_HOLD_V1} from './continuationScheduleReferenceZipV1';
// Diagnostic worker supplies the exact archived observer files; never used by runtime.
const dir='/tmp/dense-primary-observer-v1-1350-actual';
const input=()=>{const d=parseDocument(readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8'));if(!d)throw Error('source');return {d,fragment:readFileSync(dir+'/primary-common-prefix.fragment.txt','utf8'),observation:readFileSync(dir+'/observation.json','utf8')};};
describe('actual HIBIKI narrow zone6 boundary annotation diagnostic only',()=>{
 it('exact native and current missing marker: append only, preserve eight original labels and original primary HOLD',async()=>{
  const {d,fragment,observation}=input(),before=captureCanonicalDocument(d);
  expect(await recoverySha(fragment)).toBe(g.prefixSHA);expect(await recoverySha(observation)).toBe(g.observationSHA);expect(()=>buildPlanSvg(d,{levelId:g.levelId})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);
  const r=await buildHibikiZone6BoundaryMarkReferenceV1(d,fragment,observation,true);if(!r.ok)throw Error(r.issue);
  expect(r.terminal).toBe('HIBIKI_ZONE6_BOUNDARY_MARK_DIAGNOSTIC_FRAGMENT_ONLY');expect(r.fragment.slice(0,fragment.length)).toBe(fragment);expect(r.fragment.endsWith('</svg>')).toBe(false);expect(r.outputSHA).toBe(await recoverySha(r.fragment));
  const added=r.fragment.slice(fragment.length);expect(added).toContain('data-zone-label="6"');expect(added).toContain('data-source-zone-id="'+g.sourceId+'"');expect(added).toContain('data-source-name="'+g.sourceName+'"');expect(added).toContain('data-anchor-role="zone-top-boundary"');expect(added).toContain('M 580 564 L 580 554');expect(added).toContain('6. レジ待ち');expect(added).not.toContain('zone-leader-knockout');
  expect(r.manifest.existingMarks).toEqual([1,2,3,4,5,7,8,9]);expect(r.manifest.addedMark).toBe(6);expect(r.manifest.collisionAdmission||r.manifest.rasterAdmission||r.primaryPlanRendered||r.drawingSetComplete||r.publicExport||r.jisCertification||r.physicalAdmission).toBe(false);
  expect(()=>buildPlanSvg(d,{levelId:g.levelId})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);expect(captureCanonicalDocument(d)).toEqual(before);expect(await buildHibikiZone6BoundaryMarkReferenceV1(d,fragment,observation,true)).toEqual(r);
 });
 it('disabled, changed source revision/geometry, wrong fragment or observation, stale input fail closed',async()=>{
  const {d,fragment,observation}=input();
  expect(await buildHibikiZone6BoundaryMarkReferenceV1(d,fragment,observation)).toMatchObject({ok:false,issue:'private-disabled'});
  for(const [p,o]of [[fragment+'\n',observation],[fragment,observation+'\n']]){const r=await buildHibikiZone6BoundaryMarkReferenceV1(d,p,o,true);expect(r.ok).toBe(false);expect('fragment'in r).toBe(false);}
  const pending=buildHibikiZone6BoundaryMarkReferenceV1(d,fragment,observation,true);d.zones[5].depth=1.15;const r=await pending;expect(r.ok).toBe(false);expect('fragment'in r).toBe(false);
  const altered=input().d;altered.updatedAt='2026-12-28T00:00:00.000Z';expect((await buildHibikiZone6BoundaryMarkReferenceV1(altered,fragment,observation,true)).ok).toBe(false);
 });
});
