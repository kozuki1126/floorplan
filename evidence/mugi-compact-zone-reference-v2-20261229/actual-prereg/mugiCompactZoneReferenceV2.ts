import {recoverySha} from './a3RecoveryCanonicalSource';
/** Private exact-source visual reference experiment, independent of ordinary UI/CAD/ZIP.
 * Previous external leader route HOLD is not waived. Only two map label cards
 * are re-expressed as actual internal source-zone keys; all full names, areas,
 * dimensions and source metadata remain in the original schedule and titles.
 */
const MUGI='aea0715f6ea57252b94a53905cd45ad4d016b4d927834abbdb6cb6befdb8b190';
const FOS6='19267004e0771bfd1cdc08217093f39cb3f31fe605264e84f05fffab2f715b86';
const PROFILE='ceiling-hatch-sparse-presentation-v1';
const VARIANT='mugi-compact-zone-reference-v2';
const OLD_ID='floorplan:fictional-bakery-mugi-20261227:level:level_ground:profile:a3-jis-plan:'+PROFILE;
const OLD3="<g data-zone-label=\"3\" data-label-mode=\"internal\" data-label-x=\"1.1552\" data-label-y=\"10.7663\" data-label-width=\"4.6896\" data-label-depth=\"1.4025\" data-label-screen-x=\"322.51\" data-label-screen-y=\"549.54\" data-label-screen-width=\"156.32\" data-label-screen-height=\"46.75\">\n<rect data-role=\"zone-label-knockout\" x=\"322.50666666666666\" y=\"549.5416666666667\" width=\"156.32000000000002\" height=\"46.75\" rx=\"5\" fill=\"#fffef9\" fill-opacity=\"0.97\" stroke=\"#ffffff\" stroke-opacity=\"0.78\" stroke-width=\"0.8\"/>\n<text x=\"400.6666666666667\" y=\"568.7866666666667\" text-anchor=\"middle\" font-size=\"14.75\" fill=\"#26332d\" font-weight=\"bold\" paint-order=\"stroke fill\" stroke=\"#fffef9\" stroke-width=\"3\" stroke-linejoin=\"round\">3. 売場 customer</text>\n<text x=\"400.6666666666667\" y=\"586.1916666666667\" text-anchor=\"middle\" font-size=\"14\" fill=\"#3f4c45\" paint-order=\"stroke fill\" stroke=\"#fffef9\" stroke-width=\"2.5\">19.2㎡ / 6.5×2.95m</text>\n</g>";
const OLD6="<path data-role=\"zone-leader-knockout\" d=\"M 445.66666666666663 605.3333333333334 L 445.66666666666663 671.3333333333334\" fill=\"none\" stroke=\"#fffef9\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path data-role=\"zone-leader\" data-zone-leader=\"6\" data-route-mode=\"orthogonal\" data-route-clear=\"false\" data-route-length=\"66.00\" data-route-bends=\"0\" data-route-clearance=\"0.00\" data-anchor-world-x=\"4.8500\" data-anchor-world-y=\"12.4400\" data-anchor-screen-x=\"445.67\" data-anchor-screen-y=\"605.33\" data-end-screen-x=\"445.67\" data-end-screen-y=\"671.33\" data-label-radius=\"15.00\" d=\"M 445.66666666666663 605.3333333333334 L 445.66666666666663 671.3333333333334\" fill=\"none\" stroke=\"#52675f\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<circle cx=\"445.66666666666663\" cy=\"605.3333333333334\" r=\"2.6\" fill=\"#52675f\" stroke=\"#fffef9\" stroke-width=\"1.2\"/>\n<g data-zone-label=\"6\" data-label-mode=\"reference\" data-label-x=\"2.5422\" data-label-y=\"14.4200\" data-label-width=\"4.3956\" data-label-depth=\"0.9000\" data-label-screen-x=\"368.74\" data-label-screen-y=\"671.33\" data-label-screen-width=\"146.52\" data-label-screen-height=\"30.00\" data-facade-rail-repair=\"unresolved\">\n<rect data-role=\"zone-label-knockout\" x=\"368.74\" y=\"671.3333333333334\" width=\"146.52000000000004\" height=\"30\" rx=\"15\" fill=\"#fffef9\" fill-opacity=\"0.97\" stroke=\"#75877f\" stroke-opacity=\"0.92\" stroke-width=\"1.2\"/>\n<text x=\"442\" y=\"687.3333333333334\" text-anchor=\"middle\" dominant-baseline=\"central\" font-size=\"14\" fill=\"#26332d\" font-weight=\"bold\">6. 出入口 entrance</text>\n</g>";
type Box=readonly [number,number,number,number];
const zones:Readonly<Record<string,Box>>={"kitchen":[290.6666666666667,197.3333333333333,597.3333333333333,364],"display":[292.3333333333333,415.66666666666663,515.6666666666667,504],"sales":[292.3333333333333,509,509,607.3333333333333],"checkout":[514,539,597.3333333333334,589],"queue":[480.6666666666667,509,517.3333333333334,540.6666666666666],"entrance":[409,557.3333333333333,482.33333333333337,617.3333333333334],"service":[294,374,594,415.66666666666663]};
/** Independent exact prior-source XML scan: 222 blockers total; 31 within
 * 2px of either source zone. All other 191 cannot touch an in-zone card. */
