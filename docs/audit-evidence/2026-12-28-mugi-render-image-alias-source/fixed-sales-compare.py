#!/usr/bin/env python3
"""Independent RIMG1 fixed-camera probe/render equivalence only."""
import pathlib,hashlib,json,sys,struct,zlib
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
PINS=['c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09','ea741c8af100e2380d3704893445f1f9d9e3173d3e0207f74ecd45ca92b8264e','c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09']
ALLOWED={'Date','RenderTime','cycles.ViewLayer.total_time','cycles.ViewLayer.render_time','cycles.ViewLayer.synchronization_time'}
def png(p):
 b=p.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n';pos=8;chunks=[];timing={}
 while pos<len(b):
  n,k=struct.unpack_from('>I4s',b,pos);end=pos+12+n;assert end<=len(b)
  data=b[pos+8:pos+8+n];crc=struct.unpack_from('>I',b,pos+8+n)[0];assert zlib.crc32(k+data)&0xffffffff==crc
  if k==b'tEXt':
   name,value=data.split(b'\0',1);name=name.decode('latin1')
   if name in ALLOWED:assert name not in timing;timing[name]=value.decode('latin1')
   else:chunks.append((k.decode(),H(data)))
  else:chunks.append((k.decode(),H(data)))
  pos=end
 assert pos==len(b) and chunks[-1][0]=='IEND' and chunks[0][0]=='IHDR' and any(k=='IDAT' for k,_ in chunks)
 with Image.open(p)as im:
  assert im.size==(640,360);pixels=im.convert('RGBA').tobytes()
 return dict(fileSHA=H(b),decodedRGBASHA=H(pixels),allNonTimingChunks=chunks,timing=timing)
mode=sys.argv[1];assert mode in ('probe','render')and len(sys.argv)==6
files=[P(s)for s in sys.argv[2:5]];out=P(sys.argv[5]);assert not out.exists()
r=dict(terminal='HOLD_RIMG_FIXED_SALES_ALIAS_COMPARE',scope='Same current raw source and image-alias derivative, fixed camera/rig only. no public/native/video/quality admission')
try:
 raw=[f.read_bytes()for f in files];q=[json.loads(x)for x in raw]
 assert [v['arm']for v in q]==['A0','B','A1'] and [v['rawSHA']for v in q]==PINS
 assert all(v['mode']==mode for v in q)and all(v['blenderVersion']==q[0]['blenderVersion'] and v['pose']==q[0]['pose'] and v['meta']==q[0]['meta']for v in q)
 r['receipts']=[H(b)for b in raw];r['actualGeometryCameraMasksExact']=True;r['meta']=q[0]['meta']
 if mode=='probe':
  assert all(v['terminal']=='PASS_RIMG_FIXED_SALES_ALIAS_PROBE_ONLY'for v in q);r['terminal']='PASS_RIMG_FIXED_SALES_ALIAS_PROBE_EQUIVALENCE_ONLY'
 else:
  assert all(v['terminal']=='CAPTURED_RIMG_FIXED_SALES_ALIAS_STILL_PENDING_COMPARE'for v in q)
  rows=[png(f.parent/'actual.png')for f in files];assert [x['fileSHA']for x in rows]==[x['pngSHA']for x in q]
  r['actualImages']=rows
  assert all(x['decodedRGBASHA']==rows[0]['decodedRGBASHA'] and x['allNonTimingChunks']==rows[0]['allNonTimingChunks'] for x in rows)
  assert all(set(x['timing'])==set(rows[0]['timing']) for x in rows)
  r['terminal']='PASS_RIMG_FIXED_SALES_ALIAS_ACTUAL_STILL_PIXEL_EXACT_ONLY';r['allDecodedRGBAAndNonTimingChunksExact']=True
except Exception as e:r['error']=repr(e)
out.write_text(json.dumps(r,indent=2)+'\n');print(r['terminal']);sys.exit(0 if r['terminal'].startswith('PASS')else 2)
