import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {captureCanonicalDocument} from './a3RecoveryCanonicalSource';
import {deriveHibikiLinkedPrimaryFreshEvidenceV3,prepareHibikiLinkedPrimaryReferenceZipV3} from './hibikiLinkedPrimaryReferenceV3';
const d=()=>{const x=parseDocument(readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8'));if(!x)throw Error('source');return x;};
describe('ordinary graph cannot render private complete primary, no archived runtime evidence',()=>{
 it('default off and missing renderer fail closed without archive',async()=>{
  const n=d(),e={originalPrefix:'',correctedPrefix:'',observationJson:''},render=vi.fn(()=>'<svg/>');
  expect(await prepareHibikiLinkedPrimaryReferenceZipV3(n,e)).toMatchObject({ok:false,issue:'private-disabled'});
  expect(await prepareHibikiLinkedPrimaryReferenceZipV3(n,e,true)).toMatchObject({ok:false,issue:'private-renderer-unconfirmed'});
  const q=await prepareHibikiLinkedPrimaryReferenceZipV3(n,e,true,render);expect(q.ok).toBe(false);expect('archive'in q).toBe(false);expect(render).not.toHaveBeenCalled();
 });
 it('fresh observer must report exact actual pre-throw fragment and no primary; wrong/failing evidence and source edits rejected',async()=>{
  const n=d(),before=captureCanonicalDocument(n),observer=vi.fn(()=>({ok:false as const,issue:'probe hold'}));
  expect(await deriveHibikiLinkedPrimaryFreshEvidenceV3(n,observer)).toMatchObject({ok:false,issue:'private-disabled'});expect(observer).not.toHaveBeenCalled();
  expect(await deriveHibikiLinkedPrimaryFreshEvidenceV3(n,observer,true)).toMatchObject({ok:false,issue:'fresh-observer-hold'});
  const fake=vi.fn(()=>({ok:true as const,observation:{commonPrefix:'<svg>'},primaryPlanRendered:false as const,drawingSetComplete:false as const}));expect((await deriveHibikiLinkedPrimaryFreshEvidenceV3(n,fake,true)).ok).toBe(false);
  expect(captureCanonicalDocument(n)).toEqual(before);n.updatedAt='2026-12-28T00:00:00.000Z';expect((await deriveHibikiLinkedPrimaryFreshEvidenceV3(n,fake,true)).ok).toBe(false);expect(fake).toHaveBeenCalledTimes(1);
 });
});
