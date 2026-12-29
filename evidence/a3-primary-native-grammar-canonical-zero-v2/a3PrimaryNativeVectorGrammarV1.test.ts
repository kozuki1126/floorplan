import {describe,it,expect} from 'vitest';
import {primaryOrthogonalTransformV1,primaryLinearPathV1,compileA3PrimaryNativeVectorGrammarV1,A3_PRIMARY_VECTOR_SCALE_V1} from './a3PrimaryNativeVectorGrammarV1';
describe('exact primary source-only native geometry tape',()=>{
 it('keeps orthogonal local transforms without trigonometric noise',()=>{
  expect(primaryOrthogonalTransformV1('rotate(90 3 8)')).toEqual([0,1,-1,0,11,5]);
  expect(primaryOrthogonalTransformV1('translate(10 20) rotate(180)')).toEqual([-1,0,0,-1,10,20]);
  expect(primaryOrthogonalTransformV1('rotate(-90 3 8)')).toEqual([0,-1,1,0,-5,11]);
  for(const angle of [0,90,180,270,-90])expect(primaryOrthogonalTransformV1('translate(10 20) rotate('+angle+')').some(v=>Object.is(v,-0))).toBe(false);
  expect(primaryOrthogonalTransformV1('translate(0.0000001 -0.0000001)')).toEqual([1,0,0,1,.0000001,-.0000001]);
  expect(()=>primaryOrthogonalTransformV1('rotate(45)')).toThrow('nonorthogonal');
  expect(()=>primaryOrthogonalTransformV1('translate(10 20) scale(2)')).toThrow('transform-hold');
 });
 it('retains straight absolute path subpaths/close and rejects approximations',()=>{
  expect(primaryLinearPathV1('M 2 3 H 4 V 5 Z M 7 8 L 9 10')).toEqual([{op:'M',point:[2,3]},{op:'L',point:[4,3]},{op:'L',point:[4,5]},{op:'Z'},{op:'M',point:[7,8]},{op:'L',point:[9,10]}]);
  expect(()=>primaryLinearPathV1('M 2 3 C 4 5 6 7 8 9')).toThrow('path-command');
  expect(()=>primaryLinearPathV1('M 2 3 l 4 5')).toThrow('path-command');
  expect(()=>primaryLinearPathV1('L 2 3 M 4 5')).toThrow('path-start');
 });
 it('source authorization and recognized sheet stay fail closed; no emitted document',async()=>{
  const svg='<svg width="420mm" height="297mm" viewBox="0 0 1400 990"/>';
  expect(await compileA3PrimaryNativeVectorGrammarV1(svg)).toMatchObject({ok:false,issue:'private-disabled',nativePdfProduced:false});
  expect(await compileA3PrimaryNativeVectorGrammarV1(svg,true)).toMatchObject({ok:false,issue:'primary-source-svg-unconfirmed',nativePdfProduced:false});
  expect(A3_PRIMARY_VECTOR_SCALE_V1.mmPerSvg*400).toBe(120);
  expect(A3_PRIMARY_VECTOR_SCALE_V1.physicalMmPerMeter).toBe(10);
 });
});
