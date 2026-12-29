"""Independent actual C2 frame3 32/96/32 noise/memory gate; no filtering or image rewrite."""
from pathlib import Path as P
import hashlib,json,numpy as np
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
root=P('/tmp/atelier-c2-frame3-sampling96-v1-actual');hist=P('/tmp/atelier-short-pilot-v2-actual')
out=root/'independent.json';assert not out.exists()
def exact(p,sha):b=p.read_bytes();assert H(b)==sha;return b
r=json.loads((root/'receipt.json').read_bytes());assert r['terminal']=='CAPTURED_C2_FRAME3_SAMPLING96_ABA_PENDING_INDEPENDENT_NOISE_MEMORY_REVIEW' and r['sourceTriangleCount']==68276 and r['frameIndex']==3 and r['resolution']==[320,180] and r['seed']==17 and r['sampleSequence']==[32,96,32] and r['noDenoise'] and r['noAdaptive'] and not r['nativeMutation'] and not r['videoAdmission']
assert [x['arm']for x in r['frames']]==['A0','B96','A1'] and [x['samples']for x in r['frames']]==[32,96,32]
assert len({x['stateDigest']for x in r['frames']})==1 and len({x['ownerDigest']for x in r['frames']})==1
masksha='bafb9fa852c5343b0de12f18da8ce9d6b758d4ba541ac8569abc2d3729a74bfe';assert r['maskSHA']==masksha
assert exact(root/'pilot-owners.npz',masksha)==exact(hist/'pilot-owners.npz',masksha)
staticsha='90fe2af8698ae154225d13807390ab8a1577718508e5753495560059b2e74f06'
assert exact(root/'static-proof.json',staticsha)==exact(hist/'static-proof.json',staticsha)
z=np.load(root/'pilot-owners.npz',allow_pickle=False);m=z['owner'][3];roles=z['roles'];assert m.shape==(180,320)and H(m.tobytes())==r['frames'][0]['ownerDigest']
def decode(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(320,180);return np.array(im)
historicalSha='c624d3fbb3b6e17350b9f74d98bb62703dc2f6d942e45d40d7d00cfde3d6e55d';exact(hist/'frame-000003.png',historicalSha);h=decode(hist/'frame-000003.png')
imgs={};raw={}
for x in r['frames']:
 assert x['sourceImagesExact'] and x['sourceFingerprintUnchanged'] and x['file']==x['arm']+'.png';p=root/x['file'];b=exact(p,x['sha256']);assert len(b)==x['bytes'];imgs[x['arm']]=decode(p);raw[x['arm']]={'pngSHA':x['sha256'],'rgbaDecodedSHA':H(imgs[x['arm']].tobytes()),'samples':x['samples']}
gates={'A0A1DecodedExact':np.array_equal(imgs['A0'],imgs['A1']),'historicalFrame3DecodedExact':np.array_equal(imgs['A0'],h)}
L={k:v.astype(np.float64)@np.array([.2126,.7152,.0722])for k,v in imgs.items()}
# Rectangles preselected from prior frame3 source-owner mask; x0,y0 inclusive x1,y1 exclusive.
rois=[('ceiling',(130,5,170,20),'ceiling-atelier-facility-fitout-reference'),('rearWall',(135,47,170,80),'wall-atelier-facility-rear-reference'),('floor',(120,122,190,155),'Shell_Floor')]
def hp(a):return float(np.median(np.abs(a[1:-1,1:-1]-(a[:-2,1:-1]+a[2:,1:-1]+a[1:-1,:-2]+a[1:-1,2:])/4)))
noise={}
for label,(x0,y0,x1,y1),owner in rois:
 role=roles.tolist().index(owner)+1;assert np.all(m[y0:y1,x0:x1]==role)
 q={k:v[y0:y1,x0:x1]for k,v in L.items()};a,b=hp(q['A0']),hp(q['B96']);delta=float(q['B96'].mean()-q['A0'].mean());assert a>0
 drop=1-b/a;gates[label+'NoiseDrop25']=drop>=.25;gates[label+'MeanDNWithin5']=abs(delta)<=5
 noise[label]={'roi':[x0,y0,x1,y1],'owner':owner,'pixels':int(q['A0'].size),'A0HighPassMedianDN':a,'B96HighPassMedianDN':b,'A1HighPassMedianDN':hp(q['A1']),'dropFraction':drop,'meanDNDifference':delta}
# Owner-derived geometric edge, no hand-picked post-B pixels. Averaging along visible source edge only.
stock=roles.tolist().index('opening-atelier-stock')+1;wall=roles.tolist().index('wall-atelier-facility-rear-reference')+1;floor=roles.tolist().index('Shell_Floor')+1
floorcoords=[(103,x)for x in range(135,176)];assert all(m[y-1,x]==wall and m[y,x]==floor for y,x in floorcoords)
doorcoords=[(y,int(np.where(m[y,55:90]==stock)[0][0]+55))for y in range(52,82)];assert all(m[y,x]==stock and m[y,x-1]!=stock for y,x in doorcoords)
D=np.arange(-7,8,dtype=float)
def profile(v,coords,vertical):
 return np.array([[v[y,x+d]if vertical else v[y+d,x]for d in range(-7,8)]for y,x in coords]).mean(axis=0)
def measure(p):
 hi=float(p[:4].mean());lo=float(p[-4:].mean());contrast=hi-lo;assert contrast>0
 q=(p-lo)/contrast
 def cross(t):
  ii=[i for i in range(3,11)if q[i]>=t and q[i+1]<t]
  assert ii,'edge threshold not crossed'
  i=min(ii,key=lambda j:abs(D[j]+.5));return float(D[i]+(q[i]-t)/(q[i]-q[i+1]))
 pos=cross(.5);width=cross(.1)-cross(.9);assert width>0
 return {'contrastDN':contrast,'positionPx':pos,'width10to90Px':width,'profileDN':p.tolist()}
edges={}
for label,coords,vertical in [('rearWallFloor',floorcoords,False),('stockDoorLeft',doorcoords,True)]:
 try:
  a=measure(profile(L['A0'],coords,vertical));b=measure(profile(L['B96'],coords,vertical));ratio=b['contrastDN']/a['contrastDN'];shift=abs(b['positionPx']-a['positionPx']);growth=b['width10to90Px']-a['width10to90Px'];gates[label+'Contrast80to125']=.8<=ratio<=1.25;gates[label+'ShiftWithin1Px']=shift<=1;gates[label+'WidthGrowthWithin1Px']=growth<=1;edges[label]={'A0':a,'B96':b,'contrastRatio':ratio,'edgeShiftPx':shift,'edgeWidthGrowthPx':growth,'ownerEdgeCoords':coords}
 except Exception as e:gates[label+'Measurable']=False;edges[label]={'failure':str(e)}
a,b,c=r['frames'];trace={}
for x in (a,b,c):
 t=x['memoryTrace'];assert len(t)>=3 and x['memAvailableBeforeKiB']==t[0][0] and x['rssBeforeKiB']==t[0][1] and x['memAvailableMinKiB']==min(q[0]for q in t)and x['rssPeakKiB']==max(q[1]for q in t)
 trace[x['arm']]={k:x[k]for k in ('memAvailableBeforeKiB','memAvailableMinKiB','rssBeforeKiB','rssPeakKiB','processHighWaterKiB','seconds')};trace[x['arm']]['samples']=len(t)
gates['preArmAvailable4GiB']=all(x['memAvailableBeforeKiB']>=4194304 for x in(a,b,c));gates['minDuringArm3GiB']=all(x['memAvailableMinKiB']>=3145728 for x in(a,b,c));gates['BPeakRssWithin15pctOr128MiBOfA0']=b['rssPeakKiB']<=max(a['rssPeakKiB']*1.15,a['rssPeakKiB']+131072);gates['A1PostBStartRssWithinBound']=c['rssBeforeKiB']<=max(a['rssPeakKiB']*1.15,a['rssPeakKiB']+131072);gates['B96TimeWithin4x32']=b['seconds']<=4*max(a['seconds'],c['seconds'])
gates={k:bool(v)for k,v in gates.items()};ok=all(gates.values());record={'terminal':'C2_FRAME3_SAMPLING96_LOCAL_NOISE_MEMORY_PASS_ONLY'if ok else'HOLD_C2_FRAME3_SAMPLING96_LOCAL_NOISE_MEMORY','raw':raw,'gates':gates,'noise':noise,'edges':edges,'memoryAndTime':trace,'sourceExact':True,'wholeVisualAdmission':False,'videoAdmission':False,'nativeMutation':False,'noDenoisingOrFiltering':True,'noResolutionChange':True,'scope':'single representative pilot frame; no AAA, whole clip, temporal quality, or installation claim. Bare wall/scene dressing unchanged.'}
with out.open('x')as f:json.dump(record,f,ensure_ascii=False,indent=2);f.write('\n')
print(record['terminal']);raise SystemExit(0 if ok else 2)
