"""W60 D35 KV shelf plate envelope, separate unmounted approximate profile. No brackets."""
import math,collections
ID='storeexpress-61-535-45-3-kv-black-D35-PLATE-ONLY-UNADOPTED'
LODS={'near':(0,0,1000),'mid':(0,0,500),'far':(0,0,200)}
MATS={'approx_black_powder_coat_plate':((.055,.060,.065,1),.05,.56)}
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def tris(v,fs):return [tuple(v[i]for i in (p[0],p[j],p[j+1]))for p in fs for j in range(1,len(p)-1)]
def component(name,mat,v,fs):
 v=[tuple(map(float,p))for p in v];fs=[tuple(p)for p in fs];tt=tris(v,fs)
 ref=tuple(math.fsum(p[i]for p in v)/len(v)for i in range(3))
 def volume(t):return math.fsum(dot(sub(a,ref),cross(sub(b,ref),sub(c,ref)))for a,b,c in t)/6
 vol=volume(tt)
 if vol<0:fs=[p[::-1]for p in fs];tt=tris(v,fs);vol=volume(tt)
 assert vol>0,(name,vol)
 E=collections.Counter();W=collections.Counter()
 for a,b,c in tt:
  assert math.sqrt(dot(cross(sub(b,a),sub(c,a)),cross(sub(b,a),sub(c,a))))>1e-9
  for p,q in ((a,b),(b,c),(c,a)):
   key=tuple(sorted((p,q)));E[key]+=1;W[key]+=1 if p<q else -1
 assert all(n==2 and W[k]==0 for k,n in E.items()),name
 return dict(name=name,material=mat,vertices=v,faces=fs,triangles=tt,volumeMm3=vol,bbox=[list(map(min,zip(*v))),list(map(max,zip(*v)))])

def build(lod):
 # Front edge chamfer/recess is an illustrative silhouette only. No measured sheet gauge.
 yz={'near':[(-177.5,-26),(-177.5,-4),(-175.5,0),(177.5,0),(177.5,-27),(-175.5,-27)],'mid':[(-177.5,-27),(-177.5,-4),(-175.5,0),(177.5,0),(177.5,-27)],'far':[(-177.5,-27),(-177.5,0),(177.5,0),(177.5,-27)]}[lod]
 n=len(yz);vv=[(x,y,z)for x in (-299.5,299.5)for y,z in yz];fs=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
 for i in range(n):
  j=(i+1)%n;fs.append((i,j,j+n,i+n))
 return [component('plate_envelope_only','approx_black_powder_coat_plate',vv,fs)]
def mat_for(c,tr):return c['material']
def stats(lod):
 c=build(lod);t=len(c[0]['triangles']);assert t<=LODS[lod][2] and c[0]['bbox']==[[-299.5,-177.5,-27.],[299.5,177.5,0.]]
 return dict(lod=lod,triangles=t,materials=1,bbox=c[0]['bbox'],components=1,bracketCount=0,plateWDThicknessMm=[599,355,27],slitCentreMmReference=588)
