"""ENDO EFG5670W nominal 100φ×155mm OFF exterior reference only.
Source catalogue p495 photo/narrow seam and silhouette. All radius transitions, diffuser aperture/setback and material parameters other than nominal published envelope are authored approximations.
No mount hole/fastener/wiring, no beam/emission/operation/installation/registry.
"""
import math,collections
# bottom z=0, ceiling contact top z155; axis +Z. Downward visible diffuser.
# continuous body profile starts at inner cavity cap z5, descends inner wall then moves outward and up.
BODY=((44.,5.),(44.,0.),(48.,0.),(50.,2.),(50.,34.),(49.7,34.5),(50.,35.),(50.,142.),(49.5,143.),(50.,144.),(50.,149.),(47.,151.),(45.,155.))
LENS=((43.5,1.2),(43.5,3.5))
# Far keeps external nominal, real open lower recess and separate nonemitting diffuser, fewer small seam transitions.
BODY_FAR=((44.,5.),(44.,0.),(48.,0.),(50.,2.),(50.,149.),(47.,151.),(45.,155.))
def revolve(profile,n):
    v=[];f=[]
    for r,z in profile:
        for i in range(n):
            a=2*math.pi*i/n;v.append((r*math.cos(a),r*math.sin(a),z))
    for j in range(len(profile)-1):
        for i in range(n):
            k=(i+1)%n;a=j*n+i;b=j*n+k;c=(j+1)*n+k;d=(j+1)*n+i
            f.extend(((a,b,c),(a,c,d)))
    for j,reverse in [(0,True),(len(profile)-1,False)]:
        c=len(v);v.append((0.,0.,profile[j][1]))
        for i in range(n):
            k=(i+1)%n;a=j*n+i;b=j*n+k;f.append((c,b,a) if reverse else (c,a,b))
    return v,f
def geometry(lod):
    n={'near':48,'mid':24,'far':12}[lod]
    return {'white_powder_body_approx':revolve(BODY_FAR if lod=='far' else BODY,n),'off_diffuser_approx':revolve(LENS,n)}
def check(lod):
    groups=geometry(lod);allv=[];total=0;res=[]
    for role,(v,f) in groups.items():
        e=collections.Counter();ed=collections.Counter();vol=[];minA=1e9
        for a,b,c in f:
            for i,j in ((a,b),(b,c),(c,a)):
                e[tuple(sorted((i,j)))]+=1;ed[(i,j)]+=1
            p,q,r=v[a],v[b],v[c];u=[q[k]-p[k] for k in range(3)];w=[r[k]-p[k] for k in range(3)]
            cross=(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])
            minA=min(minA,math.hypot(*cross)/2)
            vol.append(sum(p[i]*(q[(i+1)%3]*r[(i+2)%3]-q[(i+2)%3]*r[(i+1)%3]) for i in range(3))/6)
        assert all(x==2 for x in e.values()) and all(ed[(i,j)]==ed[(j,i)]==1 for i,j in e)
        assert minA>0 and math.fsum(vol)>0
        allv+=v;total+=len(f);res.append(dict(role=role,vertices=len(v),triangles=len(f),minimumAreaMM2=minA,signedVolumeMM3=math.fsum(vol)))
    lo=[min(p[k] for p in allv) for k in range(3)];hi=[max(p[k] for p in allv) for k in range(3)]
    assert all(abs(x-y)<1e-8 for x,y in zip([hi[k]-lo[k] for k in range(3)],[100,100,155])) and lo[2]==0
    assert total<={'near':12000,'mid':3000,'far':500}[lod]
    # disk fully inside 44mm cavity with .5mm authored radial gap; no solid body overlap.
    assert LENS[0][0]<BODY[0][0] and 0<LENS[0][1]<LENS[-1][1]<BODY[0][1]
    return dict(lod=lod,triangles=total,draws=2,boundsMM=[lo,hi],groups=res,off=True,scope='nominal exterior reference; rim/diffuser/section approximate not measured')
if __name__=='__main__':
    import json
    print(json.dumps([check(l) for l in ('near','mid','far')],indent=2))
