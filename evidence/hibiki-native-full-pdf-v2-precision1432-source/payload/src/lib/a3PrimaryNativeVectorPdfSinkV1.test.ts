import {describe,it,expect} from 'vitest';
import {primaryPdfEllipsePathV1,primaryPdfRoundRectPathV1,primaryIdeographicCentralFractionV1,buildA3PrimaryNativeVectorPdfCandidateV1} from './a3PrimaryNativeVectorPdfSinkV1';
describe('native PDF geometry sink candidate only',()=>{
 it('clamps SVG round rect radii per axis and uses bounded cubic approximation',()=>{
  expect(primaryIdeographicCentralFractionV1({unitsPerEm:1000,typoAscender:880,typoDescender:-120})).toBe(.38);expect(()=>primaryIdeographicCentralFractionV1({unitsPerEm:1000,typoAscender:1160,typoDescender:-288})).toThrow('ideographic-em-metrics-hold');
  const q=primaryPdfRoundRectPathV1(10,20,30,10,8);expect(q.path[0]).toEqual({op:'m',c:[18,20]});expect(q.path.filter(o=>o.op==='c')).toHaveLength(4);expect(q.curveErrorBoundMm).toBeLessThan(.001);
  expect(primaryPdfRoundRectPathV1(10,20,30,10,0).path).toEqual([{op:'m',c:[10,20]},{op:'l',c:[40,20]},{op:'l',c:[40,30]},{op:'l',c:[10,30]},{op:'h',c:[]}]);
 });
 it('ellipse uses four native cubic arcs and rejects nonpositive geometry',()=>{
  const q=primaryPdfEllipsePathV1(10,20,15,5);expect(q.path[0]).toEqual({op:'m',c:[25,20]});expect(q.path.filter(o=>o.op==='c')).toHaveLength(4);expect(q.curveErrorBoundMm).toBeLessThan(.002);
  expect(()=>primaryPdfEllipsePathV1(0,0,0,5)).toThrow('ellipse-geometry-hold');
 });
 it('unconfirmed source or flag cannot emit PDF',async()=>{
  const svg='<svg width="420mm" height="297mm" viewBox="0 0 1400 990"/>';
  expect(await buildA3PrimaryNativeVectorPdfCandidateV1(svg,new ArrayBuffer(0))).toMatchObject({ok:false,issue:'private-disabled',nativePdfProduced:false});
  expect(await buildA3PrimaryNativeVectorPdfCandidateV1(svg,new ArrayBuffer(0),true)).toMatchObject({ok:false,issue:'primary-source-svg-unconfirmed',nativePdfProduced:false});
 });
});
