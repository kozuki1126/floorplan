import type {TenantDepthAuthoredCeilingSource} from './tenantDepthAuthoredCeilingAdmission';
import type {TenantDepthConceptSelection} from './tenantDepthConceptAdmission';
import type {TenantFrontageGeometryMaster} from './tenantFrontageGeometry';
import {deriveTenantDepthEntranceRevealAdmission,type TenantEntranceRevealChoice} from './tenantDepthEntranceRevealAdmission';

export const TENANT_ENTRANCE_DETAIL_PROFILE='tenant-registered-entrance-wall-detail-a3-reference-v1';
const DEN=20;
const xml=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
const num=(n:number)=>String(Object.is(n,-0)?0:n);
const finite=(n:number)=>Number.isFinite(n);
const inGrid=(n:number)=>finite(n)&&Math.abs(n*10-Math.round(n*10))<1e-6;
const mm=(n:number)=>num(n);
const width=(s:string,size:number)=>Array.from(s).length*size;
const validText=(s:string)=>!/[\u0000-\u001f\ufffe\uffff\ud800-\udfff]/u.test(s);
const text=(x:number,y:number,s:string,size=3,attrs='')=>`<text x="${x}" y="${y}" font-size="${size}"${attrs}>${xml(s)}</text>`;
const line=(x:number,y:number,x2:number,y2:number,attrs='')=>`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="#34464c" stroke-width=".2"${attrs}/>`;
const rect=(x:number,y:number,w:number,h:number,attrs:string)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${attrs}/>`;

/** Only the existing, fully validated M11 source admission supplies this
 * independent physical detail. Its fixed reference aspect is the same as
 * source-unit proof; no WebGL, scene, camera render, mesh, or float32 position
 * is consumed. A different/unknown/stale source must not produce a sheet.
 */
export function buildTenantEntranceRevealDetailSvg(
 source:TenantDepthAuthoredCeilingSource,master:TenantFrontageGeometryMaster,
 selection:TenantDepthConceptSelection,choice:TenantEntranceRevealChoice,
){
 const result=deriveTenantDepthEntranceRevealAdmission(source,master,selection,16/9,choice);
 const hold=(reason:string)=>({ok:false as const,reason});
 if(!result.ok)return hold(result.reason);
 const m=result.manifest,a=m.aperture;
 const [s0,s1]=m.wallStationMm,[n0,n1]=m.normalFacesMm;
 if(s0===undefined||s1===undefined||n0===undefined||n1===undefined)return hold('detail-canonical-source-hold');
 const t=m.wallThicknessMm,h=m.wallHeightMm,fl0=m.levelDatumMm;
 const left=a.stationStartMm,right=a.stationEndMm,ow=a.widthMm,oh=a.heightMm,sill=a.sillMm;
 const jamb0=left-s0,jamb1=s1-right,lintel=h-(sill+oh);
 const values=[s0,s1,n0,n1,t,h,fl0,left,right,ow,oh,sill,jamb0,jamb1,lintel];
 if(!values.every(inGrid)||sill!==0||a.mesh!==null||a.depthMm!==t||Math.abs(n1-n0-t)>1e-7||Math.abs(n1+n0)>1e-7||Math.abs(right-left-ow)>1e-7||jamb0<=0||jamb1<=0||lintel<=0||n0>=0||n1<=0||m.solids.length!==3||m.wallSource.id!==m.frontWallId||m.openingSource.id!==m.frontOpeningId)return hold('detail-canonical-source-hold');
 const ranges=[
  {role:'front-wall-station-start-jamb',s:[s0,left],fl:[0,h]},
  {role:'front-wall-station-end-jamb',s:[right,s1],fl:[0,h]},
  {role:'front-wall-lintel',s:[left,right],fl:[oh,h]},
 ];
 // No constructing a missing solid. Verify all exact source ranges / distinct roles
 // and volume from the M11 manifest rather than vertices or mesh precision.
 if(ranges.some(r=>{const cells=m.solids.filter(c=>c.role===r.role);return cells.length!==1||JSON.stringify(cells[0]!.stationRangeMm)!==JSON.stringify(r.s)||JSON.stringify(cells[0]!.flRangeMm)!==JSON.stringify(r.fl);})
  ||Math.abs(m.solids.reduce((sum,c)=>sum+c.volumeM3,0)-m.netVolumeM3)>1e-9)return hold('detail-solid-source-hold');
 const sectionStation=left+ow/2,cutFl=sill+oh/2;
 const planSolids=ranges.filter(c=>c.fl[0]!<cutFl&&c.fl[1]!>cutFl);
 const sectionSolids=ranges.filter(c=>c.s[0]!<sectionStation&&c.s[1]!>sectionStation);
 if(planSolids.length!==2||sectionSolids.length!==1||sectionSolids[0]!.role!=='front-wall-lintel')return hold('detail-cut-source-hold');
 // Fixed two independent paper viewports within one A3; no fit scaling or
 // dynamic font reduction. A wider/taller/very fine source is a detail HOLD.
 const px=(s:number)=>35+(s-s0)/DEN,py=(n:number)=>100-n/DEN;
 const qx=(n:number)=>295+n/DEN,qy=(fl:number)=>220-fl/DEN;
 const planLeft=px(s0),planRight=px(s1),planTop=py(n1),planBottom=py(n0);
 const secLeft=qx(n0),secRight=qx(n1),secTop=qy(h),secHead=qy(oh),secFloor=qy(0);
 const label=(v:number)=>mm(v);
 const aDim=(v:number)=>width(label(v),3);
 if(planRight>175||planTop<62||planBottom>138||secTop<68||secLeft<280||secRight>310||t/DEN<3||
  jamb0/DEN<aDim(jamb0)+1||jamb1/DEN<aDim(jamb1)+1||ow/DEN<width('W'+label(ow),3)+2||oh/DEN<30||lintel/DEN<width(label(lintel),3)+2||width('t'+label(t),3)>26)return hold('detail-paper-fit-hold');
 // Complete IDs retained, no truncation; bounding checks conservative for
 // source strings. No user-authored raw markup, URLs, or CSS.
 const rows=[
  '階 '+m.levelId+' ／ FL0 = 建物基準 '+mm(fl0)+' mm ／ '+(m.owner==='tenant'?'テナント':'共用（権限未確認）'),
  '辺 '+m.edgeId+' ／ 面 '+m.layoutId,
  '登録壁 '+m.frontWallId+' ／ 負開口 '+m.frontOpeningId,
 ];
 if(rows.some(s=>!validText(s)||width(s,3)>392))return hold('detail-source-text-hold');
 const signed=(v:number)=>v>0?'+'+mm(v):mm(v);
 const stationText='S'+mm(s0)+' / '+mm(left)+' / '+mm(right)+' / '+mm(s1)+' mm';
 const normalText='n '+signed(n0)+' / 0 / '+signed(n1)+' mm';
 if(width(stationText,3)>165||width(normalText,3)>165||width('S'+mm(sectionStation)+' mm',3)>80)return hold('detail-source-value-text-hold');
 const out=[
  `<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" font-family="'Noto Sans CJK JP','Yu Gothic',Meiryo,sans-serif" fill="#25343a" data-profile="${TENANT_ENTRANCE_DETAIL_PROFILE}" data-scale-denominator="20" data-scope="registered-design-reference-not-installation" data-edge-id="${xml(m.edgeId)}" data-layout-id="${xml(m.layoutId)}" data-level-id="${xml(m.levelId)}" data-wall-id="${xml(m.frontWallId)}" data-opening-id="${xml(m.frontOpeningId)}" data-wall-thickness-mm="${t}" data-wall-height-mm="${h}" data-level-datum-mm="${fl0}" data-opening-width-mm="${ow}" data-opening-height-mm="${oh}" data-opening-sill-mm="${sill}" data-wall-station-start-mm="${s0}" data-wall-station-end-mm="${s1}" data-opening-station-start-mm="${left}" data-opening-station-end-mm="${right}" data-normal-min-mm="${n0}" data-normal-max-mm="${n1}" data-plan-cut-fl-mm="${cutFl}" data-section-station-mm="${sectionStation}">`,
  '<rect width="420" height="297" fill="#fffef9"/>',
  text(10,14,'登録入口壁 詳細（参考）',5,' font-weight="bold"'),
  text(410,14,'A3 ｜ 1:20 ｜ mm',3.5,' text-anchor="end" font-weight="bold"'),
  text(10,20,'登録設計・建具なし・施工／貸主承認／実通行幅未確認',3.3,' fill="#923d2c" font-weight="bold"'),
  ...rows.map((r,i)=>text(10,26+i*5,r,3)),
  text(35,48,'水平断面 FL'+mm(cutFl)+' mm',4,' font-weight="bold"'),text(35,55,'station 増加 → ／ 共用側 +n ↑',3),
  text(235,48,'横断面 S'+mm(sectionStation)+' mm',4,' font-weight="bold"'),text(235,55,'テナント −n ← ／ 共用 +n →',3),
  `<g data-role="plan-cut" data-cut-fl-mm="${cutFl}" data-station-increases="right" data-normal-increases="up" data-paper-station-origin-x="${planLeft}" data-paper-normal-origin-y="100">`,
 ];
 const solid='fill="#d8dce1" stroke="#34464c" stroke-width=".25"';
 const negative='fill="none" stroke="#748188" stroke-width=".20" stroke-dasharray="1.3 .7"';
 for(const c of planSolids)out.push(rect(px(c.s[0]!),planTop,(c.s[1]!-c.s[0]!)/DEN,t/DEN,`data-role="plan-solid" data-solid-role="${c.role}" ${solid}`));
 out.push(rect(px(left),planTop,ow/DEN,t/DEN,`data-role="plan-negative-aperture" ${negative}`),
  line(planLeft,100,planRight,100,' data-role="normal-zero-reference" stroke-dasharray="1 .8"'),
  line(px(sectionStation),planTop-8,px(sectionStation),planBottom+2,' data-role="section-position-reference" stroke-dasharray="1 .8"'),
  text(px(sectionStation),planTop-10,'S'+mm(sectionStation),3,' text-anchor="middle"'),
  text(planLeft,planBottom+40,stationText,3),
  text(planLeft,planBottom+46,normalText,3));
 function hDim(x0:number,x1:number,y:number,s:string,role:string){
  out.push(line(x0,y,x1,y,` data-role="${role}"`),line(x0,y-1.4,x0,y+1.4),line(x1,y-1.4,x1,y+1.4),text((x0+x1)/2,y-2,s,3,' text-anchor="middle"'));
 }
 hDim(planLeft,px(left),planBottom+13,label(jamb0),'plan-jamb-start-dimension');
 hDim(px(left),px(right),planBottom+13,'W'+label(ow),'plan-opening-width-dimension');
 hDim(px(right),planRight,planBottom+13,label(jamb1),'plan-jamb-end-dimension');
 hDim(planLeft,planRight,planBottom+25,label(s1-s0),'plan-wall-width-dimension');
 out.push(line(planRight+12,planTop,planRight+12,planBottom,' data-role="plan-thickness-dimension"'),line(planRight+10,planTop,planRight+14,planTop),line(planRight+10,planBottom,planRight+14,planBottom),text(planRight+16,101,'t'+mm(t),3),'</g>',
  `<g data-role="normal-section" data-section-station-mm="${sectionStation}" data-normal-increases="right" data-paper-normal-origin-x="295" data-paper-fl-zero-y="220">`,
  rect(secLeft,secTop,t/DEN,lintel/DEN,`data-role="section-solid" data-solid-role="front-wall-lintel" ${solid}`),
  rect(secLeft,secHead,t/DEN,oh/DEN,`data-role="section-negative-aperture" ${negative}`),
  line(275,secFloor,325,secFloor,' data-role="section-fl-zero"'),
  text(325,secFloor-1,'FL0',3),
  line(295,secTop-2,295,secFloor+2,' data-role="section-normal-zero" stroke-dasharray="1 .8"'),
  text(295,secFloor+6,'n0',3,' text-anchor="middle"'),
  line(secLeft,secTop-9,secRight,secTop-9,' data-role="section-thickness-dimension"'),
  line(secLeft,secTop-11,secLeft,secTop-7),line(secRight,secTop-11,secRight,secTop-7),
  text(295,secTop-12,'t'+mm(t),3,' text-anchor="middle"'));
 function vDim(x:number,y0:number,y1:number,s:string,role:string){
  const mid=(y0+y1)/2;
  out.push(line(x,y0,x,y1,` data-role="${role}"`),line(x-1.4,y0,x+1.4,y0),line(x-1.4,y1,x+1.4,y1),text(x-2.2,mid,s,3,` text-anchor="middle" transform="rotate(-90 ${x-2.2} ${mid})"`));
 }
 vDim(248,secTop,secFloor,mm(h),'section-wall-height-dimension');
 vDim(260,secHead,secFloor,'H'+mm(oh),'section-opening-height-dimension');
 vDim(318,secTop,secHead,mm(lintel),'section-lintel-height-dimension');
 out.push('</g>',
  rect(35,203,5,4,solid),text(43,207,'登録壁断面',3),rect(35,212,5,4,negative),text(43,216,'登録負開口（空白）',3),
  text(10,235,'断面位置は登録開口の中点。壁厚と負開口の設計寸法のみ。仕上げ・枠・床断面・設備・実通行幅は図示しない。',3),
  text(10,242,'貸主承認・支持・施工・操作・防火・光学は未確認。通常平面／展開／立面／数量・費用・施工図とは別。',3),
  line(10,265,410,265),
  text(10,276,'概念参考図・施工／申請不可・規格適合未認証',3.2,' font-weight="bold"'),
  '<g data-role="print-scale-check" data-paper-length-mm="50" data-model-length-mm="1000">',
  text(370,274,'印刷確認（図上50 mm）',3,' text-anchor="middle"'),line(345,280,395,280,' data-role="print-scale-span"'),
  ...[345,370,395].map(x=>line(x,278.7,x,281.3)),text(370,286,'実寸 1000 mm',3,' text-anchor="middle"'),'</g>','</svg>');
 return {ok:true as const,svg:out.join('\n'),profile:TENANT_ENTRANCE_DETAIL_PROFILE,scale:DEN,edgeId:m.edgeId,wallId:m.frontWallId,openingId:m.frontOpeningId};
}
