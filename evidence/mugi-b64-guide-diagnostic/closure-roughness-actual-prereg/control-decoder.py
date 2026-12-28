#!/usr/bin/env python3
"""Tiny exact PNG/EXR crop decoders for actual prerequisite control. Stdlib only, no full-scene data."""
import struct,zlib,hashlib,pathlib
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
def png_rgb(p):
 b=P(p).read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>IIBBBBB',b,16)==(120,35,8,2,0,0,0)
 i=8;dat=[]
 while i<len(b):
  n,k=struct.unpack_from('>I4s',b,i);end=i+12+n;assert end<=len(b)
  d=b[i+8:i+8+n];assert zlib.crc32(k+d)&0xffffffff==struct.unpack_from('>I',b,i+8+n)[0]
  if k==b'IDAT':dat.append(d)
  i=end
  if k==b'IEND':assert i==len(b);break
 flat=zlib.decompress(b''.join(dat));stride=360;assert len(flat)==35*(stride+1)
 def paeth(a,b,c):
  p=a+b-c;pa,pb,pc=abs(p-a),abs(p-b),abs(p-c)
  return a if pa<=pb and pa<=pc else b if pb<=pc else c
 prev=bytearray(stride);rows=[]
 for y in range(35):
  i=y*(stride+1);f=flat[i];row=bytearray(flat[i+1:i+1+stride]);assert f in (0,1,2,3,4)
  for x in range(stride):
   if not f:break
   a=row[x-3]if x>=3 else 0;b=prev[x];c=prev[x-3]if x>=3 else 0
   row[x]=(row[x]+(a if f==1 else b if f==2 else (a+b)//2 if f==3 else paeth(a,b,c)))&255
  rows.append(bytes(row));prev=row
 return b''.join(rows)
def exr_float(p,kind):
 b=P(p).read_bytes();assert struct.unpack_from('<II',b)==(20000630,2)
 def zstr(i):
  j=b.index(b'\0',i);return b[i:j].decode(),j+1
 a={};i=8
 while b[i]!=0:
  n,i=zstr(i);t,i=zstr(i);l=struct.unpack_from('<I',b,i)[0];i+=4;a[n]=(t,b[i:i+l]);i+=l
 i+=1
 assert a['compression']==('compression',b'\x03')and struct.unpack('<iiii',a['dataWindow'][1])==(0,0,119,34)
 ch=[];x=a['channels'][1];k=0
 while x[k]!=0:
  n=x.index(b'\0',k);name=x[k:n].decode();t,lin,xs,ys=struct.unpack_from('<iB3xii',x,n+1);assert (t,lin,xs,ys)==(2,0,1,1);ch.append(name);k=n+17
 want=['X','Y','Z']if kind=='normal'else['R','G','B'];assert set(ch)==set(want)and len(ch)==3
 offsets=struct.unpack_from('<QQQ',b,i);rows=bytearray()
 for bi,o in enumerate(offsets):
  y,n=struct.unpack_from('<ii',b,o);assert y==bi*16
  h=min(16,35-y);z=b[o+8:o+8+n];need=h*3*120*4
  if n==need:raw=z
  else:
   d=bytearray(zlib.decompress(z));assert len(d)==need
   for k in range(1,len(d)):d[k]=(d[k]+d[k-1]-128)&255
   raw=bytearray(need);half=(need+1)//2;raw[::2]=d[:half];raw[1::2]=d[half:]
  for r in range(h):
   base=r*3*120*4
   for px in range(120):
    for c in want:
     q=base+ch.index(c)*120*4+px*4;rows.extend(raw[q:q+4])
 assert len(rows)==35*120*3*4
 return bytes(rows)
