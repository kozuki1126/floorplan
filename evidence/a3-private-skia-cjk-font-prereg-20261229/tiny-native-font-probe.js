const C=require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas'),fs=require('fs'),crypto=require('crypto');
const H=b=>crypto.createHash('sha256').update(b).digest('hex');
const stack="'Hiragino Sans','Yu Gothic UI',Meiryo,sans-serif",explicit="'Noto Sans CJK JP'";
const paths=['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'];
const fontSHA=paths.map(p=>H(fs.readFileSync(p)));
if(JSON.stringify(fontSHA)!==JSON.stringify(['b76b0433203017ca80401b2ee0dd69350349871c4b19d504c34dbdd80541690a','faa5f3656a78b2e2d450d27fe8382c778bc2b6bb5ea29c986664a6a435056ceb']))throw Error('font bytes');
function probe(phase,map=false,family=stack){const result=[];
 for(const text of ['麦ノ庭','BAKERY','麦ノ庭 BAKERY','建具位置参照図']){
  const c=C.createCanvas(320,60),ctx=c.getContext('2d');let requested='';
  if(map){const d=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ctx),'font');Object.defineProperty(ctx,'font',{configurable:true,get(){return d.get.call(ctx)},set(v){requested=v;d.set.call(ctx,v.endsWith(stack)?v.slice(0,-stack.length)+explicit:v)}})}
  ctx.fillStyle='#fff';ctx.fillRect(0,0,320,60);ctx.font='bold 24px '+family;ctx.fillStyle='#000';ctx.fillText(text,8,35);const a=ctx.getImageData(0,0,320,60).data;let ink=0;for(let i=0;i<a.length;i+=4)if(a[i]<240||a[i+1]<240||a[i+2]<240)ink++;
  result.push({text,requested:requested||'bold 24px '+family,applied:ctx.font,width:ctx.measureText(text).width,ink,rasterSHA:H(a)});
 }
 return{phase,result};
}
const a0=probe('original source CSS stack no Japanese ink'),b=probe('private accessor exact suffix substitution real Noto',true);
const explicitOnly=probe('direct real Noto source environment',false,explicit);
if(a0.result[0].ink!==0||a0.result[3].ink!==0||b.result[0].ink!==853||b.result[3].ink!==2541||JSON.stringify(b.result.map(x=>[x.ink,x.rasterSHA]))!==JSON.stringify(explicitOnly.result.map(x=>[x.ink,x.rasterSHA])))throw Error('glyph witness');
C.GlobalFonts.registerFromPath(paths[0],'Hiragino Sans');C.GlobalFonts.registerFromPath(paths[1],'Hiragino Sans');
const alias=probe('negative original source unchanged after TTC alias registration');if(alias.result[0].ink!==0||alias.result[3].ink!==0)throw Error('alias negative differs');
console.log(JSON.stringify({terminal:'ACTUAL_TINY_NATIVE_SKIA_FONT_FALLBACK_AND_PRIVATE_ACCESSOR_PROOF_ONLY',node:process.versions.node,canvas:require('/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules/@napi-rs/canvas/package.json').version,fontSHA,fontFamilyAvailable:C.GlobalFonts.has('Noto Sans CJK JP'),cases:[a0,b,explicitOnly,alias],fullPDFRendered:false,actualBrowser:false,normalSourceChanged:false},null,2));
