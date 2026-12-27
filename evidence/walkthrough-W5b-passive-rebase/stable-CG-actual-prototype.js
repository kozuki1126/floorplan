const fs=require('node:fs'),crypto=require('node:crypto'),JSZip=require('/tmp/W5b-PASSIVE-v3-source/node_modules/jszip');
const H=b=>crypto.createHash('sha256').update(b).digest('hex'),check=(v,m)=>{if(!v)throw Error(m)},int=x=>Number.isSafeInteger(x)&&x>=0;
const allowed=new Set(['KHR_texture_transform','EXT_materials_bump','KHR_materials_specular','KHR_materials_clearcoat','KHR_materials_transmission','KHR_materials_volume','KHR_materials_anisotropy','KHR_materials_emissive_strength']);
function unpack(raw){check(raw.length>=28&&raw.toString('ascii',0,4)==='glTF'&&raw.readUInt32LE(4)===2&&raw.readUInt32LE(8)===raw.length,'header');const n=raw.readUInt32LE(12);check(n%4===0&&raw.readUInt32LE(16)===0x4e4f534a&&20+n+8<=raw.length,'json chunk');const m=raw.readUInt32LE(20+n);check(m%4===0&&raw.readUInt32LE(24+n)===0x004e4942&&28+n+m===raw.length,'bin chunk');const jraw=raw.subarray(20,20+n),j=JSON.parse(jraw.toString('utf8')),encoded=Buffer.from(JSON.stringify(j),'utf8');check(encoded.length<=n&&n-encoded.length<=3&&jraw.subarray(0,encoded.length).equals(encoded)&&jraw.subarray(encoded.length).every(x=>x===32),'json original serialization');return {j,bin:raw.subarray(28+n)}}
function encode(j,bin){let jb=Buffer.from(JSON.stringify(j),'utf8');const n=(jb.length+3)&~3;const out=Buffer.alloc(28+n+bin.length);out.write('glTF',0,'ascii');out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8);out.writeUInt32LE(n,12);out.writeUInt32LE(0x4e4f534a,16);jb.copy(out,20);out.fill(32,20+jb.length,20+n);out.writeUInt32LE(bin.length,20+n);out.writeUInt32LE(0x004e4942,24+n);bin.copy(out,28+n);return out}
function stable(raw){const {j,bin}=unpack(raw);check(j.asset?.version==='2.0'&&Array.isArray(j.scenes)&&Array.isArray(j.nodes)&&Array.isArray(j.bufferViews),'profile');const roots=j.scenes[j.scene??0]?.nodes;check(Array.isArray(roots)&&roots.length===1&&j.nodes[roots[0]]?.extras?.cgExport?.version===1&&j.nodes[roots[0]].extras.exportQuality==='detailed'&&j.nodes[roots[0]].extras.viewportIndependent===true,'CG only');
 for(const k of ['extensionsUsed','extensionsRequired'])check(j[k]===undefined||(Array.isArray(j[k])&&j[k].every(x=>allowed.has(x))),'unknown extension '+k);
 check(Array.isArray(j.buffers)&&j.buffers.length===1&&j.buffers[0].uri===undefined&&int(j.buffers[0].byteLength)&&j.buffers[0].byteLength<=bin.length&&bin.length-j.buffers[0].byteLength<=3,'buffer');
 const views=j.bufferViews;let end=0;for(const v of views){check(v&&v.buffer===0&&int(v.byteOffset??0)&&int(v.byteLength)&&v.byteLength>0&&(v.byteOffset??0)%4===0&&v.byteLength%4===0&&(v.byteOffset??0)===end,'view range');end+=v.byteLength}check(end===j.buffers[0].byteLength,'buffer coverage');
 const imgs=j.images??[];check(Array.isArray(imgs),'images');for(const v of imgs)check(v&&v.uri===undefined&&int(v.bufferView)&&v.bufferView<views.length&&['image/png','image/jpeg'].includes(v.mimeType),'image embedded profile');
 const order=[...new Set(imgs.map(x=>x.bufferView))],owned=new Set(order);
 function scan(x,path=[]){if(!x||typeof x!=='object')return;for(const [k,v]of Object.entries(x)){const p=[...path,k];if(k==='uri')check(false,'uri');if(k==='extensions'){check(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).every(e=>allowed.has(e)),'unknown extension object')}if(k==='bufferView'){check(int(v)&&v<views.length,'invalid reference');if(owned.has(v))check(p.length===3&&p[0]==='images'&&p[2]==='bufferView'&&int(Number(p[1])),'shared image view')}if(k==='bufferViews')check(p.length===1,'unknown bufferViews reference');scan(v,p)}}
 scan(j);
 if(!order.length)return {raw,order,changed:false};
 const first=Math.min(...order);check(order.length===views.length-first&&Array.from({length:order.length},(_,i)=>first+i).every(i=>owned.has(i)),'not exclusive image suffix');
 for(const i of order){check(Object.keys(views[i]).sort().join(',')==='buffer,byteLength,byteOffset','image view keys')}
 const canonical=order.every((v,i)=>v===first+i);if(canonical)return {raw,order,changed:false};
 const map=new Map(),outputBin=Buffer.alloc(bin.length),prefix=views[first].byteOffset;bin.copy(outputBin,0,0,prefix);let offset=prefix;const old=views.slice();
 order.forEach((v,i)=>{const target=first+i,src=old[v];map.set(v,target);bin.copy(outputBin,offset,src.byteOffset,src.byteOffset+src.byteLength);views[target]={...src,byteOffset:offset};offset+=src.byteLength});
 check(offset===end,'suffix total');bin.copy(outputBin,end,end);
 for(const image of imgs)image.bufferView=map.get(image.bufferView);
 return {raw:encode(j,outputBin),order,changed:true};
}
(async()=>{
 const base='/tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B',a=fs.readFileSync(base+'/direct-include-registered.glb'),z=await JSZip.loadAsync(fs.readFileSync(base+'/package-include-registered.zip')),b=await z.file('scene.cg.glb').async('nodebuffer');
 const paths=[base+'/direct-include-registered.glb','/tmp/W5b-PASSIVE-v3-390-B-mobile-stay-three-v8/B/direct-omit-cutaway.glb','/tmp/cg-passive-ceiling-MUGI-v2-actual/B/cg-passive.glb','/tmp/cg-passive-ceiling-MUGI-v2-actual/B/cg-legacy.glb'];
 const results=paths.map(p=>{const raw=fs.readFileSync(p),v=stable(raw);return {path:p,input:H(raw),normalized:H(v.raw),exact:raw.equals(v.raw),order:v.order,changed:v.changed}});
 const aa=stable(a),bb=stable(b);check(aa.raw.equals(bb.raw),'pair canonical exact');check(stable(bb.raw).raw.equals(bb.raw),'idempotent');
 const tests=[];for(const [name,mut]of [
 ['accessor-image-share',j=>{j.accessors[0].bufferView=j.images[0].bufferView}],
 ['sparse-image-share',j=>{j.accessors[0].sparse={count:1,indices:{bufferView:j.images[0].bufferView,componentType:5123},values:{bufferView:j.accessors[0].bufferView}}}],
 ['unknown-extension',j=>{j.extensionsUsed.push('KHR_draco_mesh_compression')}],
 ['unknown-extension-object',j=>{j.extensions={FAKE_ref:{view:j.images[0].bufferView}}}],
 ['external-image-uri',j=>{j.images[0].uri='https://invalid.example/a.png'}],
 ['invalid-image-index',j=>{j.images[0].bufferView=j.bufferViews.length}],
 ['interleaved-image-view',j=>{j.images[0].bufferView=0}],
 ['overlap-offset',j=>{j.bufferViews[j.images[0].bufferView].byteOffset-=4}],
 ['image-view-target',j=>{j.bufferViews[j.images[0].bufferView].target=34962}],
 ['ordinary-no-cg',j=>{delete j.nodes[j.scenes[j.scene].nodes[0]].extras.cgExport}]
 ]){let {j,bin}=unpack(a);mut(j);let failure=null;try{stable(encode(j,bin))}catch(e){failure=e.message}check(failure,name+' not rejected');tests.push({name,failClosed:failure})}
 console.log(JSON.stringify({scope:'Read-only Node source algorithm prototype on actual raw fixtures, no runtime source modification; strict original HOLD retained',results,pair:{direct:H(a),pack:H(b),canonicalDirect:H(aa.raw),canonicalPackage:H(bb.raw),exact:aa.raw.equals(bb.raw),directUnchanged:a.equals(aa.raw),packageChanged:bb.changed,idempotent:true},tests},null,2));
})().catch(e=>{console.error(e);process.exit(1)});
