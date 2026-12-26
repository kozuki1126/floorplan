import {splitEquipmentDrawingForPdf,equipmentDrawingFileLineage} from './fixtureDrawingExport';
import type {SvgNode} from './svgCanvasRenderer';
export const EQUIPMENT_TITLE_NATIVE_PROFILE='equipment-a3-title-text-preview-v2-fixed-caption-3p5mm';
export const TITLE='単体機器外形図（試作）';
export const CONFORMITY='機器単体の概念正投影・JIS B 0001 / Z 8315-2 参照候補・規格適合未認証';
export const WARNING='加工・施工・申請用途不可。図示参考線は製造元承認図ではない。完全識別情報はSVG metadata。';
export type EquipmentTitleLabel={role:string;text:string;x:number;y:number;sourceSizeMm:number;nativePrintSizeMm:number;bold:boolean;align:'left'|'right';lane:{left:number;right:number;top:number;bottom:number}};
const req=(v:boolean,msg:string):void=>{if(!v)throw Error(msg);};
const scalar=(v:string|undefined)=>{if(v===undefined||!/^\d+(?:\.\d+)?$/.test(v))throw Error('native title coordinate');return Number(v);};
const value=(n:SvgNode)=>{if(n.name!=='text'||n.children.length!==1||n.children[0]!.name!=='#text')throw Error('native title simple text only');const v=n.children[0]!.text;if(!v||/[\u0000-\u001f\u007f]/.test(v))throw Error('native title invalid text');return v;};
const keys=(a:Record<string,string>,expected:string[])=>Object.keys(a).sort().join('|')===expected.sort().join('|');
const fixedLane=(left:number,right:number,top:number,bottom:number)=>({left,right,top,bottom});
/** Exact canonical generated equipment SVG only; caller regenerates it from live doc.
 * Existing split is unmodified. Remove only eight explicit source text nodes. */
export function prepareEquipmentTitleNativeSplit(svg:string){
 const original=splitEquipmentDrawingForPdf(svg),meta=equipmentDrawingFileLineage(svg),root=original.rasterRoot;
 const remove=new Set<SvgNode>(),labels:EquipmentTitleLabel[]=[];
 function add(n:SvgNode,role:string,size:number,bold:boolean,align:'left'|'right',lane:EquipmentTitleLabel['lane'],extraKeys:string[]=[]){
  const a=n.attributes;req(!remove.has(n),'duplicate text target');
  req(keys(a,['x','y','font-size',...(bold?['font-weight']:[]),...(align==='right'?['text-anchor']:[]),...extraKeys]),'native title unsupported attributes');
  req(a['font-size']===String(size)&&(!bold||a['font-weight']==='bold')&&(align!=='right'||a['text-anchor']==='end'),'native title style changed');
  const x=scalar(a.x),y=scalar(a.y),text=value(n);req(x>=lane.left&&x<=lane.right&&y-size>=lane.top&&y+size*.3<=lane.bottom,'title source lane');
  const nativePrintSizeMm=role.startsWith('view-')?3.5:size;
  labels.push({role,text,x,y,sourceSizeMm:size,nativePrintSizeMm,bold,align,lane});remove.add(n);
 }
 function at(x:number,y:number){const candidates=root.children.filter(n=>n.name==='text'&&n.attributes.x===String(x)&&n.attributes.y===String(y));req(candidates.length===1,'exact title root text count');return candidates[0]!;}
 const heading=at(20,19);req(value(heading)===TITLE,'equipment heading mismatch');add(heading,'title',6,true,'left',fixedLane(20,355,10,22.5));
 const id=at(20,27);req(/^機器 .+ \/ ID .+$/.test(value(id)),'equipment identity line mismatch');add(id,'identity',3.8,false,'left',fixedLane(20,355,22.5,30.2));
 const views=root.children.filter(n=>n.name==='g'&&n.attributes['data-role']==='equipment-view');req(views.length===3,'exact three view groups');
 const expectedByRole:Record<string,string[]>={top:['上面（正面側＝下）','下面（室内側）'],front:['正面','正面（スタッフ側）'],right:['右側面（正面側＝左）']};
 const seen=new Set<string>();
 for(const g of views){const name=g.attributes['data-view']??'';req(Object.hasOwn(expectedByRole,name)&&!seen.has(name),'unknown/duplicate view');seen.add(name);
  const target=g.children.filter(n=>n.name==='text'&&n.attributes['data-role']==='equipment-view-title');req(target.length===1,'exact one view title');const n=target[0]!;
  req(expectedByRole[name]!.includes(value(n)),'unknown view caption');const x=scalar(n.attributes.x),y=scalar(n.attributes.y);
  // Upper caption band only; physical x end capped conservatively by sheet. Additional
  // independent actual bounds/non-overlap proof required before prototype admission.
  add(n,'view-'+name,4,true,'left',fixedLane(x,409,y-4.1,y+1.3),['data-role']);
 }
 const conformity=at(20,277);req(value(conformity)===CONFORMITY,'mandatory conformity warning differs');add(conformity,'conformity',3.2,false,'left',fixedLane(20,348,270,278.2));
 const warning=at(20,283);req(value(warning)===WARNING,'mandatory use warning differs');add(warning,'warning',3.2,false,'left',fixedLane(20,409,278.2,286));
 const scale=at(400,277);req(value(scale)===`1:${meta.scaleDenominator} / mm`,'scale mismatch');add(scale,'scale',3.2,false,'right',fixedLane(349,400,270,278.2));
 req(remove.size===8&&labels.length===8,'exact eight native labels');
 function clone(node:SvgNode):SvgNode{return {...node,children:node.children.filter(n=>!remove.has(n)).map(clone)};}
 return {original,meta,labels,rasterRoot:clone(root)};
}
