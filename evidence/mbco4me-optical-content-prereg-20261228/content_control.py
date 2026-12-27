"""New independent image-content identity contract, not retroactive raw PNG pass.
Only five verified Blender tEXt provenance keys may vary; no pixel masks/normalization.
Validate CRC, sequence and exact compressed image payloads, plus decoded RGBA.
"""
from pathlib import Path
import struct,zlib,hashlib,json,re,sys
from PIL import Image
KEYS={b'Date':rb'[0-9]{4}/[0-9]{2}/[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2}',
      b'RenderTime':rb'[0-9]+:[0-9]{2}\.[0-9]{2}',
      b'cycles.ViewLayer.total_time':rb'[0-9]+:[0-9]{2}\.[0-9]{2}',
      b'cycles.ViewLayer.render_time':rb'[0-9]+:[0-9]{2}\.[0-9]{2}',
      b'cycles.ViewLayer.synchronization_time':rb'[0-9]+:[0-9]{2}\.[0-9]{2}'}
REF='14e52d77ecdca9834df959faee7d3b3bfcaaf5256c6bdb323e2e30530cbd5c12'
HIST=Path('/tmp/mbco4me-camera-actual-NEW-1501/B.png')
HIST_SHA='64fde8dd1314b282b2749093de0eb1268d9885dafdf2d837ff4f7c87180b632d'
def sha(b):return hashlib.sha256(b).hexdigest()
def png(p):
 b=Path(p).read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n'
 off=8;parts=[];values={};idat=[]
 while off<len(b):
  assert off+12<=len(b)
  n,t=struct.unpack_from('>I4s',b,off);assert off+12+n<=len(b)
  q=b[off+8:off+8+n];crc=struct.unpack_from('>I',b,off+8+n)[0];assert zlib.crc32(t+q)&0xffffffff==crc
  record=(t,q,crc)
  if t==b'tEXt':
   k,sep,v=q.partition(b'\x00');assert sep
   if k in KEYS:
    assert k not in values and re.fullmatch(KEYS[k],v),(k,v)
    values[k]=v;record=(t,k,None) # only explicit proven provenance field, preserve position
  if t==b'IDAT':idat.append(q)
  parts.append(record);off+=12+n
  if t==b'IEND':assert n==0 and off==len(b);break
 assert off==len(b) and parts[0][0]==b'IHDR' and parts[-1][0]==b'IEND' and idat
 assert set(values)==set(KEYS)
 with Image.open(p)as im:
  assert im.format=='PNG' and im.size==(768,768) and im.mode=='RGBA',(im.size,im.mode)
  rgba=im.tobytes()
 return dict(raw=b,parts=parts,idat=idat,values=values,rgba=rgba)
def compare(a,b):
 A,B=png(a),png(b)
 assert A['parts']==B['parts'],'non-provenance chunk order/payload/CRC mismatch'
 assert A['idat']==B['idat'],'compressed IDAT mismatch'
 assert A['rgba']==B['rgba'],'decoded RGBA pixel mismatch'
 changes=[dict(key=k.decode(),first=A['values'][k].decode(),second=B['values'][k].decode())for k in KEYS if A['values'][k]!=B['values'][k]]
 return dict(rawSHA256=[sha(A['raw']),sha(B['raw'])],rawByteExact=A['raw']==B['raw'],decodedRGBA_SHA256=sha(A['rgba']),decodedPixelDifferences=0,idatChunkCount=len(A['idat']),idatSHA256=[sha(q)for q in A['idat']],otherChunkPayloadAndCRCExact=True,allowedProvenanceDifferences=changes)
def receipt(p):
 p=Path(p);j=json.loads(p.with_suffix('.json').read_text())
 assert j['sourceBlendSHA256']==REF and j['outputSHA256']==sha(p.read_bytes())
 assert j['camera']==[.38020030168819285,-1.788701786955064,.5745017469589809] and j['target']==[0,0,.3175] and j['lens']==50 and j['samples']==64 and j['seed']==713 and j['resolution']==[768,768] and j['render']=='Cycles_CPU1_AgX_denoiseOFF'
 assert all(x>=76.8 for x in j['actualAabbMarginsPx']+j['actualVertexMarginsPx'])
 assert all(abs(a-b)<1 for a,b in zip(j['actualAabbMarginsPx'],(82.92,185.98,169.82,105.02)))
 assert all(abs(a-b)<1 for a,b in zip(j['actualVertexMarginsPx'],(97.06,201.33,170.82,140.44)))
 return j
