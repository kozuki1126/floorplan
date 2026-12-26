import type {TenantEvidenceV1,TenantFrontageRectMm} from '../types';
import {compareTenantEntranceOpeningV1,type TenantOpeningComparisonSceneV1,type TenantOpeningComparisonSelectionV1} from './tenantFrontageOpeningComparisonV1';
import {deriveTenantFrontageEntranceLocator} from './tenantFrontageEntranceLocator';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {inspectTenantFrontageLayoutsV1} from './tenantFrontageLayoutsV1';
import {projectTenantFrontagePlan} from './tenantFrontageFrame';

/** Dedicated one-pair coordination reference; ordinary exports and authoring never call this.
 * A wall phase is NOT an opening phase; equality is numerical, not physical admission. */
export const TENANT_OPENING_COORDINATION_PROFILE='tenant-opening-coordination-a3-v2';
type Scale=20|50;
export type TenantOpeningCoordinationReferenceResult=
 |{ok:false;issue:string}
 |{ok:true;svg:string;scale:Scale;profile:typeof TENANT_OPENING_COORDINATION_PROFILE};
const hold=(issue:string):TenantOpeningCoordinationReferenceResult=>({ok:false,issue});
const EPS=1e-6; // numerical only; 0.1 mm is never swallowed.
const same=(a:number,b:number)=>Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=EPS;
const n=(x:number)=>String(Object.is(x,-0)?0:x);
const mm=(x:number)=>{const r=Math.round(x*1000)/1000;return (same(r,x)?'':'≈')+n(r);};
const delta=(x:number)=>{if(same(x,0))return '0';return (x>0?'+':'')+mm(x);};
const xml=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
const legal=(s:string)=>!/[\u0000-\u001f\ufffe\uffff\ud800-\udfff]/u.test(s);
const wide=(s:string,size:number)=>Array.from(s).length*size;
const text=(x:number,y:number,s:string,size=2.8,extra='')=>`<text x="${n(x)}" y="${n(y)}" font-size="${size}"${extra}>${xml(s)}</text>`;
const line=(x:number,y:number,x2:number,y2:number,extra='')=>`<line x1="${n(x)}" y1="${n(y)}" x2="${n(x2)}" y2="${n(y2)}" ${extra}/>`;
const rect=(x:number,y:number,w:number,h:number,extra='')=>`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" ${extra}/>`;
const rectAttr=(r:TenantFrontageRectMm)=>`data-station-start-mm="${n(r.startStationMm)}" data-station-end-mm="${n(r.endStationMm)}" data-fl-bottom-mm="${n(r.bottomFlMm)}" data-fl-top-mm="${n(r.topFlMm)}"`;
const evidenceText=(e:TenantEvidenceV1)=>e.state==='reference'?[e.label,e.documentRef,e.recordedOn].filter(Boolean).join(' / '):'出典未確認';
const owners={tenant:'テナント',shared:'共用',landlord:'貸主',unknown:'未確認'};
function splitBounded(s:string,max:number):string[]{const a=Array.from(s),out:string[]=[];for(let i=0;i<a.length;i+=max)out.push(a.slice(i,i+max).join(''));return out;}
const fields=['startStationMm','endStationMm','bottomFlMm','topFlMm'] as const;
/** Deterministic metadata only. Values/array order are preserved exactly; -0 is
 * JSON 0, undefined object fields omitted, invalid array entries/nonfinite or
 * cyclic/non-plain records fail closed. Document/normal exporters unchanged. */
export function canonicalTenantOpeningMetadataJson(value:unknown):string{
 const active=new Set<object>();
 const walk=(v:unknown):unknown=>{
  if(v===null||typeof v==='string'||typeof v==='boolean'||v===undefined)return v;
  if(typeof v==='number'){if(!Number.isFinite(v))throw Error('metadata-number');return Object.is(v,-0)?0:v;}
  if(typeof v!=='object'||active.has(v))throw Error('metadata-type-or-cycle');
  active.add(v);
  try{
   if(Array.isArray(v)){
    return Array.from(v,item=>{const x=walk(item);if(x===undefined)throw Error('metadata-array-undefined');return x;});
   }
   if(Object.getPrototypeOf(v)!==Object.prototype&&Object.getPrototypeOf(v)!==null)throw Error('metadata-non-plain');
   const record=v as Record<string,unknown>,out:Record<string,unknown>=Object.create(null);
   for(const k of Object.keys(record).sort()){const item=walk(record[k]);if(item!==undefined)out[k]=item;}
   return out;
  }finally{active.delete(v);}
 };
 const text=JSON.stringify(walk(value));if(text===undefined)throw Error('metadata-undefined');return text;
}

