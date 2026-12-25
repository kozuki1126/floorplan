import { jsPDF } from 'jspdf';
import type { FloorplanDocument } from '../types';
import { buildEquipmentDrawingSvg } from './fixtureDrawingSvg';
import { parseSvg,renderSvgToContext,type SvgNode } from './svgCanvasRenderer';

const PROFILE='a3-equipment-orthographic-preview';
const nativeRoles=new Set(['equipment-reference-nkb120-counter','equipment-reference-nkb120-tray','equipment-reference-nkb120-sliding-door','equipment-reference-nkb120-open-back-frame','equipment-reference-nkb120-caster','equipment-reference-vtb20-body','equipment-reference-vtb20-outlet','equipment-reference-vtb20-rear-estimate','equipment-reference-vtb20-button','equipment-reference-vtb20-display','equipment-reference-vtb20-foot','equipment-reference-vtb20-currency','equipment-reference-mpr3-cage','equipment-reference-mpr3-rod','equipment-reference-mpr3-deck','equipment-reference-mpr3-grate','equipment-reference-mpr3-closed-bar','equipment-reference-mpr3-wheel','equipment-reference-mpr3-fork','equipment-reference-mrs060-body','equipment-reference-mrs060-rear','equipment-reference-mrs060-front','equipment-reference-mrs060-door','equipment-reference-mrs060-glass','equipment-reference-mrs060-shelf','equipment-reference-mrs060-foot','equipment-reference-mrs060-cap','equipment-reference-mrs060-handle','equipment-reference-mihl10-body','equipment-reference-mihl10-plate','equipment-reference-mihl10-ring','equipment-reference-mihl10-guard','equipment-reference-mihl10-cap','equipment-reference-mihl10-foot','equipment-reference-mihl10-projection','equipment-reference-mihl10-control','equipment-reference-mbk4-top','equipment-reference-mbk4-rail','equipment-reference-mbk4-right-open-bay','equipment-reference-mbk4-left-open-bay','equipment-reference-mbk4-hidden-divider','equipment-reference-mbk4-side-closed-panel','equipment-reference-mbk4-foot','equipment-mrycl06-nominal-body','equipment-reference-mrycl06-closed-shutter','equipment-reference-mrycl06-lift','equipment-reference-mrycl06-exhaust','equipment-reference-mrycl06-bg','equipment-reference-mrycl06-side-shelf','equipment-reference-mrycl06-foot','equipment-hr120bt-nominal-body','equipment-reference-hr120bt-door','equipment-reference-hr120bt-grip','equipment-reference-hr120bt-head','equipment-reference-hr120bt-foot','equipment-reference-tre-nb-top','equipment-reference-tre-nb-panel','equipment-reference-tre-nb-hidden-panel','equipment-reference-tre-nb-leg','equipment-reference-tre-nb-rail','equipment-reference-kz-board-stage','equipment-reference-kz-board-panel','equipment-reference-kz-board-post','equipment-reference-sar350-shelf','equipment-reference-sar350-deck','equipment-reference-sar350-glass','equipment-reference-sar350-frame','equipment-reference-sar350-shade','equipment-reference-sar350-wheel','equipment-bs096-nominal-body','equipment-reference-bs096-bg','equipment-reference-bs096-bowl','equipment-reference-bs096-drain','equipment-reference-bs096-deck','equipment-reference-bs096-leg','equipment-reference-bs096-shelf','equipment-reference-smalltop-planes','equipment-reference-smalltop-storage','equipment-reference-smalltop-approx','equipment-mgf18k-nominal-body','equipment-reference-mgf18k-outline','equipment-reference-mgf18k-tank','equipment-reference-mgf18k-chimney','equipment-reference-mgf18k-approx','equipment-reference-as25c-outline','equipment-reference-as25c-bowl','equipment-reference-as25c-guard','equipment-paper-border','equipment-scale-segment','equipment-registered-envelope','equipment-reference-bowl','equipment-reference-fascia','equipment-reference-leg','equipment-reference-shelf','equipment-reference-lateral-top-glass','equipment-reference-lateral-door-track','equipment-reference-lateral-back','equipment-reference-lateral-door','equipment-reference-lateral-side-glass','equipment-reference-lateral-shelf','equipment-reference-lateral-deck','equipment-reference-lateral-leg','equipment-reference-lateral-foot','equipment-meg-nominal-body','equipment-reference-meg-plate','equipment-reference-meg-backguard','equipment-reference-meg-sideguard','equipment-reference-meg-grease','equipment-reference-meg-frontguard','equipment-reference-meg-control','equipment-reference-meg-foot-shaft','equipment-reference-meg-foot-pad','equipment-reference-nocria-pod-seam','equipment-reference-nocria-upper-grille','equipment-reference-nocria-fascia','equipment-reference-nocria-front-panel','equipment-reference-nocria-vane','equipment-reference-nocria-side-grille','equipment-reference-nocria-pod-profile','equipment-reference-checkout-worktop','equipment-reference-checkout-tower','equipment-reference-checkout-monitor','equipment-reference-checkout-monitor-side','equipment-reference-checkout-counter-level','equipment-reference-checkout-cabinet','equipment-reference-checkout-foot','equipment-reference-checkout-base','equipment-reference-checkout-stem','equipment-reference-checkout-scanner','equipment-reference-qt-base','equipment-reference-qt-screen-projection','equipment-reference-qt-screen','equipment-reference-qt-inactive-screen','equipment-reference-qt-printer','equipment-reference-qt-foot','equipment-reference-qt-body-profile','equipment-reference-qt-screen-side','equipment-reference-kz-stage','equipment-reference-kz-post','equipment-reference-kz-net','equipment-reference-yh650-shelf','equipment-reference-yh650-shelf-bottom','equipment-reference-yh650-support','equipment-reference-yh650-cover','equipment-reference-yh650-side-cover','equipment-jtsb116lh-nominal-body','equipment-reference-jtsb116lh-lip','equipment-reference-jtsb116lh-upper-join','equipment-reference-jtsb116lh-rim','equipment-reference-jtsb116lh-side-profile','equipment-mih02c-nominal-body','equipment-reference-mih02c-plate','equipment-reference-mih02c-lip','equipment-reference-mih02c-grille','equipment-reference-mih02c-ring','equipment-reference-mih02c-rib','equipment-reference-mih02c-body','equipment-reference-mih02c-apron','equipment-reference-mih02c-knob','equipment-reference-mih02c-collar','equipment-reference-mih02c-foot','equipment-gk2509s3-nominal-body','equipment-reference-gk2509s3-plate','equipment-reference-gk2509s3-intake','equipment-reference-gk2509s3-station-rib','equipment-reference-gk2509s3-end-cover','equipment-reference-gk2509s3-side-profile','equipment-reference-cl513-closed-door','equipment-reference-cl513-recessed-pull','equipment-reference-cl513-plinth','equipment-reference-cl513-decorative-louver','equipment-reference-cl513-static-hinge','equipment-reference-mod2-hopper','equipment-reference-mod2-tray','equipment-reference-mod2-bezel','equipment-reference-mod2-lid','equipment-reference-mod2-collar','equipment-reference-mod2-body','equipment-reference-mod2-fork','equipment-reference-mod2-foot','equipment-reference-bkw62k-back','equipment-reference-bkw62k-seat','equipment-reference-bkw62k-front-cover','equipment-reference-bkw62k-guard','equipment-reference-bkw62k-cushion','equipment-reference-bkw62k-pivot-cue','equipment-reference-basketstand-projection','equipment-reference-basketstand-schematic-wire','equipment-reference-basketstand-foot','equipment-reference-basketstand-upright','equipment-reference-basketstand-basket-outline','equipment-reference-basketstand-front-lip','equipment-reference-basketstand-frame-slope','equipment-reference-basketstand-side-basket','equipment-jcmc-nominal-body','equipment-reference-jcmc-lid','equipment-reference-jcmc-hinge','equipment-reference-jcmc-grip','equipment-reference-jcmc-latch','equipment-reference-jcmc-control','equipment-reference-jcmc-caster','equipment-reference-jcmc-fork','equipment-reference-jcmc-vent-reference','equipment-reference-wirewagon-shelf-projection','equipment-reference-wirewagon-schematic-wire','equipment-reference-wirewagon-single-shelf','equipment-reference-wirewagon-rail-cue','equipment-reference-wirewagon-caster','equipment-reference-kallax-open-bay','equipment-cimbali-nominal-body','equipment-reference-cimbali-handle','equipment-reference-cimbali-cup-table','equipment-reference-cimbali-rail','equipment-reference-cimbali-body','equipment-reference-cimbali-fascia','equipment-reference-cimbali-tray','equipment-reference-cimbali-group','equipment-reference-cimbali-foot','equipment-ssc-nominal-body','equipment-reference-ssc-handle','equipment-reference-ssc-valve','equipment-reference-ssc-top-cap','equipment-reference-ssc-body','equipment-reference-ssc-front-glass','equipment-reference-ssc-control','equipment-reference-ssc-grid','equipment-reference-ssc-foot','equipment-agv-nominal-body','equipment-reference-agv-handle','equipment-reference-agv-lower-unit','equipment-reference-agv-top-cap','equipment-reference-agv-glass-front','equipment-reference-agv-glass-side','equipment-reference-agv-opaque-rear','equipment-reference-agv-shelf','equipment-reference-agv-caster','equipment-reference-zap-base','equipment-reference-zap-price-rail','equipment-reference-zap-post','equipment-reference-zap-mesh','equipment-reference-zap-frame-rail','equipment-reference-zap-grid','equipment-reference-zap-base-beam','equipment-reference-byfp-intake','equipment-reference-byfp-outlet','equipment-reference-byfp-grille','equipment-reference-epd-stage','equipment-reference-epd-glass-pane','equipment-reference-epd-rear-pane','equipment-reference-epd-waist','equipment-reference-epd-glass-roof','equipment-reference-epd-off-light-bar','equipment-reference-epd-off-light-stand','equipment-reference-epd-caster','equipment-reference-6h-top-deck','equipment-reference-6h-post','equipment-reference-6h-shelf','equipment-reference-h80-side-panel','equipment-reference-h80-frame-plate','equipment-reference-h80-shelf','equipment-reference-h80-drawer-front','equipment-reference-h80-foot','equipment-reference-h80-frame-side','equipment-reference-hrf120-source-door','equipment-reference-hrf120-source-panel-base','equipment-reference-refrigeration-source-foot-height','equipment-reference-rts90-source-worktop','equipment-reference-rts90-source-width-datum','equipment-reference-rts90-approximate-glass-seam','equipment-reference-rt150-source-door','equipment-reference-rt150-source-worktop','equipment-reference-rt150-source-foot-center','equipment-reference-bw-width-backguard','equipment-reference-bw-width-flat-deck','equipment-reference-bw-width-fold','equipment-reference-bw-width-leg-width-datum','equipment-reference-bw-width-shelf-height-datum','equipment-checkout-proofer-nominal-body','equipment-reference-checkout-flat-top-thickness','equipment-reference-checkout-flat-open-approx-placement','equipment-reference-checkout-flat-approx-drawer-front','equipment-reference-mbkh-source-top-datum','equipment-reference-mbkh-source-door-band-datum','equipment-reference-mbkh-source-foot-height','equipment-reference-mbkh-source-foot-center','equipment-bw-width-nominal-body','equipment-refrigeration-nominal-body','equipment-ft90-nominal-body','equipment-reference-ft90-handle','equipment-reference-ft90-worktop','equipment-reference-ft90-left-machinery','equipment-reference-ft90-filter','equipment-reference-ft90-display','equipment-reference-ft90-door','equipment-reference-ft90-foot','equipment-bw126-nominal-body','equipment-reference-bw126-backguard','equipment-reference-bw126-flat-deck','equipment-reference-bw126-fold','equipment-reference-bw126-leg','equipment-reference-bw126-adjuster','equipment-reference-bw126-shelf','equipment-tre3s-nominal-body','equipment-reference-tre3s-backguard','equipment-reference-tre3s-bowl','equipment-reference-tre3s-drain-center','equipment-reference-tre3s-apron','equipment-reference-tre3s-leg','equipment-reference-tre3s-slat','equipment-reference-vedbo-rounded-top','equipment-reference-vedbo-tabletop','equipment-reference-vedbo-apron','equipment-reference-vedbo-splayed-leg','equipment-reference-fos-base','equipment-reference-fos-upper-shelf','equipment-reference-fos-post','equipment-reference-fos-back','equipment-reference-frbc-cap','equipment-reference-frbc-maintenance-door','equipment-reference-frbc-loading-door','equipment-reference-frbc-inactive-display','equipment-reference-frbc-decorative-grille','equipment-reference-frbc-foot','equipment-reference-frbc-side-front-seam','equipment-bsm126r-nominal-body','equipment-reference-bsm126r-backguard','equipment-reference-bsm126r-bowl','equipment-reference-bsm126r-drainboard','equipment-reference-bsm126r-drain-center','equipment-reference-bsm126r-worktop','equipment-reference-bsm126r-apron','equipment-reference-bsm126r-leg','equipment-reference-bsm126r-shelf','equipment-reference-ssu1-base','equipment-reference-ssu1-screen','equipment-reference-ssu1-printer-fascia','equipment-reference-ssu1-scanner-fascia','equipment-reference-ssu1-fixed-screen-side','equipment-reference-daikin-upper-grille','equipment-reference-daikin-front-rail','equipment-reference-daikin-closed-flap','equipment-reference-daikin-inactive-indicator','equipment-reference-daikin-static-profile','equipment-mehx-nominal-body','equipment-reference-mehx-pull','equipment-reference-mehx-top-seam','equipment-reference-mehx-door','equipment-reference-mehx-glass','equipment-reference-mehx-shelf','equipment-reference-mehx-control','equipment-reference-mehx-foot','equipment-rft-nominal-body','equipment-reference-rft-pull','equipment-reference-rft-deck','equipment-reference-rft-door','equipment-reference-rft-handle','equipment-reference-rft-foot','equipment-reference-sar-tray','equipment-reference-sar-glass','equipment-reference-sar-tub','equipment-reference-sar-base','equipment-reference-sar-caster-center','equipment-reference-sar-caster','equipment-reference-sar-bracket','equipment-reference-mgtx-backguard','equipment-reference-mgtx-visual-ring','equipment-reference-mgtx-body','equipment-reference-mgtx-leg','equipment-reference-mgtx-shelf','equipment-reference-qt30h-inactive-screen','equipment-reference-qt30h-display-edge','equipment-reference-qt30h-housing','equipment-reference-qt30h-sloped-display','equipment-reference-qt30h-pad','equipment-reference-qt30h-housing-side','equipment-reference-billy-back','equipment-reference-billy-side','equipment-reference-billy-cap','equipment-reference-billy-bottom','equipment-reference-billy-plinth','equipment-reference-billy-fixed-shelf','equipment-reference-billy-adjustable-shelf','equipment-dimension-line','equipment-dimension-witness','equipment-dimension-tick','equipment-envelope-legend','equipment-reference-legend','equipment-title-block']);
type RGB=[number,number,number];
interface Paint {fill:RGB|null;stroke:RGB|null;strokeWidth:number;dash:number[];}
interface NativeShape extends Paint {kind:'line'|'rect';x:number;y:number;w:number;h:number;rx:number;dashPhase?:number;}
interface NativeLabel {text:string;x:number;y:number;fontSizeMm:number;vertical:boolean;}
export interface EquipmentDrawingSplit {rasterRoot:SvgNode;shapes:NativeShape[];labels:NativeLabel[];}
const number=(v:string|undefined,label:string)=>{const n=Number(v);if(v===undefined||v.trim()===''||!Number.isFinite(n))throw new Error(`機器図の${label}を確認してください`);return n;};
const color=(value:string):RGB|null=>{
  if(value==='none')return null;
  if(!/^#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?$/.test(value))throw new Error('機器図の線色を確認してください');
  const h=value.length===4?Array.from(value.slice(1)).map(c=>c+c).join(''):value.slice(1);
  return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)];
};
function paintFor(a:Record<string,string>,parent:Paint):Paint{
  const dash=a['stroke-dasharray']===undefined?parent.dash:a['stroke-dasharray']==='none'?[]:a['stroke-dasharray'].split(/\s+/).map(v=>number(v,'線種'));
  const strokeWidth=a['stroke-width']===undefined?parent.strokeWidth:number(a['stroke-width'],'線幅');
  if(strokeWidth<0||dash.some(v=>v<=0))throw new Error('機器図の線種を確認してください');
  return {fill:a.fill===undefined?parent.fill:color(a.fill),stroke:a.stroke===undefined?parent.stroke:color(a.stroke),strokeWidth,dash};
}
const safeAttributes=(a:Record<string,string>,keys:readonly string[])=>Object.keys(a).every(k=>k.startsWith('data-')||keys.includes(k));
/** Extract exact known, untransformed paper-mm paths from the internally generated
 * SVG. Text outside the three ASCII measurement labels remains raster so arbitrary
 * Japanese/user strings never get mistransliterated or substituted. Fail closed if
 * a new path/style is added without its corresponding PDF contract. */
