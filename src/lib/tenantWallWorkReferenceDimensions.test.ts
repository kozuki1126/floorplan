import {describe,it,expect} from 'vitest';
import {wallWorkPlanDimensionOverlay,wallWorkFlDimensionOverlay} from './tenantWallWorkReferenceDimensions';
const rect=(x:number,y:number,w:number,h:number)=>[{x,y:y+h},{x:x+w,y:y+h},{x:x+w,y},{x,y}];
const tag=(s:string,role:string)=>{const t=s.match(new RegExp('<[^>]+data-role="'+role+'"[^>]*>'))?.[0];if(!t)throw Error(role);return t;};
const attrs=(t:string,k:string)=>{const v=t.match(new RegExp('(?:^| )'+k+'="([^"]*)"'))?.[1];if(v===undefined)throw Error(k);return v;};
const sub=(s:string,role:string)=>{const start=s.indexOf('<g data-role="'+role+'"');expect(start).toBeGreaterThanOrEqual(0);return s.slice(start,s.indexOf('</g>',start)+4);};
const paperLength=(line:string)=>Math.hypot(Number(attrs(line,'x2'))-Number(attrs(line,'x1')),Number(attrs(line,'y2'))-Number(attrs(line,'y1')));
describe('reference dimensions: overlay only, no geometry changes',()=>{
 it('actual pillar paper viewport can label wall 2000 and t120 without crossing the fixed polygon',()=>{
  const w=rect(18,88,100,6),p=rect(43,66,50,50),before=JSON.stringify([w,p]);
  const svg=wallWorkPlanDimensionOverlay(w,p,2000,120,20);
  expect(svg).toContain('data-state="dimensioned"');const l=sub(svg,'wall-length-dimension'),t=sub(svg,'wall-thickness-dimension');
  expect(attrs(tag(l,'wall-length-dimension'),'data-value-mm')).toBe('2000');expect(attrs(tag(t,'wall-thickness-dimension'),'data-value-mm')).toBe('120');
  expect(paperLength(tag(l,'dimension-span'))).toBeCloseTo(100,8);expect(paperLength(tag(t,'dimension-span'))).toBeCloseTo(6,8);
  expect(svg).toContain('>2000</text>');expect(svg).toContain('>t120</text>');expect(svg).toContain('font-size="3.2"');
  expect(JSON.stringify([w,p])).toBe(before);
 });
 it('1:50 supports same physical source dimensions on paper or falls back unambiguously without partial overlay',()=>{
  const svg=wallWorkPlanDimensionOverlay(rect(18,88,120,2.4),rect(78,78,20,20),6000,120,50);
  if(svg.includes('data-state="dimensioned"')){
   expect(paperLength(tag(sub(svg,'wall-length-dimension'),'dimension-span'))).toBeCloseTo(120,8);
   expect(paperLength(tag(sub(svg,'wall-thickness-dimension'),'dimension-span'))).toBeCloseTo(2.4,8);
  }else{expect(svg).toContain('寸法は下表参照');expect(svg).not.toContain('dimension-span');}
 });
 it('diagonal exact length/normal station, narrow bounds never force partially visible dimensions',()=>{
  const rad=37.125*Math.PI/180,u={x:Math.cos(rad),y:Math.sin(rad)},v={x:-u.y,y:u.x},a={x:50,y:70},b={x:a.x+u.x*60,y:a.y+u.y*60};
  const w=[{x:a.x+v.x*3,y:a.y+v.y*3},{x:b.x+v.x*3,y:b.y+v.y*3},{x:b.x-v.x*3,y:b.y-v.y*3},{x:a.x-v.x*3,y:a.y-v.y*3}];
  const svg=wallWorkPlanDimensionOverlay(w,rect(83,89,12,12),1200,120,20);
  if(svg.includes('data-state="dimensioned"')){expect(paperLength(tag(sub(svg,'wall-length-dimension'),'dimension-span'))).toBeCloseTo(60,8);expect(paperLength(tag(sub(svg,'wall-thickness-dimension'),'dimension-span'))).toBeCloseTo(6,8);}
  else expect(svg).toContain('寸法は下表参照');
  const blocked=wallWorkPlanDimensionOverlay(rect(18,66,160,110),rect(8,59,194,121),3200,2200,20);
  expect(blocked).toContain('data-state="table-reference"');expect(blocked).not.toContain('dimension-span');
  expect(wallWorkPlanDimensionOverlay(w,rect(83,89,12,12),1199,120,20)).toContain('table-reference');
 });
 it('true FL anchors and separate labels at top, fixed source top shifted label only, retains shared zero',()=>{
  const fy=(v:number)=>216-v/20;
  const s=wallWorkFlDimensionOverlay([0,2600],[0,3200],fy);
  expect(s).toContain('data-state="dimensioned"');expect(s).toContain('data-zero-label="original-shared-FL0"');
  expect(Number(attrs(tag(s,'wall-top-fl-label'),'data-paper-anchor-y'))).toBe(86);
  expect(Number(attrs(tag(s,'fixed-top-fl-label'),'data-paper-anchor-y'))).toBe(56);
  expect(s).toContain('>FL 2600</text>');expect(s).toContain('>FL 3200</text>');expect(s).not.toContain('bottom-fl-label');
 });
 it('near FL 0.1mm difference uses true per-side anchors, never rounds or inflates',()=>{
  const fy=(v:number)=>216-v/20;
  for(const h of [2799.9,2800,2800.1]){
   const s=wallWorkFlDimensionOverlay([0,h],[2800,3200],fy);
   expect(s).toContain('data-state="dimensioned"');
   expect(Number(attrs(tag(s,'wall-top-fl-label'),'data-paper-anchor-y'))).toBeCloseTo(fy(h),10);
   expect(Number(attrs(tag(s,'fixed-bottom-fl-label'),'data-paper-anchor-y'))).toBeCloseTo(76,10);
   expect(s).toContain('>FL '+h+'</text>');
  }
 });
 it('close labels use safe displacement or complete source table fallback; invalid intervals no annotation',()=>{
  const fy=(v:number)=>216-v/50;
  const s=wallWorkFlDimensionOverlay([1000,1000.1],[1000,1000.1],fy);
  if(s.includes('data-state="dimensioned"')){
   expect(Number(attrs(tag(s,'wall-top-fl-label'),'data-paper-anchor-y'))).toBeCloseTo(fy(1000.1),10);
   expect(Number(attrs(tag(s,'wall-bottom-fl-label'),'data-paper-anchor-y'))).toBeCloseTo(fy(1000),10);
  }else{expect(s).toContain('FL寸法は下表参照');expect(s).not.toContain('fl-dimension-text');}
  expect(wallWorkFlDimensionOverlay([50,50],[0,100],fy)).toContain('table-reference');
 });
});
