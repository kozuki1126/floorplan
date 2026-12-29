import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import JSZip from 'jszip';
import {parseDocument} from './storage';
import {captureCanonicalDocument} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {dxfBlob} from './exporters';
import {buildContinuationScheduleTableReferenceV2} from './continuationScheduleTableReferenceV2';
import {ORDINARY_CONTINUATION_HOLD_V1} from './continuationScheduleReferenceZipV1';
import {prepareHibikiLinkedPrimaryReferenceZipV3} from './hibikiLinkedPrimaryReferenceV3';
const obs='/tmp/dense-primary-observer-v1-1350-actual',mark='/tmp/hibiki-zone6-boundary-mark-v1-direct-1352-actual';
const evidence=()=>({originalPrefix:readFileSync(obs+'/primary-common-prefix.fragment.txt','utf8'),correctedPrefix:readFileSync(mark+'/b.fragment.txt','utf8'),observationJson:readFileSync(obs+'/observation.json','utf8')});
const native=()=>{const d=parseDocument(readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8'));if(!d)throw Error('source');return d;};
const hash=(b:Uint8Array|string)=>createHash('sha256').update(b).digest('hex');
describe('isolated HIBIKI primary+linked full-width continuation reference package V3',()=>{
 it('fresh renderer complete FP-01, exact original geometry/marker prefix, actual 9+7 linked rows, ordinary HOLD unchanged',async()=>{
  const d=native(),e=evidence(),before=captureCanonicalDocument(d),dx=await dxfBlob(d,{levelId:'level_ground'}).text();
  expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);
  const p=await prepareHibikiLinkedPrimaryReferenceZipV3(d,e,true);if(!p.ok)throw Error(p.issue);
  expect(p).toMatchObject({terminal:'HIBIKI_LINKED_PRIMARY_REFERENCE_ZIP_V3_ONLY',referencePageSetComplete:true,primaryReferenceRendered:true,drawingSetComplete:false,publicExport:false,jisCertification:false,physicalAdmission:false});
  expect(p.primarySvg.startsWith(e.correctedPrefix+'\n')).toBe(true);expect(p.primarySvg.endsWith('</svg>')).toBe(true);
  for(const role of ['linked-continuation-sheet-index','phase-legend','title-block','frontage-dimension','depth-dimension','scale-bar'])expect(p.primarySvg).toContain('data-role="'+role+'"');
  expect(p.primarySvg).toContain('data-drawing-number="FP-01"');expect(p.primarySvg).toContain('data-scale-label="1:100"');expect(p.primarySvg).toContain('施工・申請用途不可');
  expect(p.primarySvg).toContain('FP-01-Z01');expect(p.primarySvg).toContain('FP-01-O01');expect(p.primarySvg).not.toContain('data-opening-schedule-row=');
  expect(p.primarySvg.match(/data-zone-label="/g)).toHaveLength(9);expect(p.primarySvg.match(/data-opening-tag="/g)).toHaveLength(7);
  expect(p.manifest.primary).toMatchObject({sheetNumber:'FP-01',scale:'1:100',physicalMillimetersPerMeter:10,sha256:hash(p.primarySvg)});expect(p.manifest.ordinaryPrimaryHold).toBe(ORDINARY_CONTINUATION_HOLD_V1);
  expect(p.continuationSvgs.map(f=>f.filename)).toEqual(['FP-01-Z01.svg','FP-01-O01.svg']);expect(p.manifest.continuation.map(f=>f.sheetNumber)).toEqual(['FP-01-Z01','FP-01-O01']);
  const [z,o]=p.manifest.continuation;expect(z.rows.map(r=>r.mark)).toEqual(['1','2','3','4','5','6','7','8','9']);expect(o.rows.map(r=>r.mark)).toEqual(['D01','D02','W01','W02','D03','P01','P02']);
  const v2=await buildContinuationScheduleTableReferenceV2(d,'level_ground');if(!v2.ok)throw Error(v2.issue);
  expect(p.manifest.continuation.flatMap(f=>f.rows.map(r=>({rowId:r.rowId,sourceId:r.sourceId,source:r.source,sourceText:r.sourceText})))).toEqual(v2.manifest.rows.map(r=>({rowId:r.rowId,sourceId:r.sourceId,source:r.source,sourceText:r.sourceText})));
  for(const [i,f]of p.continuationSvgs.entries()){expect(f.svg).toContain('data-primary-drawing-number="FP-01"');expect(f.svg).toContain('data-scale-label="NTS"');expect(f.svg).not.toContain('A-01');expect(f.svg.match(/data-primary-mark="/g)).toHaveLength(i===0?9:7);}
  expect(captureCanonicalDocument(d)).toEqual(before);expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);expect(await dxfBlob(d,{levelId:'level_ground'}).text()).toBe(dx);
 },30000);
 it('deterministic ZIP all 3 pages and 5 member CRC/hash proof, no fake A-01 primary',async()=>{
  const d=native(),e=evidence(),p=await prepareHibikiLinkedPrimaryReferenceZipV3(d,e,true);if(!p.ok)throw Error(p.issue);
  const expected=['README.txt','manifest.json','sheets/FP-01.svg','sheets/FP-01-Z01.svg','sheets/FP-01-O01.svg'];
  const z=await JSZip.loadAsync(p.archive,{checkCRC32:true});expect(Object.keys(z.files)).toEqual(expected);expect(p.memberProofs.map(m=>m.path)).toEqual(expected);expect(hash(p.archive)).toBe(p.archiveSha256);
  for(const m of p.memberProofs){const raw=await z.file(m.path)!.async('uint8array');expect(m.bytes).toBe(raw.length);expect(m.sha256).toBe(hash(raw));expect(m.crc32).toMatch(/^[a-f0-9]{8}$/);}
  expect(await z.file('sheets/FP-01.svg')!.async('string')).toBe(p.primarySvg);expect(JSON.parse(await z.file('manifest.json')!.async('string'))).toEqual(p.manifest);
  expect(z.file('sheets/A-01.svg')).toBeNull();expect((await prepareHibikiLinkedPrimaryReferenceZipV3(d,e,true))).toEqual(p);
 },30000);
 it('default disabled, altered evidence/source, stale source, nonmatching layout never produce partial package',async()=>{
  const d=native(),e=evidence();expect(await prepareHibikiLinkedPrimaryReferenceZipV3(d,e)).toMatchObject({ok:false,issue:'private-disabled'});
  for(const bad of [{...e,originalPrefix:e.originalPrefix+'\n'},{...e,correctedPrefix:e.correctedPrefix+'\n'},{...e,observationJson:e.observationJson+'\n'}]){const q=await prepareHibikiLinkedPrimaryReferenceZipV3(d,bad,true);expect(q.ok).toBe(false);expect('archive'in q).toBe(false);}
  const pending=prepareHibikiLinkedPrimaryReferenceZipV3(d,e,true);d.project.name+='変更';const q=await pending;expect(q.ok).toBe(false);expect('archive'in q).toBe(false);
  const changed=native();changed.updatedAt='2026-12-28T00:00:00.000Z';expect((await prepareHibikiLinkedPrimaryReferenceZipV3(changed,e,true)).ok).toBe(false);
 },30000);
});
