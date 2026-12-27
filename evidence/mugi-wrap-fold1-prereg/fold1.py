"""Generic fictional package top-fold geometry only; pure Python, no Blender."""
import math,json
W,D,H=.165,.115,.078
N=8;R=[(0,.42,.43),(.13,.50,.50),(.70,.44,.45),(.88,.39,.33),(1,.37,.13)]
INNER_SCALES=(.82,.64,.46,.28);M=32
def signedpow(x):return math.copysign(abs(x)**.45,x)
def original():
 v=[];f=[];mi=[]
 for z,rx,ry in R:
  for i in range(N):
   a=2*math.pi*i/N;v.append((signedpow(math.cos(a))*rx*W,signedpow(math.sin(a))*ry*D,(z-.5)*H))
 for j in range(4):
  for i in range(N):
   f.append((j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i));mi.append(3 if j<3 else 4)
 f.append(tuple(reversed(range(N))));mi.append(3);f.append(tuple(range(4*N,5*N)));mi.append(4)
 return v,f,mi
def smooth(t):t=max(0.,min(1.,t));return t*t*(3-2*t)
def depression(x,y):
 # Continuous asymmetric lap-fold recess: x-longitudinal, peak2.2mm inside cap.
 # Outer boundary unchanged, cap top remains original maximum.
 end=.050;env=smooth((end-abs(x))/.012);off=y-.001;side=.005 if off<0 else .008
 return .0022*env*smooth(1-abs(off)/side)
def geom():
 v,oldf,oldmi=original();f=oldf[:-1];mi=oldmi[:-1];dep=[0.]*len(v);outer=v[32:40]
 for scale in INNER_SCALES:
  for i in range(M):
   k=i//4;t=(i%4)/4;p=outer[k];q=outer[(k+1)%N]
   x=scale*((1-t)*p[0]+t*q[0]);y=scale*((1-t)*p[1]+t*q[1]);d=depression(x,y)
   v.append((x,y,H/2-d));dep.append(d)
 for i in range(N):
  a=32+i;b=32+(i+1)%N;j=40+i*4;k=40+((i+1)*4)%M
  f.append((a,b,k));mi.append(4)
  for t in reversed(range(4)):
   f.append((a,40+(i*4+t+1)%M,40+(i*4+t)%M));mi.append(4)
 for j in range(len(INNER_SCALES)-1):
  u=40+j*M;w=u+M
  for i in range(M):
   q=(i+1)%M;f.extend(((u+i,u+q,w+q),(u+i,w+q,w+i)));mi.extend((4,4))
 k=len(v);d=depression(0,0);v.append((0,0,H/2-d));dep.append(d);u=40+(len(INNER_SCALES)-1)*M
 for i in range(M):f.append((u+i,u+(i+1)%M,k));mi.append(4)
 return v,f,mi,dep
def analyze():
 oldv,oldf,oldmi=original();v,f,mi,dp=geom()
 assert v[:40]==oldv and f[:33]==oldf[:33] and mi[:33]==oldmi[:33]
 assert all(x==4 for x in mi[33:])
 mins=[min(p[i]for p in v)for i in range(3)];maxs=[max(p[i]for p in v)for i in range(3)]
 assert all(abs(a-b)<1e-8 for a,b in zip(mins+maxs,[-W/2,-D/2,-H/2,W/2,D/2,H/2]))
 edges={};vol=0.;tri=0;minarea=1.
 for q in f:
  for a,b in zip(q,q[1:]+q[:1]):edges.setdefault(tuple(sorted((a,b))),[]).append((a,b))
  a=v[q[0]]
  for i in range(1,len(q)-1):
   b,c=v[q[i]],v[q[i+1]];ab=[b[k]-a[k]for k in range(3)];ac=[c[k]-a[k]for k in range(3)]
   cr=[ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0]];minarea=min(minarea,math.sqrt(sum(x*x for x in cr))/2)
   cross=[b[1]*c[2]-b[2]*c[1],b[2]*c[0]-b[0]*c[2],b[0]*c[1]-b[1]*c[0]];vol+=sum(a[k]*cross[k]for k in range(3))/6;tri+=1
 assert all(len(q)==2 and q[0]==q[1][::-1]for q in edges.values())and vol>0 and minarea>1e-10 and tri<=400
 assert max(dp)<=.0022 and max(dp)>=.0015
 # All modified faces are a continuous projected graph over unchanged top polygon, no protrusion.
 assert all(v[i][2]<=H/2+1e-12 and v[i][2]>=(.88-.5)*H for i in range(40,len(v)))
 return {'terminal':'PASS_STATIC_WRAP_FOLD1_TOP_SURFACE_GEOMETRY_ONLY','oldVertices':40,'oldTriangles':76,'newVertices':len(v),'newTriangles':tri,'totalPropsTriangles':6208-76+tri,'unchangedSideBottomPolygons':33,'unchangedOriginalVertices':40,'bounds':[mins,maxs],'maxDepressionM':max(dp),'verticesDeeper0p5mm':sum(d>=.0005 for d in dp),'minTriangleAreaM2':minarea,'positiveVolumeM3':vol,'closedOrientedManifold':True,'materialSlotsUnchanged':True,'newTopFacesAllExistingPaperSlot4':True,'nearOnly':True}
if __name__=='__main__':print(json.dumps(analyze(),indent=2))
