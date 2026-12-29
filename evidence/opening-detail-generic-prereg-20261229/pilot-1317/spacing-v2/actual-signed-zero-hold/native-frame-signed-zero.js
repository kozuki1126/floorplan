const fs=require('fs'),crypto=require('crypto');
const path='/tmp/generic-opening-detail-1317-source-actual/cases/';
const H=b=>crypto.createHash('sha256').update(b).digest('hex');
const expected={atelier:['rows.0.normal.0','rows.1.normal.0','rows.2.normal.0','rows.3.normal.0'],mugi:['rows.0.normal.0','rows.1.normal.0','rows.2.normal.0','rows.4.normal.0','rows.5.normal.0']},out=[];
for(const id of Object.keys(expected)){
 const raw=fs.readFileSync(path+id+'/input.floorplan.json'),manifest=fs.readFileSync(path+id+'/reference-manifest.json');
 const d=JSON.parse(raw),m=JSON.parse(manifest),paths=[];
 for(let i=0;i<d.openings.length;i++){
  const o=d.openings[i],w=d.walls.find(z=>z.id===o.hostWallId),dx=w.end.x-w.start.x,dy=w.end.y-w.start.y,L=Math.hypot(dx,dy),normal=[-dy/L,dx/L],tangent=[dx/L,dy/L];
  for(let j=0;j<2;j++){if(Object.is(normal[j],-0))paths.push('rows.'+i+'.normal.'+j);if(Object.is(tangent[j],-0))paths.push('rows.'+i+'.tangent.'+j);}
  if(JSON.stringify(normal)!==JSON.stringify(m.rows[i].normal)||JSON.stringify(tangent)!==JSON.stringify(m.rows[i].tangent))throw Error('serialized normal/tangent mismatch');
 }
 if(JSON.stringify(paths)!==JSON.stringify(expected[id]))throw Error('signed-zero roster mismatch');
 out.push({id,rawSHA:H(raw),priorManifestSHA:H(manifest),signedZeroPaths:paths,normalTangentPriorJSONExact:true});
}
const hold=fs.readFileSync('/tmp/generic-opening-detail-1317-v2-actual.log');if(H(hold)!=='5ecf3aafdea26d0f67affae0c4e223c97f637c8e4d08b6f00de2d37713eedac7')throw Error('hold changed');
console.log(JSON.stringify({terminal:'SIGNED_ZERO_NATIVE_HOST_FRAME_READ_ONLY_PROOF',cases:out,originalHoldSHA:H(hold),actualV3WorkerExecuted:false},null,2));
