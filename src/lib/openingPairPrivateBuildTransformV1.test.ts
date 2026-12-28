import {describe,it,expect} from 'vitest';
import {createHash} from 'node:crypto';
import source from '../components/ExportPanel.tsx?raw';
import appSource from '../App.tsx?raw';
import {OPENING_PAIR_PANEL_SOURCE_SHA,resolveOpeningPairPrivateBuild,transformOpeningPairPrivateExportPanel,openingPairPrivatePanelEdits,OPENING_PAIR_APP_SOURCE_SHA,openingPairPrivateAppEdit,transformOpeningPairPrivateApp} from './openingPairPrivateBuildTransformV1';
const sha=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
describe('private opening pair build graph authority',()=>{
 it('default and nonliteral flags are false; exact explicit flag only, combined private pilots reject',()=>{
  expect(resolveOpeningPairPrivateBuild({})).toBe(false);
  for(const value of ['','true','0','01',' 1'])expect(resolveOpeningPairPrivateBuild({VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE:value})).toBe(false);
  expect(resolveOpeningPairPrivateBuild({VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE:'1'})).toBe(true);
  for(const flag of ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE'])expect(()=>resolveOpeningPairPrivateBuild({VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE:'1',[flag]:'1'})).toThrow();
 });
 it('exact source only, one injected entry and shared ordinary run lock; inverse restores every original source byte',()=>{
  expect(sha(source)).toBe(OPENING_PAIR_PANEL_SOURCE_SHA);
  const transformed=transformOpeningPairPrivateExportPanel(source,sha(source));
  expect(transformed.match(/<OpeningPairPrivateDownload /g)).toHaveLength(1);
  expect(transformed).toContain('privateOpeningPairRunRef.current=true;');
  expect(transformed).toContain('privateOpeningPairRunRef.current=false;');
  expect(transformed).toContain('canStart={()=>busy===null&&!privateOpeningPairRunRef.current}');
  let restore=transformed;
  for(const e of [...openingPairPrivatePanelEdits].reverse())restore=restore.replace(e.after,()=>e.before);
  expect(restore).toBe(source);
  expect(transformed).toContain('requestConsent={openingPairRequestConsent}');
  expect(sha(appSource)).toBe(OPENING_PAIR_APP_SOURCE_SHA);
  const app=transformOpeningPairPrivateApp(appSource,sha(appSource));
  expect(app.match(/openingPairRequestConsent=\{showConfirm\}/g)).toHaveLength(1);
  expect(app.replace(openingPairPrivateAppEdit.after,()=>openingPairPrivateAppEdit.before)).toBe(appSource);
  expect(()=>transformOpeningPairPrivateApp(appSource+'\n',sha(appSource+'\n'))).toThrow();
  expect(()=>transformOpeningPairPrivateApp(appSource.replace(openingPairPrivateAppEdit.before,'<ExportPanel altered'),OPENING_PAIR_APP_SOURCE_SHA)).toThrow();
  expect(()=>transformOpeningPairPrivateExportPanel(source+'\n',sha(source+'\n'))).toThrow();
  expect(()=>transformOpeningPairPrivateExportPanel(source.replace('const walkthroughBusyRef','const modifiedRef'),OPENING_PAIR_PANEL_SOURCE_SHA)).toThrow();
 });
});
