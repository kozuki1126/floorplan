import type {FloorplanDocument} from '../types';
import {captureCanonicalDocument,recoverySha} from './a3RecoveryCanonicalSource';
import {buildPlanSvg} from './planSvg';
/** Private opt-in reference solver. No default PlanSvgOptions, no normal export
 * or UI integration. Exact source adapter required before geometric blockers
 * can be trusted. The first source adapter is independently audited MUGI only.
 * A different unresolved source is HOLD, never a guessed placement. */
const SOURCE='3c536890bbe0119392a9e2751ff5190966967b6564a0b0cf46e436f7c6f855a1';
const SOURCE_ID='floorplan:fictional-bakery-mugi-20261227:level:level_ground:profile:a3-jis-plan';
const PROFILE='compact-unresolved-facade-rail-reference-v1';
type Box=readonly[number,number,number,number];
const OLD3="<g data-zone-label=\"3\" data-label-mode=\"internal\" data-label-x=\"1.1552\" data-label-y=\"10.7663\" data-label-width=\"4.6896\" data-label-depth=\"1.4025\" data-label-screen-x=\"322.51\" data-label-screen-y=\"549.54\" data-label-screen-width=\"156.32\" data-label-screen-height=\"46.75\">\n<rect data-role=\"zone-label-knockout\" x=\"322.50666666666666\" y=\"549.5416666666667\" width=\"156.32000000000002\" height=\"46.75\" rx=\"5\" fill=\"#fffef9\" fill-opacity=\"0.97\" stroke=\"#ffffff\" stroke-opacity=\"0.78\" stroke-width=\"0.8\"/>\n<text x=\"400.6666666666667\" y=\"568.7866666666667\" text-anchor=\"middle\" font-size=\"14.75\" fill=\"#26332d\" font-weight=\"bold\" paint-order=\"stroke fill\" stroke=\"#fffef9\" stroke-width=\"3\" stroke-linejoin=\"round\">3. 売場 customer</text>\n<text x=\"400.6666666666667\" y=\"586.1916666666667\" text-anchor=\"middle\" font-size=\"14\" fill=\"#3f4c45\" paint-order=\"stroke fill\" stroke=\"#fffef9\" stroke-width=\"2.5\">19.2㎡ / 6.5×2.95m</text>\n</g>";
const OLD6="<path data-role=\"zone-leader-knockout\" d=\"M 445.66666666666663 605.3333333333334 L 445.66666666666663 671.3333333333334\" fill=\"none\" stroke=\"#fffef9\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path data-role=\"zone-leader\" data-zone-leader=\"6\" data-route-mode=\"orthogonal\" data-route-clear=\"false\" data-route-length=\"66.00\" data-route-bends=\"0\" data-route-clearance=\"0.00\" data-anchor-world-x=\"4.8500\" data-anchor-world-y=\"12.4400\" data-anchor-screen-x=\"445.67\" data-anchor-screen-y=\"605.33\" data-end-screen-x=\"445.67\" data-end-screen-y=\"671.33\" data-label-radius=\"15.00\" d=\"M 445.66666666666663 605.3333333333334 L 445.66666666666663 671.3333333333334\" fill=\"none\" stroke=\"#52675f\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<circle cx=\"445.66666666666663\" cy=\"605.3333333333334\" r=\"2.6\" fill=\"#52675f\" stroke=\"#fffef9\" stroke-width=\"1.2\"/>\n<g data-zone-label=\"6\" data-label-mode=\"reference\" data-label-x=\"2.5422\" data-label-y=\"14.4200\" data-label-width=\"4.3956\" data-label-depth=\"0.9000\" data-label-screen-x=\"368.74\" data-label-screen-y=\"671.33\" data-label-screen-width=\"146.52\" data-label-screen-height=\"30.00\" data-facade-rail-repair=\"unresolved\">\n<rect data-role=\"zone-label-knockout\" x=\"368.74\" y=\"671.3333333333334\" width=\"146.52000000000004\" height=\"30\" rx=\"15\" fill=\"#fffef9\" fill-opacity=\"0.97\" stroke=\"#75877f\" stroke-opacity=\"0.92\" stroke-width=\"1.2\"/>\n<text x=\"442\" y=\"687.3333333333334\" text-anchor=\"middle\" dominant-baseline=\"central\" font-size=\"14\" fill=\"#26332d\" font-weight=\"bold\">6. 出入口 entrance</text>\n</g>";
const zones:Readonly<Record<string,Box>>={"kitchen":[290.6666666666667,197.3333333333333,597.3333333333333,364],"display":[292.3333333333333,415.66666666666663,515.6666666666667,504],"sales":[292.3333333333333,509,509,607.3333333333333],"checkout":[514,539,597.3333333333334,589],"queue":[480.6666666666667,509,517.3333333333334,540.6666666666666],"entrance":[409,557.3333333333333,482.33333333333337,617.3333333333334],"service":[294,374,594,415.66666666666663]};
const relevant:ReadonlyArray<Box>= [[300.06666666666666,503.4,341.2666666666667,519.6],[320.2666666666667,505.70000000000005,321.06666666666666,517.3],[315.9,536.2333333333332,358.7666666666667,545.1],[327.4166666666667,537.4633333333334,347.25,538.9633333333334],[422.5666666666666,536.2333333333332,465.4333333333334,545.1],[434.0833333333333,537.4633333333334,453.9166666666667,538.9633333333334],[381.5083333333334,613.8416666666667,409.825,620.825],[381.90833333333336,616.9083333333334,409.425,617.7583333333333],[481.5083333333333,613.8416666666667,506.4916666666667,620.825],[481.9083333333333,616.9083333333334,506.0916666666667,617.7583333333333],[408.1,613.3666666666667,409.9,621.3000000000001],[481.43333333333334,613.3666666666667,483.2333333333333,621.3000000000001],[408.442,617.6086666666667,482.8913333333333,618.7246666666667],[408.442,615.942,482.8913333333333,617.058],[408.1,616.6666666666666,447.9,619.6666666666666],[443.4333333333334,615,483.2333333333333,618],[420.1573333333333,617.5906666666667,440.376,618.7426666666668],[420.1573333333333,615.9906666666667,424.6426666666666,618.7426666666668],[420.1573333333333,617.5906666666667,424.6426666666666,620.3426666666667],[450.9573333333333,615.924,471.176,617.076],[466.69066666666663,615.924,471.176,618.676],[466.69066666666663,614.324,471.176,617.076],[283.425,616.7583333333333,604.575,617.9083333333334],[399.9666666666667,616.6333333333333,491.3666666666666,643.0333333333334],[282,615.3333333333334,606,619.3333333333334],[481.7833333333333,612.7833333333334,482.8833333333333,627.8833333333333],[445.1166666666666,612.7833333333334,446.21666666666664,627.8833333333333],[408.45,612.7833333333334,409.55,627.8833333333333],[507.7054518311967,526.8240735817662,542,582],[382.0247311827957,501.22258064516126,518.8247311827957,532.4225806451612],[478.64285714285717,614.8333333333334,484.8333333333333,747.5000000000001]];
const gap=(a:Box,b:Box)=>Math.hypot(Math.max(a[0]-b[2],b[0]-a[2],0),Math.max(a[1]-b[3],b[1]-a[3],0));
const inside=(a:Box,b:Box,p:number)=>a[0]>=b[0]+p&&a[1]>=b[1]+p&&a[2]<=b[2]-p&&a[3]<=b[3]-p;
const expand=(b:Box,p:number):Box=>[b[0]-p,b[1]-p,b[2]+p,b[3]+p];
const fail=(issue:string)=>({ok:false as const,issue,ordinarySourceUnchanged:true as const,publicExport:false as const});
const once=(s:string,x:string)=>x.length>0&&s.indexOf(x)>=0&&s.indexOf(x)===s.lastIndexOf(x);
type Candidate={x:number;y:number;score:number;box:Box;clearance:number};
type CompactCard={kind:string;width:number;height:number};
export type CompactUnresolvedRailGeometry={zones:Readonly<Record<string,Box>>;physicalAndFixedBlockers:readonly Box[];target:CompactCard;partner?:CompactCard&{originalCard:Box}};
const boxValid=(b:Box)=>b.length===4&&b.every(Number.isFinite)&&b[0]<b[2]&&b[1]<b[3];
/** Finite deterministic card-only source geometry solver. Try one unresolved
 * zone first, then at most one explicitly identified neighbouring card. Input
 * blockers are never inferred from unknown products or arbitrary unsupported
 * SVG. Source admission and exact schedule retention remain external guards. */
