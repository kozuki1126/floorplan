"""Deterministic fictional courtyard planting design; pure source geometry, no Blender."""
import pathlib,json,hashlib,math,struct,itertools,numpy as np
D=pathlib.Path(__file__).parent;P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
desc=P('/tmp/east-court-context-v1.json');court=P('/tmp/east-court-context-source-v1.json');native=P('/tmp/cafe-east-court-v1.floorplan.json');raw=P('/tmp/offline-cg-result-east-court-b-v1/worker/offline-diagnostic.glb');site=P('/tmp/cafe-cinematic48-SITE3-source/descriptor.json');ap=P('/tmp/east-court-raw-aperture-actual-v2.json')
pins={desc:'bda875e7ae096e5c5b0807b31500e85da99462a8f1d2de3d857a4b1e475f1cac',court:'dd1c7422c4a74daa7bf6f1eb6f91b00e100bbeeacfae5bf2f24b0635af679559',native:'a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c',raw:'dbdc485f8c71ca4479fb4d0d4e828ca508bcd778f9abd0ab7777acaa555f5f30',site:'9124a88799e6c1dd6aba4ce0d332c083b5f1d17d5f16224920e4815db670f501',ap:'85e97c6ad733fab95b7dd2dc67762b08301f9c3a6be1eb13e1aa0dc7e3fa571e'};assert all(H(p)==h for p,h in pins.items())
C=json.loads(desc.read_text());E=json.loads(court.read_text());N=json.loads(native.read_text());S=json.loads(site.read_text());A=json.loads(ap.read_text());assert E['terminal']=='EAST_COURT_CONTEXT_SOURCE_MESH_ONLY' and len(A['positive54'])==54
# authored bed and shrub locations in native mm. No native wall/windows/route/fixture or real species.
bed=[[15400,3200,-160],[16900,10900,-100]]
centers=[(16150,3800,1200),(16150,5031,1160),(16150,6469,1230),(16150,7906,1150),(16150,9344,1210),(16150,10400,1170)]
def box_native(b):
 x,y,z=b[0];X,Y,Z=b[1];p=np.array([[x,y,z],[X,y,z],[X,Y,z],[x,Y,z],[x,y,Z],[X,y,Z],[X,Y,Z],[x,Y,Z]],float)
 f=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)];t=np.array([q for a,b,c,d in f for q in [(a,b,c),(a,c,d)]],int);return p,t
roles={'soil':{'v':[],'t':[],'parts':[]},'stem':{'v':[],'t':[],'parts':[]},'leaf-deep':{'v':[],'t':[],'parts':[]},'leaf-young':{'v':[],'t':[],'parts':[]}}
def add(k,v,t,tag):
 q=roles[k];n=len(q['v']);p=np.array(v,float);T=np.array(t,int);assert np.isfinite(p).all()and np.min(np.linalg.norm(np.cross(p[T[:,1]]-p[T[:,0]],p[T[:,2]]-p[T[:,0]]),axis=1))>1e-5
 q['v']+=p.tolist();q['t']+=(T+n).tolist();q['parts'].append({'tag':tag,'start':n,'vertices':len(p),'triangles':len(T),'boundsNativeMm':[p.min(0).tolist(),p.max(0).tolist()]})
 return p
