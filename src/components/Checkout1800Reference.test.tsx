import {describe,expect,it} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import type {FloorplanDocument} from '../types';
import {Checkout1800Reference} from './Checkout1800Reference';
async function load(id:string):Promise<FloorplanDocument>{
 let doc:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,s=>{doc=parseDocument(s);return doc!==null;})).toBe(true);
 if(!doc)throw Error(id);return doc;
}
describe('detached W1800 disclosure; no ordinary or sidecar actions',()=>{
 it.each([['ramen-quick','+1500 / ±0','direct'],['cafe-compact','+1800 / +50','direct'],['apparel','±0 / ±0','direct'],['mini-super','+1000 / +200','secondary'],['convenience','−100 / +50','negative']])('source display %s',async(id,diff,scope)=>{
  const doc=await load(id),before=JSON.stringify(doc);
  const html=renderToStaticMarkup(<Checkout1800Reference doc={doc} levelId="level_ground"/>);
  expect(html).toContain('data-scope="'+scope+'"');expect(html).toContain('W1800レジ台・資料参考');
  expect(html).toContain('<details class="drw-result-details">');expect(html).not.toMatch(/<details[^>]*\bopen(?:=|\s|>)/);
  for(const x of ['61-830-21-2','1800×600×1100 mm',diff,'145,000 円','1156×579×648 mm','568×579×648 mm','資料未確認／モデル推定900 mm','+256 / +79 / +398','−332 / +79 / +398','未登録・視覚HOLD','未配置・未充足','https://www.store-express.com/shop/g/g61-830-21-2/'])expect(html).toContain(x);
  expect(html).not.toMatch(/<(button|input|select|form)\b/);expect(JSON.stringify(doc)).toBe(before);
 });
 it('stale original scope holds without source or price details',async()=>{
  const doc=await load('ramen-quick');const html=renderToStaticMarkup(<Checkout1800Reference doc={doc} levelId="upper"/>);
  expect(html).toContain('data-state="hold"');expect(html).not.toContain('145,000');expect(html).not.toContain('<details');
 });
});
