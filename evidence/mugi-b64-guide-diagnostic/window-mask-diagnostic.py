#!/usr/bin/env python3
"""Read-only historic PNG crop + separate invalid guide overlay. No full image decode or new render."""
import pathlib,struct,zlib,hashlib,json,io,base64
from PIL import Image,ImageDraw
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
p=P('/tmp/mugi-xfx-B64-guide-actual/B64.png');raw=p.read_bytes();assert H(raw)=='9ab85a9fd5958cfd7c2c93bcd436224daa2ce3e63a0e65d86a6a3dc356e2ec35'
assert raw[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack_from('>IIBBBBB',raw,16)==(960,540,8,2,0,0,0)
badp=P('/tmp/mugi-xfx-crop-convergence-v2-prereg/invalid-albedo-pixels.json');bb=badp.read_bytes();assert H(bb)=='1aacbf63d19c558508a918e9b9d47de5ddb7f93bc7c934c41f8229e07a00fbb2'
bad=json.loads(bb);pts={tuple(r)for r in bad['pixelsTopDownXY']};assert len(pts)==233 and bad['sourceAlbedoSHA']=='a00087f5a99862ead5848ebdc3682aeaa07527ad13edab6c83957ec18b556f64'
x0,y0,x1,y1=240,155,360,190;stride=960*3;need=y1*(stride+1)
# PNG predictors require preceding rows; decode only through row189, retain only ROI bytes.
d=zlib.decompressobj();buf=bytearray();off=8;idats=0
while off<len(raw) and len(buf)<need:
 n,k=struct.unpack_from('>I4s',raw,off);end=off+12+n;assert end<=len(raw)
 payload=raw[off+8:off+8+n];assert zlib.crc32(k+payload)&0xffffffff==struct.unpack_from('>I',raw,off+8+n)[0]
 if k==b'IDAT':
  buf+=d.decompress(payload,max_length=need-len(buf));idats+=1
 off=end
assert len(buf)==need
def paeth(a,b,c):
 p=a+b-c;pa,pb,pc=abs(p-a),abs(p-b),abs(p-c)
 return a if pa<=pb and pa<=pc else b if pb<=pc else c
prev=bytearray(stride);crop=bytearray()
for y in range(y1):
 start=y*(stride+1);f=buf[start];row=bytearray(buf[start+1:start+1+stride]);assert f in (0,1,2,3,4)
 if f:
  for i in range(stride):
   a=row[i-3] if i>=3 else 0;b=prev[i];c=prev[i-3] if i>=3 else 0
   row[i]=(row[i]+(a if f==1 else b if f==2 else (a+b)//2 if f==3 else paeth(a,b,c)))&255
 if y>=y0:crop.extend(row[x0*3:x1*3])
 prev=row
assert len(crop)==120*35*3 and all(x0<=x<x1 and y0<=y<y1 for x,y in pts)
original=Image.frombytes('RGB',(120,35),bytes(crop));overlay=original.copy();mask=Image.new('1',(120,35),0)
for x,y in pts:
 overlay.putpixel((x-x0,y-y0),(240,47,74));mask.putpixel((x-x0,y-y0),1)
assert sum(mask.getdata())==233
# Separate display panels: left original retained, right visualization only. Nearest-neighbor display enlargement; no new render.
scale=4;panelW,panelH=120*scale,35*scale
canvas=Image.new('RGB',(1032,226),(27,32,38));draw=ImageDraw.Draw(canvas)
draw.text((16,12),'MUGI - historic B64 window: true-guide range HOLD',fill=(245,246,247))
draw.text((16,32),'Existing actual render, ROI x240:360 / y155:190. NOT a new render.',fill=(191,203,214))
canvas.paste(original.resize((panelW,panelH),Image.Resampling.NEAREST),(16,58));canvas.paste(overlay.resize((panelW,panelH),Image.Resampling.NEAREST),(536,58))
draw.text((16,204),'A: original actual RGB crop (4x nearest display)',fill=(235,238,240))
draw.text((536,204),'B: same crop + red invalid-albedo mask (233 pixels)',fill=(250,128,144))
o=io.BytesIO();canvas.save(o,format='PNG',compress_level=6);res=o.getvalue()
receipt={'terminal':'HISTORIC_ACTUAL_CROP_SEPARATE_INVALID_GUIDE_MASK_DIAGNOSTIC_ONLY','sourcePNG':str(p),'sourcePNG_SHA256':H(raw),'sourceGuideAlbedoSHA256':bad['sourceAlbedoSHA'],'invalidCoordinatesSHA256':H(bb),'ROI':[x0,y0,x1,y1],'decodedRowsOnly':[0,y1-1],'decodedBytesBeforeCrop':need,'IDATChunksRead':idats,'originalCropDecodedRGBSHA256':H(bytes(crop)),'maskPixels':233,'maskColorRGB':[240,47,74],'displayScaleNearest':scale,'imageDimensions':list(canvas.size),'diagnosticImageSHA256':H(res),'diagnosticImageBytes':len(res),'sourcePixelsUnchanged':True,'noNewRender':True,'rightOverlayVisualizationOnly':True}
print(json.dumps({'receipt':receipt,'b64':base64.b64encode(res).decode()}))
