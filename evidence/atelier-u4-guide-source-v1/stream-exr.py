"""Bounded-memory single-part FLOAT ZIP EXR reader; selected channels streamed by scanline block."""
import struct,zlib,hashlib,os,math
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
def stream(path,expected_size,selected,callback):
 with Path(path).open('rb')as f:
  h=parse(f,expected_size);names=h['channels'];need(set(selected)<=set(names)and len(set(selected))==len(selected),'explicit selected channels exist')
  indexes=[names.index(k)for k in selected];w=h['width'];height=h['height'];y=h['dataWindow'][1]
  seen=0;peak_block_bytes=0
  for ix,o in enumerate(h['offsets']):
   f.seek(o);sy,n=struct.unpack('<ii',exact_read(f,8));need(sy==y+seen,'exact increasing scanline')
   nr=min(16,height-seen);size=nr*w*len(names)*4;need(n<=size and o+8+n<=h['fileBytes'],'bounded block payload')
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
  need(seen==height,'all source scanlines exact')
 return {k:v for k,v in h.items()if k!='offsets'}|{'peakDecodedBlockBytes':peak_block_bytes,'selectedChannels':list(selected)}
def write_npy_header(f,dtype,shape):
 np.lib.format.write_array_header_1_0(f,{'descr':np.lib.format.dtype_to_descr(np.dtype(dtype)),'fortran_order':False,'shape':tuple(shape)})
def file_sha(p):
 h=hashlib.sha256()
 with Path(p).open('rb')as f:
  while b:=f.read(1024*1024):h.update(b)
 return h.hexdigest()
def extract_combined_count(exr,out,expected_size,max_samples):
 out=Path(out);out.mkdir(parents=True,exist_ok=False);w,h=expected_size
 names=['ViewLayer.Combined.'+c for c in 'RGB']+['ViewLayer.Debug Sample Count.X']
 hist=np.zeros(max_samples+1,dtype=np.int64);counted=0
 rgbp=out/'combined-rgb.npy';cp=out/'sample-count.npy'
 with rgbp.open('xb')as a,cp.open('xb')as b:
  write_npy_header(a,'<f4',(h,w,3));write_npy_header(b,'<i2',(h,w))
  def callback(row,block):
   nonlocal counted
   rgb=np.ascontiguousarray(block[:,:3,:].transpose(0,2,1),dtype='<f4');raw=block[:,3,:].astype(float)*max_samples;rounded=np.rint(raw);need(np.max(abs(raw-rounded))<=1e-4 and rounded.min()>=0 and rounded.max()<=max_samples,'documented normalized count integer')
   count=np.ascontiguousarray(rounded,dtype='<i2');hist[:]+=np.bincount(count.ravel(),minlength=max_samples+1);counted+=count.size
   a.write(rgb.tobytes(order='C'));b.write(count.tobytes(order='C'))
  header=stream(exr,expected_size,names,callback)
 need(counted==w*h,'all output pixels');return {'header':header,'combinedSHA256':file_sha(rgbp),'sampleCountSHA256':file_sha(cp),'histogram':[(i,int(n))for i,n in enumerate(hist)if n]}
