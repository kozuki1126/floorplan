import {nkb120DrawingReference,nkb120ReferenceNote} from './nkb120DrawingReference';
import {vtb20DrawingReference,vtb20ReferenceNote} from './vtb20DrawingReference';
import { fixtureAuthoredMm } from './fixtureAuthoredDimensions';
import { DRAFT_JP_STATIC_LABELS } from './floorplanDraftJpFont';
import type { FloorplanDocument } from '../types';
import { fixtureKindLabel } from '../data/fixtures';
import { fixtureDrawingMount } from './fixtureDrawingMount';
import {cimbaliM26DrawingReference,CIMBALI_M26_CLOSED_NOTE,CIMBALI_M26_REVIEW_NOTE,cimbaliM26TopNote} from './cimbaliM26DrawingReference';
import {ssc05msdDrawingReference,SSC05MSD_CLOSED_NOTE,SSC05MSD_REVIEW_NOTE,ssc05msdTopNote} from './ssc05msdDrawingReference';
import {agvDrawingReference,AGV_CLOSED_NOTE,AGV_REVIEW_NOTE} from './agvDrawingReference';
import {kzDoubleDrawingReference,KZ_DOUBLE_NOTE,KZ_DOUBLE_REVIEW} from './kzDoubleDrawingReference';
import {zapA25706DrawingReference,ZAP_A25706_CLOSED_NOTE,ZAP_A25706_REVIEW_NOTE} from './zapA25706DrawingReference';
import {epdDrawingReference,EPD_CLOSED_NOTE,EPD_REVIEW_NOTE} from './epdDrawingReference';
import {okamura6hDrawingReference,OKAMURA6H_CLOSED_NOTE,OKAMURA6H_REVIEW_NOTE} from './okamura6hDrawingReference';
import {mih02cDrawingReference,MIH02C_NOTE,MIH02C_REVIEW_NOTE,mih02cTopNote} from './mih02cDrawingReference';
import {yh650DrawingReference,YH650_NOTE,YH650_REVIEW_NOTE} from './yh650DrawingReference';
import {jtsb116lhDrawingReference,JTSB116LH_NOTE,JTSB116LH_REVIEW_NOTE} from './jtsb116lhDrawingReference';
import {gk2509s3DrawingReference,GK2509S3_NOTE,GK2509S3_REVIEW_NOTE} from './gk2509s3DrawingReference';
import {cl513DrawingReference,CL513_CLOSED_NOTE,CL513_REVIEW_NOTE} from './cl513DrawingReference';
import {mod2DrawingReference,MOD2_CLOSED_NOTE,MOD2_REVIEW_NOTE,mod2TopNote} from './mod2DrawingReference';
import {bkw62kDrawingReference,BKW62K_OPEN_NOTE,BKW62K_REVIEW_NOTE} from './bkw62kDrawingReference';
import {basketStandDrawingReference,BASKET_STAND_CLOSED_NOTE,BASKET_STAND_REVIEW_NOTE} from './basketStandDrawingReference';
import {jcmc310DrawingReference,JCMC310_CLOSED_NOTE,JCMC310_REVIEW_NOTE} from './jcmc310DrawingReference';
import {wireWagonDrawingReference,WIRE_WAGON_CLOSED_NOTE,WIRE_WAGON_REVIEW_NOTE} from './wireWagonDrawingReference';
import {kallaxDrawingReference,KALLAX_CLOSED_NOTE,KALLAX_REVIEW_NOTE} from './kallaxDrawingReference';
import {h80DrawingReference,H80_CLOSED_NOTE,H80_REVIEW_NOTE} from './h80DrawingReference';
import {ft90DrawingReference,FT90_CLOSED_NOTE,FT90_REVIEW_NOTE} from './ft90DrawingReference';
import {bw126DrawingReference,BW126_CLOSED_NOTE,BW126_REVIEW_NOTE} from './bw126DrawingReference';
import {tre3sDrawingReference,TRE3S_CLOSED_NOTE,TRE3S_REVIEW_NOTE} from './tre3sDrawingReference';
import {vedboDrawingReference,VEDBO_CLOSED_NOTE,VEDBO_REVIEW_NOTE} from './vedboDrawingReference';
import {fosDrawingReference,FOS_CLOSED_NOTE,FOS_REVIEW_NOTE} from './fosDrawingReference';
import {frbcDrawingReference,FRBC_CLOSED_NOTE,FRBC_REVIEW_NOTE} from './frbcDrawingReference';
import {bsm126rDrawingReference,BSM126R_CLOSED_NOTE,BSM126R_REVIEW_NOTE} from './bsm126rDrawingReference';
import {ssu1DrawingReference,SSU1_CLOSED_NOTE,SSU1_REVIEW_NOTE,ssu1TopNote} from './ssu1DrawingReference';
import {daikinDrawingReference,DAIKIN_CLOSED_NOTE,DAIKIN_REVIEW_NOTE} from './daikinDrawingReference';
import {mehxDrawingReference,MEHX_CLOSED_WARNING,MEHX_REVIEW_WARNING} from './mehxDrawingReference';
import { billyDrawingReference } from './billyDrawingReference';
import { qt30hDrawingReference } from './qt30hDrawingReference';
import { mgtxDrawingReference } from './mgtxDrawingReference';
import { sarOpenGlassDrawingReference } from './sarOpenGlassDrawingReference';
import { rftDeckDrawingReference } from './rftDeckDrawingReference';
import { fixtureCeilingDrawingReference } from './fixtureCeilingDrawingReference';
export interface EquipmentEntry { fixtureId:string; lines:string[]; mountNeedsReview?:boolean; }
export interface EquipmentLine { fixtureId:string; text:string; bold:boolean; }
const mm=(value:number|undefined)=>value!==undefined&&Number.isFinite(value)?String(fixtureAuthoredMm(value)):'未設定';
const num=(value:number,precision=3)=>Number.isFinite(value)?String(Number(value.toFixed(precision))):'未設定';
export function equipmentScheduleEntries(doc:FloorplanDocument):EquipmentEntry[]{
  return doc.fixtures.map((f,index)=>{
    const level=doc.levels.find(l=>l.id===f.levelId);
    const mount=fixtureDrawingMount(f,doc.fixtures,doc.walls,doc.ceilings,level?.height??doc.project.ceilingHeight,doc.openings);
    const phase=f.phase==='demolish'?'撤去':f.phase==='existing'?'既存':'新設';
    // Match the same direct-ceiling native gate and preserve old panel output.
    // Suspect XFX identity or wrong authored mode cannot earn a numeric FL.
    const ceiling=fixtureCeilingDrawingReference(f,level?.height??NaN,doc.ceilings);
    const light=ceiling?.light??false;
    const ceilingReview=!!ceiling&&!ceiling.valid;
    const label=light?'天井直付':ceiling?.byfp?'天井露出パネル':'天井設置';
    const ceilingText=ceilingReview?`${label}: 要確認 / FL下端要確認`:ceiling?.baseMm!==null&&ceiling?.baseMm!==undefined
      ?`${label} / FL+${ceiling.baseMm}mm（参考下端）`:'天井設置';
    const byfpText=ceiling?.byfp?ceilingText+(ceiling.topMm!==null?' / FL上端'+ceiling.topMm+'mm':'')+' / 露出8mm資料・隠蔽未モデル':null;
    const deck=rftDeckDrawingReference(f);
    const sar=sarOpenGlassDrawingReference(f);
    const mgtx=mgtxDrawingReference(f);
    const qt30h=qt30hDrawingReference(f);
    const billy=billyDrawingReference(f);
    const mehx=mehxDrawingReference(f);
    const daikin=daikinDrawingReference(f);
    const ssu1=ssu1DrawingReference(f,mount);
    const bsm126r=bsm126rDrawingReference(f);
    const frbc=frbcDrawingReference(f);
    const fos=fosDrawingReference(f);
    const vedbo=vedboDrawingReference(f);
    const tre3s=tre3sDrawingReference(f);
    const bw126=bw126DrawingReference(f);
    const ft90=ft90DrawingReference(f);
    const h80=h80DrawingReference(f);
    const okamura6h=okamura6hDrawingReference(f);
    const epd=epdDrawingReference(f);
    const kz=kzDoubleDrawingReference(f);
    const zapA25706=zapA25706DrawingReference(f);
    const agv=agvDrawingReference(f);
    const ssc=ssc05msdDrawingReference(f,doc.fixtures,mount);
    const cimbali=cimbaliM26DrawingReference(f,doc.fixtures,mount);
    const kallax=kallaxDrawingReference(f);
    const wagon=wireWagonDrawingReference(f);
    const jcmc=jcmc310DrawingReference(f);
    const basketStand=basketStandDrawingReference(f);
    const bkw=bkw62kDrawingReference(f);
    const mod2=mod2DrawingReference(f,doc.fixtures,mount);
    const cl513=cl513DrawingReference(f);
    const gk=gk2509s3DrawingReference(f);
    const mih=mih02cDrawingReference(f,doc.fixtures,mount);
    const jt=jtsb116lhDrawingReference(f);
    const yh=yh650DrawingReference(f);
    const nkb=nkb120DrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
    const vt=vtb20DrawingReference(f,doc.fixtureTypes,doc.levels.map(l=>l.id),doc.assets);
    const placement=byfpText??(nkb?(nkb.valid?'床置き / ':'')+nkb120ReferenceNote(nkb):vt?(vt.valid?'床置き / ':'')+vtb20ReferenceNote(vt):yh?[mount.mode==='wall'?mount.wallText:'設置方式要確認',yh.valid&&mount.validWallHost?YH650_NOTE:YH650_REVIEW_NOTE].filter(Boolean).join(' / '):jt?[mount.mode==='wall'?mount.wallText:'設置方式要確認',jt.valid&&mount.validWallHost?JTSB116LH_NOTE:JTSB116LH_REVIEW_NOTE].filter(Boolean).join(' / '):mih?(mount.mode==='surface'?[mount.surfaceText,mih.valid?MIH02C_NOTE:MIH02C_REVIEW_NOTE].join(' / ')+mih02cTopNote(mih.topMm):MIH02C_REVIEW_NOTE):gk?[mount.mode==='wall'?mount.wallText:'設置方式要確認',gk.valid&&mount.validWallHost?GK2509S3_NOTE:GK2509S3_REVIEW_NOTE].filter(Boolean).join(' / '):cl513?(cl513.valid?'床置き / '+CL513_CLOSED_NOTE:CL513_REVIEW_NOTE):mod2?(mount.mode==='surface'?[mount.surfaceText,mod2.valid?MOD2_CLOSED_NOTE:MOD2_REVIEW_NOTE].join(' / ')+mod2TopNote(mod2.topMm):MOD2_REVIEW_NOTE):bkw?[mount.mode==='wall'?mount.wallText:'設置方式要確認',bkw.valid&&mount.validWallHost?BKW62K_OPEN_NOTE:BKW62K_REVIEW_NOTE].join(' / '):basketStand?(basketStand.valid?'床置き / '+BASKET_STAND_CLOSED_NOTE:BASKET_STAND_REVIEW_NOTE):jcmc?(jcmc.valid?'床置き / '+JCMC310_CLOSED_NOTE:JCMC310_REVIEW_NOTE):wagon?(wagon.valid?'床置き / '+WIRE_WAGON_CLOSED_NOTE:WIRE_WAGON_REVIEW_NOTE):kallax?[mount.mode==='floor'?'床置き':'設置方式要確認',kallax.valid?KALLAX_CLOSED_NOTE:KALLAX_REVIEW_NOTE].join(' / '):cimbali?(mount.mode==='surface'?[mount.surfaceText,cimbali.valid?CIMBALI_M26_CLOSED_NOTE:CIMBALI_M26_REVIEW_NOTE].join(' / ')+cimbaliM26TopNote(cimbali.topMm):CIMBALI_M26_REVIEW_NOTE):ssc?(mount.mode==='surface'?[mount.surfaceText,ssc.valid?SSC05MSD_CLOSED_NOTE:SSC05MSD_REVIEW_NOTE].join(' / ')+ssc05msdTopNote(ssc.topMm):SSC05MSD_REVIEW_NOTE):agv?(agv.valid?'床置き / '+AGV_CLOSED_NOTE:AGV_REVIEW_NOTE):kz?(kz.valid?'床置き / '+KZ_DOUBLE_NOTE:KZ_DOUBLE_REVIEW):zapA25706?(zapA25706.valid?'床置き / '+ZAP_A25706_CLOSED_NOTE:ZAP_A25706_REVIEW_NOTE):epd?(epd.valid?'床置き / '+EPD_CLOSED_NOTE:EPD_REVIEW_NOTE):okamura6h?(okamura6h.valid?'床置き / '+OKAMURA6H_CLOSED_NOTE:OKAMURA6H_REVIEW_NOTE):h80?[mount.mode==='floor'?'床置き':'設置方式要確認',h80.valid?H80_CLOSED_NOTE:H80_REVIEW_NOTE].join(' / '):ft90?(ft90.valid?'床置き / '+FT90_CLOSED_NOTE:FT90_REVIEW_NOTE):bw126?(bw126.valid?'床置き / '+BW126_CLOSED_NOTE:BW126_REVIEW_NOTE):tre3s?(tre3s.valid?'床置き / '+TRE3S_CLOSED_NOTE:TRE3S_REVIEW_NOTE):vedbo?(vedbo.valid?'床置き / '+VEDBO_CLOSED_NOTE:VEDBO_REVIEW_NOTE):fos?(fos.valid?'床置き / '+FOS_CLOSED_NOTE:FOS_REVIEW_NOTE):frbc?(frbc.valid?'床置き / '+FRBC_CLOSED_NOTE:FRBC_REVIEW_NOTE):bsm126r?(bsm126r.valid?'床置き / '+BSM126R_CLOSED_NOTE:BSM126R_REVIEW_NOTE):ssu1?(mount.mode==='surface'?[mount.surfaceText,ssu1.valid?SSU1_CLOSED_NOTE:SSU1_REVIEW_NOTE].join(' / ')+ssu1TopNote(ssu1.topMm):SSU1_REVIEW_NOTE):daikin?(mount.mode==='wall'?[mount.wallText,daikin.valid?DAIKIN_CLOSED_NOTE:DAIKIN_REVIEW_NOTE].join(' / '):DAIKIN_REVIEW_NOTE):mehx?(mehx.valid?'床置き / '+MEHX_CLOSED_WARNING:MEHX_REVIEW_WARNING):billy?`${mount.mode==='floor'?'床置き':'設置方式要確認'} / 壁固定必須（メーカー指定）・固定未確認`:qt30h?(mount.mode==='surface'?(mount.surfaceText+(qt30h.valid?' / 固定18°参考':' / 固定18°外観未照合')):'QT-30H: 設置要確認 / 固定18°外観未照合'):mgtx?(mgtx.valid?'床置き / 公称本体H800・背板200 / 前面突出・全占有未確認':'公称参考: 寸法・設置要確認 / 前面突出・全占有未確認'):sar?(sar.valid?'床置き / 上面開放・載置支持面なし（静止参考）':'開放ショーケース: 設置要確認'):deck?(deck.valid?'床置き / 天板 W1200×D450・FL+800mm（参考） / 後+13・取手26mm除外':'冷凍冷蔵台: 支持天板要確認'):light?ceilingText:mount.mode==='wall'?mount.wallText:mount.mode==='surface'?mount.surfaceText:mount.mode==='ceiling'?ceilingText:'床置き');
    // Only unresolved authored host/support/height geometry is a review flag.
    // Never infer status from user-authored names or declare installation safe.
    const mountNeedsReview=!!vt&&!vt.valid||!!yh&&(!yh.valid||!mount.validWallHost||mount.referenceBaseMm===null)||!!jt&&(!jt.valid||!mount.validWallHost||mount.referenceBaseMm===null)||!!mih&&!mih.valid||!!gk&&(!gk.valid||!mount.validWallHost||mount.referenceBaseMm===null)||(mount.mode==='wall'&&(!mount.validWallHost||mount.referenceBaseMm===null))
      ||(mount.mode==='surface'&&(mount.surfaceStatus!=='grounded'||mount.referenceBaseMm===null))||ceilingReview||!!deck&&!deck.valid||!!sar&&!sar.valid||!!mgtx||!!qt30h&&!qt30h.valid||!!billy||!!mehx&&!mehx.valid||!!daikin&&(!daikin.valid||!mount.validWallHost||mount.referenceBaseMm===null)||!!ssu1&&(!ssu1.valid||mount.mode!=='surface'||mount.surfaceStatus!=='grounded'||mount.referenceBaseMm===null)||!!bsm126r&&!bsm126r.valid||!!frbc&&!frbc.valid||!!fos&&!fos.valid||!!vedbo&&!vedbo.valid||!!tre3s&&!tre3s.valid||!!bw126&&!bw126.valid||!!ft90&&!ft90.valid||!!cl513&&!cl513.valid||!!mod2&&!mod2.valid||!!bkw||!!basketStand&&!basketStand.valid||!!jcmc&&!jcmc.valid||!!wagon&&!wagon.valid||!!kallax||!!h80||!!okamura6h&&!okamura6h.valid||!!epd&&!epd.valid||!!zapA25706&&!zapA25706.valid||!!agv&&!agv.valid||!!ssc&&!ssc.valid||!!cimbali&&!cimbali.valid;
    return {fixtureId:f.id,mountNeedsReview,lines:[
      `${index+1}. ${f.name} | ${fixtureKindLabel(f.kind)} | ${level?.name??f.levelId} | ${phase}`,
      `什器ID: ${f.id} / 階ID: ${f.levelId}`,
      `メーカー: ${f.manufacturer??'未設定'} / 型番: ${f.model??'未設定'}`,
      `${(ssc||cimbali)?'登録図面固定参考':mgtx?'登録公称参考':'登録寸法'} W${mm(f.width)} × D${agv?(agv.depthMm??'未設定'):mm(f.depth)} × H${ssu1?(ssu1.heightMm??'未設定'):mm(f.height)} mm`,
      `座標 X${num(f.x)}m Y${num(f.y)}m / 回転 ${num(f.rotation,3)}°`,
      placement+(!light&&mount.mode==='wall'&&mount.hostSide!==null?` / 側 ${mount.hostSide===1?'+1':'-1'}`:''),
    ]};
  });
}
/** Width callback is Canvas measureText in production. No truncation of names/IDs. */
export function paginateEquipmentSchedule(entries:readonly EquipmentEntry[],measure:(s:string)=>number,maxWidth=1120,capacity=33):EquipmentLine[][]{
  if(!Number.isFinite(maxWidth)||maxWidth<=0||!Number.isInteger(capacity)||capacity<1)throw new Error('Invalid schedule page geometry');
  const pages:EquipmentLine[][]=[[]];
  const wrap=(raw:string)=>{
    const value=raw.replace(/\r\n|\r|\n/g,' / ');
    const out:string[]=[];let current='';
    for(const c of value){
      if(measure(c)>maxWidth)throw new Error('Schedule character exceeds column width');
      if(current&&measure(current+c)>maxWidth){out.push(current);current='';}
      current+=c;
    }
    if(current||!out.length)out.push(current);
    return out;
  };
  for(const entry of entries){
    const lines=entry.lines.flatMap((line,i)=>wrap(line).map(text=>({fixtureId:entry.fixtureId,text,bold:i===0})));
    let page=pages.at(-1)!;
    if(page.length&&lines.length<=capacity&&page.length+lines.length>capacity){page=[];pages.push(page);}
    for(const line of lines){if(page.length===capacity){page=[];pages.push(page);}page.push(line);}
  }
  return pages;
}

