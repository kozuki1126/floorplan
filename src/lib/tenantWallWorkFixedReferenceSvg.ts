import {inspectTenantWallWorkAgainstReferences,type TenantWallWorkAuditSceneV1} from './tenantConstraintAuditV1';
import {sanitizeTenantContextV1} from './tenantContextV1';
import type {Point,TenantEvidenceV1} from '../types';
import {wallWorkPlanDimensionOverlay,wallWorkFlDimensionOverlay} from './tenantWallWorkReferenceDimensions';
export const TENANT_WALL_WORK_DETAIL_PROFILE='tenant-wall-work-fixed-reference-a3-v1';
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
const num=(n:number)=>String(Object.is(n,-0)?0:n);
const mm=(n:number)=>Math.abs(n*10-Math.round(n*10))<1e-6?num(Math.round(n*10)/10):'≈'+n.toFixed(1);
const safe=(s:string)=>!/[\u0000-\u001f\ufffe\uffff\ud800-\udfff]/u.test(s);
const width=(s:string,z:number)=>Array.from(s).length*z;
const text=(x:number,y:number,s:string,z=3,attrs='')=>`<text x="${x}" y="${y}" font-size="${z}"${attrs}>${esc(s)}</text>`;
const line=(x1:number,y1:number,x2:number,y2:number,attrs='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#34464c" stroke-width=".22"${attrs}/>`;
const rect=(x:number,y:number,w:number,h:number,attrs='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${attrs}/>`;
const evText=(e:TenantEvidenceV1)=>e.state==='reference'?e.label+(e.documentRef?' ／ '+e.documentRef:'')+(e.recordedOn?' ／ '+e.recordedOn:''):'未確認';
/** A single explicit wall and a single explicit landlord-fixed source.
 * Conservative full work envelope, not wall solids, physical interference,
 * cutting, demolition quantity, construction, ownership or approval.
 * Plan and aligned FL interval comparison only; not a section through both.
 * Recompute strict input audit every time; never accept a cached row. */
export function buildTenantWallWorkFixedReferenceSvg(scene:TenantWallWorkAuditSceneV1,wallId:string,fixedId:string){
 const hold=(reason:string)=>({ok:false as const,reason});
 if(!wallId||!fixedId)return hold('explicit-ids-required');
 const audit=inspectTenantWallWorkAgainstReferences(scene);
 if(audit.state!=='reference-only')return hold(audit.reason);
 const ctx=sanitizeTenantContextV1(scene.context,new Set(scene.levels.map(l=>l.id)));
 if(!ctx||ctx.id!==audit.contextId||ctx.evidence.state!=='reference')return hold('context-evidence-hold');
 const rows=audit.rows.filter(r=>r.wallId===wallId),refs=ctx.fixedReferences.filter(r=>r.id===fixedId),level=scene.levels.filter(l=>l.id===audit.levelId);
 if(rows.length!==1||refs.length!==1||level.length!==1)return hold('source-id-hold');
 const row=rows[0],ref=refs[0],geometry=row.sourceGeometry,points=row.footprintM,cells=row.fixed.filter(r=>r.referenceId===fixedId);
 if(!geometry||!points||row.phase==='unknown'||cells.length!==1||ref.evidence.state!=='reference'||ref.bottomFlM===null||ref.topFlM===null)return hold('source-envelope-hold');
 const cell=cells[0];if(cell.owner!=='landlord'||cell.source!=='reference'||cell.relation!=='overlap'||cell.overlapMm2===null||cell.overlapMm2<=0||cell.vertical==='unknown'||cell.vertical==='not-applicable'||cell.overlapFlMm===null)return hold('plan-overlap-or-fl-hold');
 const wallFL=[geometry.bottomFlMm,geometry.topFlMm],refFL=[ref.bottomFlM*1000,ref.topFlM*1000];
 const actualOverlap=Math.max(0,Math.min(wallFL[1],refFL[1])-Math.max(wallFL[0],refFL[0]));
 if(cell.bottomFlMm===null||cell.topFlMm===null||![...wallFL,...refFL,geometry.thicknessMm,geometry.lengthMm,level[0].elevation].every(Number.isFinite)||wallFL[1]<=wallFL[0]||refFL[1]<=refFL[0]||Math.abs(actualOverlap-cell.overlapFlMm)>1e-6||Math.abs(refFL[0]-(cell.bottomFlMm??NaN))>1e-6||Math.abs(refFL[1]-(cell.topFlMm??NaN))>1e-6)return hold('canonical-fl-hold');
 const all=[...points,...ref.polygon],xs=all.map(p=>p.x*1000),ys=all.map(p=>p.y*1000),xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
 const flMin=Math.min(0,...wallFL,...refFL),flMax=Math.max(0,...wallFL,...refFL);
 // No free fit or text shrinking. Minimum width permits a visible 1.5mm wall
 // strip. All full source polygons must fit together, never clipped.
 const scale=[20,50].find(d=>(xmax-xmin)/d<=166&&(ymax-ymin)/d<=111&&(flMax-flMin)/d<=160&&geometry.thicknessMm/d>=1.5);
 if(!scale)return hold('paper-fit-hold');
 const px=(x:number)=>18+(x*1000-xmin)/scale,py=(y:number)=>66+(y*1000-ymin)/scale;
 const fy=(f:number)=>216-(f-flMin)/scale;
 const pstr=(p:readonly Point[])=>p.map(x=>num(px(x.x))+','+num(py(x.y))).join(' ');
 const raw=(p:readonly Point[])=>esc(JSON.stringify(p));
 const phase={existing:'既存',new:'新設',demolish:'撤去'}[row.phase],style={existing:['#d8dddf','#53666e'],new:['#d9eee7','#28745c'],demolish:['#f4dada','#a84942']}[row.phase];
 const planArea=mm(cell.overlapMm2),flOverlap=mm(cell.overlapFlMm);
 const flStatus=cell.vertical==='overlap'?'重複':cell.vertical==='touching'?'接触':'離隔';
 const leftRows=[
  '壁ID '+row.wallId+' ／ '+phase+' ／ 所有未記録',
  '固定資料ID '+ref.id+' ／ 貸主（資料属性）',
  '区画 '+ctx.id+' ／ 階 '+audit.levelId+' ／ FL0: 建物基準 '+mm(level[0].elevation*1000)+' mm',
 ];
 const sourceRows=['施設出典：'+evText(ctx.evidence),'固定資料出典：'+evText(ref.evidence)];
 const planRows=[
  '壁中心線始点 X'+mm(geometry.start.x*1000)+' Y'+mm(geometry.start.y*1000)+' mm',
  '壁中心線終点 X'+mm(geometry.end.x*1000)+' Y'+mm(geometry.end.y*1000)+' mm',
  '長さ '+mm(geometry.lengthMm)+' ／ 厚 '+mm(geometry.thicknessMm)+' mm',
  '平面包絡の重複 '+planArea+' mm²',
 ];
 const intervalRows=[
  '壁FL '+mm(wallFL[0])+' ～ '+mm(wallFL[1])+' mm',
  '固定資料FL '+mm(refFL[0])+' ～ '+mm(refFL[1])+' mm',
  'FL '+flStatus+' ／ 重複 '+flOverlap+' mm',
 ];
 if([...leftRows,...sourceRows].some(s=>!safe(s)||width(s,3)>397)||[...planRows,...intervalRows].some(s=>!safe(s)||width(s,3.2)>184))return hold('source-text-hold');
 const mLength=50*scale;
 const svg=[
  `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" font-family="'Noto Sans CJK JP','Yu Gothic',Meiryo,sans-serif" fill="#25343a" data-profile="${TENANT_WALL_WORK_DETAIL_PROFILE}" data-scale-denominator="${scale}" data-scope="full-work-envelope-reference-not-wall-solid" data-wall-id="${esc(row.wallId)}" data-fixed-id="${esc(ref.id)}" data-context-id="${esc(ctx.id)}" data-level-id="${esc(audit.levelId)}" data-phase="${row.phase}" data-wall-owner="unrecorded" data-reference-owner="landlord" data-approval="not-assessed" data-openings-subtracted="false" data-height-limits-assessed="false" data-level-datum-mm="${num(level[0].elevation*1000)}" data-overlap-mm2="${num(cell.overlapMm2)}" data-fl-overlap-mm="${num(cell.overlapFlMm)}" data-fl-relation="${cell.vertical}">`,
  '<rect width="420" height="297" fill="#fffef9"/>',
  text(10,14,'壁工事包絡・貸主固定資料 照合図（参考）',5,' font-weight="bold"'),text(410,14,'A3 ｜ 1:'+scale+' ｜ mm',3.5,' text-anchor="end" font-weight="bold"'),
  text(10,20,'登録壁を囲む全包絡。開口は差し引かない。施工・撤去可否・貸主承認未判定。',3.3,' fill="#923d2c" font-weight="bold"'),
  ...leftRows.map((s,i)=>text(10,26+i*5,s)),line(210,42,210,241,' data-role="view-divider"'),
  text(10,49,'平面包絡の位置照合',4,' font-weight="bold"'),text(10,55,'X → ／ Y ↓（階の記録原点基準）'),
  `<g data-role="plan" data-origin-x-mm="${num(xmin)}" data-origin-y-mm="${num(ymin)}" data-paper-origin-x="18" data-paper-origin-y="66">`,
  `<polygon data-role="landlord-fixed-plan" data-reference-id="${esc(ref.id)}" data-world-m="${raw(ref.polygon)}" points="${pstr(ref.polygon)}" fill="#d9e5f2" stroke="#43678a" stroke-width=".30"/>`,
  `<polygon data-role="wall-work-envelope-plan" data-wall-id="${esc(row.wallId)}" data-world-m="${raw(points)}" points="${pstr(points)}" fill="${style[0]}" fill-opacity=".65" stroke="${style[1]}" stroke-width=".3"${row.phase==='demolish'?' stroke-dasharray="1.5 .7"':''}/>`,
  line(px(geometry.start.x),py(geometry.start.y),px(geometry.end.x),py(geometry.end.y),' data-role="wall-centerline" stroke-dasharray="1 .8"'),
  '</g>',
  ...planRows.map((s,i)=>text(10,190+i*6,s,3.2)),
  rect(10,217,6,4,`fill="${style[0]}" stroke="${style[1]}" stroke-width=".25"`),text(19,221,'壁全包絡（'+phase+'）'),
  rect(10,227,6,4,'fill="#d9e5f2" stroke="#43678a" stroke-width=".25"'),text(19,231,'貸主固定資料（平面）'),
  text(220,49,'FL区間の照合',4,' font-weight="bold"'),text(220,55,'同一縮尺・並列表示（横断面ではない）'),
  `<g data-role="fl-intervals" data-min-fl-mm="${num(flMin)}" data-paper-min-fl-y="216">`,
  rect(258,fy(wallFL[1]),17,(wallFL[1]-wallFL[0])/scale,`data-role="wall-fl-interval" data-bottom-fl-mm="${num(wallFL[0])}" data-top-fl-mm="${num(wallFL[1])}" fill="${style[0]}" stroke="${style[1]}" stroke-width=".3"`),
  rect(330,fy(refFL[1]),17,(refFL[1]-refFL[0])/scale,`data-role="fixed-fl-interval" data-bottom-fl-mm="${num(refFL[0])}" data-top-fl-mm="${num(refFL[1])}" fill="#d9e5f2" stroke="#43678a" stroke-width=".3"`),
  line(238,fy(0),367,fy(0),' data-role="fl-zero" stroke-dasharray="1.2 .8"'),text(368,fy(0)-1,'FL0'),
  text(266.5,222,'壁',3,' text-anchor="middle"'),text(338.5,222,'固定資料',3,' text-anchor="middle"'),'</g>',
  ...intervalRows.map((s,i)=>text(220,228+i*5,s,3.2)),
  line(10,244,410,244),...sourceRows.map((s,i)=>text(10,251+i*6,s)),
  text(10,265,'工事数量・構造・実体積・開口・高さ制限・法令・規格適合は未判定。通常の設計図／積算とは別。',3),
  line(10,269,410,269),text(10,280,'協議参考図 ｜ 施工・申請不可 ｜ 規格適合未認証',3.2,' font-weight="bold"'),
  `<g data-role="print-scale-check" data-paper-length-mm="50" data-model-length-mm="${mLength}">`,text(370,276,'印刷確認（図上50 mm）',3,' text-anchor="middle"'),line(345,280,395,280,' data-role="print-scale-span"'),...[345,370,395].map(x=>line(x,278.7,x,281.3)),text(370,286,'実寸 '+mLength+' mm',3,' text-anchor="middle"'),'</g>','</svg>',
 ];
 // Append independent dimension overlays without changing original SVG nodes.
 const paper=(p:Point)=>({x:px(p.x),y:py(p.y)});
 svg.splice(svg.length-1,0,wallWorkPlanDimensionOverlay(points.map(paper),ref.polygon.map(paper),geometry.lengthMm,geometry.thicknessMm,scale),
  wallWorkFlDimensionOverlay([wallFL[0],wallFL[1]],[refFL[0],refFL[1]],fy));
 return {ok:true as const,svg:svg.join('\n'),profile:TENANT_WALL_WORK_DETAIL_PROFILE,scale,wallId,fixedId};
}
