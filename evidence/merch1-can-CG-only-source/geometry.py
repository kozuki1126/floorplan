"""Neutral CG-only original can, historical EPD envelope only, no stock/SKU/placement."""
import math,collections
RINGS=[(26,1.2),(30.4,0),(31.8,1.2),(33,5),(33,113),(30.7,119),(31.4,121.4),(30.7,122),(28.6,120.8)]
SCOPE='CG-only neutral aluminum closed envelope; no actual product, contents, tab functionality, support, cooling, quantity, price, native placement, inventory, or fulfillment.'
ROLE='neutral_aluminum_satin_reference'
COLOR=(.48,.49,.50,1.0)
ROUGHNESS=.38
METALLIC=.85
def mesh(lod):
 n={'near':48,'mid':24,'far':12}[lod];v=[(r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z)for r,z in RINGS for i in range(n)];f=[];norm=[]
 def face(idx,N):f.append(idx);norm.append(tuple(N(j)for j in idx))
 for k,((r,z),(r1,z1))in enumerate(zip(RINGS,RINGS[1:])):
  dr,dz=r1-r,z1-z;L=math.hypot(dr,dz)
  def N(j):
   a=2*math.pi*(j%n)/n;return(dz*math.cos(a)/L,dz*math.sin(a)/L,-dr/L)
  for i in range(n):
   a=k*n+i;b=k*n+(i+1)%n;c=a+n;d=b+n
   face((a,b,d),N);face((a,d,c),N)
 for i in range(1,n-1):
  face((0,i+1,i),lambda j:(0,0,-1))
  q=(len(RINGS)-1)*n;face((q,q+i,q+i+1),lambda j:(0,0,1))
 return v,f,norm
def check(lod):
 v,f,norm=mesh(lod);lo=[min(p[i]for p in v)for i in range(3)];hi=[max(p[i]for p in v)for i in range(3)]
 assert all(abs(a-b)<1e-8 for a,b in zip(lo+hi,[-33,-33,0,33,33,122]))
 edge=collections.Counter();direct=collections.Counter();vol=[]
 for q,ns in zip(f,norm):
  a,b,c=[v[j]for j in q]
  for i,j in zip(q,q[1:]+q[:1]):edge[tuple(sorted((i,j)))]+=1;direct[i,j]+=1
  u=[b[k]-a[k]for k in range(3)];w=[c[k]-a[k]for k in range(3)];cr=(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);assert math.hypot(*cr)>0
  assert all(abs(math.hypot(*x)-1)<1e-8 and sum(a*b for a,b in zip(x,cr))>0 for x in ns)
  vol.append(sum(a[i]*(b[(i+1)%3]*c[(i+2)%3]-b[(i+2)%3]*c[(i+1)%3])for i in range(3))/6)
 assert all(x==2 for x in edge.values()) and all(direct[i,j]==direct[j,i]==1 for i,j in edge) and math.fsum(vol)>0
 assert len(f)<={'near':12000,'mid':3000,'far':500}[lod]
 return dict(lod=lod,boundsMM=[lo,hi],triangles=len(f),draws=1,manifoldClosed=True,signedVolumeMM3=math.fsum(vol),role=ROLE,radialSegmentNormals='analytic per-profile, caps flat, authored',ringsMM=RINGS,scope=SCOPE)
if __name__=='__main__':
 import json
 print(json.dumps([check(l)for l in ('near','mid','far')],indent=2))