export function splitEquipmentDrawingForPdf(svg:string):EquipmentDrawingSplit{
  const root=parseSvg(svg),a=root.attributes;
  if(a.width!=='420mm'||a.height!=='297mm'||a.viewBox!=='0 0 420 297'||a['data-drawing-profile']!==PROFILE||a['data-conformity']!=='not-certified')throw new Error('単体機器図の出力形式を確認してください');
  const shapes:NativeShape[]=[],labels:NativeLabel[]=[];
  const initial:Paint={fill:[0,0,0],stroke:null,strokeWidth:1,dash:[]};
  const walk=(node:SvgNode,parent:Paint):SvgNode|null=>{
    const a=node.attributes,role=a['data-role'];
    if(node.name==='g'||node.name==='svg'){
      if(!safeAttributes(a,['xmlns','width','height','viewBox','font-family','fill','stroke','stroke-width','stroke-dasharray','stroke-linejoin']))throw new Error('機器図グループの描画形式を確認してください');
      const paint=paintFor(a,parent);return {...node,children:node.children.flatMap(n=>{const child=walk(n,paint);return child?[child]:[];})};
    }
    if(node.name==='rect'||node.name==='line'){
      // Keep only the full white canvas in the raster layer; every known path is native.
      if(!role&&node.name==='rect'&&Object.keys(a).length===3&&a.width==='420'&&a.height==='297'&&a.fill==='#fff')return node;
      const keys=node.name==='rect'?['x','y','width','height','rx','fill','stroke','stroke-width','stroke-dasharray']:['x1','y1','x2','y2','fill','stroke','stroke-width','stroke-dasharray',...(role==='equipment-reference-mgtx-visual-ring'?['stroke-dashoffset']:[])];
      if(!role||!nativeRoles.has(role)||node.children.length||!safeAttributes(a,keys))throw new Error('未対応の機器図パスです');
      const p=paintFor(a,parent),kind=node.name;
      if(!p.stroke||p.strokeWidth<=0||(kind==='line'&&p.fill!==null&&role!=='equipment-envelope-legend'&&role!=='equipment-reference-legend'))throw new Error('機器図パスの描画形式を確認してください');
      const x=number(a[kind==='rect'?'x':'x1'],'X座標'),y=number(a[kind==='rect'?'y':'y1'],'Y座標');
      const w=number(a[kind==='rect'?'width':'x2'],'幅'),h=number(a[kind==='rect'?'height':'y2'],'高さ');
      const rx=a.rx===undefined?0:number(a.rx,'角丸');
      const ex=kind==='rect'?x+w:w,ey=kind==='rect'?y+h:h;
      if(x<0||x>420||ex<0||ex>420||y<0||y>297||ey<0||ey>297||(kind==='rect'&&(w<=0||h<=0||rx<0||rx>Math.min(w,h)/2)))throw new Error('機器図パスが用紙外です');
      let dashPhase:number|undefined;
      if(a['stroke-dashoffset']!==undefined){
        // Only MGTX decorative ring chords can opt in. No broad phase semantics.
        const phase=number(a['stroke-dashoffset'],'破線位相');
        if(kind!=='line'||role!=='equipment-reference-mgtx-visual-ring'||p.dash.length!==2||p.dash[0]!==1.5||p.dash[1]!==1||phase<0||phase>=2.5)throw new Error('機器図の破線位相を確認してください');
        dashPhase=phase;
      }
      shapes.push({...p,kind,x,y,w,h,rx,...(dashPhase!==undefined?{dashPhase}:{})});return null;
    }
    if(node.name==='text'&&role==='equipment-dimension-label'){
      const value=node.children.length===1&&node.children[0]!.name==='#text'?node.children[0]!.text:'';
      const x=number(a.x,'文字X'),y=number(a.y,'文字Y'),fontSizeMm=number(a['font-size'],'文字高さ');
      const vertical=value.startsWith('H ');
      if(!/^([WDH]) \d+(?:\.\d+)?$/.test(value)||fontSizeMm!==3.6||a['text-anchor']!=='middle'||a.fill!=='#222'||a.stroke!=='none'||!safeAttributes(a,['x','y','font-size','text-anchor','fill','stroke','transform'])||(vertical?a.transform!==`rotate(-90 ${x} ${y})`:a.transform!==undefined))throw new Error('機器図寸法文字を確認してください');
      labels.push({text:value,x,y,fontSizeMm,vertical});return null;
    }
    if(['text','title','metadata','#text'].includes(node.name))return node;
    throw new Error('未対応の機器図要素です');
  };
  const rasterRoot=walk(root,initial)!;
  if(labels.length!==3||new Set(labels.map(v=>v.text[0])).size!==3||shapes.length<20)throw new Error('機器図の寸法・パスが不足しています');
  return {rasterRoot,shapes,labels};
}

