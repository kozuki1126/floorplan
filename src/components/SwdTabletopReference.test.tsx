import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {FloorplanDocument} from '../types';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {NOODLE_RAMEN_SOURCE_VERSIONS} from '../lib/noodlePlanningComparison';
import {openSwdReferenceSession,evaluateSwdReference} from '../lib/swd15aTabletopReference';
import {parseSwdReferenceFields,SwdTabletopReference,SwdTabletopResult} from './SwdTabletopReference';
async function load(id:string):Promise<FloorplanDocument>{
 let doc:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return !!doc;})).toBe(true);
 if(!doc)throw Error('sample not loaded');return doc;
}
describe('SWD15A isolated tabletop reference, not persisted or admitted',()=>{
 it.each(Object.keys(NOODLE_RAMEN_SOURCE_VERSIONS))('source %s: collapsed blank explicit host/pose by default',async id=>{
  const doc=await load(id),raw=JSON.stringify(doc),html=renderToStaticMarkup(<SwdTabletopReference doc={doc} levelId="level_ground"/>);
  expect(html).toMatch(/<details class="swd-ref" data-role="swd-tabletop-reference">/);
  expect(html).toContain('SWD15A・作業台上の参考配置');expect(html).toContain('選択してください');
  expect(html).toContain('fixture-'+id+'-prep');expect(html).toContain('330×355×550');expect(html).toContain('379×378×560');expect(html).toContain('有効14L｜レバー式');
  expect(html).toContain('class="swd-ref-task"');expect(html).toContain('class="swd-ref-editor"');expect(html).toContain('class="swd-ref-preview"');expect(html).toContain('https://cd.n-sen.com/catalog.pdf#page=17');
  expect(html).toContain('実支持・荷重・温度・給排水・施工未確認');expect(html).toContain('この画面内だけの参考');
  expect(html).toContain('disabled=""');expect(html).toContain('data-swd-status="host-not-selected"');
  expect(html).not.toContain('data-swd-model-outline');expect(html).not.toContain('data-swd-preview-confirmed');expect(html).not.toContain('GLB');
  expect(JSON.stringify(doc)).toBe(raw);
 });
 it('wrong source, edited geometry and wrong level absent',async()=>{
  const doc=await load('ramen-quick');
  expect(renderToStaticMarkup(<SwdTabletopReference doc={doc} levelId="level_upper"/>)).toBe('');
  doc.fixtures[0].x+=.01;
  expect(renderToStaticMarkup(<SwdTabletopReference doc={doc} levelId="level_ground"/>)).toBe('');
  expect(renderToStaticMarkup(<SwdTabletopReference doc={await load('bakery-mixer-line')} levelId="level_ground"/>)).toBe('');
 });
 it('strict decimal field parse, no hidden zero defaults',()=>{
  expect(parseSwdReferenceFields({u:'',v:'300',angle:'0'})).toBeNull();
  expect(parseSwdReferenceFields({u:'900.1',v:'300.2',angle:'30.1'})).toEqual({uMm:900.1,vMm:300.2,rotationDeg:30.1});
  expect(parseSwdReferenceFields({u:'0x10',v:'300',angle:'0'})?.uMm).toBeNaN();
 });
 it('actual central arithmetic visible and negative margin visible; no support or placement claim',async()=>{
  const doc=await load('ramen-quick'),s=openSwdReferenceSession(doc,'level_ground');
  if(s.state!=='ready-for-explicit-selection')throw Error('source changed');
  const input={selectedHostId:s.session.eligibleHostId,pose:{uMm:900,vMm:300,rotationDeg:0},acknowledgedReferenceOnly:true};
  const result=evaluateSwdReference(doc,'level_ground',s.session,input),text=renderToStaticMarkup(<SwdTabletopResult result={result}/>);
  for(const str of ['710.5 / 710.5 mm','111 / 111 mm','850 / 1,410 mm','0 / 0 件','図上の正の外形重複なし','作業・保守離隔ではありません'])expect(text).toContain(str);
  const outside=renderToStaticMarkup(<SwdTabletopResult result={evaluateSwdReference(doc,'level_ground',s.session,{...input,pose:{uMm:189.4,vMm:189,rotationDeg:0}})}/>);
  expect(outside).toContain('天板参考外形から突出');expect(outside).toContain('-0.1');
 });
});
