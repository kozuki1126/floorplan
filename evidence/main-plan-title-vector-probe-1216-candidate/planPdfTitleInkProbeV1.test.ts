import {describe,it,expect} from 'vitest';
import cafeRaw from '../../evidence/fictional-store-audit-20261227/cafe.floorplan.json?raw';
import tenantRaw from '../../evidence/fictional-retail-tenant-convenience-20261227/atelier-v2-concept.floorplan.json?raw';
import {parseDocument} from './storage';
import {buildPlanSvg} from './planSvg';
import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {prepareTenantVectorStreetLabel} from './tenantPlanVectorPreviewStreetV1';
import {splitOverallDimensionsForPdf} from './planPdfVectorDimensions';
import {prepareTitleInkProbeV1,applyTitleInkProbeV1,TITLE_PROBE_CROP,type TitleInkProbeV1} from './planPdfTitleInkProbeV1';

const warning='寸法線ベクター試作（正本・施工・申請不可）';
function source(kind:'cafe'|'tenant'){
 const d=parseDocument(kind==='cafe'?cafeRaw:tenantRaw);if(!d)throw Error('existing native source rejected');
 const level=d.levels[0]!.id,svg=buildPlanSvg(d,{levelId:level,drawingScaleMode:'jis'}),root=prepareTenantVectorStreetLabel(parseSvg(svg.replace('>初期検討用図面（施工・申請用途不可）</text>',`>${warning}</text>`)),d,level);
 const base=splitOverallDimensionsForPdf(root.root,true,true,root.state==='tenant-corridor-entry');if(!base)throw Error('base rectangular preview rejected');
 return {d,svg,root:root.root,base};
}
function pixels(probe:TitleInkProbeV1){const p=new Uint8ClampedArray(TITLE_PROBE_CROP.pixelWidth*TITLE_PROBE_CROP.pixelHeight*4);p[3]=255;expect(probe.band.x>0).toBe(true);return p;}
describe('additional exact title-contract vector option after original static fallback',()=>{
 it.each(['cafe','tenant'] as const)('real authored %s source has retained raster title; only target removed with synthetic clear mask',kind=>{
  const {base,root,d}=source(kind),before=JSON.stringify(d),snapshot=JSON.stringify(root),baseSnapshot=JSON.stringify(base);
  expect(base.vectorLabels.some(l=>l.font==='draft-jp-title')).toBe(false);
  const probe=prepareTitleInkProbeV1(base,true);expect(probe).not.toBeNull();if(!probe)throw Error('exact generated footer not admitted');
  expect(probe.probeRoot.attributes.viewBox).toBe('70 850 1280 140');expect(probe.probeRoot.children).toHaveLength(6);
  expect(probe.probeRoot.children.some(n=>n.children[0]?.text===warning)).toBe(true);
  expect(probe.probeRoot.children.some(n=>n.attributes['data-kallax-wall-anchoring-required']==='true')).toBe(kind==='tenant');
  const target=base.rasterRoot.children.find(n=>n.attributes['data-role']==='title-block-drawing-contract')!;
  const result=applyTitleInkProbeV1(probe,pixels(probe));
  expect(result.vectorLines).toBe(base.vectorLines);expect(result.vectorRects).toBe(base.vectorRects);
  expect(result.vectorLabels.slice(0,-1)).toEqual(base.vectorLabels);
  expect(result.vectorLabels.at(-1)).toEqual({text:'図名 平面図 · 図番 FP-01 · 尺度 1:100 · 単位 mm',xMm:393,yMm:267.6,fontSizePt:14*.3*72/25.4,rgb:[79,93,87],font:'draft-jp-title',align:'right'});
  expect(result.rasterRoot.children).toEqual(base.rasterRoot.children.filter(n=>n!==target));
  expect(JSON.stringify(base)).toBe(baseSnapshot);expect(JSON.stringify(root)).toBe(snapshot);expect(JSON.stringify(d)).toBe(before);
 });
 it('ANY nonzero alpha in padded target, incorrect length, all-empty or missing native font retain exact old split',()=>{
  const {base}=source('cafe'),probe=prepareTitleInkProbeV1(base,true)!;expect(probe).not.toBeNull();
  expect(prepareTitleInkProbeV1(base,false)).toBeNull();
  const p=pixels(probe),b=probe.band,w=TITLE_PROBE_CROP.pixelWidth;
  for(const [x,y] of [[b.x,b.y],[b.x+b.width-1,b.y+b.height-1],[b.x+Math.floor(b.width/2),b.y+Math.floor(b.height/2)]]){
   const i=(y!*w+x!)*4+3;p[i]=1;expect(applyTitleInkProbeV1(probe,p)).toBe(base);p[i]=0;
  }
  expect(applyTitleInkProbeV1(probe,new Uint8Array(4))).toBe(base);
  expect(applyTitleInkProbeV1(probe,new Uint8Array(p.length))).toBe(base);
  expect(applyTitleInkProbeV1(probe,p)).not.toBe(base);
 });
 it('native and raster frame preserve their distinct paint and warning, never generate a duplicate',()=>{
  const cafe=source('cafe').base,tenant=source('tenant').base;
  for(const [base,stroke] of [[cafe,'none'],[tenant,'#39434a']] as const){
   const p=prepareTitleInkProbeV1(base,true)!;expect(p).not.toBeNull();
   const old=base.rasterRoot.children.find(n=>n.attributes['data-role']==='title-block')!;
   expect(old.attributes.stroke).toBe(stroke);expect(p.rasterRoot.children.find(n=>n.attributes['data-role']==='title-block')).toBe(old);
   const promoted=applyTitleInkProbeV1(p,pixels(p));expect(prepareTitleInkProbeV1(promoted,true)).toBeNull();
  }
 });
 it('strict source-only title, frame, tail, warning and role gates leave unsupported variants raster',()=>{
  const {base}=source('tenant'),root=base.rasterRoot,frame=root.children.find(n=>n.attributes['data-role']==='title-block')!,title=root.children.find(n=>n.attributes['data-role']==='title-block-drawing-contract')!,tail=root.children.slice(root.children.indexOf(frame)+1);
  const replace=(n:SvgNode,v:SvgNode)=>({...base,rasterRoot:{...root,children:root.children.map(x=>x===n?v:x)}});
  const changes=[
   replace(title,{...title,attributes:{...title.attributes,x:'1309'}}),
   replace(title,{...title,attributes:{...title.attributes,fill:'#000000'}}),
   replace(title,{...title,children:title.children.map((v,i)=>i===2?{...v,attributes:{...v.attributes,dx:'1'}}:v)}),
   replace(title,{...title,children:title.children.map((v,i)=>i===1?{...v,children:[{...v.children[0]!,text:' / '}]}:v)}),
   replace(frame,{...frame,attributes:{...frame.attributes,fill:'#fcfbf7'}}),
   replace(frame,{...frame,attributes:{...frame.attributes,stroke:'none'}}),
   replace(tail[0]!,{...tail[0]!,attributes:{...tail[0]!.attributes,transform:'translate(1 0)'}}),
   replace(tail[0]!,{...tail[0]!,attributes:{...tail[0]!.attributes,'data-role':'title-project-name'}}),
   replace(tail[2]!,{...tail[2]!,attributes:{...tail[2]!.attributes,'data-kallax-wall-anchoring-required':'false'}}),
   replace(tail[5]!,{...tail[5]!,children:[{...tail[5]!.children[0]!,text:'警告を削除'}]}),
   {...base,rasterRoot:{...root,children:[...root.children,title]}},
   {...base,rasterRoot:{...root,attributes:{...root.attributes,'font-family':'unknown'}}},
   {...base,rasterRoot:{...root,attributes:{...root.attributes,'data-drawing-number':'FP-99'}}},
   {...base,vectorLines:base.vectorLines.slice(0,6)},
  ];
  for(const v of changes)expect(prepareTitleInkProbeV1(v,true)).toBeNull();
 });
});
