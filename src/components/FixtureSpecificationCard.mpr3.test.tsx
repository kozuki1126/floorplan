import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {FixtureSpecificationCard} from './FixtureSpecificationCard';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {MPR3_PRESET_ID} from '../lib/fixturePlacement';
import type {Fixture} from '../types';
const f=(id:string=MPR3_PRESET_ID)=>createFixtureFromPreset(findAssetPreset(id)!,2,3);
const markup=(fixture:Fixture)=>renderToStaticMarkup(<FixtureSpecificationCard fixture={fixture} fixtureTypes={[]} disabled onUpdate={()=>{}}/>);
describe('MPR-3 dedicated source-dimension comparison card',()=>{
 it('shows catalog nominal, official registered outer, exact delta, retailer mismatch and price unverified',()=>{
  const html=markup(f());expect(html).toContain('data-role="fixture-mpr3-source-dimension-comparison"');expect(html).toContain('850 × 650 × 1700 mm');expect(html).toContain('857 × 656 × 1700 mm');
  expect(html).toContain('859 × 654.5 × 1700 mm');expect(html).toContain('旋回占有・移動・荷重・支持・施工未認証');
  expect(html).toContain('メーカー価格未確認');expect(html).not.toContain('22,880');expect(html).toContain('参考 ¥50,000');
  expect(html).toContain('固定参考条件一致');
 });
 it('keeps authored input comparison distinct from fixed outer when user edits; exact identity required',()=>{
  const html=markup({...f(),width:.850,depth:.6545});expect(html).toContain('固定参考条件外');expect(html).toContain('登録寸法との差あり');expect(html).toContain('入力 850 mm');expect(html).toContain('入力 654.5 mm');
  expect(markup({...f(),sourceUrl:'https://example.com'})).not.toContain('fixture-mpr3-source-dimension-comparison');
  expect(markup({...f(),model:'MPR-1'})).not.toContain('fixture-mpr3-source-dimension-comparison');
  expect(markup(f('storeexpress-61-753-26-4-black-wire-maxdepth'))).not.toContain('fixture-mpr3-source-dimension-comparison');
 });
});
