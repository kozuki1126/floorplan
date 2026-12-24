import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {createFixture} from '../data/fixtures';
import {fixturePolygon} from '../lib/geometry';
import {projectFixturePairThumbnail,FixturePairMeasurementThumbnail} from './FixturePairMeasurementThumbnail';
const a={...createFixture('fridge',1,2),id:'source-sameid',name:'同名の什器',width:.423,depth:.4745,rotation:37.125};
const b={...a,id:'target-sameid',x:2.5,y:3,rotation:0};
describe('fixture pair geometric reference thumbnail',()=>{
 it('preserves actual rotated polygon geometry with a common finite uniform scale',()=>{
  const p=projectFixturePairThumbnail(a,b)!;expect(p.sourcePoints).toHaveLength(4);expect(p.targetPoints).toHaveLength(4);
  for(const pts of [p.sourcePoints,p.targetPoints])for(const q of pts){expect(q.x).toBeGreaterThanOrEqual(16-1e-8);expect(q.x).toBeLessThanOrEqual(240+1e-8);expect(q.y).toBeGreaterThanOrEqual(16-1e-8);expect(q.y).toBeLessThanOrEqual(128+1e-8);}
  const world=fixturePolygon(a);expect(Math.hypot(p.sourcePoints[0].x-p.sourcePoints[1].x,p.sourcePoints[0].y-p.sourcePoints[1].y)/p.scale).toBeCloseTo(Math.hypot(world[0].x-world[1].x,world[0].y-world[1].y),12);
  expect((p.targetCenter.x-p.sourceCenter.x)/p.scale).toBeCloseTo(b.x-a.x,12);
  expect((p.targetCenter.y-p.sourceCenter.y)/p.scale).toBeCloseTo(b.y-a.y,12);
 });
 it('fails closed on invalid geometry and handles coincident, tiny gap and extreme aspect references',()=>{
  expect(projectFixturePairThumbnail(a,a)).toBeNull();expect(projectFixturePairThumbnail({...a,width:0},b)).toBeNull();expect(projectFixturePairThumbnail({...a,rotation:NaN},b)).toBeNull();
  expect(projectFixturePairThumbnail(a,{...a,id:b.id,rotation:90})?.coincident).toBe(true);
  expect(projectFixturePairThumbnail({...a,rotation:0},{...b,x:a.x+a.width+.00005,y:a.y})).toBeTruthy();
  expect(projectFixturePairThumbnail(a,{...b,x:1e9,y:a.y})).toBeTruthy();
 });
 it('shows full disambiguating IDs, distinct outlines/center markers, and honest center-line caveats',()=>{
  const markup=renderToStaticMarkup(<FixturePairMeasurementThumbnail source={a} target={b}/>);
  expect(markup).toContain('measurement-source-outline');expect(markup).toContain('measurement-target-outline');expect(markup).toContain('measurement-center-line');
  expect(markup).toContain('source-sameid');expect(markup).toContain('target-sameid');expect(markup).toContain('外形最短距離線ではありません');expect(markup).toContain('周囲の障害物は表示しません');
 });
});
