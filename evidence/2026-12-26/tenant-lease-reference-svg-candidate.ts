import type {Point,TenantEvidenceV1,TenantContextV1} from '../types';
import {sanitizeTenantContextV1} from './tenantContextV1';
import {inspectTenantLayoutAgainstLease,type TenantConstraintAuditScene} from './tenantConstraintAuditV1';

/** Dedicated reference sheet; never appended to normal architectural plan/DXF. */
export const TENANT_LEASE_REFERENCE_PROFILE='tenant-lease-common-reference-a3-v1';
const SCALE=[50,100,200] as const;
type Scale=typeof SCALE[number];
type Issue='not-applicable'|'invalid-context'|'invalid-level'|'scale-hold'|'sheet-content-hold';
export type TenantLeaseReferenceResult={ok:false;issue:Issue;reason:string}|{ok:true;svg:string;profile:typeof TENANT_LEASE_REFERENCE_PROFILE;scale:Scale;contextId:string;leaseReferenceAreaM2:string;commonReferenceAreaM2:string;omittedUtilityLocationCount:number;auditState:'reference-only'|'hold'};
const hold=(issue:Issue,reason:string):TenantLeaseReferenceResult=>({ok:false,issue,reason});
const GRID=10000; // canonical tenant-context metres -> 0.1 mm grid
const grid=(p:Point)=>[Math.round(p.x*GRID),Math.round(p.y*GRID)] as const;
const num=(x:number)=>String(Object.is(x,-0)?0:x);
const mm=(x:number)=>num(Math.round(x*GRID)/10);
const xml=(s:string)=>s.replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[v]!));
const legalText=(s:string)=>!/[\u0000-\u001f\ufffe\uffff\ud800-\udfff]/u.test(s);
const wrap=(s:string,n:number)=>{const a=Array.from(s),r:string[]=[];for(let i=0;i<a.length;i+=n)r.push(a.slice(i,i+n).join(''));return r.length?r:[''];};
const evidence=(e:TenantEvidenceV1)=>e.state==='unknown'?'出典未確認':`資料参照（再検証なし）：${e.label}${e.documentRef?' ／ '+e.documentRef:''}${e.recordedOn?' ／ '+e.recordedOn:''}`;
const roles:Record<TenantContextV1['edges'][number]['role'],string>={'mall-front':'共用通路側正面',service:'サービス側','party-wall':'隣接区画境界',exterior:'外部側',unknown:'役割未確認'};
const owners:Record<TenantContextV1['edges'][number]['owner'],string>={landlord:'貸主',tenant:'テナント',shared:'共用',unknown:'所有未確認'};
const fixedKinds:Record<TenantContextV1['fixedReferences'][number]['kind'],string>={column:'柱',shaft:'シャフト',beam:'梁',ceiling:'天井',partition:'間仕切り',other:'その他'};
const utilityKinds:Record<TenantContextV1['utilityHandoffs'][number]['kind'],string>={power:'電気',water:'給水',drain:'排水',gas:'ガス',exhaust:'排気',refrigerant:'冷媒',data:'通信'};
const mark=(prefix:string,i:number)=>prefix+String(i+1).padStart(2,'0');
const midpoint=(a:Point,b:Point):Point=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
function area2(points:readonly Point[]):bigint{
 const [ox,oy]=grid(points[0]);const p=points.map(q=>{const [x,y]=grid(q);return [BigInt(x-ox),BigInt(y-oy)] as const;});
 const a=p.reduce((sum,[x,y],i)=>{const [u,v]=p[(i+1)%p.length];return sum+x*v-y*u;},0n);return a<0n?-a:a;
}
/** Exact 0.1-mm-grid shoelace area, decimal m², no net/gross lease assertion. */
function areaText(a2:bigint):string{
 const billion=1_000_000_000n,n=a2*5n,frac=(n%billion).toString().padStart(9,'0').replace(/0+$/,'');
 return String(n/billion)+(frac?'.'+frac:'');
}
const text=(x:number,y:number,s:string,size=2.8,extra='')=>`<text x="${num(x)}" y="${num(y)}" font-size="${size}"${extra}>${xml(s)}</text>`;
const line=(x:number,y:number,x2:number,y2:number,extra='')=>`<line x1="${num(x)}" y1="${num(y)}" x2="${num(x2)}" y2="${num(y2)}" ${extra}/>`;
const BOX={left:12,right:270,top:44,bottom:240} as const;
const TABLE={x:280,right:408,top:46,bottom:238,font:2.65,step:3.8} as const;
interface Entry {id:string;mark:string;kind:'lease-edge'|'common'|'fixed'|'height'|'utility';title:string;details:string[];evidence:TenantEvidenceV1;anchor:Point|null;}
interface Box {x:number;y:number;w:number;h:number;}
const intersects=(a:Box,b:Box)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;

