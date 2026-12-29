import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {openPrimarySimpleTrueTypeV1,primaryGlyphContourPathV1} from './a3PrimaryTrueTypeOutlineV1';
describe('pinned OFL native glyph outlines',()=>{
 it('converts quadratic curves to exact cubic and handles implied midpoint',()=>{
  const q=primaryGlyphContourPathV1([{x:0,y:0,on:true},{x:3,y:6,on:false},{x:6,y:0,on:true}]);
  expect(q).toEqual([{op:'m',c:[0,0]},{op:'c',c:[2,4,4,4,6,0]},{op:'h',c:[]}]);
  const p=primaryGlyphContourPathV1([{x:0,y:0,on:false},{x:4,y:0,on:false},{x:4,y:4,on:false}]);
  expect(p[0]).toEqual({op:'m',c:[2,2]});expect(p.filter(x=>x.op==='c')).toHaveLength(3);
 });
 it('all pinned regular and bold Unicode mappings are distinct simple unhinted outlines',()=>{
  const p=JSON.parse(readFileSync('src/lib/a3NativeVectorFontPackV1.json','utf8'))as {regularBase64:string;boldBase64:string;codepoints:number[]};
  for(const raw of [p.regularBase64,p.boldBase64]){const f=openPrimarySimpleTrueTypeV1(raw);expect(f.unitsPerEm).toBe(1000);expect(f.glyphCount).toBe(333);expect(f.ascender).toBe(1160);expect(f.descender).toBe(-288);
   const ids=p.codepoints.map(cp=>f.byCodepoint(cp));expect(new Set(ids).size).toBe(332);
   for(const id of ids){const g=f.outline(id);expect(g.advance).toBeGreaterThan(0);for(const c of g.contours)expect(primaryGlyphContourPathV1(c).at(-1)?.op).toBe('h');}
  }
 });
});
