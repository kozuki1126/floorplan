import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolveAtelierDrawingReferenceChainBuildV1} from './atelierDrawingReferenceChainV1';
import {resolveAtelierDrawingReferencePrivateBuildV1,transformAtelierReferencePrivateAppV1,transformAtelierReferencePrivatePanelV1,ATELIER_PRIVATE_APP_SOURCE_SHA,ATELIER_PRIVATE_PANEL_SOURCE_SHA,ATELIER_PRIVATE_APP_EDITS,ATELIER_PRIVATE_PANEL_EDITS} from './atelierDrawingReferencePrivateBuildTransformV1';
const hash=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
describe('private flag transform only, ordinary source exact',()=>{
 it('resolver agrees with pure chain; exact flag and all conflict gates',()=>{
  const key='VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE';
  for(const value of [undefined,'','0','true','01','1'])expect(resolveAtelierDrawingReferencePrivateBuildV1({[key]:value})).toBe(resolveAtelierDrawingReferenceChainBuildV1({[key]:value}));
  for(const other of ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE']){
   expect(()=>resolveAtelierDrawingReferencePrivateBuildV1({[key]:'1',[other]:'1'})).toThrow('cannot be combined');
   expect(resolveAtelierDrawingReferencePrivateBuildV1({[other]:'1'})).toBe(false);
  }
 });
 it('App and panel transforms require exact pinned bytes, unique anchors and full inverse',()=>{
  const a=readFileSync('src/App.tsx','utf8'),p=readFileSync('src/components/ExportPanel.tsx','utf8');
  expect(hash(a)).toBe(ATELIER_PRIVATE_APP_SOURCE_SHA);expect(hash(p)).toBe(ATELIER_PRIVATE_PANEL_SOURCE_SHA);
  const x=transformAtelierReferencePrivateAppV1(a,hash(a)),y=transformAtelierReferencePrivatePanelV1(p,hash(p));
  let ax=x,py=y;for(const e of [...ATELIER_PRIVATE_APP_EDITS].reverse())ax=ax.replace(e.after,()=>e.before);for(const e of [...ATELIER_PRIVATE_PANEL_EDITS].reverse())py=py.replace(e.after,()=>e.before);
  expect(ax).toBe(a);expect(py).toBe(p);
  expect(x).toContain("captureAtelierReferenceNativeSourceV1(doc,'confirmed-import',walkthroughReplacementRef.current,raw)");
  expect(x).toContain("captureAtelierReferenceNativeSourceV1(doc,'initial-restoration',0)");
  expect(x).toContain('atelierNativeReferenceRef.current=null');
  expect(x).toContain('atelierHistoryRef.current===expected.owner');
  expect(x).toContain('interactionModeTransitionGenerationRef.current===expected.modeGeneration');
  expect(y).toContain('atelierBusyRef.current||ordinaryOutputRef.current!==0');
  expect(y).toContain('ordinaryOutputRef.current++');
  expect(y).toContain('atelierReferenceAction?.invalidate()');
  expect(()=>transformAtelierReferencePrivateAppV1(a+'\n',hash(a+'\n'))).toThrow('source differs');
  expect(()=>transformAtelierReferencePrivatePanelV1(p.replace('interface ExportPanelProps {','interface ExportPanelProps {\ninterface ExportPanelProps {'),hash(p))).toThrow('anchor mismatch');
 });
});
