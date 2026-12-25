import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { FixturePlacementModeControls } from './FixturePlacementModeControls';

const noop=()=>{};
describe('basic placement native mode choices',()=>{
  for(const unit of ['m','mm'] as const)for(const anchor of ['corner','center'] as const){
    it(`preserves exactly two native groups, ${unit} / ${anchor}`,()=>{
      const html=renderToStaticMarkup(<FixturePlacementModeControls unit={unit} anchor={anchor} onChangeUnit={noop} onChangeAnchor={noop}/>);
      expect(html.match(/role="radiogroup"/g)).toHaveLength(2);
      expect(html).toContain('aria-label="什器寸法の入力単位"');
      expect(html).toContain('aria-label="什器座標基準"');
      expect(html).not.toContain('<select');
      const radios=html.match(/<input\b[^>]*type="radio"[^>]*>/g)??[];
      expect(radios).toHaveLength(4);
      const names=radios.map(r=>r.match(/name="([^"]+)"/)?.[1]);
      expect(names[0]).toBeTruthy();expect(names[0]).toBe(names[1]);
      expect(names[2]).toBeTruthy();expect(names[2]).toBe(names[3]);expect(names[0]).not.toBe(names[2]);
      expect(radios.filter(r=>r.includes('checked=""')).map(r=>r.match(/value="([^"]+)"/)?.[1])).toEqual([unit,anchor]);
      for(const label of ['m（メートル）','mm（ミリメートル）','回転前左上（既定）','中心（幅・奥行変更時も固定）']){
        expect(html).toContain('aria-label="'+label+'"');
        expect(html).toContain('title="'+label+'"');
      }
      expect(html).toContain('数値のみは選択単位。m・cm・mmと四則演算も可。座標入力はグリッド間隔に依存しません。');
    });
  }
  it('keeps group names unique across component instances and native fieldset disabled inheritance',()=>{
    const html=renderToStaticMarkup(<fieldset disabled><FixturePlacementModeControls unit="m" anchor="corner" onChangeUnit={noop} onChangeAnchor={noop}/><FixturePlacementModeControls unit="mm" anchor="center" onChangeUnit={noop} onChangeAnchor={noop}/></fieldset>);
    expect(html.startsWith('<fieldset disabled=""')).toBe(true);
    const names=[...html.matchAll(/<input\b[^>]*name="([^"]+)"[^>]*>/g)].map(m=>m[1]);
    expect(names).toHaveLength(8);expect(new Set(names).size).toBe(4);
  });
});
