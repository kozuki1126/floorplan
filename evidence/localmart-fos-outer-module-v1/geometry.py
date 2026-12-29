"""Original five low-detail CG package archetypes for an existing isolated FOS shelf.
No texture images, logos, words, stock, prices, or fixture catalog semantics.
All mesh geometry constructed in metre units inside existing template AABBs.
"""
from math import sin,cos,pi
from collections import Counter
# (lower FL fraction, X fraction, Y fraction, vertical band material index)
# Profile dimensions never exceed prior static 34 positions.
def chamfer_ring(w,d,z,ch):
    a,b=w/2,d/2
    c=min(ch,a/4,b/4)
    return [(-a+c,-b,z),(a-c,-b,z),(a,-b+c,z),(a,b-c,z),
            (a-c,b,z),(-a+c,b,z),(-a,b-c,z),(-a,-b+c,z)]
def boxprofile(kind,w,d,h):
    # profile z, x scale, y scale, side band; narrow crimp top for pouch.
    if kind=="pouch":
        pr=[(0,.98,.98,0),(.025,1,1,0),(.12,1,1,0),(.78,1,.88,0),
            (.92,.96,.36,1),(.97,.94,.12,1),(1,.94,.12,1)]
    elif kind=="carton":
        pr=[(0,.98,.98,0),(.008,1,1,0),(.83,1,1,0),
            (.91,1,.86,1),(.98,.92,.25,1),(1,.91,.20,1)]
    elif kind=="case":
        pr=[(0,.985,.985,0),(.008,1,1,0),(.985,1,1,0),(1,.985,.985,1)]
    elif kind=="lowbox":
        pr=[(0,.98,.98,0),(.012,1,1,0),(.93,1,1,0),(.988,1,1,1),(1,.98,.98,1)]
    else: raise ValueError(kind)
    ch=.0018 if kind=="case" else .0022
    vv=[]; ff=[]; mm=[]
    for z,sx,sy,_ in pr:
        vv+=chamfer_ring(w*sx,d*sy,z*h,ch)
    ff.append(tuple(reversed(range(8)))); mm.append(0)
    for i in range(len(pr)-1):
        for k in range(8):
            ff.append((i*8+k,i*8+(k+1)%8,(i+1)*8+(k+1)%8,(i+1)*8+k))
            mm.append(pr[i][3])
    k=(len(pr)-1)*8; ff.append(tuple(range(k,k+8)));mm.append(1)
    return vv,ff,mm
def bottle(w,d,h):
    assert abs(w-d)<1e-9
    # body, rolled foot, tapered shoulder and cap. Labels are shader/role bands.
    n=24; R=w/2
    pr=[(0,.91,0),(.012,1,0),(.09,1,0),(.14,1,2),(.58,1,2),
        (.65,1,0),(.78,.84,0),(.85,.46,0),(.90,.43,0),(.915,.51,1),(1,.51,1)]
    vv=[(R*r*cos(2*pi*k/n),R*r*sin(2*pi*k/n),h*z)
        for z,r,_ in pr for k in range(n)]
    ff=[tuple(reversed(range(n)))];mm=[0]
    for i in range(len(pr)-1):
        for k in range(n):
            ff.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k));mm.append(pr[i][2])
    b=(len(pr)-1)*n;ff.append(tuple(range(b,b+n)));mm.append(1)
    return vv,ff,mm
def build(kind,size_mm):
    w,d,h=[float(x)*.001 for x in size_mm]
    return bottle(w,d,h) if kind=="bottle" else boxprofile(kind,w,d,h)
def stats(vv,ff,mm):
    import numpy as np
    a=np.array(vv,float)
    edges=Counter(tuple(sorted((f[i],f[(i+1)%len(f)]))) for f in ff for i in range(len(f)))
    assert set(edges.values())=={2}
    # directed adjacent edges must have opposite orientations
    oriented=Counter((f[i],f[(i+1)%len(f)]) for f in ff for i in range(len(f)))
    assert all(oriented[(b,a)]==n==1 for (a,b),n in oriented.items())
    tv=[(f[0],f[i],f[i+1]) for f in ff for i in range(1,len(f)-1)]
    t=a[np.array(tv)]
    area=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)*.5
    volume=np.einsum('ij,ij->i',t[:,0],np.cross(t[:,1],t[:,2])).sum()/6
    assert area.min()>1e-12 and volume>0 and len(ff)==len(mm)
    return dict(vertices=len(vv),faces=len(ff),triangles=len(tv),minAreaM2=float(area.min()),volumeM3=float(volume),
        bboxM=[a.min(0).tolist(),a.max(0).tolist()],materialSlots=sorted(set(mm)))
