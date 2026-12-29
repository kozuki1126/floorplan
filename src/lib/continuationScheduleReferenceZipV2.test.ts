import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import JSZip from 'jszip';
import {parseDocument} from './storage';
import {captureCanonicalDocument} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
import {dxfBlob} from './exporters';
import {buildContinuationScheduleTableReferenceV2} from './continuationScheduleTableReferenceV2';
import {prepareContinuationScheduleReferenceZipV1,ORDINARY_CONTINUATION_HOLD_V1} from './continuationScheduleReferenceZipV1';
import {prepareContinuationScheduleReferenceZipV2,CONTINUATION_SCHEDULE_ZIP_PRIVATE_ENABLED_V2,CONTINUATION_SCHEDULE_ZIP_PRIVATE_FLAG_V2,resolveContinuationScheduleZipPrivateBuildV2} from './continuationScheduleReferenceZipV2';
const hibiki=()=>{const d=parseDocument(readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8'));if(!d)throw Error('HIBIKI source unavailable');return d;};
const hash=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
/** Read actual ZIP central directory CRC32 and raw sizes, not JSZip internals. */
function central(archive:Uint8Array){
 const b=Buffer.from(archive),out:Record<string,{crc32:string;bytes:number}>={};
 const end=b.length-22;expect(b.readUInt32LE(end)).toBe(0x06054b50);
 const n=b.readUInt16LE(end+10);let i=b.readUInt32LE(end+16);
 for(let a=0;a<n;a++){expect(b.readUInt32LE(i)).toBe(0x02014b50);const len=b.readUInt16LE(i+28),ext=b.readUInt16LE(i+30),comment=b.readUInt16LE(i+32),name=b.toString('utf8',i+46,i+46+len);expect(Object.hasOwn(out,name)).toBe(false);out[name]={crc32:b.readUInt32LE(i+16).toString(16).padStart(8,'0'),bytes:b.readUInt32LE(i+24)};i+=46+len+ext+comment;}
 expect(i).toBe(end);return out;
}
describe('private full-width continuation-table V2 ZIP; no primary drawing',()=>{
 it('actual HIBIKI all16 source identities and new full-width pages byte exact, all member CRC/hash proofs and deterministic archive',async()=>{
  const d=hibiki(),before=captureCanonicalDocument(d),dx=await dxfBlob(d,{levelId:'level_ground'}).text();
  expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);
  const old=await prepareContinuationScheduleReferenceZipV1(d,'level_ground',true);if(!old.ok)throw Error(old.issue);
  const expected=await buildContinuationScheduleTableReferenceV2(d,'level_ground');if(!expected.ok)throw Error(expected.issue);
  const r=await prepareContinuationScheduleReferenceZipV2(d,'level_ground',true);if(!r.ok)throw Error(r.issue);
  expect(r).toMatchObject({terminal:'CONTINUATION_SCHEDULE_TABLE_ZIP_REFERENCE_ONLY',primaryPlanRendered:false,drawingSetComplete:false,physicalAdmission:false,jisCertification:false,publicExport:false,mimeType:'application/zip',zipCRC32Verified:true});
  expect(r.manifest.primary).toMatchObject({sheetNumber:'A-01',state:'ordinary-single-sheet-hold',reason:ORDINARY_CONTINUATION_HOLD_V1,file:null});
  expect(r.manifest.continuationSourceManifest).toEqual(expected.manifest);expect(r.manifest.counts).toEqual({nativeZones:9,nativeOpenings:7,derivedOpeningReferences:0});
  expect(r.memberNames).toEqual(['README.txt','manifest.json','sheets/A-01-Z01.svg','sheets/A-01-O01.svg']);
  expect(r.memberProofs.map(m=>m.path)).toEqual(r.memberNames);expect(r.archiveSha256).toBe(hash(r.archive));expect(r.archive).not.toEqual(old.archive);
  const reopened=await JSZip.loadAsync(r.archive,{checkCRC32:true}),directory=central(r.archive);
  expect(Object.keys(reopened.files)).toEqual(r.memberNames);expect(Object.keys(directory)).toEqual(r.memberNames);
  expect(reopened.file('A-01.svg')).toBeNull();expect(reopened.file('sheets/A-01.svg')).toBeNull();
  for(const m of r.memberProofs){const data=await reopened.file(m.path)!.async('uint8array');expect(m.sha256).toBe(hash(data));expect(directory[m.path]).toEqual({crc32:m.crc32,bytes:m.bytes});expect(m.bytes).toBe(data.length);}
  expect(JSON.parse(await reopened.file('manifest.json')!.async('string'))).toEqual(r.manifest);
  expect(r.manifest.readme.sha256).toBe(r.memberProofs[0].sha256);expect(await reopened.file('README.txt')!.async('string')).toContain('本図 A-01 は生成していません');
  for(const f of expected.files){expect(await reopened.file('sheets/'+f.filename)!.async('string')).toBe(f.svg);expect(f.svg).toContain('data-drawing-profile="continuation-schedule-table-reference-v2"');}
  expect(r.manifest.continuationFiles.map(f=>f.sha256)).toEqual(['80fc91346e144c59910bedc22899d81f439ed63ab7370cdca17a462444f619c4','5b394b63a3bd18bdd9cb03d39bc80960240eae73007fb1a4b84d0dd7b9759e77']);
  expect(await prepareContinuationScheduleReferenceZipV2(d,'level_ground',true)).toEqual(r);
  expect(await prepareContinuationScheduleReferenceZipV1(d,'level_ground',true)).toEqual(old);expect(await dxfBlob(d,{levelId:'level_ground'}).text()).toBe(dx);
  expect(captureCanonicalDocument(d)).toEqual(before);expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(ORDINARY_CONTINUATION_HOLD_V1);
 },30000);
 it('dense test-only all rows in all pages, source text/values and Japanese display, no truncation',async()=>{
  const d=hibiki();d.zones=d.zones.map((z,i)=>({...z,name:z.name+' 検証用続き表 '+i+' 品名・数量・備考'.repeat(42)}));
  const r=await prepareContinuationScheduleReferenceZipV2(d,'level_ground',true);if(!r.ok)throw Error(r.issue);
  expect(r.manifest.continuationPageCount).toBeGreaterThan(2);
  expect(r.manifest.continuationSourceManifest.rows.filter(x=>x.role==='zone-native').map(x=>x.sourceId)).toEqual(d.zones.map(x=>x.id));
  expect(r.manifest.continuationSourceManifest.rows.filter(x=>x.role==='zone-native').map(x=>x.source.name)).toEqual(d.zones.map(x=>x.name));
  expect(r.manifest.continuationFiles.flatMap(f=>f.rowIds)).toEqual(r.manifest.continuationSourceManifest.rows.map(x=>x.rowId));
  for(const row of r.manifest.continuationSourceManifest.rows)for(const c of row.displayCells)expect(c.lines.join('')).toBe(c.value);
  expect(r.manifest.primary.file).toBeNull();expect(r.memberProofs).toHaveLength(r.manifest.continuationPageCount+2);
 },30000);
 it('flag off by default and all seven conflicts, ordinary fitting source and stale/unsupported source fail closed',async()=>{
  expect(CONTINUATION_SCHEDULE_ZIP_PRIVATE_ENABLED_V2).toBe(false);expect(resolveContinuationScheduleZipPrivateBuildV2({})).toBe(false);expect(resolveContinuationScheduleZipPrivateBuildV2({[CONTINUATION_SCHEDULE_ZIP_PRIVATE_FLAG_V2]:'true'})).toBe(false);
  expect(resolveContinuationScheduleZipPrivateBuildV2({[CONTINUATION_SCHEDULE_ZIP_PRIVATE_FLAG_V2]:'1'})).toBe(true);
  for(const k of ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE'])expect(()=>resolveContinuationScheduleZipPrivateBuildV2({[CONTINUATION_SCHEDULE_ZIP_PRIVATE_FLAG_V2]:'1',[k]:'1'})).toThrow('cannot be combined');
  expect(await prepareContinuationScheduleReferenceZipV2(hibiki(),'level_ground')).toMatchObject({ok:false,issue:'private-disabled'});
  const a=parseDocument(readFileSync('assets/samples/fictional-projects/atelier-facility.floorplan.json','utf8'));if(!a)throw Error('source');
  const ordinary=await prepareContinuationScheduleReferenceZipV2(a,'level_ground',true);expect(ordinary).toMatchObject({ok:false,issue:'ordinary-single-sheet-not-held'});expect('archive'in ordinary).toBe(false);
  const oversized=hibiki();oversized.project.name='長'.repeat(180);const no=await prepareContinuationScheduleReferenceZipV2(oversized,'level_ground',true);expect(no.ok).toBe(false);expect('archive'in no).toBe(false);
  const changed=hibiki(),pending=prepareContinuationScheduleReferenceZipV2(changed,'level_ground',true);changed.project.name+='変更';const stale=await pending;expect(stale).toMatchObject({ok:false,issue:'stale-native-source'});expect('archive'in stale).toBe(false);
 },30000);
});
