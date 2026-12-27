/* SHELL1 A/B/C offline same-writer causal split, no browser/app.
 * node triplet.cjs ORIGINAL_ACTUAL_DIR OUT_DIR JSPDF_NODE_JS
 * Run only under root exclusive grant. Writes three small PDF files in fresh OUT.
 */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const [input,out,entry]=process.argv.slice(2);assert(input&&out&&entry);
const H=b=>crypto.createHash('sha256').update(b).digest('hex'),read=n=>fs.readFileSync(path.join(input,n));
const pin={
 'source.json':'40ef70435b7e0d3fe56ded9dc1c6db6b648cb99f541ff261fde54d32ec14fdd2',
 'source.svg':'da5522f37a54c487001e088ba2f20ab2475bf59872f0b71831e2322a079eb00b',
 'control.rgb.zlib':'f521afb7c8d7a7b74c185703e551cf2001e825aba41e69ae4ad693b53d09509c',
 'candidate.rgb.zlib':'f02e85c8682755a73dd18f96ce0fcb6ec064964174de289e1c2b9220a63d4bd3',
 'mask.zlib':'9fe6a72467278b9bb2818ab9adfd8f4fe43ed69b6ab02d3c13819ff22a4d1beb',
 'late.rgba.zlib':'4a04ed76fd66954d6109dd66a062af6cb695d2e8b4d2090cf1c1737020734ed1',
 'evidence.json':'87051925dff001e7ae1ab18d2afce6186eedb5972e9702d1ede77e859278bfff',
 'receipt.json':'1ade01b1b0cdd1166259c83f15237868e45a6f9237f9247e515d392467375281',
 'control.pdf':'5a1052159ddafb2af16aa2e46462d157e6c025684b0b21383af50880c2a1d167',
 'candidate.pdf':'a39638ad19c8e56e1407cb8b86c75b7c9ab8a909d48c2d1930d2ebdde4131b41'};
for(const [n,h] of Object.entries(pin))assert.equal(H(read(n)),h,n);
const jsPin='799f5a8fb845c6a0fced4dc2c0492b467a9a6b23c8d9046ef312defc864f621b';
const packagePin='856536611c0103535ec8c995c31299fdcc8e67cf052e8a61abe8ab02eebfac4d';
assert.equal(H(fs.readFileSync(entry)),jsPin,'jsPDF node exact entry');
assert.equal(H(fs.readFileSync(path.resolve(entry,'../../package.json'))),packagePin,'jsPDF package exact');
const {jsPDF}=require(path.resolve(entry));assert.equal(jsPDF.version,'4.2.1');
const sourceJson=read('source.json'),sourceSvg=read('source.svg').toString('utf8'),d=JSON.parse(sourceJson);
assert.equal(d.project.id,'shell1-dwp-50-n');assert.equal(d.viewSettings.layers.annotations,false);
const receipt=JSON.parse(read('receipt.json')),e=JSON.parse(read('evidence.json'));assert.equal(receipt.outcome,'HOLD');assert.match(receipt.failure,/300 dpi outside fixed source mask/);assert.equal(e.lateHit,0);
const m=[...sourceSvg.matchAll(/<path data-role="footprint-shell-outline" d="([^"]+)" fill="none" fill-rule="evenodd" stroke="#2d3936" stroke-width="3" stroke-linejoin="round"\/>/g)];
assert.equal(m.length,1);const words=m[0][1].split(' ');assert.equal(words.length,13);assert.equal(words.at(-1),'Z');
const points=[];for(let i=0;i<4;i++){assert.equal(words[i*3],i?'L':'M');const x=Number(words[i*3+1])*.3,y=Number(words[i*3+2])*.3;assert(Number.isFinite(x)&&Number.isFinite(y));points.push({x,y})}
assert.deepEqual(points,e.points);
const W=3360,HGT=2376;
const control=read('control.rgb.zlib'),removed=read('candidate.rgb.zlib'),rA=zlib.inflateSync(control),rB=zlib.inflateSync(removed);
assert.equal(rA.length,W*HGT*3);assert.equal(rB.length,rA.length);assert.equal(H(rA),e.controlSha);assert.equal(H(rB),e.candidateSha);
const magic=[83,72,69,76,76];const api=jsPDF.API;
assert(!api.processSHELLRGB,'fresh standalone jsPDF processor');
api.processSHELLRGB=(data,index,alias)=>{const v=new DataView(data.buffer,data.byteOffset,data.byteLength);return {alias,index,data:api.__addimage__.arrayBufferToBinaryString(data.subarray(13)),filter:'FlateDecode',width:v.getUint32(5),height:v.getUint32(9),bitsPerComponent:8,colorSpace:'DeviceRGB'}};
function frame(flate){const b=new Uint8Array(13+flate.length);b.set(magic);const v=new DataView(b.buffer);v.setUint32(5,W);v.setUint32(9,HGT);b.set(flate,13);return b}
const id=H(Buffer.concat([Buffer.from('SHELL1-ABC-SAME-WRITER-v1\0'),sourceJson,Buffer.from(sourceSvg)])).slice(0,32).toUpperCase();
function render(flate,native){
 const pdf=new jsPDF({unit:'mm',format:'a3',orientation:'landscape',compress:true,putOnlyUsedFonts:true,precision:10});
 pdf.setFileId(id);pdf.setCreationDate(new Date(d.updatedAt));
 pdf.setProperties({title:'SHELL1 ABC same writer causal reference',subject:'SHELL1-ABC-SAME-WRITER-v1; no public/ordinary/AOP3 claim; source diagnostic only',keywords:'source SHA256 '+pin['source.svg'],creator:'floorplan'});
 pdf.addImage(frame(flate),'SHELLRGB',0,0,420,297,'shell1-raster');
 if(native){pdf.saveGraphicsState();pdf.setDrawColor(45,57,54);pdf.setLineWidth(.9);pdf.setLineCap('butt');pdf.setLineJoin('round');pdf.path([...points.map((p,i)=>({op:i?'l':'m',c:[p.x,p.y]})),{op:'h',c:[]}]);pdf.stroke();pdf.restoreGraphicsState()}
 return Buffer.from(pdf.output('arraybuffer'));
}
fs.mkdirSync(out,{recursive:false});
const arms={A:{flate:control,native:false},B:{flate:removed,native:false},C:{flate:removed,native:true}},result={profile:'SHELL1-ABC-SAME-WRITER-v1',priorReceipt:'HOLD (300dpi fixed mask 7 pixels)',sourcePin:pin,sourceId:id,points,jsPdfNodeSha:jsPin,jsPdfPackageSha:packagePin,node:process.version,options:{precision:10,compress:true,putOnlyUsedFonts:true},arms:{}};
for(const [name,a] of Object.entries(arms)){const b=render(a.flate,a.native);assert.equal(b.subarray(0,5).toString(),'%PDF-');fs.writeFileSync(path.join(out,name+'.pdf'),b,{flag:'wx'});result.arms[name]={sha256:H(b),bytes:b.length,native:a.native,rawRgbSha:name==='A'?e.controlSha:e.candidateSha}}
fs.writeFileSync(path.join(out,'writer.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result));
