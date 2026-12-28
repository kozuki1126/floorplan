import {describe,it,expect,vi} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {resolvePrivateWalkthroughBuildV4,PRIVATE_W5_ENABLED_V4} from './walkthroughPrivateFlagV4';
import {canStartWalkthroughAwareThreeExportV4,trackWalkthroughAwareThreeExportV4,type WalkthroughPackageBridgeV4,useWalkthroughPackageExportV4} from './useWalkthroughPackageExportV4';
import {ExportPanel} from '../components/ExportPanel';
import {makeDocument} from './storage';
import {createDefaultProject} from '../data/templates';
describe('W5 explicit private build, OFF normal source untouched',()=>{
 it.each([undefined,'','0','true','yes','01',' 1','1 '])('exact opt-in only (%s)',v=>expect(resolvePrivateWalkthroughBuildV4({VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE:v})).toBe(false));
 it.each([0,1])('keeps existing pilot combinations available when W5 is OFF (%s)',a=>{
  for(const b of [0,1])expect(resolvePrivateWalkthroughBuildV4({VITE_FLOOR_POINT_PLACEMENT_PILOT:String(a),VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE:String(b)})).toBe(false);
 });
 it('allows only the private flag with both aliases OFF, rejects every conflict',()=>{
  expect(resolvePrivateWalkthroughBuildV4({VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE:'1'})).toBe(true);
  for(const [a,b]of [['1','0'],['0','1'],['1','1']])expect(()=>resolvePrivateWalkthroughBuildV4({VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE:'1',VITE_FLOOR_POINT_PLACEMENT_PILOT:a,VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE:b})).toThrow(/cannot be combined/);
 });
 it('OFF ordinary GLB/PNG/ZIP producer permits only untokened requests and never touches W5 lock/counter',()=>{
  const get=vi.fn(()=>{throw Error('OFF touched bridge')});
  const b=new Proxy({}, {get,set:get}) as WalkthroughPackageBridgeV4;
  expect(canStartWalkthroughAwareThreeExportV4(b,undefined,false)).toBe(true);
  expect(canStartWalkthroughAwareThreeExportV4(b,{},false)).toBe(false);
  trackWalkthroughAwareThreeExportV4(b,false,1);trackWalkthroughAwareThreeExportV4(b,false,-1);expect(get).not.toHaveBeenCalled();
 });
 it('default build has no W5 UI even if a callback prop is mistakenly supplied, exact normal markup unchanged',()=>{
  expect(PRIVATE_W5_ENABLED_V4).toBe(false);
  const doc=makeDocument(createDefaultProject('retail'),[],[],[]),json=JSON.stringify(doc),glb=vi.fn(),cg=vi.fn(),png=vi.fn(),importer=vi.fn(),privateRequest=vi.fn();
  const props={document:doc,activeLevelId:doc.levels[0]!.id,validation:{score:100,issues:[]},requestGlb:glb,requestCgGlb:cg,requestThreePng:png,onImport:importer};
  const a=renderToStaticMarkup(createElement(ExportPanel,props));const b=renderToStaticMarkup(createElement(ExportPanel,{...props,walkthroughPackage:{show:true,ready:true,requestPackage:privateRequest}}));
  expect(b).toBe(a);expect(b).not.toContain('walkthrough-input-package-v4');expect(b).toContain('GLB 3Dモデル');expect(b).toContain('ZIP一括');expect(JSON.stringify(doc)).toBe(json);
  for(const cb of [glb,cg,png,importer,privateRequest])expect(cb).not.toHaveBeenCalled();
 });
 it('OFF hook cannot display or ready a package even if scope/sidecar signals are supplied',()=>{
  const doc=makeDocument(createDefaultProject('retail'),[],[],[]),get=vi.fn(()=>{throw Error('OFF touched bridge')});
  const bridge=new Proxy({}, {get,set:get}) as WalkthroughPackageBridgeV4,readAccepted=vi.fn(),stillLive=vi.fn(),requestProducer=vi.fn();
  function Harness(){const p=useWalkthroughPackageExportV4({featureEnabled:false,document:doc,historyOwner:{},replacementEpoch:1,activeLevelId:doc.levels[0]!.id,scopeAllowed:true,acceptedRecord:null,acceptedPending:false,readAccepted,stillLive,bridge,requestProducer});return createElement('span',null,String(p.show)+'/'+String(p.ready));}
  expect(renderToStaticMarkup(createElement(Harness))).toContain('false/false');for(const cb of [get,readAccepted,stillLive,requestProducer])expect(cb).not.toHaveBeenCalled();
 });
});
