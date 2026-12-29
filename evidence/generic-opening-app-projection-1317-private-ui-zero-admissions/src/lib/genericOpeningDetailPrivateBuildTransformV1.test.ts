import {describe,it,expect} from 'vitest';
import {createHash} from 'node:crypto';
import panelSource from '../components/ExportPanel.tsx?raw';
import appSource from '../App.tsx?raw';
import {GENERIC_OPENING_APP_SHA,GENERIC_OPENING_PANEL_SHA,GENERIC_OPENING_PRIVATE_ENV,resolveGenericOpeningPrivateBuild,transformGenericOpeningPrivateApp,transformGenericOpeningPrivateExportPanel,genericOpeningAppEdits,genericOpeningPanelEdits} from './genericOpeningDetailPrivateBuildTransformV1';
const H=(s:string)=>createHash('sha256').update(s,'utf8').digest('hex');
describe('private generic opening exact build graph',()=>{
 it('default off, exact literal flag only, every other private mode conflicts',()=>{
  expect(resolveGenericOpeningPrivateBuild({})).toBe(false);
  for(const v of ['','0','true','01',' 1'])expect(resolveGenericOpeningPrivateBuild({[GENERIC_OPENING_PRIVATE_ENV]:v})).toBe(false);
  expect(resolveGenericOpeningPrivateBuild({[GENERIC_OPENING_PRIVATE_ENV]:'1'})).toBe(true);
  for(const k of ['VITE_FLOOR_POINT_PLACEMENT_PILOT','VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE'])expect(()=>resolveGenericOpeningPrivateBuild({[GENERIC_OPENING_PRIVATE_ENV]:'1',[k]:'1'})).toThrow();
 });
 it('exact App and panel pins, one compact entry, inverse every source byte',()=>{
  expect(H(appSource)).toBe(GENERIC_OPENING_APP_SHA);expect(H(panelSource)).toBe(GENERIC_OPENING_PANEL_SHA);
  const app=transformGenericOpeningPrivateApp(appSource,H(appSource)),panel=transformGenericOpeningPrivateExportPanel(panelSource,H(panelSource));
  expect(app.match(/genericOpeningRequestConsent=\{showConfirm\}/g)).toHaveLength(1);
  expect(app).toContain('walkthroughPackageLiveGuard(owner,epoch,levelId)');
  expect(panel.match(/<GenericOpeningDetailPrivateDownload /g)).toHaveLength(1);
  expect(panel).toContain('privateGenericOpeningRunRef.current=true;');expect(panel).toContain('privateGenericOpeningRunRef.current=false;');
  expect(panel).toContain('canStart={()=>busy===null&&!privateGenericOpeningRunRef.current}');
  const inverse=(s:string,edits:readonly Readonly<{before:string;after:string}>[])=>[...edits].reverse().reduce((v,e)=>v.replace(e.after,()=>e.before),s);
  expect(inverse(app,genericOpeningAppEdits)).toBe(appSource);expect(inverse(panel,genericOpeningPanelEdits)).toBe(panelSource);
  expect(()=>transformGenericOpeningPrivateApp(appSource+'\n',H(appSource+'\n'))).toThrow();
  expect(()=>transformGenericOpeningPrivateExportPanel(panelSource+'\n',H(panelSource+'\n'))).toThrow();
  expect(()=>transformGenericOpeningPrivateExportPanel(panelSource.replace('const walkthroughBusyRef','const changedRef'),GENERIC_OPENING_PANEL_SHA)).toThrow();
 });
});
