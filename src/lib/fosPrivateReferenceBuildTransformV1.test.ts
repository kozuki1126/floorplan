import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {FOS_PRIVATE_REFERENCE_FLAG_V1 as FLAG,FOS_PRIVATE_REFERENCE_OTHER_FLAGS_V1 as OTHER,FOS_PRIVATE_REFERENCE_APP_SHA_V1 as PIN,FOS_PRIVATE_REFERENCE_APP_EDITS_V1 as EDITS,resolveFosPrivateReferenceBuildV1,transformFosPrivateReferenceAppV1} from './fosPrivateReferenceBuildTransformV1';
const source=()=>readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
describe('exact independent FOS private graph, default ordinary unchanged',()=>{
 it('literal-only opt-in and all existing/planned private flags mutually excluded',()=>{
  for(const flag of [undefined,'','0','true','01'])expect(resolveFosPrivateReferenceBuildV1({[FLAG]:flag})).toBe(false);
  expect(resolveFosPrivateReferenceBuildV1({[FLAG]:'1'})).toBe(true);
  expect(OTHER).toHaveLength(9);expect(OTHER).toContain('VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE');
  for(const k of OTHER){expect(()=>resolveFosPrivateReferenceBuildV1({[FLAG]:'1',[k]:'1'})).toThrow('cannot be combined');expect(resolveFosPrivateReferenceBuildV1({[k]:'1'})).toBe(false);}
 });
 it('exact source pin and invertible private route anchors, no ordinary native callback',()=>{
  const original=source();expect(createHash('sha256').update(original).digest('hex')).toBe(PIN);
  expect(original).not.toContain('FosDoublePrivateReferenceAppPanel');
  const actual=transformFosPrivateReferenceAppV1(original,PIN);
  expect(actual).toContain('readFosPrivateReferenceScope');
  expect(actual).toContain('scope={fosPrivateReferenceScope} readScope={readFosPrivateReferenceScope}');
  for(const s of ['presentRef.current===s.present','walkthroughReplacementRef.current===s.replacementEpoch','activeLevelIdRef.current===s.levelId','levelSelectionGenerationRef.current===s.levelGeneration','interactionModeTransitionGenerationRef.current===s.modeGeneration','!gestureBaseRef.current','!tenantConceptActiveRef.current'])expect(actual).toContain(s);
  expect(actual).not.toContain('fosPrivateReferenceScope} onAddAssetPreset');expect(actual).not.toContain('fosPrivateReferenceScope} dispatch');
  let reverse=actual;for(const edit of [...EDITS].reverse())reverse=reverse.replace(edit.after,()=>edit.before);expect(reverse).toBe(original);
 });
 it('changed source or mismatched duplicated anchor never activates private route',()=>{
  const original=source();expect(()=>transformFosPrivateReferenceAppV1(original,'0'.repeat(64))).toThrow('requalification required');
  expect(()=>transformFosPrivateReferenceAppV1(original+EDITS[0]!.before,PIN)).toThrow('anchor mismatch');
 });
});
