import type {TenantFrontageLayoutV1,TenantEvidenceV1} from '../types';
import type {TenantFrontageGeometryMaster,TenantFrontageConceptComponent} from '../lib/tenantFrontageGeometry';
import type {TenantCommonFloorManifest} from '../lib/tenantConceptCommonFloor';
import {TENANT_COMMON_FLOOR_COLOR} from '../lib/tenantConceptThreeScene';
import './TenantNativeConceptReadout.css';

const roleStyles:Record<TenantFrontageConceptComponent['role'],{label:string;short:string;color:string;outline?:boolean}>={
 'panel-opaque':{label:'不透明パネル',short:'不透明',color:'#596879'},
 'panel-glass-schematic':{label:'ガラス（色のみ）',short:'ガラス色参考',color:'#285f75'},
 'entrance-negative':{label:'入口（面なし）',short:'入口・面なし',color:'#8ce4c1',outline:true},
 'sign-overlay':{label:'サイン（内容なし）',short:'サイン参考',color:'#a46d31'},
 'shutter-closed-overlay':{label:'閉シャッター（開閉未認証）',short:'閉シャッター',color:'#82738e'},
};
const roles=Object.keys(roleStyles)as TenantFrontageConceptComponent['role'][];
const mm=(n:number)=>{const rounded=Math.round(n*10)/10;return (Math.abs(n-rounded)>1e-7?'約 ':'')+String(rounded);};
function evidence(e:TenantEvidenceV1|undefined){return e?.state==='reference'?'参考：'+e.label:'出典未確認';}
function exactLayout(edge:TenantFrontageGeometryMaster['edges'][number],layouts:readonly TenantFrontageLayoutV1[]|undefined){
 const matches=layouts?.filter(l=>l.id===edge.layoutId&&l.edgeId===edge.edgeId&&l.levelId===edge.levelId&&l.tenantId===edge.frame.tenantId)??[];
 if(matches.length!==1)return undefined;
 const l=matches[0]!;
 if(l.elements.length!==edge.components.length+edge.omittedUnknownIds.length)return undefined;
 for(const c of edge.components){
  const rows=l.elements.filter(x=>x.id===c.id);if(rows.length!==1)return undefined;
  const x=rows[0]!,rect=x.rect;
  if(!rect||x.evidence.state!==c.evidenceState||rect.startStationMm!==c.rect.startStationMm||rect.endStationMm!==c.rect.endStationMm||rect.bottomFlMm!==c.rect.bottomFlMm||rect.topFlMm!==c.rect.topFlMm)return undefined;
  const role=x.kind==='panel'?(x.panelKind==='glass'?'panel-glass-schematic':'panel-opaque'):x.kind==='entrance'?'entrance-negative':x.kind==='sign'?'sign-overlay':x.kind==='security-shutter'?'shutter-closed-overlay':null;
  if(role!==c.role)return undefined;
 }
 if(edge.omittedUnknownIds.some(id=>!l.elements.some(x=>x.id===id&&x.kind==='unknown')))return undefined;
 const remaining=l.heightMm===null?null:Math.max(0,edge.frame.lengthMmExact*l.heightMm-edge.partitionAreaMm2);
 if(remaining!==edge.unallocatedAreaMm2)return undefined;
 return l;
}
/** Display-only canonical values. No derived fake physical width or renderer
 * objects. Source label read only from an exact saved layout identity. */
