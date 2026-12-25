import {describe,it,expect} from 'vitest';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {buildEquipmentDrawingDxf} from './fixtureDrawingDxf';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {HRF120_DRAWING,RTS90_DRAWING} from './strictRefrigerationDrawingReference';
const find=(node:SvgNode,role:string):SvgNode[]=>[...(node.attributes['data-role']===role?[node]:[]),...node.children.flatMap(child=>find(child,role))];
const meta=(root:SvgNode)=>JSON.parse(root.children.find(n=>n.name==='metadata')!.children[0]!.text);
const attr=(n:SvgNode,k:string)=>Number(n.attributes[k]);
const doc=(f:ReturnType<typeof createFixtureFromPreset>)=>makeDocument(createDefaultProject('retail'),[],[f],[]);
function fixture(d:typeof HRF120_DRAWING|typeof RTS90_DRAWING){return {...createFixtureFromPreset(findAssetPreset(d.id)!,2,2),rotation:37.125,id:d.id};}
function geometry(root:SvgNode){
 const den=attr(root,'data-scale-denominator'),front=find(root,'equipment-view').find(v=>v.attributes['data-view']==='front')!,env=find(front,'equipment-registered-envelope')[0]!;
 const x=attr(env,'x'),y=attr(env,'y');
 return {den,front,rect:(r:SvgNode)=>({x:(attr(r,'x')-x)*den,y:(attr(r,'y')-y)*den,w:attr(r,'width')*den,h:attr(r,'height')*den}),line:(l:SvgNode)=>({x1:(attr(l,'x1')-x)*den,y1:(attr(l,'y1')-y)*den,x2:(attr(l,'x2')-x)*den,y2:(attr(l,'y2')-y)*den})};
}
const close=(a:Record<string,number>,b:Record<string,number>)=>{for(const k of Object.keys(b))expect(a[k]).toBeCloseTo(b[k]!,5);};
describe('closed refrigeration orthographic front reference',()=>{
 it('HRF front shows 4 source door rectangles and only source height datums',()=>{
  const f=fixture(HRF120_DRAWING),d=doc(f),before=JSON.stringify(d),svg=buildEquipmentDrawingSvg(d,f.id),root=parseSvg(svg),g=geometry(root);
  expect(g.den).toBe(20);expect(find(root,'equipment-refrigeration-nominal-body')).toHaveLength(2);
  const doors=find(g.front,'equipment-reference-hrf120-source-door');expect(doors).toHaveLength(4);
  const expected=[{x:25,y:1066,w:563,h:706},{x:25,y:340,w:563,h:706},{x:612,y:1066,w:563,h:706},{x:612,y:340,w:563,h:706}];
  for(const [i,r]of doors.entries())close(g.rect(r),expected[i]!);
  close(g.line(find(g.front,'equipment-reference-hrf120-source-panel-base')[0]!),{x1:0,y1:323,x2:1200,y2:323});
  close(g.line(find(g.front,'equipment-reference-refrigeration-source-foot-height')[0]!),{x1:0,y1:1820,x2:1200,y2:1820});
  expect(meta(root).registeredDimensionsMm).toEqual({width:1200,depth:683,height:1910});expect(meta(root).manufacturerNominalDimensionsMm).toEqual({width:1200,depth:650,height:1910});
  expect(meta(root).reference.modelReferenceMm.frontSourceDoorBottomFLsMm).toEqual([138,864]);
  const dxf=buildEquipmentDrawingDxf(d,f.id);expect(dxf).toContain('ROLE=equipment-reference-hrf120-source-door');expect(dxf).toContain('FRONT SOURCE DOORS 563 X 706');
  expect(()=>splitEquipmentDrawingForPdf(svg)).not.toThrow();expect(JSON.stringify(d)).toBe(before);
 });
 it('RTS front shows official width datum and explicitly schematic pane seam, no claimed opening height',()=>{
  const f=fixture(RTS90_DRAWING),d=doc(f),svg=buildEquipmentDrawingSvg(d,f.id),root=parseSvg(svg),g=geometry(root);
  expect(g.den).toBe(10);const bays=find(g.front,'equipment-reference-rts90-source-width-datum');expect(bays).toHaveLength(2);
  close(g.line(bays[0]!),{x1:220,y1:40,x2:220,y2:700});close(g.line(bays[1]!),{x1:849,y1:40,x2:849,y2:700});
  close(g.line(find(g.front,'equipment-reference-rts90-source-worktop')[0]!),{x1:0,y1:40,x2:900,y2:40});
  close(g.line(find(g.front,'equipment-reference-refrigeration-source-foot-height')[0]!),{x1:0,y1:700,x2:900,y2:700});
  const seam=find(g.front,'equipment-reference-rts90-approximate-glass-seam')[0]!;close(g.line(seam),{x1:534.5,y1:40,x2:534.5,y2:700});
  expect(seam.attributes['stroke-dasharray']).toBe('.5 1');expect(svg).toContain('縦線は幅位置のみ／茶点線は引戸境界模式');
  expect(meta(root).reference.modelReferenceMm.frontSourceBayWidthsMm).toEqual([220,629,51]);
  expect(meta(root).registeredDimensionsMm).toEqual({width:900,depth:459,height:800});expect(meta(root).manufacturerNominalDimensionsMm).toEqual({width:900,depth:450,height:800});
  const dxf=buildEquipmentDrawingDxf(d,f.id);expect(dxf).toContain('ROLE=equipment-reference-rts90-approximate-glass-seam');
  expect(dxf).toContain('DATUM ENDPOINTS AND GLASS SEAM SCHEMATIC');
  expect(()=>splitEquipmentDrawingForPdf(svg)).not.toThrow();
 });
 it('wrong W/D/H or SKU identity has no nominal or front detail, still three registered rectangles',()=>{
  for(const d of [HRF120_DRAWING,RTS90_DRAWING]){
   const f=fixture(d);
   for(const x of [{...f,depth:f.depth+.0001},{...f,manufacturer:'wrong'}]){
    const svg=buildEquipmentDrawingSvg(doc(x),x.id),root=parseSvg(svg);
    expect(find(root,'equipment-registered-envelope')).toHaveLength(3);expect(find(root,'equipment-refrigeration-nominal-body')).toHaveLength(0);expect(find(root,'equipment-reference-lines')).toHaveLength(0);
    expect(buildEquipmentDrawingDxf(doc(x),x.id)).not.toContain('ROLE=equipment-reference-refrigeration-source-foot-height');
   }
  }
 });
});
