"""Analytic box projection; does not prove actual camera or per-part visibility."""
import math,itertools,json
camera=(1.5,2.2,1.25);target=(0,0,.1445);scale=1.6
def unit(v):
 q=math.sqrt(sum(x*x for x in v));return tuple(x/q for x in v)
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
forward=unit(tuple(b-a for a,b in zip(camera,target)));right=unit(cross(forward,(0,0,1)));up=cross(right,forward)
def project(p):
 v=tuple(a-b for a,b in zip(p,target));return tuple(.5+sum(a*b for a,b in zip(v,k))/scale for k in (right,up))
pts=[project(p)for p in itertools.product((-.454,.454),(-.44675,.44675),(0,.289))];frame=[[min(p[i]for p in pts),max(p[i]for p in pts)]for i in range(2)]
assert all(.04<=lo<=hi<=.96 for lo,hi in frame)
print(json.dumps({'status':'PASS_ANALYTIC_PROJECTION_PLAN_NOT_BLENDER','cameraM':camera,'targetM':target,'scaleM':scale,'frame':frame,'resolution':[480,480],'samples':32,'seed':1010,'threads':1,'actualBlender':False,'actualVisibility':None},indent=2))
