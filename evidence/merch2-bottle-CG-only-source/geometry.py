"""Original unbranded capped PET exterior silhouette, CG-only; source dimensions only."""
import math,collections,json
BODY='neutral_pet_clear_exterior_proxy';CAP='neutral_cap_milky_matte_proxy'
SCOPE='CG-only neutral capped PET silhouette; no commercial SKU, content, label, price, quantity, real optical/closure/support/installation/cooling/function or native placement/registry.'
# mm, authored qualitative profile from official photo. Standalone bottle source H179 is metadata only:
# closed exterior body portion stops at cap lower plane; hidden neck/threads omitted deliberately.
RINGS={
 BODY:[(23,1.4),(27,0),(29.3,2.5),(29.3,8),(28.8,10),(30,13),(30,103),(29.4,105),(30,109),(30,112),(27,121),(24,128),(18,134),(16.5,139),(16.5,145)],
 CAP:[(20,145),(20,164),(19.4,166),(18,168),(15,170),(15,182.5),(14.4,184)]}
MAT={BODY:((.85,.88,.88,.30),.22,0.),CAP:((.76,.77,.75,1),.44,0.)}
def mesh(lod):
 n={'near':48,'mid':24,'far':8}[lod];result={}
 for role,rings in RINGS.items():
  v=[(r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z)for r,z in rings for i in range(n)];f=[];norm=[]
  def face(idx,N):f.append(idx);norm.append(tuple(N(j)for j in idx))
  for k,((r,z),(r1,z1))in enumerate(zip(rings,rings[1:])):
   dr,dz=r1-r,z1-z;L=math.hypot(dr,dz)
   def N(j):
    a=2*math.pi*(j%n)/n;return(dz*math.cos(a)/L,dz*math.sin(a)/L,-dr/L)
   for i in range(n):
    a=k*n+i;b=k*n+(i+1)%n;c=a+n;d=b+n
    face((a,b,d),N);face((a,d,c),N)
  for i in range(1,n-1):
   face((0,i+1,i),lambda j:(0,0,-1))
   q=(len(rings)-1)*n;face((q,q+i,q+i+1),lambda j:(0,0,1))
  result[role]=(v,f,norm)
 return result
def check(lod):
 result=mesh(lod);allv=[];rows=[]
 for role,(v,f,norm)in result.items():
  lo=[min(p[i]for p in v)for i in range(3)];hi=[max(p[i]for p in v)for i in range(3)]
  edge=collections.Counter();direct=collections.Counter();vol=[]
  for q,ns in zip(f,norm):
   a,b,c=[v[j]for j in q]
   for i,j in zip(q,q[1:]+q[:1]):edge[tuple(sorted((i,j)))]+=1;direct[i,j]+=1
   u=[b[k]-a[k]for k in range(3)];w=[c[k]-a[k]for k in range(3)];cr=(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]);assert math.hypot(*cr)>0
   assert all(abs(math.hypot(*x)-1)<1e-8 and sum(a*b for a,b in zip(x,cr))>0 for x in ns)
   vol.append(sum(a[i]*(b[(i+1)%3]*c[(i+2)%3]-b[(i+2)%3]*c[(i+1)%3])for i in range(3))/6)
  assert all(x==2 for x in edge.values()) and all(direct[i,j]==direct[j,i]==1 for i,j in edge) and math.fsum(vol)>0
  rows.append(dict(role=role,boundsMM=[lo,hi],triangles=len(f),closedManifold=True,signedVolumeMM3=math.fsum(vol),authoredProfileMM=RINGS[role]))
  allv+=v
 lo=[min(p[i]for p in allv)for i in range(3)];hi=[max(p[i]for p in allv)for i in range(3)]
 assert all(abs(a-b)<1e-8 for a,b in zip(lo+hi,[-30,-30,0,30,30,184]))
 a,b=rows;assert a['role']==BODY and b['role']==CAP and a['boundsMM'][1][2]==b['boundsMM'][0][2]==145
 triangles=sum(q['triangles']for q in rows);assert triangles<={'near':12000,'mid':3000,'far':500}[lod]
 return dict(lod=lod,boundsMM=[lo,hi],triangles=triangles,draws=2,closedManifoldComponents=2,positiveComponentAabbOverlap=False,bodyUncappedSourceHeightMM=179,closedCappedSourceEnvelopeMM=[60,60,184],bodyVisibleExteriorCutFLmm=145,radialSegmentNormals='analytic per-profile, caps flat; source photo proportions approximate',roles=rows,scope=SCOPE)
if __name__=='__main__':
 print(json.dumps([check(l)for l in ('near','mid','far')],indent=2))
