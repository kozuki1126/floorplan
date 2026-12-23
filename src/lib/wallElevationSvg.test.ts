import {splitWallElevationVectors} from './wallElevationVectors';
import {describe,expect,it} from 'vitest';
import {createDefaultProject} from '../data/templates';
import {makeDocument} from './storage';
import type {Fixture,Wall,Opening} from '../types';
import {planWallFixturePlacement} from './fixturePlacement';
import {buildWallElevationSvg} from './wallElevationSvg';
import {wallElevationZipBlob,wallElevationPdfPages,pdfArtifactLineage} from './exporters';
import JSZip from 'jszip';

describe('authored wall elevation preview',()=>{
  it('keeps exact along-wall scale, FL offsets, valid opening and same-side HVAC reference; rejects clamped opening',async()=>{
    const doc=makeDocument(createDefaultProject('retail'),[],[],[]);
    const level=doc.levels[0]!;level.height=3.2;
    const wall:Wall={id:'wall-elev',name:'北壁',levelId:level.id,start:{x:0,y:1},end:{x:4,y:1},thickness:.2,height:3.2,baseOffset:0,phase:'new',locked:false};
    const opening:Opening={id:'door-1',name:'入口',kind:'door',hostWallId:wall.id,offset:.8,width:.8,height:2.1,sillHeight:0,handing:'left',operation:'swing-in',locked:false};
    const invalid={...opening,id:'bad',offset:4,width:1};
    const ac:Fixture={id:'ac-elev',name:'空調',kind:'aircon',levelId:level.id,x:2.7,y:1.3,width:.8,depth:.24,height:.28,rotation:0,color:'#eeeeee',placementMode:'wall',locked:false};
    doc.walls=[wall]; doc.openings=[opening];
    const snapped=planWallFixturePlacement(ac,wall,level.height,[],doc.openings);expect(snapped).toBeDefined();doc.fixtures=[snapped!];
    const svg=buildWallElevationSvg(doc,wall.id,snapped!.hostWallSide!);
    expect(svg).toContain('width="420mm" height="297mm" viewBox="0 0 420 297"');
    expect(svg).toContain('data-scale-denominator="50"');
    expect(svg).toMatch(/data-role="wall-face"[^>]+width="80" height="64"/);
    expect(svg).toContain('data-offset-mm="800" data-width-mm="800" data-height-mm="2100" data-bottom-fl-mm="0"');
    expect(svg).toContain('data-role="wall-mounted-reference" data-fixture-id="ac-elev"');
    expect(svg).toContain('data-role="wall-height-dimension"');
    expect(svg).toContain('data-role="paper-border" x="10" y="10" width="400" height="277"');
    expect(svg).toContain('data-role="elevation-title-block"');
    const split=splitWallElevationVectors(svg)!;expect(split).not.toBeNull();
    expect(split.lines).toHaveLength(6);
    expect(split.labels.map(label=>label.text)).toEqual(['4000 mm','3200 mm','0','1m']);
    const hybridSvg=svg.replace('概念展開図・施工/申請不可・JIS適合未認証','概念展開図・一部ベクター・他ラスタ・施工/申請不可・JIS未認証');
    const japanese=splitWallElevationVectors(hybridSvg,true)!;
    expect(japanese.labels.filter(label=>label.font==='draft-jp').map(label=>label.text)).toEqual(['縮尺バー','概念展開図・一部ベクター・他ラスタ・施工/申請不可・JIS未認証','壁展開図（試作）','FL±0',`A3 / 1:50 / ${snapped!.hostWallSide===1?'＋':'−'}側`]);
    expect(japanese.rasterSvg).not.toContain('data-role="elevation-scale-title"');
    expect(japanese.rasterSvg).not.toContain('data-role="elevation-preview-disclaimer"');
    const fallback=splitWallElevationVectors(hybridSvg,false)!;
    expect(fallback.labels.filter(label=>label.font==='draft-jp')).toHaveLength(0);
    expect(fallback.rasterSvg).toContain('data-role="elevation-scale-title"');
    const unknown=splitWallElevationVectors(hybridSvg.replace('>壁展開図（試作）</text>','>未知ラベルXYZ</text>'),true)!;
    expect(unknown.labels.filter(l=>l.font==='draft-jp')).toHaveLength(0);
    expect(unknown.rasterSvg).toContain('>未知ラベルXYZ</text>');


    expect(split.labels.map(label=>label.angle)).toEqual([0,90,0,0]);
    expect(split.rasterSvg).not.toMatch(/data-role="(?:wall-length-label|wall-height-label|elevation-scale-start-label|elevation-scale-end-label)"/);
    const mislabeled=splitWallElevationVectors(svg.replace('>4000 mm</text>','>3999 mm</text>'))!;
    expect(mislabeled.labels).toHaveLength(0);
    expect(mislabeled.rasterSvg).toContain('data-role="wall-length-label"');
expect(split.rects.length).toBeGreaterThanOrEqual(6);
    expect(split.lines[0]!.x2-split.lines[0]!.x1).toBeCloseTo(80,6);
    expect(split.rasterSvg).not.toContain('data-role="wall-length-dimension"');
    expect(split.rasterSvg).toContain('data-role="wall-mounted-reference"');
    expect(split.rasterSvg).toContain('data-role="wall-opening"');
    const contained:Opening={...opening,id:'window-contained',kind:'window',name:'窓',offset:1.8,width:.8,height:.9,sillHeight:.8,operation:'fixed'};
    doc.openings.push(contained);
    const oldBase=doc.fixtures[0]!.wallMountBaseElevation;
    doc.fixtures[0]!.wallMountBaseElevation=2.3;
    const withWindow=splitWallElevationVectors(buildWallElevationSvg(doc,wall.id,snapped!.hostWallSide!))!;
    expect(withWindow.rects.filter(r=>r.stroke==='wall-outline')).toHaveLength(1);
    expect(withWindow.rects.filter(r=>r.stroke==='mount-outline')).toHaveLength(1);
    expect(withWindow.rasterSvg).toMatch(/data-opening-id="window-contained"[^>]+fill="#fff" stroke="none"/);
    expect(withWindow.rasterSvg).toMatch(/data-role="wall-mounted-reference"[^>]+fill="#e8eef2" stroke="none"/);
    expect(withWindow.rasterSvg).toContain('W800</text>');
    expect(withWindow.lines.filter(l=>l.stroke==='fl-datum')).toHaveLength(0);
    expect(withWindow.rasterSvg).toContain('data-role="fl-datum"');
    const originalOpenings=doc.openings; doc.openings=[contained];
    const free=splitWallElevationVectors(buildWallElevationSvg(doc,wall.id,snapped!.hostWallSide!))!;
    doc.openings=originalOpenings;
    expect(free.lines.filter(l=>l.stroke==='fl-datum')).toHaveLength(1);
    expect(free.rects.filter(r=>r.beforeLines)).toHaveLength(1);
    expect(free.rasterSvg).not.toContain('data-role="fl-datum"');
    expect(free.rasterSvg).toMatch(/data-role="wall-face"[^>]+fill="#f6f6f6" stroke="none"/);
    const datum=free.lines.find(l=>l.stroke==='fl-datum')!;
    expect(datum.x2-datum.x1).toBeCloseTo(98,6);
    expect(datum.width).toBe(.18);expect(datum.dash).toEqual([1.5,1]);

    doc.fixtures[0]!.wallMountBaseElevation=oldBase;
    doc.openings.pop();

    // The floor-contact door stays raster; eligible inside-wall mounts may have native stroke only.
    expect(split.rasterSvg).toMatch(/data-role="wall-opening"[^>]+stroke="#222"/);
    expect(split.lines.slice(2).every(l=>Math.abs(Math.hypot(l.x2-l.x1,l.y2-l.y1)-6)<1e-6)).toBe(true);
    expect(splitWallElevationVectors(svg.replace('data-role="paper-border" x="10"','data-role="paper-border" x="11"'))).toBeNull();

    const barLength=Number(svg.match(/data-role="elevation-scale-bar" data-length-mm="(\d+)"/)?.[1]);
    const sampleWidths=[...svg.matchAll(/data-role="elevation-scale-segment"[^>]*? width="([^"]+)"/g)].map(m=>Number(m[1]));
    expect(sampleWidths).toHaveLength(4);
    expect(sampleWidths.reduce((a,b)=>a+b,0)).toBeCloseTo(barLength/50,6);
    expect(svg).toContain('data-role="wall-detail-schedule" data-visible-count="2" data-total-count="2"');
    const opposite=buildWallElevationSvg(doc,wall.id,snapped!.hostWallSide===1?-1:1);
    expect(opposite).not.toContain('data-role="wall-mounted-reference"');
    const level2={...level,id:'second-elevation-level',name:'2階',elevation:3.2};doc.levels.push(level2);
    doc.walls.push({...wall,id:'second-wall',levelId:level2.id});
    const pages=wallElevationPdfPages(doc,level.id);
    expect(pages.map(p=>[p.wallId,p.side])).toEqual([[wall.id,1],[wall.id,-1]]);
    for(const p of pages){
      expect(p.svg).toContain('width="420mm" height="297mm" viewBox="0 0 420 297"');
      expect(p.svg).toContain('data-scale-denominator="50"');
      expect(p.svg).toContain('ラスタPDF・施工/申請不可');
      expect(p.svg).toMatch(/data-role="wall-face"[^>]+width="80" height="64"/);
    }
    const other=wallElevationPdfPages(doc,level2.id);
    expect(other.map(p=>p.wallId)).toEqual(['second-wall','second-wall']);
    expect(()=>wallElevationPdfPages(doc,'missing')).toThrow('登録壁');
    const current=pdfArtifactLineage(doc,'a3-wall-elevation-raster-preview',level.id);
    expect(current.levelId).toBe(level.id);
    expect(current.fileId).not.toBe(pdfArtifactLineage(doc,'a3-jis-plan',level.id).fileId);
    expect(current.fileId).not.toBe(pdfArtifactLineage(doc,'a3-wall-elevation-raster-preview',level2.id).fileId);
    doc.openings.push(invalid);
    const bad=buildWallElevationSvg(doc,wall.id,1);
    expect(bad).not.toContain('data-opening-id="bad"');expect(bad).toContain('開口 bad: 登録寸法要確認');
    opening.name='名称全文保持'.repeat(20);
    const zip=await JSZip.loadAsync(await (await wallElevationZipBlob(doc,level.id)).arrayBuffer());
    expect(Object.keys(zip.files)).toEqual(['wall-01-positive.svg','wall-01-negative.svg','wall-elevation-details.csv']);
    const csv=await zip.file('wall-elevation-details.csv')!.async('string');
    expect(csv).toContain(opening.name);expect(csv).toContain('開口 bad: 登録寸法要確認');
  });
  it('retains dense detail names and ids in metadata and safe CSV, without crowding the paper footer',async()=>{
    const doc=makeDocument(createDefaultProject('retail'),[],[],[]);
    const level=doc.levels[0]!;
    const wall:Wall={id:'=dense-wall',name:'密集壁',levelId:level.id,start:{x:0,y:0},end:{x:100,y:0},thickness:.2,height:3,baseOffset:0,phase:'new',locked:false};
    doc.walls=[wall];doc.openings=Array.from({length:48},(_,i):Opening=>({id:`window-${i}`,name:`長い窓名称${i}`+'詳細'.repeat(30),kind:'window',hostWallId:wall.id,offset:1+i*2,width:.8,height:1,sillHeight:.8,handing:'left',operation:'fixed',locked:false}));
    const svg=buildWallElevationSvg(doc,wall.id,1);
    const count=svg.match(/data-visible-count="(\d+)" data-total-count="(\d+)"/)!;
    expect(Number(count[1])).toBeLessThan(48);expect(Number(count[2])).toBe(48);
    const zip=await JSZip.loadAsync(await (await wallElevationZipBlob(doc,level.id)).arrayBuffer());
    const csv=await zip.file('wall-elevation-details.csv')!.async('string');
    expect(csv).toContain("'=dense-wall");for(const o of doc.openings){expect(csv).toContain(o.name);expect(csv).toContain(o.id);}
    const bytes=new Uint8Array(await zip.file('wall-elevation-details.csv')!.async('arraybuffer'));expect([...bytes.slice(0,3)]).toEqual([0xef,0xbb,0xbf]);
  });
});
