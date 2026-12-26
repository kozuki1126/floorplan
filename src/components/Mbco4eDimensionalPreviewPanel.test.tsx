import {describe,it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import type {FloorplanDocument} from '../types';
import {loadBusinessSample} from '../lib/businessSampleLibrary';
import {parseDocument} from '../lib/storage';
import {planningReferenceStatus} from '../lib/planningReservationReference';
import {mbco4eDimensionalPreview,MBCO4E_PREVIEW_ROTATIONS} from '../lib/mbco4eDimensionalPreview';
import {Mbco4eDimensionalPreviewContent,Mbco4eDimensionalPreviewPanel} from './Mbco4eDimensionalPreviewPanel';
import {PlanningReservationPanel,PlanningReservationOverlay} from './PlanningReservationReference';
const noop=()=>{};
async function load(id:string):Promise<FloorplanDocument>{let doc:FloorplanDocument|null=null;expect(await loadBusinessSample(id,false,raw=>{doc=parseDocument(raw);return doc!==null;})).toBe(true);if(!doc)throw Error('sample failed');return doc;}
const clone=(d:FloorplanDocument)=>JSON.parse(JSON.stringify(d)) as FloorplanDocument;
describe('Compact MBCO source reference UI, independent SVG only',()=>{
 it('closed by default, optional normalized document hook only, no normal SVG overlay change',async()=>{
  const d=await load('bakery'),before=JSON.stringify(d),r=d.project.planningReference!;
  const props={reference:r,project:d.project,status:planningReferenceStatus(d)!,activeLevelId:'level_ground',selectedKey:'oven',visible:true,onToggle:noop,onSelect:noop};
  const old=renderToStaticMarkup(<PlanningReservationPanel {...props}/>);
  const current=renderToStaticMarkup(<PlanningReservationPanel {...props} mbcoDocument={clone(d)}/>);
  expect(old).not.toContain('data-role="mbco-dim-preview"');
  expect(current).toContain('data-role="mbco-dim-preview"');expect(current).toContain('原寸・離隔の比較（参考）');
  expect(current).toContain('aria-expanded="false"');expect(current).not.toContain('data-role="mbco-dim-oven-diagram"');
  expect(current).toContain('mbco4e-source-dossier');expect(current).toContain('MBCO-4E');
  const foreign=clone(d);foreign.project.id='other';expect(renderToStaticMarkup(<PlanningReservationPanel {...props} mbcoDocument={foreign}/>)).not.toContain('data-role="mbco-dim-preview"');
  expect(renderToStaticMarkup(<PlanningReservationPanel {...props} mbcoDocument={d} selectedKey="bread1"/>)).not.toContain('data-role="mbco-dim-preview"');
  expect(renderToStaticMarkup(<PlanningReservationPanel {...props} mbcoDocument={d} visible={false}/>)).not.toContain('data-role="mbco-dim-preview"');
  const overlay=renderToStaticMarkup(<svg><PlanningReservationOverlay display={{reference:r,status:'original-layout',selectedKey:'oven'}} project={d.project} activeLevelId="level_ground" scale={100}/></svg>);
  expect(overlay).toContain('data-role="planning-reservation-outline"');expect(overlay).not.toContain('mbco-dim');
  expect(JSON.stringify(d)).toBe(before);
 });
 it('all four directional schematic content cases keep case/fixed/source bands distinct',async()=>{
  const d=await load('bakery'),before=JSON.stringify(d);
  for(const angle of MBCO4E_PREVIEW_ROTATIONS){
   const r=mbco4eDimensionalPreview(d,{activeLevelId:'level_ground',gapKey:'oven',variant:'MBCO-4E',rotationDeg:angle});
   const h=renderToStaticMarkup(<Mbco4eDimensionalPreviewContent result={r}/>);
   expect(h).toContain('data-role="mbco-dim-oven-diagram"');
   expect(h).toContain('data-angle="'+angle+'"');
   for(const role of ['frame','body','fixed','left-maintenance','right-maintenance','rear-maintenance','front-opening','source-span'])expect(h).toContain('data-role="mbco-dim-'+role+'"');
   expect(h).toContain(angle%180===0?'−70 / −100 mm':'−100 / −70 mm');
   expect(h).toContain(angle%180===0?'+395 / +460 mm':'+460 / +395 mm');
   expect(h).toContain('実離隔ではありません');expect(h).not.toContain('data-role="mbco-dim-height-diagram"');
  }
  expect(JSON.stringify(d)).toBe(before);
 });
 it('no-frame combination independently compares heights, optional value clearly applied, never displays plan coordinates',async()=>{
  const d=await load('bakery-equipment-line'),before=JSON.stringify(d);
  const mount=renderToStaticMarkup(<Mbco4eDimensionalPreviewPanel document={d} activeLevelId="level_ground" gapKey="oven-proofer-assembly"/>);
  expect(mount).toContain('aria-expanded="false"');expect(mount).not.toContain('data-role="mbco-dim-select"');
  for(const [variant,h,cat,sum]of [['MBCO-4E+MBKH-4E',1600,1560,1610],['MBCO-4E+MBK-4',1450,1410,1460]]as const){
   const a=mbco4eDimensionalPreview(d,{activeLevelId:'level_ground',gapKey:'oven-proofer-assembly',variant,hypotheticalHeightMm:h});
   const html=renderToStaticMarkup(<Mbco4eDimensionalPreviewContent result={a}/>);
   expect(html).toContain('H'+cat+' mm');expect(html).toContain('H'+sum+' mm');expect(html).toContain('差50 mm・接合未確認');
   expect(html).toContain('+40 mm');expect(html).toContain('−10 mm');expect(html).toContain('適用仮高さ H'+h+' mm');
   expect(html).toContain('元予約に座標・寸法なし');expect(html).not.toContain('data-role="mbco-dim-oven-diagram"');
  }expect(JSON.stringify(d)).toBe(before);
 });
 it('HOLD content cannot leak prior diagram or numeric residuals',async()=>{
  const d=await load('bakery');d.fixtures[0]!.x+=.001;
  const h=renderToStaticMarkup(<Mbco4eDimensionalPreviewContent result={mbco4eDimensionalPreview(d,{activeLevelId:'level_ground',gapKey:'oven',variant:'MBCO-4E',rotationDeg:0})}/>);
  expect(h).toContain('data-role="mbco-dim-stale"');expect(h).not.toContain('mbco-dim-oven-diagram');expect(h).not.toContain('−70');
 });
});
