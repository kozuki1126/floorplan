import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {renderToStaticMarkup} from 'react-dom/server';
import {InspectorDiagramMeasurementDisclosure} from './InspectorDiagramMeasurementDisclosure';
import {Inspector} from './Inspector';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import type {Fixture,Wall} from '../types';
const pair={gap:.00005,relation:'separated' as const,centerDistance:2.1234,centerDx:-.2501,centerDy:.7502};
const wall={gap:0,relation:'touching' as const,wallLength:8.1234,wallThickness:.1501};
const p={id:'fixture-long-unique-01',name:'検証什器 <A>'},w={id:'wall-long-unique-02',name:'基準壁 & B'};
const render=(opts:Partial<Parameters<typeof InspectorDiagramMeasurementDisclosure>[0]>={})=>renderToStaticMarkup(
 <InspectorDiagramMeasurementDisclosure fixtureCount={3} wallCount={2} pairTarget={null} pairResult={null} wallTarget={null} wallResult={null}
   {...opts}><div aria-label="既存測定操作"><select aria-label="既存測定対象"><option>既存の全内容</option></select></div></InspectorDiagramMeasurementDisclosure>);
const summary=(h:string)=>h.slice(h.indexOf('<summary'),h.indexOf('</summary>')+10);
describe('selected fixture diagram-measurement disclosure',()=>{
 it('one native default-closed group with both eligible counts and visible original-scope safety limits',()=>{
  const h=render();expect(h).toMatch(/<details[^>]*data-role="inspector-diagram-measurement-disclosure"[^>]*>/);
  expect(h).not.toMatch(/<details[^>]*\sopen=/);
  expect(summary(h)).toContain('図面測定');expect(summary(h)).toContain('什器候補 3 ／ 壁候補 2');
  expect(summary(h)).toContain('図面外形のみ／他障害物・壁継手・開口・通行・施工安全未確認／設計変更なし');
  expect(summary(h)).not.toContain('既存測定対象');
  expect(h).toContain('aria-label="既存測定対象"');expect(h).toContain('既存の全内容');
  expect(render({fixtureCount:0,wallCount:0})).toBe('');
 });
 it('closed summary shows active pair and wall full precise results, exact source identity and nominal warning',()=>{
  const before=JSON.stringify([pair,wall,p,w]);const h=summary(render({pairTarget:p,pairResult:pair,wallTarget:w,wallResult:wall,nominalReference:true}));
  for(const text of ['検証什器 &lt;A&gt;','fixture-long-unique-01','外形最短距離 &lt; 0.1 mm ／ 離隔あり','中心間距離 2123.4 mm','中心差（対象−選択）X -250.1 / Y 750.2 mm','基準壁 &amp; B','wall-long-unique-02','壁外形までの最短距離 0 mm ／ 接触','壁の長さ / 厚さ 8123.4 / 150.1 mm','公称図面外形のみ確認。実前面突出・全占有・安全離隔は未確認です。'])expect(h).toContain(text);
  expect(JSON.stringify([pair,wall,p,w])).toBe(before);
 });
 it('shows overlap, explicitly unknown selected target and no invented stale result if target disappears',()=>{
  const h=summary(render({pairTarget:p,pairResult:{...pair,gap:0,relation:'overlapping'},wallTarget:w,wallResult:null}));
  expect(h).toContain('外形最短距離 0 mm ／ 重なり');expect(h).toContain('測定未確認');
  const stale=summary(render({pairTarget:null,pairResult:pair}));expect(stale).not.toContain('外形最短距離');expect(stale).not.toContain('fixture-long-unique-01');
 });
 it('native summary uses only Enter and Space propagation; keeps parent Escape and Tab and existing detail callbacks',()=>{
  const src=readFileSync(new URL('./InspectorDiagramMeasurementDisclosure.tsx',import.meta.url),'utf8');
  const css=readFileSync(new URL('./InspectorDiagramMeasurementDisclosure.css',import.meta.url),'utf8');
  expect(src).toContain("event.key==='Enter'||event.key===' '||event.code==='Space'");
  expect(src).not.toContain('event.preventDefault');expect(src).not.toContain("event.key==='Escape'");
  expect(css).toContain('min-height: 44px');expect(css).not.toContain('font-size');expect(css).not.toContain('overflow: hidden');
  expect(css).toContain('.inspector-diagram-measurement[open] .diagram-measurement-closed-results');
  expect(css).not.toContain('[open] .diagram-measurement-nominal');
 });
 const noop=()=>{};
 const build=()=>{
  const base=createFixtureFromPreset(findAssetPreset('tanico-tre-wt180nb')!,1,1);
  const other={...createFixtureFromPreset(findAssetPreset('tanico-tre-wt180nb')!,3,2),id:'comparison-fixture',name:'比較作業台'};
  const wall:Wall={id:'measurement-wall',name:'比較壁',levelId:base.levelId,start:{x:0,y:0},end:{x:6,y:0},thickness:.16,height:3,baseOffset:0,phase:'new',locked:false};
  return {base,other,wall};
 };
 const inspector=(fixture:Fixture,fixtures:Fixture[],walls:Wall[],readOnly=false,selectedCount=1)=>renderToStaticMarkup(<Inspector readOnly={readOnly} zones={[]} fixtures={fixtures} obstacles={[]} walls={walls} openings={[]} ceilings={[]} materials={[]} selection={{type:'fixture',id:fixture.id}} selectedCount={selectedCount} onUpdateZone={noop} onUpdateFixture={noop} onUpdateObstacle={noop} onUpdateWall={noop} onUpdateOpening={noop} onUpdateCeiling={noop} onAddFixture={noop} onAddAssetPreset={noop} onAddObstacle={noop} onAddWall={noop} onAddOpening={noop} onAddCeiling={noop} onDuplicate={noop} onDelete={noop}/>);
 it.each([false,true])('actual Inspector SSR keeps original eligible controls and warnings in %s read-only condition',readOnly=>{
  const {base,other,wall}=build(),before=JSON.stringify([base,other,wall]);
  const h=inspector(base,[base,other],[wall],readOnly);
  const start=h.indexOf('data-role="inspector-diagram-measurement-disclosure"'),end=h.indexOf('</details>',start);
  expect(start).toBeGreaterThan(-1);expect(end).toBeGreaterThan(start);
  const group=h.slice(start,end);
  expect(group).toContain('什器候補 1 ／ 壁候補 1');
  for(const item of ['aria-label="什器間の図面測定"','aria-label="測定対象什器"','value="comparison-fixture"','同階床置きのみ','aria-label="什器と壁の図面測定"','aria-label="測定対象壁"','value="measurement-wall"','壁継手・開口・通行や施工安全性は確認せず'])expect(group).toContain(item);
  expect(h.match(/aria-label="測定対象什器"/g)).toHaveLength(1);expect(h.match(/aria-label="測定対象壁"/g)).toHaveLength(1);
  expect(JSON.stringify([base,other,wall])).toBe(before);
 });
 it('absence and multiselection keep previous no-measurement DOM; one source type remains valid',()=>{
  const {base,other,wall}=build();
  expect(inspector(base,[base],[])).not.toContain('inspector-diagram-measurement-disclosure');
  expect(inspector(base,[base,other],[wall],false,2)).not.toContain('inspector-diagram-measurement-disclosure');
  const wallOnly=inspector(base,[base],[wall]);expect(wallOnly).toContain('什器候補 0 ／ 壁候補 1');expect(wallOnly).not.toContain('aria-label="測定対象什器"');
  const pairOnly=inspector(base,[base,other],[]);expect(pairOnly).toContain('什器候補 1 ／ 壁候補 0');expect(pairOnly).not.toContain('aria-label="測定対象壁"');
 });
});
