import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { Inspector } from './Inspector';
import { createFixtureFromPreset, findAssetPreset } from '../data/fixtureAssets';

describe('selected fixture task-first basic placement order',()=>{
  const base=createFixtureFromPreset(findAssetPreset('ikea-sandsberg-09420394-black')!,3,4);
  const noop=()=>{};
  const markup=(readOnly:boolean,locked:boolean,supported=false)=>{
    const table=createFixtureFromPreset(findAssetPreset('tanico-tre-wt180nb')!,3,4);
    const standalone={...base,locked,x:1.0251,y:2.1002,width:1.1003,depth:.6704,rotation:30};
    const fixture=supported?{...createFixtureFromPreset(findAssetPreset('maruzen-m822e')!,3,4),supportFixtureId:table.id,locked}:standalone;
    return renderToStaticMarkup(<Inspector fixtureInputUnit="mm" readOnly={readOnly}
      zones={[]} fixtures={supported?[table,fixture]:[fixture]} obstacles={[]} walls={[]} openings={[]} ceilings={[]} materials={[]}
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
      const markers=['aria-label="什器寸法の入力単位"','aria-label="什器座標基準"','<span>X</span>','<span>Y</span>','<span>幅</span>','<span>奥行</span>','<span>高さ</span>','<span>回転角度（30°刻み）</span>','<span>名称</span>'];
      let pos=0;
      for(const marker of markers){
        expect(group.indexOf(marker)).toBeGreaterThanOrEqual(pos);
        expect(group.split(marker).length).toBe(2);
        pos=group.indexOf(marker)+marker.length;
      }
      for(const marker of [markers[0],markers[1],markers[7],markers[8]])expect(html.split(marker).length).toBe(2);
      expect(group.match(/data-role="selected-fixture-pose-grid"/g)).toHaveLength(1);
      expect(group.match(/data-role="basic-fixture-angle-input"/g)).toHaveLength(1);
      const gridStart=group.indexOf('data-role="selected-fixture-pose-grid"');
      const angle=group.match(/<input[^>]*data-role="basic-fixture-angle-input"[^>]*>/)?.[0]??'';
      expect(angle).toContain('aria-label="回転角度（30°刻み）"');
      expect(angle).toContain('value="30"');
      expect(angle.includes(' disabled')).toBe(readOnly||locked);
      expect(group.slice(gridStart)).toMatch(/<label class="field selected-fixture-pose-angle">[\s\S]*?data-role="basic-fixture-angle-input"[\s\S]*?<\/label><\/div><label class="field"><span>名称<\/span>/);
      expect(group).toContain('X/Yは回転前の左上基準。中心');
      expect(group).not.toContain('概算単価');
      expect(group).not.toContain('精密複製方向');
    });
  }
  it('keeps grounded support angle disabled in the paired pose row',()=>{
    const html=markup(false,false,true);
    expect(html).toContain('支持什器を選択');
    const angle=html.match(/<input[^>]*data-role="basic-fixture-angle-input"[^>]*>/)?.[0]??'';
    expect(angle).toContain(' disabled');
    expect(angle).toContain('aria-label="回転角度（30°刻み）"');
    expect(angle).toContain('value="0"');
  });
});
