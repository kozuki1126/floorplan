import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {buildPlanSvg} from './planSvg';
import {walkthroughSourceCanonicalV1} from './walkthroughPlanV1';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildAtelierSchedulePanelReferenceV2} from './atelierSchedulePanelReferenceV2';
import {buildAtelierZone7RailReferenceV1} from './atelierZone7RailReferenceV1';
import {buildAtelierP01NearbyTagReferenceV1} from './atelierP01NearbyTagReferenceV1';
import {buildAtelierJapaneseLabelReferenceV1,ATELIER_JAPANESE_LABEL_REFERENCE_V1} from './atelierJapaneseLabelReferenceV1';
describe('private exact-ATELIER Japanese display labels only',()=>{
 it('localizes source words without replacing canonical facts, identifiers, geometry or reference-only authority',async()=>{
  const d=parseDocument(readFileSync('assets/samples/fictional-projects/atelier-facility.floorplan.json','utf8'));if(!d)throw Error('ATELIER parse HOLD');
  const before=captureCanonicalDocument(d),ordinary=buildPlanSvg(d,{levelId:'level_ground'}),canonical=walkthroughSourceCanonicalV1(d)!;
  const v2=await buildAtelierSchedulePanelReferenceV2(ordinary,canonical);if(!v2.ok)throw Error(v2.issue);
  const z=await buildAtelierZone7RailReferenceV1(v2.svg,canonical);if(!z.ok)throw Error(z.issue);
  const p=await buildAtelierP01NearbyTagReferenceV1(z.svg,canonical);if(!p.ok)throw Error(p.issue);
  expect(p.outputSHA256).toBe('cc88ee38f639fc1f1798b05644c6cefa9bc9763c55dd86b743c7ca940a7e8ba0');
  const r=await buildAtelierJapaneseLabelReferenceV1(p.svg,canonical);if(!r.ok)throw Error(r.issue);
  expect(r).toMatchObject({case:'baseline13',sourceNumbersAndIdentifiersUnchanged:true,canonicalGeometryUnchanged:true,schedulePanelV2GeometryUnchanged:true,zone7RailAndP01AnnotationGeometryUnchanged:true,passageGlyphShiftY:-3,wholeVisualReviewRequired:true,publicExport:false,physicalAdmission:false,jisCertification:false,wholeDrawingSetComplete:false});
  expect(r.outputSHA256).toBe('3640ec989e3d82aa79739a3edc831e9009d3186091c91bd30609796cb5cacb15');
  expect(r.manifest.mapping).toHaveLength(10);
  expect(r.manifest.sourceSemantics.facade).toMatchObject({bayCount:10,widthMm:8400,targetGlazingRatio:.68,materialPreset:'warm-stone',glassType:'clear-low-e',signText:'ATELIER 8.4',signIllumination:'halo',signLetterHeightM:.42});
  expect(r.manifest.sourceSemantics.openings.map(x=>[x.mark,x.id,x.operation,x.sillHeightM])).toEqual([['P01','opening-atelier-entry','none',0],['W01','opening-atelier-left-glass','fixed',.2],['W02','opening-atelier-right-glass','fixed',.2]]);
  expect(r.svg).toContain('data-drawing-profile="'+ATELIER_JAPANESE_LABEL_REFERENCE_V1+'"');
  expect(r.svg).toContain('data-role="private-japanese-label-source-map"');
  expect(r.svg).toContain('目標ガラス率68%｜幅8400mm');
  expect(r.svg).toContain('暖色石調（仮）｜透明Low-E（仮）');
  expect(r.svg).toContain('文字高420mm');
  expect(r.svg).toContain('窓下端高200・固定窓');
  expect(r.svg).toContain('data-source-display-text="OPEN" data-reference-visible-text="開放"');
  expect(r.svg).toContain('data-source-text="W01 左ショーウインドウ・窓 2400×2050 @1500 / SL200 FIX"');
  expect(r.svg).toContain('data-role="title-kallax-anchoring-warning"');
  expect(r.svg).toContain('data-reference-nearby-tag="proposed"');
  let inverse=r.svg;for(const [a,b]of [...r.edits].reverse()){expect(inverse.indexOf(b)).toBe(inverse.lastIndexOf(b));inverse=inverse.replace(b,()=>a)}
  expect(inverse).toBe(p.svg);expect(await recoverySha(inverse)).toBe(p.outputSHA256);
  expect(captureCanonicalDocument(d)).toEqual(before);
  expect(buildPlanSvg(d,{levelId:'level_ground'})).toBe(ordinary);
  for(const [svg,c]of [[ordinary,canonical],[z.svg,canonical],[r.svg,canonical],[p.svg+'\n',canonical],[p.svg,canonical+'\n']])expect(await buildAtelierJapaneseLabelReferenceV1(svg!,c!)).toMatchObject({ok:false,issue:'exact-upstream-source-pair-not-admitted'});
 },30000);
 it('unrelated/empty sources fail closed',async()=>{
  for(const [svg,c]of [['<svg/>','{}'],['','{}'],['x'.repeat(2*1024*1024+1),'{}']]){const q=await buildAtelierJapaneseLabelReferenceV1(svg!,c!);expect(q.ok).toBe(false);expect(Object.hasOwn(q,'svg')).toBe(false)}
 });
});
