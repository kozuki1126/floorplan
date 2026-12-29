import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {ARCHIVE_GENERATED_PRIVATE_FLAG_V1 as FLAG,ARCHIVE_GENERATED_PRIVATE_OTHER_FLAGS_V1 as OTHER,ARCHIVE_GENERATED_PRIVATE_APP_SHA_V1 as PIN,ARCHIVE_GENERATED_PRIVATE_APP_EDITS_V1 as EDITS,resolveArchiveGeneratedPrivateBuildV1,transformArchiveGeneratedPrivateAppV1} from './archiveGeneratedPrivateBuildTransformV1';
const source=()=>readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
describe('exact private generated archive graph',()=>{
 it('literal flag and all ten existing flags mutually exclusive including FOS and V3',()=>{
  for(const flag of [undefined,'','0','true','01'])expect(resolveArchiveGeneratedPrivateBuildV1({[FLAG]:flag})).toBe(false);
  expect(resolveArchiveGeneratedPrivateBuildV1({[FLAG]:'1'})).toBe(true);expect(OTHER).toHaveLength(10);expect(OTHER).toContain('VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1');
  for(const k of OTHER){expect(()=>resolveArchiveGeneratedPrivateBuildV1({[FLAG]:'1',[k]:'1'})).toThrow('cannot be combined');expect(resolveArchiveGeneratedPrivateBuildV1({[k]:'1'})).toBe(false);}
 });
 it('exact App pin, invertible route and scope, no native write callback',()=>{
  const original=source();expect(createHash('sha256').update(original).digest('hex')).toBe(PIN);expect(original).not.toContain('ArchiveGeneratedReferencePanelV1');
  const actual=transformArchiveGeneratedPrivateAppV1(original,PIN);
  expect(actual).toContain('scope={archivePrivateReferenceScope} readScope={readArchivePrivateReferenceScope}');
  for(const s of ['presentRef.current===s.present','walkthroughReplacementRef.current===s.replacementEpoch','activeLevelIdRef.current===s.levelId','levelSelectionGenerationRef.current===s.levelGeneration','interactionModeTransitionGenerationRef.current===s.modeGeneration','!gestureBaseRef.current','!tenantConceptActiveRef.current'])expect(actual).toContain(s);
  expect(actual).not.toContain('archivePrivateReferenceScope} dispatch');
  let inverse=actual;for(const edit of [...EDITS].reverse())inverse=inverse.replace(edit.after,()=>edit.before);expect(inverse).toBe(original);
 });
 it('wrong source or duplicate anchor fail closed',()=>{
  const original=source();expect(()=>transformArchiveGeneratedPrivateAppV1(original,'0'.repeat(64))).toThrow('requalification required');expect(()=>transformArchiveGeneratedPrivateAppV1(original+EDITS[0]!.before,PIN)).toThrow('anchor mismatch');
 });
});
