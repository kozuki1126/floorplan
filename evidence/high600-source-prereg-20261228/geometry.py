"""Store Express 61-828-82-4 high counter rustic empty, source-only fixed reference mm.
Source nominal W600 D600 H1012, t18 top, inside W564 D568 H993.
No stock/load/POS/connection/installation/price or registry acceptance.
"""
import math,collections,json
ID='storeexpress-61-828-82-4-rustic-high600x600x1012-empty-reference-UNADOPTED'
LODS={'near':(12,12000),'mid':(8,3000),'far':(4,500)}
MATS={'rustic_laminate':((1.,1.,1.,1.),0.,.58),'adjuster_dark':((.028,.025,.023,1),0.,.6)}
FAR_WOOD_SRGB=(164,112,76)
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def tris(v,fs):return [tuple(v[i]for i in (p[0],p[j],p[j+1]))for p in fs for j in range(1,len(p)-1)]
def signed_volume(v,t):
 ref=tuple(math.fsum(p[i]for p in v)/len(v)for i in range(3))
 return math.fsum(dot(sub(a,ref),cross(sub(b,ref),sub(c,ref)))for a,b,c in t)/6
def component(name,mat,v,fs):
 v=[tuple(map(float,p))for p in v];fs=[tuple(p)for p in fs];tt=tris(v,fs);vol=signed_volume(v,tt)
 if vol<0:fs=[p[::-1]for p in fs];tt=tris(v,fs);vol=signed_volume(v,tt)
 assert vol>0,(name,vol)
 # exact per-component closed manifold consistency with triangulated faces
 E=collections.Counter();W=collections.Counter()
 for a,b,c in tt:
  assert math.sqrt(dot(cross(sub(b,a),sub(c,a)),cross(sub(b,a),sub(c,a))))>1e-9
  for p,q in ((a,b),(b,c),(c,a)):
   key=tuple(sorted((p,q)));E[key]+=1;W[key]+=1 if p<q else -1
 assert all(n==2 and W[k]==0 for k,n in E.items()),name
 return dict(name=name,material=mat,vertices=v,faces=fs,triangles=tt,volumeMm3=vol,bbox=[list(map(min,zip(*v))),list(map(max,zip(*v)))])
def box(name,mat,lo,hi):
 assert all(a<b for a,b in zip(lo,hi)),name
 x0,y0,z0=lo;x1,y1,z1=hi
 v=[(x,y,z)for z in (z0,z1)for y in (y0,y1)for x in (x0,x1)]
 return component(name,mat,v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)])
def side(name,x0,x1):
 # source assembly indicates side lower center relief, exact profile dimensions inferred.
 poly=[(-300,5),(-125,5),(-115,20),(115,20),(125,5),(300,5),(300,994),(-300,994)]
 n=len(poly);v=[(x,y,z)for x in (x0,x1)for y,z in poly]
 # Triangulate concave cap without invalid fan via explicit ear clipping.
 def orient(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
 def inside(a,b,c,p):return min(orient(a,b,p),orient(b,c,p),orient(c,a,p))>=-1e-10
 rem=list(range(n));caps=[]
 while len(rem)>3:
  found=False
  for k,b in enumerate(rem):
   a,c=rem[k-1],rem[(k+1)%len(rem)]
   if orient(poly[a],poly[b],poly[c])<=0:continue
   if any(inside(poly[a],poly[b],poly[c],poly[j])for j in rem if j not in (a,b,c)):continue
   caps.append((a,b,c));rem.pop(k);found=True;break
  assert found
 caps.append(tuple(rem))
 f=caps+[tuple(n+i for i in p[::-1])for p in caps]
 f.extend((i,n+i,n+(i+1)%n,(i+1)%n)for i in range(n))
 return component(name,'rustic_laminate',v,f)
def foot(x,y,n,k):
 # Four adjuster pads reference estimated radius7 and FL5; source type not adjustment range.
 v=[(x+7*math.cos(j*math.tau/n),y+7*math.sin(j*math.tau/n),z)for z in (0,5)for j in range(n)]
 f=[tuple(reversed(range(n))),tuple(range(n,2*n))]
 f.extend((j,(j+1)%n,n+(j+1)%n,n+j)for j in range(n))
 return component('adjuster_%d_ref'%k,'adjuster_dark',v,f)
def build(lod):
 f,_=LODS[lod];C=[box('top_t18','rustic_laminate',(-300,-300,994),(300,300,1012)),side('side_left',-300,-282),side('side_right',282,300),box('customer_face','rustic_laminate',(-282,268,12),(282,286,994))]
 for i,(x,y)in enumerate((x,y)for x in (-291,291)for y in (-260,260)):C.append(foot(x,y,f,i))
 return C
def uv_for(role,tri,p):
 # 2x2 atlas; tile0 vertical exterior, tile1 vertical inner holes; tile2 top;
 # tile3 narrow paper edge. Four-texel safety border mapped within 256-square tile (2px Mid).
 n=cross(sub(tri[1],tri[0]),sub(tri[2],tri[0])); ax=max(range(3),key=lambda i:abs(n[i]));x,y,z=p
 if role.startswith('side_') and ax==0:
  inner=(role=='side_left'and n[0]>0)or(role=='side_right'and n[0]<0)
  tile=1 if inner else 0
  # negative Y is staff. Tile1 exact hole positions Y±210 and z124+96i.
  u=(y+300)/600;v=z/1012
  if role=='side_right'and not inner:u=1-u
 elif role=='customer_face'and ax==1:
  tile=0;u=(x+300)/600;v=z/1012
 elif role=='top_t18'and ax==2:
  tile=2;u=(y+300)/600;v=(x+300)/600 # grain along X
 else:
  tile=3;u=(x+300)/600 if ax!=0 else (y+300)/600;v=z/1012
 # Blender UV bottom origin; generated atlas tile index uses lower-left numbering.
 a,b=tile%2,tile//2;return ((a+(4+248*max(0,min(1,u)))/256)/2,(b+(4+248*max(0,min(1,v)))/256)/2)
def stats(lod):
 C=build(lod);vs=[p for c in C for p in c['vertices']];lo=list(map(min,zip(*vs)));hi=list(map(max,zip(*vs)))
 assert lo==[-300.,-300.,0.]and hi==[300.,300.,1012.]
 T=sum(len(c['triangles'])for c in C);assert T<=LODS[lod][1] and len(C)==8
 for i,c in enumerate(C):
  for d in C[i+1:]:
   overlap=[min(c['bbox'][1][k],d['bbox'][1][k])-max(c['bbox'][0][k],d['bbox'][0][k])for k in range(3)]
   assert min(overlap)<=0,(c['name'],d['name'],overlap)
 return {'triangles':T,'bbox':[lo,hi],'componentCount':len(C),'materialCount':2,'volumeMm3':{c['name']:c['volumeMm3']for c in C},'sourceNominalMm':[600,600,1012],'sourceInsideMm':[564,568,993],'modeledFloorToTopUndersideMm':994,'staffSide':'-Y','adjusterCentersXYMm':[[-291,-260],[-291,260],[291,-260],[291,260]],'optionalShelfCount':0,'noDrawerNoLockNoCableHole':True}
if __name__=='__main__':print(json.dumps({l:stats(l)for l in LODS},indent=2))
