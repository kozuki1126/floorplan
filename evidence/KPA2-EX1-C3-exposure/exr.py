"""Strict minimal single-part scanline OpenEXR RGB/RGBA FLOAT reader; NONE, ZIP1, ZIP16 only."""
import struct,zlib,pathlib,numpy as np
def read(path):
 b=pathlib.Path(path).read_bytes();magic,version=struct.unpack_from('<II',b,0);assert magic==20000630 and version==2,(magic,version)
 def cstr(p):
  q=b.index(0,p);return b[p:q].decode('ascii'),q+1
 p=8;attrs={}
 while b[p]:
  name,p=cstr(p);typ,p=cstr(p);n=struct.unpack_from('<I',b,p)[0];p+=4;attrs[name]=(typ,b[p:p+n]);p+=n
 p+=1
 channels=[];raw=attrs['channels'][1];q=0
 while raw[q]:
  end=raw.index(0,q);name=raw[q:end].decode('ascii');q=end+1
  typ,pline,sx,sy=struct.unpack_from('<iB3xii',raw,q);q+=16
  assert typ==2 and sx==sy==1,(name,typ,sx,sy);channels.append(name)
 assert set(channels) in ({'R','G','B'},{'R','G','B','A'}),channels
 comp=attrs['compression'][1][0];assert comp in (0,2,3),comp
 x0,y0,x1,y1=struct.unpack('<iiii',attrs['dataWindow'][1]);w=x1-x0+1;h=y1-y0+1
 assert (x0,y0)==(0,0)and struct.unpack('<iiii',attrs['displayWindow'][1])==(x0,y0,x1,y1)
 rows=16 if comp==3 else 1;nc=(h+rows-1)//rows;offsets=struct.unpack_from('<'+'Q'*nc,b,p)
 out=np.empty((h,w,len(channels)),dtype=np.float32);seen=set()
 for off in offsets:
  y,n=struct.unpack_from('<iI',b,off);chunk=b[off+8:off+8+n];nr=min(rows,y1-y+1);size=nr*w*4*len(channels)
  assert y>=y0 and y<=y1 and len(chunk)==n and y not in seen
  if n!=size:
   assert comp in (2,3) and n<size
   packed=np.frombuffer(zlib.decompress(chunk),dtype=np.uint8);assert len(packed)==size
   # OpenEXR predictor: prevOriginal + stored - 128 modulo 256.
   zz=np.cumsum(packed.astype(np.int64)-128,dtype=np.int64)+128
   zz=(zz&255).astype(np.uint8);orig=np.empty(size,dtype=np.uint8);half=(size+1)//2
   orig[::2]=zz[:half];orig[1::2]=zz[half:];chunk=orig.tobytes()
  data=np.frombuffer(chunk,dtype='<f4').reshape(nr,len(channels),w)
  out[y:y+nr,:,:]=np.transpose(data,(0,2,1));seen.update(range(y,y+nr))
 assert seen==set(range(h));rgb=out[:,:,[channels.index(x)for x in ('R','G','B')]]
 assert np.isfinite(rgb).all()
 return rgb,{'width':w,'height':h,'channels':channels,'compression':comp,'float32':True,'attrs':{k:v[1].hex()for k,v in attrs.items()if k in ('chromaticities','lineOrder')}}
if __name__=='__main__':
 import sys,json
 a,h=read(sys.argv[1]);print(json.dumps(h),a.min(),a.max())
