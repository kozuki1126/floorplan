import { deflateSync, inflateSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import round14FixtureJson from '../../evidence/round14/fixtures/round14-34-zone.floorplan.json?raw';
import { pdfArtifactLineage } from './exporters';
import { buildA3DrawingPdfBuffer } from './planPdfWorker';
import { buildPlanSvg } from './planSvg';
import { buildPlanSvgAsync } from './planSvgAsync';
import { parseSvg } from './svgCanvasRenderer';
import { splitOverallDimensionsForPdf } from './planPdfVectorDimensions';
import { parseDocument } from './storage';

// One opaque #fcfbf7 pixel, zlib-deflated as the Worker produces it.
const ONE_PIXEL_RASTER = { width: 1, height: 1, flateRgb: new Uint8Array(deflateSync(Buffer.from([0xfc, 0xfb, 0xf7]))) };

async function sha256(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

describe('Round14 34-zone export contract', () => {
  it('keeps the grayscale preview lineage separate from both original and hybrid A3',()=>{
    const doc=parseDocument(round14FixtureJson)!;
    const profiles=['a3-jis-plan','a3-vector-dimensions-preview','a3-gray-zoning-preview'] as const;
    const ids=profiles.map(profile=>pdfArtifactLineage(doc,profile,'level_ground'));
    expect(new Set(ids.map(x=>x.fileId)).size).toBe(3);
    expect(new Set(ids.map(x=>x.stableIdentity)).size).toBe(3);
    expect(ids[2]!.subject).toContain('not a certified construction document');
    expect(pdfArtifactLineage(doc,'a3-gray-zoning-preview','level_ground')).toEqual(ids[2]);
  });
  it('imports the native v4 JSON and preserves the fixed project/level scope', () => {
    const document = parseDocument(round14FixtureJson);
    expect(document).not.toBeNull();
    expect(document).toMatchObject({
      app: 'floorplan', version: 4, updatedAt: '2026-08-10T00:00:00.000Z',
      project: { id: 'project_round14_34_zone', frontage: 12, depth: 16 },
      levels: [{ id: 'level_ground', name: '1階' }],
    });
    expect(document?.zones).toHaveLength(34);
    expect(new Set(document?.zones.map((zone) => zone.id)).size).toBe(34);
  });

  it('keeps the dense SVG deterministic across sync and explicit non-browser fallback paths', async () => {
    const document = parseDocument(round14FixtureJson)!;
    const options = { levelId: 'level_ground', drawingScaleMode: 'jis' as const };
    const first = buildPlanSvg(document, options);
    const second = buildPlanSvg(document, options);
    const fallback = await buildPlanSvgAsync(document, options);

    expect(second).toBe(first);
    expect(fallback).toBe(first);
    expect(first).toContain('width="420mm" height="297mm"');
    expect(first).toContain('data-project-id="project_round14_34_zone"');
    expect(first).toContain('data-level-id="level_ground"');
    expect(first).toContain('data-drawing-profile="a3-jis-plan"');
    expect(first).toContain('data-drawing-identity="floorplan:project_round14_34_zone:level:level_ground:profile:a3-jis-plan"');
    expect(first).toContain('ゾーン34件');
    expect(first.match(/data-schedule-zone=/g)).toHaveLength(34);
    expect(first).toContain('data-dimension-value-mm="12000"');
    expect(first).toContain('data-dimension-value-mm="16000"');
  }, 15_000);

  it('assembles byte-identical A3 PDFs with stable lineage metadata and file hash', async () => {
    const document = parseDocument(round14FixtureJson)!;
    const lineage = pdfArtifactLineage(document, 'a3-jis-plan', 'level_ground');
    const metadata = {
      fileId: lineage.fileId,
      title: lineage.title,
      subject: lineage.subject,
      keywords: lineage.keywords,
      creator: 'floorplan v3.0',
    };
    const creationDate = "D:20260810000000+00'00'";
    const first = buildA3DrawingPdfBuffer(ONE_PIXEL_RASTER, creationDate, metadata);
    const second = buildA3DrawingPdfBuffer(ONE_PIXEL_RASTER, creationDate, metadata);
    const firstHash = await sha256(first);
    const secondHash = await sha256(second);
    const pdfText = new TextDecoder('latin1').decode(first);

    expect(new Uint8Array(second)).toEqual(new Uint8Array(first));
    expect(secondHash).toBe(firstHash);
    expect(firstHash).toBe('12b741274d5f2b7047f76728260d358fc5909d6a06bb6ebd5f7ebbb9c98c73c5');
    expect(firstHash).toMatch(/^[0-9a-f]{64}$/);
    expect(lineage.fileId).toMatch(/^[0-9a-f]{32}$/);
    expect(pdfText.toLowerCase()).toContain(lineage.fileId.toLowerCase());
    expect(pdfText).toContain('profile=a3-jis-plan');
    expect(pdfText).toContain('projectId=project_round14_34_zone');
    expect(pdfText).toContain('levelId=level_ground');
    const mediaBox = pdfText.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
    expect(Number(mediaBox?.[1])).toBeCloseTo(1190.55, 1);
    expect(Number(mediaBox?.[2])).toBeCloseTo(841.89, 1);
    expect(pdfText).toMatch(/\/Subtype \/Image[\s\S]*?\/Width 1[\s\S]*?\/Height 1[\s\S]*?\/ColorSpace \/DeviceRGB[\s\S]*?\/BitsPerComponent 8[\s\S]*?\/Filter \/FlateDecode/);
    expect(pdfText).not.toContain('/SMask');
  });
});

it('splits actual plan dimension strokes exactly once and emits native PDF paths at physical page coordinates',()=>{
  const document=parseDocument(round14FixtureJson)!;
  const root=parseSvg(buildPlanSvg(document,{levelId:'level_ground',drawingScaleMode:'jis'}));
  const snapshot=JSON.stringify(root),split=splitOverallDimensionsForPdf(root);
  expect(split).not.toBeNull();expect(split!.vectorLines).toHaveLength(10);
  expect(split!.vectorLabels.map(l=>l.text)).toEqual(['0','5m','1','2','3','4']);
  const japanese=splitOverallDimensionsForPdf(root,true)!;
  const jpLabels=japanese.vectorLabels.filter(l=>l.font==='draft-jp');
  expect(jpLabels.map(l=>l.text)).toEqual(['外形幅 12000','外形奥行 16000','▼ 道路・入口側']);
  expect(jpLabels.map(l=>l.angle)).toEqual([0,90,0]);
  expect(japanese.rasterRoot.children.some(n=>n.attributes['data-role']==='frontage-dimension'||n.attributes['data-role']==='depth-dimension')).toBe(false);
  const altered={...root,children:root.children.map(n=>n.attributes['data-role']==='frontage-dimension'?{...n,attributes:{...n.attributes,fill:'#123456'}}:n)};
  const guardedJapanese=splitOverallDimensionsForPdf(altered,true)!;
  expect(guardedJapanese.vectorLabels.filter(l=>l.font==='draft-jp').map(l=>l.text)).toEqual(['▼ 道路・入口側']);
  expect(guardedJapanese.rasterRoot.children.some(n=>n.attributes['data-role']==='frontage-dimension')).toBe(true);

  expect(japanese.rasterRoot.children.some(n=>n.attributes['data-role']==='street-label')).toBe(false);
  const street=root.children.find(n=>n.attributes['data-role']==='street-label')!;
  const streetLabel=jpLabels.find(l=>l.text==='▼ 道路・入口側')!;
  expect(streetLabel.xMm).toBeCloseTo(Number(street.attributes.x)*.3,6);
  expect(streetLabel.yMm).toBeCloseTo(Number(street.attributes.y)*.3,6);
  expect(split!.rasterRoot.children.includes(street)).toBe(true);
  const unsupportedStreetStyles:Record<string,string>[]=[{y:String(Number(street.attributes.y)+1)},{fill:'#ff0000'},{transform:'translate(1 0)'}];
  for(const changes of unsupportedStreetStyles){
    const changed={...street,attributes:{...street.attributes,...changes}};
    const unsafe=splitOverallDimensionsForPdf({...root,children:root.children.map(n=>n===street?changed:n)},true)!;
    expect(unsafe.vectorLabels.some(l=>l.text==='▼ 道路・入口側')).toBe(false);
    expect(unsafe.rasterRoot.children.includes(changed)).toBe(true);
  }

  const bar=split!.rasterRoot.children.find(n=>n.attributes['data-role']==='scale-bar')!;
  expect(bar.children.some(n=>n.attributes['data-role']==='scale-bar-title')).toBe(true);
  expect(split!.vectorRects).toHaveLength(6);
  const scaleRects=split!.vectorRects.filter(r=>r.fillRgb);
  expect(scaleRects).toHaveLength(5);
  const frame=split!.vectorRects.find(r=>!r.fillRgb)!;
  expect(frame).toEqual({xMm:21,yMm:257.4,widthMm:378,heightMm:36.6,strokeWidthMm:.48,strokeRgb:[57,67,74]});
  const titleFrame=root.children.find(n=>n.attributes['data-role']==='title-block')!;
  expect(split!.rasterRoot.children.find(n=>n.attributes['data-role']==='title-block')?.attributes).toEqual({...titleFrame.attributes,stroke:'none'});
  const firstTitle=root.children[root.children.indexOf(titleFrame)+1]!;
  const unsafeTitle={...firstTitle,children:[{...firstTitle.children[0]!,text:'広'.repeat(200)}]};
  const unsafeFrame=splitOverallDimensionsForPdf({...root,children:root.children.map(n=>n===firstTitle?unsafeTitle:n)})!;
  expect(unsafeFrame.vectorRects).toHaveLength(5);
  expect(unsafeFrame.rasterRoot.children.includes(titleFrame)).toBe(true);
  const alteredFrame={...titleFrame,attributes:{...titleFrame.attributes,'stroke-width':'2'}};
  const unsafeStroke=splitOverallDimensionsForPdf({...root,children:root.children.map(n=>n===titleFrame?alteredFrame:n)})!;
  expect(unsafeStroke.vectorRects).toHaveLength(5);
  expect(unsafeStroke.rasterRoot.children.includes(alteredFrame)).toBe(true);
  expect(bar.children.filter(n=>n.attributes['data-role']==='scale-bar-segment')).toHaveLength(0);
  expect(scaleRects.map(r=>r.widthMm)).toEqual([10,10,10,10,10]);
  scaleRects.forEach((r,i)=>{
    expect(r.heightMm).toBeCloseTo(2.7,6);expect(r.strokeWidthMm).toBeCloseTo(.36,6);
    expect(r.fillRgb).toEqual(i%2===0?[38,52,47]:[255,255,255]);
    expect(r.strokeRgb).toEqual([38,52,47]);
    if(i)expect(r.xMm).toBeCloseTo(scaleRects[i-1]!.xMm+scaleRects[i-1]!.widthMm,6);
  });
  expect(bar.children.some(n=>n.attributes['data-role']==='scale-bar-start-label'||n.attributes['data-role']==='scale-bar-end-label')).toBe(false);
  const originalBar=root.children.find(n=>n.attributes['data-role']==='scale-bar')!;
  expect(bar.children.filter(n=>n.attributes['data-role']==='scale-bar-intermediate-label')).toHaveLength(0);
  const nativeIntermediate=split!.vectorLabels.slice(2);
  nativeIntermediate.forEach((label,i)=>{expect(label.xMm).toBeCloseTo(scaleRects[i+1]!.xMm,6);expect(label.yMm).toBeCloseTo(split!.vectorLabels[0]!.yMm,6);});
  const shiftedMark={...originalBar,children:originalBar.children.map(n=>n.attributes['data-role']==='scale-bar-intermediate-label'&&n.attributes['data-meter-mark']==='2'?{...n,attributes:{...n.attributes,x:String(Number(n.attributes.x)+1)}}:n)};
  const shiftedSplit=splitOverallDimensionsForPdf({...root,children:root.children.map(n=>n===originalBar?shiftedMark:n)})!;
  expect(shiftedSplit.vectorLabels).toHaveLength(0);expect(shiftedSplit.vectorRects.filter(r=>r.fillRgb)).toHaveLength(0);
  expect(shiftedSplit.rasterRoot.children.find(n=>n.attributes['data-role']==='scale-bar')?.children.filter(n=>n.attributes['data-role']==='scale-bar-intermediate-label')).toHaveLength(4);
  const badBar={...originalBar,children:originalBar.children.map(n=>n.attributes['data-role']==='scale-bar-segment'&&n.attributes['data-segment-index']==='2'?{...n,attributes:{...n.attributes,fill:'#ff0000'}}:n)};
  const badSplit=splitOverallDimensionsForPdf({...root,children:root.children.map(n=>n===originalBar?badBar:n)})!;
  expect(badSplit.vectorRects.filter(r=>r.fillRgb)).toHaveLength(0);expect(badSplit.vectorLabels).toHaveLength(0);
  expect(badSplit.rasterRoot.children.find(n=>n.attributes['data-role']==='scale-bar')?.children.filter(c=>c.attributes['data-role']==='scale-bar-segment')).toHaveLength(5);
  const damaged={...root,children:root.children.map(n=>n===originalBar?{...n,attributes:{...n.attributes,transform:'translate(1 0)'}}:n)};
  const guarded=splitOverallDimensionsForPdf(damaged)!;
  expect(guarded.vectorLabels).toHaveLength(0);
  expect(guarded.vectorRects.filter(r=>r.fillRgb)).toHaveLength(0);
  expect(guarded.rasterRoot.children.some(n=>n.attributes['data-role']==='scale-bar'&&n.children.some(c=>c.attributes['data-role']==='scale-bar-start-label'))).toBe(true);
  expect(JSON.stringify(root)).toBe(snapshot);
  expect(split!.rasterRoot.children.some(n=>n.attributes['data-role']==='overall-dimensions')).toBe(false);
  expect(split!.rasterRoot.children.some(n=>n.attributes['data-role']==='frontage-dimension')).toBe(true);
  expect(split!.rasterRoot.children.some(n=>n.attributes['data-role']==='depth-dimension')).toBe(true);
  const originalGroup=root.children.find(n=>n.attributes['data-role']==='overall-dimensions')!;
  for(const [role,key,change] of [
    ['frontage-dimension-line','x2',1],
    ['depth-dimension-witness','x2',1],
    ['frontage-dimension-tick','y2',1],
    ['depth-dimension-tick','stroke-width',1],
  ] as const){
    const changed={...originalGroup,children:originalGroup.children.map(n=>n.attributes['data-role']===role?{...n,attributes:{...n.attributes,[key]:String(Number(n.attributes[key])+change)}}:n)};
    const altered={...root,children:root.children.map(n=>n===originalGroup?changed:n)};
    expect(splitOverallDimensionsForPdf(altered),`${role}/${key}`).toBeNull();
    expect(altered.children).toContain(changed);
  }
  const originalLabel=root.children.find(n=>n.attributes['data-role']==='frontage-dimension')!;
  const wrongLabel={...originalLabel,children:[{...originalLabel.children[0]!,text:'外形幅 11999'}]};
  expect(splitOverallDimensionsForPdf({...root,children:root.children.map(n=>n===originalLabel?wrongLabel:n)})).toBeNull();
  const wrongScale={...root,attributes:{...root.attributes,'data-scale-denominator':'200','data-scale-label':'1:200'}};
  expect(splitOverallDimensionsForPdf(wrongScale)).toBeNull();
  expect(splitOverallDimensionsForPdf({...root,children:root.children.map(n=>n===originalGroup?{...n,attributes:{...n.attributes,transform:'translate(1 0)'}}:n)})).toBeNull();
  const metadata={fileId:'1234567890abcdef1234567890abcdef',title:'Hybrid dimension test preview',subject:'not a certified drawing',keywords:'preview-only',creator:'floorplan test'};
  const date="D:20260810000000+00'00'";
  const pdf=Buffer.from(buildA3DrawingPdfBuffer(ONE_PIXEL_RASTER,date,metadata,split!.vectorLines,split!.vectorLabels,split!.vectorRects));
  const japanesePdf=Buffer.from(buildA3DrawingPdfBuffer(ONE_PIXEL_RASTER,date,metadata,japanese.vectorLines,japanese.vectorLabels,japanese.vectorRects));
  expect(japanesePdf.toString('latin1')).toContain('FloorplanDraftJP');

  expect(Buffer.from(buildA3DrawingPdfBuffer(ONE_PIXEL_RASTER,date,metadata,split!.vectorLines,split!.vectorLabels,split!.vectorRects))).toEqual(pdf);
  const latin=pdf.toString('latin1'),id=latin.match(/\/Contents\s+(\d+)\s+0\s+R/)?.[1];
  expect(id).toBeTruthy();
  const object=latin.match(new RegExp(`(?:^|\\n)${id} 0 obj\\s*<<[\\s\\S]*?\\/Length (\\d+)[\\s\\S]*?stream\\r?\\n`));
  expect(object).not.toBeNull();
  const start=object!.index!+object![0].length,page=inflateSync(pdf.subarray(start,start+Number(object![1]))).toString('ascii');
  const strokes=Array.from(page.matchAll(/(-?[\d.]+) (-?[\d.]+) m\s+(-?[\d.]+) (-?[\d.]+) l\s+S\b/g));
  expect(strokes).toHaveLength(10);
  const rects=[...page.matchAll(/(-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) re\s+B\b/g)];
  expect(rects).toHaveLength(5);
  rects.forEach((m,i)=>{
    const r=scaleRects[i]!,k=72/25.4;
    [r.xMm*k,(297-r.yMm)*k,r.widthMm*k,-r.heightMm*k].forEach((v,j)=>expect(Number(m[j+1])).toBeCloseTo(v,2));
  });
  const nativeFrame=[...page.matchAll(/(-?[\d.]+) (-?[\d.]+) (-?[\d.]+) (-?[\d.]+) re\s+S\b/g)];
  expect(nativeFrame).toHaveLength(1);
  const frameScale=72/25.4;
  [frame.xMm*frameScale,(297-frame.yMm)*frameScale,frame.widthMm*frameScale,-frame.heightMm*frameScale].forEach((v,j)=>expect(Number(nativeFrame[0]![j+1])).toBeCloseTo(v,2));
  const textBlocks=[...page.matchAll(/\bBT\b[\s\S]*?\bET\b/g)];
  expect(textBlocks).toHaveLength(6);
  textBlocks.forEach((m,i)=>{
    const label=split!.vectorLabels[i]!;
    expect(m[0]).toContain(`(${label.text}) Tj`);
    const font=m[0].match(/\/[A-Za-z\d]+\s+([\d.]+)\s+Tf/);
    expect(Number(font?.[1])).toBeCloseTo(label.fontSizePt,2);
    const pos=m[0].match(/(-?[\d.]+) (-?[\d.]+) Td/);
    expect(Number(pos?.[2])).toBeCloseTo((297-label.yMm)*72/25.4,2);
    const center=label.xMm*72/25.4, left=Number(pos?.[1]);
    expect(left).toBeLessThan(center);
    expect(center-left).toBeLessThan(label.fontSizePt*label.text.length/2);
  });
  expect(page.indexOf('/I0 Do')).toBeGreaterThanOrEqual(0);
  expect(page.indexOf('/I0 Do')).toBeLessThan(strokes[0]!.index!);
  const pt=72/25.4;
  strokes.forEach((m,i)=>{const line=split!.vectorLines[i]!;const expected=[line.x1Mm*pt,(297-line.y1Mm)*pt,line.x2Mm*pt,(297-line.y2Mm)*pt];expected.forEach((n,j)=>expect(Number(m[j+1])).toBeCloseTo(n,2));});
});

it('promotes only the exact nonoverlapping title contract when its dedicated font is available',()=>{
  const doc=parseDocument(round14FixtureJson)!;
  doc.project.name='検証店';
  const root=parseSvg(buildPlanSvg(doc,{levelId:'level_ground',drawingScaleMode:'jis'}));
  const snapshot=JSON.stringify(root),base=splitOverallDimensionsForPdf(root,true)!;
  const result=splitOverallDimensionsForPdf(root,true,true)!;
  const title=root.children.find(n=>n.attributes['data-role']==='title-block-drawing-contract')!;
  const originalFrame=root.children.find(n=>n.attributes['data-role']==='title-block')!;
  expect(result.vectorLabels.slice(0,-1)).toEqual(base.vectorLabels);
  const label=result.vectorLabels.at(-1)!;
  expect(label).toMatchObject({text:`図名 平面図 · 図番 FP-01 · 尺度 ${root.attributes['data-scale-label']} · 単位 mm`,rgb:[79,93,87],font:'draft-jp-title',align:'right'});
  expect(label.xMm).toBeCloseTo(393,8);expect(label.yMm).toBeCloseTo(267.6,8);expect(label.fontSizePt).toBeCloseTo(14*.3*72/25.4,8);
  expect(result.vectorLines).toEqual(base.vectorLines);
  expect(result.vectorRects).toEqual(base.vectorRects);
  expect(base.rasterRoot.children).toContain(title);
  expect(result.rasterRoot.children).toEqual(base.rasterRoot.children.filter(n=>n!==title));
  expect(JSON.stringify(root)).toBe(snapshot);
  const replace=(old:typeof title,node:typeof title)=>({...root,children:root.children.map(n=>n===old?node:n)});
  const left=root.children[root.children.indexOf(originalFrame)+1]!;
  const legend=root.children.at(-1)!;
  const legendText=legend.children.find(n=>n.name==='text')!;
  expect(legendText).toBeDefined();
  const largeLegend={...legend,children:legend.children.map(n=>n===legendText?{...n,attributes:{...n.attributes,x:'1000',y:'914','font-size':'24'},children:[{...n.children[0]!,text:'店'}]}:n)};
  const invalid=[
    replace(legend,largeLegend),
    replace(title,{...title,attributes:{...title.attributes,fill:'#000000'}}),
    replace(title,{...title,attributes:{...title.attributes,x:'1309'}}),
    replace(title,{...title,children:title.children.map((n,i)=>i===1?{...n,children:[{...n.children[0]!,text:' / '}]}:n)}),
    replace(title,{...title,children:title.children.map((n,i)=>i===2?{...n,attributes:{...n.attributes,dx:'1'}}:n)}),
    replace(left,{...left,children:[{...left.children[0]!,text:'店'.repeat(30)}]}),
    {...root,attributes:{...root.attributes,'data-drawing-number':'FP-99'}},
    {...root,attributes:{...root.attributes,'font-family':'unknown'}},
    {...root,children:[...root.children,title]},
  ];
  for(const changed of invalid){
    const fallback=splitOverallDimensionsForPdf(changed,true,true)!;
    expect(fallback.vectorLabels.some(l=>l.font==='draft-jp-title')).toBe(false);
    expect(fallback).toEqual(splitOverallDimensionsForPdf(changed,true));
  }
  const long={...doc,project:{...doc.project,name:'長い店名'.repeat(30)}};
  const longRoot=parseSvg(buildPlanSvg(long,{levelId:'level_ground',drawingScaleMode:'jis'}));
  expect(splitOverallDimensionsForPdf(longRoot,true,true)).toEqual(splitOverallDimensionsForPdf(longRoot,true));
});
