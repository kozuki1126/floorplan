import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {FloorplanDocument} from '../types';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {UDS_BAKERY_ORIGINS,openUdsReferenceSession,evaluateUdsReference,type UdsReferenceResult} from '../lib/uds211w10TabletopReference';
import {parseUdsReferenceFields,UdsTabletopReference,UdsTabletopResult} from './UdsTabletopReference';
async function load(id:string):Promise<FloorplanDocument>{
 let doc:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return !!doc;})).toBe(true);
 if(!doc)throw Error('sample not loaded');return doc;
}
describe('UDS-211W-10 source-bound reference UI only',()=>{
 it.each(Object.keys(UDS_BAKERY_ORIGINS))('original %s: one closed disclosure, blank host/pose and no model outline or writes',async id=>{
  const doc=await load(id),before=JSON.stringify(doc),html=renderToStaticMarkup(<UdsTabletopReference doc={doc} levelId="level_ground"/>);
  expect(html).toMatch(/<details class="swd-ref" data-role="uds-tabletop-reference">/);
  expect(html).toContain('UDS-211W-10・既登録秤の参考配置');
  for(const text of ['248×270×168 mm','168～175 mm','メーカー資料：10kg','支持・荷重・計量・衛生・施工未認証','元の秤要求は未配置','選択してください','fixture-'+id+'-prep2','1800×600×850 mm','https://www.yamato-scale.co.jp/products/50064/','画面内だけの参考','参照試験JSONにも含めません','調整高さの差7 mm・可動未実装'])expect(html).toContain(text);
  expect(html).toContain('disabled=""');expect(html).toContain('data-uds-status="host-not-selected"');
  expect(html).not.toContain('data-uds-model-outline');expect(html).not.toContain('data-uds-preview-confirmed');
  expect(html).not.toContain('GLB');expect(JSON.stringify(doc)).toBe(before);
 });
 it('wrong original source, stale geometry/host identity and wrong level absent',async()=>{
  const doc=await load('bakery');expect(renderToStaticMarkup(<UdsTabletopReference doc={doc} levelId="level_upper"/>)).toBe('');
  const edited=structuredClone(doc);edited.fixtures[0].x+=.0001;
  expect(renderToStaticMarkup(<UdsTabletopReference doc={edited} levelId="level_ground"/>)).toBe('');
  doc.fixtures.find(f=>f.id==='fixture-bakery-prep2')!.manufacturer='other';
  expect(renderToStaticMarkup(<UdsTabletopReference doc={doc} levelId="level_ground"/>)).toBe('');
  expect(renderToStaticMarkup(<UdsTabletopReference doc={await load('ramen-quick')} levelId="level_ground"/>)).toBe('');
 });
 it('only decimal, exact 0.1mm/degree valid, blank and malformed fields not interpreted as zero',()=>{
  expect(parseUdsReferenceFields({u:'900.1',v:'300.2',angle:'30.1'})).toEqual({uMm:900.1,vMm:300.2,rotationDeg:30.1});
  for(const fields of [{u:'',v:'300',angle:'0'},{u:'0x10',v:'300',angle:'0'},{u:'900.01',v:'300',angle:'0'},{u:'900',v:'300',angle:'360'},{u:'900',v:'300',angle:'0.01'},{u:'900',v:'NaN',angle:'0'}])expect(parseUdsReferenceFields(fields)).toBeNull();
 });
 it('central values and upper source height are separately visible; overhang and source-upper-only warning distinct',async()=>{
  const doc=await load('bakery'),s=openUdsReferenceSession(doc,'level_ground');
  if(s.state!=='ready-for-explicit-selection')throw Error('source changed');
  const input={selectedHostId:s.session.eligibleHostId,pose:{uMm:900,vMm:300,rotationDeg:0},acknowledgedReferenceOnly:true};
  const result=evaluateUdsReference(doc,'level_ground',s.session,input);
  if(result.state!=='reference-only')throw Error('geometry missing');
  const text=renderToStaticMarkup(<UdsTabletopResult result={result}/>);
  for(const v of ['776 / 776 mm','165 / 165 mm','850 / 1,018 mm','資料調整高上端（別）','1,025 mm','0 / 0 / 0 件','図上の正の外形重複なし','作業・保守離隔ではありません'])expect(text).toContain(v);
  const outside=renderToStaticMarkup(<UdsTabletopResult result={evaluateUdsReference(doc,'level_ground',s.session,{...input,pose:{uMm:123.9,vMm:135,rotationDeg:0}})}/>);
  expect(outside).toContain('天板参考外形から突出');expect(outside).toContain('-0.1');
  // Presentation-only diagnostic fixture, NOT a rendered original sample or compliance result.
  const upper:UdsReferenceResult={...result,diagnostics:'source-upper-height-conflict',sourceUpperOnlyConflicts:['test-peer'],mayRecordReference:false};
  const warning=renderToStaticMarkup(<UdsTabletopResult result={upper}/>);
  expect(warning).toContain('資料上限高さで図上干渉あり');expect(warning).toContain('0 / 1 / 0 件');expect(warning).toContain('資料上限のみ干渉：test-peer');
 });
});
