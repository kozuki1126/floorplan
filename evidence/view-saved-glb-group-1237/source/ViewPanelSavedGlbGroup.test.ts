import {createElement,type ComponentProps} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it,vi} from 'vitest';
import {createInitialDocument} from '../lib/storage';
import {ViewPanel} from './ViewPanel';

type Props=ComponentProps<typeof ViewPanel>;
const builtin:Props['assets'][number]={id:'builtin-hoshizaki-hr75bt3-0.1.0-near-705859afede9',name:'HR-75BT3（組込・実寸独自モデル）',storageKey:'builtin:hoshizaki-hr75bt3-0.1.0-near-705859afede9',mimeType:'model/gltf-binary',byteLength:268784,updatedAt:'2026-12-23T00:00:00.000Z'};
const local:Props['assets'][number]={id:'local-model',name:'ローカル参考モデル.glb',storageKey:'blob-model',mimeType:'model/gltf-binary',byteLength:12345,updatedAt:'2026-01-01T00:00:00Z'};
const image:Props['assets'][number]={id:'survey',name:'survey.png',storageKey:'blob-survey',mimeType:'image/png',byteLength:321,updatedAt:'2026-01-01T00:00:00Z'};
function fixture(){
 const d=createInitialDocument(),noop=vi.fn();
 const props:Props={project:d.project,levels:d.levels,verticalConnections:d.verticalConnections,activeLevelId:d.levels[0]!.id,onActiveLevel:noop,assets:[builtin,local,image],
 underlays:[{id:'underlay-1',name:'survey-reference.png',levelId:d.levels[0]!.id,assetModelId:image.id,x:0,y:0,scale:1,rotation:0,opacity:.5,visible:true,locked:false}],
 settings:d.viewSettings,onUpdate:noop,onTemplate:noop,onImportAsset:vi.fn().mockResolvedValue(undefined),modelImportDisabled:false,selectedFixtureName:'選択中の冷蔵庫',selectedFixtureAssetId:builtin.id,assetUsage:{[builtin.id]:{currentReferences:1,recoveryReferences:2},[local.id]:{currentReferences:0,recoveryReferences:3},[image.id]:{currentReferences:4,recoveryReferences:5}},
 onAssignModelAsset:noop,onDeleteModelAsset:vi.fn().mockResolvedValue(false),onUpdateUnderlay:noop,onDeleteUnderlay:noop,onAddLevel:noop,onUpdateLevel:noop,onAddVerticalConnection:noop,onUpdateVerticalConnection:noop,onDeleteVerticalConnection:noop};
 return {props,noop,before:JSON.stringify({d,assets:props.assets,underlays:props.underlays,assetUsage:props.assetUsage})};
}
function library(html:string){
 const a=html.indexOf('<div class="model-asset-library"'),b=html.indexOf('</ul></div>',a);
 expect(a).toBeGreaterThan(0);expect(b).toBeGreaterThan(a);return html.slice(a,b+'</ul></div>'.length);
}
describe('Saved GLB group: viewing 2D only, no editable action regressions',()=>{
 it('starts closed with all essential status and keeps every original row, source warning and underlay outside',()=>{
  const {props,noop}=fixture(),before=JSON.stringify(props),html=renderToStaticMarkup(createElement(ViewPanel,{...props,readOnly:true,viewMode:'plan'}));
  const a=html.indexOf('data-role="view-saved-glb-group"'),b=html.indexOf('</summary>',a);
  expect(a).toBeGreaterThan(0);expect(b).toBeGreaterThan(a);
  const tag=html.match(/<details[^>]*data-role="view-saved-glb-group"[^>]*>/)?.[0]??'';
  expect(tag).not.toContain('open=""');
  const summary=html.slice(a,b);
  for(const x of ['保存済みGLB（2）','閲覧・割当／削除不可','内蔵 1件・外観未認証','参照保護 2件（現在・履歴／保存）','割当先: 選択中の冷蔵庫','割当中: '+builtin.name])expect(summary).toContain(x);
  expect(summary).not.toContain('<button');expect(summary).not.toContain('<input');
  const full=library(html);
  expect(full).toBe(library(renderToStaticMarkup(createElement(ViewPanel,{...props,readOnly:true,viewMode:'three'}))));
  expect(full).toBe(library(renderToStaticMarkup(createElement(ViewPanel,{...props,readOnly:true,viewMode:'split'}))));
  expect(full.match(/data-asset-id=/g)).toHaveLength(2);expect(full.indexOf(builtin.id)).toBeLessThan(full.indexOf(local.id));
  expect(full).toContain('現在参照 1 · 履歴/保存参照 2');expect(full).toContain('現在参照 0 · 履歴/保存参照 3');
  expect(full).toContain('内蔵・外観未認証');expect(full).toContain('現在の配置、Undo/Redo履歴、またはスナップショットで参照中です');
  expect(full.match(/<button[^>]*disabled=""/g)).toHaveLength(4);
  expect(html.indexOf('asset-import-actions')).toBeLessThan(a);
  expect(html.slice(html.indexOf(full)+full.length)).toMatch(/^<\/details><div class="underlay-card"/);
  expect(html).toContain('survey-reference.png');expect(noop).not.toHaveBeenCalled();expect(JSON.stringify(props)).toBe(before);
 });
 it.each([undefined,'plan','three','split'] as const)('never hides editable available direct assignment and deletion in %s',viewMode=>{
  const {props}=fixture();const p={...props,assetUsage:{},readOnly:false,selectedFixtureAssetId:undefined};
  const html=renderToStaticMarkup(createElement(ViewPanel,{...p,viewMode}));
  expect(html).not.toContain('data-role="view-saved-glb-group"');
  expect(library(html)).toBe(library(renderToStaticMarkup(createElement(ViewPanel,p))));
  expect(library(html).match(/data-role="model-asset-direct-actions"/g)).toHaveLength(2);
  expect(library(html)).not.toMatch(/<button[^>]*disabled=""/);
 });
 it.each([undefined,'three','split'] as const)('read-only legacy mode %s has no new group',viewMode=>{
  const {props}=fixture();const html=renderToStaticMarkup(createElement(ViewPanel,{...props,readOnly:true,viewMode}));
  expect(html).not.toContain('data-role="view-saved-glb-group"');
  expect(library(html).match(/data-asset-id=/g)).toHaveLength(2);
 });
 it.each([0,1])('read-only plan with %s binary assets keeps legacy empty/single scope',count=>{
  const {props}=fixture();const html=renderToStaticMarkup(createElement(ViewPanel,{...props,readOnly:true,viewMode:'plan',assets:[...props.assets.slice(0,count),image]}));
  expect(html).not.toContain('data-role="view-saved-glb-group"');
  expect(library(html)).toContain('保存済みGLB（'+count+'）');
 });
 it('reports missing assignment as unknown, never falsely marks a missing asset assigned',()=>{
  const {props}=fixture();const html=renderToStaticMarkup(createElement(ViewPanel,{...props,selectedFixtureAssetId:'missing-model',readOnly:true,viewMode:'plan'}));
  expect(html).toContain('割当GLB未確認');
  expect(html.slice(html.indexOf('data-role="view-saved-glb-group"'),html.indexOf('</summary>',html.indexOf('data-role="view-saved-glb-group"')))).not.toContain('割当中:');
 });
});
