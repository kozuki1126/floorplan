import {describe,it,expect} from 'vitest';
import ceilingRaw from '../../assets/samples/fictional-projects/localmart-ceil1.floorplan.json?raw';
import ordinaryRaw from '../../assets/samples/fictional-projects/localmart-original.floorplan.json?raw';
import {parseDocument} from './storage';
import {buildPlanSvg} from './planSvg';
import {buildOpeningLocationReferenceSheetV1} from './openingLocationReferenceSheetV1';

describe('explicit separate opening location reference sheet',()=>{
 it('actual LOCAL MART native ceiling source keeps all five authored MARKs, source dimensions and 1:50; never a completed main plan',async()=>{
  const doc=parseDocument(ceilingRaw)!;const before=JSON.stringify(doc),base=buildPlanSvg(doc);
  const r=await buildOpeningLocationReferenceSheetV1(doc,'level_ground');
  expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);
  expect(r.manifest.rows.map(row=>row.mark)).toEqual(['D01','D02','W01','W02','D03']);
  expect(r.manifest.rows.map(row=>row.openingId)).toEqual(doc.openings.map(x=>x.id));
  for(const o of doc.openings){
   const row=r.manifest.rows.find(x=>x.openingId===o.id)!;
   expect([row.hostWallId,row.widthM,row.heightM,row.offsetM,row.sillM]).toEqual([o.hostWallId,o.width,o.height,o.offset,o.sillHeight]);
   expect(row.origin).toBe('registered');
  }
  expect(r.manifest.sheetNumber).toBe('FP-01-O01');expect(r.manifest.parentDrawingNumber).toBe('FP-01');expect(r.manifest.scale).toBe('1:50');
  expect(r.svg).toContain('data-drawing-profile="opening-location-reference-v1"');
  expect(r.svg).toContain('図名 建具位置参照図');expect(r.svg).toContain('本図未生成');
  expect(r.svg).not.toContain('id="fixtures"');expect(r.svg).not.toContain('data-role="ceiling-reference-overlay"');
  expect(r.svg).toContain('id="walls"');expect(r.svg).toContain('id="openings"');expect(r.svg.match(/data-opening-schedule-row="/g)).toHaveLength(5);
  expect(r.primaryPlanRendered).toBe(false);expect(r.drawingSetComplete).toBe(false);
  expect(JSON.stringify(doc)).toBe(before);expect(buildPlanSvg(doc)).toBe(base);
 });
 it('ordinary original native can generate the same separate explicit location view without changing its default export',async()=>{
  const doc=parseDocument(ordinaryRaw)!;const before=buildPlanSvg(doc);
  const r=await buildOpeningLocationReferenceSheetV1(doc,'level_ground');
  expect(r.ok).toBe(true);if(!r.ok)throw Error(r.issue);
  expect(r.manifest.rows).toHaveLength(5);expect(r.manifest.primaryPlanRendered).toBe(false);
  expect(buildPlanSvg(doc)).toBe(before);
 });
 it('rejects missing host, duplicate opening, unsupported level and geometry that would clamp an authored opening',async()=>{
  const doc=parseDocument(ceilingRaw)!;const levelId='level_ground',first=doc.openings[0]!;
  for(const d of [{...doc,openings:[{...first,hostWallId:'missing'},...doc.openings.slice(1)]},{...doc,openings:[...doc.openings,first]},{...doc,levels:[...doc.levels,{...doc.levels[0]!,id:'other'}]},{...doc,openings:[{...first,offset:-10},...doc.openings.slice(1)]}]){
   expect((await buildOpeningLocationReferenceSheetV1(d,levelId)).ok).toBe(false);
  }
 });
});
