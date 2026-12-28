import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {parseDocument} from './storage';
import {deriveExteriorOpeningPlans2D} from './storefrontPlan2D';
import {planContinuationDrawingSetV1,paginateContinuationRowsV1,wrapContinuationTextV1,continuationTextWidthV1,CONTINUATION_A3_V1} from './continuationDrawingSetPreflightV1';
const hibiki=()=>{const d=parseDocument(readFileSync(new URL('../../evidence/fictional-bakery-foodretail-20261227/food-retail.project.json',import.meta.url),'utf8'));if(!d)throw Error('source missing');return d;};
describe('private A3 continuation schedule preflight; never renders an incomplete plan',()=>{
 it('actual HIBIKI native9 zones and7 authored openings exact, generated references separate, no source writes',async()=>{
  const d=hibiki(),before=JSON.stringify(d),re=await planContinuationDrawingSetV1(d,'level_ground');
  expect(re.ok).toBe(true);if(!re.ok)return;
  expect(re.terminal).toBe('CONTINUATION_SCHEDULE_PREFLIGHT_ONLY');expect(re.drawingAdmission).toBe(false);
  const rows=re.sheets.flatMap(s=>s.rows.map(r=>r.row));
  expect(rows.filter(r=>r.role==='zone-native').map(r=>r.sourceId)).toEqual(d.zones.map(z=>z.id));
  expect(rows.filter(r=>r.role==='opening-native').map(r=>r.sourceId)).toEqual(d.openings.map(o=>o.id));
  expect(re.counts.nativeZones).toBe(9);expect(re.counts.nativeOpenings).toBe(7);
  const derived=deriveExteriorOpeningPlans2D({project:d.project,zones:d.zones,walls:d.walls,openings:d.openings,levelId:'level_ground'}).filter(p=>p.source==='derived');
  expect(rows.filter(r=>r.role==='opening-derived-reference').map(r=>r.sourceId)).toEqual(derived.map(p=>p.opening.id));
  expect(re.counts.derivedOpeningReferences).toBe(derived.length);
  expect(re.primary.crossreferences.map(x=>x.sheetId)).toEqual(re.sheets.map(x=>x.sheetId));
  expect(new Set(rows.map(r=>r.rowId)).size).toBe(rows.length);
  for(const z of d.zones){const row=rows.find(r=>r.sourceId===z.id)!;expect(row.source.name).toBe(z.name);expect(row.sourceText[0]).toContain(z.name);}
  for(const o of d.openings){const row=rows.find(r=>r.sourceId===o.id&&r.role==='opening-native')!;expect(row.source).toMatchObject({name:o.name,hostWallId:o.hostWallId,widthM:o.width,heightM:o.height,sillHeightM:o.sillHeight});}
  for(const sheet of re.sheets)for(const row of sheet.rows){
   expect(row.y).toBeGreaterThanOrEqual(CONTINUATION_A3_V1.firstRowY);expect(row.y+row.height).toBeLessThanOrEqual(CONTINUATION_A3_V1.lastRowBottom);
   expect(row.lines.map(l=>l.join(''))).toEqual(row.row.sourceText);
   expect(row.lines.flat().every(l=>continuationTextWidthV1(l)<=CONTINUATION_A3_V1.textWidth+1e-9)).toBe(true);
  }
  expect(re.paper.fontSize).toBe(14);expect(JSON.stringify(d)).toBe(before);
  const again=await planContinuationDrawingSetV1(d,'level_ground');expect(again).toEqual(re);
 });
 it('Unicode/full whitespace wrapping retains exact text; invalid control text fails closed',()=>{
  const text='  サービスカウンター bagging   共用・垂直動線 '.repeat(10);
  const lines=wrapContinuationTextV1(text);expect(lines?.join('')).toBe(text);expect(lines?.every(l=>continuationTextWidthV1(l)<=578+1e-9)).toBe(true);
  expect(wrapContinuationTextV1('invalid\nname')).toBeNull();
 });
 it('multiple pages have exhaustive nonoverlapping row order and stable IDs, no font shrink',()=>{
  const rows=Array.from({length:52},(_,i)=>({rowId:'row-'+i,sourceId:'id-'+i,role:'zone-native' as const,sourceText:['長い日本語の区画 '+i+' '+('reference '.repeat(8)), '寸法 4.25×3.8m'],source:{i}}));
  const out=paginateContinuationRowsV1(rows,'zones','source');expect(out.ok).toBe(true);if(!out.ok)return;
  expect(out.sheets.length).toBeGreaterThan(1);expect(out.sheets.flatMap(s=>s.rows.map(r=>r.row.rowId))).toEqual(rows.map(r=>r.rowId));
  expect(new Set(out.sheets.map(s=>s.sheetId)).size).toBe(out.sheets.length);
  for(const page of out.sheets)for(const col of [0,1]){
   const items=page.rows.filter(r=>r.column===col);for(let i=1;i<items.length;i++)expect(items[i]!.y).toBeGreaterThanOrEqual(items[i-1]!.y+items[i-1]!.height);
   for(const r of items)expect(r.y+r.height).toBeLessThanOrEqual(835);
  }
  expect(CONTINUATION_A3_V1.fontSize).toBe(14);
 });
 it('no incomplete preflight for too-tall row, duplicate identity, unknown level/host, additional schedules',async()=>{
  const d=hibiki();expect(await planContinuationDrawingSetV1(d,'missing')).toMatchObject({ok:false,issue:'level-unconfirmed'});
  d.zones[0]!.name='長'.repeat(2500);expect(await planContinuationDrawingSetV1(d,'level_ground')).toMatchObject({ok:false,issue:'row-too-tall',drawingAdmission:false});
  const a=hibiki();a.zones.push({...a.zones[0]!});expect(await planContinuationDrawingSetV1(a,'level_ground')).toMatchObject({ok:false,issue:'ambiguous-source-identity'});
  const b=hibiki();b.openings[0]!.hostWallId='missing';expect(await planContinuationDrawingSetV1(b,'level_ground')).toMatchObject({ok:false,issue:'opening-host-unconfirmed'});
  const c=hibiki();c.ceilings.push({id:'ceiling-reference',name:'天井',levelId:'level_ground',x:0,y:0,width:1,depth:1,elevation:2.7,thickness:.06,locked:false});
  expect(await planContinuationDrawingSetV1(c,'level_ground')).toMatchObject({ok:false,issue:'additional-schedules-not-yet-supported'});
 });
});