v,t=box_native(bed);add('soil',v,t,'bed')
def unit(v):return v/np.linalg.norm(v)
for n,(cx,cy,ht) in enumerate(centers):
 for s in range(9):
  ang=2*math.pi*s/8+n*.41;rad=np.array([math.cos(ang),math.sin(ang),0.]);origin=np.array([cx,cy,-100.])+rad*(0 if s==8 else 20)
  reach=0 if s==8 else 295+28*math.sin(n*2.17+s*1.31);height=ht if s==8 else ht*(.84+.05*math.sin(s*1.77+n))
  # top FL cap below 1250; 3 closed tapered rings, fixed soil contact.
  pts=[origin,origin+rad*reach*.50+np.array([0,0,height*.52]),origin+rad*reach+np.array([0,0,height])]
  V=[];T=[]
  for i,(p,r) in enumerate(zip(pts,[8,4.5,2])):
   for j in range(6):a=2*math.pi*j/6;V.append(p+np.array([r*math.cos(a),r*math.sin(a),0]))
  for i in (0,1):
   for j in range(6):k=(j+1)%6;a,b,c,d=i*6+j,i*6+k,(i+1)*6+k,(i+1)*6+j;T.extend([(a,b,c),(a,c,d)])
  T.extend([(0,j+1,j)for j in range(1,5)]);T.extend([(12,12+j,12+j+1)for j in range(1,5)])
  from collections import Counter
  ed=Counter((a,b)for t in T for a,b in zip(t,t[1:]+t[:1]));assert all(n==1 and ed[(b,a)]==1 for (a,b),n in ed.items())
  V=add('stem',V,T,f'plant{n}-stem{s}');a,b,c=V[np.array(T)[:,0]],V[np.array(T)[:,1]],V[np.array(T)[:,2]];assert np.einsum('ij,ij->i',a,np.cross(b,c)).sum()>0
  for k in range(10):
   f=.36+.06*k
   root=pts[0]+(pts[1]-pts[0])*(f/.52) if f<=.52 else pts[1]+(pts[2]-pts[1])*((f-.52)/.48)
   theta=ang+math.pi*(k%2)+.70*math.sin(k*1.43+n*.97+s*.47)
   h=np.array([math.cos(theta),math.sin(theta),0.]);side=np.array([-h[1],h[0],0]);length=115+30*(.5+.5*math.sin(k*1.7+s*.9+n));width=44+14*(.5+.5*math.cos(k*.83+s+n))
   # Curved folded leaf blade with midrib; actual single surface, native Blender double-sided, no billboard.
   mid1=root+h*length*.33+np.array([0,0,length*.08]);mid2=root+h*length*.67+np.array([0,0,length*.10]);tip=root+h*length+np.array([0,0,-length*.12])
   V=[root,mid1-side*width*.45-np.array([0,0,4]),mid1+np.array([0,0,4]),mid1+side*width*.45-np.array([0,0,4]),mid2-side*width*.35-np.array([0,0,3]),mid2+np.array([0,0,3]),mid2+side*width*.35-np.array([0,0,3]),tip]
   T=[(a,c,b)for a,b,c in [(0,2,1),(0,3,2),(1,2,5),(1,5,4),(2,3,6),(2,6,5),(4,5,7),(5,6,7)]]
   Vn=np.array(V);Tn=np.array(T);assert np.min(np.cross(Vn[Tn[:,1]]-Vn[Tn[:,0]],Vn[Tn[:,2]]-Vn[Tn[:,0]])[:,2])>0
   add('leaf-young'if(k+s+n)%5==0 else'leaf-deep',V,T,f'plant{n}-stem{s}-leaf{k}')
# Exact source raw primitive AABB (all original actual geometry remains untouched). 
b=raw.read_bytes();ln=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+ln]);ns=j['nodes'];parents={c:i for i,u in enumerate(ns)for c in u.get('children',[])};wm={}
def world(i):
 if i not in wm:
  q=ns[i];assert not any(k in q for k in ('translation','rotation','scale'));m=np.array(q.get('matrix',np.eye(4).flatten())).reshape(4,4).T;wm[i]=world(parents[i])@m if i in parents else m
 return wm[i]
src=[]
for i,q in enumerate(ns):
 if 'mesh' not in q:continue
 for pr in j['meshes'][q['mesh']]['primitives']:
  ac=j['accessors'][pr['attributes']['POSITION']];pts=np.array([(x,y,z,1)for x,y,z in itertools.product(*zip(ac['min'],ac['max']))]);r=(world(i)@pts.T).T[:,:3]*1000
  Q=np.stack([r[:,0]+4500,r[:,2]+5750,r[:,1]],axis=1);src.append([Q.min(0),Q.max(0)])
def overlap(a,b):return bool(np.all(np.minimum(a[1],b[1])-np.maximum(a[0],b[0])>1e-5))
ctxBoxes=[]
for q in C['roles']:
 parts=[q['boundsNativeMm']]if q['shape']=='closed-box'else q['boundsNativeMm'];ctxBoxes.extend((q['id'],np.array(p,float))for p in parts)
