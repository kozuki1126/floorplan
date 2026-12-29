import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {prepareHibikiFullNativePdfPackageV2,HIBIKI_FULL_NATIVE_PDF_PACKAGE_V2_PINS as g,HIBIKI_FULL_NATIVE_PDF_MEMBER_PINS_V2 as members} from './hibikiFullNativePdfPackageV2';
describe('native continuation package distinct from historical V4',()=>{
 it('default disabled/unconfirmed renderer/font hold without archive',async()=>{
  const d=parseDocument(readFileSync('assets/samples/fictional-projects/hibiki-original.floorplan.json','utf8'));if(!d)throw Error('source');
  const e={originalPrefix:'',correctedPrefix:'',observationJson:''},render=vi.fn(()=>'<svg/>');
  expect(await prepareHibikiFullNativePdfPackageV2(d,e,new ArrayBuffer(0))).toMatchObject({ok:false,issue:'private-disabled'});
  expect(await prepareHibikiFullNativePdfPackageV2(d,e,new ArrayBuffer(0),true)).toMatchObject({ok:false,issue:'private-renderer-unconfirmed'});
  const q=await prepareHibikiFullNativePdfPackageV2(d,e,new ArrayBuffer(0),true,render);expect(q).toMatchObject({ok:false,issue:'historical-native-continuation-hold'});expect('archive'in q).toBe(false);expect(render).not.toHaveBeenCalled();
  expect(g.archiveBytes).toBe(486617);expect(members).toHaveLength(9);expect(members.filter(x=>x[0].endsWith('.pdf'))).toHaveLength(3);expect(members.some(x=>x[0]==='FONT-LICENSE.txt')).toBe(true);
 });
});
