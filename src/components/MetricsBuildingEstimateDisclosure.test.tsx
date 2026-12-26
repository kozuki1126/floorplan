import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createDefaultProject } from '../data/templates';
import { createFixture } from '../data/fixtures';
import { analyzeDesign, analyzeDesignScope } from '../lib/analysis';
import { MANUFACTURER_REFERENCE_SCOPE_NOTE } from '../lib/manufacturerReferenceBudget';
import { formatYen } from '../lib/geometry';
import type { Wall, Ceiling, Level, MaterialDefinition } from '../types';
import { MetricsPanel } from './MetricsPanel';

describe('building/finish estimate overview native disclosure',()=>{
  const project=createDefaultProject('retail');
  const fixtures=[{...createFixture('shelf',1,1,'level_ground'),id:'unit-a',name:'什器A',unitCostYen:15000,phase:'new' as const}];
  const walls:Wall[]=[
    {id:'wall-a',name:'新設壁A',phase:'new',levelId:'level_ground',start:{x:0,y:0},end:{x:2,y:0},height:3,thickness:.12,baseOffset:0,locked:false},
    {id:'wall-old',name:'既設壁（除外）',phase:'existing',levelId:'level_ground',start:{x:0,y:1},end:{x:2,y:1},height:3,thickness:.12,baseOffset:0,locked:false},
    {id:'wall-b',name:'新設壁B',phase:'new',levelId:'level_upper',start:{x:0,y:0},end:{x:4,y:0},height:3,thickness:.12,baseOffset:0,locked:false},
    {id:'wall-demolish',name:'撤去壁（除外）',phase:'demolish',levelId:'level_ground',start:{x:0,y:2},end:{x:2,y:2},height:3,thickness:.12,baseOffset:0,locked:false},
  ];
  const ceilings:Ceiling[]=[
    {id:'ceiling-a',name:'新設天井A',levelId:'level_ground',x:0,y:0,width:3,depth:2,elevation:2.7,thickness:.1,locked:false},
    {id:'ceiling-b',name:'新設天井B',levelId:'level_upper',x:0,y:0,width:4,depth:3,elevation:2.7,thickness:.1,locked:false},
  ];
  const levels:Level[]=[
    {id:'level_ground',name:'1階',elevation:0,height:3.5,locked:false},
    {id:'level_upper',name:'2階',elevation:3.5,height:3.5,locked:false},
  ];
  const input={project,zones:[],fixtures,walls,ceilings,levels};
  function disclosure(html:string){
    const start=html.indexOf('data-role="building-estimate-disclosure"'),end=html.indexOf('</details>',start);
    expect(start).toBeGreaterThan(0);expect(end).toBeGreaterThan(start);
    return {start,end,markup:html.slice(html.lastIndexOf('<details',start),end)};
  }
  it('keeps original table markup, order and formatting under one closed native details; zero-cost rows remain',()=>{
    const analysis=analyzeDesign({...input,scopeKind:'building'}),scope={kind:'building' as const,label:'全館',levelCount:2};
    const onScopeChange=vi.fn();const html=renderToStaticMarkup(<MetricsPanel project={project} zones={[]} fixtures={fixtures} analysis={analysis} scope={scope} onScopeChange={onScopeChange}/>);
    const lines=analysis.costLines.filter(l=>l.category!=='fixture');
    expect(lines.map(l=>[l.category,l.label,l.subtotalYen])).toEqual([
      ['wall','新設壁A / 仕上未設定',0],['wall','新設壁B / 仕上未設定',0],['ceiling','新設天井A / 仕上未設定',0],['ceiling','新設天井B / 仕上未設定',0],
    ]);
    const expectedTable=renderToStaticMarkup(<table className="cost-table">
      <thead><tr><th>建築・仕上</th><th>数量</th><th>単価</th><th>小計</th></tr></thead>
      <tbody>{lines.map((line,index)=><tr key={`${line.category}-${index}`}><td>{line.label}</td><td className="num">{line.quantity.toFixed(1)}{line.unit}</td><td className="num">{formatYen(line.unitPriceYen)}</td><td className="num">{formatYen(Math.round(line.subtotalYen))}</td></tr>)}</tbody>
    </table>);
    const total=formatYen(Math.round(lines.reduce((s,l)=>s+l.subtotalYen,0))),d=disclosure(html);
    expect(d.markup.slice(0,d.markup.indexOf('>'))).not.toContain('open=""');
    expect(d.markup).toContain(`aria-label="建築・仕上内訳：壁 2行、天井 2行、概算合計 ${total}"`);
    expect(d.markup).toContain(`<span>壁 2行 / 天井 2行</span><strong>${total}</strong>`);
    expect(d.markup).toContain(expectedTable);expect(d.markup.match(/<table/g)).toHaveLength(1);
    expect(d.markup).not.toContain('既設壁（除外）');expect(d.markup).not.toContain('撤去壁（除外）');
    expect(d.markup).not.toContain('什器A');
    expect(html.indexOf('登録範囲合計')).toBeLessThan(d.start);
    expect(html.indexOf('data-role="fixture-estimate-disclosure"')).toBeLessThan(d.start);
    expect(html.indexOf('data-role="manufacturer-reference-budget"')).toBeGreaterThan(d.end);
    expect(html.indexOf(MANUFACTURER_REFERENCE_SCOPE_NOTE)).toBeGreaterThan(d.end);
    expect(html.indexOf('設備要求')).toBeGreaterThan(d.end);
    expect(html.indexOf('既存物と撤去物は合計から除外')).toBeGreaterThan(d.end);
    expect(onScopeChange).not.toHaveBeenCalled();
  });
  it('reports scoped line counts rather than areas, omits other floor rows',()=>{
    const {analysis,scope}=analyzeDesignScope(input,'level_ground');
    const html=renderToStaticMarkup(<MetricsPanel project={project} zones={[]} fixtures={fixtures} analysis={analysis} scope={scope} onScopeChange={vi.fn()}/>);
    const d=disclosure(html);
    expect(d.markup).toContain('壁 1行 / 天井 1行');
    expect(d.markup).toContain('新設壁A');expect(d.markup).toContain('新設天井A');
    expect(d.markup).not.toContain('新設壁B');expect(d.markup).not.toContain('新設天井B');
    expect(html).toContain('全館避難は全館で評価');
  });
  it('sums unrounded building subtotals using existing aggregate rounding and not fixture cost',()=>{
    const material:MaterialDefinition={id:'price',name:'仕上A',category:'wall',baseColor:'#ffffff',roughness:.8,metalness:0,opacity:1,textureScale:1,unitCostYen:123.45};
    const analysis=analyzeDesign({...input,walls:walls.map(w=>({...w,materialId:material.id})),ceilings:ceilings.map(c=>({...c,materialId:material.id})),materials:[material]});
    const lines=analysis.costLines.filter(l=>l.category!=='fixture'),sum=lines.reduce((s,l)=>s+l.subtotalYen,0);
    expect(sum).toBeCloseTo((12+24+6+12)*123.45,8);
    expect(analysis.totalCostYen).toBeCloseTo(sum+15000,8);
    const html=renderToStaticMarkup(<MetricsPanel project={project} zones={[]} fixtures={fixtures} analysis={analysis} scope={{kind:'building',label:'全館',levelCount:2}} onScopeChange={vi.fn()}/>);
    const d=disclosure(html);
    expect(d.markup).toContain(`<span>壁 2行 / 天井 2行</span><strong>${formatYen(Math.round(sum))}</strong>`);
    expect(d.markup).not.toContain(`<strong>${formatYen(Math.round(analysis.totalCostYen))}</strong>`);
  });
  it('preserves no-building-row state and independent estimate/critical references',()=>{
    const analysis=analyzeDesign({project,zones:[],fixtures,walls:[walls[1],walls[3]],ceilings:[]});
    const html=renderToStaticMarkup(<MetricsPanel project={project} zones={[]} fixtures={fixtures} analysis={analysis} scope={{kind:'building',label:'全館',levelCount:1}} onScopeChange={vi.fn()}/>);
    expect(html).not.toContain('data-role="building-estimate-disclosure"');
    expect(html).toContain('data-role="fixture-estimate-disclosure"');
    expect(html).toContain('data-role="manufacturer-reference-budget"');
    expect(html).toContain(MANUFACTURER_REFERENCE_SCOPE_NOTE);
    expect(html).toContain('設備要求');
  });
});
