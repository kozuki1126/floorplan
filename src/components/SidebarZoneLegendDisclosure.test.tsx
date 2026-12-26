import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { createDefaultProject, ZONE_KINDS } from '../data/templates';
import type { Zone, ZoneKind } from '../types';
import { Sidebar } from './Sidebar';

const project=createDefaultProject('supermarket');
const kinds:ZoneKind[]=['receiving','storage','dairy','sales','produce','checkout','queue','entrance'];
const zones:Zone[]=kinds.map((kind,i)=>({id:'qa-zone-'+i,name:'QA '+kind,kind,levelId:'level_ground',x:i,y:0,width:1,depth:1,color:i===0?'#123456':ZONE_KINDS[kind].color,locked:i===0,required:i===1,notes:''}));
function render(items:Zone[],readOnly=false){
 const cb=vi.fn(),before=JSON.stringify([project,items]);
 const html=renderToStaticMarkup(<Sidebar project={project} zones={items} selection={null} readOnly={readOnly} onUpdateProject={cb} onGenerate={cb} onGenerateArchitecture={cb} onAutoFixtures={cb} onAddZone={cb} onSelect={cb}/>);
 expect(cb).not.toHaveBeenCalled();expect(JSON.stringify([project,items])).toBe(before);return html;
}
function legendMarkup(html:string){return html.match(/<div class="legend">([\s\S]*?)<\/div>/)?.[1]??'';}
function expectedLegend(items:Zone[]){
 return Object.entries(ZONE_KINDS).filter(([kind])=>items.some(z=>z.kind===kind)).map(([,meta])=>'<span class="legend-item"><span class="swatch" style="background:'+meta.color+'"></span>'+meta.label+'</span>').join('');
}
describe('many-kind zone legend only',()=>{
 it('defaults closed for >=6 distinct known kinds, keeps the exact canonical names, colors and source order',()=>{
  for(const items of [zones.slice(0,6),zones]){
   const html=render(items);
   expect(html).toContain('<details class="panel-block sidebar-zone-legend-disclosure" data-role="zone-legend-disclosure"><summary>用途の凡例（'+items.length+'）</summary>');
   expect(legendMarkup(html)).toBe(expectedLegend(items));
   expect(html).toContain('data-zone-id="qa-zone-0"');expect(html).toContain('style="background:#123456"');
   expect(legendMarkup(html)).not.toContain('#123456');
   expect(html).toContain('badge-required');expect(html).toContain('lucide-lock');
  }
  expect(render(zones,true)).toContain('<summary>用途の凡例（8）</summary>');
 });
 it('preserves the original static section for four/five or fewer kinds including duplicates and empty plans',()=>{
  for(const items of [[],zones.slice(0,4),zones.slice(0,5),[...zones.slice(0,5),{...zones[0],id:'qa-duplicate-kind'}]]){
   const html=render(items);
   expect(html).not.toContain('zone-legend-disclosure');
   expect(html).toContain('<section class="panel-block"><h2>用途の凡例</h2><div class="legend">'+expectedLegend(items)+'</div></section>');
  }
 });
 it('uses a local project-keyed preference and only scoped 44px summary layout, retaining native Space toggle',()=>{
  const source=readFileSync(new URL('./Sidebar.tsx',import.meta.url),'utf8');
  expect(source).toContain('const zoneLegendOpen = zoneLegendDisclosure.projectId === project.id && zoneLegendDisclosure.open;');
  expect(source).toContain('current.projectId === project.id ? current : { projectId: project.id, open: false }');
  expect(source).toContain('open={zoneLegendOpen}');
  expect(source).toContain("if (event.code === 'Space') event.stopPropagation();");
  const css=readFileSync(new URL('./SidebarZoneLegendDisclosure.css',import.meta.url),'utf8');
  expect(css).toContain('.sidebar > details.sidebar-zone-legend-disclosure[data-role="zone-legend-disclosure"] > summary');
  expect(css).toContain('min-height: 44px;');
  expect(css).not.toContain('font-size');expect(css).not.toContain('overflow: hidden');expect(css).not.toContain('text-overflow');expect(css).not.toContain('.zone-list');
 });
});
