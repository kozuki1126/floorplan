import type { FloorplanDocument } from '../types';
import { verifiedNativeManifestForPreset } from './verifiedImportRegistry';

/** A separate equipment-envelope concept drawing, not a fabrication drawing or
 * a JIS conformity claim. Nothing here changes placement, supports or GLB bytes. */
const PAPER_W=420,PAPER_H=297;
const DENOMINATORS=[1,2,5,10,20,50,100,200,500,1000,2000,5000] as const;
const PROFILE='a3-equipment-orthographic-preview';
const BS2_PRESET='maruzen-bs2-126n';
const BS2_REVISION='0.1.1';
const BS2_SHA='53d8110509d3d920663c99c653059435e277d8bb334e8db836542bd4794a1c4a';
const BS2_SOURCE='https://www.maruzen-kitchen.co.jp/pdf/syouninzu/BS2-126N.pdf';
const esc=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
const n=(x:number)=>String(Number(x.toFixed(6)));
const mm=(x:number)=>Number((x*1000).toFixed(6));
const short=(s:string,len:number)=>Array.from(s).length<=len?s:Array.from(s).slice(0,len-1).join('')+'…';
interface Dims { width:number;depth:number;height:number; }
interface View { name:'front'|'top'|'right'; x:number;y:number;w:number;h:number; }
function rect(role:string,x:number,y:number,w:number,h:number,extra=''){
  return `<rect data-role="${role}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${extra}/>`;
}
function line(role:string,x1:number,y1:number,x2:number,y2:number,extra=''){
  return `<line data-role="${role}" x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}"${extra}/>`;
}
function text(x:number,y:number,value:string,extra=''){
  return `<text x="${n(x)}" y="${n(y)}"${extra}>${esc(value)}</text>`;
}

/** Independent paper-size mm layout. Largest candidate scale that fits both rows
 * and columns with explicit dimension/caption lanes. Dimensions refer to the
 * registered local envelope, never the rotated floorplan footprint. */
export function resolveEquipmentDrawingScale(d:Dims):number{
  if(![d.width,d.depth,d.height].every(v=>Number.isFinite(v)&&v>0))throw new Error('登録W/D/H寸法を確認してください');
  const result=DENOMINATORS.find(den=>(d.width+d.depth)/den<=300&&(d.depth+d.height)/den<=142);
  if(!result)throw new Error('A3の候補尺度に収まりません');
  return result;
}

function dimensionHorizontal(axis:'width'|'depth',view:View,value:number){
  const x1=view.x,x2=view.x+view.w,y=view.y+view.h+10;
  return `<g data-role="equipment-dimension" data-axis="${axis}" data-value-mm="${n(value)}" stroke="#222" stroke-width=".25" fill="none">${line('equipment-dimension-line',x1,y,x2,y)}${line('equipment-dimension-witness',x1,view.y+view.h+1,x1,y+2)}${line('equipment-dimension-witness',x2,view.y+view.h+1,x2,y+2)}${line('equipment-dimension-tick',x1-1,y+1,x1+1,y-1)}${line('equipment-dimension-tick',x2-1,y+1,x2+1,y-1)}${text((x1+x2)/2,y+5,`${axis==='width'?'W':'D'} ${n(value)}`, ' data-role="equipment-dimension-label" text-anchor="middle" font-size="3.6" stroke="none" fill="#222"')}</g>`;
}
function dimensionVertical(view:View,value:number){
  const y1=view.y,y2=view.y+view.h,x=view.x-12,cy=(y1+y2)/2;
  return `<g data-role="equipment-dimension" data-axis="height" data-value-mm="${n(value)}" stroke="#222" stroke-width=".25" fill="none">${line('equipment-dimension-line',x,y1,x,y2)}${line('equipment-dimension-witness',x-2,y1,view.x-1,y1)}${line('equipment-dimension-witness',x-2,y2,view.x-1,y2)}${line('equipment-dimension-tick',x-1,y1+1,x+1,y1-1)}${line('equipment-dimension-tick',x-1,y2+1,x+1,y2-1)}${text(x-4,cy,`H ${n(value)}`,` data-role="equipment-dimension-label" text-anchor="middle" font-size="3.6" stroke="none" fill="#222" transform="rotate(-90 ${n(x-4)} ${n(cy)})"`)}</g>`;
}

/** Verified original v0.1.1 drawing reference, independently measured from the
 * registered near GLB. These simplified features do not represent hidden-line,
 * installation, plumbing, or manufacturer-certified part geometry. */
