/** Source-bound, unregistered library reference for BL-026.
 * A dry unmachined hood BODY is not an exhaust/airflow system or a mounted
 * Fixture. No placement, price/BOM, support, host, or renderer admission. */
export const SPF120_REFERENCE = Object.freeze({
 id:'santa-spf120-d700-h850-unmachined-reference',revision:'0.1.0',maker:'サンタ株式会社',model:'SPF-120',backlogId:'BL-026',
 sourceProduct:'https://no1-santa.com/products/chubo.html',sourceCatalog:'https://no1-santa.com/pdf/santa-hood.pdf',
 sourcePages:[2,3,4] as const,variant:'D700-H850' as const,nominalMm:{width:1200,depth:700,height:850},
 alternateMm:{width:1200,depth:850,height:700},alternateState:'separate-orientation-not-modeled',
 material:'SUS430',sheetThicknessMm:1,frontApronMm:300,rearLowerHorizontalMm:300,
 finish:'2B',frontApronFinish:'#400',roofState:'unmachined-closed-no-duct-opening',
 candidateArchiveSha256:'5bb9b345dfc5e178f14b1001f71e92e10b23eaa130970e7b5e9df22e8e3004f0',
 geometry:[{lod:'near',sha256:'ae617b134ca7e38fd161cf4f184971007365d57af14bec4efeea36947bd49d06',bytes:15604,triangles:224,draws:3,materials:3},
 {lod:'mid',sha256:'e0d0e03173c092f7ff1743cf32a16934c100dff8caee653601ce90da6ee874b7',bytes:15604,triangles:224,draws:3,materials:3},
 {lod:'far',sha256:'50b2cbd0b264d3c21d986914747774e6779de0bd41f175cdcf5b309b48c69b42',bytes:11068,triangles:140,draws:3,materials:3}] as const,
 rawGate:'historical-raw-candidate-pass',visualGate:'studio-reference-only-hold',nativeGate:'unregistered-not-attempted',
 referenceState:'unregistered-reference' as const,placementState:'unplaced-reference' as const,
 mountBottomFlMm:null,mountMethod:'unconfirmed',mountHost:null,operationalAirflowM3h:null,
 // Only the catalogue range, not calculated/verified performance or sizing.
 catalogueReferenceFlowM3h:[0,3380] as const,catalogueFlowIsPerformanceCertification:false,
 fieldMachining:'not-modeled',filter:'not-in-body-reference',damper:'not-in-body-reference',duct:'not-in-body-reference',
 supplyGrille:'not-in-body-reference',optionalUpperApron:'not-in-body-reference',
 // Historical catalogue price, not active pricing or order quotation.
 historicalReferencePrice:{jpyTaxExcluded:138000,source:'https://www.sankikogyo.co.jp/images/pdf/2025_sankisougoukatarogu.pdf#page=84',scope:'2025.07 三喜 catalogue reference; quotation/installation/accessories/machining unverified'},
 demandFulfilled:false,approval:'unverified',application:'commercial-kitchen-exhaust-body-reference-only',
 // Side lower shape based on model and catalogue sketch, NOT a production drawing.
 sideModelProfileMm:[[0,550],[0,850],[700,850],[700,0],[400,0]] as const,
 sideModelProfileStatus:'diagram-informed-estimate' as const,
} as const);
export const SPF120_REFERENCE_NOTE='SPF-120 未加工単体・参考のみ／W1200 D700 H850（別姿勢D850 H700未生成）／SUS430 t1.0・前幕板300／排気口・別売フィルタ/ダンパ/給気部材・取付FL/固定・風量/消防/施工未確認';
export type Spf120DrawingSelection={id:string;revision:string;variant:string};
export type Spf120DrawingResult={ok:false;issue:'reference-not-exact'}|{ok:true;profile:'spf120-unregistered-unit-reference';svg:string;dxf:string;filenameStem:string;reference:typeof SPF120_REFERENCE};
export const SPF120_DRAWING_SELECTION:Spf120DrawingSelection={id:SPF120_REFERENCE.id,revision:SPF120_REFERENCE.revision,variant:SPF120_REFERENCE.variant};
type Pt=readonly[number,number];
type Shape={role:'source-envelope'|'source-front-apron'|'estimated-side-profile'|'unmachined-top-outline';view:'front'|'side'|'top';points:readonly Pt[];close:boolean};
const rect=(x:number,y:number,w:number,h:number):readonly Pt[]=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
/** Same local unit-mm geometry is used by the independent sheet and CAD,
 * never by a live Project/Fixture, or as a fabrication pattern. */
