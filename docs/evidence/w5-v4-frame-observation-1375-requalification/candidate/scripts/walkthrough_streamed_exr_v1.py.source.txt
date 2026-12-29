"""Bounded-memory single-part FLOAT ZIP EXR reader; selected channels streamed by scanline block."""
import struct,zlib,hashlib,os,math,stat
from pathlib import Path
import numpy as np
def need(x,msg):
 if not x:raise ValueError(msg)
def exact_read(f,n):
 b=f.read(n);need(len(b)==n,'truncated EXR');return b
def cstr(f,limit=1024):
 out=bytearray()
 for _ in range(limit):
  b=exact_read(f,1)
  if b==b'\0':return out.decode('ascii')
  out+=b
 raise ValueError('header C string exceeds cap')
def parse(f,expected_size):
 need(exact_read(f,4)==b'\x76\x2f\x31\x01','EXR magic');ver=struct.unpack('<I',exact_read(f,4))[0];need(ver&255==2 and(ver&~255)in(0,0x400),'single-part scanline v2')
 attrs={};total=0
 while True:
  name=cstr(f)
  if not name:break
  typ=cstr(f);n=struct.unpack('<I',exact_read(f,4))[0];total+=n
  need(name not in attrs and n<=1024*1024 and total<=8*1024*1024,'bounded header');attrs[name]=(typ,exact_read(f,n))
 def get(n,t):
  a,v=attrs[n];need(a==t,'header '+n);return v
 x,y,X,Y=struct.unpack('<4i',get('dataWindow','box2i'));w=X-x+1;h=Y-y+1;need((w,h)==tuple(expected_size)and 0<w<=3840 and 0<h<=2160,'explicit size bounded to UHD')
 disp=struct.unpack('<4i',get('displayWindow','box2i'));need(disp[0]<=x and disp[1]<=y and disp[2]>=X and disp[3]>=Y,'display encloses data')
 need(get('compression','compression')==b'\3'and get('lineOrder','lineOrder')==b'\0','ZIP increasing scanline only')
 ch=get('channels','chlist');q=0;names=[]
 while ch[q]:
  end=ch.index(0,q);name=ch[q:end].decode('ascii');q=end+1;pt,lin,xs,ys=struct.unpack_from('<iB3xii',ch,q);q+=16;need(pt==2 and xs==ys==1,'FLOAT full-sampled channels');names.append(name)
 need(q==len(ch)-1 and 1<=len(names)<=64 and len(set(names))==len(names),'bounded channels')
 chunks=(h+15)//16;offs=struct.unpack('<'+'Q'*chunks,exact_read(f,8*chunks));p=f.tell();size=os.fstat(f.fileno()).st_size
 need(len(set(offs))==chunks and list(offs)==sorted(offs) and all(p<=o<size-8 for o in offs),'offset table sorted and bounded')
 return {'dataWindow':[x,y,X,Y],'displayWindow':list(disp),'width':w,'height':h,'channels':names,'offsets':offs,'fileBytes':size}
def stream_file(f,expected_size,selected,callback):
 h=parse(f,expected_size);names=h['channels'];need(set(selected)<=set(names)and len(set(selected))==len(selected),'explicit selected channels exist')
 indexes=[names.index(k)for k in selected];w=h['width'];height=h['height'];y=h['dataWindow'][1]
 seen=0;peak_block_bytes=0;next_offset=f.tell()
 for ix,o in enumerate(h['offsets']):
  need(o==next_offset,'exact contiguous scanline chunks');f.seek(o);sy,n=struct.unpack('<ii',exact_read(f,8));need(sy==y+seen,'exact increasing scanline')
  nr=min(16,height-seen);size=nr*w*len(names)*4;need(0<n<=size and o+8+n<=h['fileBytes'],'bounded block payload');next_offset=o+8+n
  raw=exact_read(f,n);peak_block_bytes=max(peak_block_bytes,size)
  if n<size:
   dec=zlib.decompressobj();data=dec.decompress(raw,size+1);need(len(data)==size and dec.eof and not dec.unconsumed_tail and not dec.unused_data,'ZIP exact bounded inflate')
   # Predictor inverse in uint8 modular arithmetic; no 8x int64 cumulative array.
   v=np.frombuffer(data,dtype=np.uint8);pred=np.cumsum(v-np.uint8(128),dtype=np.uint8);pred+=np.uint8(128)
   linear=np.empty(size,dtype=np.uint8);half=(size+1)//2;linear[::2]=pred[:half];linear[1::2]=pred[half:];f32=linear.view('<f4').reshape(nr,len(names),w)
  else:f32=np.frombuffer(raw,dtype='<f4').reshape(nr,len(names),w)
  need(np.isfinite(f32).all(),'all raw channels finite, no repair')
  callback(seen,f32[:,indexes,:])
  seen+=nr
 need(seen==height and next_offset==h['fileBytes'],'all source scanlines exact/no trailing bytes')
 return {k:v for k,v in h.items()if k!='offsets'}|{'peakDecodedBlockBytes':peak_block_bytes,'selectedChannels':list(selected)}
def stream_pinned(path,expected_sha,expected_bytes,expected_size,selected,callback):
 p=Path(path);need(not p.is_symlink(),'EXR source symlink')
 fd=os.open(p,os.O_RDONLY|getattr(os,'O_NOFOLLOW',0))
 try:
  before=os.fstat(fd);need(stat.S_ISREG(before.st_mode)and 0<before.st_size<=256*1024*1024 and before.st_size==expected_bytes,'EXR pinned file size/type')
  def identity(q):return(q.st_dev,q.st_ino,q.st_size,q.st_mtime_ns,q.st_ctime_ns)
  with os.fdopen(fd,'rb',closefd=False)as f:
   def hash_open():
    f.seek(0);h=hashlib.sha256()
    while b:=f.read(1024*1024):h.update(b)
    return h.hexdigest()
   need(hash_open()==expected_sha,'EXR initial exact SHA');f.seek(0)
   out=stream_file(f,expected_size,selected,callback)
   need(hash_open()==expected_sha and identity(os.fstat(fd))==identity(before),'EXR changed during diagnostic')
   need(not p.is_symlink()and identity(p.stat())==identity(before),'EXR source path replaced')
  return out
 finally:os.close(fd)
