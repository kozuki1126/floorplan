import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {ORDINARY_CONTINUATION_HOLD_V1} from './continuationScheduleReferenceZipV1';
import {buildHibikiRow7InternalReferenceV2,HIBIKI_ROW7_INTERNAL_REFERENCE_V2 as g} from './hibikiRow7InternalReferenceV2';
const P='/tmp/hibiki-linked-primary-v3-1352-actual';
function input(){const d=parseDocument(readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8'));if(!d)throw Error('source');return {d,svg:readFileSync(P+'/sheets/FP-01.svg','utf8'),manifest:readFileSync(P+'/manifest.json','utf8')};}
describe('HIBIKI row7 compact internal mark exact reference-only local correction',()=>{
 it('exact linked FP-01, removes only old row7 leader/card and adds internal mark; source/ordinary negative unchanged',async()=>{
  const {d,svg,manifest}=input(),before=captureCanonicalDocument(d);
  expect(await recoverySha(svg)).toBe(g.primarySHA);expect(await recoverySha(manifest)).toBe(g.manifestSHA);
  expect(()=>buildPlanSvg(d,{levelId:g.levelId})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);
  const q=await buildHibikiRow7InternalReferenceV2(d,svg,manifest,true);if(!q.ok)throw Error(q.issue);
  expect(q.terminal).toBe('HIBIKI_ROW7_INTERNAL_REFERENCE_V2_CANDIDATE_ONLY');expect(q.svg).toContain('data-label-mode="reference-internal"');expect(q.svg).toContain('data-source-zone-id="'+g.sourceId+'"');expect(q.svg).toContain('data-source-name="'+g.sourceName+'"');expect(q.svg).toContain('data-linked-sheet="FP-01-Z01"');expect(q.svg).not.toContain('data-zone-leader="7"');
  expect(g.markerBox).toEqual([315.5,633,345.5,653]);expect(g.markerTextCenter).toEqual([330.5,643]);expect(g.markerFontSize).toBe(14);expect(g.minGlyphMargin).toBe(3);expect(g.minNewGlyphDesignTarget).toBe(3.5);
  expect(q.svg).toContain('x="315.5" y="633" width="30" height="20" rx="10"');
  expect(q.svg).toContain('x="330.5" y="643" text-anchor="middle" dominant-baseline="central" font-size="14"');
  expect(g.fixedMasks).toEqual([[187,740,415,773],[296,648,306,744],[310,632,351,654]]);
  expect(q.svg.match(/data-zone-label="/g)).toHaveLength(9);expect(q.unoccluded.match(/data-zone-label="/g)).toHaveLength(8);expect(q.svg.endsWith('</svg>')).toBe(true);
  expect(q.sha).toBe(await recoverySha(q.svg));expect(q.unoccludedSHA).toBe(await recoverySha(q.unoccluded));expect(q.manifest.oldOtherLabelsRawPreserved).toBe(true);
  expect(q.primaryReplacementAdmitted||q.publicExport||q.jisCertification||q.physicalAdmission||q.drawingSetComplete).toBe(false);
  expect(captureCanonicalDocument(d)).toEqual(before);expect(()=>buildPlanSvg(d,{levelId:g.levelId})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);expect(await buildHibikiRow7InternalReferenceV2(d,svg,manifest,true)).toEqual(q);
 });
 it('default off, wrong source or linked manifest or stale input fail closed, no partial SVG',async()=>{
  const {d,svg,manifest}=input();
  expect(await buildHibikiRow7InternalReferenceV2(d,svg,manifest)).toMatchObject({ok:false,issue:'private-disabled'});
  for(const [s,m]of [[svg+'\n',manifest],[svg,manifest+'\n']]){const q=await buildHibikiRow7InternalReferenceV2(d,s,m,true);expect(q.ok).toBe(false);expect('svg'in q).toBe(false);}
  const pending=buildHibikiRow7InternalReferenceV2(d,svg,manifest,true);d.zones[6].width=3;const q=await pending;expect(q.ok).toBe(false);expect('svg'in q).toBe(false);
 });
});
