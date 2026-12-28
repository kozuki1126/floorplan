#!/usr/bin/env python3
"""Independent 6-frame true-guide + source-owner temporal diagnostic, no filtering or video admission."""
import pathlib,sys,json,hashlib,struct,zlib,math
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
out=P(sys.argv[1]);dest=P(sys.argv[2]);assert not dest.exists()
w,h=320,180;N=w*h
report={'terminal':'HOLD_MUGI_SIX_FRAME_TECHNICAL_DIAGNOSTIC','scope':'native 4spp draft; guide range strict, geometry-reprojected total temporal variation (not noise alone); no filtering, movie, quality/physical admission','filterAdmission':False,'videoAdmission':False}
def decoded(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(w,h);return np.array(im)
def exr(p,kind):
 b=p.read_bytes();assert struct.unpack_from('<II',b)==(20000630,2)
 def zstr(i):
  j=b.index(b'\0',i);return b[i:j].decode(),j+1
 a={};i=8
 while b[i]!=0:
  n,i=zstr(i);t,i=zstr(i);l=struct.unpack_from('<I',b,i)[0];i+=4;a[n]=(t,b[i:i+l]);i+=l
 i+=1
 assert a['compression']==('compression',b'\x03')and struct.unpack('<iiii',a['dataWindow'][1])==(0,0,w-1,h-1)
 ch=[];x=a['channels'][1];k=0
 while x[k]!=0:
  n=x.index(b'\0',k);name=x[k:n].decode();t,lin,xs,ys=struct.unpack_from('<iB3xii',x,n+1);assert (t,lin,xs,ys)==(2,0,1,1);ch.append(name);k=n+17
 want=['X','Y','Z']if kind=='normal'else['R','G','B'];assert set(ch)==set(want)and len(ch)==3
 offsets=struct.unpack_from('<'+'Q'*math.ceil(h/16),b,i);rows=[]
 for bi,o in enumerate(offsets):
  y,n=struct.unpack_from('<ii',b,o);assert y==bi*16
  bh=min(16,h-y);z=b[o+8:o+8+n];need=bh*3*w*4
  if n==need:raw=z
  else:
   d=zlib.decompress(z);assert len(d)==need
   q=np.frombuffer(d,dtype=np.uint8).astype(np.int64);q[1:]-=128;q=np.cumsum(q).astype(np.uint8);v=np.empty(need,dtype=np.uint8);half=(need+1)//2;v[::2]=q[:half];v[1::2]=q[half:];raw=v.tobytes()
  aa=np.frombuffer(raw,dtype='<f4').reshape(bh,3,w).transpose(0,2,1);rows.append(aa[:,:,[ch.index(k)for k in want]])
 return np.ascontiguousarray(np.concatenate(rows,axis=0))
def inspect_file(row):
 p=out/row['file'];assert p.is_file()and p.stat().st_size==row['bytes']and H(p)==row['sha256'];return p
def interior(c):
 x=c.reshape(h,w);z=np.zeros((h,w),bool);k=x[2:-2,2:-2];a=k!=0
 for dy in range(-2,3):
  for dx in range(-2,3):a=a&(x[2+dy:h-2+dy,2+dx:w-2+dx]==k)
 z[2:-2,2:-2]=a;return z.ravel()
def axes(pose):
 pos=np.array(pose['blenderXYZm']);f=np.array(pose['blenderTargetXYZm'])-pos;f/=np.linalg.norm(f)
 rt=np.cross(f,[0,0,1]);rt/=np.linalg.norm(rt);up=np.cross(rt,f);up/=np.linalg.norm(up)
 return pos,f,rt,up
def project(q,ax):
 pos,f,rt,up=ax;d=q-pos;z=d@f;tx=math.tan(math.radians(69.39030706246794)/2);ty=math.tan(math.radians(42.55417341315535)/2)
 return np.column_stack(((d@rt/(z*tx)+1)*w/2-.5,(1-d@up/(z*ty))*h/2-.5)),z
def stats(a):
 return dict(count=int(a.size),median=float(np.median(a)),mean=float(a.mean()),p95=float(np.percentile(a,95)),max=float(a.max()))
try:
 r=json.loads((out/'receipt.json').read_text());assert r['terminal']=='MUGI_SIX_FRAME_ORIGINAL_MATERIAL_CAPTURE_REVIEW_PENDING'
 assert not any(r[k]for k in ('renderAdmission','videoAdmission','filterAdmission','denoise','adaptive')) and r['frame0ControlExact']
 assert r['sourceGLBSHA']=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6' and r['sourceFingerprint']=='334eef9d01141e7f80a90db5386f2df4ecff6656d9126fa4290a80fb486bb7e5' and r['sourceSupplementaryInitial']==r['sourceSupplementaryFinal']=='d71ed8c0f3fd9568b14d7d3f232dad538a16fa1cb90626f472ef80d26a726d09'
 p=P('/tmp/mugi-aisle-clip-actual/walkthrough-receipt.json');assert H(p)==r['oldPoseLedgerSHA']=='a596de87dfca27f14342915acc14279e3a723c5a303f2a228797a7f10e5a196f';prior=json.loads(p.read_text())
 p=P('/tmp/mugi-xfx-B64-guide-actual/guide-receipt.json');assert H(p)=='0bd039d98365f81e33f6e9d3bd307745cf1eb84f7779db9934e3774d78ed8753';q=json.loads(p.read_text())
 assert r['sceneLights']==q['sceneLightsExactHistoricalB']and len(r['sceneLights'])==15 and r['cameraBvh']==q['cameraBvh']
 assert r['priorB64GuideRangeHoldSHA']=='ad435f243dac7271d33e8d60d0150dd95a28880f93c6a45e03a94f86e479a93b' and r['pathRecipeSHA']=='f5f7f7d883492ec605619fb745216199c46825722adf6d9d87ccde58aedf8e86'
 assert (r['resolution'],r['fps'],r['samples'],r['seed'])==([w,h],8,4,17)
 assert r['rawWallBindings']==[[830,809,194],[832,811,196],[834,813,198],[842,820,202],[844,822,204],[847,824,206]]and r['rawGlassBinding']==[837,815,200]
 assert set(r['ownerTriangles'])=={'Mesh_815','Mesh_809','Mesh_811','Mesh_813','Mesh_820','Mesh_822','Mesh_824'}
 cmap=np.zeros(100903,dtype=np.uint8)
 for name,ts in r['ownerTriangles'].items():
  assert ts and len(ts)==len(set(ts)) and min(ts)>=0 and max(ts)<100902 and not cmap[np.array(ts)+1].any();cmap[np.array(ts)+1]=1 if name=='Mesh_815' else 2
 assert [x['index']for x in r['frames']]==list(range(6)) and [(x['from'],x['to'])for x in r['pairs']]==[(i,i+1)for i in range(5)]
 img=[];beaut=[];owners=[];cats=[];ax=[];details=[]
 for i,row in enumerate(r['frames']):
  assert row['sourceExact'] and row['camera']==prior['frames'][i]['camera'] and row['camera']==r['frameSourceRayProof'][i]['camera'] and r['frameSourceRayProof'][i]['nearFrustumProbes']==5 and r['frameSourceRayProof'][i]['eyeToMeshSurfaceM']>=.23
  aa=axes(row['camera']);assert np.max(np.abs(np.array(aa)-np.array(row['cameraAxes'])))<=1e-5
  ax.append(aa);im=decoded(inspect_file(row));assert hashlib.sha256(im.tobytes()).hexdigest()==row['decodedRGBSHA']
  if i==0:
   p=P('/tmp/mugi-xfx-presentation-actual/B.png');assert H(p)==r['priorB4PNGSHA']=='dd1dc5c2c791ce8e5e0c8f2e843c2b5672ac74ebf5b70b5208bed3c7843457ac' and np.array_equal(im,decoded(p)) and r['priorB4DecodedSHA']==row['decodedRGBSHA']
  img.append(im.reshape(N,3))
  raw=np.fromfile(inspect_file(row['ownerRays']),dtype=np.dtype([('tri','<i4'),('q','<f4',(3,))]));assert row['ownerRays']['bytes']==N*16 and len(raw)==N and np.all((raw['tri']>=-1)&(raw['tri']<100902)) and np.isfinite(raw['q']).all() and not raw['q'][raw['tri']==-1].any()
  c=cmap[raw['tri']+1];owners.append(raw);cats.append(c)
  counts={'glass':int((c==1).sum()),'wall':int((c==2).sum()),'world':int((raw['tri']==-1).sum()),'other':int(((c==0)&(raw['tri']!=-1)).sum())};assert counts==row['ownerRays']['counts'] and counts['glass'] and counts['wall']
  rr={'index':i,'ownerCounts':counts,'guides':{}}
  assert {z['kind']for z in row['guideFiles']}=={'beauty','albedo','normal'}
  for z in row['guideFiles']:
   k=z['kind'];v=exr(inspect_file(z),k);assert v.shape==(h,w,3)and np.isfinite(v).all()
   bad=(v<0)if k=='beauty'else (v<0)|(v>1)if k=='albedo'else (v< -1)|(v>1)
   mask=bad.any(2).ravel();xy=[(int(j%w),int(j//w))for j in np.flatnonzero(mask)]
   rr['guides'][k]={'floatSHA':hashlib.sha256(v.tobytes()).hexdigest(),'min':float(v.min()),'max':float(v.max()),'invalidComponents':int(bad.sum()),'invalidPixels':len(xy),'invalidXY':xy,'invalidOwnerCounts':{'glass':int((mask&(c==1)).sum()),'wall':int((mask&(c==2)).sum()),'otherOrWorld':int((mask&(c==0)).sum())},'rangePass':not bool(xy)}
   if k=='beauty':beaut.append(v.reshape(N,3))
  details.append(rr)
 report['frames']=details
 pairs=[]
 for i,row in enumerate(r['pairs']):
  f=inspect_file(row);p=np.fromfile(f,dtype=np.dtype([('src','<u4'),('dst','<u4'),('x','<f4'),('y','<f4'),('raytri','<i4'),('code','<i4'),('err','<f4')]))
  assert row['bytes']==len(p)*28
  prev,nxt=owners[i],owners[i+1];c0,c1=cats[i],cats[i+1];candidates=np.flatnonzero(interior(c0))
  xy,z=project(prev['q'][candidates].astype(np.float64),ax[i+1]);assert np.isfinite(xy).all()
  nearest=np.floor(xy+.5).astype(np.int64);x,y=nearest.T;valid=(z>0)&(x>=0)&(x<w)&(y>=0)&(y<h)
  idx=np.flatnonzero(valid);src=candidates[idx];dst=y[idx]*w+x[idx]
  keep=(prev['tri'][src]==nxt['tri'][dst])&interior(c1)[dst];src,dst=src[keep],dst[keep];xy=xy[idx][keep]
  assert np.array_equal(p['src'],src) and np.array_equal(p['dst'],dst),'independent candidate roster mismatch'
  assert len(src)>0
  ep=float(np.max(np.abs(np.column_stack((p['x'],p['y']))-xy)))
  assert ep<=.0002,'numeric projected pixel coordinate mismatch (geometry only)'
  assert np.isfinite(p['err']).all() and np.all((p['raytri']>=-1)&(p['raytri']<100902))
  assert np.all((p['raytri']==-1)==(p['err']==-1)) and np.all(p['err'][p['raytri']!=-1]>=0)
  code=np.where(p['raytri']!=prev['tri'][src],1,np.where(p['err']>1e-5,2,0));assert np.array_equal(code,p['code'])
  count={'glass':int((c0[src]==1).sum()),'wall':int((c0[src]==2).sum()),'otherOrBoundaryOrOutside':N-len(src),'accepted':int((code==0).sum()),'differentRayTriangle':int((code==1).sum()),'pointDrift':int((code==2).sum())};assert count==row['counts']
  pr={'pair':[i,i+1],'projectionMaxAbsPixelNumericOnly':ep,'counts':count,'temporalVariationNotPureNoise':{}}
  for c,name in [(1,'glass'),(2,'wall')]:
   k=(c0[src]==c)&(code==0);s0=src[k];s1=dst[k]
   if not len(s0):pr['temporalVariationNotPureNoise'][name]={'status':'HOLD_NO_MATCHED_ANCHORS'};continue
   a=img[i][s0].astype(np.float64);b=img[i+1][s1].astype(np.float64);la=beaut[i][s0].astype(np.float64);lb=beaut[i+1][s1].astype(np.float64)
   pr['temporalVariationNotPureNoise'][name]={'status':'MEASURED_ONLY','matchedPixels':len(s0),'rgbDNAbsDelta':stats(np.abs(b-a)),'linearRGBAbsDelta':stats(np.abs(lb-la)),'previousDNMedian':float(np.median(a)),'nextDNMedian':float(np.median(b))}
  pairs.append(pr)
 report['pairs']=pairs
 report['frame0HistoricalDecodedExact']=True;report['allSixCaptured']=True
 valid=all(z['rangePass']for row in details for z in row['guides'].values());matched=all(x['status']=='MEASURED_ONLY'for row in pairs for x in row['temporalVariationNotPureNoise'].values())
 report['guideRangeAllSixPass']=valid;report['allFivePairsBothOwnerScopesMeasured']=matched
 report['terminal']='PASS_SIX_FRAME_TECHNICAL_DIAGNOSTIC_ONLY'if valid and matched else 'HOLD_SIX_FRAME_GUIDE_RANGE_OR_OWNER_SCOPE'
except Exception as e:report['error']=repr(e)
dest.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');print(report['terminal']);raise SystemExit(0 if report['terminal'].startswith('PASS')else 2)