if __name__=='__main__':
 mode=sys.argv[1];assert mode in ('historical-diagnostic','B0','final')
 if mode=='historical-diagnostic':
  # Separate source evidence of provenance only. Original A0/A1 raw strict gate stays HOLD.
  c=compare(Path('/tmp/mbco4me-studio-2308/front-right.png'),Path('/tmp/mbco4me-camera-actual-NEW-1501/A1.png'))
  assert not c['rawByteExact'];print(json.dumps(dict(terminal='INDEPENDENT_CONTENT_DIAGNOSTIC_ORIGINAL_RAW_HOLD_UNCHANGED',control=c),indent=2))
 elif mode=='B0':
  b0=Path(sys.argv[2]);assert sha(HIST.read_bytes())==HIST_SHA
  receipt(HIST);receipt(b0);c=compare(HIST,b0)
  print(json.dumps(dict(terminal='PASS_B0_FRESH_CONTENT_VS_FROZEN_CAMERA_B',control=c),indent=2))
 else:
  b0,g,b1=map(Path,sys.argv[2:5]);assert sha(HIST.read_bytes())==HIST_SHA
  js=[receipt(p)for p in (b0,g,b1)]
  assert 'glassTransmissionBefore' not in js[0] and 'glassTransmissionBefore' not in js[2]
  assert js[1]['glassTransmissionBefore']==.88 and js[1]['glassTransmissionAfter']==1.
  rep=compare(b0,b1);hist=compare(HIST,b0)
  # G is a new actual diagnostic and must affect decoded pixels, not only timing data.
  P,Q=png(b0),png(g);assert P['rgba']!=Q['rgba'],'G has no pixel effect HOLD'
  c=0;mx=0
  for i in range(0,len(P['rgba']),4):
   ds=[abs(x-y)for x,y in zip(P['rgba'][i:i+4],Q['rgba'][i:i+4])];c+=any(ds);mx=max(mx,*ds)
  # fixed role patches; metrics are not calibrated optical transmittance or pass thresholds
  import statistics
  rs={'guard_center':(360,385),'left_rail_0':(183,496),'left_rail_1':(181,444),'left_rail_2':(180,391),'left_rail_3':(179,338)}
  cs={'ruby':(535,290),'metal_front':(111,272),'right_side':(593,357)}
  def lum(im,x,y,r):
   return [.2126*R+.7152*G+.0722*B for Y in range(y-r,y+r+1)for X in range(x-r,x+r+1)for R,G,B in [im.getpixel((X,Y))]]
  def observe(path):
   im=Image.open(path).convert('RGB');o={};med=statistics.median
   for k,(x,y)in rs.items():
    p,u,v=med(lum(im,x,y,3)),med(lum(im,x,y-12,3)),med(lum(im,x,y+12,3))
    o[k]=dict(anchorMedian=p,flankMedians=[u,v],localContrast=abs(p-(u+v)/2))
   for k,(x,y)in cs.items():o[k]=dict(controlMedian=med(lum(im,x,y,5)))
   return o
  ob,og=observe(b0),observe(g)
  print(json.dumps(dict(terminal='PASS_OPTICAL_CONTENT_CONTROL_VISUAL_REVIEW_REQUIRED',originalRawPNGHoldPreserved=True,freshB0vsHistorical=hist,freshB0vsB1=rep,G_SHA256=sha(Q['raw']),G_changedPixels=c,G_maxChannelDiff=mx,before=ob,after=og,improvedLocalContrastCount=sum(og[k]['localContrast']>ob[k]['localContrast']for k in rs),scope='renderer-only one transmission scalar; no physical optical measurement or source/normal catalog approval'),indent=2))
