"""ERK9937W nominal exterior housing reference + expressly unresolved FAD985LA OFF optical-strip proxy.
Body 1208x70x95 mm and lower length1204 source drawing. Shape profile, panel thickness, seams and strip position/width/length are authored approximate.
No light emission/physical optic, no mounting hardware/wires or source photometry.
"""
import math,collections
def extrude(x0,x1,p):
 assert x0<x1 and len(p)>=3
 area=sum(p[i][0]*p[(i+1)%len(p)][1]-p[(i+1)%len(p)][0]*p[i][1]for i in range(len(p)))
 assert abs(area)>0
 if area<0:p=list(reversed(p))
 n=len(p);v=[(x,y,z)for x in (x0,x1)for y,z in p];f=[]
 for i in range(n):
  k=(i+1)%n;f.extend(((i,k,k+n),(i,k+n,i+n)))
 for i in range(1,n-1):f.extend(((0,i+1,i),(n,n+i,n+i+1)))
 return v,f
def box(x0,x1,y0,y1,z0,z1):return extrude(x0,x1,[(y0,z0),(y1,z0),(y1,z1),(y0,z1)])
def groups(lod):
 # Explain exact source envelope versus assumed detail. Body is wall-open, not an opaque solid wedge.
 cap=[(-34,89.8),(31.8,89.8),(31.8,.2),(28.8,.2),(-31,82)] if lod=='near' else [(-34,89.8),(31.8,89.8),(31.8,.2)]
 # Parts given deliberate tiny gaps to avoid coincident interface faces, not actual product machining tolerances.
 return [('white_aluminium_carrier_approx',box(-604,604,-35,35,90,95)),
 ('white_room_side_shield_approx',box(-602,602,32,35,0,89.8)),
 ('white_end_cap_approx',extrude(-602,-600,cap)),
 ('white_end_cap_approx',extrude(600,602,cap)),
 ('unverified_optical_unit_housing_approx',box(-597,597,-16,16,65,89.5)),
 ('unverified_off_visible_strip_approx',box(-596,596,-15,15,63.5,64.8))]
def combine(lod):
 out={}
 for role,(v,f)in groups(lod):
  if role not in out:out[role]=([],[])
  a,b=out[role];i=len(a);a.extend(v);b.extend(tuple(k+i for k in q)for q in f)
 return out
def check(lod):
 result=[];allv=[];boxes=[]
 for role,(v,f)in groups(lod):
  e=collections.Counter();ed=collections.Counter();vol=[];minA=1e9
  for a,b,c in f:
   for i,j in ((a,b),(b,c),(c,a)):
    e[tuple(sorted((i,j)))]+=1;ed[(i,j)]+=1
   p,q,r=v[a],v[b],v[c];u=[q[k]-p[k]for k in range(3)];w=[r[k]-p[k]for k in range(3)];cr=(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);minA=min(minA,math.hypot(*cr)/2)
   vol.append(sum(p[i]*(q[(i+1)%3]*r[(i+2)%3]-q[(i+2)%3]*r[(i+1)%3])for i in range(3))/6)
  assert all(n==2 for n in e.values()) and all(ed[(i,j)]==ed[(j,i)]==1 for i,j in e) and minA>0 and math.fsum(vol)>0
  lo=[min(p[k]for p in v)for k in range(3)];hi=[max(p[k]for p in v)for k in range(3)]
  # strict AABB positive overlaps between distinct body/strip components prohibited (deliberate seam gaps).
  for a,b in boxes:assert not all(min(x,y)-max(u,w)>0 for u,x,w,y in zip(lo,hi,a,b))
  boxes.append((lo,hi));allv+=v;result.append(dict(role=role,triangles=len(f),boundsMM=[lo,hi],minimumAreaMM2=minA,signedVolumeMM3=math.fsum(vol)))
 lo=[min(p[k]for p in allv)for k in range(3)];hi=[max(p[k]for p in allv)for k in range(3)]
 assert [hi[k]-lo[k]for k in range(3)]==[1208,70,95]
 c=combine(lod);triangles=sum(len(f)for v,f in c.values());assert triangles<={'near':12000,'mid':3000,'far':500}[lod] and len(c)==5
 return dict(lod=lod,triangles=triangles,draws=5,closedComponents=len(result),boundsMM=[lo,hi],groups=result,scope='ERK body source nominal; profile/sections approximate; FAD985LA strip surrogate only, exact optics HOLD')
if __name__=='__main__':
 import json
 print(json.dumps([check(l)for l in ('near','mid','far')],indent=2))
