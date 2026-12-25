// Build unbundled, CPU-only Canvas benchmark JS from exact function declarations.
// No application build, no WebGL. This generator writes scratch files only.
import fs from 'node:fs';
import path from 'node:path';
import {stripTypeScriptTypes} from 'node:module';
import {createHash} from 'node:crypto';
const [a,b,dir]=process.argv.slice(2); if(!a||!b||!dir)throw Error('usage: node prepare.mjs BASE/threeMaterials.ts CANDIDATE/threeMaterials.ts OUTPUT_NEW_DIR');
const sources={A:a,B:b};
const hash=s=>createHash('sha256').update(s).digest('hex');
function fn(src,name){const start=src.indexOf('function '+name+'(');if(start<0)throw Error(name);let i=src.indexOf('{',start)+1,depth=1;for(;i<src.length&&depth;i++){if(src[i]==='{')depth++;else if(src[i]==='}')depth--;}if(depth)throw Error(name);return src.slice(start,i);}
const common=['createFloorCanvases','paintConcrete','paintOak','paintTerrazzo','paintTile','heightToNormalCanvas','makeCanvas','getContext','makeCanvasSeamless','blendTileEdges','setPixel','clampByte','hashString','seededRandom'];
fs.mkdirSync(dir,{recursive:false});const manifest={};
for (const [key,p]of Object.entries(sources)){
 const source=fs.readFileSync(p,'utf8');const names=common; if(hash(source)!==(key==='A'?'6660f1d71038fb67189fd12ccdcb01620e92cf29e240d77213d8e245bafc4bfb':'f11437036bb27499009f4574dba94325c4161b7893457f09a8b142f2d0917024'))throw Error('source pin mismatch');
 const extracted=names.map(n=>fn(source,n)).join('\n');
 const typescript='const TEXTURE_SIZE = 512;\nconst floorCanvasCache = new Map();\n'+extracted;
 const js=stripTypeScriptTypes(typescript,{mode:'strip'});
 // Only harness capture/hash after measured call; no added instrumentation inside original/candidate function.
 const code=`(() => {\n${js}
 const roles=['color','height','normal','roughness'];
 const digest=async data=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(v=>v.toString(16).padStart(2,'0')).join('');
 window.canvasProbe=async finish=>{
   if(!['concrete','oak','terrazzo','dark-tile'].includes(finish))throw Error('invalid finish');
   if(floorCanvasCache.size)throw Error('use fresh page for true cold source generation');
   const stages=[]; const t=performance.now(),maps=createFloorCanvases(finish,${key==='B'?'phase=>stages.push(phase)':'undefined'}),coldMs=performance.now()-t;
   const wt=performance.now(),cached=createFloorCanvases(finish),warmMs=performance.now()-wt;
   if(cached!==maps)throw Error('unexpected cache identity');
   const rgba={};
   for(const r of roles){const c=maps[r],pixels=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height);rgba[r]={width:c.width,height:c.height,sha256:await digest(pixels.data)};}
   // Actual map preview for pixel/visual evidence; not a 3D render.
   document.body.style='margin:0;background:#131923;color:#eee;font:14px sans-serif;display:flex;gap:12px;flex-wrap:wrap';
   for(const r of roles){const h=document.createElement('div');h.textContent=r;h.appendChild(maps[r]);document.body.appendChild(h);}
   return {finish,coldMs,warmMs,stages,rgba,worldSize:maps.worldSize,bumpScale:maps.bumpScale,normalScale:maps.normalScale,cacheIdentity:true};
 };
})();\n`;
 const jsName=key+'.js';fs.writeFileSync(path.join(dir,jsName),code);fs.writeFileSync(path.join(dir,key+'.html'),`<!doctype html><meta charset="utf-8"><title>Floor Canvas byte exact ${key}</title><script src="${jsName}"></script>`);
 manifest[key]={sourceSha256:hash(source),extractedSha256:hash(extracted),jsSha256:hash(code),functionNames:names};
}
fs.writeFileSync(path.join(dir,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
