import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {buildPlanSvg} from './planSvg';
import {dxfBlob} from './exporters';
import {recoverySha,canonicalDocumentJson} from './a3RecoveryCanonicalSource';
import {buildContinuationScheduleSvgsV1} from './continuationDrawingSetScheduleSvgV1';
import {planContinuationDrawingSetV1} from './continuationDrawingSetPreflightV1';
import {CONTINUATION_TABLE_V2 as g,buildContinuationScheduleTableReferenceV2,paginateContinuationTableReferenceV2,continuationTableTextWidthV2,continuationTableWrapV2} from './continuationScheduleTableReferenceV2';
const hibiki=()=>{const d=parseDocument(readFileSync(new URL('../../evidence/fictional-bakery-foodretail-20261227/food-retail.project.json',import.meta.url),'utf8'));if(!d)throw Error('source missing');return d;};
describe('full-width A3 NTS continuation tables, standalone reference only',()=>{
 it('actual HIBIKI preserves all source rows and metadata, localizes only verified exact native names',async()=>{
  const d=hibiki(),before=canonicalDocumentJson(d),a=await buildContinuationScheduleSvgsV1(d,'level_ground'),b=await buildContinuationScheduleTableReferenceV2(d,'level_ground');
  expect(a.ok&&b.ok).toBe(true);if(!a.ok||!b.ok)return;
  expect(b.terminal).toBe('CONTINUATION_SCHEDULE_TABLE_REFERENCE_ONLY');expect(b.manifest.counts).toEqual({nativeZones:9,nativeOpenings:7,derivedOpeningReferences:0});
  expect(b.files.map(f=>f.filename)).toEqual(['A-01-Z01.svg','A-01-O01.svg']);
  expect(b.manifest.source).toEqual(a.manifest.source);expect(b.manifest.source.documentSHA256).toBe('4f75a0c03c8c32809a973ccb5f258bdc26f847709778c1661032c82e2081839c');
  expect(b.manifest.rows.map(({rowId,sourceId,role,sourceText,source})=>({rowId,sourceId,role,sourceText,source}))).toEqual(a.manifest.rows.map(({rowId,sourceId,role,sourceText,source})=>({rowId,sourceId,role,sourceText,source})));
  expect(b.manifest.rows[0].displayCells.map(c=>c.value)).toEqual(['1','搬入','搬入','4.45×4.2','18.7']);
  expect(b.manifest.rows[6].displayCells[1].value).toBe('サービスカウンター（袋詰め）');
  expect(b.manifest.rows[8].displayCells[1].value).toBe('共用・垂直動線（退出）');
  expect(b.manifest.rows[9].displayCells.map(c=>c.value)).toEqual(['正本開口','主出入口','扉','2000×2400','0','前面ファサード壁','11550','引戸','始点側（左）']);
  expect(b.manifest.rows[11].displayCells[8].value).toBe('始点側（左）※');
  expect(b.manifest.primary).toMatchObject({sheetNumber:'A-01',state:'not-validated-or-generated',file:null});
  expect(b.manifest.primaryPlanRendered||b.manifest.drawingSetComplete||b.manifest.physicalAdmission||b.manifest.jisCertification||b.drawingAdmission||b.rasterAdmission).toBe(false);
  expect(b.manifest.primary.crossreferences.map(s=>s.sheetId)).toEqual(b.files.map(s=>s.sheetId));
  expect(canonicalDocumentJson(d)).toBe(before);
  expect(await buildContinuationScheduleTableReferenceV2(d,'level_ground')).toEqual(b);
 });
 it('fixed full-width columns with no clipping, row and cell glyph bounds, exact hashes',async()=>{
  const b=await buildContinuationScheduleTableReferenceV2(hibiki(),'level_ground');expect(b.ok).toBe(true);if(!b.ok)return;
  for(const f of b.files){
   const cols=b.manifest.columns[f.kind];expect(cols.reduce((n,c)=>n+c.width,0)).toBe(1260);
   expect(f.svg).toContain('width="420mm" height="297mm" viewBox="0 0 1400 990"');expect(f.svg).not.toMatch(/textLength=|lengthAdjust=|clip-path=|transform=|<image/);
   expect(f.svg.match(/data-role="column-header"/g)).toHaveLength(cols.length);
   expect(f.svg.match(/data-role="continuation-row"/g)).toHaveLength(f.rowIds.length);
   expect(f.svg.match(/data-role="table-cell"/g)).toHaveLength(f.rowIds.length*cols.length);
   expect(f.sha256).toBe(await recoverySha(f.svg));expect(f.bytes).toBe(new TextEncoder().encode(f.svg).length);
   let y=g.tableY+g.headerHeight;
   for(const r of b.manifest.rows.filter(r=>r.sheetId===f.sheetId)){
    expect(r.y).toBe(y);expect(r.height).toBeGreaterThanOrEqual(60);y+=r.height;expect(y).toBeLessThanOrEqual(g.lastRowBottom);
    for(const [i,c]of r.displayCells.entries()){expect(c.lines.join('')).toBe(c.value);for(const l of c.lines)expect(continuationTableTextWidthV2(l)).toBeLessThanOrEqual(cols[i].width-2*g.paddingX);}
   }
  }
 });
 it('all rows paginate in source order, no truncation of long names, role and raw identities maintained',async()=>{
  const p=await planContinuationDrawingSetV1(hibiki(),'level_ground');expect(p.ok).toBe(true);if(!p.ok)return;
  const row=p.sheets.find(s=>s.kind==='openings')!.rows[0].row;
  const rows=Array.from({length:25},(_,i)=>({...row,rowId:row.rowId+':'+i,sourceId:row.sourceId+':'+i,source:{...row.source,name:'長い開口名'.repeat(6)}}));
  const pages=paginateContinuationTableReferenceV2(rows,'openings',p.source);expect(pages).not.toBeNull();if(!pages)return;
  expect(pages.length).toBeGreaterThan(2);expect(pages.flatMap(s=>s.rows.map(r=>r.row.rowId))).toEqual(rows.map(r=>r.rowId));
  expect(pages.flatMap(s=>s.rows).every(r=>r.cells[1].lines.join('')===r.row.source.name)).toBe(true);
  const derived={...row,rowId:'derived-row',role:'opening-derived-reference' as const};
  const dd=paginateContinuationTableReferenceV2([derived],'openings',p.source);
  expect(dd?.[0].rows[0].cells[0].value).toBe('計画由来参考（正本なし）');
  expect(continuationTableWrapV2('a'.repeat(4001),205)).toBeNull();expect(continuationTableWrapV2('a\n',205)).toBeNull();
  expect(paginateContinuationTableReferenceV2([row,row],'openings',p.source)).toBeNull();
 });
 it('ordinary negative gate, old reference and DXF unchanged byte-exact, changed source does not receive pinned alias',async()=>{
  const d=hibiki(),error='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）',a=await buildContinuationScheduleSvgsV1(d,'level_ground'),dx=await dxfBlob(d,{levelId:'level_ground'}).text();
  expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(error);
  expect((await buildContinuationScheduleTableReferenceV2(d,'level_ground')).ok).toBe(true);
  expect(await buildContinuationScheduleSvgsV1(d,'level_ground')).toEqual(a);expect(await dxfBlob(d,{levelId:'level_ground'}).text()).toBe(dx);
  expect(()=>buildPlanSvg(d,{levelId:'level_ground'})).toThrow(error);
  d.project.name+='変更';const changed=await buildContinuationScheduleTableReferenceV2(d,'level_ground');expect(changed.ok).toBe(true);if(changed.ok)expect(changed.manifest.rows[0].displayCells[1].value).toBe('搬入 receiving');
 });
 it('long header and stale async source fail closed without partial outputs',async()=>{
  const d=hibiki();d.project.name='長'.repeat(180);const tooLong=await buildContinuationScheduleTableReferenceV2(d,'level_ground');expect(tooLong.ok).toBe(false);expect('files'in tooLong).toBe(false);
  const stale=hibiki();const result=buildContinuationScheduleTableReferenceV2(stale,'level_ground');stale.project.name+='変更';const out=await result;expect(out.ok).toBe(false);expect('files'in out).toBe(false);
 });
});