siteBoxes=[(r['role'],np.array([[p[i][0]+4500,p[i][2]+5750,p[i][1]]for i in (0,1)],float))for r in S['roles']for p in r['boundsMm']]
materials={'soil':{'baseColorSRGB':'#514b3b','roughness':.92,'metalness':0},'stem':{'baseColorSRGB':'#645640','roughness':.84,'metalness':0},'leaf-deep':{'baseColorSRGB':'#466c3a','roughness':.64,'metalness':0},'leaf-young':{'baseColorSRGB':'#6f8d48','roughness':.62,'metalness':0}}
out=[];allV=[];allT=[]
for k,q in roles.items():
 V=np.array(q['v']);T=np.array(q['t']);bb=np.array([V.min(0),V.max(0)]);assert bb[0,0]>=bed[0][0]-1e-6 and bb[1,0]<=bed[1][0]+1e-6 and bb[0,1]>=bed[0][1]-1e-6 and bb[1,1]<=bed[1][1]+1e-6 and bb[0,2]>=bed[0][2]-1e-6 and bb[1,2]<=1250
 assert not any(overlap(bb,v)for v in src) and not any(overlap(bb,v)for _,v in ctxBoxes+siteBoxes)
 # Preserve normal handedness via orientation-preserving native→Blender transform (x,-y,z) reflection requires triangle winding reversed).
 gltf=np.stack([V[:,0]-4500,V[:,2],V[:,1]-5750],axis=1);gt=T[:,[0,2,1]]
 out.append({'role':'court-east-plant1-'+k,'material':materials[k],'verticesGltfMm':gltf.tolist(),'triangles':gt.tolist(),'boundsNativeMm':bb.tolist(),'parts':q['parts']})
 if k!='soil':allT.extend((T+len(allV)).tolist());allV.extend(V.tolist())
V=np.array(allV);T=np.array(allT);tri=V[T]
# Straight axial geometric witness, prior exact native ray station/height. Not refracted/actual camera, no optical claim.
def ray_yz(y,z):
 A,B,C=tri[:,0],tri[:,1],tri[:,2];u=B-A;v=C-A;h=np.cross(np.array([1.,0.,0.]),v);det=np.einsum('ij,ij->i',u,h);valid=abs(det)>1e-9;fac=np.zeros_like(det);fac[valid]=1/det[valid];s=np.array([9080.,y,z])-A;uu=fac*np.einsum('ij,ij->i',s,h);q=np.cross(s,u);vv=fac*q[:,0];dist=fac*np.einsum('ij,ij->i',v,q);hit=valid&(uu>=0)&(vv>=0)&(uu+vv<=1)&(dist>=0)
 return None if not np.any(hit)else float(dist[hit].min()+9080)
rays=[{'id':q['id'],'stationMm':q['stationMm'],'flMm':q['flMm'],'firstPlantXmm':ray_yz(q['stationMm'],q['flMm'])}for q in A['positive54']]
higher=[r for r in rays if r['flMm']>1250];lower=[r for r in rays if r['flMm']<=1250];hits=[r for r in lower if r['firstPlantXmm']is not None]
counts={'oldNativePrimitivePairs':len(src)*len(out),'oldContextBoxPairs':len(ctxBoxes+siteBoxes)*len(out),'plants':len(centers),'stems':54,'leaves':540,'triangles':sum(len(q['triangles'])for q in out),'upperNativeRayWitnesses':len(higher),'upperBlocked':sum(r['firstPlantXmm']is not None for r in higher),'lowerNativeRayWitnesses':len(lower),'lowerWitnessPlantHits':len(hits),'lowerWindowsWithHits':len(set(r['id']for r in hits))}
assert counts['triangles']<=6200 and counts['upperBlocked']==0 and counts['lowerWitnessPlantHits']>=3 and counts['lowerWindowsWithHits']>=3
R={'terminal':'PASS_EAST_COURT_PLANT1_STATIC_LAYOUT_ONLY','sourcePins':{str(k):v for k,v in pins.items()},'bedBoundsNativeMm':bed,'centersNativeMmAndStemHeight':centers,'roles':out,'counts':counts,'rays':rays,'stemCenterlineLeafAttachmentExact':True,'stemClosedOrientedManifold':True,'leafTopNormalPositiveAndThinSingleSurface':True,'scope':'fictional CG-only planted strip, no real plant species/product/site/route/structural/horticulture/optical/render claim; no native data edits, current court context and material retained'}
(D/'static.json').write_text(json.dumps(R,ensure_ascii=False,separators=(',',':'))+'\n');print(R['terminal'],counts)
