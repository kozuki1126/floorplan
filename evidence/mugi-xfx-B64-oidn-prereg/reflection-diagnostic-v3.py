"""Read-only deterministic raw GLB camera rays + ideal planar reflection, not a Cycles path reconstruction."""
import sys,json,hashlib,subprocess,struct,math,collections
from pathlib import Path
import numpy as np
H=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
root=Path('/tmp/mugi-xfx-B64-guide-actual');glb=Path('/tmp/mugi-xfx-reference-actual/B/cg-passive.glb')
assert H(glb)=='b3ff51d1d05c8f04f1559daf1c99e697373e34ef67d6ab5007385090fbcf72b6'
r=json.loads((root/'guide-receipt.json').read_bytes());rg=json.loads((root/'guide-range.json').read_bytes());assert rg['terminal']=='HOLD_MUGI_XFX12_B64_TRUE_GUIDE_RANGE' and r['sourceGLBSHA']==H(glb) and rg['captureReceiptSHA']==H(root/'guide-receipt.json')
# Shared independent GLB reader, actual authored triangles only.
sys.path.insert(0,'/tmp/cafe-E-checkout-source/prereg-W900/raw')
from verify import read,walk,scene_roots,accessor,trans
j,b=read(glb);ts=[];nodeids=[];mids=[];ancestors={};non_triangles=[]
for i,n,m,parents in walk(j,scene_roots(j)):
 if 'mesh' not in n:continue
 ancestors[i]=next((j['nodes'][p].get('extras',{}).get('selectableId') for p in reversed(parents+(i,)) if j['nodes'][p].get('extras',{}).get('selectableId')),None)
 for q in j['meshes'][n['mesh']]['primitives']:
  if q.get('mode',4)!=4:
   assert q.get('mode') in (0,1,2,3);non_triangles.append({'node':i,'primitiveMode':q['mode'],'positionCount':j['accessors'][q['attributes']['POSITION']]['count']});continue
  vs=accessor(j,b,q['attributes']['POSITION']).astype(float);idx=accessor(j,b,q['indices']).ravel()if 'indices'in q else np.arange(len(vs));assert len(idx)%3==0 and q.get('mode',4)==4
  v=trans(vs,m)[idx].reshape(-1,3,3);v=v[:,:,[0,2,1]]*np.array([1,-1,1])
  ts.append(v);nodeids.extend([i]*len(v));mids.extend([q['material']]*len(v))
T=np.concatenate(ts);N=np.asarray(nodeids);M=np.asarray(mids);assert len(T)==r['cameraBvh']['meshTriangles']==100902 and np.isfinite(T).all()
v0=T[:,0];e1=T[:,1]-v0;e2=T[:,2]-v0;ng=np.cross(e1,e2);nl=np.linalg.norm(ng,axis=1)
O=np.array(r['camera']['blenderXYZm']);F=np.array(r['camera']['blenderTargetXYZm'])-O;F/=np.linalg.norm(F);R=np.cross(F,[0,0,1]);R/=np.linalg.norm(R);U=np.cross(R,F);U/=np.linalg.norm(U)
W,Ht=960,540
def dfor(x,y):
 d=F+R*((x+.5)/W*2-1)*(36/52)+U*(1-(y+.5)/Ht*2)*(36*9/16/52);return d/np.linalg.norm(d)
def cast(o,d,only=None,skip_node=None):
 # Vectorized Moller-Trumbore, center rays, no path-tracer jitter.
 P=np.cross(d,e2);de=np.einsum('ij,ij->i',e1,P);ok=np.abs(de)>1e-10
 if only is not None:ok &= only
 if skip_node is not None:ok &= N!=skip_node
 inv=np.zeros(len(T));inv[ok]=1/de[ok];s=o-v0;u=np.einsum('ij,ij->i',s,P)*inv;Q=np.cross(s,e1);v=Q@d*inv;t=np.einsum('ij,ij->i',e2,Q)*inv
 valid=ok&(u>=-1e-8)&(v>=-1e-8)&(u+v<=1+1e-8)&(t>1e-5)
 if not valid.any():return None
 ti=int(np.argmin(np.where(valid,t,np.inf)));return ti,float(t[ti]),o+d*t[ti]
