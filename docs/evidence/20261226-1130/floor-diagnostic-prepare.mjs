// Standalone exact Canvas source extraction. No application source modifications or WebGL.
// Run only when root authorizes tooling slot; this script does not launch a browser.
import {createRequire} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
const [sourcePath, outputDir, tsModule] = process.argv.slice(2);
if(!sourcePath||!outputDir||!tsModule) throw Error('Usage: node prepare-floor-diagnostic.mjs exact-threeMaterials.ts new-dir absolute/path/to/typescript');
const require=createRequire(import.meta.url), ts=require(resolve(tsModule));
const digest=s=>createHash('sha256').update(s).digest('hex');
const raw=readFileSync(sourcePath),source=raw.toString('utf8');
const expected='6660f1d71038fb67189fd12ccdcb01620e92cf29e240d77213d8e245bafc4bfb';
if(digest(raw)!==expected)throw Error('Exact current concrete source unavailable');
const ast=ts.createSourceFile(sourcePath,source,ts.ScriptTarget.ES2022,true,ts.ScriptKind.TS);
const vars=['TEXTURE_SIZE','floorCanvasCache'];
const functions=['createFloorCanvases','paintConcrete','paintOak','paintTerrazzo','paintTile','heightToNormalCanvas','makeCanvas','getContext','makeCanvasSeamless','blendTileEdges','setPixel','clampByte','hashString','seededRandom'];
const found=new Map();
for(const node of ast.statements){
 if(ts.isFunctionDeclaration(node)&&node.name&&functions.includes(node.name.text))found.set(node.name.text,node.getText(ast));
 if(ts.isVariableStatement(node))for(const decl of node.declarationList.declarations){if(ts.isIdentifier(decl.name)&&vars.includes(decl.name.text))found.set(decl.name.text,node.getText(ast));}
}
if(found.size!==vars.length+functions.length)throw Error('Source declaration missing');
for(const k of [...vars,...functions])if(!found.has(k))throw Error('Missing '+k);
const assemble=m=>[...vars,...functions].map(x=>m.get(x)).join('\n\n')+'\n';
const A=assemble(found),changed=new Map(found),edits=[];
function mark(name,needle,replacement){
 const s=changed.get(name);
 if(s.split(needle).length!==2)throw Error('Instrumentation anchor not unique: '+name+' / '+needle);
 changed.set(name,s.replace(needle,replacement));edits.push({name,needle,replacement});
}
// Only existing phase boundaries, not loops or function numerical kernels.
mark('createFloorCanvases','  const cached = floorCanvasCache.get(finish);',"  __mark('cache.check.begin');\n  const cached = floorCanvasCache.get(finish);\n  __mark('cache.check.end');");
mark('createFloorCanvases','  const color = makeCanvas();',"  __mark('floor.canvas.setup.begin');\n  const color = makeCanvas();");
mark('createFloorCanvases','  const random = seededRandom(hashString(`floorplan:${finish}`));',"  const random = seededRandom(hashString(`floorplan:${finish}`));\n  __mark('floor.canvas.setup.end');");
mark('createFloorCanvases','  floorCanvasCache.set(finish, result);',"  __mark('cache.commit.begin');\n  floorCanvasCache.set(finish, result);\n  __mark('cache.commit.end');");
mark('paintConcrete','  const colorImage = color.createImageData(TEXTURE_SIZE, TEXTURE_SIZE);',"  __mark('paint.image.allocate.begin');\n  const colorImage = color.createImageData(TEXTURE_SIZE, TEXTURE_SIZE);");
mark('paintConcrete','  for (let index = 0; index < colorImage.data.length; index += 4) {',"  __mark('paint.image.allocate.end');\n  __mark('paint.seed.pixels.begin');\n  for (let index = 0; index < colorImage.data.length; index += 4) {");
mark('paintConcrete','  color.putImageData(colorImage, 0, 0);',"  __mark('paint.seed.pixels.end');\n  __mark('paint.put3.begin');\n  color.putImageData(colorImage, 0, 0);");
mark('paintConcrete','  for (let i = 0; i < 46; i += 1) {',"  __mark('paint.put3.end');\n  __mark('paint.gradient46.begin');\n  for (let i = 0; i < 46; i += 1) {");
mark('paintConcrete','    color.fillRect(x - radius, y - radius, radius * 2, radius * 2);\n  }',"    color.fillRect(x - radius, y - radius, radius * 2, radius * 2);\n  }\n  __mark('paint.gradient46.end');");
mark('heightToNormalCanvas','  const source = getContext(heightCanvas).getImageData(0, 0, heightCanvas.width, heightCanvas.height);',"  __mark('normal.read.begin');\n  const source = getContext(heightCanvas).getImageData(0, 0, heightCanvas.width, heightCanvas.height);\n  __mark('normal.read.end');\n  __mark('normal.allocate.begin');");
mark('heightToNormalCanvas','  for (let y = 0; y < height; y += 1) {',"  __mark('normal.allocate.end');\n  __mark('normal.pixels.begin');\n  for (let y = 0; y < height; y += 1) {");
mark('heightToNormalCanvas','  normalContext.putImageData(normalImage, 0, 0);',"  __mark('normal.pixels.end');\n  __mark('normal.put.begin');\n  normalContext.putImageData(normalImage, 0, 0);\n  __mark('normal.put.end');");
mark('makeCanvasSeamless','  const context = getContext(canvas);',"  const seam = __seams++;\n  __mark('seam.'+seam+'.read.begin');\n  const context = getContext(canvas);");
mark('makeCanvasSeamless','  blendTileEdges(image.data, canvas.width, canvas.height, Math.max(4, Math.round(Math.min(canvas.width, canvas.height) * 0.0625)));',"  __mark('seam.'+seam+'.read.end-blend.begin');\n  blendTileEdges(image.data, canvas.width, canvas.height, Math.max(4, Math.round(Math.min(canvas.width, canvas.height) * 0.0625)));\n  __mark('seam.'+seam+'.blend.end-put.begin');");
mark('makeCanvasSeamless','  context.putImageData(image, 0, 0);',"  context.putImageData(image, 0, 0);\n  __mark('seam.'+seam+'.put.end');");
// All substitutions must be exactly invertible against original declarations.
const undo=new Map(changed);
for(const e of [...edits].reverse()){const s=undo.get(e.name);if(s.split(e.replacement).length!==2)throw Error('Reverse instrumentation mismatch');undo.set(e.name,s.replace(e.replacement,e.needle));}
if(assemble(undo)!==A)throw Error('Instrumentation altered source body');
const B=assemble(changed);
const prefix="let __marks: Array<{name:string,ms:number}>=[];let __seams=0;function __mark(name:string){if(__marks.length>=40)throw Error('bounded phase marks');__marks.push({name,ms:performance.now()});}\n";
const harness=(marking)=>`\nexport async function runCold(){if(floorCanvasCache.size!==0)throw Error('not a fresh cold realm');__marks=[];__seams=0;const t0=performance.now();const result=createFloorCanvases('concrete');const t1=performance.now();const marks=__marks.slice();const seamCount=__seams;const maps={};for(const role of ['color','height','roughness','normal']as const){const canvas=result[role];const rgba=getContext(canvas).getImageData(0,0,canvas.width,canvas.height).data;const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',rgba));let raw='';for(let i=0;i<rgba.length;i+=16384)raw+=String.fromCharCode(...rgba.subarray(i,i+16384));maps[role]={width:canvas.width,height:canvas.height,sha256:[...hash].map(x=>x.toString(16).padStart(2,'0')).join(''),b64:btoa(raw)};}const hit=createFloorCanvases('concrete');return {elapsedMs:t1-t0,marking:${marking},marks,seamCount,cacheSize:floorCanvasCache.size,cacheIdentity:hit===result,worldSize:result.worldSize,bumpScale:result.bumpScale,normalScale:result.normalScale,maps};}\n`;
const code={};
mkdirSync(outputDir,{recursive:false});
for(const [key,body] of [['A',A],['B',B]]){
 const input=prefix+body+harness(key==='B');
 const transpiled=ts.transpileModule(input,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022,removeComments:false},reportDiagnostics:true});
 if((transpiled.diagnostics??[]).some(x=>x.category===ts.DiagnosticCategory.Error))throw Error('TS transform error');
 writeFileSync(resolve(outputDir,key+'.mjs'),transpiled.outputText);writeFileSync(resolve(outputDir,key+'.ts'),input);
 code[key]={sha256:digest(transpiled.outputText),inputSha256:digest(input)};
}
const html='<!doctype html><html lang="ja"><meta charset="utf-8"><title>Concrete floor CPU diagnostic only</title><body><p>Standalone Canvas; no app/GL.</p><script type="module">const arm=new URLSearchParams(location.search).get("arm");if(!["A","B"].includes(arm))throw Error("invalid arm");const m=await import("./"+arm+".mjs");window.runCold=m.runCold;</script></body></html>';
writeFileSync(resolve(outputDir,'index.html'),html);
writeFileSync(resolve(outputDir,'manifest.json'),JSON.stringify({status:'SOURCE_EXTRACTED_NOT_RUN',sourceSha256:expected,selectedDeclarations:[...vars,...functions],aSourceSha256:digest(A),bSourceSha256:digest(B),reversibleInstrumentation:true,edits,code,typescript:ts.version,htmlSha256:digest(html),markBound:40},null,2)+'\n');
