"""KZ 61-535-27-1 one standalone black double-sided solid-board bay.
Independent mm geometry, no source GLB scaling. Official 626x876x1200; 600 pitch.
Static nominal reference only; no attached shelves, link/endcap or load/installation.
"""
import math,collections
ID='storeexpress-61-535-27-1-black-board-double-w600-h1200-UNADOPTED'
LODS={'near':(16,25,12000),'mid':(8,50,3000),'far':(6,None,500)}
MATS={'powder_coat_frame':((.045,.050,.055,1),.08,.54),'opaque_resin_board':((.060,.064,.068,1),.01,.66),'deck_trim_retainers':((.035,.039,.043,1),.08,.60),'dark_static_slots_adjusters':((.009,.010,.012,1),.04,.68)}
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def tris(v,fs):return [tuple(v[i]for i in (p[0],p[j],p[j+1]))for p in fs for j in range(1,len(p)-1)]
def component(name,mat,v,fs):
 v=[tuple(map(float,p))for p in v];fs=[tuple(p)for p in fs];tt=tris(v,fs)
 ref=tuple(math.fsum(p[i]for p in v)/len(v)for i in range(3))
 def volume(t):return math.fsum(dot(sub(a,ref),cross(sub(b,ref),sub(c,ref)))for a,b,c in t)/6
 vol=volume(tt)
 if vol<0:fs=[p[::-1]for p in fs];tt=tris(v,fs);vol=volume(tt)
 assert vol>0,(name,vol)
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
 v=[(x,y,z)for z in(z0,z1)for y in(y0,y1)for x in(x0,x1)]
 return component(name,mat,v,[(0,2,3,1),(4,5,7,6),(0,1,5,4),(2,6,7,3),(0,4,6,2),(1,3,7,5)])
def rail(name,x):
 # Separate base profile derived from approved same-family proportions; actual gauge/toe shape unknown.
 yz=[(-438,10.1),(438,10.1),(438,70),(415,109.6),(-415,109.6),(-438,70)]
 n=len(yz);v=[(X,y,z)for X in(x-13,x+13)for y,z in yz];f=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
 for i in range(n):
  j=(i+1)%n;f.append((i,j,j+n,i+n))
 return component(name,'powder_coat_frame',v,f)
def foot(name,x,y,n):
 p=[(round(x+10.5*math.cos(math.tau*i/n),10),round(y+10.5*math.sin(math.tau*i/n),10))for i in range(n)]
 v=[(u,v,z)for z in(0,10)for u,v in p];f=[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))]
 for i in range(n):
  j=(i+1)%n;f.append((i,j,j+n,i+n))
 return component(name,'dark_static_slots_adjusters',v,f)
def build(lod):
 n,pitch,_=LODS[lod];a=[]
 for side,x in [('L',-300),('R',300)]:
  a.append(rail('base_'+side,x))
  for face,y in [('F',-414),('R',414)]:a.append(foot('adjuster_'+side+face,x,y,n))
  a.append(box('post_'+side,'powder_coat_frame',(x-13,-40,110.1),(x+13,40,1194.8)))
  a.append(box('cap_'+side,'deck_trim_retainers',(x-13,-40,1195),(x+13,40,1200)))
  if pitch:
   # Two pitch marking rows on each selling face. Thin closed dark markers,
   # not actual perforations or fitting proof; width/start/end are estimates.
   for face,lo,hi in [('F',-40.22,-40.10),('R',40.10,40.22)]:
    for row,xx in [('a',x-6),('b',x+6)]:
     for z in range(144,1170,pitch):
      a.append(box(f'slot_visual_{side}{face}{row}_{z}','dark_static_slots_adjusters',(xx-1.55,lo,z),(xx+1.55,hi,z+16)))
 a.append(box('solid_resin_board','opaque_resin_board',(-281.8,-4,125),(281.8,4,1178)))
 for k,x in [('L',-284.5),('R',284.5)]:a.append(box('board_retainer_'+k,'deck_trim_retainers',(x-2.3,-5.5,125),(x+2.3,5.5,1178)))
 a.append(box('lower_rail','powder_coat_frame',(-286.7,-8,110.3),(286.7,8,124.8)))
 a.append(box('upper_rail','powder_coat_frame',(-286.7,-8,1178.2),(286.7,8,1190.3)))
 for face,lo,hi,klo,khi in [('F',-438,-38,-437.6,-433),('R',38,438,433,437.6)]:
  a.append(box('stage_'+face,'powder_coat_frame',(-286.7,lo,92),(286.7,hi,110)))
  a.append(box('kick_'+face,'deck_trim_retainers',(-286.5,klo,10.3),(286.5,khi,91.8)))
 return a
def mat_for(c,tr):return c['material']
def stats(lod):
 c=build(lod);v=[p for x in c for tr in x['triangles']for p in tr];lo=list(map(min,zip(*v)));hi=list(map(max,zip(*v)));t=sum(len(x['triangles'])for x in c)
 assert lo==[-313.,-438.,0.]and hi==[313.,438.,1200.] and t<=LODS[lod][2]
 assert set(x['material']for x in c)==set(MATS)
 # Strict positive AABB overlap between any solid parts excluded.
 for i,a in enumerate(c):
  for b in c[:i]:
   ov=[min(a['bbox'][1][k],b['bbox'][1][k])-max(a['bbox'][0][k],b['bbox'][0][k])for k in range(3)]
   assert min(ov)<=0,(a['name'],b['name'],ov)
 marks=[x for x in c if x['name'].startswith('slot_visual_')]
 expected={'near':336,'mid':168,'far':0}[lod]
 assert len(marks)==expected
 return dict(lod=lod,triangles=t,components=len(c),materialCount=len(MATS),bbox=[lo,hi],sourceWDH=[626,876,1200],postSectionMm=[26,80],postCentreSpacingMm=600,insideWidthDerivedMm=574,slitInnerCentreSpacingMm=588,slitMarkers=expected,slitNominalPitchMm=25,slitRepresentedPitchMm=LODS[lod][1],stageCount=2,stageDepthMm=400,stageFLmm=110,adjusterCount=4,positiveAabbOverlap=0,optionalShelfCount=0,linkOrEndcapCount=0)
