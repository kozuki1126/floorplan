import {it,describe,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildPlanSvg,observeDensePrimaryLayoutV1,PLAN_STANDARD_SCALE_DENOMINATORS} from './planSvg';
import {buildContinuationScheduleTableReferenceV2} from './continuationScheduleTableReferenceV2';
const raw=readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8');
const hibiki=()=>{const d=parseDocument(raw);if(!d)throw Error('source');return d;};
const hold='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）';
describe('actual dense primary layout observer; non-export diagnostic only',()=>{
 it('authentic HIBIKI original: actual renderer pre-throw primary geometry and marks, no full primary, exact normal HOLD',async()=>{
  const d=hibiki(),before=captureCanonicalDocument(d);expect(await recoverySha(raw)).toBe('1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd');
  expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(hold);
  const r=observeDensePrimaryLayoutV1(d,'level_ground');if(!r.ok)throw Error(r.issue);
  expect(r).toMatchObject({terminal:'DENSE_PRIMARY_LAYOUT_OBSERVATION_ONLY',primaryPlanRendered:false,drawingSetComplete:false,ordinaryHold:hold});expect('svg'in r).toBe(false);
  const o=r.observation;expect(o.drawingNumber).toBe('FP-01');expect(o.revision).toBe(d.updatedAt);expect(o.levelId).toBe('level_ground');expect(o.paperMm).toEqual([420,297]);expect(o.viewBox).toEqual([1400,990]);
  expect(PLAN_STANDARD_SCALE_DENOMINATORS).toContain(o.scale.denominator);expect(o.scale.physicalMillimetersPerMeter).toBeCloseTo(1000/o.scale.denominator!,12);expect(o.scale.svgUnitsPerMeter*420/1400).toBeCloseTo(o.scale.physicalMillimetersPerMeter!,12);
  expect(o.plan.width).toBeCloseTo(d.project.frontage*o.scale.svgUnitsPerMeter,10);expect(o.plan.height).toBeCloseTo(d.project.depth*o.scale.svgUnitsPerMeter,10);
  expect(o.zoneRows.map(z=>z.sourceId)).toEqual(d.zones.map(z=>z.id));expect(o.zoneRows.map(z=>z.rowNumber)).toEqual(d.zones.map((_,i)=>i+1));
  expect(o.openingRows.map(z=>z.sourceId)).toEqual(d.openings.map(z=>z.id));expect(o.openingRows.map(z=>z.mark)).toEqual(['D01','D02','W01','W02','D03','P01','P02']);expect(o.openingRows.every(z=>z.origin==='registered')).toBe(true);
  for(const [i,entry]of o.openingRows.entries()){const n=d.openings[i];expect(entry.hostWallId).toBe(n.hostWallId);expect(entry.widthM).toBe(n.width);expect(entry.placedWidthM).toBeCloseTo(n.width,10);expect(entry.heightM).toBe(n.height);expect(entry.offsetM).toBe(n.offset);expect(entry.placedCenterOffsetM).toBeCloseTo(n.offset,10);expect(entry.sillM).toBe(n.sillHeight);expect(o.commonPrefix).toContain('data-opening-mark="'+entry.mark+'"');expect(o.commonPrefix).toContain('data-opening-tag="'+entry.mark+'"');}
  expect(o.fixtureIds).toEqual(d.fixtures.map(f=>f.id));expect(o.wallIds).toEqual(d.walls.map(f=>f.id));expect(o.obstacleIds).toEqual(d.obstacles.map(f=>f.id));expect(o.fixtureIds.length).toBe(28);
  for(const phase of ['new','existing','demolish']as const)expect(o.wallPhaseLengthM[phase]).toBeCloseTo(d.walls.filter(w=>w.phase===phase).reduce((n,w)=>n+Math.hypot(w.end.x-w.start.x,w.end.y-w.start.y),0),12);
  expect(o.commonPrefix).toContain('data-role="scale-bar"');expect(o.commonPrefix).toContain('data-role="frontage-dimension"');expect(o.commonPrefix).toContain('data-role="depth-dimension"');expect(o.commonPrefix).not.toContain('id="zone-schedule"');expect(o.commonPrefix).not.toContain('</svg>');
  expect(observeDensePrimaryLayoutV1(d,'level_ground')).toEqual(r);expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(hold);expect(captureCanonicalDocument(d)).toEqual(before);
 });
 it('exhaustive source identities match existing full-width table, but primary marks are actual separate evidence (not inferred)',async()=>{
  const d=hibiki(),p=observeDensePrimaryLayoutV1(d,'level_ground');if(!p.ok)throw Error(p.issue);
  const v=await buildContinuationScheduleTableReferenceV2(d,'level_ground');if(!v.ok)throw Error(v.issue);
  expect(p.observation.zoneRows.map(z=>z.sourceId)).toEqual(v.manifest.rows.filter(r=>r.role==='zone-native').map(r=>r.sourceId));
  expect(p.observation.openingRows.map(o=>o.sourceId)).toEqual(v.manifest.rows.filter(r=>r.role==='opening-native').map(r=>r.sourceId));
  expect(v.manifest.primary.sheetNumber).toBe('A-01');expect(p.observation.drawingNumber).toBe('FP-01');expect(v.manifest.primaryPlanRendered).toBe(false);
 });
 it('ordinary fitting/source invalid level and unknown geometry never produce a complete primary observation',()=>{
  const a=parseDocument(readFileSync('assets/samples/fictional-projects/atelier-facility.floorplan.json','utf8'));if(!a)throw Error('source');
  expect(observeDensePrimaryLayoutV1(a,'level_ground')).toMatchObject({ok:false,issue:'ordinary-single-sheet-not-held',primaryPlanRendered:false});
  expect(observeDensePrimaryLayoutV1(hibiki(),'not-level')).toMatchObject({ok:false,issue:'level-unconfirmed'});
  const d=hibiki();d.openings[0].hostWallId='missing';
  const r=observeDensePrimaryLayoutV1(d,'level_ground');expect(r.ok).toBe(false);expect('observation'in r).toBe(false);
 });
});
