"""Historical G32 vs fresh G32 identical source/control only, no threshold relaxation."""
from pathlib import Path
import sys,json,hashlib,struct,zlib,re
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
old=Path('/tmp/tsr-optical-actual-1820/G.png');new=Path(sys.argv[1]);assert H(old.read_bytes())=='2724e88a48f14d259f47dc980fcd386c082890d5680de9b62a50e6ef8a66b90b'
KEYS={b'Date':rb'[0-9]{4}/[0-9]{2}/[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2}',b'RenderTime':rb'[0-9]+:[0-9]{2}\.[0-9]{2}',b'cycles.ViewLayer.total_time':rb'[0-9]+:[0-9]{2}\.[0-9]{2}',b'cycles.ViewLayer.render_time':rb'[0-9]+:[0-9]{2}\.[0-9]{2}',b'cycles.ViewLayer.synchronization_time':rb'[0-9]+:[0-9]{2}\.[0-9]{2}'}
def png(p):
 b=p.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n';o=8;parts=[];prov={};idat=[]
 while o<len(b):
  assert o+12<=len(b);n,t=struct.unpack_from('>I4s',b,o);assert o+12+n<=len(b);q=b[o+8:o+8+n];crc=struct.unpack_from('>I',b,o+8+n)[0];assert zlib.crc32(t+q)&0xffffffff==crc;r=(t,q,crc)
  if t==b'tEXt':
   k,sep,v=q.partition(b'\x00');assert sep
   if k in KEYS:assert k not in prov and re.fullmatch(KEYS[k],v);prov[k]=v;r=(t,k,None)
  if t==b'IDAT':idat.append(q)
  parts.append(r);o+=n+12
  if t==b'IEND':assert n==0 and o==len(b);break
 assert set(prov)==set(KEYS)and parts[0][0]==b'IHDR'and parts[-1][0]==b'IEND'and idat
 im=Image.open(p);assert im.mode=='RGBA'and im.size==(640,640)
 return dict(raw=b,parts=parts,prov=prov,idat=idat,rgba=im.tobytes())
a,b=map(png,(old,new));x,y=[json.loads(p.with_suffix('.json').read_text())for p in (old,new)]
assert x['outputSHA256']==H(a['raw'])and y['outputSHA256']==H(b['raw'])
del x['outputSHA256'],y['outputSHA256']
assert x['mode']==y['mode']=='G' and x['samples']==y['samples']==32
sourceEqual=x==y;rgbaEqual=a['rgba']==b['rgba'];idatEqual=a['idat']==b['idat'];chunksEqual=a['parts']==b['parts']
diff=sum(a['rgba'][i:i+4]!=b['rgba'][i:i+4]for i in range(0,len(a['rgba']),4))
q={'status':'PASS_HISTORICAL_G32_EXACT_CONTENT_PARITY'if sourceEqual and rgbaEqual and idatEqual and chunksEqual else'HOLD_HISTORICAL_G32_CROSS_VM_PARITY','sourceReceiptExceptOutputSHAExact':sourceEqual,'RGBAExact':rgbaEqual,'IDATExact':idatEqual,'nonProvenanceChunksExact':chunksEqual,'differentPixels':diff,'pixels':640*640,'oldPNG_SHA256':H(a['raw']),'freshPNG_SHA256':H(b['raw']),'oldRGBA_SHA256':H(a['rgba']),'freshRGBA_SHA256':H(b['rgba']),'allowedTimingKeys':[k.decode() for k in KEYS if a['prov'][k]!=b['prov'][k]],'oldSourceVisualHOLD':True,'nativeAdmission':False}
print(json.dumps(q,indent=2));sys.exit(0 if q['status'].startswith('PASS')else 2)
