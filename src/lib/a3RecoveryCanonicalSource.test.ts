import {describe,it,expect} from 'vitest';
import type {FloorplanDocument} from '../types';
import {canonicalDocumentJson,captureCanonicalDocument} from './a3RecoveryCanonicalSource';
const doc=(v:unknown)=>v as FloorplanDocument;
describe('recovery canonical sidecar preserves ordinary bytes and guards raw shape',()=>{
 it('same ordinary canonical string with optional recorder',()=>{const v=doc({z:1,a:[-0,{x:undefined,y:'値'}]});expect(canonicalDocumentJson(v)).toBe(JSON.stringify({a:[0,{y:'値'}],z:1},null,2));expect(captureCanonicalDocument(v)?.canonicalText).toBe(canonicalDocumentJson(v));});
 it('canonical equality does not imply raw own shape: undefined/absent, -0/+0, insertion order',()=>{
  for(const [a,b]of [[{x:1,y:undefined},{x:1}],[{x:-0},{x:0}],[{x:1,y:2},{y:2,x:1}]]){
   const x=captureCanonicalDocument(doc(a))!,y=captureCanonicalDocument(doc(b))!;expect(x.canonicalText).toBe(y.canonicalText);expect(x.ownShapeText).not.toBe(y.ownShapeText);
  }
 });
 it('alias differs from duplicate object; clone preserves own plain shape',()=>{const x={v:3},a=doc({a:x,b:x}),b=doc({a:{v:3},b:{v:3}});expect(captureCanonicalDocument(a)?.ownShapeText).not.toBe(captureCanonicalDocument(b)?.ownShapeText);expect(captureCanonicalDocument(a)).toEqual(captureCanonicalDocument(structuredClone(a)));});
 it('accessors, sparse array, nonplain and proto key fail recovery only',()=>{
  const getter=Object.defineProperty({},'x',{enumerable:true,get:()=>1});expect(canonicalDocumentJson(doc(getter))).toBe(JSON.stringify({x:1},null,2));expect(captureCanonicalDocument(doc(getter))).toBeNull();
  expect(captureCanonicalDocument(doc({a:new Array(2)}))).toBeNull();expect(captureCanonicalDocument(doc({d:new Date()}))).toBeNull();expect(captureCanonicalDocument(doc(JSON.parse('{"__proto__":{"x":1}}')))).toBeNull();
 });
});
