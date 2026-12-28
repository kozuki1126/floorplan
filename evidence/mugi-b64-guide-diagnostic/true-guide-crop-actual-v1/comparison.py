#!/usr/bin/env python3
"""Actual historic guide crop A64/B512, separate invalid masks; display only, no new render."""
import pathlib,json,hashlib,struct,zlib,io,base64
import numpy as np
from PIL import Image,ImageDraw
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
def exr(p,kind):
 b=p.read_bytes();assert struct.unpack_from('<II',b)==(20000630,2)
 def zstr(i):
  k=b.index(b'\0',i);return b[i:k].decode(),k+1
 a={};i=8
 while b[i]!=0:
  n,i=zstr(i);t,i=zstr(i);l=struct.unpack_from('<I',b,i)[0];i+=4;a[n]=(t,b[i:i+l]);i+=l
 i+=1
 assert a['compression']==('compression',b'\x03') and struct.unpack('<iiii',a['dataWindow'][1])==(0,0,119,34),'crop EXR extent exact'
 ch=[];x=a['channels'][1];k=0
 while x[k]!=0:
  n=x.index(b'\0',k);name=x[k:n].decode();t,lin,xs,ys=struct.unpack_from('<iB3xii',x,n+1);assert (t,lin,xs,ys)==(2,0,1,1);ch.append(name);k=n+17
 want=['X','Y','Z']if kind=='normal'else['R','G','B'];assert set(ch)==set(want)and len(ch)==3
 offsets=struct.unpack_from('<QQQ',b,i);rows=[]
 for bi,o in enumerate(offsets):
  y,n=struct.unpack_from('<ii',b,o);assert y==bi*16
  h=min(16,35-y);z=b[o+8:o+8+n];need=h*3*120*4
  if n==need:raw=z
  else:
   d=zlib.decompress(z);assert len(d)==need
   q=np.frombuffer(d,dtype=np.uint8).astype(np.int64);q[1:]-=128;q=np.cumsum(q).astype(np.uint8);v=np.empty(need,dtype=np.uint8);half=(need+1)//2;v[::2]=q[:half];v[1::2]=q[half:];raw=v.tobytes()
  a0=np.frombuffer(raw,dtype='<f4').reshape(h,3,120).transpose(0,2,1);rows.append(a0[:,:,[ch.index(k)for k in want]])
 return np.ascontiguousarray(np.concatenate(rows,axis=0))

out=P('/tmp/mugi-glass-true-guide-crop-actual-v1')
a=P('/tmp/mugi-glass-true-guide-crop-audit-v1.json');assert H(a.read_bytes())=='ac7d7ce00ecbf6d244eaa90ffbf4cf4153911dc8ab5e8ad5a753115ce3517760'
audit=json.loads(a.read_text());assert audit['terminal']=='HOLD_GLASS_CROP_ALBEDO_RANGE_PERSISTS_AT_512SPP'
rec=json.loads((out/'receipt.json').read_text());assert rec['terminal']=='MUGI_GLASS_TRUE_GUIDE_CROP_CAPTURE_RANGE_PENDING'
canvas=Image.new('RGB',(1032,420),(27,32,38));draw=ImageDraw.Draw(canvas);draw.text((16,12),'MUGI window true-guide test: actual crop only | HOLD',fill=(245,246,248));draw.text((16,32),'Same source, camera, lights. A0 64 spp  /  B 512 spp. NOT a new full render.',fill=(192,205,215))
rows=[]
for arm,X,spp,expected in [('A0',16,64,233),('B',536,512,296)]:
 q=next(r for r in rec['arms']if r['arm']==arm);p=out/q['file'];assert H(p.read_bytes())==q['sha256']
 with Image.open(p)as im:assert im.mode=='RGB' and im.size==(120,35);original=im.copy()
 f=next(r for r in q['trueFloatGuideFiles']if r['kind']=='albedo');g=out/f['file'];assert H(g.read_bytes())==f['sha256'];v=exr(g,'albedo');assert H(v.tobytes())==audit['arms'][arm]['albedo']['floatSHA']
 flag=((v<0)|(v>1)).any(2);assert int(flag.sum())==expected;overlay=original.copy()
 for y,x in np.argwhere(flag):overlay.putpixel((int(x),int(y)),(240,47,74))
 canvas.paste(original.resize((480,140),Image.Resampling.NEAREST),(X,66));canvas.paste(overlay.resize((480,140),Image.Resampling.NEAREST),(X,241))
 draw.text((X,51),f'A0: {spp} spp actual RGB crop' if arm=='A0' else f'B: {spp} spp actual RGB crop',fill=(238,240,242))
 draw.text((X,224),f'Invalid albedo mask: {expected} pixels',fill=(249,126,143))
 draw.text((X,389),f"Max {audit['arms'][arm]['albedo']['max']:.4f} | {audit['arms'][arm]['albedo']['outOfRangeComponents']} invalid components",fill=(235,238,240))
 rows.append({'arm':arm,'sourcePNG':q['file'],'sourcePNGSHA':H(p.read_bytes()),'sourceCropRGBSHA':H(original.tobytes()),'sourceAlbedoEXRSHA':H(g.read_bytes()),'invalidPixels':expected,'invalidComponents':audit['arms'][arm]['albedo']['outOfRangeComponents'],'max':audit['arms'][arm]['albedo']['max']})
buf=io.BytesIO();canvas.save(buf,format='PNG',compress_level=6);b=buf.getvalue()
receipt={'terminal':'ACTUAL_MUGI_CROP_64_512_HOLD_COMPARISON_DISPLAY_ONLY','originalAuditSHA':H(a.read_bytes()),'sourceReceiptSHA':H((out/'receipt.json').read_bytes()),'sourceROI':[240,155,360,190],'arms':rows,'displayScaleNearest':4,'overlayRGB':[240,47,74],'imageSHA256':H(b),'imageBytes':len(b),'imageDimensions':list(canvas.size),'sourceUnchanged':True,'noNewRender':True,'guideAdmission':False}
print(json.dumps({'receipt':receipt,'b64':base64.b64encode(b).decode()}))
