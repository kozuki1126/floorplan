"""Strict pre-B historical oblique repeat actual decoded RGBA and exact chunks.
No tolerance except five previously enumerated timing/provenance tEXt values.
"""
import sys,pathlib,hashlib,struct,zlib,json
from PIL import Image
allow={b'Date',b'RenderTime',b'cycles.ViewLayer.total_time',b'cycles.ViewLayer.render_time',b'cycles.ViewLayer.synchronization_time'}
def png(p):
 a=p.read_bytes();i=8;assert a[:8]==b'\x89PNG\r\n\x1a\n';exact=[];prov={}
 while i<len(a):
  n,t=struct.unpack_from('>I4s',a,i);v=a[i+8:i+8+n];crc=struct.unpack_from('>I',a,i+8+n)[0];assert zlib.crc32(t+v)==crc
  k=v.split(b'\x00',1)[0]if t==b'tEXt'else None
  if k in allow:assert k not in prov;prov[k]=v
  else:exact.append((t,v))
  i+=12+n
 assert set(prov)==allow and i==len(a) and exact[-1][0]==b'IEND'
 im=Image.open(p);assert im.mode=='RGBA' and im.size==(640,640)
 return exact,im.tobytes(),{k.decode():v.decode()for k,v in prov.items()}
h,a=map(pathlib.Path,sys.argv[1:]);sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(h)=='c8b2381b1edf7bb05cbe033b7eecde23c105545af15d6051e14abb8955d6b143'
old,new=png(h),png(a);ok=old[0]==new[0]and old[1]==new[1]
print(json.dumps({'terminal':'PASS_HISTORICAL_REPEAT_ALLOW_FIVE_PROVENANCE_ONLY'if ok else'HOLD_HISTORICAL_REPEAT','historicSHA':sha(h),'actualSHA':sha(a),'oldProvenance':old[2],'actualProvenance':new[2]},indent=2));sys.exit(0 if ok else 1)