export function equipmentDrawingFileLineage(svg:string){
  const root=parseSvg(svg),meta=JSON.parse(root.children.find(n=>n.name==='metadata')?.children[0]?.text??'null') as {stableIdentity:string;projectId:string;levelId:string;fixtureId:string;revision:string;scaleDenominator:number;drawingProfile:string;conformityClaim:string}|null;
  if(!meta||meta.drawingProfile!==PROFILE||meta.conformityClaim!=='not-certified'||typeof meta.stableIdentity!=='string')throw new Error('機器図の識別情報を確認してください');
  // Independent deterministic ID. The exact generated SVG includes scope + revision
  // + metrology, so a different fixture/revision cannot silently reuse the plan ID.
  const hashes=[0x811c9dc5,0x9e3779b9,0x85ebca6b,0xc2b2ae35];
  for(let i=0;i<svg.length;i++){const code=svg.charCodeAt(i);hashes.forEach((h,j)=>{hashes[j]=Math.imul(h^(code+j*0x101),0x01000193)>>>0;});}
  const fileId=hashes.map(h=>h.toString(16).padStart(8,'0')).join('').toUpperCase();
  return {...meta,fileId};
}
export function equipmentDrawingSvgBlob(doc:FloorplanDocument,fixtureId:string):Blob{
  return new Blob([buildEquipmentDrawingSvg(doc,fixtureId)],{type:'image/svg+xml'});
}
/** Separate equipment PDF artifact; actual app export. All known reference/extent
 * paths and the three measurement labels are vector, other text is raster. */
