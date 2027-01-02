import JSZip from 'jszip';
import type {Content} from './nativeCatalogRelease';

const MAX_PACK_BYTES=2*1024*1024,MAX_MEMBER_BYTES=16*1024*1024,MAX_MEMBERS=1024;
type Member=Readonly<{name:string;uncompressedSize:number;compressedSize:number}>;
const namePattern=/^[a-f0-9]{64}\.glb$/;
/** Deliberately narrow static ZIP producer profile; no directories, ZIP64, encryption, extras,
 * comments, data descriptors, duplicate names, symlinks, or paths. Central + local headers exact.
 * Hash the full compressed pack before calling. Never expand unrelated archive members. */
export function inspectNativeModelPack(pack:Uint8Array,expectedMember:string,expectedBytes:number):readonly Member[]{
 if(pack.byteLength<22||pack.byteLength>MAX_PACK_BYTES||!namePattern.test(expectedMember)||!Number.isSafeInteger(expectedBytes)||expectedBytes<20||expectedBytes>MAX_MEMBER_BYTES)throw Error('公開用ZIP範囲');
 const dv=new DataView(pack.buffer,pack.byteOffset,pack.byteLength),e=pack.byteLength-22;
 const u16=(o:number)=>dv.getUint16(o,true),u32=(o:number)=>dv.getUint32(o,true);
 if(u32(e)!==0x06054b50||u16(e+4)!==0||u16(e+6)!==0||u16(e+20)!==0||u16(e+8)!==u16(e+10))throw Error('公開用ZIP終端形式');
 const count=u16(e+10),length=u32(e+12),start=u32(e+16);if(count<1||count>MAX_MEMBERS||start+length!==e)throw Error('公開用ZIP中央ディレクトリ');
 const members:Member[]=[],names=new Set<string>(),ranges:Array<[number,number]>=[];let off=start;
 const decoder=new TextDecoder('utf-8',{fatal:true});
 for(let i=0;i<count;i++){
  if(off+46>e||u32(off)!==0x02014b50)throw Error('公開用ZIP中央ヘッダ');
  const flag=u16(off+8),method=u16(off+10),crc=u32(off+16),comp=u32(off+20),plain=u32(off+24),n=u16(off+28),extra=u16(off+30),comment=u16(off+32),disk=u16(off+34),attrs=u32(off+38),local=u32(off+42);
  if((flag!==0&&flag!==0x800)||(method!==0&&method!==8)||extra||comment||disk||plain<20||plain>MAX_MEMBER_BYTES||comp<1||n!==68||off+46+n>e||local+30+n>start)throw Error('公開用ZIPメンバー形式');
  // UNIX symlink / directory, DOS directory flags, reject special files.
  const unixType=(attrs>>>16)&0xf000;
  if((unixType!==0&&unixType!==0x8000)||(attrs&0x10)!==0)throw Error('公開用ZIPの特殊ファイル');
  const name=decoder.decode(pack.subarray(off+46,off+46+n));if(!namePattern.test(name)||names.has(name))throw Error('公開用ZIPメンバー名');
  if(u32(local)!==0x04034b50||u16(local+6)!==flag||u16(local+8)!==method||u32(local+14)!==crc||u32(local+18)!==comp||u32(local+22)!==plain||u16(local+26)!==n||u16(local+28)!==0||decoder.decode(pack.subarray(local+30,local+30+n))!==name||local+30+n+comp>start)throw Error('公開用ZIPローカルヘッダ');
  names.add(name);members.push({name,uncompressedSize:plain,compressedSize:comp});ranges.push([local,local+30+n+comp]);off+=46+n;
 }
 if(off!==e)throw Error('公開用ZIP中央ディレクトリ長');
 // Producer never inserts hidden padding or other hidden content outside known members.
 ranges.sort((a,b)=>a[0]-b[0]);let cursor=0;for(const [a,b]of ranges){if(a!==cursor)throw Error('公開用ZIPメンバー範囲');cursor=b;}if(cursor!==start)throw Error('公開用ZIP隠れデータ');
 const member=members.find(m=>m.name===expectedMember);if(!member||member.uncompressedSize!==expectedBytes)throw Error('指定GLBのZIP内サイズが一致しません');
 return members;
}
/** A single member only. Compressed archive and target member are independently authenticated.
 * Caller has already checked pack SHA/size; no global cache or extraction of other members. */
export async function extractNativeModelPack(pack:Uint8Array<ArrayBuffer>,content:Content,signal:AbortSignal):Promise<Uint8Array<ArrayBuffer>>{
 if(signal.aborted)throw new DOMException('参照モデルの取得を中止しました','AbortError');
 const name=content.sha256+'.glb',expected=inspectNativeModelPack(pack,name,content.bytes);
 const zip=await JSZip.loadAsync(pack,{checkCRC32:false,createFolders:false});
 if(Object.keys(zip.files).length!==expected.length||!expected.every(x=>zip.files[x.name]&&!zip.files[x.name].dir))throw Error('公開用ZIPメンバー不一致');
 if(signal.aborted)throw new DOMException('参照モデルの取得を中止しました','AbortError');
 const entry=zip.file(name);if(!entry)throw Error('公開用ZIP指定メンバーなし');
 // Known compressed SHA is trusted, central/local uncompressed size independently bounded above.
 const out=await entry.async('uint8array');if(signal.aborted)throw new DOMException('参照モデルの取得を中止しました','AbortError');
 if(out.byteLength!==content.bytes)throw Error('公開用GLB展開サイズ不一致');
 return new Uint8Array(out);
}
