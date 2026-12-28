import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {canonicalDocumentJson,recoverySha} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {dxfBlob} from './exporters';
import {buildContinuationScheduleSvgsV1} from './continuationDrawingSetScheduleSvgV1';
const hibiki=()=>{const d=parseDocument(readFileSync(new URL('../../evidence/fictional-bakery-foodretail-20261227/food-retail.project.json',import.meta.url),'utf8'));if(!d)throw Error('source missing');return d;};
describe('explicit standalone continuation schedule SVG only',()=>{
 it('actual HIBIKI source all9 native zones,7 native openings and separate derived role, exact rows and source',async()=>{
  const d=hibiki(),before=JSON.stringify(d),raw=await buildContinuationScheduleSvgsV1(d,'level_ground');
  expect(raw.ok).toBe(true);if(!raw.ok)return;
  expect(raw.terminal).toBe('CONTINUATION_SCHEDULE_SVG_REFERENCE_ONLY');expect(raw.drawingAdmission).toBe(false);
  expect(raw.manifest.primaryPlanRendered).toBe(false);expect(raw.manifest.drawingSetComplete).toBe(false);
  expect(raw.manifest.source.documentSHA256).toBe(await recoverySha(canonicalDocumentJson(d)));
  expect(raw.manifest.rows.filter(r=>r.role==='zone-native').map(r=>r.sourceId)).toEqual(d.zones.map(z=>z.id));
  expect(raw.manifest.rows.filter(r=>r.role==='opening-native').map(r=>r.sourceId)).toEqual(d.openings.map(o=>o.id));
  expect(raw.manifest.counts.nativeZones).toBe(9);expect(raw.manifest.counts.nativeOpenings).toBe(7);
  expect(raw.files.map(f=>f.sheetId)).toEqual(raw.manifest.primary.crossreferences.map(f=>f.sheetId));
  expect(new Set(raw.files.map(f=>f.filename)).size).toBe(raw.files.length);
  expect(raw.files.flatMap(f=>f.rowIds)).toEqual(raw.manifest.rows.map(r=>r.rowId));
  for(const f of raw.files){
   expect(f.svg).toContain('width="420mm" height="297mm" viewBox="0 0 1400 990"');
   expect(f.svg).toContain('data-drawing-set-complete="false"');expect(f.svg).toContain('data-primary-plan-rendered="false"');
   expect(f.svg).toContain('尺度 NTS · 続き表のみ');
   expect(f.svg.match(/data-role="continuation-row"/g)).toHaveLength(f.rowIds.length);
   for(const id of f.rowIds)expect(f.svg).toContain('data-row-id="'+id+'"');
   expect(f.svg).not.toMatch(/(?:textLength|lengthAdjust|transform|clip-path)=/);
   expect(f.svg).not.toContain('<image');expect(f.svg).not.toContain('<polygon');
   expect(f.sha256).toBe(await recoverySha(f.svg));expect(f.bytes).toBe(new TextEncoder().encode(f.svg).byteLength);
  }
  expect(JSON.stringify(d)).toBe(before);
  expect(await buildContinuationScheduleSvgsV1(d,'level_ground')).toEqual(raw);
 });
 it('ordinary HIBIKI single-sheet unchanged HOLD; native and ordinary DXF exact before/after',async()=>{
  const d=hibiki(),before=canonicalDocumentJson(d);
  const ordinaryError='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）';
  expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(ordinaryError);
  const a=await dxfBlob(d,{levelId:'level_ground'}).text();
  const result=await buildContinuationScheduleSvgsV1(d,'level_ground');expect(result.ok).toBe(true);
  const b=await dxfBlob(d,{levelId:'level_ground'}).text();expect(b).toBe(a);
  expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(ordinaryError);expect(canonicalDocumentJson(d)).toBe(before);
 });
 it('header overflowing full source names and source changes fail closed without partial files',async()=>{
  const d=hibiki();d.project.name='長'.repeat(180);
  const bad=await buildContinuationScheduleSvgsV1(d,'level_ground');
  expect(bad).toMatchObject({ok:false,drawingSetComplete:false});expect('files'in bad).toBe(false);
  const changed=hibiki(),pending=buildContinuationScheduleSvgsV1(changed,'level_ground');changed.project.name+='変更';const result=await pending;
  expect(result).toMatchObject({ok:false,drawingSetComplete:false});expect('files'in result).toBe(false);
 });
});
