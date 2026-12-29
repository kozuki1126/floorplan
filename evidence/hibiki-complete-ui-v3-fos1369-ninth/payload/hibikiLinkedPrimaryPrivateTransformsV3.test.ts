import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolveHibikiLinkedPrimaryPrivateBuildV3,transformHibikiLinkedPrimaryPrivateAppV3,transformHibikiLinkedPrimaryPrivatePanelV3,HIBIKI_LINKED_APP_EDITS_V3,HIBIKI_LINKED_PANEL_EDITS_V3,HIBIKI_LINKED_APP_TRANSFORMED_SHA_V3,HIBIKI_LINKED_PANEL_TRANSFORMED_SHA_V3} from './hibikiLinkedPrimaryPrivateAppTransformV3';
import {transformHibikiLinkedPrimaryPlanSvgV3,HIBIKI_LINKED_PLAN_EDITS_V3,HIBIKI_LINKED_PLAN_TRANSFORMED_SHA_V3} from './hibikiLinkedPrimaryPrivatePlanTransformV3';
const h=(s:string)=>createHash('sha256').update(s).digest('hex');
describe('exact private V3 transform: ordinary and existing modes not altered',()=>{
 it('exact flag1 and nine conflicts fail closed, old flags alone untouched',()=>{
  const key='VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE';
  for(const v of [undefined,'','0','true','01'])expect(resolveHibikiLinkedPrimaryPrivateBuildV3({[key]:v})).toBe(false);
  expect(resolveHibikiLinkedPrimaryPrivateBuildV3({[key]:'1'})).toBe(true);
  for(const other of ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE','VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1']){expect(resolveHibikiLinkedPrimaryPrivateBuildV3({[other]:'1'})).toBe(false);expect(()=>resolveHibikiLinkedPrimaryPrivateBuildV3({[key]:'1',[other]:'1'})).toThrow('cannot be combined');}
 });
 it('App, panel, and planSvg exact transformed hashes/inverse; both actions share same lease, no ordinary option',()=>{
  const files=[['src/App.tsx',transformHibikiLinkedPrimaryPrivateAppV3,HIBIKI_LINKED_APP_EDITS_V3,HIBIKI_LINKED_APP_TRANSFORMED_SHA_V3],['src/components/ExportPanel.tsx',transformHibikiLinkedPrimaryPrivatePanelV3,HIBIKI_LINKED_PANEL_EDITS_V3,HIBIKI_LINKED_PANEL_TRANSFORMED_SHA_V3],['src/lib/planSvg.ts',transformHibikiLinkedPrimaryPlanSvgV3,HIBIKI_LINKED_PLAN_EDITS_V3,HIBIKI_LINKED_PLAN_TRANSFORMED_SHA_V3]]as const;
  const result=[];
  for(const [path,transform,edits,pin]of files){const src=readFileSync(path,'utf8'),x=transform(src,h(src));expect(h(x)).toBe(pin);let inverse=x;for(const e of [...edits].reverse())inverse=inverse.replace(e.after,()=>e.before);expect(inverse).toBe(src);expect(()=>transform(src+'\n',h(src+'\n'))).toThrow('source differs');result.push(x);}
  expect(result[0]).toContain('useHibikiContinuationDrawingReferenceAppActionV2');expect(result[0]).toContain('useHibikiLinkedPrimaryReferenceAppActionV3');expect(result[0]).toContain('observer:observeDensePrimaryLayoutV1,renderer:buildPrivateHibikiLinkedPrimaryReferenceV3');
  expect(result[1]).toContain('hibikiContinuationBusyRef.current=true;setBusy(\'全幅続き表ZIP\')');expect(result[1]).toContain('hibikiContinuationBusyRef.current=true;setBusy(\'平面図＋続き表ZIP\')');expect(result[1]).toContain('hibikiLinkedPrimaryReferenceAction?.invalidate()');expect(result[1]).toContain('ordinaryOutputRef.current!==0');
  expect(result[2]).toContain('export function observeDensePrimaryLayoutV1');expect(result[2]).toContain('export function buildPrivateHibikiLinkedPrimaryReferenceV3');expect(result[2]).toContain('linked-primary-common-prefix-hold');
 });
});
