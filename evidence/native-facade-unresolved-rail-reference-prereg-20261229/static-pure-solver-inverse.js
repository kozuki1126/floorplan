const fs=require('fs'),crypto=require('crypto'),{stripTypeScriptTypes}=require('node:module');
const H=b=>crypto.createHash('sha256').update(b).digest('hex');
const input=fs.readFileSync('/tmp/a3-worker-raster-parity-v2-b/ordinary.svg','utf8');
const source=fs.readFileSync(process.argv[2],'utf8');
const head=source.slice(source.indexOf('const SOURCE='),source.indexOf('export async function buildCompactUnresolvedFacadeRailReferenceV1')).replace(/export /g,'');
const x=Function(stripTypeScriptTypes(head,{mode:'transform'})+'\nreturn {chosen:solveAuditedMugiUnresolvedFacadeRailV1(),OLD3,OLD6,frame,SOURCE,SOURCE_ID,PROFILE};')();
if(H(input)!==x.SOURCE||!x.chosen.ok||x.chosen.mode!=='two')throw Error('source or solver');
const v=x.chosen,edits=[[x.OLD3,x.frame(v.partner,3,14.75,'3 売場','3. 売場 customer','19.2㎡ / 6.5×2.95m')],[x.OLD6,x.frame(v.target,6,14,'6 出入口','6. 出入口 entrance','4.0㎡ / 2.2×1.8m')],['data-drafting-profile="jis-aligned" data-drawing-profile="a3-jis-plan"','data-drafting-profile="reference-only" data-drawing-profile="'+x.PROFILE+'" data-source-ordinary-svg-sha256="'+x.SOURCE+'"'],['data-drawing-identity="'+x.SOURCE_ID+'"','data-drawing-identity="'+x.SOURCE_ID+':'+x.PROFILE+'" data-source-ordinary-drawing-identity="'+x.SOURCE_ID+'"']];
let out=input;for(const[a,b]of edits){if(out.split(a).length!==2||out.includes(b))throw Error('old exact source edit');out=out.replace(a,b)}
let back=out;for(const[a,b]of [...edits].reverse()){if(back.split(b).length!==2)throw Error('inverse anchor');back=back.replace(b,a)}
if(back!==input)throw Error('inverse');
if(v.partnerCandidateCount!==2075||v.targetCandidateCount!==22||v.partner.x!==348||v.partner.y!==548||v.target.x!==412||v.target.y!==576)throw Error('solver exact');
console.log(JSON.stringify({terminal:'ACTUAL_SMALL_PURE_SOLVER_AND_STATIC_REFERENCE_INVERSE_PASS_ONLY',sourceCandidateSHA:H(source),actualOriginalSVGsha:H(input),predictedReferenceSvgSHA:H(out),predictedBytes:Buffer.byteLength(out),exactInverse:true,chosen:v,sourceParserNotExecuted:true,actualSvgRendererNotExecuted:true,actualRasterNotExecuted:true,defaultSourceUnchanged:true},null,2));
