import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {prepareHibikiV4NativeContinuationPdfPackageV1,HIBIKI_V4_NATIVE_CONTINUATION_PDF_PACKAGE_V1_PINS as g,HIBIKI_V4_NATIVE_CONTINUATION_MEMBER_PINS_V1 as members} from './hibikiV4NativeContinuationPdfPackageV1';
describe('native continuation package distinct from historical V4',()=>{
 it('default disabled/unconfirmed renderer/font hold without archive',async()=>{
  const d=parseDocument(readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8'));if(!d)throw Error('source');
  const e={originalPrefix:'',correctedPrefix:'',observationJson:''},render=vi.fn(()=>'<svg/>');
  expect(await prepareHibikiV4NativeContinuationPdfPackageV1(d,e,new ArrayBuffer(0))).toMatchObject({ok:false,issue:'private-disabled'});
  expect(await prepareHibikiV4NativeContinuationPdfPackageV1(d,e,new ArrayBuffer(0),true)).toMatchObject({ok:false,issue:'private-renderer-unconfirmed'});
  const q=await prepareHibikiV4NativeContinuationPdfPackageV1(d,e,new ArrayBuffer(0),true,render);expect(q).toMatchObject({ok:false,issue:'font-integrity-hold'});expect('archive'in q).toBe(false);expect(render).not.toHaveBeenCalled();
  expect(g.archiveBytes).toBe(346090);expect(members).toHaveLength(8);expect(members.filter(x=>x[0].endsWith('.pdf'))).toHaveLength(2);expect(members.some(x=>x[0]==='FONT-LICENSE.txt')).toBe(true);
 });
});
