"""Inspect unchanged original Blender PNG chunks. No mutation or gate relaxation."""
from pathlib import Path
import struct,hashlib,json,zlib
from PIL import Image
import numpy as np
D=Path('/tmp/atelier-w1-rack-density-source-v1');A=D/'actual-triad';H=lambda b:hashlib.sha256(b).hexdigest()
def parse(b):
 assert b[:8]==b'\x89PNG\r\n\x1a\n';i=8;out=[]
 while i<len(b):
  n,t=struct.unpack_from('>I4s',b,i);d=b[i+8:i+8+n];crc=struct.unpack_from('>I',b,i+8+n)[0]
  assert len(d)==n and zlib.crc32(t+d)&0xffffffff==crc
  out.append((t.decode(),n,d,crc));i+=12+n
 assert i==len(b) and out[-1][0]=='IEND';return out
a=(A/'A0.png').read_bytes();b=(A/'A1.png').read_bytes();x=parse(a);y=parse(b);assert len(x)==len(y)
diff=[]
for k,(p,q)in enumerate(zip(x,y)):
 assert p[:2]==q[:2]
 if p!=q:
  assert p[0]==q[0]=='tEXt' and p[2].split(b'\0',1)[0]==q[2].split(b'\0',1)[0]
  diff.append({'index':k,'type':'tEXt','key':p[2].split(b'\0',1)[0].decode(),'A0':p[2].split(b'\0',1)[1].decode(),'A1':q[2].split(b'\0',1)[1].decode(),'A0ChunkSHA':H(p[2]),'A1ChunkSHA':H(q[2])})
assert {v['key']for v in diff}=={'Date','RenderTime','cycles.ViewLayer.total_time','cycles.ViewLayer.render_time','cycles.ViewLayer.synchronization_time'}
assert all(p==q for p,q in zip(x,y)if p[0]=='IDAT')
assert np.array_equal(np.asarray(Image.open(A/'A0.png').convert('RGB')),np.asarray(Image.open(A/'A1.png').convert('RGB')))
r=json.loads((A/'independent-local.json').read_bytes());assert r['terminal']=='HOLD_LOCAL_RIGHT2_KNIT_SIGNAL'and not r['gates']['A0_A1RawExact'] and all(v for k,v in r['gates'].items()if k!='A0_A1RawExact')
out={'terminal':'HOLD_RAW_PNG_TEXT_METADATA_ONLY_DIFF_DIAGNOSIS','A0SHA':H(a),'A1SHA':H(b),'A0Bytes':len(a),'A1Bytes':len(b),'rawPNGExact':False,'decodedRGBExact':True,'IDATChunksExact':True,'otherChunkBytesExact':True,'crcAllValid':True,'changedTextChunks':diff,'byteDiffCount':sum(m!=n for m,n in zip(a,b)),'originalGatePreserved':True,'sourceOrArtifactMutation':False,'actualRender':True,'localPixelSignalOnly':{k:r[k]for k in ['targetPixels','targetMedianMaxChannelDN','targetFractionMin20DN','controlLeftFractionMin20DN','controlCentralFloorFractionMin20DN']},'wholeQualityAdmission':False}
p=D/'png-chunk-diagnostic-actual.json';assert not p.exists();p.write_text(json.dumps(out,indent=2)+'\n');print(out)
