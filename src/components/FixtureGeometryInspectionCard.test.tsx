import { describe,expect,it } from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {FixtureGeometryInspectionCard} from './FixtureGeometryInspectionCard';
import {admitGeometryReference} from '../lib/fixtureGeometryInspection';
import {findAssetPreset,createFixtureFromPreset} from '../data/fixtureAssets';
import {fixtureTypeFromFixture} from '../data/architecture';
import {builtinAssetForPreset} from '../lib/builtinAssets';
describe('explicit independent geometry status card (not render status)',()=>{
 it('shows unchecked, explicit read-only action; blocked is non-actionable; unsupported omitted',()=>{
  const id='aicohsha-as25c-closed',asset=builtinAssetForPreset(id)!;
  const f={...createFixtureFromPreset(findAssetPreset(id)!,2,2),fixtureTypeId:'type'};
  const a=admitGeometryReference({fixtures:[f],fixtureTypes:[{...fixtureTypeFromFixture(f),id:'type',assetModelId:asset.id}],assets:[asset],levels:[{id:f.levelId,name:'Ground',elevation:0,height:3,locked:false}]},f.id,f.levelId);
  expect(a.status).toBe('eligible');
  const html=renderToStaticMarkup(<FixtureGeometryInspectionCard admission={a} contextBlock={null}/>);
  expect(html).toContain('data-geometry-reference-status="unchecked"');expect(html).toContain('登録GLB実形状を確認');expect(html).toContain('全景への反映');expect(html).not.toContain('照合済（Near）');
  const blocked=renderToStaticMarkup(<FixtureGeometryInspectionCard admission={a} contextBlock="図面表示に戻ってから確認できます"/>);
  expect(blocked).toContain('data-geometry-reference-status="blocked"');expect(blocked).not.toContain('登録GLB実形状を確認');
  expect(renderToStaticMarkup(<FixtureGeometryInspectionCard admission={{status:'unsupported'}} contextBlock={null}/>)).toBe('');
 });
});
