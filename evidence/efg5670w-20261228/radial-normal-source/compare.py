"""Fixed collar A0 historic/B/A1 radial normal visual comparison, not whole appearance acceptance."""
import sys,pathlib,json,hashlib,struct
import numpy as np
from PIL import Image
a,b,c=map(pathlib.Path,sys.argv[1:]);p0=a/'collar.png';pB=b/'B.png';p1=c/'A1.png';sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(p0)=='b9d97c5e39e1c802934d4ca3ad2955c5785b2f934713d62876fa15be9b0ed372'
old='81d3e041e68e80d0143fe8fa4e37727b322ca3ef8f880c5f8a625c57422bfec4';new='1850a91ac359fddcd56c9123c48a6f8c497674bd13953cc962e9422b271e32a4'
for p in (p0,pB,p1):
 r=json.loads(p.with_suffix('.json').read_text());assert r['imageSHA256']==sha(p) and r['view']=='collar' and r['camera']==[-.28,.46,.28] and r['target']==[0,0,.0775] and r['orthoScale']==.24 and r['resolution']==[640,640] and r['samples']==64 and r['seed']==5670
 if p==pB:assert r['sourceGLBSHA256']==new and r['sourceRawReceiptSHA256']=='58c8e6dcd287b3cabf5d4a12069893cdbd0e384110fbd667604ea1470eead028' and r['terminal']=='EFG5670W_RADIAL_NORMAL_ONLY_STUDIO_VISUAL_REVIEW_REQUIRED' and r['actualImportedTargetTriangles']==288 and r['actualImportedTargetNormalMinDot']>.999999
 else:assert r['sourceGLBSHA256']==old and r['sourceRawReceiptSHA256']=='8c51b458762059ec478c4def77c3d228999726266064de16532f9411069fd08d' and r['terminal']=='EFG5670W_FIXED_OFF_STUDIO_VISUAL_REVIEW_REQUIRED'
def png_chunks(p):
 d=p.read_bytes();assert d[:8]==b'\x89PNG\r\n\x1a\n';i=8;out=[];prov={}
 allowed={b'Date',b'RenderTime',b'cycles.ViewLayer.total_time',b'cycles.ViewLayer.render_time',b'cycles.ViewLayer.synchronization_time'}
 while i<len(d):
  n,k=struct.unpack_from('>I4s',d,i);v=d[i+8:i+8+n];whole=d[i:i+12+n];i+=12+n
  if k==b'tEXt' and v.split(b'\0',1)[0] in allowed:
   key,val=v.split(b'\0',1);assert key not in prov;prov[key]=val
  else:out.append(whole)
 assert set(prov)==allowed and i==len(d)
 return out,{k.decode():v.decode()for k,v in prov.items()}
C0,V0=png_chunks(p0);C1,V1=png_chunks(p1);x0,xB,x1=[np.asarray(Image.open(p).convert('RGBA')) for p in (p0,pB,p1)]
repeat=np.array_equal(x0,x1) and C0==C1;alpha=np.array_equal(x0[:,:,3],xB[:,:,3])
if not repeat or not alpha:
 print(json.dumps(dict(terminal='HOLD_CONTROL_REPEAT_OR_ALPHA',repeat=bool(repeat),alphaExact=bool(alpha),historicProvenance=V0,freshProvenance=V1),indent=2));sys.exit(1)
def lum(x):return x[:,:,:3].astype(float)@np.array([.2126,.7152,.0722])
Y0,YB=map(lum,(x0,xB))
# Fixed broad body interval within straight R50 FL35-142: avoid silhouette and the seam/collar.
def metrics(Y):
 t=Y[235:390,205:435];profile=np.median(t,axis=0);jumps=np.abs(np.diff(profile))
 return dict(median=float(np.median(t)),p95ColumnJump=float(np.percentile(jumps,95)),largeColumnJumpCount=int(np.sum(jumps>=2)),maxColumnJump=float(max(jumps)))
M0,MB=metrics(Y0),metrics(YB);assert abs(M0['p95ColumnJump']-3)<1e-6 and M0['largeColumnJumpCount']==17
controls={}
for name,(x,y,X,Y) in {'cap':(280,105,360,135),'bg_UL':(5,5,55,55),'bg_UR':(585,5,635,55),'bg_LL':(5,585,55,635),'bg_LR':(585,585,635,635)}.items():
 d=np.abs(YB[y:Y,x:X]-Y0[y:Y,x:X]);controls[name]=dict(p95=float(np.percentile(d,95)),median=float(np.median(d)),max=float(np.max(d)))
checks=dict(p95ColumnJumpReduced=MB['p95ColumnJump']<=M0['p95ColumnJump']*.5,largeJumpsReduced=MB['largeColumnJumpCount']<=8,bodyMedianStable=abs(MB['median']-M0['median'])<=8,capControl=controls['cap']['median']<=2 and controls['cap']['p95']<=3,backgroundExact=all(q['max']==0 for k,q in controls.items()if k.startswith('bg_')))
terminal='PASS_LOCAL_RADIAL_SHADING_ONLY_NOT_VISUAL_ADOPTION'if all(checks.values())else 'HOLD_LOCAL_RADIAL_SHADING_OR_CONTROL'
print(json.dumps(dict(terminal=terminal,checks=checks,A0A1ImageContentExact=True,alphaExact=True,oldProvenance=V0,newProvenance=V1,images=[sha(p) for p in (p0,pB,p1)],metricA0=M0,metricB=MB,controls=controls,scope='straight cylindrical shading only; no silhouette/geometry/material/finish installation/lighting acceptance'),indent=2));sys.exit(0 if all(checks.values())else 1)
