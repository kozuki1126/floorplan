import {useMemo} from 'react';
import exactNearSource from '../lib/__fixtures__/fos-double-9999-8181rk1512-unadopted-near.glb?inline';
import {FOS_DOUBLE_PRIVATE_TRIAL as C} from '../lib/fosDoublePrivateTrialDescriptor';
import {buildFosPrivateReferenceMap,fosPrivatePointFromScreen,fosReferenceRingPath,type FosReferenceMapGeometry} from '../lib/fosPrivateReferenceMapV1';
import type {FosReferenceScope,FosReferenceReadScope,FosReferencePreview} from '../lib/fosDoublePrivateReferencePlacementIntentV1';
import type {FloorPointTicks} from '../lib/floorPointPlacementIntentV1';
import {FosDoublePrivateReferencePlacementSession} from './FosDoublePrivateReferencePlacementSession';
const PREFIX='data:model/gltf-binary;base64,';
/** Exact private bundle asset only; no network, no native asset storage. Actual
 * SHA/header/roles/bounds are checked again by the existing source lease. */
export function decodeFosPrivateInlineSource(url:string):ArrayBuffer{
 if(!url.startsWith(PREFIX))throw Error('unexpected private source MIME');
 const encoded=url.slice(PREFIX.length);
 if(encoded.length!==Math.ceil(C.lods.near.bytes/3)*4||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))throw Error('unexpected private source encoding');
 const raw=atob(encoded);if(raw.length!==C.lods.near.bytes||btoa(raw)!==encoded)throw Error('private source bytes');
 const bytes=Uint8Array.from(raw,v=>v.charCodeAt(0));return bytes.buffer;
}
const loadReferenceSource=async()=>decodeFosPrivateInlineSource(exactNearSource);
type MapProps={map:FosReferenceMapGeometry;preview:FosReferencePreview|null;choosePoint:(p:FloorPointTicks)=>void};
export function FosDoublePrivateReferenceMap({map,preview,choosePoint}:MapProps){
 const b=map.bounds,p=preview?.levelId===map.levelId?preview:null;
 return <div data-role="fos-private-source-ready-plan-map" style={{minWidth:0,display:'grid',gap:4}}>
  <p style={{margin:0,fontWeight:600}}>参考配置図</p>
  <svg role="img" aria-label="現在階の参考配置図。中心をクリックまたはタップで選択。キーボードは下の数値入力。" data-role="fos-private-reference-plan-svg"
   viewBox={`${b.x} ${b.y} ${b.width} ${b.height}`} preserveAspectRatio="xMidYMid meet"
   style={{width:'100%',height:220,border:'1px solid #9ca5a6',background:'#f4f5f3',touchAction:'pan-y',cursor:'crosshair'}}
   onClick={e=>{if(e.button!==0)return;e.stopPropagation();try{const q=fosPrivatePointFromScreen(e.clientX,e.clientY,e.currentTarget.getScreenCTM(),b);if(q)choosePoint(q);}catch{/* unsupported screen transform: numeric input remains available */}}}>
   {map.regions.map(r=><path key={r.id} d={[fosReferenceRingPath(r.outer),...r.holes.map(fosReferenceRingPath)].join(' ')} fillRule="evenodd" fill="#fff" stroke="#5b696b" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>)}
   {map.blockers.map((r,i)=><path key={r.kind+':'+r.id+':'+i} data-role={'fos-private-map-'+r.kind} d={fosReferenceRingPath(r.polygon)} fill={r.kind==='wall'?'#626d71':r.kind==='fixture'?'#bcc4c3':'#929d9b'} stroke="#616d70" strokeWidth=".7" vectorEffect="non-scaling-stroke"/>)}
   {p&&<g data-role="fos-private-reference-ghost" pointerEvents="none">
    <path d={fosReferenceRingPath(p.polygon)} fill="#b7e0cf" fillOpacity=".85" stroke="#075a46" strokeWidth="2.5" strokeDasharray="5 2" vectorEffect="non-scaling-stroke"/>
    <circle cx={p.point.xDeciMm/10000} cy={p.point.yDeciMm/10000} r={.055} fill="#075a46" stroke="#fff" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>
   </g>}
  </svg>
  <p style={{margin:0,fontSize:12}}>灰色：平面干渉対象。緑：隔離参考。通路・施工・開口の通過は未確認。</p>
 </div>;
}
export function FosDoublePrivateReferenceAppPanel({scope,readScope}:{scope:FosReferenceScope;readScope:FosReferenceReadScope}){
 const map=useMemo(()=>buildFosPrivateReferenceMap(scope.document,scope.levelId),[scope.document,scope.levelId]);
 if(!scope.enabled||scope.readOnly)return null;
 return <FosDoublePrivateReferencePlacementSession scope={scope} readScope={readScope} loadSource={loadReferenceSource}
  renderPlan={(preview,choosePoint)=>map?<FosDoublePrivateReferenceMap map={map} preview={preview} choosePoint={choosePoint}/>:<p role="status">参考配置図HOLD：現在階の形状を確認できません</p>}/>;
}
