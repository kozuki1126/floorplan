import {describe,it,expect} from 'vitest';
import {yoruNativeTextLinesV1,buildA3YoruNativeVectorPdfCandidateV1} from './a3YoruNativeVectorPdfSinkV1';
describe('YORU source-specific native PDF text lines',()=>{
 const green=[41,71,63] as const,gray=[76,92,85] as const;
 it('anchors one positioned line across font and fill boundaries, then starts second source line',()=>{
  expect(yoruNativeTextLinesV1({x:970,y:430,spans:[{text:'D01',bold:true,fill:green,x:970,y:430,sourceSpanPath:'0/0/0'},{text:' 仮定入口',bold:false,fill:gray,sourceSpanPath:'0/1'},{text:'@4500 引違い',bold:false,fill:gray,x:970,y:447,sourceSpanPath:'1/0'}]})).toEqual([{x:970,y:430,segments:[{text:'D01',bold:true,fill:green,sourceSpanPaths:['0/0/0']},{text:' 仮定入口',bold:false,fill:gray,sourceSpanPaths:['0/1']}]},{x:970,y:447,segments:[{text:'@4500 引違い',bold:false,fill:gray,sourceSpanPaths:['1/0']}]}]);
 });
 it('coalesces identical inline font and fill but retains each source span path',()=>{
  expect(yoruNativeTextLinesV1({x:12,y:34,spans:[{text:'A',bold:false,fill:gray,sourceSpanPath:'0'},{text:'3',bold:false,fill:gray,sourceSpanPath:'1'}]})).toEqual([{x:12,y:34,segments:[{text:'A3',bold:false,fill:gray,sourceSpanPaths:['0','1']}]}]);
 });
 it('rejects incomplete source positions, missing fill, empty runs and unconfirmed source',async()=>{
  expect(()=>yoruNativeTextLinesV1({x:1,y:2,spans:[{x:1,text:'A',bold:false,fill:gray,sourceSpanPath:'0'}]})).toThrow('yoru-text-span-address-hold');
  expect(()=>yoruNativeTextLinesV1({x:1,y:2,spans:[{text:'A',bold:false,fill:null,sourceSpanPath:'0'}]})).toThrow('yoru-text-span-address-hold');
  expect(()=>yoruNativeTextLinesV1({x:1,y:2,spans:[]})).toThrow('yoru-text-line-hold');
  expect(await buildA3YoruNativeVectorPdfCandidateV1('<svg/>',new ArrayBuffer(0))).toMatchObject({ok:false,issue:'private-disabled',nativePdfProduced:false});
  expect(await buildA3YoruNativeVectorPdfCandidateV1('<svg/>',new ArrayBuffer(0),true)).toMatchObject({ok:false,issue:'primary-source-svg-unconfirmed',nativePdfProduced:false});
 });
});