export function solveCompactUnresolvedRailCardsV1(input:CompactUnresolvedRailGeometry){
 const {zones:z,physicalAndFixedBlockers:blockers,target,partner}=input;
 if(Object.keys(z).length>12||blockers.length>512||!Object.values(z).every(boxValid)||!blockers.every(boxValid)||!blockers.length||!z[target.kind]||partner&&(!z[partner.kind]||partner.kind===target.kind||!boxValid(partner.originalCard)))return fail('audited-geometry-hold');
 const validCard=(c:CompactCard)=>Number.isFinite(c.width)&&Number.isFinite(c.height)&&c.width>=44&&c.width<=160&&c.height>=22&&c.height<=40;
 if(!validCard(target)||partner&&!validCard(partner))return fail('card-size-hold');
 let visits=0;const options=(card:CompactCard,extra:readonly Box[])=>{
  const bounds=z[card.kind]!,cx=(bounds[0]+bounds[2])/2,cy=(bounds[1]+bounds[3])/2,out:Candidate[]=[];
  for(let y=Math.ceil(bounds[1]+2.8);y+card.height<=bounds[3]-2.8;y++)for(let x=Math.ceil(bounds[0]+2.8);x+card.width<=bounds[2]-2.8;x++){
   if(++visits>60000)throw Error('source-search-budget');
   const b:Box=[x,y,x+card.width,y+card.height];
   if(Object.entries(z).some(([id,v])=>id!==card.kind&&!inside(b,v,2.8)&&gap(b,expand(v,.8))<2))continue;
   const clearance=Math.min(...blockers.map(v=>gap(b,v)));if(clearance<2||extra.some(v=>gap(b,v)<4))continue;
   out.push({x,y,box:b,clearance,score:Math.hypot(x+card.width/2-cx,y+card.height/2-cy)});
  }
  return out.sort((a,b)=>a.score-b.score||a.y-b.y||a.x-b.x);
 };
 try{
  const single=options(target,partner?[partner.originalCard]:[]);
  if(single.length)return{ok:true as const,mode:'one' as const,target:single[0]!,targetCandidateCount:single.length,partner:null,partnerCandidateCount:0};
  if(!partner)return fail('no-legal-internal-card');
  const first=options(partner,[]),second=options(target,[]);let best:{target:Candidate;partner:Candidate;score:number}|null=null,pairs=0;
  for(const a of first)for(const b of second){
   if(++pairs>250000)throw Error('pair-search-budget');if(gap(a.box,b.box)<4)continue;
   const score=a.score+b.score;
   const seq=[a.y,a.x,b.y,b.x],prev=best?[best.partner.y,best.partner.x,best.target.y,best.target.x]:[];
   const firstDifferent=seq.findIndex((v,i)=>v!==prev[i]);
   const preferred=!best||score<best.score||(score===best.score&&firstDifferent>=0&&seq[firstDifferent]!<prev[firstDifferent]!);
   if(preferred)best={partner:a,target:b,score};
  }
  return best?{ok:true as const,mode:'two' as const,target:best.target,targetCandidateCount:second.length,partner:best.partner,partnerCandidateCount:first.length}:fail('no-legal-two-card-solution');
 }catch(e){return fail(e instanceof Error?e.message:'solver-hold')}
}
export function solveAuditedMugiUnresolvedFacadeRailV1(){
 // Prior actual sparse-hatch source had the exact same 49/52 root child
 // serializations as ordinary here (only metadata/defs/reference-footer differ).
 // 222 independently scanned source blockers; 31 relevant to these two
 // rectangular source zones. All 191 others are outside the audited region.
 return solveCompactUnresolvedRailCardsV1({zones,physicalAndFixedBlockers:relevant,target:{kind:'entrance',width:67,height:22},partner:{kind:'sales',width:58,height:22,originalCard:[322.50666666666666,549.5416666666667,478.8266666666667,596.2916666666667]}});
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

export async function buildCompactUnresolvedFacadeRailReferenceV1(doc:FloorplanDocument,levelId:string){
 const snap=captureCanonicalDocument(doc);if(!snap)return fail('canonical-source-hold');
 try{
  const ordinary=buildPlanSvg(doc,{levelId,drawingScaleMode:'jis',respectLayerVisibility:false}),initial=await recoverySha(ordinary);
  const still=()=>{const p=captureCanonicalDocument(doc);return !!p&&p.canonicalText===snap.canonicalText&&p.ownShapeText===snap.ownShapeText};
  if(!still())return fail('source-changed');
  const unresolved=[...ordinary.matchAll(/data-facade-rail-repair="unresolved"/g)];
  if(unresolved.length===0)return{ok:true as const,svg:ordinary,sourceSHA256:initial,outputSHA256:initial,noOpControl:true,changedZoneCount:0,ordinarySourceUnchanged:true,sourceScheduleUnchanged:true,publicExport:false,physicalAdmission:false};
  // Only this exact source geometry adapter is admitted for the first pilot.
  // A 34-zone dense reference, or any new unresolved source, holds no output.
  if(unresolved.length!==1||initial!==SOURCE||doc.project.id!=='fictional-bakery-mugi-20261227'||levelId!=='level_ground'||doc.zones.length!==7||doc.levels.length!==1||doc.underlays.length!==0)return fail('unresolved-source-geometry-not-audited');
  const sales=doc.zones[2]!,entrance=doc.zones[5]!;
  if(sales.kind!=='sales'||sales.name!=='売場 customer'||entrance.kind!=='entrance'||entrance.name!=='出入口 entrance')return fail('native-zone-authority-hold');
  if(!once(ordinary,OLD3)||!once(ordinary,OLD6)||!once(ordinary,'data-source-name="売場 customer"')||!once(ordinary,'data-source-name="出入口 entrance"')||!ordinary.includes('19.2㎡')||!ordinary.includes('6.5×2.95m')||!ordinary.includes('4.0㎡')||!ordinary.includes('2.2×1.8m'))return fail('source-zone-schedule-grammar-hold');
  const result=solveAuditedMugiUnresolvedFacadeRailV1();if(!result.ok)return result;
  // Optional partner was needed in prior exact conservative geometry audit;
  // reject any unexpected solution drift before producing altered source.
  if(result.mode!=='two'||result.partner.x!==348||result.partner.y!==548||result.target.x!==412||result.target.y!==576||result.partnerCandidateCount!==2075||result.targetCandidateCount!==22)return fail('source-solver-exact-witness-hold');
  const c3=frame(result.partner,3,14.75,'3 売場','3. 売場 customer','19.2㎡ / 6.5×2.95m'),c6=frame(result.target,6,14,'6 出入口','6. 出入口 entrance','4.0㎡ / 2.2×1.8m');
  const edits:[string,string][]=[
   [OLD3,c3],[OLD6,c6],
   ['data-drafting-profile="jis-aligned" data-drawing-profile="a3-jis-plan"','data-drafting-profile="reference-only" data-drawing-profile="'+PROFILE+'" data-source-ordinary-svg-sha256="'+initial+'"'],
   ['data-drawing-identity="'+SOURCE_ID+'"','data-drawing-identity="'+SOURCE_ID+':'+PROFILE+'" data-source-ordinary-drawing-identity="'+SOURCE_ID+'"']
  ];
  let svg=ordinary;
  for(const[a,b]of edits){if(!once(svg,a)||svg.includes(b))return fail('source-edit-anchor-hold');svg=svg.replace(a,()=>b)}
  let inverse=svg;for(const[a,b]of [...edits].reverse()){if(!once(inverse,b))return fail('source-inverse-anchor-hold');inverse=inverse.replace(b,()=>a)}
  if(inverse!==ordinary||await recoverySha(inverse)!==SOURCE||!still())return fail('source-inverse-hold');
  const outputSHA256=await recoverySha(svg);if(!still())return fail('source-changed');
  return{ok:true as const,svg,sourceSHA256:initial,outputSHA256,edits,chosen:result,noOpControl:false,changedZoneCount:2,ordinarySourceUnchanged:true,sourceScheduleUnchanged:true,openingTagsUnchanged:true,ceilingHatchUnchanged:true,publicExport:false,physicalAdmission:false,jisCertification:false,wholeDrawingSetComplete:false};
 }catch(e){return fail(e instanceof Error?e.message:'compact-reference-hold')}
}