const relevant:ReadonlyArray<Box>= [[300.06666666666666,503.4,341.2666666666667,519.6],[320.2666666666667,505.70000000000005,321.06666666666666,517.3],[315.9,536.2333333333332,358.7666666666667,545.1],[327.4166666666667,537.4633333333334,347.25,538.9633333333334],[422.5666666666666,536.2333333333332,465.4333333333334,545.1],[434.0833333333333,537.4633333333334,453.9166666666667,538.9633333333334],[381.5083333333334,613.8416666666667,409.825,620.825],[381.90833333333336,616.9083333333334,409.425,617.7583333333333],[481.5083333333333,613.8416666666667,506.4916666666667,620.825],[481.9083333333333,616.9083333333334,506.0916666666667,617.7583333333333],[408.1,613.3666666666667,409.9,621.3000000000001],[481.43333333333334,613.3666666666667,483.2333333333333,621.3000000000001],[408.442,617.6086666666667,482.8913333333333,618.7246666666667],[408.442,615.942,482.8913333333333,617.058],[408.1,616.6666666666666,447.9,619.6666666666666],[443.4333333333334,615,483.2333333333333,618],[420.1573333333333,617.5906666666667,440.376,618.7426666666668],[420.1573333333333,615.9906666666667,424.6426666666666,618.7426666666668],[420.1573333333333,617.5906666666667,424.6426666666666,620.3426666666667],[450.9573333333333,615.924,471.176,617.076],[466.69066666666663,615.924,471.176,618.676],[466.69066666666663,614.324,471.176,617.076],[283.425,616.7583333333333,604.575,617.9083333333334],[399.9666666666667,616.6333333333333,491.3666666666666,643.0333333333334],[282,615.3333333333334,606,619.3333333333334],[481.7833333333333,612.7833333333334,482.8833333333333,627.8833333333333],[445.1166666666666,612.7833333333334,446.21666666666664,627.8833333333333],[408.45,612.7833333333334,409.55,627.8833333333333],[507.7054518311967,526.8240735817662,542,582],[382.0247311827957,501.22258064516126,518.8247311827957,532.4225806451612],[478.64285714285717,614.8333333333334,484.8333333333333,747.5000000000001]];
const gap=(a:Box,b:Box)=>Math.hypot(Math.max(a[0]-b[2],b[0]-a[2],0),Math.max(a[1]-b[3],b[1]-a[3],0));
const inside=(a:Box,b:Box,p:number)=>a[0]>=b[0]+p&&a[1]>=b[1]+p&&a[2]<=b[2]-p&&a[3]<=b[3]-p;
const expand=(b:Box,p:number):Box=>[b[0]-p,b[1]-p,b[2]+p,b[3]+p];
const fail=(issue:string)=>({ok:false as const,issue});
const once=(s:string,x:string)=>x.length>0&&s.indexOf(x)>=0&&s.indexOf(x)===s.lastIndexOf(x);
type Candidate={x:number;y:number;score:number;box:Box;clearance:number};
function options(kind:'sales'|'entrance',width:number,height:number):Candidate[]{
 const z=zones[kind]!,cx=(z[0]+z[2])/2,cy=(z[1]+z[3])/2;
 const out:Candidate[]=[];
 for(let y=Math.ceil(z[1]+2.8);y+height<=z[3]-2.8;y++)for(let x=Math.ceil(z[0]+2.8);x+width<=z[2]-2.8;x++){
  const box:Box=[x,y,x+width,y+height];
  if(Object.entries(zones).some(([id,b])=>id!==kind&&!inside(box,b,2.8)&&gap(box,expand(b,.8))<2))continue;
  const clearance=Math.min(...relevant.map(b=>gap(box,b)));
  if(clearance<2)continue;
  out.push({x,y,box,clearance,score:Math.hypot(x+width/2-cx,y+height/2-cy)});
 }
 return out.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);
}
export function chooseMugiCompactZoneCardsV2(){
 const sales=options('sales',58,22),entrance=options('entrance',67,22);
 let best:{sales:Candidate;entrance:Candidate;score:number;candidateCounts:number[]}|null=null;
 for(const a of sales)for(const b of entrance){
  if(gap(a.box,b.box)<4)continue;
  const score=a.score+b.score;
  const preferred=!best||score<best.score||(score===best.score&&(a.y<best.sales.y||(a.y===best.sales.y&&(a.x<best.sales.x||(a.x===best.sales.x&&(b.y<best.entrance.y||(b.y===best.entrance.y&&b.x<best.entrance.x)))))));
  if(preferred)best={sales:a,entrance:b,score,candidateCounts:[sales.length,entrance.length]};
 }
 return best;
}
const frame=(card:Candidate,index:3|6,fs:number,display:string,full:string,sourceDetails:string)=>{
 const {x,y,box}=card,w=box[2]-x,h=box[3]-y,sc=100/3;
 return [
  '<g data-zone-label="'+index+'" data-label-mode="internal" data-source-label-mode="'+(index===6?'reference':'internal')+'" data-source-text="'+full+'" data-source-detail="'+sourceDetails+'" data-label-x="'+((x-284)/sc).toFixed(4)+'" data-label-y="'+((y-190.66666666666663)/sc).toFixed(4)+'" data-label-width="'+(w/sc).toFixed(4)+'" data-label-depth="'+(h/sc).toFixed(4)+'" data-label-screen-x="'+x.toFixed(2)+'" data-label-screen-y="'+y.toFixed(2)+'" data-label-screen-width="'+w.toFixed(2)+'" data-label-screen-height="'+h.toFixed(2)+'" data-compact-zone-reference="true"'+(index===6?' data-source-facade-rail-repair="unresolved" data-source-route-clear="false"':'')+'>',
  '<title>'+full+' · '+sourceDetails+'</title>',
  '<rect data-role="zone-label-knockout" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="5" fill="#fffef9" fill-opacity="0.97" stroke="#ffffff" stroke-opacity="0.78" stroke-width="0.8"/>',
  '<text x="'+(x+w/2)+'" y="'+(y+h/2+1)+'" text-anchor="middle" dominant-baseline="central" font-size="'+fs+'" fill="#26332d" font-weight="bold">'+display+'</text>',
  '</g>',
 ].join('\n');
};
export async function buildMugiCompactZoneReferenceV2(caseId:'mugi'|'fos6',sourceSvg:string){
 const initial=await recoverySha(sourceSvg);
 if(caseId==='fos6')return initial===FOS6?{ok:true as const,svg:sourceSvg,sourceSHA256:initial,outputSHA256:initial,noOpControl:true,ordinarySourceUnchanged:true,physicalAdmission:false,publicExport:false}:fail('exact-fos6-control-required');
 if(caseId!=='mugi'||initial!==MUGI)return fail('exact-mugi-hatch-reference-required');
 if(!once(sourceSvg,OLD3)||!once(sourceSvg,OLD6)||!once(sourceSvg,'data-role="zone-schedule-name" x="1131" y="142" font-size="14" font-weight="bold" fill="#26332d">6. 出入口 entrance</text>')||!sourceSvg.includes('19.2㎡')||!sourceSvg.includes('6.5×2.95m'))return fail('source-zone-schedule-grammar-hold');
 const chosen=chooseMugiCompactZoneCardsV2();
 if(!chosen||chosen.candidateCounts[0]!==2075||chosen.candidateCounts[1]!==22||chosen.sales.x!==348||chosen.sales.y!==548||chosen.entrance.x!==412||chosen.entrance.y!==576)return fail('exact-source-rectangle-search-hold');
 const b3=frame(chosen.sales,3,14.75,'3 売場','3. 売場 customer','19.2㎡ / 6.5×2.95m');
 const b6=frame(chosen.entrance,6,14,'6 出入口','6. 出入口 entrance','4.0㎡ / 2.2×1.8m');
 const edits:[string,string][]=[
  [OLD3,b3],[OLD6,b6],
  ['data-drawing-profile="'+PROFILE+'"','data-drawing-profile="'+VARIANT+'" data-source-presentation-profile="'+PROFILE+'" data-source-presentation-svg-sha256="'+initial+'"'],
  ['data-drawing-identity="'+OLD_ID+'"','data-drawing-identity="'+OLD_ID+':'+VARIANT+'" data-source-presentation-drawing-identity="'+OLD_ID+'"'],
 ];
 let svg=sourceSvg;
 for(const [a,b]of edits){if(!once(svg,a)||svg.includes(b))return fail('source-annotation-anchor-hold');svg=svg.replace(a,()=>b);}
 let inverse=svg;
 for(const [a,b]of [...edits].reverse()){if(!once(inverse,b))return fail('reference-inverse-hold');inverse=inverse.replace(b,()=>a);}
 if(inverse!==sourceSvg||await recoverySha(inverse)!==MUGI)return fail('reference-inverse-hold');
 return {ok:true as const,svg,sourceSHA256:initial,outputSHA256:await recoverySha(svg),edits,chosen,noOpControl:false,ordinarySourceUnchanged:true,sourceScheduleUnchanged:true,openingTagsUnchanged:true,physicalAdmission:false,publicExport:false,wholeDrawingSetComplete:false,jisCertification:false};
}
