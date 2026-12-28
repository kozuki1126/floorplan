import {describe,it,expect,vi,afterAll} from 'vitest';
// Static pilot import: standard Vitest module setup is separate from the unchanged 5s SSR assertion deadline.
vi.hoisted(()=>{vi.stubEnv('VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','1');});
import {ExportPanel} from './ExportPanelFictionalCatalogPilot';
import {makeDocument} from '../lib/storage';
import {createDefaultProject} from '../data/templates';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFileSync} from 'node:fs';
import {FictionalProjectCatalogDetails} from './FictionalProjectCatalogDetails';
import {resolveFictionalProjectChoice} from '../lib/fictionalProjectCatalog';
afterAll(()=>vi.unstubAllEnvs());
function render(id:string){const c=resolveFictionalProjectChoice(id);if(!c)throw Error('missing source');return renderToStaticMarkup(<FictionalProjectCatalogDetails choice={c}/>);}
describe('fictional sample presentation inside existing import disclosure',()=>{
 it('compact badge and precise source count, missing ledger not zero, source details default closed',()=>{
  const h=render('atelier-facility');
  expect(h).toContain('正本・検討案');expect(h).toContain('8400');expect(h).toContain('10800');expect(h).toContain('商業テナント');
  expect(h).toContain('要件台帳なし');expect(h).toContain('未配置0件を意味しません');expect(h).toContain('正本JSON: 壁6');expect(h).toContain('天井1');
  expect(h).not.toMatch(/<details[^>]*\sopen(?:=|\s|>)/);expect(h).toContain('出典・検証範囲');
  const top=h.slice(0,h.indexOf('<details'));expect(top).not.toContain('SHA-256');expect(top).not.toContain('未配置 0');
 });
 it('CG-only role never a native design or action',()=>{
  const h=render('atelier-l2-lighting-cg');expect(h).toContain('CG資料のみ');expect(h).toContain('CG参照は正本へ読み込めません');expect(h).toContain('全体品質保留');expect(h).not.toContain('正本JSON:');expect(h).not.toContain('<button');expect(h).not.toContain('<input');
 });
 it('explicit enabled pilot SSR uses same one disclosure, grouped choices and separate current title; never starts a load',()=>{
  expect(import.meta.env.VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE).toBe('1');
  try{
   const doc=makeDocument(createDefaultProject('retail'),[],[],[]);const before=JSON.stringify(doc);const cb=vi.fn(()=>false);
   const html=renderToStaticMarkup(<ExportPanel document={doc} activeLevelId={doc.levels[0]!.id} validation={{score:100,issues:[]}} requestGlb={vi.fn()} requestThreePng={vi.fn()} onImport={cb}/>);
   const start=html.indexOf('data-role="business-sample-disclosure"'),end=html.indexOf('</details>',start),section=html.slice(start,end);
   expect(section).toContain('現在の図面:');expect(section).toContain('架空店舗7件');expect(section).toContain('架空店舗・正本設計例');expect(section).toContain('架空店舗・正本検討案');expect(section).toContain('CG資料・読み込み不可');
   expect(section.match(/<option /g)).toHaveLength(40);expect(section.match(/<select/g)).toHaveLength(1);expect(section).toContain('全体置換・元のUndo履歴は失われます。');
   expect(JSON.stringify(doc)).toBe(before);expect(cb).not.toHaveBeenCalled();
  }finally{vi.unstubAllEnvs();}
 });
 it('source wiring preserves one ordinary import path, guarded default-off pilot, 44px controls and no auto-load',()=>{
  const source=readFileSync(new URL('./ExportPanelFictionalCatalogPilot.tsx',import.meta.url),'utf8'),css=readFileSync(new URL('./ExportPanelFictionalCatalogPilot.css',import.meta.url),'utf8');
  expect(source).toContain("import.meta.env.VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE==='1'");
  expect(source).toContain('fictionalChoice?await loadFictionalProject(businessSampleId,readOnly,onImport):await loadBusinessSample(businessSampleId,readOnly,onImport)');
  expect(source).toContain("fictionalChoice?.kind!=='native'");
  expect(source).toContain('全体置換・元のUndo履歴は失われます。先にJSONやスナップショットを保存してください。');
  expect(source.match(/data-role="business-sample-disclosure"/g)).toHaveLength(1);
  const config=readFileSync(new URL('../../vite.config.ts',import.meta.url),'utf8');const app=readFileSync(new URL('../App.tsx',import.meta.url),'utf8');
  expect(config).toContain("process.env.VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE==='1'");expect(config).toContain('ExportPanelFictionalCatalogPilot.tsx');expect(app.match(/from ['"]\.\/components\/ExportPanel['"]/g)).toHaveLength(1);
  expect(css).toContain('.fictional-catalog-source > summary');expect(css).toContain('min-height:44px');expect(css).not.toContain('overflow:hidden');
 });
});