export interface EquipmentTableCell { sourceIndex:number; text:string; column:'full'|'left'|'right'; bold:boolean; }
export interface EquipmentTableRow { fixtureId:string; cells:EquipmentTableCell[]; }
/** Pair independent facts in two columns, with full-width title and pose. */
export function paginateEquipmentTable(entries:readonly EquipmentEntry[],measure:(s:string)=>number,maxWidth=1120,capacity=42,gap=32):EquipmentTableRow[][]{
  const half=(maxWidth-gap)/2;
  if(!Number.isFinite(half)||half<=0||!Number.isInteger(capacity)||capacity<1)throw new Error('Invalid equipment table geometry');
  const pages:EquipmentTableRow[][]=[[]];
  for(const entry of entries){
    const wrap=(index:number,column:EquipmentTableCell['column']):EquipmentTableCell[]=>{
      const source=entry.lines[index];if(source===undefined)return [];
      const width=column==='full'?maxWidth:half;
      // Keep normal ASCII IDs, dimensions and FL elevations intact. Only split a token
      // when even an empty column cannot hold it, never omit characters.
      const value=source.replace(/\r\n|\r|\n/g,' / ');
      const chunks=value.match(/[A-Za-z0-9+._°-]+|[^A-Za-z0-9+._°-]/gu)??[];
      const lines:string[]=[];let current='';
      const append=(part:string)=>{
        if(measure(part)>width)throw new Error('Schedule character exceeds column width');
        if(current&&measure(current+part)>width){lines.push(current);current='';}
        current+=part;
      };
      for(const chunk of chunks){
        if(measure(chunk)<=width)append(chunk);
        else for(const c of chunk)append(c);
      }
      if(current||!lines.length)lines.push(current);
      return lines.map(text=>({text,sourceIndex:index,column,bold:index===0}));
    };
    const rows:EquipmentTableRow[]=[];
    const single=(index:number)=>wrap(index,'full').forEach(cell=>rows.push({fixtureId:entry.fixtureId,cells:[cell]}));
    const pair=(left:number,right:number)=>{
      const a=wrap(left,'left'),b=wrap(right,'right');
      for(let i=0;i<Math.max(a.length,b.length);i++)rows.push({fixtureId:entry.fixtureId,cells:[a[i],b[i]].filter((cell):cell is EquipmentTableCell=>cell!==undefined)});
    };
    if(entry.lines.length===6){single(0);single(1);pair(3,2);pair(4,5);}
    else entry.lines.forEach((_line,i)=>single(i));
    let page=pages.at(-1)!;
    if(page.length&&rows.length<=capacity&&page.length+rows.length>capacity){page=[];pages.push(page);}
    for(const row of rows){if(page.length===capacity){page=[];pages.push(page);}page.push(row);}
  }
  return pages;
}