export async function equipmentDrawingPdfBlob(doc:FloorplanDocument,fixtureId:string):Promise<Blob>{
  const svg=buildEquipmentDrawingSvg(doc,fixtureId),split=splitEquipmentDrawingForPdf(svg),meta=equipmentDrawingFileLineage(svg);
  if(typeof document==='undefined')throw new Error('単体機器PDFにはブラウザが必要です');
  const canvas=document.createElement('canvas');canvas.width=4200;canvas.height=2970;
  const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('PDF描画領域を確保できません');
  // Equip paper coordinates are mm; shape Japanese text at raster pixel size.
  // Only this hybrid raster text layer opts in. Native W/D/H remain untouched.
  renderSvgToContext(ctx,split.rasterRoot,{width:canvas.width,height:canvas.height,background:'#fff',textRasterWorkingScale:canvas.width/420});
  const pdf=new jsPDF({unit:'mm',format:'a3',orientation:'landscape',compress:true,precision:10});
  pdf.setFileId(meta.fileId);
  const created=new Date(meta.revision);pdf.setCreationDate(Number.isFinite(created.getTime())?created:new Date('2000-01-01T00:00:00.000Z'));
  pdf.setProperties({title:`Equipment orthographic preview - ${meta.fixtureId}`,subject:`${PROFILE}; fixture:${meta.fixtureId}; level:${meta.levelId}; scale=1:${meta.scaleDenominator}; not certified; paths/W/D/H native, other text raster`,keywords:meta.stableIdentity,creator:'floorplan'});
  // jsPDF A3 paper definition is 420x297mm. Draw at exact sheet coordinates.
  pdf.addImage(canvas.toDataURL('image/jpeg',.98),'JPEG',0,0,420,297);
  for(const s of split.shapes){
    if(s.stroke)pdf.setDrawColor(...s.stroke);if(s.fill)pdf.setFillColor(...s.fill);pdf.setLineWidth(s.strokeWidth);pdf.setLineDashPattern(s.dash,s.dashPhase??0);
    if(s.kind==='line')pdf.line(s.x,s.y,s.w,s.h);
    else if(s.rx>0)pdf.roundedRect(s.x,s.y,s.w,s.h,s.rx,s.rx,s.fill?'FD':'S');
    else pdf.rect(s.x,s.y,s.w,s.h,s.fill?'FD':'S');
  }
  pdf.setLineDashPattern([],0);pdf.setFont('helvetica','normal');pdf.setTextColor(34,34,34);
  for(const label of split.labels){
    pdf.setFontSize(label.fontSizeMm*72/25.4);
    if(label.vertical)pdf.text(label.text,label.x,label.y+pdf.getTextWidth(label.text)/2,{align:'left',angle:90,baseline:'alphabetic'});
    else pdf.text(label.text,label.x,label.y,{align:'center',baseline:'alphabetic'});
  }
  return pdf.output('blob');
}