/** An independent A3 coordination *reference*. Uses same audited context/level
 * as UI, not editable shell, not actual facility model or tenant authorisation.
 * No authored fixtures in plot; audit summary is a separate read-only count.
 * XY downwards, physical paper mm (1/D), no scale-up, crop, hidden geometry,
 * automatic routing/clearance, or permission inference. */
export function buildTenantLeaseReferenceSvg(scene:TenantConstraintAuditScene):TenantLeaseReferenceResult{
 if(scene.context===undefined)return hold('not-applicable','standalone');
 const context=sanitizeTenantContextV1(scene.context,new Set(scene.levels.map(x=>x.id)));
 if(!context)return hold('invalid-context','invalid-or-foreign-reference');
 if(scene.activeLevelId!==context.levelId)return hold('not-applicable','different-level');
 const levels=scene.levels.filter(l=>l.id===context.levelId),level=levels[0];
 if(levels.length!==1||!level||!Number.isFinite(level.elevation)||!Number.isFinite(level.height)||level.height<=0)return hold('invalid-level','duplicate-or-invalid-level');
 const leaseArea=areaText(area2(context.vertices)),commonArea=areaText(context.commonAreas.reduce((a,p)=>a+area2(p.polygon),0n));
 const all:Point[]=[...context.vertices,...[...context.commonAreas,...context.fixedReferences,...context.heightLimits].flatMap(p=>p.polygon),...context.utilityHandoffs.flatMap(u=>u.location?[u.location]:[])];
 const xs=all.map(p=>grid(p)[0]),ys=all.map(p=>grid(p)[1]);const xMin=Math.min(...xs),xMax=Math.max(...xs),yMin=Math.min(...ys),yMax=Math.max(...ys);
 // 12mm inset leaves physical marker room, instead of trimming outlying refs.
 const scale=SCALE.find(d=>(xMax-xMin)/10/d<=BOX.right-BOX.left-24&&(yMax-yMin)/10/d<=BOX.bottom-BOX.top-24);
 if(!scale)return hold('scale-hold','no-A3-1:50-100-200');
 const w=(xMax-xMin)/10/scale,h=(yMax-yMin)/10/scale;
 if(w<12||h<12)return hold('scale-hold','geometry-too-small-at-supported-scale');
 const ox=(BOX.left+BOX.right-w)/2,oy=(BOX.top+BOX.bottom-h)/2;
 // Anchors may be half-grid midpoints; authored vertices are exact grid.
 const px=(x:number)=>ox+(x*GRID-xMin)/10/scale,py=(y:number)=>oy+(y*GRID-yMin)/10/scale;
 const points=(ps:readonly Point[])=>ps.map(p=>`${num(px(p.x))},${num(py(p.y))}`).join(' ');
 const world=(ps:readonly Point[])=>xml(JSON.stringify(ps.map(grid)));
 const entries:Entry[]=[];
 for(const [i,e] of context.edges.entries()){
  const a=context.vertices[i],b=context.vertices[(i+1)%context.vertices.length];
  const [ax,ay]=grid(a),[bx,by]=grid(b);const length=Math.hypot(bx-ax,by-ay)/10;
  const lengthLabel=Math.abs(length*10-Math.round(length*10))<1e-8?num(Math.round(length*10)/10):`≈${length.toFixed(1)}`;
  entries.push({id:e.id,mark:mark('E',i),kind:'lease-edge',title:`${roles[e.role]} ／ ${owners[e.owner]}${e.id===context.primaryFrontEdgeId?' ／ 正面指定':''}`,details:[`辺長 ${lengthLabel} mm`,`始点 ${mm(a.x)},${mm(a.y)} → 終点 ${mm(b.x)},${mm(b.y)} mm`],evidence:e.evidence,anchor:midpoint(a,b)});
 }
 for(const [i,p]of context.commonAreas.entries())entries.push({id:p.id,mark:mark('C',i),kind:'common',title:`共用参照 ／ ${p.name}`,details:[`図上面積 ${areaText(area2(p.polygon))} m²（賃貸面積と別）`],evidence:p.evidence,anchor:p.polygon[0]});
 for(const [i,p]of context.fixedReferences.entries())entries.push({id:p.id,mark:mark('F',i),kind:'fixed',title:`貸主固定参照・${fixedKinds[p.kind]} ／ ${p.name}`,details:[p.bottomFlM===null||p.topFlM===null?'上下FL未確認':`FL ${mm(p.bottomFlM)} ～ ${mm(p.topFlM)} mm`],evidence:p.evidence,anchor:p.polygon[0]});
 for(const [i,p]of context.heightLimits.entries())entries.push({id:p.id,mark:mark('H',i),kind:'height',title:`高さ制約参考 ／ ${p.name}`,details:[p.maxFlM===null?'高さ上限未確認（無制限ではない）':`参考上限FL ${mm(p.maxFlM)} mm`],evidence:p.evidence,anchor:p.polygon[0]});
 for(const [i,u]of context.utilityHandoffs.entries())entries.push({id:u.id,mark:mark('U',i),kind:'utility',title:`設備引込参考・${utilityKinds[u.kind]} ／ ${u.name}`,details:[u.location?`位置 ${mm(u.location.x)},${mm(u.location.y)} ／ FL ${mm(u.location.flM)} mm`:'位置未確認（図示なし）',u.capacity===null?'容量未確認（ゼロ/無制限ではない）':`資料容量 ${num(u.capacity.value)} ${u.capacity.unit}（使用可否未確認）`],evidence:u.evidence,anchor:u.location});
 const heading=[`施設 ${context.facilityName} ／ 区画 ${context.unitName}`,`参照ID ${context.id} ／ 階 ${level.name} (${level.id}) ／ 建物基準FL ${num(level.elevation*1000)} mm`,evidence(context.evidence)];
 if(!heading.every(s=>legalText(s)&&Array.from(s).length*2.8<=400))return hold('sheet-content-hold','header-text');
 const maxChars=Math.floor((TABLE.right-TABLE.x-2)/TABLE.font);let tableY=TABLE.top+5;const rows:string[]=[];
 for(const e of entries){const fields=[`${e.mark} ${e.title}`,`ID ${e.id}`,...e.details,evidence(e.evidence)];if(!fields.every(legalText))return hold('sheet-content-hold','unsafe-text:'+e.id);const ls=fields.flatMap(s=>wrap(s,maxChars));
  if(tableY+(ls.length-1)*TABLE.step>TABLE.bottom-2)return hold('sheet-content-hold','reference-schedule-overflow');
  rows.push(`<g data-role="reference-schedule-row" data-reference-id="${xml(e.id)}" data-mark="${e.mark}" data-kind="${e.kind}" data-evidence="${e.evidence.state}"${e.anchor===null?' data-location="unknown"':''}>`,...ls.map((s,i)=>text(TABLE.x,tableY+i*TABLE.step,s,TABLE.font,i===0?' font-weight="bold"':'')),'</g>');tableY+=ls.length*TABLE.step+1;
 }
 const anchors=entries.filter(e=>e.anchor!==null);const placed:Box[]=[];const labels:string[]=[];
 // Deterministic bounded marker placement; no geometry move. Refuse if crowded.
 for(const e of anchors){const a=e.anchor!,x=px(a.x),y=py(a.y);const width=10,height=4.6;const candidates=[[3,-6],[-13,-6],[3,2],[-13,2],[-5,-10],[-5,6],[8,-2],[-18,-2],[8,-10],[-18,6]];
  const pos=candidates.map(([dx,dy])=>({x:x+dx,y:y+dy,w:width,h:height})).find(b=>b.x>=BOX.left&&b.y>=BOX.top&&b.x+b.w<=BOX.right&&b.y+b.h<=BOX.bottom&&!placed.some(p=>intersects(b,p)));
  if(!pos)return hold('sheet-content-hold','reference-marker-collision:'+e.id);placed.push(pos);
  labels.push(`<g data-role="reference-mark" data-reference-id="${xml(e.id)}" data-mark="${e.mark}">${line(x,y,pos.x+width/2,pos.y+height/2,'stroke="#78847f" stroke-width=".18"')}<rect x="${pos.x}" y="${pos.y}" width="${width}" height="${height}" rx=".6" fill="#fffef9" stroke="#78847f" stroke-width=".15"/>${text(pos.x+width/2,pos.y+3.35,e.mark,2.8,' text-anchor="middle" font-weight="bold"')}</g>`);
 }
 const audit=inspectTenantLayoutAgainstLease({...scene,context});
 if(audit.state==='not-applicable')return hold('invalid-level','audit-context-mismatch');
 const counts=audit.state==='reference-only'?{conflict:audit.rows.filter(r=>r.state==='geometric-conflict').length,review:audit.rows.filter(r=>r.state==='review-required').length,noConflict:audit.rows.filter(r=>r.state==='no-geometric-conflict-reference').length}:null;
 const auditText=counts?`什器参考レビュー（図示なし）：干渉 ${counts.conflict}／要確認 ${counts.review}／図上干渉未検出 ${counts.noConflict}（法令・承認なし）`:`什器参考レビュー計算保留：${audit.state==='hold'?audit.reason:''}（未検査）`;
 const contract={profile:TENANT_LEASE_REFERENCE_PROFILE,scope:'reference-only-not-approved-not-construction',contextId:context.id,levelId:level.id,coordinateUnit:'0.1mm-grid',paperUnit:'mm',axis:'x-right-y-down',scale,gridOrigin:[xMin,yMin],paperOrigin:[ox,oy],leaseReferenceAreaM2:leaseArea,commonReferenceAreaM2:commonArea,utilityLocationsOmitted:context.utilityHandoffs.filter(u=>u.location===null).length,auditState:audit.state,auditCounts:counts};
 const a:string[]=[`<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" font-family="'Noto Sans CJK JP','Yu Gothic',Meiryo,sans-serif" fill="#29363b" data-profile="${TENANT_LEASE_REFERENCE_PROFILE}" data-context-id="${xml(context.id)}" data-level-id="${xml(level.id)}" data-scale-denominator="${scale}" data-scope="reference-only-not-approved-not-construction">`,`<metadata data-role="tenant-lease-reference-contract">${xml(JSON.stringify(contract))}</metadata>`, '<rect width="420" height="297" fill="#fffef9"/>',
  text(12,11,'貸区画・共用部協議図（施設参照）',4.5,' font-weight="bold"'),text(408,11,`A3 ｜1:${scale}｜ mm`,3.4,' text-anchor="end" font-weight="bold"'),text(12,17,'参考・施工/申請不可 ｜ 貸主承認/法令/避難/使用可能幅・面積 未確認',3.5,' fill="#923d2c" font-weight="bold"'),...heading.map((s,i)=>text(12,23+i*5,s,2.8)),text(12,39,`図上区画面積 ${leaseArea} m² ／ 図上共用面積 ${commonArea} m²（契約/内法/売場面積とは別）`,3,' font-weight="bold"'),
  `<rect x="${BOX.left}" y="${BOX.top}" width="${BOX.right-BOX.left}" height="${BOX.bottom-BOX.top}" fill="none" stroke="#c4cbc7" stroke-width=".18"/>`,text(TABLE.x,44,'参照一覧（全ID・出典）',3.5,' font-weight="bold"'),'<g data-role="reference-plan-geometry">'];
 // Attribute metadata preserves exact source grid and individual identity; colors and dashes
 // convey reference categories but never imply physical walls or approved construction.
 for(const p of context.commonAreas)a.push(`<polygon data-role="common-reference" data-reference-id="${xml(p.id)}" data-world-grid="${world(p.polygon)}" points="${points(p.polygon)}" fill="#e5e9e7" stroke="#738782" stroke-width=".30" stroke-dasharray="2 1"/>`);
 a.push(`<polygon data-role="lease-reference" data-reference-id="${xml(context.id)}" data-world-grid="${world(context.vertices)}" points="${points(context.vertices)}" fill="#f1f5f2" stroke="#68776f" stroke-width=".25" stroke-dasharray="1 1"/>`);
 for(const [i,e]of context.edges.entries()){
  const p=context.vertices[i],q=context.vertices[(i+1)%context.vertices.length],color=e.role==='mall-front'?'#087ea0':e.role==='party-wall'?'#9a6a20':e.role==='service'?'#7656ab':'#536c66';
  const [x,y]=grid(p),[u,v]=grid(q),length=Math.hypot(u-x,v-y)/10;
  a.push(line(px(p.x),py(p.y),px(q.x),py(q.y),`data-role="lease-edge-reference" data-reference-id="${xml(e.id)}" data-role-reference="${e.role}" data-owner="${e.owner}" data-primary="${e.id===context.primaryFrontEdgeId}" data-world-grid="${world([p,q])}" data-length-mm="${num(length)}" stroke="${color}" stroke-width=".65" stroke-dasharray="3 1.4"`));
 }
 for(const p of context.fixedReferences)a.push(`<polygon data-role="landlord-fixed-reference" data-reference-id="${xml(p.id)}" data-world-grid="${world(p.polygon)}" data-bottom-fl-mm="${p.bottomFlM===null?'unknown':mm(p.bottomFlM)}" data-top-fl-mm="${p.topFlM===null?'unknown':mm(p.topFlM)}" points="${points(p.polygon)}" fill="#efdebf" fill-opacity=".6" stroke="#a87325" stroke-width=".4" stroke-dasharray="1.5 .8"/>`);
 for(const p of context.heightLimits)a.push(`<polygon data-role="height-limit-reference" data-reference-id="${xml(p.id)}" data-world-grid="${world(p.polygon)}" data-max-fl-mm="${p.maxFlM===null?'unknown':mm(p.maxFlM)}" points="${points(p.polygon)}" fill="none" stroke="#8062a1" stroke-width=".4" stroke-dasharray="1 1"/>`);
 for(const u of context.utilityHandoffs){if(!u.location)continue;const x=px(u.location.x),y=py(u.location.y);a.push(`<g data-role="utility-location-reference" data-reference-id="${xml(u.id)}" data-world-grid="${world([u.location])}" data-fl-mm="${mm(u.location.flM)}" data-capacity-status="${u.capacity===null?'unknown':'reference'}">`, `<circle cx="${x}" cy="${y}" r="1.4" fill="#fffef9" stroke="#087d81" stroke-width=".3"/>`,line(x-1.1,y,x+1.1,y,'stroke="#087d81" stroke-width=".25"'),line(x,y-1.1,x,y+1.1,'stroke="#087d81" stroke-width=".25"'),'</g>');}
 a.push('</g>',...labels,...rows,text(12,247,'破線＝賃貸/施設の参照境界（壁・設備部材ではない）｜ 青：共用側正面 ／ 灰：共用面 ／ 黄：貸主固定 ／ 紫：高さ制約',2.8),
  line(12,255,12+1000/scale,255,'data-role="physical-scale-1m" stroke="#29363b" stroke-width=".8"'),text(12,260,'1 m（A3 100%印刷）',2.8),text(45,255,'図面座標：X→／Y↓（原点・実測・契約未確認）',2.8),text(12,267,auditText,2.8,' fill="#654e30"'),text(12,274,'未確認位置は図示なし。共用・貸主固定・高さ重なりは別参照。什器・区画外皮・建具・配管はこの協議図に生成しない。',2.8),text(12,282,'別資料：通常平面図／テナント正面展開・設備引込条件・施工承認。これは数量/見積/通路幅/法令適合の証明ではありません。',2.8),'</svg>');
 return {ok:true,svg:a.join(''),profile:TENANT_LEASE_REFERENCE_PROFILE,scale,contextId:context.id,leaseReferenceAreaM2:leaseArea,commonReferenceAreaM2:commonArea,omittedUtilityLocationCount:contract.utilityLocationsOmitted,auditState:audit.state};
}
