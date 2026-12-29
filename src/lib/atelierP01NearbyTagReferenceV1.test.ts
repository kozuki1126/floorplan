import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {buildPlanSvg} from './planSvg';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildAtelierSchedulePanelReferenceV2} from './atelierSchedulePanelReferenceV2';
import {buildAtelierZone7RailReferenceV1} from './atelierZone7RailReferenceV1';
import {buildAtelierP01NearbyTagReferenceV1,ATELIER_P01_NEARBY_TAG_REFERENCE_V1} from './atelierP01NearbyTagReferenceV1';
describe('private exact-ATELIER P01 nearby tag and short leader',()=>{
 it('moves the annotation card and leader only; keeps tag text, anchored geometry and dimensions',async()=>{
  const d=parseDocument(readFileSync('assets/samples/fictional-projects/atelier-facility.floorplan.json','utf8'));if(!d)throw Error('ATELIER parse HOLD');
  const before=captureCanonicalDocument(d),ordinary=buildPlanSvg(d,{levelId:'level_ground'}),canonical=walkthroughSourceCanonicalV1(d)!;
  const v2=await buildAtelierSchedulePanelReferenceV2(ordinary,canonical);if(!v2.ok)throw Error(v2.issue);
  const z=await buildAtelierZone7RailReferenceV1(v2.svg,canonical);if(!z.ok)throw Error(z.issue);
  expect(z.outputSHA256).toBe('efb0201dfd4797a36252cba765cb12e81a652cd9e7a094d0f7140584633f8eef');
  const r=await buildAtelierP01NearbyTagReferenceV1(z.svg,canonical);if(!r.ok)throw Error(r.issue);
  expect(r).toMatchObject({case:'baseline13',tagTextAndAnchorUnchanged:true,tagAnnotationPoseChanged:true,facadeTextUnchanged:true,canonicalGeometryUnchanged:true,schedulePanelV2Unchanged:true,zone7RailReferenceUnchanged:true,wholeVisualReviewRequired:true,mixedLanguageCodesHold:true,publicExport:false,physicalAdmission:false,jisCertification:false,wholeDrawingSetComplete:false});
  expect(r.outputSHA256).toBe('cc88ee38f639fc1f1798b05644c6cefa9bc9763c55dd86b743c7ca940a7e8ba0');
  expect(r.svg).toContain('data-drawing-profile="'+ATELIER_P01_NEARBY_TAG_REFERENCE_V1+'"');
  expect(r.svg).toContain('data-role="private-ceiling-continuation-card"');
  expect(r.svg).toContain('data-role="title-kallax-anchoring-warning"');
  expect(r.svg).toContain('data-opening-tag="P01"');
  expect(r.svg).toContain('data-tag-screen-x="511.00" data-tag-screen-y="549.00" data-tag-screen-width="48.00" data-tag-screen-height="25.00" data-tag-detail="P01 W2400 @4200"');
  expect(r.svg).toContain('transform="translate(535 561.5) rotate(0)"');
  expect([...r.svg.matchAll(/M 447 584 L 447 576\.8 L 535 576\.8 L 535 574/g)]).toHaveLength(2);
  expect(r.svg).toContain('FACADE 10 BAY · GL 68% · 8400mm');
  expect(r.svg).toContain('7. 共用通路側入口');
  let inverse=r.svg;for(const [a,b]of [...r.edits].reverse()){expect(inverse.indexOf(b)).toBe(inverse.lastIndexOf(b));inverse=inverse.replace(b,()=>a)}
  expect(inverse).toBe(z.svg);expect(await recoverySha(inverse)).toBe(z.outputSHA256);
  expect(captureCanonicalDocument(d)).toEqual(before);
  expect(buildPlanSvg(d,{levelId:'level_ground'})).toBe(ordinary);
  for(const [svg,c]of [[ordinary,canonical],[v2.svg,canonical],[r.svg,canonical],[z.svg+'\n',canonical],[z.svg,canonical+'\n']])expect(await buildAtelierP01NearbyTagReferenceV1(svg!,c!)).toMatchObject({ok:false,issue:'exact-upstream-source-pair-not-admitted'});
 },30000);
 it('unrelated/empty input has no SVG',async()=>{
  for(const [svg,c]of [['<svg/>','{}'],['','{}'],['x'.repeat(2*1024*1024+1),'{}']]){const q=await buildAtelierP01NearbyTagReferenceV1(svg!,c!);expect(q.ok).toBe(false);expect(Object.hasOwn(q,'svg')).toBe(false)}
 });
});
