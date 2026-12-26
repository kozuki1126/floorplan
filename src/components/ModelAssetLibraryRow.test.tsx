import {createElement, type ComponentProps} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it,vi} from 'vitest';
import {ModelAssetLibraryRow,modelAssetRowAdmission} from './ModelAssetLibraryRow';

type Props=ComponentProps<typeof ModelAssetLibraryRow>;
const imported:Props['asset']={id:'model',name:'Long-model-全ての名称を表示.glb',storageKey:'blob-model',mimeType:'model/gltf-binary',byteLength:12345,updatedAt:'2026-01-01T00:00:00Z'};
const builtin:Props['asset']={id:'builtin-hoshizaki-hr75bt3-0.1.0-near-705859afede9',name:'HR-75BT3（組込・実寸独自モデル）',storageKey:'builtin:hoshizaki-hr75bt3-0.1.0-near-705859afede9',mimeType:'model/gltf-binary',byteLength:268784,updatedAt:'2026-12-23T00:00:00.000Z'};
const defaults:Props={asset:imported,sizeLabel:'12 KB',usage:{currentReferences:1,recoveryReferences:2},readOnly:false,busy:false,selectedFixtureName:undefined,modelImportDisabled:false,assigned:false,onAssign:vi.fn(),onDelete:vi.fn()};
const row=(p:Partial<Props>={})=>renderToStaticMarkup(createElement(ModelAssetLibraryRow,{...defaults,...p}));
const detail=(markup:string)=>markup.match(/<details[^>]*>[\s\S]*?<\/details>/)?.[0]??'';
const direct=(markup:string)=>markup.match(/<div[^>]*data-role="model-asset-direct-actions"[^>]*>[\s\S]*?<\/div>/)?.[0]??'';

describe('compact saved GLB rows',()=>{
  it('exhaustively preserves predecessor disabled predicates and only folds idle unavailable actions',()=>{
    for(const readOnly of [false,true])
      for(const busy of [false,true])
        for(const selectedFixtureName of [undefined,'','target'])
          for(const modelImportDisabled of [false,true])
            for(const assigned of [false,true])
              for(const currentReferences of [0,1])
                for(const recoveryReferences of [0,2]){
                  const a={readOnly,busy,selectedFixtureName,modelImportDisabled,assigned,usage:{currentReferences,recoveryReferences}};
                  const g=modelAssetRowAdmission(a);
                  const oldAssign=readOnly||busy||!selectedFixtureName||modelImportDisabled||assigned;
                  const oldDelete=readOnly||busy||currentReferences+recoveryReferences>0;
                  expect(g.assignDisabled).toBe(oldAssign);
                  expect(g.deleteDisabled).toBe(oldDelete);
                  expect(g.assignUnavailable).toBe(readOnly||!selectedFixtureName||modelImportDisabled||assigned);
                  expect(g.deleteUnavailable).toBe(readOnly||currentReferences+recoveryReferences>0);
                  expect(g.collapseUnavailable).toBe(g.assignUnavailable&&g.deleteUnavailable);
                }
  });
  it('keeps full row identity, current and recovery counters, and native disabled actions in one closed disclosure',()=>{
    const markup=row({asset:builtin,assigned:true,selectedFixtureName:'既存割当先',sizeLabel:'262 KB'});
    const d=detail(markup);
    expect(d).toMatch(/^<details[^>]*data-role="model-asset-unavailable-disclosure"/);
    expect(d.match(/^<details[^>]*>/)?.[0]).not.toMatch(/\bopen(?:=|\s|>)/);
    const summary=d.match(/<summary>[\s\S]*?<\/summary>/)?.[0]??'';
    expect(summary).toContain(builtin.name);
    expect(summary).toContain('内蔵・外観未認証');
    expect(summary).toContain('割当中');
    expect(summary).toContain('現在参照 1 · 履歴/保存参照 2');
    expect(summary).not.toContain('262 KB');
    expect(d).toContain('262 KB');
    expect(d).toContain('選択中の什器へ割り当て済みです');
    expect(d).toContain('現在の配置、Undo/Redo履歴、またはスナップショットで参照中です');
    expect(d.match(/<button[^>]*disabled=""/g)).toHaveLength(2);
    expect(d).toContain('登録解除</button>');
    expect(direct(markup)).toBe('');
    expect(defaults.onAssign).not.toHaveBeenCalled();expect(defaults.onDelete).not.toHaveBeenCalled();
  });
  it('assignment stays one direct native button when eligible and recovery-only delete stays folded',()=>{
    const markup=row({selectedFixtureName:'選択済',usage:{currentReferences:0,recoveryReferences:3}});
    expect(direct(markup)).toContain('選択什器へ割当</button>');
    expect(direct(markup)).toContain(`aria-label="選択什器へ割当：${imported.name} → 選択済"`);
    expect(direct(markup)).not.toContain('disabled=""');
    expect(detail(markup)).not.toContain('選択什器へ割当</button>');
    expect(detail(markup)).toMatch(/<button[^>]*class="text-danger"[^>]*disabled=""/);
    expect(detail(markup)).toContain('履歴/保存参照 3');
  });
  it('unreferenced deletion stays direct even without selection; builtin and imported labels differ but actions are native',()=>{
    for(const asset of [imported,builtin]){
      const markup=row({asset,usage:{currentReferences:0,recoveryReferences:0}});
      const action=direct(markup);
      expect(action).toContain(asset===builtin?'登録解除</button>':'削除</button>');
      expect(action).not.toContain('disabled=""');
      expect(detail(markup)).toContain('割り当て先の什器を選択してください');
      expect(detail(markup)).not.toContain('class="text-danger"');
    }
  });
  it('two idle eligible actions stay direct through transient busy, without adding or moving a disclosure',()=>{
    const p={selectedFixtureName:'選択済',usage:{currentReferences:0,recoveryReferences:0}};
    expect(detail(row(p))).toBe('');
    expect(direct(row(p)).match(/<button/g)).toHaveLength(2);
    expect(detail(row({...p,busy:true}))).toBe('');
    expect(direct(row({...p,busy:true})).match(/<button[^>]*disabled=""/g)).toHaveLength(2);
  });
  it('readonly, lock, and assigned gates retain plaintext reasons in the disclosure',()=>{
    expect(detail(row({readOnly:true,selectedFixtureName:'選択済',usage:{currentReferences:0,recoveryReferences:0}}))).toContain('閲覧モードでは削除不可');
    expect(detail(row({readOnly:true}))).toContain('閲覧モードでは割当不可');
    expect(detail(row({modelImportDisabled:true,selectedFixtureName:'選択済'}))).toContain('選択中の什器または階のロックを解除してください');
    expect(detail(row({assigned:true,selectedFixtureName:'選択済'}))).toContain('選択中の什器へ割り当て済みです');
  });
});
