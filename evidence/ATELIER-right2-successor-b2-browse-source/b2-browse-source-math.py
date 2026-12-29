import json,math,hashlib,pathlib,itertools
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
b=P('/tmp/atelier-garment-cg1-source/mesh-data.json').read_bytes();assert H(b)=='229127714805e42f100a915631cb024a20533b56ad9869336e4a5d903d11ba98'
j=json.loads(b);cloth=[]
for o in j['objects']:
 if o['name'].endswith('_cloth'):
  cloth.append((o['name'].replace('ATELIER_GARMENT_','ATELIER_LEFT2_GARMENT_'),o['verticesM'],o['triangles']))
  cloth.append((o['name'].replace('ATELIER_GARMENT_','ATELIER_LEFT1_GARMENT_'),[[x,y+2.15,z]for x,y,z in o['verticesM']],o['triangles']))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
def unit(a):
 d=math.sqrt(dot(a,a));return [x/d for x in a]
def proj(pos,aim,lens,pt):
 f=unit([x-y for x,y in zip(aim,pos)]);rt=unit(cross(f,[0,0,1]));u=cross(rt,f);d=[x-y for x,y in zip(pt,pos)];z=dot(d,f)
 if z<=0:return None
 return [320+640*dot(d,rt)/z*lens/36,180-360*dot(d,u)/z*lens/20.25,z]
def box(ps):
 if any(x is None for x in ps):return None
 return [min(x[0]for x in ps),min(x[1]for x in ps),max(x[0]for x in ps),max(x[1]for x in ps)]
def run(pos,aim,lens):
 boxes={k:box([proj(pos,aim,lens,x)for x in v])for k,v,t in cloth}
 groups={}
 for k in ('LEFT1','LEFT2'):
  b=[x for n,x in boxes.items()if k in n];bb=[min(x[0]for x in b),min(x[1]for x in b),max(x[2]for x in b),max(x[3]for x in b)]
  groups[k]=dict(bbox=bb,margin=min(bb[0],bb[1],640-bb[2],360-bb[3]),area=(bb[2]-bb[0])*(bb[3]-bb[1]))
 return groups

# source mesh-only z buffer in Python; exact clothing vertices, no actual render, no native rack occlusion.
import numpy as np
def mask(pos,aim,lens):
 w,h=320,180;zbuf=np.zeros((h,w),dtype=np.float64);owner=np.zeros((h,w),np.int16)
 masks=[]
 for i,(n,vs,ts)in enumerate(cloth,1):
  pts=np.array([proj(pos,aim,lens,x)for x in vs],float);pts[:,:2]*=.5
  indiv=np.zeros((h,w),np.bool_)
  for tid in ts:
   a,b,c=pts[tid];x0=max(0,math.floor(min(a[0],b[0],c[0])));x1=min(w-1,math.floor(max(a[0],b[0],c[0])));y0=max(0,math.floor(min(a[1],b[1],c[1])));y1=min(h-1,math.floor(max(a[1],b[1],c[1])))
   if x1<x0 or y1<y0:continue
   den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
   if abs(den)<1e-12:continue
   yy,xx=np.mgrid[y0:y1+1,x0:x1+1];xx=xx+.5;yy=yy+.5
   w0=((b[1]-c[1])*(xx-c[0])+(c[0]-b[0])*(yy-c[1]))/den;w1=((c[1]-a[1])*(xx-c[0])+(a[0]-c[0])*(yy-c[1]))/den;w2=1-w0-w1;inside=(w0>=-1e-9)&(w1>=-1e-9)&(w2>=-1e-9)
   v=w0/a[2]+w1/b[2]+w2/c[2];zb=zbuf[y0:y1+1,x0:x1+1];ob=owner[y0:y1+1,x0:x1+1];hit=inside&(v>zb);zb[hit]=v[hit];ob[hit]=i;indiv[y0:y1+1,x0:x1+1]|=inside
  masks.append(int(indiv.sum()))
 return {n:dict(candidatePixels=int((owner==i).sum()),isolatedPixels=masks[i-1],visibility=float((owner==i).sum()/masks[i-1]))for i,(n,vs,ts)in enumerate(cloth,1)}
start=[.6,-1.8,5.82];end=[.2,-1.6,5.82];aim=[-2.4,.05,4.55];lens=28

nb=P('/tmp/atelier-facility-xfx6-source-v1/candidate-private-native-v2.floorplan.json').read_bytes();assert H(nb)=='241bb112e42ccf440687757b1dafd6045be5e379084f38249e341ad8c1df4465';n=json.loads(nb)
def b3(f):
 return ((f['x']-4.2,5.4-f['y']-f['depth'],4.2),(f['x']+f['width']-4.2,5.4-f['y'],4.2+f['height']))
