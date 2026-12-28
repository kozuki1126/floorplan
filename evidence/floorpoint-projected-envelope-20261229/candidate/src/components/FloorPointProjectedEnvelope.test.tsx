import {describe,it,expect,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {renderToStaticMarkup} from 'react-dom/server';
import {parseDocument} from '../lib/storage';
import {beginFloorPointPlacement,previewFloorPointPlacement,floorPointTicksFromNumeric,floorPointTicksFromPointer,type FloorPointQuarterTurn} from '../lib/floorPointPlacementIntentV1';
import {FloorPointPilotControls,floorPointProjectedEnvelopeLabel,type FloorPointPilotCanvasSession} from './FloorPointPlacementPilotControls';
import {historyReducer,historyStateFromDocument} from '../AppFloorPointPilot';
import {buildPlanSvg} from '../lib/planSvg';
import {dxfBlob,fixturesCsvBlob,jsonBlob} from '../lib/exporters';
import {builtinAssetForPreset} from '../lib/builtinAssets';
const id='tanico-tre-wt150nb',levelId='level_ground',fid='private-hibiki-projected-reference';
const path=new URL('../../evidence/fictional-bakery-foodretail-20261227/food-retail.project.json',import.meta.url);
const sha=(b:Uint8Array)=>createHash('sha256').update(b).digest('hex');
const source=()=>{const raw=readFileSync(path);expect(sha(raw)).toBe('1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd');const d=parseDocument(raw.toString('utf8'));if(!d)throw Error('exact native HIBIKI parse');expect(d.project.id).toBe('fictional-mini-super-hibiki-20261227');expect(d.fixtures).toHaveLength(28);return d;};
const point=floorPointTicksFromNumeric(50001,135002)!;
const session=(p:ReturnType<typeof previewFloorPointPlacement>,rotation:FloorPointQuarterTurn,at=point):FloorPointPilotCanvasSession=>({presetId:id,label:'実寸作業台',point:at,result:p,chosen:true,rotation,onPoint:vi.fn(),onRotate:vi.fn(),onCancel:vi.fn(),onConfirm:vi.fn()});
function setup(){const d=source(),begin=beginFloorPointPlacement(d,id,levelId,6);if(!begin.ok)throw Error(begin.reason);return {d,lease:begin.lease};}
describe('private projected footprint label only, exact HIBIKI native worktable',()=>{
 it('0/180 unchanged; 90/270 only valid asymmetric ghost distinguishes source and projected axes; exact numeric and grid centres',()=>{
  const {d,lease}=setup(),old=JSON.stringify(d);
  for(const rotation of [0,90,180,270] as const){
   const p=previewFloorPointPlacement(lease,d,6,point,rotation);expect(p.ok).toBe(true);if(!p.ok)throw Error(p.reason);
   expect(p.dimensionsMm).toEqual([1500,600,850]);expect(p.cornerDeciMm).toEqual([42501,132002]);expect(p.point).toEqual(point);
   const s=session(p,rotation),html=renderToStaticMarkup(<FloorPointPilotControls session={s}/>);
   expect(html).toContain('1500×600×850 mm');expect(html).toContain('施工・通路未確認');
   if(rotation===90||rotation===270){expect(floorPointProjectedEnvelopeLabel(s)).toBe('図面 X×Y 600×1500 mm');expect(html).toContain('data-floor-point-projected-envelope=""');expect(html).toContain('図面 X×Y 600×1500 mm');}
   else {expect(floorPointProjectedEnvelopeLabel(s)).toBeNull();expect(html).not.toContain('data-floor-point-projected-envelope');}
   expect(s.onConfirm).not.toHaveBeenCalled();
  }
  const gp=floorPointTicksFromPointer(5.001,13.502,.05)!;expect(gp).toEqual({xDeciMm:50000,yDeciMm:135000,snap:'grid',gridDeciMm:500});
  const p=previewFloorPointPlacement(lease,d,6,gp,90);expect(p.ok).toBe(true);expect(floorPointProjectedEnvelopeLabel(session(p,90,gp))).toBe('図面 X×Y 600×1500 mm');expect(JSON.stringify(d)).toBe(old);
 });
 it('blocked at original worktable, stale/mismatched corner, rotation, lattice, polygon and point never show derived label',()=>{
  const {d,lease}=setup(),before=JSON.stringify(d);
  const p=previewFloorPointPlacement(lease,d,6,point,90);if(!p.ok)throw Error(p.reason);
  const existing=d.fixtures.find(f=>f.assetPresetId===id)!;
  const collision=floorPointTicksFromNumeric(Math.round((existing.x+existing.width/2)*10000),Math.round((existing.y+existing.depth/2)*10000))!;
  const bad=previewFloorPointPlacement(lease,d,6,collision,90);expect(bad).toMatchObject({ok:false,reason:'fixture'});expect(floorPointProjectedEnvelopeLabel(session(bad,90,collision))).toBeNull();
  const s=session(p,90);
  for(const x of [{...s,rotation:270 as const},{...s,point:floorPointTicksFromNumeric(50002,135002)!},{...s,point:{...point,snap:'point-0.1mm' as const}},{...s,result:{...p,cornerDeciMm:[0,0] as const}},{...s,result:{...p,polygon:p.polygon.map((q,i)=>i===0?{x:q.x+.00001,y:q.y}:q)}},{...s,result:{...p,polygon:[p.polygon[0]!,p.polygon[0]!,p.polygon[2]!,p.polygon[3]!]}},{...s,result:{...p,ghost:{...p.ghost,width:.6,depth:1.5}}}]){
   expect(floorPointProjectedEnvelopeLabel(x)).toBeNull();expect(renderToStaticMarkup(<FloorPointPilotControls session={x}/>)).not.toContain('data-floor-point-projected-envelope');
  }
  expect(JSON.stringify(d)).toBe(before);
 });
 it('private test commit of second existing worktable only; one Undo/Redo; ordinary vs explicit drawing metadata remains separate',async()=>{
  const {d,lease}=setup(),before=JSON.stringify(d),beforeSVG=buildPlanSvg(d),beforeDXF=await dxfBlob(d).text(),beforeCSV=await fixturesCsvBlob(d).text(),beforeJSON=await jsonBlob(d).text();
  const p=previewFloorPointPlacement(lease,d,6,point,90);expect(p.ok).toBe(true);if(!p.ok)throw Error(p.reason);
  const state={past:[],present:historyStateFromDocument(d),future:[],lastKey:null,lastTime:0};
  const action={type:'commitFloorPointPilot' as const,requestId:7,expectedHistory:state,epoch:6,lease,shown:p,fixtureId:fid};
  const out=historyReducer(state,action);expect(out.floorPointPilotReceipt).toMatchObject({ok:true,fixtureId:fid});
  expect(out.present.fixtures.slice(0,28)).toEqual(d.fixtures);expect(out.present.fixtures).toHaveLength(29);expect(out.present.fixtureTypes.slice(0,28)).toEqual(d.fixtureTypes);expect(out.present.assets).toEqual(d.assets);
  const f=out.present.fixtures.at(-1)!;expect(f).toMatchObject({id:fid,assetPresetId:id,x:4.2501,y:13.2002,width:1.5,depth:.6,height:.85,rotation:90});
  expect(out.present.fixtureTypes.at(-1)?.assetModelId).toBe(builtinAssetForPreset(id)?.id);
  for(const key of ['project','levels','zones','walls','openings','ceilings','obstacles','materials','underlays','verticalConnections','viewSettings'] as const)expect(out.present[key]).toEqual(state.present[key]);
  expect(out.past).toEqual([state.present]);expect(out.future).toEqual([]);expect(JSON.stringify(d)).toBe(before);
  const after={...d,...out.present},legacySVG=buildPlanSvg(after),legacyDXF=await dxfBlob(after).text(),profile={fixtureProjectionMetadata:'source-aabb-decimal-v2' as const};
  const exactSVG=buildPlanSvg(after,profile),exactDXF=await dxfBlob(after,profile).text();
  const polygon=(s:string)=>{const a=(s.match(/<polygon[^>]*>/g)??[]).filter(q=>q.includes('data-fixture-id="'+fid+'"')&&q.includes('data-xy-anchor="unrotated-top-left"'));expect(a).toHaveLength(1);return a[0]!;};
  const legacy=polygon(legacySVG),exact=polygon(exactSVG);
  for(const key of ['data-registered-width-mm="1500"','data-registered-depth-mm="600"','data-plan-x-width-mm="600"','data-plan-y-width-mm="1500"','data-plan-x-min-mm="4700"','data-plan-y-min-mm="12750"'])expect(legacy).toContain(key);
  for(const key of ['data-source-aabb-x-min-mm="4700.1"','data-source-aabb-y-min-mm="12750.2"','data-source-aabb-x-width-mm="600"','data-source-aabb-y-width-mm="1500"'])expect(exact).toContain(key);
  expect(exactSVG.replace(/ data-source-aabb-[a-z-]+="[^"]*"/g,'')).toBe(legacySVG);
  const entities=(s:string)=>s.split('0\r\nLINE\r\n').slice(1);
  const e=entities(exactDXF),i=e.findIndex(q=>q.includes('FIXTURE_ID='+fid+'\r\n'));expect(i).toBeGreaterThanOrEqual(0);
  for(const key of ['REG_W_MM=1500','REG_D_MM=600','PLAN_X_WIDTH_MM=600','PLAN_Y_WIDTH_MM=1500','PLAN_X_MIN_MM=4700','PLAN_Y_MIN_MM=12750','SOURCE_AABB_X_MIN_MM=4700.1','SOURCE_AABB_Y_MIN_MM=12750.2','SOURCE_AABB_X_WIDTH_MM=600','SOURCE_AABB_Y_WIDTH_MM=1500'])expect(e[i]).toContain(key+'\r\n');
  const parts=e.slice(i,i+4).map(q=>q.split('\r\n'));expect(parts.every(q=>q[0]==='8'&&q[1]==='FIXTURE'&&q[2]==='10'&&q[4]==='20'&&q[8]==='11'&&q[10]==='21')).toBe(true);
  const xs=parts.flatMap(q=>[Number(q[3]),Number(q[9])]),ys=parts.flatMap(q=>[d.project.depth-Number(q[5]),d.project.depth-Number(q[11])]);
  expect(Math.min(...xs)).toBeCloseTo(4.7001,9);expect(Math.max(...xs)).toBeCloseTo(5.3001,9);expect(Math.min(...ys)).toBeCloseTo(12.7502,9);expect(Math.max(...ys)).toBeCloseTo(14.2502,9);
  expect(exactDXF.replace(/1000\r\nSOURCE_AABB_[A-Z_]+=[^\r\n]*\r\n/g,'')).toBe(legacyDXF);
  const undo=historyReducer(out,{type:'undo'});expect(undo.present).toEqual(state.present);const restored={...d,...undo.present};
  expect(buildPlanSvg(restored)).toBe(beforeSVG);expect(await dxfBlob(restored).text()).toBe(beforeDXF);expect(await fixturesCsvBlob(restored).text()).toBe(beforeCSV);expect(await jsonBlob(restored).text()).toBe(beforeJSON);
  const redo=historyReducer(undo,{type:'redo'});expect(redo.present).toEqual(out.present);expect(JSON.stringify(d)).toBe(before);expect(sha(readFileSync(path))).toBe('1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd');
 },30000);
});
