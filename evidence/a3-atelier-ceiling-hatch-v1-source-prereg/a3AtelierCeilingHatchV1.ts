import {parseSvg,type SvgNode} from './svgCanvasRenderer';
import {recoverySha} from './a3RecoveryCanonicalSource';
import {A3_VECTOR_FONT_CODEPOINTS_V1} from './a3ContinuationVectorReferenceV1';
export const ATELIER_C01_HATCH_V1='a3-atelier-c01-native-hatch-tape-v1';
export const ATELIER_ORDINARY_SVG_SHA256='0c492e37c74da15cfc3d7765b91190deb57304ac8e2b8eb1cad35e207c168c42';
export const ATELIER_ORDINARY_CANONICAL_SHA256='e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc';
const C01_ID='ceiling-atelier-facility-fitout-reference';
const BOUNDS=[347,223.99999999999997,627,584] as const;
const POINTS='347,223.99999999999997 627,223.99999999999997 627,584 347,584';
const LINE='M -3 3 L 3 -3 M 0 14 L 14 0 M 11 17 L 17 11';
type Bounds=readonly[number,number,number,number];
type Tile={ix:number;iy:number;originSvg:readonly[number,number];clipSvg:Bounds};
/** Exactly one known source polygon, not a general SVG pattern expander.
 * The tiny y=223.99999999999997 edge remains represented by tile row15. */