export function TenantNativeConceptReadout({master,layouts,view,commonFloor}:{master:TenantFrontageGeometryMaster;layouts:readonly TenantFrontageLayoutV1[]|undefined;view:'front'|'oblique-left'|'oblique-right';commonFloor?:TenantCommonFloorManifest}){
 const count=master.edges.reduce((n,e)=>n+e.components.length,0),omitted=master.omittedUnknownCount;
 return <div className="tenant-native-readout" data-role="tenant-native-concept-readout">
  {master.edges.map(e=>{
   const l=exactLayout(e,layouts);
   return <div key={e.edgeId} className="tenant-native-edge" data-role="tenant-native-concept-edge-summary" data-edge-id={e.edgeId} data-owner={e.owner} data-width-mm={e.frame.lengthMmExact} data-level-elevation-mm={e.frame.levelElevationM*1000}>
    <span className="tenant-native-edge-id">辺 {e.edgeId}</span><span className="tenant-native-extended">{e.owner==='shared'?'共用':'テナント'}所有参考</span><span className="tenant-native-precision">全幅 {mm(e.frame.lengthMmExact)} mm</span><span className="tenant-native-extended">FL0 = 建物基準 {mm(e.frame.levelElevationM*1000)} mm</span>
    <span className="tenant-native-extended">基準高さ {l?.heightMm!=null?mm(l.heightMm)+' mm':'未確認'} ／ station {e.frame.viewReversed?'減少':'増加'}方向（共用側正面）</span>
    <span className="tenant-native-source" title={evidence(l?.evidence)}>{evidence(l?.evidence)}{e.status==='needs-review'?' ／ 要確認':''}</span>
   </div>;
  })}
  <div className="tenant-native-readout-footer"><span>共用側法線基準：{view==='front'?'正面':view==='oblique-left'?'左斜視25°':'右斜視25°'}</span><span>既知構成 {count} 件{omitted?' ／ 未確認'+omitted+'件は図示なし':''}</span></div>
  <details className="tenant-native-detail">
   <summary><span className="tenant-native-desktop-label">構成の元寸法・出典（mm）</span><span className="tenant-native-mobile-label">元寸法</span></summary>
   <div className="tenant-native-mobile-detail-info">
    {master.edges.map(e=>{const l=exactLayout(e,layouts);return <div key={e.edgeId}><p>辺 {e.edgeId} ／ {e.owner==='shared'?'共用':'テナント'}所有参考 ／ 全幅 {mm(e.frame.lengthMmExact)} mm</p><p>FL0 = 建物基準 {mm(e.frame.levelElevationM*1000)} mm ／ 基準高さ {l?.heightMm!=null?mm(l.heightMm)+' mm':'未確認'}</p><p>station {e.frame.viewReversed?'減少':'増加'}方向（共用側正面） ／ {view==='front'?'正面':view==='oblique-left'?'左斜視25°':'右斜視25°'}</p><p>{evidence(l?.evidence)}{e.status==='needs-review'?' ／ 要確認':''}</p></div>;})}
    <p>既知構成 {count} 件{omitted?' ／ 未確認'+omitted+'件は図示なし':''}</p>
   </div>
   {commonFloor&&<div className="tenant-native-common-floor-detail" data-role="tenant-common-floor-reference-detail" data-common-area-id={commonFloor.commonAreaId} data-fl0-mm={commonFloor.floorHeightM*1000}>
    <p>共用床参考：{commonFloor.commonAreaName} ／ ID {commonFloor.commonAreaId} ／ FL0 = 建物基準 {mm(commonFloor.floorHeightM*1000)} mm</p>
    <p>出典：{commonFloor.source.label} ／ 正面接続長 {mm(commonFloor.sharedFrontLengthMm)} mm（通行幅ではない）</p>
    <p>ゼロ厚の資料面、床仕上げ・実測高さ・カメラの歩行位置は未確認。通常面積・積算・出力対象外。</p>
   </div>}
   <div className="tenant-native-detail-scroll" tabIndex={0} aria-label="元寸法表（横スクロール可）">
    <table><thead><tr><th scope="col">構成</th><th scope="col">station</th><th scope="col">FL</th><th scope="col">W × H</th><th scope="col">出典</th></tr></thead>
     <tbody>{master.edges.flatMap(e=>e.components.map(c=><tr key={e.edgeId+':'+c.id} data-role="tenant-native-concept-component-detail" data-element-id={c.id} data-edge-id={e.edgeId} data-start-station-mm={c.rect.startStationMm} data-end-station-mm={c.rect.endStationMm} data-bottom-fl-mm={c.rect.bottomFlMm} data-top-fl-mm={c.rect.topFlMm}>
       <th scope="row">{roleStyles[c.role].label}<small>{c.id}</small></th><td>{mm(c.rect.startStationMm)}–{mm(c.rect.endStationMm)}</td><td>{mm(c.rect.bottomFlMm)}–{mm(c.rect.topFlMm)}</td><td>{mm(c.widthMm)} × {mm(c.heightMm)}</td><td>{c.evidenceState==='reference'?'参考':'未確認'}</td>
     </tr>))}</tbody></table>
   </div>{omitted>0&&<p className="tenant-native-unconfirmed">種類未確認：{master.edges.flatMap(e=>e.omittedUnknownIds).join('、')}（面なし／未配分の自動補完なし）</p>}
  </details>
 </div>;
}
export function TenantNativeConceptLegend({master,commonFloor}:{master:TenantFrontageGeometryMaster;commonFloor?:TenantCommonFloorManifest}){
 const present=new Set(master.edges.flatMap(e=>e.components.map(c=>c.role)));
 return <div className="tenant-native-legend" data-role="tenant-native-concept-legend" aria-label="概念面の凡例">
  <ul>{roles.filter(r=>present.has(r)).map(r=>{const s=roleStyles[r];return <li key={r} data-role="tenant-native-concept-legend-item" data-kind={r}><i style={{background:s.outline?'transparent':s.color,borderColor:s.outline?s.color:'#adc0d2',borderStyle:s.outline?'dashed':'solid'}}/>{s.short}</li>;})}{commonFloor&&<li data-role="tenant-native-concept-legend-item" data-kind="common-floor-reference" data-common-area-id={commonFloor.commonAreaId}><i style={{background:'#'+TENANT_COMMON_FLOOR_COLOR.toString(16).padStart(6,'0'),borderColor:'#adc0d2',borderStyle:'solid'}}/>共用床FL0参考</li>}</ul>
  <p>ゼロ厚の色面のみ。透明性・開閉・施工・通常出力は未確認／対象外。{commonFloor&&' 床実測・仕上げ・歩行位置未確認。'}</p>
 </div>;
}