export function buildTenantOpeningCoordinationReferenceSvg(scene:TenantOpeningComparisonSceneV1,selection:TenantOpeningComparisonSelectionV1|null):TenantOpeningCoordinationReferenceResult{
 if(!scene||typeof scene!=='object')return hold('invalid-scene');
 const c=compareTenantEntranceOpeningV1(scene,selection);
 if(c.state!=='reference-comparison')return hold(c.issue);
 if(!selection||c.datum!=='wall-centerline-reference'||c.targetOwner==='unknown'||c.evidenceState!=='reference')return hold('source-datum-owner-unconfirmed');
 if(c.geometry!=='same-authored-envelope-reference'&&c.geometry!=='different-envelope-reference')return hold('different-plane');
 if(c.issues.some(i=>i!=='authored-dimensions-differ'))return hold(c.issues.find(i=>i!=='authored-dimensions-differ')!);
 const l=deriveTenantFrontageEntranceLocator(scene,selection);
 if(!l.ok)return hold(l.reason);
 if(!Object.entries(c.ids).every(([k,v])=>k==='wallId'||k==='openingId'||l[k as keyof typeof l]===v)
  ||!fields.every(k=>same(l.rect[k],c.entrance[k]))
  ||!same(l.canonical.widthMm,c.entrance.widthMm)||!same(l.canonical.heightMm,c.entrance.heightMm)
  ||!same(l.edgeLengthMm,c.edgeLengthMm)||!same(l.levelDatumMm,c.levelElevationMm))return hold('cross-source-mismatch');
 const context=sanitizeTenantContextV1(scene.context),level=scene.levels.find(x=>x.id===selection.levelId);
 if(!context||!level)return hold('missing-source');
 const inspected=inspectTenantFrontageLayoutsV1(scene.layouts,context,scene.levels);
 if(!inspected.ok)return hold(inspected.issue);
 const row=inspected.rows.find(x=>x.layout.id===c.ids.layoutId);
 if(!row||row.state!=='concept-valid'||row.master.frame.edgeId!==c.ids.edgeId||row.layout.heightMm===null)return hold('frontage-height-unknown');
 const {frame}=row.master,wall=scene.walls.find(w=>w.id===c.ids.wallId),opening=scene.openings.find(o=>o.id===c.ids.openingId);
 if(!wall||!opening||wall.phase==='demolish'||opening.hostWallId!==wall.id)return hold('source-stale');
 const a=projectTenantFrontagePlan(frame,wall.start),b=projectTenantFrontagePlan(frame,wall.end);
 if(!a||!b||!same(a.normalMm,0)||!same(b.normalMm,0))return hold('wall-plane');
 const wallStart=Math.min(a.stationMm,b.stationMm),wallEnd=Math.max(a.stationMm,b.stationMm);
 const width=c.edgeLengthMm,height=row.layout.heightMm,wt=wall.thickness*1000,wh=wall.height*1000,wb=wall.baseOffset*1000;
 // This is selected full edge + registered wall centreline reference only.
 // Do not clip a larger wall, extrapolate or hide an out-of-range opening.
 if(wallStart< -EPS||wallEnd>width+EPS||wb< -EPS||wb+wh>level.height*1000+EPS
 ||c.opening.bottomFlMm< -EPS||c.opening.topFlMm>height+EPS||c.opening.startStationMm< -EPS||c.opening.endStationMm>width+EPS)return hold('outside-reference-domain');
 if(!Number.isFinite(wt)||wt<=0)return hold('wall-thickness-invalid');
 const scale=([20,50]as const).find(s=>width/s<=350&&Math.max(height,wb+wh)/s<=82&&wt/s<=16);
 if(!scale||width/scale<24||height/scale<12||Math.min(c.entrance.widthMm,c.opening.widthMm,c.entrance.heightMm,c.opening.heightMm)/scale<4)return hold('scale-hold');
 const ox=(420-width/scale)/2,planY=61,flY=168;
 const x=(v:number)=>ox+v/scale,y=(v:number)=>flY-v/scale;
 const widthLabel='W '+mm(width),heightLabel='H '+mm(height);
 if(wide(widthLabel,2.8)+4>width/scale||wide(heightLabel,2.8)+4>height/scale)return hold('dimension-rail-fit');
 // Two independent SAME-SCALE opening specimens in the side whitespace.
 // Their X positions are local; only the central drawing carries station location.
 // Vertical FL is identical to the central drawing; dimensions directly touch
 // the matching specimen's corners, never another opening's main outline.
 const details=[
  {kind:'C' as const,r:c.entrance,id:c.ids.entranceId,rawWidth:c.entrance.widthMm,title:'P01-C 概念寸法',color:'#0a6d94',left:12,right:ox-15},
  {kind:'R' as const,r:c.opening,id:c.ids.openingId,rawWidth:c.opening.widthMm,title:'P01-R 登録寸法',color:'#ad573a',left:ox+width/scale+6,right:408}
 ].map(d=>{
  const pw=d.rawWidth/scale,ph=d.r.heightMm/scale,top=y(d.r.topFlMm),bottom=y(d.r.bottomFlMm);
  const wLabel='W '+mm(d.rawWidth),hLabel='H '+mm(d.r.heightMm),room=d.right-d.left,left=d.left+(room-pw-18)/2;
  const right=left+pw,cx=left+pw/2,hy=(top+bottom)/2;
  const fits=room>=pw+20&&wide(d.title,3)+2<=room&&wide('同尺度／位置は中央図',2.8)+2<=room
    &&wide(wLabel,2.8)+4<=pw&&wide(hLabel,2.8)+4<=ph&&top>=109&&bottom<=flY+EPS;
  return {...d,pw,ph,top,bottom,left,right,cx,hy,wLabel,hLabel,fits,slotLeft:d.left,slotRight:d.right};
 });
 if(details.some(d=>!d.fits))return hold('opening-detail-rail-fit');
 const phase=wall.phase==='existing'?'既存壁上の登録開口':'新設壁上の登録開口';
 const shutter=row.layout.elements.filter(e=>e.kind==='security-shutter'&&e.entranceId===selection.entranceId);
 const state=c.geometry==='same-authored-envelope-reference'?'記録寸法一致（参考）':'記録寸法差あり（参考）';
 const data={profile:TENANT_OPENING_COORDINATION_PROFILE,scope:'reference-only-not-construction-not-approved',mark:'P01',ids:c.ids,axis:'canonical-edge-start-to-end-not-common-side-view',
  paperUnit:'mm',scale,planY,flY,ox,edgeStart:frame.start,edgeEnd:frame.end,tangent:frame.tangent,commonNormal:frame.outwardNormal,commonViewReversed:frame.viewReversed,
  levelDatumMm:c.levelElevationMm,edgeLengthMm:width,frontageHeightMm:height,edgeOwner:c.edgeOwner,targetOwner:c.targetOwner,datum:c.datum,geometry:c.geometry,entrance:c.entrance,opening:c.opening,delta:c.delta,
  wall:{id:wall.id,start:wall.start,end:wall.end,startStationMm:wallStart,endStationMm:wallEnd,thicknessMm:wt,heightMm:wh,baseFlMm:wb,phase:wall.phase},
  buildingOpening:{id:opening.id,hostWallId:opening.hostWallId,kind:opening.kind,offsetM:opening.offset,widthM:opening.width,heightM:opening.height,sillM:opening.sillHeight,phase:'not-recorded'},
  conceptOpeningPhase:'not-recorded',detailSpecimens:details.map(d=>({kind:d.kind,id:d.id,scale,stationPosition:'central-drawing-only',flZeroPaperY:flY,paper:{x:d.left,y:d.top,width:d.pw,height:d.ph,slotLeft:d.slotLeft,slotRight:d.slotRight}})),closedShutterIds:shutter.map(e=>e.id),issues:c.issues,frontageReviewIssues:c.frontageReviewIssues,
  evidence:{...l.provenance,target:selection.targetEvidence},approval:c.approval,construction:c.construction,egress:c.egress,fire:c.fire,usableOpeningWidth:c.usableOpeningWidth,operation:c.operation};
 const strictHeader=[`階基準FL0 = 建物 ${mm(c.levelElevationMm)} mm ｜ ${state} ｜ 辺：${owners[c.edgeOwner]} ／ 登録出典所有：${owners[c.targetOwner]}（権限未確認）`,
  `辺長 ${mm(width)}／概念H ${mm(height)} mm ｜ ${phase} t${mm(wt)} H${mm(wh)} FL${mm(wb)} ｜ 開口工事区分：未記録`,
  `基準辺 始点→終点（共用側正面の左右とは別）｜ C 概念案・工事区分未記録 ／ R 登録記録`];
 const cols=[{x:12,w:47},{x:59,w:57},{x:116,w:57},{x:173,w:57},{x:230,w:57},{x:287,w:57},{x:344,w:64}];
 const cells=[['P01／mm','station 始','station 終','FL 下','FL 上','W','H'],
 ['C 概念',mm(c.entrance.startStationMm),mm(c.entrance.endStationMm),mm(c.entrance.bottomFlMm),mm(c.entrance.topFlMm),mm(c.entrance.widthMm),mm(c.entrance.heightMm)],
 ['R 登録',mm(c.opening.startStationMm),mm(c.opening.endStationMm),mm(c.opening.bottomFlMm),mm(c.opening.topFlMm),mm(c.opening.widthMm),mm(c.opening.heightMm)],
 ['差 R−C',delta(c.delta.startStationMm),delta(c.delta.endStationMm),delta(c.delta.bottomFlMm),delta(c.delta.topFlMm),delta(c.delta.widthMm),delta(c.delta.heightMm)]];
 if(strictHeader.some(s=>!legal(s)||wide(s,2.8)>396)||cells.some(row=>row.some((s,i)=>!legal(s)||wide(s,2.8)>cols[i].w-2)))return hold('table-width');
 const pairLines=[`project ${c.ids.projectId} ／ tenant ${c.ids.tenantId} ／ level ${c.ids.levelId}`,`edge ${c.ids.edgeId} ／ layout ${c.ids.layoutId}`,`P01-C entrance ${c.ids.entranceId}`,`P01-R wall ${c.ids.wallId} ／ opening ${c.ids.openingId}`,
  `XY始 ${mm(frame.start.x*1000)}, ${mm(frame.start.y*1000)} → XY終 ${mm(frame.end.x*1000)}, ${mm(frame.end.y*1000)} mm`,...shutter.map(e=>`C関連閉シャッター ${e.id}（通過・開閉未評価）`)];
 // Deduplicate identical source descriptions, retaining role mapping in print and full data in metadata.
 const sources=new Map<string,string[]>();for(const [role,e]of Object.entries(data.evidence)){const val=evidenceText(e);sources.set(val,[...(sources.get(val)??[]),role]);}
 const sourceLines=[...sources.entries()].map(([s,roles])=>`出典 ${roles.join('/')}：${s}`);
 const idRows=pairLines.flatMap(s=>splitBounded(s,Math.floor(192/2.8)));
 const provenanceRows=sourceLines.flatMap(s=>splitBounded(s,Math.floor(192/2.8)));
 if([...idRows,...provenanceRows].some(s=>!legal(s))||213+(Math.max(idRows.length,provenanceRows.length)-1)*3.8>267)return hold('identity-source-overflow');
 const detailSvg=details.flatMap(d=>{
  const tag=(role:string)=>`data-role="detail-${d.kind}-${role}" data-mark="P01" data-id="${xml(d.id)}"`;
  const stroke=`stroke="${d.color}" stroke-width=".25"`;
  return [`<g data-role="detail-specimen" data-kind="${d.kind}" data-id="${xml(d.id)}" data-station-position="central-drawing-only">`,
   text((d.slotLeft+d.slotRight)/2,90,d.title,3,' text-anchor="middle" font-weight="bold"'),
   text((d.slotLeft+d.slotRight)/2,95,'同尺度／位置は中央図',2.8,' text-anchor="middle"'),
   rect(d.left,d.top,d.pw,d.ph,`${tag('rect')} ${rectAttr(d.r)} fill="none" stroke="${d.color}" stroke-width=".55"${d.kind==='C'?' stroke-dasharray="2 1"':''}`),
   line(d.left,d.top-4,d.right,d.top-4,`${tag('width-rail')} ${stroke}`),
   line(d.left,d.top,d.left,d.top-5.5,`${tag('width-start-extension')} ${stroke}`),
   line(d.right,d.top,d.right,d.top-5.5,`${tag('width-end-extension')} ${stroke}`),
   line(d.left-.8,d.top-4.8,d.left+.8,d.top-3.2,`${tag('width-start-tick')} ${stroke}`),
   line(d.right-.8,d.top-4.8,d.right+.8,d.top-3.2,`${tag('width-end-tick')} ${stroke}`),
   text(d.cx,d.top-6,d.wLabel,2.8,` text-anchor="middle" fill="${d.color}" ${tag('width-label')}`),
   line(d.right+5,d.top,d.right+5,d.bottom,`${tag('height-rail')} ${stroke}`),
   line(d.right,d.top,d.right+6.5,d.top,`${tag('height-top-extension')} ${stroke}`),
   line(d.right,d.bottom,d.right+6.5,d.bottom,`${tag('height-bottom-extension')} ${stroke}`),
   line(d.right+4.2,d.top-.8,d.right+5.8,d.top+.8,`${tag('height-top-tick')} ${stroke}`),
   line(d.right+4.2,d.bottom-.8,d.right+5.8,d.bottom+.8,`${tag('height-bottom-tick')} ${stroke}`),
   text(d.right+9,d.hy,d.hLabel,2.8,` text-anchor="middle" fill="${d.color}" ${tag('height-label')} transform="rotate(-90 ${d.right+9} ${d.hy})"`),
   '</g>'];
 });
 let canonicalMetadata:string;try{canonicalMetadata=canonicalTenantOpeningMetadataJson(data);}catch{return hold('metadata-canonicalization-hold');}
 const out=[`<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" font-family="'Noto Sans CJK JP','Yu Gothic',Meiryo,sans-serif" fill="#29363b" data-profile="${TENANT_OPENING_COORDINATION_PROFILE}" data-scale-denominator="${scale}" data-scope="reference-only-not-construction-not-approved">`,
  `<metadata data-role="coordination-contract">${xml(canonicalMetadata)}</metadata>`,rect(0,0,420,297,'fill="#fffef9"'),
  text(12,12,'テナント間口・建築開口照合図（参考）',4.5,' font-weight="bold"'),text(408,12,`A3 ｜1:${scale}｜ mm`,3.5,' text-anchor="end" font-weight="bold"'),
  text(12,18,'図上の記録照合のみ・実有効幅／施工／防火／避難／貸主承認 未評価',3.2,' fill="#923d2c" font-weight="bold"'),
  ...strictHeader.map((s,i)=>text(12,23+i*4.5,s)),
  text(12,43,'平面基準：P01　壁芯・記録幅（壁の切断・扉軌跡ではない）',3,' font-weight="bold"'),
  rect(x(wallStart),planY-wt/2/scale,(wallEnd-wallStart)/scale,wt/scale,'data-role="registered-wall-envelope" fill="#e1e3dc" stroke="#63736e" stroke-width=".25"'),
  line(x(0),planY,x(width),planY,'data-role="lease-edge-axis" stroke="#63736e" stroke-width=".2" stroke-dasharray="1 1"'),
  line(x(c.opening.startStationMm),planY,x(c.opening.endStationMm),planY,`data-role="plan-R" data-mark="P01" data-id="${xml(c.ids.openingId)}" ${rectAttr(c.opening)} stroke="#ad573a" stroke-width="1.2"`),
  line(x(c.entrance.startStationMm),planY,x(c.entrance.endStationMm),planY,`data-role="plan-C" data-mark="P01" data-id="${xml(c.ids.entranceId)}" ${rectAttr(c.entrance)} stroke="#0a6d94" stroke-width=".6" stroke-dasharray="2 1"`),
  line(20,64,20,52,'data-role="common-normal-direction" stroke="#63736e" stroke-width=".3"'),line(20,52,18.5,55,'stroke="#63736e" stroke-width=".3"'),line(20,52,21.5,55,'stroke="#63736e" stroke-width=".3"'),text(20,50,'+法線',2.8,' text-anchor="middle"'),
  line(x(0),71,x(width),71,'data-role="edge-width-rail" stroke="#29363b" stroke-width=".2"'),line(x(0),69.5,x(0),72.5,'data-role="edge-width-start-tick" stroke="#29363b" stroke-width=".3"'),line(x(width),69.5,x(width),72.5,'data-role="edge-width-end-tick" stroke="#29363b" stroke-width=".3"'),text((x(0)+x(width))/2,75,widthLabel,2.8,' text-anchor="middle" data-role="edge-width-label"'),text(x(0),75,'0',2.8),text(12,78,'正の局所法線：共用側（紙面上下は局所基準、地理方向ではない）',2.8),
  text(12,83,'立面基準：P01　同じstation軸／FL下→上（共用側正面図とは別）',3,' font-weight="bold"'),
  rect(ox,y(height),width/scale,height/scale,'data-role="concept-frontage-outline" fill="none" stroke="#63736e" stroke-width=".25" stroke-dasharray="2 1"'),
  rect(x(wallStart),y(wb+wh),(wallEnd-wallStart)/scale,wh/scale,'data-role="registered-wall-outline" fill="none" stroke="#63736e" stroke-width=".25"'),
  rect(x(c.opening.startStationMm),y(c.opening.topFlMm),c.opening.stationSpanMm/scale,c.opening.heightMm/scale,`data-role="elevation-R" data-id="${xml(c.ids.openingId)}" data-mark="P01" ${rectAttr(c.opening)} fill="none" stroke="#ad573a" stroke-width="1.2"`),
  rect(x(c.entrance.startStationMm),y(c.entrance.topFlMm),c.entrance.widthMm/scale,c.entrance.heightMm/scale,`data-role="elevation-C" data-id="${xml(c.ids.entranceId)}" data-mark="P01" ${rectAttr(c.entrance)} fill="none" stroke="#0a6d94" stroke-width=".6" stroke-dasharray="2 1"`),
  line(x(0)-6,y(height),x(0)-6,flY,'data-role="frontage-height-rail" stroke="#29363b" stroke-width=".2"'),line(x(0)-7.5,y(height),x(0)-4.5,y(height),'data-role="frontage-height-top-tick" stroke="#29363b" stroke-width=".3"'),line(x(0)-7.5,flY,x(0)-4.5,flY,'data-role="frontage-height-zero-tick" stroke="#29363b" stroke-width=".3"'),text(x(0)-9,(y(height)+flY)/2,heightLabel,2.8,` text-anchor="middle" data-role="frontage-height-label" transform="rotate(-90 ${x(0)-9} ${(y(height)+flY)/2})"`),
  ...detailSvg,
  text(12,174,'C 青破線／R 赤実線（同位置は重なる）｜ 差は下表 R−C、≈ は丸め表記。',2.8),
  ...cells.flatMap((row,i)=>row.map((s,j)=>text(cols[j].x,181+i*5,s,2.8,i===0?' font-weight="bold"':''))),
  text(12,207,'照合元・参照ID（全件）',3.2,' font-weight="bold"'),text(216,207,'根拠資料（参考）',3.2,' font-weight="bold"'),
  ...idRows.map((s,i)=>text(12,213+i*3.8,s,2.8,' data-role="identity-text"')),
  ...provenanceRows.map((s,i)=>text(216,213+i*3.8,s,2.8,' data-role="source-evidence-text"')),
  line(12,275,62,275,'data-role="paper-scale-50mm" stroke="#29363b" stroke-width=".55"'),line(12,273.5,12,276.5,'stroke="#29363b" stroke-width=".3"'),line(62,273.5,62,276.5,'stroke="#29363b" stroke-width=".3"'),
  text(12,281,`紙50mm＝実寸 ${50*scale} mm ｜ A3 100%印刷（印刷機実測なし）`,2.8),
  text(12,287,'登録開口工事区分・権限・実施工・支持・開閉・法令・JIS適合は未確認。通常図／数量・見積とは別資料。',2.8),'</svg>'];
 return {ok:true,svg:out.join(''),scale,profile:TENANT_OPENING_COORDINATION_PROFILE};
}
