import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {ThreeOperationGuide,threeOperationGuideCopy,type ThreeOperationGuideInput} from './ThreePreview';
const base:ThreeOperationGuideInput={cameraPreset:'iso',interactionMode:'viewing',effectiveLod:'fast',fixtureCount:11,levelCount:1,levelDisplayMode:'active-only',readOnly:true,transformMode:'move'};
describe('3D bottom operation guide is presentation only',()=>{
 it('viewing retains full old shortcut description ID, short mode/lock status, explicit 44px guide',()=>{
  const copy=threeOperationGuideCopy(base);expect(copy.full).toBe('閲覧モード · 軽量 / 矢印:パン / Q・E:回転 / +・−:ズーム / Home:リセット / N・P:要素選択 / 読取専用');expect(copy.primary).toBe('閲覧・編集保護｜軽量');
  const html=renderToStaticMarkup(<ThreeOperationGuide {...base}/>);expect(html).toContain('id="three-keyboard-help" class="sr-only"');expect(html).toContain(copy.full);expect(html).toContain('data-three-operation-state="true"');expect(html).toContain(copy.primary);expect(html).toContain('aria-label="3D操作ガイド"');expect(html).toContain('min-height:44px');expect(html).toContain('aria-label="3D操作ガイドの詳細"');expect(html).not.toMatch(/<details[^>]*\bopen(?:=|\s|>)/);
 });
 it('editing move/rotate and level lock remain explicit without changing keyboard/drag copy',()=>{
  const move=threeOperationGuideCopy({...base,interactionMode:'editing',readOnly:false});expect(move.primary).toBe('編集｜軽量固定');expect(move.secondary).toBe('移動');expect(move.full).toContain('ドラッグ:移動');
  const rotate=threeOperationGuideCopy({...base,interactionMode:'editing',readOnly:false,transformMode:'rotate'});expect(rotate.secondary).toBe('回転30°');expect(rotate.full).toContain('ドラッグ:30°回転');
  const locked=threeOperationGuideCopy({...base,interactionMode:'editing',readOnly:true});expect(locked.primary).toBe('階ロック・読取専用｜軽量固定');expect(locked.full).toContain('読取専用');expect(locked.secondary).not.toContain('移動');
 });
 it('walk and multiple-level auto-light state keep precise shortcut and authored display mode',()=>{
  const copy=threeOperationGuideCopy({...base,cameraPreset:'walk',fixtureCount:1000,levelCount:2,levelDisplayMode:'ghost'});expect(copy.full).toBe('閲覧モード · 軽量 / キャンバスにフォーカスしてWASD/矢印:歩行（Shiftで速歩） / N・P:要素選択');expect(copy.secondary).toBe('歩行｜階:ゴースト｜自動1000件');
  expect(threeOperationGuideCopy({...base,effectiveLod:'detailed',levelCount:3,levelDisplayMode:'all'}).full).toContain('閲覧モード · 詳細 / 階:全表示');
 });
 it('tenant concept route retains original non-interactive note, not a new operable button',()=>{
  const html=renderToStaticMarkup(<ThreeOperationGuide {...base} legacy/>);expect(html).toContain('id="three-keyboard-help" class="three-overlay-note"');expect(html).toContain(threeOperationGuideCopy(base).full);expect(html).not.toContain('data-three-operation-guide');expect(html).not.toContain('<details');
 });
});