function bs2Reference(view:View,den:number):string{
  const X=(v:number)=>view.x+v/den,Y=(v:number)=>view.y+v/den;
  const featureRect=(role:string,x:number,y:number,w:number,h:number,extra='')=>rect(role,X(x),Y(y),w/den,h/den,extra);
  let features:string[]=[];
  if(view.name==='top'){
    // Model source uses glTF +Y up / +Z operator front. Upper view front is
    // the lower edge of this sheet layout. Model mouth centers ±287.5mm.
    for(const [i,c] of [312.5,887.5].entries())features.push(featureRect('equipment-reference-bowl',c-272.5,70,545,460,` data-bowl-index="${i+1}" data-reference-width-mm="545" data-reference-depth-mm="460" rx="${n(5/den)}"`));
  }else{
    const across=view.name==='front'?1200:600;
    // Source v0.1.1 static fascia y716→800, lower shelf y200 reference;
    // legs have nominal 38 mm diameter, model center offsets ±550/±242.5.
    features.push(featureRect('equipment-reference-fascia',0,0,across,84));
    const centers=view.name==='front'?[50,1150]:[57.5,542.5];
    for(const c of centers)features.push(featureRect('equipment-reference-leg',c-19,40,38,736));
    features.push(featureRect('equipment-reference-shelf',view.name==='front'?56:61,600,view.name==='front'?1088:478,10));
  }
  return `<g data-role="equipment-reference-lines" data-reference-source="independent-bs2-near-v0.1.1" fill="none" stroke="#64727b" stroke-width=".25" stroke-dasharray="1.5 1" stroke-linejoin="round">${features.join('')}</g>`;
}

