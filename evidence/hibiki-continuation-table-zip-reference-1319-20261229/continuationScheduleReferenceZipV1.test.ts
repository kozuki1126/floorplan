import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import JSZip from 'jszip';
import {parseDocument} from './storage';
import {captureCanonicalDocument} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {dxfBlob} from './exporters';
import {buildContinuationScheduleSvgsV1} from './continuationDrawingSetScheduleSvgV1';
import {prepareContinuationScheduleReferenceZipV1,ORDINARY_CONTINUATION_HOLD_V1,CONTINUATION_SCHEDULE_ZIP_PRIVATE_ENABLED_V1,CONTINUATION_SCHEDULE_ZIP_PRIVATE_FLAG_V1,resolveContinuationScheduleZipPrivateBuildV1} from './continuationScheduleReferenceZipV1';
const hibiki=()=>{const d=parseDocument(readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8'));if(!d)throw Error('HIBIKI source unavailable');return d;};
describe('explicit private all-page continuation-tables ZIP, primary drawing remains HOLD',()=>{
 it('all actual HIBIKI native9 zones/7 openings and page SVG/manifest exact, deterministic ZIP, ordinary primary HOLD and DXF unchanged',async()=>{
  const d=hibiki(),before=captureCanonicalDocument(d);
  expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);
  const dxfa=await dxfBlob(d,{levelId:'level_ground'}).text();
  const expected=await buildContinuationScheduleSvgsV1(d,'level_ground');if(!expected.ok)throw Error(expected.issue);
  const r=await prepareContinuationScheduleReferenceZipV1(d,'level_ground',true);if(!r.ok)throw Error(r.issue);
  expect(r).toMatchObject({terminal:'CONTINUATION_SCHEDULE_ZIP_REFERENCE_ONLY',primaryPlanRendered:false,drawingSetComplete:false,physicalAdmission:false,jisCertification:false,publicExport:false,mimeType:'application/zip'});
  expect(r.memberNames).toEqual(['README.txt','manifest.json','sheets/A-01-Z01.svg','sheets/A-01-O01.svg']);
  expect(r.manifest).toMatchObject({primary:{sheetNumber:'A-01',state:'ordinary-single-sheet-hold',reason:ORDINARY_CONTINUATION_HOLD_V1,file:null},continuationPageCount:2,counts:{nativeZones:9,nativeOpenings:7,derivedOpeningReferences:0},packageContentsComplete:true,primaryPlanRendered:false,drawingSetComplete:false});
  expect(r.manifest.continuationSourceManifest).toEqual(expected.manifest);
  const zip=await JSZip.loadAsync(r.archive,{checkCRC32:true});expect(Object.keys(zip.files)).toEqual(r.memberNames);
  expect(JSON.parse(await zip.file('manifest.json')!.async('string'))).toEqual(r.manifest);
  expect(await zip.file('README.txt')!.async('string')).toContain('本図 A-01 は生成していません');
  for(const f of expected.files){expect(await zip.file('sheets/'+f.filename)!.async('string')).toBe(f.svg);}
  expect(zip.file('A-01.svg')).toBeNull();expect(zip.file('sheets/A-01.svg')).toBeNull();
  expect(r.manifest.continuationSourceManifest.rows.filter(x=>x.role==='zone-native').map(x=>x.sourceId)).toEqual(d.zones.map(x=>x.id));
  expect(r.manifest.continuationSourceManifest.rows.filter(x=>x.role==='opening-native').map(x=>x.sourceId)).toEqual(d.openings.map(x=>x.id));
  expect(r.manifest.continuationFiles.every(f=>f.scale==='NTS')).toBe(true);
  const again=await prepareContinuationScheduleReferenceZipV1(d,'level_ground',true);expect(again).toEqual(r);
  expect(await dxfBlob(d,{levelId:'level_ground'}).text()).toBe(dxfa);
  expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);expect(captureCanonicalDocument(d)).toEqual(before);
 },30000);
 it('dense test-only multi-page continuation is all rows, ordered and untruncated; primary remains ungenerated',async()=>{
  const d=hibiki();d.zones=d.zones.map((z,i)=>({...z,name:z.name+' 検証用続き表 '+i+' 品名・数量・備考'.repeat(42)}));
  const r=await prepareContinuationScheduleReferenceZipV1(d,'level_ground',true);if(!r.ok)throw Error(r.issue);
  expect(r.manifest.continuationPageCount).toBeGreaterThan(2);
  expect(r.manifest.counts.nativeZones).toBe(9);
  const rows=r.manifest.continuationSourceManifest.rows;
  expect(rows.filter(x=>x.role==='zone-native').map(x=>x.sourceId)).toEqual(d.zones.map(x=>x.id));
  expect(r.manifest.continuationFiles.flatMap(f=>f.rowIds)).toEqual(rows.map(x=>x.rowId));
  for(const row of rows)expect(row.lines.map(l=>l.join(''))).toEqual(row.sourceText);
  expect(r.manifest.drawingSetComplete).toBe(false);expect(r.manifest.primary.file).toBeNull();
 },30000);
 it('default-off/conflicting pilots, ordinary fitting source, unsupported source and asynchronous mutation never emit partial package',async()=>{
  expect(CONTINUATION_SCHEDULE_ZIP_PRIVATE_ENABLED_V1).toBe(false);
  expect(resolveContinuationScheduleZipPrivateBuildV1({})).toBe(false);expect(resolveContinuationScheduleZipPrivateBuildV1({[CONTINUATION_SCHEDULE_ZIP_PRIVATE_FLAG_V1]:'1'})).toBe(true);
  expect(()=>resolveContinuationScheduleZipPrivateBuildV1({[CONTINUATION_SCHEDULE_ZIP_PRIVATE_FLAG_V1]:'1',VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE:'1'})).toThrow('cannot be combined');
  expect(await prepareContinuationScheduleReferenceZipV1(hibiki(),'level_ground')).toMatchObject({ok:false,issue:'private-disabled'});
  const a=parseDocument(readFileSync('assets/samples/fictional-projects/atelier-facility.floorplan.json','utf8'));if(!a)throw Error('source');
  const ordinary=await prepareContinuationScheduleReferenceZipV1(a,'level_ground',true);expect(ordinary).toMatchObject({ok:false,issue:'ordinary-single-sheet-not-held'});expect(Object.hasOwn(ordinary,'archive')).toBe(false);
  const oversized=hibiki();oversized.project.name='長'.repeat(180);
  const no=await prepareContinuationScheduleReferenceZipV1(oversized,'level_ground',true);expect(no.ok).toBe(false);expect(Object.hasOwn(no,'archive')).toBe(false);
  const changed=hibiki(),pending=prepareContinuationScheduleReferenceZipV1(changed,'level_ground',true);changed.project.name+='変更';
  const stale=await pending;expect(stale).toMatchObject({ok:false,issue:'stale-native-source'});expect(Object.hasOwn(stale,'archive')).toBe(false);
 },30000);
});
