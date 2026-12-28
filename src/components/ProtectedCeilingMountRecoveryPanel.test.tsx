import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import App from '../App';
import { ProtectedCeilingMountRecoveryPanel } from './ProtectedCeilingMountRecoveryPanel';
import { makeDocument }from '../lib/storage';
import { createDefaultProject } from '../data/templates';
import { createFixture } from '../data/fixtures';
afterEach(()=>vi.unstubAllGlobals());
describe('protected ceiling mount startup recovery source',()=>{
 it('renders only explicit recovery with exact raw download buttons, no destructive controls or raw preview',()=>{
  const html=renderToStaticMarkup(<ProtectedCeilingMountRecoveryPanel records={[{kind:'autosave',key:'floorplan.autosave.v4',raw:'private-original'},{kind:'snapshots',key:'floorplan.snapshots.v4',raw:'private-collection'}]}/>);
  expect(html).toContain('保存データを保護しました');expect(html).toContain('自動保存の原本をダウンロード');expect(html).toContain('復元ポイント一覧の原本をダウンロード');
  expect(html).not.toContain('private-original');expect(html).not.toContain('private-collection');expect(html).not.toContain('削除');
 });
 it('App startup with protected primary mounts recovery instead of default editor, no storage write',()=>{
  const d=makeDocument(createDefaultProject('retail'),[],[createFixture('shelf',1,1)],[]);
  const raw=JSON.stringify({...d,fixtures:[{...d.fixtures[0],ceilingMountV1:null}]},null,2);
  const getItem=vi.fn((key:string)=>key==='floorplan.autosave.v4'?raw:null);const setItem=vi.fn();vi.stubGlobal('localStorage',{getItem,setItem});
  const html=renderToStaticMarkup(<App/>);expect(html).toContain('保存データを保護しました');expect(html).not.toContain('自動保存: 待機中');expect(setItem).not.toHaveBeenCalled();expect(getItem('floorplan.autosave.v4')).toBe(raw);
 });
});
