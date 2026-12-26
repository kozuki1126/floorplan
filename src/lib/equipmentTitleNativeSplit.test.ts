import {describe,it,expect} from 'vitest';
import {createFixtureFromPreset,findAssetPreset} from '../data/fixtureAssets';
import {createDefaultProject} from '../data/templates';
import type {Fixture} from '../types';
import {makeDocument} from './storage';
import {buildEquipmentDrawingSvg} from './fixtureDrawingSvg';
import {splitEquipmentDrawingForPdf} from './fixtureDrawingExport';
import {MGF18K_DRAWING} from './mgf18kDrawingReference';
import {prepareEquipmentTitleNativeSplit,TITLE,CONFORMITY,WARNING} from './equipmentTitleNativeSplit';
import {missingEquipmentTitleGlyphs,verifyEquipmentTitleFontPack,isVerifiedEquipmentTitleFonts} from './equipmentTitleFontPack';
import type {SvgNode} from './svgCanvasRenderer';
const source=()=>{const f:Fixture={...createFixtureFromPreset(findAssetPreset(MGF18K_DRAWING.id)!,3,2),id:'mgf18k',rotation:37.125,phase:'new'};const d=makeDocument(createDefaultProject('restaurant'),[],[f],[]);return {f,d,svg:buildEquipmentDrawingSvg(d,f.id)};};
const bsSource=()=>{const f:Fixture={id:'sink-1',name:'BS2-126N',kind:'custom',levelId:'level_ground',x:1,y:1,width:1.2,depth:.6,height:.8,rotation:30,color:'#ddd',locked:false,manufacturer:'マルゼン',model:'BS2-126N',assetPresetId:'maruzen-bs2-126n',shapeKey:'sink-double-no-backguard',placementMode:'floor'};const d=makeDocument(createDefaultProject('retail'),[],[f],[]);return buildEquipmentDrawingSvg(d,f.id);};
const texts=(n:SvgNode):string[]=>[...(n.name==='text'?[n.children.map(c=>c.text).join('')]:[]),...n.children.flatMap(texts)];
const nonText=(n:SvgNode):unknown=>n.name==='text'?null:{name:n.name,attributes:n.attributes,text:n.text,children:n.children.filter(c=>c.name!=='text').map(nonText)};
describe('E1 independent equipment identity-title text split (not actual PDF proof)',()=>{
 it.each(['mgf','sink'])('exact original shapes/dimensions and eight removed text nodes only (%s)',kind=>{
  const svg=kind==='mgf'?source().svg:bsSource(),baseline=splitEquipmentDrawingForPdf(svg),candidate=prepareEquipmentTitleNativeSplit(svg);
  expect(candidate.original).toEqual(baseline);expect(candidate.labels.map(x=>x.role)).toEqual(['title','identity','view-top','view-front','view-right','conformity','warning','scale']);
  expect(candidate.labels.map(x=>[x.role,x.sourceSizeMm,x.nativePrintSizeMm])).toEqual([['title',6,6],['identity',3.8,3.8],['view-top',4,3.5],['view-front',4,3.5],['view-right',4,3.5],['conformity',3.2,3.2],['warning',3.2,3.2],['scale',3.2,3.2]]);
  expect(candidate.labels.filter(x=>x.role==='title'||x.role==='conformity'||x.role==='warning').map(x=>x.text)).toEqual([TITLE,CONFORMITY,WARNING]);
  expect(candidate.labels.find(x=>x.role==='identity')?.text).toContain(kind==='mgf'?'MGF-18K':'BS2-126N');
  expect(candidate.original.labels.map(l=>l.text)).toEqual(kind==='mgf'?['W 430','H 1015','D 600']:['W 1200','H 800','D 600']);
  expect(nonText(candidate.rasterRoot)).toEqual(nonText(baseline.rasterRoot));
  const old=texts(baseline.rasterRoot),now=texts(candidate.rasterRoot);expect(now).toHaveLength(old.length-8);
  const accounted=[...now,...candidate.labels.map(l=>l.text)].sort();expect(accounted).toEqual(old.sort());
  expect(missingEquipmentTitleGlyphs(candidate.labels.map(l=>l.text))).toEqual([]);
 });
 it('source document and exact canonical SVG not modified',()=>{const {f,d,svg}=source(),before=JSON.stringify(d);prepareEquipmentTitleNativeSplit(svg);expect(JSON.stringify(d)).toBe(before);expect(buildEquipmentDrawingSvg(d,f.id)).toBe(svg);});
 it('unverified title replacement, duplicate, changed style, forbidden transform and missing warning reject',()=>{
  const {svg}=source();
  // TITLE appears twice: document <title> metadata first and visible <text> second.
  // Target the exact visible text node rather than accidentally changing metadata.
  const visibleTitle=`<text x="20" y="19" font-size="6" font-weight="bold">${TITLE}</text>`;
  const changes:[string,string,string][]=[
   ['visible title replacement',visibleTitle,visibleTitle.replace(TITLE,'別表題')],
   ['actual visible node duplication',visibleTitle,visibleTitle+visibleTitle],
   ['title style change',visibleTitle,visibleTitle.replace('font-size="6"','font-size="5"')],
   ['forbidden view-caption transform','data-role="equipment-view-title"','data-role="equipment-view-title" transform="translate(1 0)"'],
   ['mandatory use warning removed',`>${WARNING}</text>`,'>施工可能</text>'],
   ['title coordinate collision',visibleTitle,visibleTitle.replace('y="19"','y="27"')],
  ];
  for(const [label,anchor,replacement]of changes){
   expect(svg.includes(anchor),label+' source anchor').toBe(true);
   const bad=svg.replace(anchor,replacement);expect(bad,label+' actually changed SVG').not.toBe(svg);
   expect(()=>prepareEquipmentTitleNativeSplit(bad),label).toThrow();
  }
 });
 it('unsupported glyph and no unverified pack; normal legacy font cannot be treated as E1 pack',async()=>{expect(missingEquipmentTitleGlyphs(['機器 マルゼン MGF-18K','𠮷🧪'])).toEqual(['𠮷','🧪']);expect(isVerifiedEquipmentTitleFonts({regularBase64:'',boldBase64:''})).toBe(false);expect((await verifyEquipmentTitleFontPack(new ArrayBuffer(0))).ok).toBe(false);});
});
