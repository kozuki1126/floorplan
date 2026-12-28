#!/usr/bin/env node
// Closed-plan reference only; no write, mesh, operation, doorway, physical clearance or certification.
const fs=require('node:fs'),crypto=require('node:crypto');
const raw=fs.readFileSync(process.argv[2]),planRaw=fs.readFileSync(process.argv[3]);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const need=(x,m)=>{if(!x)throw Error(m)};
need(sha(raw)==='6d79768dc06785927d97f591312f07176808b032731319db66b648f87de9b244','exact native source');
const d=JSON.parse(raw),p=JSON.parse(planRaw),s=p.shots[0],k=s.position.keys;
need(d.version===4&&d.fixtures.length===31&&d.walls.length===2&&d.openings.length===4&&d.obstacles.length===0&&d.project.frontage===9&&d.project.depth===11.5,'source inventory');
need(p.source.sha256==='641ed633a374cdc409e2581ef3ec1819cd9811e68464cd37e5dd1c2f96a3826d'&&p.shots.length===1&&s.durationSeconds===8&&p.frameRate===24&&s.eyeHeightMm===1620&&s.lens.focalLengthMm===24,'plan profile');
need(JSON.stringify(k)==='[{"timeSeconds":0,"xMm":5050,"yMm":10200},{"timeSeconds":5,"xMm":5050,"yMm":6500},{"timeSeconds":8,"xMm":3550,"yMm":5400}]','exact key path');
const rects=d.fixtures.map(f=>{need(f.rotation===0||f.rotation===180,'rotation unknown');return{id:f.id,x:f.x*1000,y:f.y*1000,X:(f.x+f.width)*1000,Y:(f.y+f.depth)*1000}});
const pt=(x,y,r)=>Math.hypot(Math.max(r.x-x,0,x-r.X),Math.max(r.y-y,0,y-r.Y));
const along=(a,b,x,y)=>{const dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-(a[0]+t*dx),y-(a[1]+t*dy))};
const segRect=(a,b,r)=>{let lo=0,hi=1;for(const [u,v,m,M] of [[a[0],b[0],r.x,r.X],[a[1],b[1],r.y,r.Y]]){const delta=v-u;if(delta===0){if(u<m||u>M){lo=2;break}}else{const t=(m-u)/delta,z=(M-u)/delta;lo=Math.max(lo,Math.min(t,z));hi=Math.min(hi,Math.max(t,z))}}if(lo<=hi)return 0;return Math.min(pt(...a,r),pt(...b,r),...[[r.x,r.y],[r.x,r.Y],[r.X,r.y],[r.X,r.Y]].map(q=>along(a,b,...q)))};
const P=k.map(z=>[z.xMm,z.yMm]),segmentMin=P.slice(1).map((b,i)=>{let rows=rects.map(r=>({id:r.id,distanceMm:segRect(P[i],b,r)})).sort((x,y)=>x.distanceMm-y.distanceMm);return{segment:i,from:P[i],to:b,lengthMm:Math.hypot(b[0]-P[i][0],b[1]-P[i][1]),nearest:rows[0]}});
let mn=Infinity,witness,maxStep=0,prev=null;
for(let i=0;i<=192;i++){const t=i/24,j=t<=5?0:1,u=(t-k[j].timeSeconds)/(k[j+1].timeSeconds-k[j].timeSeconds),z=u*u*(3-2*u),b=P[j],c=P[j+1],x=b[0]+z*(c[0]-b[0]),y=b[1]+z*(c[1]-b[1]);need(x>0&&x<9000&&y>0&&y<11500,'inside footprint');if(prev)maxStep=Math.max(maxStep,Math.hypot(x-prev[0],y-prev[1]));prev=[x,y];for(const r of rects){const n=pt(x,y,r);if(n<mn){mn=n;witness={frameIncludingEndpoint:i,xMm:x,yMm:y,nearestFixtureId:r.id}}}}
need(segmentMin.every(x=>x.nearest.distanceMm>0)&&mn>0,'closed AABB intersects');
const receipt={terminal:'CONTEXT_8S_PLAN_CLOSED_AABB_REFERENCE_PASS_ONLY',nativeSha256:sha(raw),planSha256:sha(planRaw),canonicalSha256:p.source.sha256,fixtureCount:d.fixtures.length,wallCount:d.walls.length,openingCount:d.openings.length,frameCount:192,endpointNotRendered:true,closedPlanSamplesIncludingEndpoint:193,segmentMin,closedAabbMinSampleMm:mn,closedAabbMinWitness:witness,maxSampleStepMm:maxStep,routeLengthMm:segmentMin.reduce((v,x)=>v+x.lengthMm,0),wallReference:{frontInnerY:11420,startInsideMarginMm:1220,kitchenFrontInnerCustomerY:3295,endCustomerSideGapMm:2105,openingCrossed:false},camera:{eyeHeightMm:1620,focalLengthMm:24,nearClipMm:50},status:'HOLD_ACTUAL_MESH_CAMERA_RAYS_AND_HIGH_QUALITY_SOURCE_PENDING',disclaimer:'No actual 3D/BVH, no visibility/operation/safety/door/installation claim. Closed static fixtures only; no semantic planning zone as physical object, no source modifications.'};
console.log(JSON.stringify(receipt,null,2));