obs={f['id']:b3(f)for f in n['fixtures']if not f['id'].startswith('fixture-fictional-atelier-facility-xfx6-')}
for w in n['walls']:
 a,b=w['start'],w['end'];h=w['thickness']/2;obs[w['id']]=((min(a['x'],b['x'])-4.2-h,5.4-max(a['y'],b['y'])-h,4.2),(max(a['x'],b['x'])-4.2+h,5.4-min(a['y'],b['y'])+h,7.0))
for fixed in n['project']['tenantContext']['fixedReferences']:
 xs=[x['x']for x in fixed['polygon']];ys=[x['y']for x in fixed['polygon']];obs[fixed['id']]=((min(xs)-4.2,5.4-max(ys),4.2),(max(xs)-4.2,5.4-min(ys),7.0))
def hit(a,b,box):
 lo,hi=0.,1.
 for i in range(3):
  d=b[i]-a[i];l,h=box[0][i],box[1][i]
  if abs(d)<1e-12:
   if not l<=a[i]<=h:return None
  else:
   u,v=sorted([(l-a[i])/d,(h-a[i])/d]);lo=max(lo,u);hi=min(hi,v)
   if lo>hi:return None
 return lo if 0<lo<.999999 else None


raw=P('/tmp/atelier-xfx6-native-1317-v1-b-raw/offline-diagnostic.glb').read_bytes();assert H(raw)=='0da8929e82eaef8971205caad746eea4c17113836ab229694f3e69e6c78c85b0'
w1=P('/tmp/atelier-right2-successor-w1-v1-actual/receipt.json').read_bytes();assert H(w1)=='4a324b8d92280e3262e78fe1ff24f84e6ec209bc94c72547db96b56a46c97d87'
q2=P('/tmp/atelier-right2-successor-q2-v1-preview-actual/receipt.json').read_bytes();assert H(q2)=='e56840253ef2cbe97bd2d4b2e045122bdc14f975d23c27b1bed093ddf3c6fb73'
w2=json.loads(w1);q=json.loads(q2);assert w2['sourceTriangleCount']==71516 and q['sourceTriangles']==71516 and not q['nativeMutation'] and not q['videoAdmission'] and q['terminal']=='CAPTURED_Q2_ACTUAL_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'
r2=P('/tmp/atelier-right2-rich-u4-v2-actual/receipt.json').read_bytes();assert H(r2)=='b7e8343c67fcfe3dbfc576c6b4ffd1d02cfb57150a6bb9c2bd20fabb2a53f44a'
left=P('/tmp/atelier-left1-props-static-v1/receipt.json').read_bytes();assert H(left)=='ccdce5c7c24c1d0173742abe6dacae7e64571c99b119a1e3ec569584f67989f9'
assert n['project']['frontage']==8.4 and n['project']['depth']==10.8 and n['levels'][0]['elevation']==4.2 and n['ceilings'][0]['elevation']==2.74
def pose(t):
 u=min(1,max(0,t/2.25));q=u*u*(3-2*u);pos=[a+(b-a)*q for a,b in zip(start,end)];d=[a-b for a,b in zip(aim,pos)]
 return dict(timeSeconds=t,position=pos,aim=aim,lens=lens,eyeFLm=1.62,yawDeg=math.degrees(math.atan2(d[0],d[1])),pitchDeg=math.degrees(math.atan2(d[2],math.hypot(d[0],d[1]))))
def physical(pos):
 px,py=pos[:2];nearest=min((math.hypot(max(b[0][0]-px,0,px-b[1][0]),max(b[0][1]-py,0,py-b[1][1])),k)for k,b in obs.items())
 xy=[px+4.2,5.4-py];assert 0<xy[0]<8.4 and 0<xy[1]<10.8 and abs(pos[2]-5.82)<1e-10
 return dict(planXYM=xy,nearestAABBDistanceM=nearest[0],nearestNativeId=nearest[1],bodyMarginM=nearest[0]-.35,insideTenant=True)
def rackproj(pos):
 out={}
 for id in ('fx-atelier-left1','fx-atelier-left2'):
  b=obs[id];bb=box([proj(pos,aim,lens,[b[k][d]for d,k in enumerate(inds)])for inds in itertools.product((0,1),repeat=3)])
  out[id]=dict(bboxPx=bb,minEdgeMarginPx=min(bb[0],bb[1],640-bb[2],360-bb[3]))
 return out
def blockers(pos):
 out={}
 for name,vs,t in cloth:
  host='fx-atelier-left1'if 'LEFT1'in name else 'fx-atelier-left2';center=[sum(x[k]for x in vs)/len(vs)for k in range(3)]
  out[name]=[k for k,b in obs.items()if k!=host and hit(pos,center,b)is not None]
 return out
