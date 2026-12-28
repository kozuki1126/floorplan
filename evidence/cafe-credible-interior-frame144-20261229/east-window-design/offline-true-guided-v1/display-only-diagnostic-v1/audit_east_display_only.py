#!/usr/bin/env python3
"""Independent PNG8/16 display diagnostic from exact existing East raw, no filter/renderer."""
import sys,json,hashlib,struct,zlib
from pathlib import Path
import numpy as np
P=Path;H=lambda b:hashlib.sha256(b).hexdigest()
def need(v,m):
 if not v:raise ValueError(m)
def exact(p,h):
 b=P(p).read_bytes();need(H(b)==h,'pin '+str(p));return b
def png(raw):
 need(raw[:8]==b'\x89PNG\r\n\x1a\n','PNG signature');pos=8;chunks=[];hdr=None;ids=bytearray();ended=False
 while pos<len(raw):
  n=struct.unpack_from('>I',raw,pos)[0];k=raw[pos+4:pos+8];v=raw[pos+8:pos+8+n];crc=struct.unpack_from('>I',raw,pos+8+n)[0];need(len(v)==n and zlib.crc32(k+v)&0xffffffff==crc,'PNG CRC');pos+=12+n;chunks.append(k.decode())
  if k==b'IHDR':need(hdr is None and n==13,'IHDR');hdr=struct.unpack('>IIBBBBB',v)
  elif k==b'IDAT':ids.extend(v)
  elif k==b'IEND':need(n==0 and pos==len(raw),'IEND exact');ended=True;break
 need(ended and hdr is not None,'PNG terminal');w,h,depth,col,comp,fil,inter=hdr
 need((w,h)==(640,360)and depth in (8,16)and (col,comp,fil,inter)==(2,0,0,0),'RGB8/16 noninterlace')
 bpp=3*(depth//8);stride=w*bpp;src=zlib.decompress(ids);need(len(src)==(stride+1)*h,'scanline size')
 out=np.empty((h,stride),dtype=np.uint8);prev=np.zeros(stride,np.uint8)
 def paeth(a,b,c):
  p=a+b-c;pa=abs(p-a);pb=abs(p-b);pc=abs(p-c);return a if pa<=pb and pa<=pc else b if pb<=pc else c
 for yy in range(h):
  start=yy*(stride+1);ft=src[start];data=np.frombuffer(src,dtype=np.uint8,count=stride,offset=start+1);row=np.empty(stride,np.uint8)
  need(ft in range(5),'PNG filter')
  if ft==0:row[:]=data
  elif ft==2:row[:]=(data.astype(np.uint16)+prev.astype(np.uint16))&255
  elif ft==1:
   for x in range(bpp):row[x::bpp]=(np.cumsum(data[x::bpp],dtype=np.uint64)&255).astype(np.uint8)
  else:
   for x in range(stride):
    a=int(row[x-bpp])if x>=bpp else 0;b=int(prev[x]);c=int(prev[x-bpp])if x>=bpp else 0;v=(a+b)//2 if ft==3 else paeth(a,b,c);row[x]=(int(data[x])+v)&255
  out[yy]=row;prev=row
 arr=out.reshape(h,w,3)if depth==8 else np.frombuffer(out.tobytes(),dtype='>u2').reshape(h,w,3)
 return arr.astype(np.int32),{'depth':depth,'chunks':chunks,'decodedNetworkOrderSHA':H(out.tobytes())}
def diff(a,b):
 z=a-b;u,n=np.unique(z,return_counts=True);return {'changedPixels':int(np.any(z!=0,axis=2).sum()),'maxAbs':int(np.abs(z).max()),'meanAbs':float(np.abs(z).mean()),'signedMeanRGB':z.mean((0,1)).tolist(),'histogram':{str(int(k)):int(v)for k,v in zip(u,n)}}
O=P(sys.argv[1]);S=sys.argv[2];r=json.loads(exact(O/'receipt.json',S));need(r['terminal']=='EAST_DISPLAY_DIAGNOSTIC_CAPTURE_ONLY'and len(r['arms'])==10,'actual fixed arms complete')
a={};headers={}
for q in r['arms']:a[q['id']],headers[q['id']]=png(exact(O/q['file'],q['sha256']))
C=P('/tmp/east-court-linear-guide-capture-v1');old=P('/tmp/east-court-offline-guided-v1')
original,_=png(exact(C/'A0-raw.png','b551e37126ff69a065e7c2a2ae2d9d1cfaf7a46190d3aa04a50fef7fb6d74149'))
bridge,_=png(exact(old/'A0.png','f252444a5c0799d6f4415f4207370f65399cb8bb8c2dcda551f6182cf98a650f'))
need(not np.array_equal(original,bridge),'prior strict HOLD retained')
name='P1-exr-follow-default8';base=a[name];h=a['H0-exr-follow-default16']
d8={k:{'againstOriginalRaw':diff(v,original),'againstPriorBridge':diff(v,bridge),'againstDirectFollowDefault':diff(v,base)}for k,v in a.items()if headers[k]['depth']==8}
d16={k:diff(v,h)for k,v in a.items()if headers[k]['depth']==16}
quant={}
for k,v in a.items():
 if headers[k]['depth']!=16:continue
 floor=v//257;nearest=(v+128)//257
 quant[k]={'floorToActualOriginal8':diff(floor,original),'nearestToActualOriginal8':diff(nearest,original),'floorToDirectDefault8':diff(floor,base),'nearestToDirectDefault8':diff(nearest,base)}
out={'terminal':'EAST_DISPLAY_ONLY_DIAGNOSTIC_NOT_ADMISSION','sourceReceiptSHA':S,'rawOriginal8SameAsPriorBridge':False,'historicalDitherNotRecorded':True,'actualReconstructedDefaultDither':r['defaultDitherObserved'],'actualReconstructedOutputOverride':r['defaultOutputOverrideObserved'],'sameRouteRepeat8':bool(np.array_equal(base,a['P1-repeat-exr-follow-default8'])),'historicalBridgeReproduced8':bool(np.array_equal(bridge,a['P0-pfm-follow-default8'])),'directPFMActual8Exact':bool(np.array_equal(base,a['P0-pfm-follow-default8'])),'directPFMActual16Exact':bool(np.array_equal(h,a['H1-pfm-follow-default16'])),'arms8':d8,'arms16':d16,'diagnosticQuantizationModels':quant,'noRender':True,'noFilter':True,'priorHOLDUnchanged':True,'windowRegressionSeparate':True,'qualityAdmission':False,'interpretationLimit':'16-bit comparisons only within same source display route. Historical actual raw has no paired native16 image or recorded dither; no definitive attribution solely to quantization or dithering. Explicit dither-off diagnostic is not eligible for prior gate. Do not reclassify prior strict HOLD or window patch regression.'}
print(json.dumps(out,indent=2,allow_nan=False))
