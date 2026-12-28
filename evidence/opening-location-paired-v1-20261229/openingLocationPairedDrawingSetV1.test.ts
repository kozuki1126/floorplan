import {describe,it,expect} from 'vitest';
import ceilingRaw from '../../assets/samples/fictional-projects/localmart-ceil1.floorplan.json?raw';
import ordinaryRaw from '../../assets/samples/fictional-projects/localmart-original.floorplan.json?raw';
import {parseDocument} from './storage';
import {observePlanOpeningSchedule,buildPlanSvg} from './planSvg';
import {recoverySha} from './a3RecoveryCanonicalSource';
import {buildOpeningLocationPairedDrawingSetV1} from './openingLocationPairedDrawingSetV1';

const levelId='level_ground';
const options={levelId,drawingScaleMode:'jis' as const,respectLayerVisibility:false};
const noFiles=(r:Awaited<ReturnType<typeof buildOpeningLocationPairedDrawingSetV1>>)=>{
 expect(r.ok).toBe(false);expect(r.pairComplete).toBe(false);expect(r.drawingSetComplete).toBe(false);
 expect(Object.hasOwn(r,'primarySvg')).toBe(false);expect(Object.hasOwn(r,'detailSvg')).toBe(false);expect(Object.hasOwn(r,'manifest')).toBe(false);
};
function group(svg:string,prefix:string){
 const lines=svg.split('\n'),start=lines.findIndex(x=>x.startsWith(prefix));expect(start).toBeGreaterThanOrEqual(0);let depth=0;
 for(let i=start;i<lines.length;i++){for(const m of lines[i]!.matchAll(/<g(?:\s[^>]*|)>|<\/g>/g))depth+=m[0]==='</g>'?-1:1;if(depth===0)return lines.slice(start,i+1).join('\n');}
 throw Error('group missing');
}
const marks=['D01','D02','W01','W02','D03'];
describe('sealed explicit opening location reference pair only',()=>{
 it('returns both exact source sheets with same five authored MARK identities, physical groups, ordinary source, and visible cross-links',async()=>{
  const doc=parseDocument(ceilingRaw)!;const before=JSON.stringify(doc);
  const ordinary=observePlanOpeningSchedule(doc,options),legacy=ordinary.svg;
  const pair=await buildOpeningLocationPairedDrawingSetV1(doc,levelId);expect(pair.ok).toBe(true);if(!pair.ok)throw Error(pair.issue);
  expect(pair.pairComplete).toBe(true);expect(pair.drawingSetComplete).toBe(false);expect(pair.physicalAdmission).toBe(false);
  expect(pair.manifest.openings.map(o=>o.mark)).toEqual(marks);
  expect(pair.manifest.openings.map(o=>o.openingId)).toEqual(doc.openings.map(o=>o.id));
  expect(pair.manifest.files.map(f=>f.name)).toEqual(['FP-01.svg','FP-01-O01.svg']);
  expect(pair.primarySvg).toContain('図名 平面図 建具位置 FP-01-O01');
  expect(pair.detailSvg).toContain('本図 FP-01 と併用（施工・申請用途不可）');
  expect(pair.primarySvg).not.toContain('id="opening-tags"');expect(pair.primarySvg).not.toContain('id="opening-tag-leaders"');
  expect(pair.detailSvg.match(/data-role="opening-tag" data-opening-tag="([^"]+)"/g)).toHaveLength(5);
  expect(pair.detailSvg).not.toContain('id="fixtures"');
  expect(pair.primarySvg).toContain('id="fixtures"');expect(pair.primarySvg).toContain('id="ceilings"');
  for(const prefix of ['<g id="fixtures"','<g id="ceilings"','<g id="walls"','<g id="openings"','<g id="zone-schedule"','<g data-role="overall-dimensions"','<g data-role="scale-bar"','<g id="opening-schedule"','<g id="ceiling-schedule"'])expect(group(pair.primarySvg,prefix)).toBe(group(legacy,prefix));
  for(const [i,svg]of [pair.primarySvg,pair.detailSvg].entries()){
   expect(pair.manifest.files[i]!.sha256).toBe(await recoverySha(svg));
   expect(pair.manifest.files[i]!.bytes).toBe(new TextEncoder().encode(svg).length);
  }
  expect(pair.manifest.primaryExactInverse).toBe(true);expect(pair.manifest.detailExactInverse).toBe(true);
  expect(pair.manifest.ordinaryPrimarySHA256).toBe(await recoverySha(legacy));
  expect(JSON.stringify(doc)).toBe(before);expect(buildPlanSvg(doc,options)).toBe(legacy);
  const repeat=await buildOpeningLocationPairedDrawingSetV1(doc,levelId);expect(repeat).toEqual(pair);
 });
 it('does not create a pair for ordinary non-ceiling native, and ordinary raw remains exact',async()=>{
  const doc=parseDocument(ordinaryRaw)!;const before=JSON.stringify(doc),svg=buildPlanSvg(doc,options);
  noFiles(await buildOpeningLocationPairedDrawingSetV1(doc,levelId));expect(JSON.stringify(doc)).toBe(before);expect(buildPlanSvg(doc,options)).toBe(svg);
 });
 it('rejects malformed opening authority, unproven passage, missing five-mark scope, or width-unsafe title without partial SVG',async()=>{
  const doc=parseDocument(ceilingRaw)!;const first=doc.openings[0]!;
  for(const d of [
   {...doc,openings:[{...first,hostWallId:'missing'},...doc.openings.slice(1)]},
   {...doc,openings:[first,first,...doc.openings.slice(2)]},
   {...doc,openings:[{...first,offset:-10},...doc.openings.slice(1)]},
   {...doc,openings:[{...first,kind:'passage' as const},...doc.openings.slice(1)]},
   {...doc,openings:doc.openings.slice(1)},
   {...doc,project:{...doc.project,name:'幅が確保できない非常に長い計画名'.repeat(7)}},
  ]){const snapshot=JSON.stringify(d);noFiles(await buildOpeningLocationPairedDrawingSetV1(d,levelId));expect(JSON.stringify(d)).toBe(snapshot);}
 });
 it('rejects changed source while awaiting hash; neither file nor manifest escapes',async()=>{
  const doc=parseDocument(ceilingRaw)!;const p=buildOpeningLocationPairedDrawingSetV1(doc,levelId);
  doc.updatedAt='2026-12-29T00:00:00.000Z';
  const r=await p;noFiles(r);if(!r.ok)expect(r.issue).toContain('source-changed');
 });
});
