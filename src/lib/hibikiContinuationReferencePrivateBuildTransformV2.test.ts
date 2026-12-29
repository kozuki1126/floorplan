import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolveContinuationScheduleZipPrivateBuildV2} from './continuationScheduleReferenceZipV2';
import {resolveHibikiContinuationDrawingReferencePrivateBuildV2,transformHibikiContinuationReferencePrivateAppV2,transformHibikiContinuationReferencePrivatePanelV2,HIBIKI_CONTINUATION_PRIVATE_APP_SOURCE_SHA,HIBIKI_CONTINUATION_PRIVATE_PANEL_SOURCE_SHA,HIBIKI_CONTINUATION_PRIVATE_APP_EDITS,HIBIKI_CONTINUATION_PRIVATE_PANEL_EDITS} from './hibikiContinuationReferencePrivateBuildTransformV2';
const hash=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
describe('private flag transform only, ordinary source exact',()=>{
 it('resolver agrees with pure chain; exact flag and all conflict gates',()=>{
  const key='VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE';
  for(const value of [undefined,'','0','true','01','1'])expect(resolveHibikiContinuationDrawingReferencePrivateBuildV2({[key]:value})).toBe(resolveContinuationScheduleZipPrivateBuildV2({[key]:value}));
  for(const other of ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE']){
   expect(()=>resolveHibikiContinuationDrawingReferencePrivateBuildV2({[key]:'1',[other]:'1'})).toThrow('cannot be combined');
   expect(resolveHibikiContinuationDrawingReferencePrivateBuildV2({[other]:'1'})).toBe(false);
  }
 });
 it('App and panel transforms require exact pinned bytes, unique anchors and full inverse',()=>{
  const a=readFileSync('src/App.tsx','utf8'),p=readFileSync('src/components/ExportPanel.tsx','utf8');
  expect(hash(a)).toBe(HIBIKI_CONTINUATION_PRIVATE_APP_SOURCE_SHA);expect(hash(p)).toBe(HIBIKI_CONTINUATION_PRIVATE_PANEL_SOURCE_SHA);
  const x=transformHibikiContinuationReferencePrivateAppV2(a,hash(a)),y=transformHibikiContinuationReferencePrivatePanelV2(p,hash(p));
  let ax=x,py=y;for(const e of [...HIBIKI_CONTINUATION_PRIVATE_APP_EDITS].reverse())ax=ax.replace(e.after,()=>e.before);for(const e of [...HIBIKI_CONTINUATION_PRIVATE_PANEL_EDITS].reverse())py=py.replace(e.after,()=>e.before);
  expect(ax).toBe(a);expect(py).toBe(p);
  expect(x).toContain("captureHibikiContinuationReferenceNativeSourceV2(doc,'confirmed-import',walkthroughReplacementRef.current,raw)");
  expect(x).toContain("captureHibikiContinuationReferenceNativeSourceV2(doc,'initial-restoration',0)");
  expect(x).toContain('hibikiContinuationNativeReferenceRef.current=null');
  expect(x).toContain('hibikiContinuationHistoryRef.current===expected.owner');
  expect(x).toContain('interactionModeTransitionGenerationRef.current===expected.modeGeneration');
  expect(y).toContain('hibikiContinuationBusyRef.current||ordinaryOutputRef.current!==0');
  expect(y).toContain('ordinaryOutputRef.current++');
  expect(y).toContain('hibikiContinuationReferenceAction?.invalidate()');
  expect(()=>transformHibikiContinuationReferencePrivateAppV2(a+'\n',hash(a+'\n'))).toThrow('source differs');
  expect(()=>transformHibikiContinuationReferencePrivatePanelV2(p.replace('interface ExportPanelProps {','interface ExportPanelProps {\ninterface ExportPanelProps {'),hash(p))).toThrow('anchor mismatch');
 });
});
