import {renderToStaticMarkup} from 'react-dom/server';
import {describe,expect,it} from 'vitest';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import type {FloorplanDocument} from '../types';
import {NOODLE_RAMEN_SOURCE_VERSIONS,noodlePlanningComparison} from '../lib/noodlePlanningComparison';
import {noodleCombustibleReference} from '../lib/noodleCombustibleReference';
import {NoodlePlanningComparisonPanel} from './NoodlePlanningComparisonPanel';
import {NoodleCombustibleReferencePanel} from './NoodleCombustibleReferencePanel';
const ids=Object.keys(NOODLE_RAMEN_SOURCE_VERSIONS);
async function load(id:string):Promise<FloorplanDocument>{
 let result:FloorplanDocument|null=null;
 expect(await loadBusinessSample(id,false,raw=>{result=parseDocument(raw);return result!==null;})).toBe(true);
 if(!result)throw Error('sample failed');return result;
}
function comparison(doc:FloorplanDocument){
 const ref=doc.project.planningReference!,gap=ref.gaps.find(g=>g.key==='noodle')!;
 const r=noodlePlanningComparison(ref,gap,doc.project,'original-layout','level_ground');
 expect(r?.state).toBe('source-comparison-only');
 if(!r||r.state!=='source-comparison-only')throw Error('not exact');return r;
}
describe('individually sourced combustible-material hypothetical arithmetic, no project clearance approval',()=>{
 it.each(ids)('only exact original seven after CL04 source correction %s',async id=>{
  const doc=await load(id),before=JSON.stringify(doc),r=comparison(doc),c=noodleCombustibleReference(r);
  expect(c?.state).toBe('conditional-drawing-arithmetic');
  if(!c||c.state!=='conditional-drawing-arithmetic')throw Error('not exact');
  expect(c.condition).toBe('both-sides-and-rear-assumed-drawing-target');
  expect(c.originalFrameMm).toEqual([900,650]);
  expect(c.rows.map(x=>[x.source.sku,x.source.sideEachMm,x.source.rearMm,x.assumedBodyPlusSideRearMm,x.nominalFrameDifferenceMm,x.source.drawingNo])).toEqual([
   ['MRY-CL04',200,150,[1000,750],[-100,-100],'06796'],
   ['MRY-CL06',200,150,[1000,850],[-100,-200],'06797'],
   ['MREY-L06',0,50,[600,650],[300,0],'06787'],
   ['MREY-L04W',0,50,[400,650],[500,0],'06800'],
  ]);
  expect([c.actualWallMaterial,c.actualHeatSource,c.actualFacilityServices]).toEqual([null,null,null]);
  expect([c.physicalClearanceVerified,c.installationVerified,c.fulfillsDemand]).toEqual([false,false,false]);
  for(const x of c.rows){expect([x.physicalClearanceVerified,x.installationVerified,x.fulfillsDemand]).toEqual([false,false,false]);expect(x).not.toHaveProperty('price');}
  expect(JSON.stringify(doc)).toBe(before);
  const m=renderToStaticMarkup(<NoodlePlanningComparisonPanel readout={r}/>);
  expect(m).toContain('図面の離隔条件（壁材未確認）');
  expect(m).not.toMatch(/<details[^>]*data-role="noodle-combustible-reference"[^>]*\sopen[= >]/);
  expect(m.match(/data-noodle-combustible-sku=/g)).toHaveLength(4);
  expect(m).toContain('両側・後方が図面の可燃物等条件と仮定。現壁材・熱源・接続未確認。正差・0も設置可ではない。');
  expect(m).toContain('−100 / −100 mm');expect(m).toContain('−100 / −200 mm');
  expect(m).toContain('+300 / 0 mm');expect(m).toContain('+500 / 0 mm');
  const isolated=renderToStaticMarkup(<NoodleCombustibleReferencePanel readout={c}/>);
  expect(isolated).not.toMatch(/<button|<input|<select|<form|価格|円|適合済/);
 });
 it('suppresses edited source and holds missing/altered/duplicate specific row',async()=>{
  const doc=await load('ramen-quick'),ref=doc.project.planningReference!,gap=ref.gaps.find(g=>g.key==='noodle')!;
  expect(noodleCombustibleReference(noodlePlanningComparison(ref,gap,doc.project,'edited-layout','level_ground')!)).toBeNull();
  const r=comparison(doc),cl04=r.actual.rows.find(x=>x.source.sku==='MRY-CL04')!;
  for(const rows of [r.actual.rows.filter(x=>x!==cl04),[...r.actual.rows,cl04],r.actual.rows.map(x=>x===cl04?{...x,source:{...x.source,sourceDrawingNo:'wrong'}}:x)]){
   const c=noodleCombustibleReference({...r,actual:{...r.actual,rows}});
   expect(c).toEqual({state:'hold',reason:'exact-source-comparison-required'});
   expect(renderToStaticMarkup(<NoodleCombustibleReferencePanel readout={c!}/>)).not.toMatch(/data-noodle-combustible-sku=|W1000|−100/);
  }
 });
});
