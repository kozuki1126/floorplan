import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import type {FloorplanDocument} from '../types';
import {CHECKOUT1675_ORIGINS,CHECKOUT1675_STOCK,checkout1675ShowcaseReference} from '../lib/checkout1675ShowcaseReference';
import {Checkout1675ShowcaseReference} from './Checkout1675ShowcaseReference';
import {Checkout1800Reference} from './Checkout1800Reference';
async function load(id:string):Promise<FloorplanDocument>{
 let doc:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,s=>{doc=parseDocument(s);return doc!==null;})).toBe(true);
 if(!doc)throw Error(id);return doc;
}
describe('exact source-only 61-142-6-3 under existing checkout disclosure',()=>{
 it.each(CHECKOUT1675_ORIGINS)('adopts only arithmetic for original CVS %s',async id=>{
  const doc=await load(id),before=JSON.stringify(doc);
  const r=checkout1675ShowcaseReference(doc,'level_ground');
  expect(r).toMatchObject({state:'source-arithmetic-only',sampleId:id,reservationMm:[1700,650],differenceMm:[25,50],previous1800DifferenceMm:[-100,50],placement:null,fulfillsDemand:false,admitsFixture:false,contributesToBudget:false});
  expect(CHECKOUT1675_STOCK).toMatchObject({sku:'61-142-6-3',nominalMm:[1675,600,900],closedModelMm:[1675,600,900],sourcePriceExTaxYen:134000,actualMaximumEnvelopeMm:null,registered:false,wholeVisualState:'HOLD',isolatedRawWebglState:'PASS',applicationRenderer:'not-assessed'});
  const html=renderToStaticMarkup(<Checkout1800Reference doc={doc} levelId="level_ground"/>);
  for(const text of ['61-830-21-2','W1800レジ台・資料参考','別型番 W1675・ガラス陳列型','61-142-6-3','1675×600×900 mm','1700×650 mm','+25 / +50 mm','−100 / +50 mm','134,000 円','680×535×191 mm','400×380×75 mm','未登録・外観HOLD','実最大未確認','未配置・未充足','静止検証画像（3D操作なし）'])expect(html).toContain(text);
  expect(html.match(/data-role="checkout1675-showcase-reference"/g)).toHaveLength(1);
  expect(html).not.toMatch(/<details[^>]*\bopen(?:=|\s|>)/);
  expect(html).not.toMatch(/<(img|canvas|button|input|form|select)\b/);
  expect(JSON.stringify(doc)).toBe(before);
 });
 it.each(['ramen-quick','bakery','cafe-compact','mini-super','apparel'])('no new alternative outside exact original CVS %s',async id=>{
  const doc=await load(id);expect(checkout1675ShowcaseReference(doc,'level_ground')).toBeNull();
  expect(renderToStaticMarkup(<Checkout1675ShowcaseReference doc={doc} levelId="level_ground"/>)).toBe('');
 });
 it('wrong level / stale origin does not render or admit',async()=>{
  const doc=await load('convenience');expect(checkout1675ShowcaseReference(doc,'upper')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  expect(renderToStaticMarkup(<Checkout1675ShowcaseReference doc={doc} levelId="upper"/>)).toBe('');
  const ref=doc.project.planningReference;if(!ref)throw Error('missing original planning reference');
  const altered:FloorplanDocument={...doc,project:{...doc.project,planningReference:{...ref,origin:{...ref.origin,sourceVersion:'stale-not-source'}}}};
  expect(checkout1675ShowcaseReference(altered,'level_ground')).toEqual({state:'hold',reason:'source-or-layout-unverified'});
  expect(renderToStaticMarkup(<Checkout1675ShowcaseReference doc={altered} levelId="level_ground"/>)).toBe('');
 });
});
