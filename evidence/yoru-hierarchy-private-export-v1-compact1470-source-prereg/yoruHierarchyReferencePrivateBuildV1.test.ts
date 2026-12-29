import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolveYoruHierarchyReferencePrivateBuildV1,transformYoruHierarchyReferencePrivateAppV1,transformYoruHierarchyReferencePrivatePanelV1,YORU_HIERARCHY_OTHER_PRIVATE_FLAGS_V1,YORU_HIERARCHY_PRIVATE_APP_EDITS,YORU_HIERARCHY_PRIVATE_PANEL_EDITS} from './yoruHierarchyReferencePrivateBuildV1';
const FLAG='VITE_YORU_HIERARCHY_REFERENCE_V1_PRIVATE',H=(s:string)=>createHash('sha256').update(s).digest('hex');
describe('YORU hierarchy exact private build-only action',()=>{
 it('default off and literal1, rejects every prior private flag pair without changing prior flags alone',()=>{
  expect(resolveYoruHierarchyReferencePrivateBuildV1({})).toBe(false);
  expect(resolveYoruHierarchyReferencePrivateBuildV1({[FLAG]:'true'})).toBe(false);
  expect(resolveYoruHierarchyReferencePrivateBuildV1({[FLAG]:'1'})).toBe(true);
  expect(YORU_HIERARCHY_OTHER_PRIVATE_FLAGS_V1).toHaveLength(20);
  for(const flag of YORU_HIERARCHY_OTHER_PRIVATE_FLAGS_V1){expect(resolveYoruHierarchyReferencePrivateBuildV1({[flag]:'1'})).toBe(false);expect(()=>resolveYoruHierarchyReferencePrivateBuildV1({[FLAG]:'1',[flag]:'1'})).toThrow();}
 });
 it('exact original App/Panel only, inverse exact and no regular source edits',()=>{
  const cases=[['src/App.tsx',transformYoruHierarchyReferencePrivateAppV1,YORU_HIERARCHY_PRIVATE_APP_EDITS],['src/components/ExportPanel.tsx',transformYoruHierarchyReferencePrivatePanelV1,YORU_HIERARCHY_PRIVATE_PANEL_EDITS]] as const;
  for(const [path,transform,edits] of cases){
   const old=readFileSync(path,'utf8'),next=transform(old,H(old));expect(next).not.toBe(old);expect(next).toContain('yoruHierarchyReferenceAction');expect(()=>transform(old+'\n',H(old+'\n'))).toThrow();
   let inverse=next;for(const e of [...edits].reverse())inverse=inverse.replace(e.after,()=>e.before);expect(inverse).toBe(old);expect(readFileSync(path,'utf8')).toBe(old);
  }
 });
});
