"""Pure source-only generic baton near geometry. No Blender; no materials changed."""
import math
W,D,H=.2,.105,.058
N=64
OLD=[(0,.40,.37),(.14,.5,.5),(.58,.48,.46),(.88,.33,.30),(1,.085,.09)]
Z=[0,.05,.10,.14,.18,.22,.28,.34,.40,.46,.52,.58,.62,.66,.70,.74,.78,.82,.86,.88,.90,.93,.96,.98,1.]
def interp(z,j):
 # Shape-preserving monotone Hermite; extrema at source knots.
 x=[p[0]for p in OLD];y=[p[j]for p in OLD];s=[(y[i+1]-y[i])/(x[i+1]-x[i])for i in range(4)];d=[0.]
 for i in range(1,4):
  if s[i-1]*s[i]<=0:d.append(0.)
  else:
   h0=x[i]-x[i-1];h1=x[i+1]-x[i];w1=2*h1+h0;w2=h1+2*h0;d.append((w1+w2)/(w1/s[i-1]+w2/s[i]))
 d.append(0.)
 i=min(3,next((i for i in range(4)if z<=x[i+1]),3));h=x[i+1]-x[i];t=(z-x[i])/h
 q=(2*t**3-3*t*t+1)*y[i]+(t**3-2*t*t+t)*h*d[i]+(-2*t**3+3*t*t)*y[i+1]+(t**3-t*t)*h*d[i+1]
 assert min(y[i],y[i+1])-1e-12<=q<=max(y[i],y[i+1])+1e-12
 return q
def smooth(t):
 t=max(0.,min(1.,t));return t*t*(3-2*t)
def depression(x,y,z):
 # Two oblique, bounded shallow cut shapes on upper crown only; not product scan.
 # Peak 2.4mm, width 16mm full smooth support, tapered in Y and vertical.
 if z<=.58 or z>=.98:return 0.
 env=smooth((z-.58)/.16)*smooth((.98-z)/.12)*smooth((.040-abs(y))/.014)
 v=0.
 for center in (-.045,.045):
  dist=abs(x-center-.32*y)/math.sqrt(1+.32**2)
  v=max(v,smooth(1-dist/.008))
 return .0024*env*v
def geom():
 v=[];f=[];mi=[];ds=[]
 for j,z in enumerate(Z):
  rx,ry=interp(z,1),interp(z,2)
  for i in range(N):
   a=2*math.pi*i/N;x=W*rx*math.cos(a);y=D*ry*math.sin(a)
   if j==0:
    # Exact old base cap boundary: 4 subvertices on each of 16 original segments.
    k=i//4;t=(i%4)/4;a0=2*math.pi*k/16;a1=2*math.pi*((k+1)%16)/16
    x=W*.40*((1-t)*math.cos(a0)+t*math.cos(a1));y=D*.37*((1-t)*math.sin(a0)+t*math.sin(a1))
   dep=depression(x,y,z);ds.append(dep);v.append((x,y,(z-.5)*H-dep))
 for j in range(len(Z)-1):
  zm=(Z[j]+Z[j+1])/2
  parent=min(3,next((k for k in range(4)if zm<=OLD[k+1][0]),3))
  for i in range(N):
   a=j*N+i;b=j*N+(i+1)%N;c=(j+1)*N+(i+1)%N;d=(j+1)*N+i
   f.extend(((a,b,c),(a,c,d)))
   # Existing original material field, subdivided by the original parent angular/height cell.
   mi.extend([2 if parent in(2,3)and i//4 in(2,5,10,13)else 1]*2)
 bottom=len(v);v.append((0.,0.,-H/2));ds.append(0.);top=len(v);v.append((0.,0.,H/2));ds.append(0.)
 for i in range(N):
  j=(i+1)%N;base=(len(Z)-1)*N;f.append((bottom,j,i));mi.append(1);f.append((top,base+i,base+j));mi.append(0)
 return v,f,mi,ds
def audit():
 v,f,mi,ds=geom();mins=[min(p[i]for p in v)for i in range(3)];maxs=[max(p[i]for p in v)for i in range(3)]
 assert all(abs(a-b)<1e-12 for a,b in zip(mins+maxs,[-W/2,-D/2,-H/2,W/2,D/2,H/2]))
 # Exact planar base cap and original polygon vertices/straight-edge subdivision.
 assert all(abs(v[i][2]+H/2)<1e-12 for i in range(N))
 assert all(math.dist(v[i*4],(W*.4*math.cos(2*math.pi*i/16),D*.37*math.sin(2*math.pi*i/16),-H/2))<1e-12 for i in range(16))
 gaps=[v[(j+1)*N+i][2]-v[j*N+i][2]for j in range(len(Z)-1)for i in range(N)]
 assert min(gaps)>0
 edges={};volume=0.;tri=0;minarea=1.
 for q in f:
  for x,y in zip(q,q[1:]+q[:1]):edges.setdefault(tuple(sorted((x,y))),[]).append((x,y))
  a=v[q[0]]
  for i in range(1,len(q)-1):
   b,c=v[q[i]],v[q[i+1]]
   ab=tuple(b[k]-a[k]for k in range(3));ac=tuple(c[k]-a[k]for k in range(3))
   cr=(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]);area=math.sqrt(sum(x*x for x in cr))/2;minarea=min(minarea,area)
   # Explicit triangle center fans avoid collinear degenerate cap triangles.
   cross=(b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0]);volume+=sum(a[k]*cross[k]for k in range(3))/6;tri+=1
 assert all(len(x)==2 and x[0]==x[1][::-1]for x in edges.values()) and volume>0 and tri==3200 and minarea>1e-10 and 6208-156+tri<=9600
 assert max(ds)<=.0024 and max(ds)>=.0015 and sum(x>.0005 for x in ds)>=20
 return {'terminal':'PASS_STATIC_SHAPE1_TOPOLOGY_ENVELOPE_ONLY_NOT_ACTUAL','vertices':len(v),'trianglesExact':tri,'minimumTriangleAreaM2':minarea,'totalPropsTrianglesExact':6208-156+tri,'bounds':[mins,maxs],'minimumRingGapM':min(gaps),'closedPositiveVolumeM3':volume,'maxScoreDepressionM':max(ds),'verticesScoreDeeper0p5mm':sum(x>.0005 for x in ds),'originalBottomCapBoundaryPreserved':True,'originalPBRMaterialFieldParentMapped':True,'nearOnly':True}
if __name__=='__main__':
 import json;print(json.dumps(audit(),indent=2))