ff=Path('/usr/bin/ffmpeg');assert H(ff)=='51ed6e2755d9e0a99607670e0783784be02bde417c933e7fc41ec5693b450983'
path=root/rg['guide']['albedo']['EXRSHA'] # only receipt pins below, not a filename assumption
exr=root/r['guideEXR']['albedo']['file'];assert H(exr)==rg['guide']['albedo']['EXRSHA']
raw=subprocess.run([str(ff),'-v','error','-threads','1','-i',str(exr),'-frames:v','1','-f','rawvideo','-pix_fmt','gbrpf32le','-'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True)
assert len(raw.stdout)==W*Ht*3*4 and not raw.stderr
q=np.frombuffer(raw.stdout,dtype='<f4').reshape(3,Ht,W)[[2,0,1]].transpose(1,2,0).copy()
assert hashlib.sha256(q.astype('<f4',copy=False).tobytes()).hexdigest()==rg['guide']['albedo']['topDownRGBSHA']
invalid=np.any(q>1,axis=2);coords=np.argwhere(invalid);assert len(coords)==233 and int((q>1).sum())==696
lights=[v for v in r['sceneLightsExactHistoricalB'] if v['name'].startswith('PRESENTATION_ONLY__')];assert len(lights)==12 and all(l['shape']=='RECTANGLE' and l['energy']==36 and l['rot']==[0.,0.,0.] for l in lights)
first=collections.Counter();ideal=collections.Counter();block=collections.Counter();transmitted=collections.Counter();transblock=collections.Counter();rows=[]
# Every invalid pixel center. The ideal specular test excludes the original window owner
# for the reflected direction only and tests nearest other authored geometry vs light plane.
for y,x in coords:
 d=dfor(int(x),int(y));h=cast(O,d);assert h is not None
 i,t,p=h;node=int(N[i]);mat=int(M[i]);first[(node,mat,ancestors[node])]+=1
 n=ng[i]/nl[i];ref=d-2*np.dot(d,n)*n;ref/=np.linalg.norm(ref)
 matches=[]
 if abs(ref[2])>1e-12:
  for l in lights:
   c=np.array(l['loc']);rr=(c[2]-p[2])/ref[2]
   if rr>0:
    pt=p+ref*rr
    if abs(pt[0]-c[0])<=l['size']/2 and abs(pt[1]-c[1])<=l['sizeY']/2:
     matches.append((rr,l['name'],pt))
 nearest=min(matches,key=lambda m:m[0])if matches else None
 occlusion=None
 if nearest:
  ideal[nearest[1]]+=1
  other=cast(p+ref*1e-5,ref,skip_node=node)
  if other and other[1]<nearest[0]-2e-5:occlusion=(int(N[other[0]]),ancestors[int(N[other[0]])]);block[(nearest[1],occlusion)]+=1
 # Transparent alpha/straight-through path through a parallel slab is a distinct
 # geometric hypothesis, not reconstructed Cycles stochastic transmission.
 straight=[]
 if abs(d[2])>1e-12:
  for l in lights:
   c=np.array(l['loc']);rr=(c[2]-p[2])/d[2]
   if rr>0:
    pt=p+d*rr
    if abs(pt[0]-c[0])<=l['size']/2 and abs(pt[1]-c[1])<=l['sizeY']/2:straight.append((rr,l['name'],pt))
 direct=min(straight,key=lambda m:m[0])if straight else None;directblock=None
 if direct:
  transmitted[direct[1]]+=1
  other=cast(p+d*1e-5,d,skip_node=node)
  if other and other[1]<direct[0]-2e-5:directblock=(int(N[other[0]]),ancestors[int(N[other[0]])]);transblock[(direct[1],directblock)]+=1
 rows.append({'straightThroughProxy':direct[1]if direct else None,'straightThroughOccludedByOtherGeometry':directblock,'xy':[int(x),int(y)],'albedoRGB':q[y,x].tolist(),'firstNode':node,'firstMaterial':mat,'firstSourceId':ancestors[node],'firstDistanceM':t,'idealReflectedProxy':nearest[1]if nearest else None,'reflectionOccludedByOtherGeometry':occlusion})
# Independent valid adjacent controls, not a stochastic path reconstruction.
controls=[]
for x,y in [(298,160),(298,180),(250,171),(345,171),(298,200),(100,230),(500,180)]:
 assert not invalid[y,x]
 h=cast(O,dfor(x,y));i,t,p=h;controls.append({'xy':[x,y],'firstNode':int(N[i]),'firstMaterial':int(M[i]),'firstSourceId':ancestors[int(N[i])],'albedoRGB':q[y,x].tolist()})
def counter(x):return [{'key':list(k)if isinstance(k,tuple)else k,'count':v}for k,v in x.items()]
result={'terminal':'SOURCE_RAY_REFLECTION_DIAGNOSTIC_ONLY_NO_CAUSAL_RENDER_PROOF','sourceGLBSHA':H(glb),'captureReceiptSHA':H(root/'guide-receipt.json'),'rangeReceiptSHA':H(root/'guide-range.json'),'nonTriangleSourcePrimitives':non_triangles,'invalidPixelCount':len(coords),'invalidRGBComponents':int((q>1).sum()),'firstHits':counter(first),'idealReflectionProxyHits':counter(ideal),'idealReflectionOcclusions':counter(block),'straightThroughProxyHits':counter(transmitted),'straightThroughOcclusions':counter(transblock),'controlRays':controls,'targetMaterial':j['materials'][200],'rows':rows,'scope':'center ray deterministic geometry only, no Cycles sampled bounce/jitter/regenerated render; area proxy plane intersection is source-supported hypothesis not stochastic contribution proof'}
out=Path('/tmp/mugi-xfx-B64-oidn-prereg/reflection-diagnostic-v3.json');assert not out.exists();out.write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items()if k!='rows'},indent=2))
