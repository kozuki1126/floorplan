import fs from 'node:fs';import {createHash} from 'node:crypto';
const canonical=x=>Array.isArray(x)?x.map(canonical):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
const neutral={template:'work',projection:'perspective',layers:{spaces:true,walls:true,openings:true,ceilings:false,fixtures:true,obstacles:true,annotations:true,underlays:true},sectionBox:{enabled:false,minX:-1000,maxX:1000,minY:-1000,maxY:1000,minZ:-1000,maxZ:1000},showShadows:true,showEdges:true,showGrid:true,exposure:1};
for (const p of process.argv.slice(2)){
 const raw=fs.readFileSync(p),d=JSON.parse(raw);
 if(d.app!=='floorplan'||d.version!==4)throw Error('native v4 required');
 const text=JSON.stringify(canonical({...d,updatedAt:'1970-01-01T00:00:00.000Z',viewSettings:neutral}),null,2);
 console.log(JSON.stringify({path:p,nativeSha:createHash('sha256').update(raw).digest('hex'),rawCanonicalSha:createHash('sha256').update(text).digest('hex'),canonicalByteLength:Buffer.byteLength(text),scope:'independent raw v4 canonical profile; actual parseDocument must match'}));
}
