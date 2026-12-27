import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Inspector } from './Inspector';
import { createFixtureFromPreset, findAssetPreset } from '../data/fixtureAssets';

describe('selected fixture task-first basic placement order',()=>{
  const base=createFixtureFromPreset(findAssetPreset('ikea-sandsberg-09420394-black')!,3,4);
  const noop=()=>{};
  const markup=(readOnly:boolean,locked:boolean)=>{
    const fixture={...base,locked,x:1.0251,y:2.1002,width:1.1003,depth:.6704,rotation:30};
    return renderToStaticMarkup(<Inspector fixtureInputUnit="mm" readOnly={readOnly}
      zones={[]} fixtures={[fixture]} obstacles={[]} walls={[]} openings={[]} ceilings={[]} materials={[]}
      selection={{type:'fixture',id:fixture.id}}
      onCheckFloorFixtureDuplicate={()=>({ok:false,reason:'outside'})} onFloorFixtureDuplicate={noop}
      onSelectSupportFixture={noop} onChangeFixtureSupport={noop} onRepeatFurniture={noop}
      onUpdateZone={noop} onUpdateFixture={noop} onUpdateObstacle={noop} onUpdateWall={noop}
      onUpdateOpening={noop} onUpdateCeiling={noop} onAddFixture={noop} onAddAssetPreset={noop}
      onAddObstacle={noop} onAddWall={noop} onAddOpening={noop} onAddCeiling={noop}
      onDuplicate={noop} onDelete={noop}/>);
  };
  for(const [readOnly,locked] of [[false,false],[true,false],[false,true],[true,true]] as const){
    it(`keeps safety, one basic group and inherited guards (readOnly=${readOnly}, locked=${locked})`,()=>{
      const html=markup(readOnly,locked);
      const start=html.indexOf('aria-label="基本配置"');
      const end=html.indexOf('</fieldset>',start);
      const group=html.slice(html.lastIndexOf('<fieldset',start),end+11);
      const quick=html.indexOf('data-role="selected-fixture-quick-scope"');
      const envelope=html.indexOf('aria-label="回転後図面外形とFL"');
      expect(quick).toBeGreaterThan(-1);
      expect(quick).toBeLessThan(start);
      expect(html.slice(quick,start)).toContain('施工・安全未確認');
      expect(envelope).toBeGreaterThan(end);
      if(locked) expect(start).toBeGreaterThan(html.indexOf('id="selected-element-lock-hint"'));
      expect(html.indexOf('aria-label="床置き精密複製方向"')).toBeGreaterThan(end);
      expect(html.indexOf('<span>概算単価</span>')).toBeGreaterThan(end);
      expect(group).toContain(`aria-disabled="${readOnly||locked}"`);
      expect(group.slice(0,group.indexOf('>')).includes(' disabled')).toBe(readOnly||locked);
      const markers=['aria-label="什器寸法の入力単位"','aria-label="什器座標基準"','<span>X</span>','<span>Y</span>','<span>幅</span>','<span>奥行</span>','<span>高さ</span>','<span>名称</span>','<span>回転角度（30°刻み）</span>'];
      let pos=0;
      for(const marker of markers){
        expect(group.indexOf(marker)).toBeGreaterThanOrEqual(pos);
        expect(group.split(marker).length).toBe(2);
        pos=group.indexOf(marker)+marker.length;
      }
      for(const marker of [markers[0],markers[1],markers[8]])expect(html.split(marker).length).toBe(2);
      expect(group).not.toContain('概算単価');
      expect(group).not.toContain('精密複製方向');
    });
  }
});
