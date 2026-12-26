// Standalone diagnostic only. No ordinary app imports.
export const PNG_CAP=8*1024*1024;
export const DECODE_CHUNK_CAP=1024*1024;
const SIGNATURE=[137,80,78,71,13,10,26,10];
const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n&1)?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
export function pngCrc(bytes:Uint8Array):number{let c=0xffffffff;for(const x of bytes)c=crcTable[(c^x)&255]!^(c>>>8);return (c^0xffffffff)>>>0;}
function require(condition:unknown,message:string):asserts condition{if(!condition)throw Error('PNG HOLD: '+message);}
export type Layout={width:number;height:number;channels:3|4;idat:readonly Uint8Array[];profile:'implicit'|'srgb';pngBytes:number};
export function parseOpaquePng(bytes:Uint8Array,width:number,height:number):Layout{
 require(Number.isSafeInteger(width)&&width>0&&width<=3360&&Number.isSafeInteger(height)&&height>0&&height<=2376,'dimensions outside fixture cap');
 require(bytes.byteLength>=45&&bytes.byteLength<=PNG_CAP,'encoded size bound');
 require(SIGNATURE.every((v,i)=>bytes[i]===v),'signature');
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let off=8,channels:3|4|undefined,ended=false,srgb=false,phys=false;
 const idat:Uint8Array[]=[];let index=0,idatClosed=false;
 while(off<bytes.length){
  require(index++<4096&&off+12<=bytes.length,'chunk count/truncation');
  const length=view.getUint32(off),kind=String.fromCharCode(...bytes.subarray(off+4,off+8));
  require(/^[A-Za-z]{4}$/.test(kind)&&kind[2]===kind[2]!.toUpperCase(),'chunk type');
  const end=off+12+length;require(end<=bytes.length,'chunk length');
  const data=bytes.subarray(off+8,off+8+length);
  require(pngCrc(bytes.subarray(off+4,end-4))===view.getUint32(end-4),'CRC '+kind);
  require(index!==1||kind==='IHDR','first IHDR');
  if(kind==='IHDR'){
   require(index===1&&length===13,'IHDR placement/length');
   const d=new DataView(data.buffer,data.byteOffset,data.length);
   require(d.getUint32(0)===width&&d.getUint32(4)===height&&data[8]===8&&(data[9]===2||data[9]===6)&&data[10]===0&&data[11]===0&&data[12]===0,'IHDR unsupported');
   channels=data[9]===2?3:4;
  }else if(kind==='sRGB'){
   require(!srgb&&!idat.length&&length===1&&data[0]!<=3,'sRGB invalid');srgb=true;
  }else if(kind==='pHYs'){
   // Physical scale lives solely in the unchanged PDF writer. Only structurally valid metadata.
   require(!phys&&!idat.length&&length===9&&(data[8]===0||data[8]===1),'pHYs invalid');phys=true;
  }else if(kind==='IDAT'){
   require(channels&&!idatClosed&&length>0,'IDAT order/empty');idat.push(data);
  }else if(kind==='IEND'){
   require(idat.length>0&&length===0&&end===bytes.length,'IEND invalid/trailing');ended=true;off=end;break;
  }else{
   // Reject ALL other chunks, including unknown ancillary, ICC, gamma, EXIF,
   // palette, tRNS, APNG. Never silently discard colour-affecting metadata.
   throw Error('PNG HOLD: unsupported chunk '+kind);
  }
  if(kind!=='IDAT'&&idat.length)idatClosed=true;
  off=end;
 }
 require(ended&&off===bytes.length&&channels&&idat.length,'incomplete image');
 return {width,height,channels,idat,profile:srgb?'srgb':'implicit',pngBytes:bytes.byteLength};
}
export function paeth(a:number,b:number,c:number):number{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
export function unfilterRow(row:Uint8Array,previous:Uint8Array,bpp:number,filter:number):void{
 require(row.length===previous.length&&(bpp===3||bpp===4)&&Number.isInteger(filter)&&filter>=0&&filter<=4,'invalid row/filter');
 for(let i=0;i<row.length;i++){const a=i>=bpp?row[i-bpp]!:0,b=previous[i]!,c=i>=bpp?previous[i-bpp]!:0;
  const predictor=filter===0?0:filter===1?a:filter===2?b:filter===3?((a+b)>>>1):paeth(a,b,c);
  row[i]=(row[i]!+predictor)&255;
 }
}
export async function decodeOpaquePng(bytes:Uint8Array,width:number,height:number):Promise<{rgb:Uint8Array;profile:Layout['profile'];channels:3|4;logicalPeakBytes:number;maxChunkBytes:number}>{
 const layout=parseOpaquePng(bytes,width,height),{channels,idat}=layout;const rowBytes=width*channels;
 let i=0,offset=0;
 const compressed=new ReadableStream<Uint8Array>({pull(controller){
  if(i===idat.length){controller.close();return;}
  const p=idat[i]!,end=Math.min(p.length,offset+65536);
  controller.enqueue(p.subarray(offset,end));offset=end;
  if(offset===p.length){i++;offset=0;}
 }});
 require(typeof DecompressionStream==='function','native strict inflater absent');
 const reader=compressed.pipeThrough(new DecompressionStream('deflate') as unknown as TransformStream<Uint8Array,Uint8Array>).getReader();
 const rgb=new Uint8Array(width*height*3);let row=new Uint8Array(rowBytes),previous=new Uint8Array(rowBytes),filter=-1,filled=0,y=0,maximumChunk=0;
 try{
  while(true){const next=await reader.read();if(next.done)break;
   const input=next.value;require(input.length<=DECODE_CHUNK_CAP,'inflate chunk cap');maximumChunk=Math.max(maximumChunk,input.length);
   let k=0;while(k<input.length){
    require(y<height,'inflated length overflow');if(filter<0){filter=input[k++]!;require(filter<=4,'unknown filter');if(k===input.length)continue;}
    const count=Math.min(rowBytes-filled,input.length-k);row.set(input.subarray(k,k+count),filled);filled+=count;k+=count;
    if(filled===rowBytes){unfilterRow(row,previous,channels,filter);
     if(channels===3)rgb.set(row,y*width*3);
     else for(let x=0;x<width;x++){const p=x*4,q=(y*width+x)*3;require(row[p+3]===255,'nonopaque alpha');rgb[q]=row[p]!;rgb[q+1]=row[p+1]!;rgb[q+2]=row[p+2]!;}
     y++;[row,previous]=[previous,row];filled=0;filter=-1;
    }
   }
  }
  require(y===height&&filled===0&&filter===-1,'inflated length incomplete');
 }catch(error){try{await reader.cancel(error);}catch{/* preserve primary */}throw error;}
 finally{reader.releaseLock();}
 // Native codec/queued internals are not captured here; Blob and array buffer each count conservatively.
 const logicalPeakBytes=2*bytes.byteLength+rgb.byteLength+2*rowBytes+maximumChunk+65536+crcTable.byteLength;
 require(logicalPeakBytes<=width*height*7+8*1024*1024,'logical allocation cap');
 return {rgb,profile:layout.profile,channels,logicalPeakBytes,maxChunkBytes:maximumChunk};
}
