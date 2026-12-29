import {describe,it,expect} from 'vitest';
import {atelierC01ExactTileGridV1,compileAtelierC01HatchSourceTapeV1} from './a3AtelierCeilingHatchV1';
describe('exact ATELIER C01 source-only hatch grid',()=>{
 it('retains all567 source tiles including infinitesimal y15 edge',()=>{
  const t=atelierC01ExactTileGridV1([347,223.99999999999997,627,584]);
  expect(t).toHaveLength(567);expect(t[0]).toEqual({ix:24,iy:15,originSvg:[336,210],clipSvg:[336,210,350,224]});
  expect(t.at(-1)).toEqual({ix:44,iy:41,originSvg:[616,574],clipSvg:[616,574,630,588]});
  expect(t.filter(x=>x.iy===15)).toHaveLength(21);
  expect(t.filter(x=>x.iy>=16)).toHaveLength(546);
  expect(new Set(t.map(x=>x.ix+':'+x.iy)).size).toBe(567);
 });
 it('rejects geometry rounding or arbitrary expansion and unconfirmed source',async()=>{
  expect(()=>atelierC01ExactTileGridV1([347,224,627,584])).toThrow('c01-exact-bounds-hold');
  expect(()=>atelierC01ExactTileGridV1([0,0,100,100])).toThrow('c01-exact-bounds-hold');
  expect(await compileAtelierC01HatchSourceTapeV1('<svg/>','{}')).toMatchObject({ok:false,issue:'private-disabled',nativePdfProduced:false});
  expect(await compileAtelierC01HatchSourceTapeV1('<svg/>','{}',true)).toMatchObject({ok:false,issue:'c01-source-authority-hold',nativePdfProduced:false});
 });
});