// Exact spellings from existing fixture catalog records, not a claim that
// a supplied manufacturer/model combination is independently verified.
const DRAFT_JP_CATALOG_MANUFACTURERS = new Set([
  'オカムラ','サンデン','ストア・エキスプレス','タイガー魔法瓶','タニコー','ダイキン','チヨダディステム',
  'パナソニック','フジマック','ホシザキ','マルゼン','三菱電機','大和製衡','富士通ゼネラル',
  '寺岡精工','山崎産業','東芝テック',
]);
/** Only complete authored metrology, bounded ASCII IDs and known manufacturer/ASCII model facts qualify.
 * Dynamic names, Unicode IDs, wrapped fragments and unknown glyphs stay raster. */
export function equipmentNativeCellText(entry:EquipmentEntry|undefined,cell:EquipmentTableCell):string|null{
  if(!entry||cell.bold||entry.lines[cell.sourceIndex]!==cell.text)return null;
  if(cell.sourceIndex===1&&cell.column==='full'){
    const idPattern=/^什器ID: ([A-Za-z0-9][A-Za-z0-9_.:-]{0,127}) \/ 階ID: ([A-Za-z0-9][A-Za-z0-9_.:-]{0,127})$/;
    const match=cell.text.match(idPattern);
    return match?.[1]===entry.fixtureId&&Array.from(cell.text).every(c=>DRAFT_JP_STATIC_LABELS.includes(c))?cell.text:null;
  }
  if(cell.sourceIndex===2&&cell.column==='right'){
    // No transliteration or inference: a real registered ASCII model is
    // selectable only with an exact known catalog or bounded ASCII maker.
    const match=cell.text.match(/^メーカー: (.+) \/ 型番: ([A-Za-z0-9][A-Za-z0-9 ._:+()#&-]{0,79})$/);
    if(!match)return null;
    const maker=match[1]!;
    if(!DRAFT_JP_CATALOG_MANUFACTURERS.has(maker)&&!/^[A-Za-z0-9][A-Za-z0-9 ._:+()#&-]{0,63}$/.test(maker))return null;
    return Array.from(cell.text).every(c=>DRAFT_JP_STATIC_LABELS.includes(c))?cell.text:null;
  }
  if(cell.column!=='left')return null;
  const dim=/^登録寸法 W(?:-?\d+(?:\.\d+)?|未設定) × D(?:-?\d+(?:\.\d+)?|未設定) × H(?:-?\d+(?:\.\d+)?|未設定) mm$/;
  const value='(?:-?\\d+(?:\\.\\d+)?|未設定)';
  const pose=new RegExp('^座標 X'+value+'m Y'+value+'m / 回転 '+value+'°$');
  if(!(cell.sourceIndex===3&&dim.test(cell.text)||cell.sourceIndex===4&&pose.test(cell.text)))return null;
  return Array.from(cell.text).every(c=>DRAFT_JP_STATIC_LABELS.includes(c))?cell.text:null;
}
