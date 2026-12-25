import {describe,it,expect} from 'vitest';import {renderToStaticMarkup} from 'react-dom/server';import {FixtureSpecificationCard} from './FixtureSpecificationCard';import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';import {VTB20_PRESET_ID} from '../lib/fixturePlacement';
const f=()=>createFixtureFromPreset(findAssetPreset(VTB20_PRESET_ID)!,2,2);const markup=(fixture:ReturnType<typeof f>)=>renderToStaticMarkup(<FixtureSpecificationCard fixture={fixture} fixtureTypes={[]} disabled={false} onUpdate={()=>{}}/>);
describe('VT-B20 estimate vs product nominal card',()=>{
 it('shows nominal 300, front-only 350, estimated rear-inclusive 360 and no price',()=>{const s=markup(f());for(const v of ['600 × 300 × 1600 mm','600 × 350 × 1600 mm','600 × 360 × 1600 mm','D +60','後10推定','メーカー最大外形未確認','扉開閉・決済・操作','メーカー価格未確認'])expect(s).toContain(v);expect(s).toContain('固定推定参考条件一致');});
 it('edited comparable dimensions flagged and source mismatch does not show exact card',()=>{expect(markup({...f(),depth:.35})).toContain('固定推定参考条件外');expect(markup({...f(),sourceUrl:'https://example.com'})).not.toContain('fixture-vtb20-source-dimension-comparison');});
});