diagnostic=[]
for i in range(10):
 p=pose(i/4);pos=p['position'];v=mask(pos,aim,lens);g=run(pos,aim,lens);rp=rackproj(pos);bl=blockers(pos)
 s={k:sum(x['candidatePixels']for n,x in v.items()if k in n)for k in ('LEFT1','LEFT2')}
 assert min(x['minEdgeMarginPx']for x in rp.values())>=12 and min(x['margin']for x in g.values())>=12 and min(x['visibility']for x in v.values())>=.20 and all(not x for x in bl.values())
 assert s['LEFT1']>=1000 and s['LEFT2']>=1600 and min(x['candidatePixels']for x in v.values())>=100 and min(s.values())/max(s.values())>=.70
 diagnostic.append(dict(frame=i,pose=p,sourceRackProjection=rp,sourceClothProjection=g,clothOnlySoftwareMaskCounts=s,perGarmentSourceClothOnly=v,nonHostOpaqueAABBBlockersToGarmentCenters=bl))
sweep=[]
for i in range(271):
 p=pose(i/120);p.update(physical(p['position']));p['rackMargins']=[x['minEdgeMarginPx']for x in rackproj(p['position']).values()];p['clothesMargins']=[x['margin']for x in run(p['position'],aim,lens).values()];sweep.append(p)
assert all(x['bodyMarginM']>=0 and min(x['rackMargins'])>=12 and min(x['clothesMargins'])>=12 for x in sweep)
production=[pose(i/24)for i in range(60)]
assert all(min(x['minEdgeMarginPx']for x in rackproj(p['position']).values())>=12 for p in production)
def path_only(a,b,seconds):
 k=round(seconds*120);s=[]
 for i in range(k+1):
  u=i/k;q=u*u*(3-2*u);p=[x+(y-x)*q for x,y in zip(a,b)];r=physical(p);assert r['bodyMarginM']>=0;s.append(r)
 return dict(pathM=math.dist(a,b),samples=k+1,minClearanceM=min(x['nearestAABBDistanceM']for x in s),pureTranslationOnly=True,actualCameraRoute=False,hardCutUntilSeparateActualPath=True)
w1end=w2['frames'][-1]['pose']['position'];q2pos=q['pose']['position']
print(json.dumps(dict(terminal='PASS_B2_BALANCED_GALLERY_SOURCE_GEOMETRY_CLOTH_ONLY_OCCLUSION_ONLY',sourcePins=dict(native=H(nb),raw=H(raw),leftOriginal='229127714805e42f100a915631cb024a20533b56ad9869336e4a5d903d11ba98',left1Actual=H(left),right2Current=H(r2),W1Actual=H(w1),Q2Actual=H(q2)),sourceTriangles=71516,cgOnlyOriginalRight2=True,SAFELEFTNotIncluded=True,start=start,end=end,aim=aim,lens=28,sensorMm=[36,20.25],eyeFLm=1.62,durationSeconds=2.5,travelSeconds=2.25,diagnosticFPS=4,diagnosticFrames=diagnostic,productionFPS=24,productionFrames=production,actualProduction=False,sourceSweep=dict(sampleCount=len(sweep),rateHz=120,minimumBodyAABBClearanceM=min(x['nearestAABBDistanceM']for x in sweep),minimumBodyMarginM=min(x['bodyMarginM']for x in sweep),minRackMarginPx=min(min(x['rackMargins'])for x in sweep),minClothMarginPx=min(min(x['clothesMargins'])for x in sweep),maxStepM=max(math.dist(a['position'],b['position'])for a,b in zip(sweep,sweep[1:])),sourceSweepDigest=H(json.dumps(sweep,separators=(',',':')).encode()),maxSpeedApproxMPerS=120*max(math.dist(a['position'],b['position'])for a,b in zip(sweep,sweep[1:]))),sourceConnectors=dict(W1endToB2start=path_only(w1end,start,4),B2endToQ2=path_only(end,q2pos,5)),priorB1ActualHOLD='6f3f9f4dfe683244ea6360b2588dcc889ef0d9ae',sourceBalancedRatioGate=.70,sourceMasksScope='Cloth-only software z-buffer at320×180 (eight original cloth meshes, no native host geometry/hangers/other props); visibility is a source upper estimate, not actual owner pixels. Nonhost conservative AABB center rays separate.',spatialStory='W1 wide same current source interior/fitting context; B2 balanced gallery two racks only (not entrance/fitting/checkout simultaneously); Q2 fixed actual checkout still only. Distinct hard cuts until new current-source actual gates; no outside/portal traversal; shared corridor reference only.',actualStatic=False,actualRender=False,actualVideo=False,nativeMutation=False,physicalSupportAdmission=False,exteriorAdmission=False),indent=2))

