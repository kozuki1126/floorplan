// Actual raw GLB BIN triangle-only technical projection, no invented geometry or Blender studio.
const {A,dv,ascii,utf8,sha256}=T;
function decode(blob){
 const v=dv(blob),n=v.getUint32(12,true),j=JSON.parse(utf8(blob.subarray(20,20+n))),b=dv(blob.subarray(28+n)),out=[];
 const accessor=(i)=>{const a=j.accessors[i],w=j.bufferViews[a.bufferView],ar=a.type==='VEC3'?3:1,sz=a.componentType===5123?2:4,start=(w.byteOffset??0)+(a.byteOffset??0);return Array.from({length:a.count},(_,k)=>Array.from({length:ar},(_,z)=>a.componentType===5126?b.getFloat32(start+(k*ar+z)*sz,true):a.componentType===5123?b.getUint16(start+(k*ar+z)*sz,true):b.getUint32(start+(k*ar+z)*sz,true)));};
 for(const node of j.nodes.slice(0,-1)){const p=j.meshes[node.mesh].primitives[0],pos=accessor(p.attributes.POSITION).map(([x,y,z])=>[x*1000,-z*1000,y*1000]),ix=accessor(p.indices).map(x=>x[0]);for(let k=0;k<ix.length;k+=3)out.push({role:node.name,p:ix.slice(k,k+3).map(i=>pos[i])});}A(out.length===1700,'near tris');return out;}
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),norm=a=>a.map(v=>v/Math.hypot(...a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]);
const f=x=>x.toFixed(2), colors={basin:[217,225,225],back:[225,232,232],wings:[202,215,217],rim_cover:[95,119,125]};
function project(blob,receipt){
 A(receipt.status==='PASS_ALTERNATE_HOSTED_V8_ALL_3_LOD_RAW_REFERENCE_ONLY'&&receipt.rows[0].actual.sha256===sha256(blob),'verified actual source only');
 const ts=decode(blob);
 const views=[{name:'FRONT',right:[-1,0,0],up:[0,0,1],near:[0,1,0],x:24,y:136,dimX:'W 560 mm',dimY:'H 630 mm'},{name:'RIGHT',right:[0,1,0],up:[0,0,1],near:[1,0,0],x:428,y:136,dimX:'D 460 mm',dimY:'H 630 mm'},{name:'TOP',right:[1,0,0],up:[0,1,0],near:[0,0,1],x:832,y:136,dimX:'W 560 mm',dimY:'D 460 mm'},{name:'ISOMETRIC',right:norm([-1,1,0]),up:norm([-1,-1,2]),near:norm([1,1,1]),x:1236,y:136,dimX:'',dimY:''}];
 const W=1660,H=650,scale=.37,pal={background:'#111c25',card:'#1c2a36',line:'#6e8a98',text:'#edf2f3',accent:'#92d8cb',dim:'#a1bdc6'};
 let s='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><rect width="100%" height="100%" fill="'+pal.background+'"/><g font-family="DejaVu Sans,Arial,sans-serif" fill="'+pal.text+'">';
 const text=(x,y,str,size=20,fill=pal.text,anchor='start')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'" text-anchor="'+anchor+'">'+str+'</text>';
 s+=text(24,43,'LIXIL S-202A / BW1  |  Actual Blender GLB geometry',31)+text(24,76,'Bare, unmounted ceramic reference  •  W560 × D460 × H630 mm  •  Hosted independent binary verification',21,pal.accent)+text(24,108,'3 LOD: 1,700 / 868 / 452 triangles  |  4 draws each  |  75 geometry rays  |  Source dimensions only',20,pal.dim);
 for(const v of views){
  const pp=ts.map(t=>({...t,p2:t.p.map(p=>[dot(p,v.right),dot(p,v.up),dot(p,v.near)])})),all=pp.flatMap(t=>t.p2),a=[Math.min(...all.map(p=>p[0])),Math.min(...all.map(p=>p[1]))],b=[Math.max(...all.map(p=>p[0])),Math.max(...all.map(p=>p[1]))],cx=v.x+190,cy=v.y+195,tx=x=>cx+(x-(a[0]+b[0])/2)*scale,ty=y=>cy-(y-(a[1]+b[1])/2)*scale;
  s+='<rect x="'+v.x+'" y="'+v.y+'" width="386" height="392" rx="14" fill="'+pal.card+'" stroke="#425764"/>'+text(v.x+17,v.y+29,v.name,18,pal.accent);
  pp.sort((p,q)=>p.p2.reduce((sum,x)=>sum+x[2],0)-q.p2.reduce((sum,x)=>sum+x[2],0));
  for(const t of pp){const n=norm(cross(sub(t.p[1],t.p[0]),sub(t.p[2],t.p[0])));if(dot(n,v.near)<=1e-8)continue;const shade=.74+.26*Math.max(0,dot(n,norm([.2,.6,1]))),col=colors[t.role].map(x=>Math.round(x*shade)),pts=t.p2.map(p=>f(tx(p[0]))+','+f(ty(p[1]))).join(' ');s+='<polygon points="'+pts+'" fill="rgb('+col.join(',')+')" stroke="#263b43" stroke-opacity=".28" stroke-width=".25"/>';}
  const line=(x1,y1,x2,y2)=>'<line x1="'+f(x1)+'" y1="'+f(y1)+'" x2="'+f(x2)+'" y2="'+f(y2)+'" stroke="'+pal.dim+'" stroke-width="1.2"/>';
  if(v.dimX){const l=tx(a[0]),r=tx(b[0]),bottom=ty(a[1]),y=bottom+26;s+=line(l,bottom+3,l,y+6)+line(r,bottom+3,r,y+6)+line(l,y,r,y)+text((l+r)/2,y+19,v.dimX,16,pal.dim,'middle');}
  if(v.dimY){const top=ty(b[1]),bottom=ty(a[1]),r=tx(b[0]),x=r+23;s+=line(r+3,top,x+6,top)+line(r+3,bottom,x+6,bottom)+line(x,top,x,bottom)+('<text x="'+f(x+14)+'" y="'+f((top+bottom)/2)+'" font-size="14" fill="'+pal.dim+'" text-anchor="middle" transform="rotate(-90 '+f(x+14)+' '+f((top+bottom)/2)+')">'+v.dimY+'</text>');}
 }
 s+=text(24,568,'Technical projection from the verified original Near GLB BIN positions and triangle indices; not a studio render.',19,pal.accent)+text(24,597,'No wall mounting, support, faucet, trap or piping shown. Exact appearance, installation, physical fit and operation remain HOLD.',18)+text(24,625,'Original Python verification: two resource pre-gate HOLDs. Alternate hosted V8 raw reference verification: PASS. No native registry / price.',17,pal.dim)+'</g></svg>';
 return {svg:s,sourceSHA256:sha256(blob),triangleCount:ts.length,views:views.map(v=>v.name),kind:'ACTUAL_GLB_TECHNICAL_PROJECTION_NOT_STUDIO_RENDER',physicalFit:false,visualAdmission:false};
}
return project;