export function buildEquipmentDrawingSvg(doc:FloorplanDocument,fixtureId:string):string{
  const matches=doc.fixtures.filter(f=>f.id===fixtureId);
  if(matches.length!==1)throw new Error('対象機器を一意に特定できません');
  const f=matches[0]!,level=doc.levels.find(l=>l.id===f.levelId);
  if(!level)throw new Error('対象機器の登録階がありません');
  if(![f.width,f.depth,f.height].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>0)||f.height===undefined)throw new Error('登録W/D/H寸法を確認してください');
  const d={width:mm(f.width),depth:mm(f.depth),height:mm(f.height)};
  const den=resolveEquipmentDrawingScale(d);
  const manifest=f.assetPresetId===BS2_PRESET?verifiedNativeManifestForPreset(BS2_PRESET,'near',BS2_REVISION):null;
  const knownNominal=manifest?.sha256===BS2_SHA?manifest.dimensionsMm:null;
  const matched=!!knownNominal&&(['width','depth','height'] as const).every(k=>Math.abs(d[k]-knownNominal[k])<=.00001);
  // Custom assigned geometry is not the authenticated built-in reference.
  const customAssigned=!!doc.fixtureTypes.find(t=>t.id===f.fixtureTypeId)?.assetModelId;
  const reference=matched&&!customAssigned&&f.shapeKey==='sink-double-no-backguard'&&(f.placementMode===undefined||f.placementMode==='floor');
  const status=knownNominal?(matched?(!reference?'custom-geometry-envelope-only':'nominal-match'):'nominal-mismatch'):'registered-envelope-only';
  const W=d.width/den,D=d.depth/den,H=d.height/den;
  const top:View={name:'top',x:42,y:50,w:W,h:D};
  const front:View={name:'front',x:42,y:50+D+33,w:W,h:H};
  const right:View={name:'right',x:42+W+52,y:front.y,w:D,h:H};
  const dimsTxt=`登録 W${n(d.width)} × D${n(d.depth)} × H${n(d.height)} mm`;
  const nominalTxt=knownNominal?`公称 W${knownNominal.width} × D${knownNominal.depth} × H${knownNominal.height} mm`:'公称寸法: 未確認';
  const statusTxt=status==='nominal-mismatch'?'公称不一致・要確認 / 参考線なし':status==='custom-geometry-envelope-only'?'登録寸法一致 / カスタム形状・参考線なし':reference?'登録寸法と公称一致 / 独自モデル参考線':'登録包絡のみ / 外観参考未生成';
  const stableIdentity=`floorplan:${doc.project.id}:level:${f.levelId}:fixture:${f.id}:profile:${PROFILE}`;
  const metadata={drawingProfile:PROFILE,conformityClaim:'not-certified',stableIdentity,projectId:doc.project.id,levelId:f.levelId,fixtureId:f.id,revision:doc.updatedAt,registeredDimensionsMm:d,manufacturerNominalDimensionsMm:knownNominal,nominalSourceUrl:knownNominal?BS2_SOURCE:null,status,scaleDenominator:den,projection:'orthographic-front-top-right-layout',frontDirection:'local front (not floorplan orientation)',reference:reference?{presetId:BS2_PRESET,revision:BS2_REVISION,nearSha256:BS2_SHA,sourceUrl:BS2_SOURCE,kind:'simplified independently verified model reference lines, not hidden lines',bowlOpeningMm:[545,460],bowlCenterXFromEnvelopeLeftMm:[312.5,887.5],bowlDepthMm:250}:null,name:f.name,manufacturer:f.manufacturer??null,model:f.model??null};
  const viewTitles={top:'上面（正面側＝下）',front:'正面',right:'右側面（正面側＝左）'};
  const views=[top,front,right].map(v=>`<g data-role="equipment-view" data-view="${v.name}" data-envelope-width-mm="${n(v.w*den)}" data-envelope-height-mm="${n(v.h*den)}">${text(Math.min(v.x,350),v.y-5,viewTitles[v.name],' data-role="equipment-view-title" font-size="4" font-weight="bold"')}${reference?bs2Reference(v,den):''}${rect('equipment-registered-envelope',v.x,v.y,v.w,v.h,' fill="none" stroke="#222" stroke-width=".45"')}</g>`).join('');
  const barMm=den*20,barX=366,barY=23;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PAPER_W}mm" height="${PAPER_H}mm" viewBox="0 0 ${PAPER_W} ${PAPER_H}" font-family="sans-serif" data-drawing-profile="${PROFILE}" data-fixture-id="${esc(f.id)}" data-level-id="${esc(f.levelId)}" data-scale-denominator="${den}" data-conformity="not-certified" data-reference-status="${status}"><title>${esc(f.name)} 単体機器外形図（試作）</title><metadata>${esc(JSON.stringify(metadata))}</metadata><rect width="420" height="297" fill="#fff"/>${rect('equipment-paper-border',10,10,400,277,' fill="none" stroke="#222" stroke-width=".35"')}${text(20,19,'単体機器外形図（試作）',' font-size="6" font-weight="bold"')}${text(20,27,`機器 ${short([f.manufacturer,f.model].filter(Boolean).join(' ')||f.name,42)} / ID ${short(f.id,30)}`,' font-size="3.8"')}${text(20,34,`${dimsTxt}　|　${nominalTxt}`,' font-size="3.6"')}${text(210,41,statusTxt,` data-role="equipment-status" font-size="3.6" fill="${status==='nominal-mismatch'?'#8a4a00':'#475762'}"`)}<g data-role="equipment-scale-bar" data-length-mm="${barMm}">${text(barX,20,`1:${den} / A3 100%`,' font-size="3.2"')}${rect('equipment-scale-segment',barX,barY,10,2,' fill="#222" stroke="#222" stroke-width=".2"')}${rect('equipment-scale-segment',barX+10,barY,10,2,' fill="#fff" stroke="#222" stroke-width=".2"')}${text(barX,29,'0',' font-size="3.2"')}${text(barX+20,29,`${barMm}mm`,' text-anchor="end" font-size="3.2"')}</g>${views}${dimensionHorizontal('width',front,d.width)}${dimensionVertical(front,d.height)}${dimensionHorizontal('depth',right,d.depth)}<g data-role="equipment-legend">${line('equipment-envelope-legend',20,245,34,245,' stroke="#222" stroke-width=".45"')}${text(38,246,'実線：登録包絡（現物輪郭・加工図ではない）',' font-size="3.4"')}${line('equipment-reference-legend',180,245,194,245,' stroke="#64727b" stroke-width=".25" stroke-dasharray="1.5 1"')}${text(198,246,'破線：独自モデル外観参考（隠れ線ではない）',' font-size="3.4"')}</g>${reference?text(20,254,'BS2参考: 2槽口 各545×460mm、槽深250mm / 公称出典: 2018.8承認図 No07276（配管・加工・施工寸法なし）',' font-size="3.2"'):text(20,254,'部品寸法・材質・公差・接続・外観は未確認。建築内取付位置・FLは平面図／什器台帳参照。',' font-size="3.2"')}${text(20,262,`対象階 ${short(level.name,20)} / 取付座標・回転は別図 / 単位 mm / ${den===1?'実寸尺度':'縮尺 '+den+'分の1'}`,' font-size="3.4"')}${rect('equipment-title-block',10,269,400,18,' fill="none" stroke="#222" stroke-width=".35"')}${text(20,277,'機器単体の概念正投影・JIS B 0001 / Z 8315-2 参照候補・規格適合未認証',' font-size="3.2"')}${text(20,283,'加工・施工・申請用途不可。図示参考線は製造元承認図ではない。完全識別情報はSVG metadata。',' font-size="3.2"')}${text(400,277,`1:${den} / mm`,' text-anchor="end" font-size="3.2"')}</svg>`;
}
