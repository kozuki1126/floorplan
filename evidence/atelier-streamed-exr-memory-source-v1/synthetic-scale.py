"""Synthetic scale fixture from exact existing decoded channels, no new render or image-quality claim."""
import sys,struct,zlib,hashlib,importlib.util,json
from pathlib import Path as P
import numpy as np
D=P('/tmp/atelier-streamed-exr-memory-source-v1')
def mod(p):
 s=importlib.util.spec_from_file_location('ref',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
src=P(sys.argv[1]);dst=P(sys.argv[2]);scale=int(sys.argv[3]);assert scale in(3,6) and not dst.exists();raw=src.read_bytes();a,header=mod(D/'reference-full.py').decode(raw,(640,360));names=header['channels'];assert len(names)==5;W,H=640*scale,360*scale
pack=struct.pack
def attr(n,t,v):return n.encode()+b'\0'+t.encode()+b'\0'+pack('<I',len(v))+v
ch=b''.join(n.encode()+b'\0'+pack('<iB3xii',2,0,1,1)for n in names)+b'\0'
head=b'\x76\x2f\x31\x01'+pack('<I',0x402)+attr('dataWindow','box2i',pack('<4i',0,0,W-1,H-1))+attr('displayWindow','box2i',pack('<4i',0,0,W-1,H-1))+attr('compression','compression',b'\3')+attr('lineOrder','lineOrder',b'\0')+attr('channels','chlist',ch)+attr('pixelAspectRatio','float',pack('<f',1))+attr('screenWindowCenter','v2f',pack('<2f',0,0))+attr('screenWindowWidth','float',pack('<f',1))+b'\0'
blocks=(H+15)//16;offsets=[]
with dst.open('xb')as f:
 f.write(head);offset_pos=f.tell();f.write(b'\0'*(8*blocks))
 for y in range(0,H,16):
  nr=min(16,H-y);rows=np.arange(y,y+nr)//scale
  # Repeat exact source channel values; no resampling or synthetic rendering.
  v=np.stack([np.repeat(a[k][rows,:],scale,axis=1)for k in names],axis=1).astype('<f4',copy=False)
  raw=v.tobytes();q=np.frombuffer(raw,dtype=np.uint8);r=np.r_[q[::2],q[1::2]];e=np.empty_like(r);e[0]=r[0];e[1:]=r[1:]-r[:-1]+np.uint8(128);comp=zlib.compress(e.tobytes(),3);payload=comp if len(comp)<len(raw)else raw
  offsets.append(f.tell());f.write(pack('<ii',y,len(payload)));f.write(payload)
 f.seek(offset_pos);f.write(pack('<'+'Q'*len(offsets),*offsets))
def sha(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while b:=f.read(1024*1024):h.update(b)
 return h.hexdigest()
print(json.dumps({'terminal':'SYNTHETIC_EXACT_CHANNEL_REPEAT_FIXTURE_ONLY','sourceSHA256':sha(src),'syntheticSHA256':sha(dst),'width':W,'height':H,'channels':names,'scale':scale,'uncompressedChannelBytes':W*H*len(names)*4,'rendered':False,'qualityClaim':False},indent=2))