export function atelierC01ExactTileGridV1(bounds:Bounds):readonly Tile[]{
 if(bounds.some((x,i)=>!Object.is(x,BOUNDS[i])))throw Error('c01-exact-bounds-hold');
 const [x0,y0,x1,y1]=bounds,tiles:Tile[]=[];
 for(let iy=Math.floor(y0/14);iy<Math.ceil(y1/14);iy++)for(let ix=Math.floor(x0/14);ix<Math.ceil(x1/14);ix++){
  const x=ix*14,y=iy*14;tiles.push({ix,iy,originSvg:[x,y],clipSvg:[x,y,x+14,y+14]});
 }
 if(tiles.length!==567||tiles[0]?.ix!==24||tiles[0]?.iy!==15||tiles.at(-1)?.ix!==44||tiles.at(-1)?.iy!==41)throw Error('c01-tile-range-hold');
 return tiles;
}
const exact=(a:Record<string,string>,b:Record<string,string>)=>Object.keys(a).length===Object.keys(b).length&&Object.entries(b).every(([k,v])=>a[k]===v);
const FAIL=(issue:string,reason?:string)=>({ok:false as const,issue,reason,nativePdfProduced:false as const,publicExport:false as const,jisCertification:false as const});
export async function compileAtelierC01HatchSourceTapeV1(svg:string,canonical:string,enabled=false){
 if(enabled!==true)return FAIL('private-disabled');
 try{
  if(typeof svg!=='string'||svg.length>350000||await recoverySha(svg)!==ATELIER_ORDINARY_SVG_SHA256||typeof canonical!=='string'||await recoverySha(canonical)!==ATELIER_ORDINARY_CANONICAL_SHA256)return FAIL('c01-source-authority-hold');
  const root=parseSvg(svg);if(root.name!=='svg'||root.attributes['data-project-id']!=='fiction-atelier-facility-reference-v1'||root.attributes['data-document-revision']!=='2026-12-27T09:40:00.000Z'||root.attributes['data-scale-label']!=='1:100'||root.attributes.width!=='420mm'||root.attributes.height!=='297mm')return FAIL('c01-sheet-contract-hold');
  const d=JSON.parse(canonical) as {fixtures?:unknown[];zones?:unknown[];walls?:unknown[];openings?:unknown[];ceilings?:{id?:string;width?:number;depth?:number;elevation?:number;thickness?:number}[]};
  if(d.fixtures?.length!==13||d.zones?.length!==7||d.walls?.length!==6||d.openings?.length!==4||d.ceilings?.length!==1)return FAIL('c01-canonical-inventory-hold');
  const c=d.ceilings[0];if(c?.id!==C01_ID||c.width!==8.4||c.depth!==10.8||c.elevation!==2.74||c.thickness!==.06)return FAIL('c01-canonical-geometry-hold');
  const defs=root.children[3],group=root.children[15];
  if(defs?.name!=='defs'||group?.name!=='g'||!exact(group.attributes,{id:'ceilings','data-role':'ceiling-reference-overlay',fill:'url(#plan-ceiling-hatch)',stroke:'#526b79','stroke-opacity':'0.88','stroke-width':'1.45','stroke-dasharray':'12 6 2 6','stroke-linejoin':'round'})||group.children.length!==1)return FAIL('c01-source-group-hold');
  const pattern=defs.children[2],poly=group.children[0];
  if(pattern?.name!=='pattern'||!exact(pattern.attributes,{id:'plan-ceiling-hatch',width:'14',height:'14',patternUnits:'userSpaceOnUse'})||pattern.children.length!==2)return FAIL('c01-pattern-grammar-hold');
  const line=pattern.children[0],circle=pattern.children[1];
  if(line?.name!=='path'||!exact(line.attributes,{d:LINE,stroke:'#526b79','stroke-opacity':'0.38','stroke-width':'1.35'})||line.children.length||circle?.name!=='circle'||!exact(circle.attributes,{cx:'7',cy:'7',r:'1.15',fill:'#526b79','fill-opacity':'0.28'})||circle.children.length)return FAIL('c01-pattern-content-hold');
  if(poly?.name!=='polygon'||!exact(poly.attributes,{'data-ceiling-id':C01_ID,'data-ceiling-mark':'C01',points:POINTS})||poly.children.length!==1||poly.children[0]?.name!=='title')return FAIL('c01-polygon-hold');
  const sourceTitle=poly.children[0].children.map(x=>x.text).join('');
  if(sourceTitle!=='天井 架空内装・天井FL2740（設計仮定） · FL+2.74m')return FAIL('c01-title-hold');
  const glyphs=new Set<number>();const paintLeaves:SvgNode[]=[];const refs:string[]=[];const zones=new Set<string>();
  function walk(n:SvgNode,inText=false){
   if(n.name==='defs')return;
   if(n.attributes['data-zone-label'])zones.add(n.attributes['data-zone-label']);
   for(const v of Object.values(n.attributes))if(v.includes('url('))refs.push(v);
   if(['rect','line','polygon','path','circle','ellipse','text'].includes(n.name))paintLeaves.push(n);
   if(n.name==='#text'&&inText)for(const ch of n.text)glyphs.add(ch.codePointAt(0)!);
   for(const q of n.children)walk(q,inText||n.name==='text');
  }walk(root);
  if(paintLeaves.length!==321||paintLeaves.indexOf(poly)!==29||refs.filter(v=>v==='url(#plan-ceiling-hatch)').length!==1||refs.filter(v=>v==='url(#plan-shell-clip)').length!==2||refs.length!==3||glyphs.size!==218||JSON.stringify([...zones])!==JSON.stringify(['1','2','3','4','5','7']))return FAIL('c01-exact-leaf-inventory-hold');
  const supported=new Set<number>(A3_VECTOR_FONT_CODEPOINTS_V1);if([...glyphs].some(cp=>!supported.has(cp)))return FAIL('c01-font-coverage-hold');
  return {ok:true as const,profile:ATELIER_C01_HATCH_V1,sourceSvgSHA256:ATELIER_ORDINARY_SVG_SHA256,canonicalSHA256:ATELIER_ORDINARY_CANONICAL_SHA256,sourcePaintLeafIndex:29,sourcePath:'15/0',patternSourcePath:'3/2',sourceCeilingId:C01_ID,sourceCeilingMark:'C01',sourceTitle,sourceBoundsSvg:BOUNDS,sourcePolygon:[[347,223.99999999999997],[627,223.99999999999997],[627,584],[347,584]],paperMm:[420,297],scale:'1:100',mmPerSvg:.3,sourceDesignMm:[8400,10800,2740,60],sourcePattern:{originSvg:[0,0],tileSvg:[14,14],tileMm:[4.2,4.2],patternUnits:'userSpaceOnUse',patternContentUnits:'userSpaceOnUse',tileOverflow:'hidden',clipEachTile:true,clipWholePolygon:true,sourceLinePath:LINE,lineSubpaths:[[[-3,3],[3,-3]],[[0,14],[14,0]],[[11,17],[17,11]]],lineRgb:[82,107,121],lineAlpha:.38,lineWidthSvg:1.35,circleCenterSvg:[7,7],circleRadiusSvg:1.15,circleFillAlpha:.28,outlineAlpha:.88,outlineWidthSvg:1.45,outlineDashSvg:[12,6,2,6],outlineJoin:'round',paintOrder:['tile-line-subpaths','tile-circle-fill','outer-dashed-outline'],tiles:atelierC01ExactTileGridV1(BOUNDS)},fontCoverage218:true,nativeZoneCount:7,visiblePlanZoneMarks:[...zones],inheritedMissingZone6Mark:true,sourceOtherLeavesUnchanged:320,nativePdfProduced:false as const,fullDrawingTapeProduced:false as const,jisCertification:false as const,physicalAdmission:false as const,publicExport:false as const};
 }catch(e){return FAIL('c01-hatch-source-hold',e instanceof Error?e.message:'unknown');}
}
