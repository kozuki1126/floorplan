import {recoverySha} from './a3RecoveryCanonicalSource';
/** Private exact-source MUGI entrance annotation reference experiment only.
 * No canonical geometry, ordinary exporter, source schedules or sealed ZIP are changed.
 * FOS6 is an already-clear (with respect to this issue) exact negative control.
 */
const MUGI='aea0715f6ea57252b94a53905cd45ad4d016b4d927834abbdb6cb6befdb8b190';
const FOS6='19267004e0771bfd1cdc08217093f39cb3f31fe605264e84f05fffab2f715b86';
const PROFILE='ceiling-hatch-sparse-presentation-v1';
const VARIANT='mugi-entrance-reference-rail-v1';
const OLD_ID='floorplan:fictional-bakery-mugi-20261227:level:level_ground:profile:a3-jis-plan:'+PROFILE;
const OLD_BLOCK="<path data-role=\"zone-leader-knockout\" d=\"M 445.66666666666663 605.3333333333334 L 445.66666666666663 671.3333333333334\" fill=\"none\" stroke=\"#fffef9\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path data-role=\"zone-leader\" data-zone-leader=\"6\" data-route-mode=\"orthogonal\" data-route-clear=\"false\" data-route-length=\"66.00\" data-route-bends=\"0\" data-route-clearance=\"0.00\" data-anchor-world-x=\"4.8500\" data-anchor-world-y=\"12.4400\" data-anchor-screen-x=\"445.67\" data-anchor-screen-y=\"605.33\" data-end-screen-x=\"445.67\" data-end-screen-y=\"671.33\" data-label-radius=\"15.00\" d=\"M 445.66666666666663 605.3333333333334 L 445.66666666666663 671.3333333333334\" fill=\"none\" stroke=\"#52675f\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<circle cx=\"445.66666666666663\" cy=\"605.3333333333334\" r=\"2.6\" fill=\"#52675f\" stroke=\"#fffef9\" stroke-width=\"1.2\"/>\n<g data-zone-label=\"6\" data-label-mode=\"reference\" data-label-x=\"2.5422\" data-label-y=\"14.4200\" data-label-width=\"4.3956\" data-label-depth=\"0.9000\" data-label-screen-x=\"368.74\" data-label-screen-y=\"671.33\" data-label-screen-width=\"146.52\" data-label-screen-height=\"30.00\" data-facade-rail-repair=\"unresolved\">\n<rect data-role=\"zone-label-knockout\" x=\"368.74\" y=\"671.3333333333334\" width=\"146.52000000000004\" height=\"30\" rx=\"15\" fill=\"#fffef9\" fill-opacity=\"0.97\" stroke=\"#75877f\" stroke-opacity=\"0.92\" stroke-width=\"1.2\"/>\n<text x=\"442\" y=\"687.3333333333334\" text-anchor=\"middle\" dominant-baseline=\"central\" font-size=\"14\" fill=\"#26332d\" font-weight=\"bold\">6. 出入口 entrance</text>\n</g>";
const anchor={x:445.66666666666663,y:605.3333333333334};
// Exact source SVG/geometry audit. 14px same font, 16.28px spare advance.
// Flat source pocket bounded by sales eastern boundary 509, checkout south
// boundary 589, W02 leader swept box left 586.5, and glazing north y615.9.
// Printed boundary stroke .8px and required 2px card gap included.
const pocket={left:509+0.8+2,top:589+0.8+2,right:586.5-2,bottom:615.9-2};
const width=72,height=20,sourceLabel='6. 出入口 entrance',displayLabel='6 出入口';
const fail=(issue:string)=>({ok:false as const,issue});
const once=(s:string,x:string)=>x.length>0&&s.indexOf(x)>=0&&s.indexOf(x)===s.lastIndexOf(x);
type Rect={left:number;top:number;right:number;bottom:number};
const distance=(a:Rect,b:Rect)=>Math.hypot(Math.max(a.left-b.right,b.left-a.right,0),Math.max(a.top-b.bottom,b.top-a.bottom,0));
// Source-bound conservative nearest route blockers (full source shape scan
// separately witnessed in the prereg). Exact input SHA bars any other geometry.
const routeBlockers:Rect[]=[
 {left:481.43333333333334,top:613.3666666666667,right:483.2333333333333,bottom:621.3000000000001},
 {left:504.7666666666667,top:613.3666666666667,right:506.56666666666666,bottom:621.3000000000001},
 {left:321.91,top:548.94,right:479.43,bottom:596.89},
 {left:481.5083333333333,top:613.8416666666667,right:506.4916666666667,bottom:620.825},
 {left:478.64285714285717,top:614.8333333333334,right:484.8333333333333,bottom:747.5000000000001},
];
export function chooseMugiEntranceReferenceCard(){
 const candidates:{x:number;y:number;routeLength:number;routeClearance:number}[]=[];
 for(let y=Math.ceil(pocket.top);y+height<=pocket.bottom;y++)for(let x=Math.ceil(pocket.left);x+width<=pocket.right;x++){
  // Rounded rect rx4: horizontal leader must attach to its flat left edge.
  if(anchor.y<y+4||anchor.y>y+height-4||x<=anchor.x)continue;
  const line={left:anchor.x,top:anchor.y,right:x,bottom:anchor.y};
  const clearance=Math.min(...routeBlockers.map(b=>distance(line,b)));
  if(clearance<8)continue;
  candidates.push({x,y,routeLength:x-anchor.x,routeClearance:clearance});
 }
 return candidates.sort((a,b)=>a.routeLength-b.routeLength||Math.abs(a.y+height/2-anchor.y)-Math.abs(b.y+height/2-anchor.y)||a.y-b.y||a.x-b.x)[0]??null;
}
export async function buildMugiEntranceReferenceRailV1(caseId:'mugi'|'fos6',sourceSvg:string){
 const initial=await recoverySha(sourceSvg);
 if(caseId==='fos6')return initial===FOS6?{ok:true as const,svg:sourceSvg,sourceSHA256:initial,outputSHA256:initial,noOpControl:true,ordinarySourceUnchanged:true,physicalAdmission:false,publicExport:false}:fail('exact-fos6-control-required');
 if(caseId!=='mugi'||initial!==MUGI)return fail('exact-mugi-hatch-reference-required');
 if(!once(sourceSvg,OLD_BLOCK)||sourceSvg.split('>6. 出入口 entrance</text>').length!==3)return fail('source-zone6-grammar-hold');
 const card=chooseMugiEntranceReferenceCard();if(!card)return fail('no-clear-reference-pocket');
 const {x,y,routeLength,routeClearance}=card;
 const d='M '+anchor.x+' '+anchor.y+' L '+x+' '+anchor.y;
 const block=[
  '<path data-role="zone-leader-knockout" d="'+d+'" fill="none" stroke="#fffef9" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>',
  '<path data-role="zone-leader" data-zone-leader="6" data-route-mode="orthogonal" data-route-clear="true" data-source-route-clear="false" data-route-length="'+routeLength.toFixed(2)+'" data-route-bends="0" data-route-clearance="'+routeClearance.toFixed(2)+'" data-anchor-world-x="4.8500" data-anchor-world-y="12.4400" data-anchor-screen-x="445.67" data-anchor-screen-y="605.33" data-end-screen-x="'+x.toFixed(2)+'" data-end-screen-y="605.33" data-label-radius="4.00" d="'+d+'" fill="none" stroke="#52675f" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
  '<circle cx="445.66666666666663" cy="605.3333333333334" r="2.6" fill="#52675f" stroke="#fffef9" stroke-width="1.2"/>',
  '<g data-zone-label="6" data-label-mode="reference" data-source-text="'+sourceLabel+'" data-label-x="'+((x-284)/ (100/3)).toFixed(4)+'" data-label-y="'+((y-190.66666666666663)/(100/3)).toFixed(4)+'" data-label-width="'+(width/(100/3)).toFixed(4)+'" data-label-depth="'+(height/(100/3)).toFixed(4)+'" data-label-screen-x="'+x.toFixed(2)+'" data-label-screen-y="'+y.toFixed(2)+'" data-label-screen-width="72.00" data-label-screen-height="20.00" data-facade-rail-repair="relocated-reference-trial" data-source-facade-rail-repair="unresolved">',
  '<title>'+sourceLabel+'</title>',
  '<rect data-role="zone-label-knockout" x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" rx="4" fill="#fffef9" fill-opacity="0.97" stroke="#75877f" stroke-opacity="0.92" stroke-width="1.2"/>',
  '<text x="'+(x+width/2)+'" y="'+(y+height/2+1)+'" text-anchor="middle" dominant-baseline="central" font-size="14" fill="#26332d" font-weight="bold">'+displayLabel+'</text>',
  '</g>',
 ].join('\n');
 const edits:[string,string][]=[
  [OLD_BLOCK,block],
  ['data-drawing-profile="'+PROFILE+'"','data-drawing-profile="'+VARIANT+'" data-source-presentation-profile="'+PROFILE+'" data-source-presentation-svg-sha256="'+initial+'"'],
  ['data-drawing-identity="'+OLD_ID+'"','data-drawing-identity="'+OLD_ID+':'+VARIANT+'" data-source-presentation-drawing-identity="'+OLD_ID+'"'],
 ];
 let svg=sourceSvg;
 for(const [a,b]of edits){if(!once(svg,a)||svg.includes(b))return fail('exact-annotation-anchor-hold');svg=svg.replace(a,()=>b);}
 let inverse=svg;
 for(const [a,b]of [...edits].reverse()){if(!once(inverse,b))return fail('reference-inverse-hold');inverse=inverse.replace(b,()=>a);}
 if(inverse!==sourceSvg||await recoverySha(inverse)!==MUGI)return fail('reference-inverse-hold');
 return{ok:true as const,svg,sourceSHA256:initial,outputSHA256:await recoverySha(svg),edits,card,noOpControl:false,ordinarySourceUnchanged:true,physicalAdmission:false,publicExport:false,sourceScheduleUnchanged:true,openingTagsUnchanged:true,wholeDrawingSetComplete:false,jisCertification:false};
}