export const SPF120_REFERENCE_SHAPES:readonly Shape[]=[
 {role:'source-envelope',view:'front',points:rect(0,0,1200,850),close:true},
 {role:'source-front-apron',view:'front',points:rect(0,550,1200,300),close:true},
 {role:'source-envelope',view:'side',points:rect(0,0,700,850),close:true},
 {role:'estimated-side-profile',view:'side',points:SPF120_REFERENCE.sideModelProfileMm,close:true},
 {role:'unmachined-top-outline',view:'top',points:rect(0,0,1200,700),close:true},
];
const xml=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]!));
const num=(v:number)=>String(Object.is(v,-0)?0:v);
const svgText=(x:number,y:number,t:string,sz=3,extra='')=>'<text x="'+x+'" y="'+y+'" font-size="'+sz+'" '+extra+'>'+xml(t)+'</text>';
const svgLine=(x:number,y:number,x2:number,y2:number,extra='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'" '+extra+'/>';
const locations={front:{x:17,bottom:125},side:{x:174,bottom:125},top:{x:17,bottom:228}} as const;
function makeSvg(){
 const s=10,p=['<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" font-family="Noto Sans CJK JP, sans-serif" data-profile="spf120-unregistered-unit-reference" data-model-unit="mm" data-scale-denominator="10" data-scope="reference-only-not-construction">','<metadata>'+xml(JSON.stringify(SPF120_REFERENCE))+'</metadata>','<rect width="420" height="297" fill="#fffef9"/>',
 svgText(12,15,'SPF-120 未加工単体参考図',5,'font-weight="bold"'),svgText(408,15,'A3 1:10 / mm',3.6,'text-anchor="end" font-weight="bold"'),
 svgText(12,23,'設置未確定・施工/防火/風量/固定未認証。通常平面・設備数量とは別。',3.4,'fill="#933d29" font-weight="bold"'),
 svgText(17,36,'正面（参考外形）',3.2),svgText(174,36,'側面（推定輪郭）',3.2),svgText(17,153,'平面（未加工上板）',3.2)];
 for(const shape of SPF120_REFERENCE_SHAPES){
  const o=locations[shape.view],points=shape.points.map(([x,y])=>num(o.x+x/s)+','+num(o.bottom-y/s)).join(' ');
  const style=shape.role==='estimated-side-profile'?'stroke="#a45b27" stroke-dasharray="2 1" stroke-width=".35"':shape.role==='source-envelope'?'stroke="#6f8580" stroke-dasharray="2 1" stroke-width=".3"':'stroke="#344f45" stroke-width=".35"';
  p.push('<polygon data-view="'+shape.view+'" data-role="'+shape.role+'" points="'+points+'" fill="none" '+style+'/>');
 }
 // Dimensions are source overall dimensions only, never fixing or machining.
 p.push(svgLine(17,131,137,131,'stroke="#47665c" stroke-width=".3"'),svgLine(17,127,17,134,'stroke="#47665c"'),svgLine(137,127,137,134,'stroke="#47665c"'),svgText(77,136,'W 1200',3,'text-anchor="middle"'),
 svgLine(174,131,244,131,'stroke="#47665c" stroke-width=".3"'),svgLine(174,127,174,134,'stroke="#47665c"'),svgLine(244,127,244,134,'stroke="#47665c"'),svgText(209,136,'D 700',3,'text-anchor="middle"'),
 svgLine(146,40,146,125,'stroke="#47665c" stroke-width=".3"'),svgLine(143,40,150,40,'stroke="#47665c"'),svgLine(143,125,150,125,'stroke="#47665c"'),svgText(149,82,'H 850',3),
 svgText(77,76,'前幕板 H300',2.9,'text-anchor="middle"'),svgText(77,189,'上板未加工・ダクト穴なし',3.2,'text-anchor="middle"'),
 '<rect x="264" y="31" width="145" height="198" rx="2" fill="#f5f7f5" stroke="#75918a" stroke-width=".35"/>',
 svgText(271,40,'原寸候補・未登録',3.8,'font-weight="bold"'),svgText(271,47,'サンタ株式会社 / SPF-120',3.2),svgText(271,54,'公称 W1200 × D700 × H850',3.2),svgText(271,61,'別 D850 × H700 姿勢は未生成',3.0),
 svgText(271,68,'SUS430 t1.0 / 2B・前幕板#400',3),svgText(271,75,'前幕板 H300・後部下300（資料）',3),
 svgText(271,85,'実線: 資料寸法 / 破線: 参考外形',3),svgText(271,92,'橙破線: カタログ図から推定した側面',3),
 svgText(271,103,'屋根未加工・接続口、別売部材なし',3),svgText(271,110,'温度・荷重・気流・捕集性能未検証',3),
 svgText(271,117,'設置FL、取付方式、固定・加工未確認',3),svgText(271,124,'消防/建築/衛生・施工承認なし',3),
 svgText(271,135,'出典：メーカー サンタフード カタログ',3,'font-weight="bold"'),svgText(271,142,'PDF p2（部品）・p3（姿勢寸法）',3),svgText(271,149,'PDF p4（別売/未加工・前幕板図）',3),
 svgText(271,160,'BL-026 厨房排気・給気要求は未充足',3.2,'fill="#933d29" font-weight="bold"'),svgText(271,167,'一般GV-FR吸込口との互換性なし',3),
 svgText(271,178,'履歴カタログ価格 138,000円 税別参考',3),svgText(271,185,'見積、施工、加工、別売品等は別',3),
 svgText(271,196,'原寸GLB候補 raw検証済 / 実機未認証',3),svgText(271,203,'CPU画像参考、最終視覚品質HOLD',3),
 '<line x1="12" y1="244" x2="408" y2="244" stroke="#a6b5ae"/>',svgText(12,252,'本図は部品製造・取付施工・法令適合・排気量計算に使用しない。',3.5,'font-weight="bold"'),svgText(12,260,'参照単体の局所寸法表示のみ。床上位置、壁/天井支持、給排気経路は未確定。',3.2),svgText(12,268,'Source: https://no1-santa.com/pdf/santa-hood.pdf',3),svgText(12,275,'Revision: 0.1.0 / Model source only / BL-026 unmet',3),'</svg>');
 return p.join('\n');
}
const dxfLayer=(r:Shape['role'])=>r==='estimated-side-profile'?'SPF_ESTIMATE':r==='source-envelope'?'SPF_ENVELOPE':'SPF_SOURCE';
function makeDxf(){
 const out:string[]=[];const push=(...v:(string|number)[])=>out.push(...v.map(String));
 const layers=[['0',7,'CONTINUOUS'],['SPF_ENVELOPE',8,'DASHED'],['SPF_SOURCE',7,'CONTINUOUS'],['SPF_ESTIMATE',2,'DASHED'],['SPF_NOTES',7,'CONTINUOUS']] as const;
 push(0,'SECTION',2,'HEADER',9,'$ACADVER',1,'AC1009',9,'$INSUNITS',70,4,0,'ENDSEC',0,'SECTION',2,'TABLES',0,'TABLE',2,'LTYPE',70,2,0,'LTYPE',2,'CONTINUOUS',70,0,3,'Solid',72,65,73,0,40,0,0,'LTYPE',2,'DASHED',70,0,3,'Reference only',72,65,73,2,40,30,49,20,49,-10,0,'ENDTAB',0,'TABLE',2,'APPID',70,1,0,'APPID',2,'FLOORPLAN_SPF',70,0,0,'ENDTAB',0,'TABLE',2,'LAYER',70,layers.length);
 layers.forEach(([n,c,l])=>push(0,'LAYER',2,n,70,0,62,c,6,l));push(0,'ENDTAB',0,'ENDSEC',0,'SECTION',2,'ENTITIES');
 const base=['PROFILE=SPF120_UNREGISTERED_UNIT_REFERENCE','MODEL_UNIT=MM','MODEL_SCALE=1:1','STATUS=UNREGISTERED_REFERENCE','SCOPE=NOT_FOR_CONSTRUCTION','ASSET_ID='+SPF120_REFERENCE.id,'REVISION='+SPF120_REFERENCE.revision,'SOURCE_CATALOG='+SPF120_REFERENCE.sourceCatalog,'NOMINAL_W_MM=1200','NOMINAL_D_MM=700','NOMINAL_H_MM=850','MOUNT_FL=UNKNOWN','ROOF=UNMACHINED','DEMAND_FULFILLED=FALSE'];
 const xd=(extra:string[])=>{push(1001,'FLOORPLAN_SPF');for(const v of [...base,...extra])push(1000,v);};
 const origins={front:[0,0],side:[1600,0],top:[0,-1000]} as const;
 SPF120_REFERENCE_SHAPES.forEach(shape=>{const [x,y]=origins[shape.view];shape.points.forEach((a,i)=>{const b=shape.points[(i+1)%shape.points.length]!;push(0,'LINE',8,dxfLayer(shape.role),10,x+a[0],20,y+a[1],30,0,11,x+b[0],21,y+b[1],31,0);xd(['VIEW='+shape.view,'ROLE='+shape.role,'SEGMENT='+String(i+1)]);});});
 ['SPF-120 BODY ONLY / UNREGISTERED','W1200 D700 H850 mm / D850 H700 variant not modeled','SUS430 t1.0 / FRONT APRON H300 / REAR LOWER 300 SOURCE','SIDE PROFILE ESTIMATED / UNMACHINED ROOF','NO DUCT, FILTER, DAMPER, SUPPLY GRILLE OR MOUNT ADMITTED','FL UNKNOWN / AIRFLOW, FIRE, INSTALLATION UNVERIFIED','BL-026 DEMAND NOT FULFILLED / CONCEPT ONLY'].forEach((v,i)=>{push(0,'TEXT',8,'SPF_NOTES',10,2700,20,800-i*80,30,0,40,40,1,v,50,0);xd(['ROLE=NOTE','INDEX='+String(i+1)]);});
 push(0,'ENDSEC',0,'EOF');return out.join('\r\n')+'\r\n';
}
/** Explicit candidate selection only. A matching dimension, alternate orientation,
 * general return-intake GV-FR, or edited user SKU never grants admission. */
export function buildSpf120ReferenceDrawing(selection:Spf120DrawingSelection):Spf120DrawingResult{
 if(!selection||selection.id!==SPF120_REFERENCE.id||selection.revision!==SPF120_REFERENCE.revision||selection.variant!==SPF120_REFERENCE.variant)return {ok:false,issue:'reference-not-exact'};
 return {ok:true,profile:'spf120-unregistered-unit-reference',svg:makeSvg(),dxf:makeDxf(),filenameStem:SPF120_REFERENCE.id+'_concept-unregistered',reference:SPF120_REFERENCE};
}
