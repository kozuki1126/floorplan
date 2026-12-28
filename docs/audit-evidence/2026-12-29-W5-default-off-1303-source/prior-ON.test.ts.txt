import {describe,it,expect,vi} from 'vitest';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {ExportPanel} from './ExportPanel';
import {makeDocument} from '../lib/storage';
import {createDefaultProject} from '../data/templates';
// Deliberate isolated test of the private ON rendering, not a default feature activation.
vi.mock('../lib/walkthroughPrivateFlagV4',()=>({PRIVATE_W5_ENABLED_V4:true}));

describe('optional input ZIP control only, standard outputs unchanged',()=>{
 it.each([false,true])('default and hidden input profile preserve exact existing markup, ready control separate (readOnly=%s)',readOnly=>{
  const doc=makeDocument(createDefaultProject('retail'),[],[],[]),before=JSON.stringify(doc),noop=vi.fn(),req=vi.fn(async()=> '制作素材ZIP');
  const props={readOnly,document:doc,activeLevelId:doc.levels[0]!.id,validation:{score:100,issues:[]},requestGlb:noop,requestThreePng:noop,onImport:noop};
  const a=renderToStaticMarkup(createElement(ExportPanel,props));
  const h=renderToStaticMarkup(createElement(ExportPanel,{...props,walkthroughPackage:{show:false,ready:false,requestPackage:req}}));
  expect(h).toBe(a);expect(h).not.toContain('walkthrough-input-package-v4');
  const b=renderToStaticMarkup(createElement(ExportPanel,{...props,walkthroughPackage:{show:true,ready:true,requestPackage:req}}));
  const standard=(x:string)=>x.slice(x.indexOf('data-role="standard-plan-exports"'),x.indexOf('data-role="prototype-plan-exports"'));
  expect(standard(a)).toBe(standard(b));expect(b).toContain('data-role="walkthrough-input-package-v4"');expect(b).toContain('制作素材ZIP（参考）');expect(b).toContain('未レンダー');expect(b).toContain('min-height:44px');expect(b).toContain('CG・撮影計画をまとめる');expect(b).toContain('動画未生成。');
  expect(b).toContain('ZIP一括');expect(b).toContain('GLB 3Dモデル');expect(JSON.stringify(doc)).toBe(before);expect(req).not.toHaveBeenCalled();expect(noop).not.toHaveBeenCalled();
 });
 it('unaccepted sidecar displays disabled dedicated control, no action or renderer claim',()=>{
  const doc=makeDocument(createDefaultProject('retail'),[],[],[]),noop=vi.fn(),req=vi.fn(async()=> '制作素材ZIP');
  const html=renderToStaticMarkup(createElement(ExportPanel,{document:doc,activeLevelId:doc.levels[0]!.id,validation:{score:100,issues:[]},requestGlb:noop,requestThreePng:noop,onImport:noop,walkthroughPackage:{show:true,ready:false,requestPackage:req}}));
  const block=html.slice(html.indexOf('data-role="walkthrough-input-package-v4"'));expect(block).toContain('disabled=""');expect(block).toContain('現在の撮影計画を確認してください。');expect(req).not.toHaveBeenCalled();expect(noop).not.toHaveBeenCalled();
 });
});
