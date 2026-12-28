import {describe,it,expect} from 'vitest';
import ceilingRaw from '../../assets/samples/fictional-projects/localmart-ceil1.floorplan.json?raw';
import ordinaryRaw from '../../assets/samples/fictional-projects/localmart-original.floorplan.json?raw';
import {parseDocument} from './storage';
import {buildPlanSvg} from './planSvg';
import {recoverySha} from './a3RecoveryCanonicalSource';
import {buildOpeningLocationPairedDrawingSetV1} from './openingLocationPairedDrawingSetV1';
import {buildOpeningLocationPairedDrawingSetV2} from './openingLocationPairedDrawingSetV2';
const levelId='level_ground';
const options={levelId,drawingScaleMode:'jis' as const,respectLayerVisibility:false};
const noFiles=(r:Awaited<ReturnType<typeof buildOpeningLocationPairedDrawingSetV2>>)=>{
 expect(r.ok).toBe(false);expect(r.pairComplete).toBe(false);expect(r.drawingSetComplete).toBe(false);
 for(const k of ['primarySvg','detailSvg','manifest'])expect(Object.hasOwn(r,k)).toBe(false);
};
function group(svg:string,prefix:string){
 const lines=svg.split('\n'),start=lines.findIndex(x=>x.startsWith(prefix));expect(start).toBeGreaterThanOrEqual(0);let depth=0;
 for(let i=start;i<lines.length;i++){for(const m of lines[i]!.matchAll(/<g(?:\s[^>]*|)>|<\/g>/g))depth+=m[0]==='</g>'?-1:1;if(depth===0)return lines.slice(start,i+1).join('\n');}
 throw Error('group missing');
}
describe('paired opening drawing V2 focused detail panel only',()=>{
 it('keeps primary byte-exact, removes redundant detail panel only after exact primary proof, preserves five physical MARKs and all native rows',async()=>{
  const doc=parseDocument(ceilingRaw)!;const before=JSON.stringify(doc),legacy=buildPlanSvg(doc,options);
  const v1=await buildOpeningLocationPairedDrawingSetV1(doc,levelId);if(!v1.ok)throw Error(v1.issue);
  const v2=await buildOpeningLocationPairedDrawingSetV2(doc,levelId);expect(v2.ok).toBe(true);if(!v2.ok)throw Error(v2.issue);
  expect(v2.primarySvg).toBe(v1.primarySvg);expect(v2.manifest.files[0]).toEqual(v1.manifest.files[0]);
  expect(v2.detailSvg).not.toContain('id="zone-schedule"');expect(v2.detailSvg).not.toContain('data-print-zone-swatch="footer"');expect(v2.primarySvg).toContain('id="zone-schedule"');
  expect(v2.manifest.detailPanel.legacyDetailZoneRows).toBe(doc.zones.length);expect(v2.manifest.detailPanel.legacyDetailCeilingRows).toBe(doc.ceilings.length);
  expect(v2.manifest.detailPanel.rows.map(r=>r.mark)).toEqual(['D01','D02','W01','W02','D03']);
  expect(v2.manifest.detailPanel.rows.map(r=>r.openingId)).toEqual(doc.openings.map(o=>o.id));
  expect(v2.detailSvg.match(/data-opening-detail-row="/g)).toHaveLength(5);
  expect(v2.detailSvg).toContain('扉・片引き');expect(v2.detailSvg).toContain('扉・引違い');expect(v2.detailSvg).toContain('窓・固定');expect(v2.detailSvg).toContain('壁始点→中心');expect(v2.detailSvg).toContain('下端SL');
  expect(v2.detailSvg).toContain('ゾーン・什器・天井・凡例は主図 FP-01');
  expect(v2.detailSvg).toContain('本図 FP-01 と併用（施工・申請用途不可）');
  for(const p of ['<g id="walls"','<g id="openings"','<g id="opening-tags"','<g id="opening-tag-leaders"','<g data-role="overall-dimensions"','<g data-role="scale-bar"'])expect(group(v2.detailSvg,p)).toBe(group(v1.detailSvg,p));
  expect(v2.manifest.detailPanel.rows.every(r=>r.widths[0]!<=370&&r.widths.slice(1).every(w=>w<=420))).toBe(true);
  expect(v2.manifest.detailPanel.minimumFontPx).toBe(14);expect(v2.manifest.detailPanel.bodyFontPx).toBe(16);
  expect(v2.manifest.detailPanelExactInverse).toBe(true);expect(v2.manifest.primaryByteExactV1).toBe(true);
  expect(v2.manifest.files[1]!.sha256).toBe(await recoverySha(v2.detailSvg));
  expect(v2.manifest.previousPairedDetailSHA256).toBe(v1.manifest.files[1]!.sha256);
  expect(v2.pairComplete).toBe(true);expect(v2.drawingSetComplete).toBe(false);expect(v2.physicalAdmission).toBe(false);
  expect(JSON.stringify(doc)).toBe(before);expect(buildPlanSvg(doc,options)).toBe(legacy);
 });
 it('fails closed for source wall text exceeding full panel lane, without truncation or partial primary',async()=>{
  const doc=parseDocument(ceilingRaw)!;const first=doc.openings[0]!;
  const d={...doc,walls:doc.walls.map(w=>w.id===first.hostWallId?{...w,name:'非常に長いホスト壁の設計名称'.repeat(12)}:w)};
  const before=JSON.stringify(d),v1=await buildOpeningLocationPairedDrawingSetV1(d,levelId);expect(v1.ok).toBe(true);
  const r=await buildOpeningLocationPairedDrawingSetV2(d,levelId);noFiles(r);if(!r.ok)expect(r.issue).toBe('detail-panel-source-text-width-hold');expect(JSON.stringify(d)).toBe(before);
 });
 it('rejects ordinary no-pair and stale source while awaiting, neither sheet/manifest escapes',async()=>{
  const ordinary=parseDocument(ordinaryRaw)!;noFiles(await buildOpeningLocationPairedDrawingSetV2(ordinary,levelId));
  const doc=parseDocument(ceilingRaw)!;const p=buildOpeningLocationPairedDrawingSetV2(doc,levelId);doc.updatedAt='2026-12-29T00:00:00.000Z';
  noFiles(await p);
 });
});
