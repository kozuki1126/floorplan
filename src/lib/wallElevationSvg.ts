import type {FloorplanDocument} from '../types';
import {placeOpeningOnWall} from './openingGeometry2D';
import {fixtureDrawingMount} from './fixtureDrawingMount';
import {fixturePlacementBaseElevation} from './fixturePlacement';
const esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const mm=(v:number)=>Math.round(v*1000);
const short=(s:string,n=42)=>Array.from(s).length>n?Array.from(s).slice(0,n).join('')+'…':s;
export function buildWallElevationSvg(doc:FloorplanDocument,wallId:string,side:1|-1,onDetail?:(record:{wallId:string;levelId:string;side:1|-1;kind:'detail'|'notice';text:string})=>void):string{
  const w=doc.walls.find(w=>w.id===wallId);if(!w)throw new Error('対象壁がありません');
  const dx=w.end.x-w.start.x,dy=w.end.y-w.start.y,length=Math.hypot(dx,dy),top=w.baseOffset+w.height;
  if(![length,w.height,w.baseOffset,w.thickness,top].every(Number.isFinite)||length<=0||w.height<=0||w.thickness<=0)throw new Error('壁寸法を確認してください');
  const lo=Math.min(0,w.baseOffset),hi=Math.max(0,top);
  const den=[20,50,100,200,500,1000,2000,5000,10000].find(d=>length*1000/d<=310&&(hi-lo)*1000/d<=155)??0;if(!den)throw new Error('A3の標準候補尺度に収まりません');
  const scale=1000/den,x0=55,y0=48+hi*scale;
  const X=(m:number)=>x0+m*scale,Y=(m:number)=>y0-m*scale;
  const level=doc.levels.find(l=>l.id===w.levelId);
  const body:string[]=[],notes:string[]=[],details:string[]=[];
  body.push(`<rect data-role="wall-face" x="${x0}" y="${Y(top)}" width="${length*scale}" height="${w.height*scale}" fill="#f6f6f6" stroke="#222" stroke-width=".5"/>`,
    `<line data-role="fl-datum" x1="${x0-9}" y1="${Y(0)}" x2="${X(length)+9}" y2="${Y(0)}" stroke="#777" stroke-width=".18" stroke-dasharray="1.5 1"/>`,
    `<text data-role="elevation-fl-label" x="${x0-8.5}" y="${Y(0)-2}" text-anchor="end" font-size="3.2">FL±0</text>`);
  for(const o of doc.openings.filter(o=>o.hostWallId===w.id)){
    const p=placeOpeningOnWall(w,o);
    if(!p||![o.offset,o.width,o.height,o.sillHeight].every(Number.isFinite)||o.width<=0||o.height<=0||o.sillHeight<0||o.sillHeight+o.height>w.height+1e-6||Math.abs(p.placedWidthM-o.width)>1e-6||Math.abs(p.centerOffsetM-o.offset)>1e-6){notes.push(`開口 ${o.id}: 登録寸法要確認`);continue;}
    const bottom=w.baseOffset+o.sillHeight;
    details.push(`開口 ${o.name} [${o.id}] W${mm(o.width)} H${mm(o.height)} 下端FL${mm(bottom)}mm / 中心${mm(o.offset)}mm`);
    body.push(`<rect data-role="wall-opening" data-opening-id="${esc(o.id)}" data-offset-mm="${mm(o.offset)}" data-width-mm="${mm(o.width)}" data-height-mm="${mm(o.height)}" data-bottom-fl-mm="${mm(bottom)}" x="${X(p.startOffsetM)}" y="${Y(bottom+o.height)}" width="${o.width*scale}" height="${o.height*scale}" fill="#fff" stroke="#222" stroke-width=".35"><title>${esc(o.name)} W${mm(o.width)} H${mm(o.height)} 下端FL${mm(bottom)}mm</title></rect>`);
    if(o.width*scale>=12&&o.height*scale>=13){const tx=X(p.centerOffsetM),ty=Y(bottom+o.height);body.push(...['W'+mm(o.width),'H'+mm(o.height),'FL'+mm(bottom)].map((line,i)=>`<text data-role="opening-elevation-label" x="${tx}" y="${ty+4+i*3.5}" font-size="2.8" text-anchor="middle">${line}</text>`));}
  }
  for(const f of doc.fixtures.filter(f=>f.hostWallId===w.id&&f.hostWallSide===side)){
    const mount=fixtureDrawingMount(f,doc.fixtures,doc.walls,doc.ceilings,level?.height??doc.project.ceilingHeight,doc.openings);
    if(!mount.validWallHost||mount.referenceBaseMm===null||f.height===undefined||f.phase==='demolish'){notes.push(`機器 ${f.id}: 取付外形要確認`);continue;}
    const center=(f.x+f.width/2-w.start.x)*dx/length+(f.y+f.depth/2-w.start.y)*dy/length;
    const base=fixturePlacementBaseElevation(f,doc.fixtures,level?.height??doc.project.ceilingHeight,doc.ceilings);
    if(center-f.width/2 < -1e-6||center+f.width/2>length+1e-6||base<w.baseOffset-1e-6||base+f.height>top+1e-6){notes.push(`機器 ${f.id}: 投影境界要確認`);continue;}
    details.push(`機器 ${f.name} [${f.id}] W${mm(f.width)} H${mm(f.height)} 下端FL${mm(base)}mm（参考） / 中心${mm(center)}mm`);
    body.push(`<rect data-role="wall-mounted-reference" data-fixture-id="${esc(f.id)}" data-width-mm="${mm(f.width)}" data-height-mm="${mm(f.height)}" data-reference-fl-base-mm="${mm(base)}" x="${X(center-f.width/2)}" y="${Y(base+f.height)}" width="${f.width*scale}" height="${f.height*scale}" fill="#e8eef2" stroke="#345" stroke-width=".3" stroke-dasharray="2 1"><title>${esc(f.name)} W${mm(f.width)} H${mm(f.height)} FL+${mm(base)}参考mm</title></rect>`);
  }
  const lengthY=Y(lo)+10;
  const barMeters=[.5,1,2,5,10,20,50,100,200,500].find(m=>m*scale>=20&&m*scale<=55)!;
  const barWidth=barMeters*scale,barX=398-barWidth,barY=35;
  const scaleBar=`<g data-role="elevation-scale-bar" data-length-mm="${mm(barMeters)}"><text data-role="elevation-scale-title" x="${barX}" y="32" font-size="3.2">縮尺バー</text>${[0,1,2,3].map(i=>`<rect data-role="elevation-scale-segment" x="${barX+i*barWidth/4}" y="${barY}" width="${barWidth/4}" height="3" stroke="#222" stroke-width=".2" fill="${i%2?'#fff':'#222'}"/>`).join('')}<text data-role="elevation-scale-start-label" x="${barX}" y="43" font-size="3.2" text-anchor="middle">0</text><text data-role="elevation-scale-end-label" x="398" y="43" font-size="3.2" text-anchor="end">${barMeters}m</text></g>`;
  const detailY=Math.max(lengthY+14,128),firstDetailY=detailY+8;
  const shownDetails=Math.min(details.length,Math.max(0,Math.floor((242-firstDetailY)/5)+1));
  const detailMarkup=`<g data-role="wall-detail-schedule" data-visible-count="${shownDetails}" data-total-count="${details.length}"><text x="20" y="${detailY}" font-size="4" font-weight="bold">登録開口・機器 ${shownDetails}/${details.length} 件　全件は明細CSV</text>${details.slice(0,shownDetails).map((v,i)=>`<text x="20" y="${firstDetailY+i*5}" font-size="3.4">${esc(short(v,100))}</text>`).join('')}</g>`;
  for(const text of details)onDetail?.({wallId:w.id,levelId:w.levelId,side,kind:'detail',text});
  for(const text of notes)onDetail?.({wallId:w.id,levelId:w.levelId,side,kind:'notice',text});
  const metadata={wallId:w.id,levelId:w.levelId,side,denominator:den,lengthMm:mm(length),heightMm:mm(w.height),baseFlMm:mm(w.baseOffset),thicknessMm:mm(w.thickness),status:notes.length?'needs-review':'concept-only',notes,details,shownDetails};
  return `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" font-family="sans-serif" data-profile="authored-wall-elevation-preview" data-wall-id="${esc(w.id)}" data-wall-side="${side}" data-scale-denominator="${den}"><metadata>${esc(JSON.stringify(metadata))}</metadata><rect width="420" height="297" fill="white"/><rect data-role="paper-border" x="10" y="10" width="400" height="277" fill="none" stroke="#222" stroke-width=".35"/><text data-role="elevation-sheet-heading" x="20" y="18" font-size="6">壁展開図（試作）</text><text x="70" y="18" font-size="6">${esc(short(w.name))}</text><text x="20" y="28" font-size="4">壁 ID ${esc(short(w.id,30))} / ${side===1?'＋':'−'}法線側 / 始点→終点 / 1:${den}（A3 100%）</text>${scaleBar}${body.join('')}<g stroke="#222" stroke-width=".3" fill="none"><line data-role="wall-length-dimension" x1="${x0}" y1="${lengthY}" x2="${X(length)}" y2="${lengthY}"/><path d="M${x0} ${lengthY-3}v6 M${X(length)} ${lengthY-3}v6"/><line data-role="wall-height-dimension" x1="37" y1="${Y(top)}" x2="37" y2="${Y(w.baseOffset)}"/><path d="M34 ${Y(top)}h6 M34 ${Y(w.baseOffset)}h6"/></g><text data-role="wall-length-label" x="${(x0+X(length))/2}" y="${lengthY+5}" text-anchor="middle" font-size="4">${mm(length)} mm</text><text data-role="wall-height-label" x="32" y="${(Y(top)+Y(w.baseOffset))/2}" text-anchor="middle" font-size="4" transform="rotate(-90 32 ${(Y(top)+Y(w.baseOffset))/2})">${mm(w.height)} mm</text>${detailMarkup}<text x="20" y="250" font-size="4">壁 H${mm(w.height)} / T${mm(w.thickness)} / 下端FL${mm(w.baseOffset)} mm · ${w.phase}</text><text x="20" y="260" font-size="4">開口・機器寸法は登録値。破線外形は参考取付。要確認 ${notes.length}件（SVG metadata） / 全件 明細CSV</text><rect data-role="elevation-title-block" x="10" y="269" width="400" height="18" fill="none" stroke="#222" stroke-width=".35"/><text data-role="elevation-preview-disclaimer" x="20" y="280" font-size="4">概念展開図・施工/申請不可・JIS適合未認証</text><text data-role="elevation-title-scale" x="403" y="280" text-anchor="end" font-size="4">A3 / 1:${den} / ${side===1?'＋':'−'}側</text></svg>`;
}
