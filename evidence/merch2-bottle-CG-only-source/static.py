from geometry import mesh,check,BODY,CAP
import math,json
def key(p):return tuple(round(x,5)for x in p)
def tri(p):
 a,b,c=map(key,p);return min((a,b,c),(b,c,a),(c,a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def first(T,o,d):
 hits=[]
 for role,a,b,c in T:
  e1=sub(b,a);e2=sub(c,a);h=cross(d,e2);det=dot(e1,h)
  if abs(det)<1e-9:continue
  inv=1/det;s=sub(o,a);u=dot(s,h)*inv;q=cross(s,e1);v=dot(d,q)*inv;t=dot(e2,q)*inv
  if u>=-1e-8 and v>=-1e-8 and u+v<=1+1e-8 and t>=0:hits.append((t,role))
 return min(hits)if hits else None
def rays(T):
 tests=[('side_X',(50,0,60),(-1,0,0),BODY,20),('side_Y',(0,-50,60),(0,1,0),BODY,20),('shoulder',(50,0,121),(-1,0,0),BODY,23),('visible_neck',(50,0,142),(-1,0,0),BODY,33.5),('cap_skirt',(50,0,160),(-1,0,0),CAP,30),('cap_top',(0,0,200),(0,0,-1),CAP,16),('cap_step',(0,50,178),(0,-1,0),CAP,35),('bottom',(0,0,-10),(0,0,1),BODY,11.4)]
 hits=[]
 for name,o,direction,role,e in tests:
  q=first(T,o,direction);assert q and q[1]==role and abs(q[0]-e)<.0001,(name,q,role,e);hits.append(dict(name=name,firstRole=role,distanceMM=q[0]))
 clear=[((31,0,-5),(0,0,1)),((0,31,-5),(0,0,1)),((50,0,185),(-1,0,0))];assert all(first(T,o,direction)is None for o,direction in clear)
 return hits,len(clear)
out=[]
for lod in ('near','mid','far'):
 T=[(role,*[v[i]for i in face])for role,(v,f,n)in mesh(lod).items()for face in f]
 hits,clear=rays(T);out.append(dict(check(lod),roleRays=hits,outsideRaysClear=clear))
print(json.dumps(out,indent=2))
