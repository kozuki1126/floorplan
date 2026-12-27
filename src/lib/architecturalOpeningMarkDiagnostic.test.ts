import { describe,it,expect } from 'vitest';
import { readFileSync } from 'node:fs';
import type { FloorplanDocument } from '../types';
import { inspectOpeningScheduleCandidate } from './openingScheduleObservation';
import { parseSvg,type SvgNode } from './svgCanvasRenderer';
import { SUPPORTED } from './architecturalOpeningFontCoverage';
import { verifyFont } from './architecturalOpeningFontPack';
import { ARCHITECTURAL_OPENING_FONT_PACK_PATH } from './architecturalOpeningFontLoader';
import { prepareFonts } from './architecturalOpeningNativePdf';
import { inspectOpeningMarkDiagnostic,inspectExactOpeningMarkNodes,measureOpeningMarkLanes,assertOpeningMarkRasterIsolation,splitAdmittedOpeningMarks } from './architecturalOpeningMarkDiagnostic';

const source=(name:string)=>JSON.parse(readFileSync(new URL('./openingMarkDiagnosticFixtures/'+name+'.json',import.meta.url),'utf8')) as FloorplanDocument;
const all=(n:SvgNode):SvgNode[]=>[n,...n.children.flatMap(all)];
const tagGroup=(n:SvgNode)=>n.children.find(v=>v.attributes.id==='opening-tags')!;
function admitted(name:string){
 const d=source(name),s=inspectOpeningScheduleCandidate(d,d.levels[0]!.id,SUPPORTED);
 if(!s.ok)throw Error('prior AOP2 source unexpectedly rejected '+s.reason);
 return {d,s};
}
describe('AOP3 independent opening MARK diagnosis; existing AOP2 unchanged',()=>{
 it.each(['dwp-50','dwp-100','e01'])('strict source-mark/schedule bijection from existing actual fixture %s',name=>{
  const {d,s}=admitted(name),before=JSON.stringify(d),original=JSON.stringify(s.rasterRoot);
  const out=inspectOpeningMarkDiagnostic(d,d.levels[0]!.id);
  expect(out.ok).toBe(true);if(!out.ok)throw Error(out.reason);
  expect(out.sourceSvg).toBe(s.svg);expect(JSON.stringify(out.controlRasterRoot)).toBe(original);
  expect(out.marks.map(m=>[m.mark,m.openingId,m.hostWallId,m.origin])).toEqual(s.rows.map(r=>[r.mark,r.openingId,r.hostWallId,r.origin]));
  const expected=structuredClone(s.rasterRoot);
  for(const n of tagGroup(expected).children)n.children=n.children.slice(0,2);
  expect(out.rasterRoot).toEqual(expected);expect(JSON.stringify(s.rasterRoot)).toBe(original);expect(JSON.stringify(d)).toBe(before);
  expect(tagGroup(out.controlRasterRoot).children.every(n=>n.children.length===3)).toBe(true);
  expect(tagGroup(out.rasterRoot).children.every(n=>n.children.length===2&&n.children[0]?.name==='title'&&n.children[1]?.name==='rect')).toBe(true);
  expect(all(out.rasterRoot).filter(n=>n.attributes['data-opening-tag']!==undefined)).toHaveLength(out.marks.length);
  expect(all(out.latePaintRoot).some(n=>n.attributes.id==='opening-tags')).toBe(false);
  for(const m of out.marks){expect(m.box.right-m.box.left).toBeCloseTo(14.4,8);expect(m.box.bottom-m.box.top).toBeCloseTo(7.5,8);expect(m.fontSizeMm).toBeCloseTo(4.2,8);}
 });
 it.each(['clamp','unknown','r01-wrapped','t300-wrapped'])('never bypasses prior AOP2 admission negative %s',name=>{
  const d=source(name);expect(inspectOpeningMarkDiagnostic(d,d.levels[0]!.id).ok).toBe(false);
 });
 it('rejects rotated/rewritten nodes, unknown glyphs, missing/extra tags, style overrides or overlap before raster',()=>{
  const {s}=admitted('dwp-50');
  const mutate=(change:(root:SvgNode)=>void,reason:RegExp)=>{
   const r=parseSvg(s.svg);change(r);
   expect(()=>inspectExactOpeningMarkNodes(r,s.rows,SUPPORTED)).toThrow(reason);
  };
  mutate(r=>{const n=tagGroup(r).children[0]!;n.attributes.transform=n.attributes.transform!.replace('rotate(0)','rotate(90)');},/rotated/);
  mutate(r=>{tagGroup(r).children[0]!.children[2]!.attributes['font-size']='16';},/literal text\/style/);
  mutate(r=>{tagGroup(r).children.pop();},/bijection/);
  mutate(r=>{tagGroup(r).children.push(structuredClone(tagGroup(r).children[0]!));},/bijection/);
  mutate(r=>{tagGroup(r).children[0]!.attributes['data-tag-detail']='D00 W1 @1';},/source detail/);
  mutate(r=>{const [a,b]=tagGroup(r).children;expect(a&&b).toBeTruthy();for(const k of ['transform','data-tag-screen-x','data-tag-screen-y','data-tag-x','data-tag-y'])b!.attributes[k]=a!.attributes[k]!;},/overlap/);
  const reduced=new Set(SUPPORTED);reduced.delete(s.rows[0]!.mark.codePointAt(0)!);
  expect(()=>inspectExactOpeningMarkNodes(parseSvg(s.svg),s.rows,reduced)).toThrow(/unknown glyph/);
 });
 it('requires exact existing AOP2 raster split and does not allow manually altered raster source',()=>{
  const {s}=admitted('e01');const bad=structuredClone(s);tagGroup(bad.rasterRoot).children[0]!.children[2]!.attributes.fill='#000000';
  expect(()=>splitAdmittedOpeningMarks(bad)).toThrow(/AOP2 raster source changed/);
 });
 it('uses existing verified bold Noto companion font metrics at fixed 4.2mm; no shrinking or missing font',async()=>{
  const {s}=admitted('e01'),out=splitAdmittedOpeningMarks(s);
  const bytes=Uint8Array.from(readFileSync(new URL('../../public/'+ARCHITECTURAL_OPENING_FONT_PACK_PATH,import.meta.url)));
  const fonts=await verifyFont(bytes.buffer),{pdf}=prepareFonts(s,fonts);
  const measured=measureOpeningMarkLanes(out.marks,(mark,size)=>{pdf.setFont('FloorplanOpeningGeneralJPV2-Bold','normal');pdf.setFontSize(size);return pdf.getTextWidth(mark);});
  expect(measured).toHaveLength(out.marks.length);
  for(const m of measured){expect(m.measuredWidthMm).toBeGreaterThan(0);expect(m.metricInkBox.left).toBeGreaterThanOrEqual(m.inkLane.left);expect(m.metricInkBox.right).toBeLessThanOrEqual(m.inkLane.right);expect(m.fontSizePt).toBeCloseTo(4.2*72/25.4,8);}
  expect(()=>measureOpeningMarkLanes(out.marks,()=>100)).toThrow(/lane HOLD/);
  expect(()=>measureOpeningMarkLanes(out.marks,()=>NaN)).toThrow(/font metrics/);
 });
 it('raster isolation synthetic unit control only: one exact lane, later paint/non-target/invisible reject',()=>{
  const {s}=admitted('e01'),out=splitAdmittedOpeningMarks(s);
  expect(out.marks).toHaveLength(1);
  const m=out.marks[0]!,w=3360,h=2376,control=new Uint8ClampedArray(w*h*4),candidate=new Uint8ClampedArray(w*h*4),late=new Uint8ClampedArray(w*h*4);
  control.fill(255);candidate.fill(255);
  const x=Math.floor(m.centerMm.x*8),y=Math.floor(m.centerMm.y*8),i=(y*w+x)*4;
  candidate[i]=0;expect(assertOpeningMarkRasterIsolation(out.marks,control,candidate,late)).toEqual([1]);
  late[i+3]=1;expect(()=>assertOpeningMarkRasterIsolation(out.marks,control,candidate,late)).toThrow(/later paint/);late[i+3]=0;
  candidate[0]=0;expect(()=>assertOpeningMarkRasterIsolation(out.marks,control,candidate,late)).toThrow(/non-target/);candidate[0]=255;
  candidate[i]=255;expect(()=>assertOpeningMarkRasterIsolation(out.marks,control,candidate,late)).toThrow(/invisible\/empty/);
  expect(()=>assertOpeningMarkRasterIsolation(out.marks,control,candidate.subarray(4),late)).toThrow(/raster geometry/);
 });
});
