import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import JSZip from 'jszip';
import {parseDocument} from './storage';
import {captureCanonicalDocument} from './a3RecoveryCanonicalSource';
import {prepareYoruHierarchyReferenceZipV1,YORU_HIERARCHY_MEMBER_NAMES_V1,YORU_HIERARCHY_REFERENCE_PIN_V1} from './yoruHierarchyReferenceZipV1';
const raw=readFileSync('assets/samples/fictional-projects/yoru-original.floorplan.json','utf8');
const native=()=>{const d=parseDocument(raw);if(!d)throw Error('native source hold');return d};
describe('YORU private source reference package only',()=>{
 it('default off and changed source fail closed',async()=>{
  expect(await prepareYoruHierarchyReferenceZipV1(native(),'level_ground',false)).toMatchObject({ok:false,issue:'private-disabled',nativePdfProduced:false});
  const d=native();d.fixtures[0]!.x+=.001;
  expect(await prepareYoruHierarchyReferenceZipV1(d,'level_ground',true)).toMatchObject({ok:false,issue:'source-canonical-hold'});
 });
 it('exact authentic fixture generates deterministic four-member ZIP and preserves source',async()=>{
  const d=native(),before=captureCanonicalDocument(d);
  const a=await prepareYoruHierarchyReferenceZipV1(d,'level_ground',true),b=await prepareYoruHierarchyReferenceZipV1(d,'level_ground',true);
  expect(a.ok,a.ok?'':a.issue).toBe(true);expect(b.ok).toBe(true);if(!a.ok||!b.ok)throw Error('source reference hold');
  expect(a.archive).toEqual(b.archive);expect(a.archiveSha256).toBe(b.archiveSha256);
  expect(a.memberNames).toEqual(YORU_HIERARCHY_MEMBER_NAMES_V1);expect(a.memberProofs).toHaveLength(4);expect(a.zipCRC32Verified).toBe(true);
  const z=await JSZip.loadAsync(a.archive,{checkCRC32:true});expect(Object.keys(z.files)).toEqual(YORU_HIERARCHY_MEMBER_NAMES_V1);
  expect(a.manifest.reference.svgSHA256).toBe(YORU_HIERARCHY_REFERENCE_PIN_V1);expect(a.manifest.referenceManifest.inheritedMissingZone5Mark).toBe(true);
  expect(a.nativePdfProduced).toBe(false);expect(a.publicExport).toBe(false);expect(captureCanonicalDocument(d)).toEqual(before);
 },30000);
});
