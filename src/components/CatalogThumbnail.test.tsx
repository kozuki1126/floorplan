import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {CatalogThumbnail} from './CatalogThumbnail';
const id='hoshizaki-hr120bt-handle683';
describe('decorative thumbnail-only row contract',()=>{
 it('fallback and stale identity have no DOM or remote request',()=>{
  expect(renderToStaticMarkup(<CatalogThumbnail presetId={id} state={undefined}/>)).toBe('');
  expect(renderToStaticMarkup(<CatalogThumbnail presetId={id} state={{kind:'ready',presetId:'other',url:'blob:http://localhost/x',size:128}}/>)).toBe('');
 });
 it('ready is decorative, local object URL only, no nested interactive role',()=>{
  const src='blob:http://localhost/x';
  const x=renderToStaticMarkup(<button type="button" aria-label="元の什器を追加"><span>元の名称</span><CatalogThumbnail presetId={id} state={{kind:'ready',presetId:id,url:src,size:128}}/></button>);
  expect(x).toContain('aria-label="元の什器を追加"');expect(x).toContain('<span>元の名称</span>');expect(x).toContain('alt=""');expect(x).toContain('aria-hidden="true"');expect(x).toContain('width="48"');expect(x).toContain('height="48"');expect(x).toContain(src);expect(x.match(/<button/g)).toHaveLength(1);expect(x).not.toContain('tabindex=');
 });
});

it('third TRE illustration uses the same 48px decorative native button contract and other SKU fallback',()=>{
 const tre='tanico-tre-wt150nb',src='blob:http://localhost/tre';
 const x=renderToStaticMarkup(<button type="button" aria-label="TRE-WT-150NB、幅1500、奥行600、高さ850ミリメートルを追加"><span>ステンレス作業台 1500</span><CatalogThumbnail presetId={tre} state={{kind:'ready',presetId:tre,url:src,size:128}}/></button>);
 expect(x).toContain('aria-label="TRE-WT-150NB、幅1500、奥行600、高さ850ミリメートルを追加"');expect(x).toContain('alt=""');expect(x).toContain('aria-hidden="true"');expect(x).toContain('width="48"');expect(x).toContain('height="48"');expect(x).toContain('data-catalog-thumbnail="tanico-tre-wt150nb"');expect(x.match(/<button/g)).toHaveLength(1);expect(x).not.toContain('tabindex=');
 expect(renderToStaticMarkup(<CatalogThumbnail presetId="tanico-tre-wt180nb" state={{kind:'ready',presetId:'tanico-tre-wt180nb',url:src,size:128}}/>)).toBe('');
});
