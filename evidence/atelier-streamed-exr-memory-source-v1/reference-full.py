"""Strict independent decoder for single-part scanline ZIP FLOAT OpenEXR, named scalar channels."""
import struct,zlib,numpy as np
def decode(b,expected_size=None):
 def need(x,m):
  if not x:raise ValueError(m)
 need(b[:4]==b'\x76\x2f\x31\x01','OpenEXR magic');ver=struct.unpack_from('<I',b,4)[0];need(ver&255==2 and (ver&~255)in(0,0x400),'single-part scanline EXR v2 flags')
 p=8;attrs={}
 def cstr(buf,i):j=buf.index(0,i);return buf[i:j].decode('ascii'),j+1
 while b[p]:
  name,p=cstr(b,p);typ,p=cstr(b,p);n=struct.unpack_from('<I',b,p)[0];p+=4;need(name not in attrs and p+n<=len(b),'unique EXR header');attrs[name]=(typ,b[p:p+n]);p+=n
 p+=1
 def get(n,t):
  a,v=attrs[n];need(a==t,'EXR header '+n);return v
 data=struct.unpack('<4i',get('dataWindow','box2i'));x,y,X,Y=data;w=X-x+1;h=Y-y+1
 need(w>0 and h>0 and w*h<=3840*2160 and(expected_size is None or(w,h)==tuple(expected_size)),'EXR exact data window')
 disp=struct.unpack('<4i',get('displayWindow','box2i'));need(disp[0]<=x and disp[1]<=y and disp[2]>=X and disp[3]>=Y,'EXR display encloses data')
 need(get('compression','compression')==b'\x03'and get('lineOrder','lineOrder')==b'\x00','EXR ZIP increasing scanline')
 ch=get('channels','chlist');q=0;names=[]
 while ch[q]:
  n,q=cstr(ch,q);pt,lin,xs,ys=struct.unpack_from('<iB3xii',ch,q);q+=16;need(pt==2 and xs==ys==1,'EXR FLOAT channel type/subsample');names.append(n)
 need(q==len(ch)-1 and len(set(names))==len(names) and 1<=len(names)<=64,'unique named channels')
 chunks=(h+15)//16;offs=struct.unpack_from('<'+'Q'*chunks,b,p);p+=8*chunks;need(len(set(offs))==chunks and all(p<=o<len(b)-8 for o in offs),'EXR offset table')
 out=np.empty((h,len(names),w),dtype=np.float32);seen=set()
 for o in offs:
  sy,n=struct.unpack_from('<ii',b,o);need(y<=sy<=Y and (sy-y)%16==0 and o+8+n<=len(b),'EXR chunk header')
  rows=min(16,Y-sy+1);raw=b[o+8:o+8+n];size=rows*w*len(names)*4
  if n<size:
   d=zlib.decompress(raw);need(len(d)==size,'EXR ZIP exact inflate size')
   v=np.frombuffer(d,dtype=np.uint8);pred=((np.cumsum(v.astype(np.int64)-128)+128)&255).astype(np.uint8);rawbuf=np.empty(size,dtype=np.uint8);half=(size+1)//2;rawbuf[::2]=pred[:half];rawbuf[1::2]=pred[half:];raw=rawbuf.tobytes()
  else:need(n==size,'EXR raw fallback bytes exact')
  f=np.frombuffer(raw,dtype='<f4').reshape(rows,len(names),w)
  for j in range(rows):
   row=sy-y+j;need(row not in seen,'EXR unique decoded scanline');seen.add(row);out[row]=f[j]
 need(len(seen)==h and np.isfinite(out).all(),'EXR full finite channels')
 return {name:out[:,k,:]for k,name in enumerate(names)},{'dataWindow':data,'displayWindow':disp,'channels':names,'codec':'ZIP','floatBits':32}
