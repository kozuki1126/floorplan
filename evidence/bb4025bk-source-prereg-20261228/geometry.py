"""Todai BB-4025-BK, nominal external empty reference only.
Dimensions are source nominal; every other contour/section/weave parameter is authored approximate.
Pure static geometry, no Blender import, no food, no mount, no measured internal capacity.
"""
import math, collections
DIMS=(400.,250.,35.)
# W,D,corner radius,Z in mm. One continuous closed shell; floor is not a lid.
# Approximate by eye, not manufacturer's section. Last ring is interior floor perimeter.
PROFILE=((364,214,14,0),(376,226,15,3),(390,240,16,23),(400,250,18,30),(396,246,17,35),(382,232,14,35),(376,226,12,28),(362,212,12,8))
def geometry(lod):
    n={'near':8,'mid':4,'far':2}[lod]
    rings=[]; vv=[]; ff=[]
    # clockwise corners are not used: CCW across xy; endpoints on cardinal axes ensure exact bbox.
    for W,D,R,z in PROFILE:
        ring=[]
        for cx,cy,start in [(W/2-R,D/2-R,0),(-W/2+R,D/2-R,90),(-W/2+R,-D/2+R,180),(W/2-R,-D/2+R,270)]:
            for j in range(n+1):
                a=math.radians(start+90*j/n)
                ring.append(len(vv));vv.append((cx+R*math.cos(a),cy+R*math.sin(a),float(z)))
        rings.append(ring)
    m=len(rings[0])
    for j,(a,b) in enumerate(zip(rings,rings[1:])):
        for i in range(m):
            k=(i+1)%m;ff.extend(((a[i],a[k],b[k]),(a[i],b[k],b[i])))
    for ring,reverse,z in [(rings[0],True,0.),(rings[-1],False,8.)]:
        c=len(vv);vv.append((0.,0.,z))
        for i in range(m):
            j=(i+1)%m
            ff.append((c,ring[j],ring[i]) if reverse else (c,ring[i],ring[j]))
    return vv,ff

def check(lod):
    v,f=geometry(lod)
    edges=collections.Counter(); directed=collections.Counter()
    vol=[]; minarea=1e9
    for a,b,c in f:
        assert len({a,b,c})==3
        for i,j in [(a,b),(b,c),(c,a)]:
            edges[tuple(sorted((i,j)))]+=1;directed[(i,j)]+=1
        p,q,r=v[a],v[b],v[c]
        u=[q[k]-p[k] for k in range(3)];w=[r[k]-p[k] for k in range(3)]
        cross=(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])
        minarea=min(minarea,math.hypot(*cross)/2)
        vol.append((p[0]*(q[1]*r[2]-q[2]*r[1])+p[1]*(q[2]*r[0]-q[0]*r[2])+p[2]*(q[0]*r[1]-q[1]*r[0]))/6)
    lo=[min(p[k] for p in v) for k in range(3)];hi=[max(p[k] for p in v) for k in range(3)]
    assert all(abs(a-b)<1e-8 for a,b in zip([hi[k]-lo[k] for k in range(3)],DIMS)),(lo,hi)
    assert abs(lo[2])<1e-8 and all(n==2 for n in edges.values())
    assert all(directed[(i,j)]==directed[(j,i)]==1 for i,j in edges)
    assert minarea>0 and math.fsum(vol)>0
    assert len(f)<={'near':12000,'mid':3000,'far':500}[lod]
    # Center is true open cavity: no lid faces, radial floor fan only at z=8.
    centerfaces=[tri for tri in f if any(v[i][:2]==(0.,0.) for i in tri)]
    zlevels=sorted(set(v[i][2] for tri in centerfaces for i in tri))
    assert zlevels==[0.,8.]
    return dict(lod=lod,triangles=len(f),vertices=len(v),bounds=[lo,hi],minimumTriangleAreaMM2=minarea,signedVolumeMM3=math.fsum(vol),centerCavityHitZ=8.,centerBottomZ=0.,scope='static authored nominal exterior; no verified section or physical clearance')
if __name__=='__main__':
    import json
    print(json.dumps([check(l) for l in ('near','mid','far')],indent=2))
