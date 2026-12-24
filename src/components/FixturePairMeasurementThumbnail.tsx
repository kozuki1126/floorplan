import type { Fixture, Point } from '../types';
import { fixturePolygon } from '../lib/geometry';

const W=256,H=144,PAD=16;

/** Uniform fit of authored rotated plan envelopes, not geometry of intervening obstacles. */
export function projectFixturePairThumbnail(source:Fixture,target:Fixture){
  if(source.id===target.id||![source,target].every(f=>[f.x,f.y,f.width,f.depth,f.rotation].every(Number.isFinite)&&f.width>0&&f.depth>0))return null;
  const a=fixturePolygon(source),b=fixturePolygon(target),points=[...a,...b];
  if(a.length!==4||b.length!==4||!points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
  const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x));
  const minY=Math.min(...points.map(p=>p.y)),maxY=Math.max(...points.map(p=>p.y));
  const width=maxX-minX,height=maxY-minY;
  if(!(width>0&&height>0)||!Number.isFinite(width)||!Number.isFinite(height))return null;
  const midX=minX+width/2,midY=minY+height/2,scale=Math.min((W-2*PAD)/width,(H-2*PAD)/height);
  if(!Number.isFinite(scale)||scale<=0)return null;
  const project=(p:Point):Point=>({x:W/2+(p.x-midX)*scale,y:H/2+(p.y-midY)*scale});
  const center=(f:Fixture)=>project({x:f.x+f.width/2,y:f.y+f.depth/2});
  const sourcePoints=a.map(project),targetPoints=b.map(project),sourceCenter=center(source),targetCenter=center(target);
  if(![...sourcePoints,...targetPoints,sourceCenter,targetCenter].every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)))return null;
  return {sourcePoints,targetPoints,sourceCenter,targetCenter,scale,coincident:sourceCenter.x===targetCenter.x&&sourceCenter.y===targetCenter.y};
}
const polygonPoints=(points:Point[])=>points.map(p=>`${p.x},${p.y}`).join(' ');
export function FixturePairMeasurementThumbnail({source,target}:{source:Fixture;target:Fixture}){
  const projected=projectFixturePairThumbnail(source,target);
  if(!projected)return null;
  const {sourcePoints,targetPoints,sourceCenter:a,targetCenter:b,coincident}=projected;
  const idsCollide=source.id.slice(-6)===target.id.slice(-6);
  const legend=(f:Fixture)=>idsCollide?f.id:f.id.slice(-6);
  return <figure aria-label="選択・測定対象の回転外形参考図" data-role="fixture-pair-measurement-thumbnail" style={{margin:0,minWidth:0,display:'grid',gap:4}}>
    <svg viewBox="0 0 256 144" role="img" aria-label={`A 選択 ${source.name} ${source.id}、B 対象 ${target.name} ${target.id}、回転外形と中心間参考線`} style={{width:'100%',height:'auto',display:'block',background:'#eaf0ed',borderRadius:6}}>
      <line data-role="measurement-center-line" x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#65756f" strokeWidth={1.5} strokeDasharray="5 4"/>
      <polygon data-role="measurement-source-outline" points={polygonPoints(sourcePoints)} stroke="#314d68" strokeWidth={2} fill="#496f95" fillOpacity={0.15}/>
      <polygon data-role="measurement-target-outline" points={polygonPoints(targetPoints)} stroke="#08776e" strokeWidth={2} strokeDasharray="5 3" fill="#18887a" fillOpacity={0.12}/>
      <circle data-role="measurement-source-center" cx={a.x} cy={a.y} r={3.5} fill="#314d68"/>
      <path data-role="measurement-target-center" d={`M ${b.x} ${b.y-5} L ${b.x+5} ${b.y} L ${b.x} ${b.y+5} L ${b.x-5} ${b.y} Z`} fill="none" stroke="#08776e" strokeWidth={2}/>
    </svg>
    <figcaption style={{display:'grid',gap:3,overflowWrap:'anywhere',minWidth:0}}>
      <span title={source.id} aria-label={`A 選択: ${source.name} ID ${source.id}`}><span aria-hidden="true" style={{display:'inline-block',width:15,borderTop:'2px solid #314d68',marginRight:5,verticalAlign:'middle'}}/> A 選択: {source.name}（{legend(source)}）</span>
      <span title={target.id} aria-label={`B 対象: ${target.name} ID ${target.id}`}><span aria-hidden="true" style={{display:'inline-block',width:15,borderTop:'2px dashed #08776e',marginRight:5,verticalAlign:'middle'}}/> B 対象: {target.name}（{legend(target)}）</span>
      {coincident&&<small className="hint">中心一致</small>}
      <small className="hint">破線の中心間線は外形最短距離線ではありません。周囲の障害物は表示しません。</small>
    </figcaption>
  </figure>;
}
