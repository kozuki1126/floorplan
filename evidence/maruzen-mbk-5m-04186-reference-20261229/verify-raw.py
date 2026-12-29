"""Independent binary GLB verification: no bpy or generator imports."""
import pathlib,struct,json,hashlib,math,collections,sys
root=pathlib.Path(sys.argv[1]);result=[]
def sub(a,b): return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def length(a):return math.sqrt(dot(a,a))
def bounds(p):return [[min(v[k] for v in p),max(v[k] for v in p)] for k in range(3)]
def approx(a,b,tol=.1):return abs(a-b)<=tol
def parse(f):
 b=f.read_bytes();magic,version,tot,n,t=struct.unpack_from('<5I',b);assert magic==0x46546c67 and version==2 and tot==len(b) and t==0x4e4f534a
 j=json.loads(b[20:20+n]);size,typ=struct.unpack_from('<II',b,20+n);assert typ==0x004e4942 and 28+n+size==len(b);binary=b[28+n:]
 assert len(j['scenes'])==1 and j['scene']==0 and len(j['buffers'])==1 and j['buffers'][0].get('uri') is None and j['buffers'][0]['byteLength']<=size
 assert len(j['nodes'])==5 and len(j['meshes'])==5 and len(j['materials'])==5 and len(b)<1048576
 def acc(i,kind):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert a['type']==kind and 'sparse' not in a and v['buffer']==0
  fmt,n={'VEC3':('f',3),'SCALAR':({5123:'H',5125:'I'}[a['componentType']] if a['type']=='SCALAR' else 'f',1)}[kind]
  assert (kind!='VEC3' or a['componentType']==5126) and (kind!='SCALAR' or a['componentType'] in [5123,5125])
  stride=struct.calcsize('<'+fmt*n);offset=v.get('byteOffset',0)+a.get('byteOffset',0);assert v.get('byteStride',stride)==stride and offset+a['count']*stride<=v.get('byteOffset',0)+v['byteLength']
  return list(struct.iter_unpack('<'+fmt*n,binary[offset:offset+a['count']*stride]))
 roles={};allxyz=[];total=0;bad=[];triangles={}
 for node in j['nodes']:
  assert set(node).isdisjoint({'matrix','rotation','scale','children'}); t=node.get('translation',[0,0,0])
  p=j['meshes'][node['mesh']]['primitives'];assert len(p)==1;p=p[0];assert p.get('mode',4)==4
  name=node['name'].split('.')[0];xyz=acc(p['attributes']['POSITION'],'VEC3');norm=acc(p['attributes']['NORMAL'],'VEC3');idx=[v[0] for v in acc(p['indices'],'SCALAR')]
  assert len(idx)%3==0 and len(xyz)==len(norm) and min(idx)>=0 and max(idx)<len(xyz)
  # Convert GLTF X,Y-up,Z back to source Blender X,Y-depth,Z-up in mm.
  pos=[((x+t[0])*1000,-(z+t[2])*1000,(y+t[1])*1000) for x,y,z in xyz];allxyz.extend(pos)
  weld=[tuple(round(v*1000) for v in p) for p in pos];adj=collections.defaultdict(set);edges=collections.Counter();faces=collections.Counter();mins=1;areas=[]
  for k in range(0,len(idx),3):
   ii=idx[k:k+3];p0,p1,p2=[xyz[t] for t in ii];c=cross(sub(p1,p0),sub(p2,p0));l=length(c);areas.append(l)
   if l<=1e-10:bad.append((name,'degenerate',k,l));continue
   for t in ii:
    assert all(math.isfinite(v) for v in norm[t]);assert abs(length(norm[t])-1)<1e-5
    mins=min(mins,dot(c,norm[t])/l)
   a,b0,c0=[weld[t] for t in ii];faces[tuple(sorted([a,b0,c0]))]+=1
   for u,v in [(a,b0),(b0,c0),(c0,a)]:edges[tuple(sorted([u,v]))]+=1;adj[u].add(v);adj[v].add(u)
  vertices=set(adj);components=[]
  while vertices:
   stack=[vertices.pop()];comp=set(stack)
   while stack:
    cur=stack.pop();ns=adj[cur]&vertices;vertices-=ns;comp|=ns;stack.extend(ns)
   components.append(bounds([tuple(v/1000 for v in p) for p in comp]))
  roles[name]={'triangles':len(idx)//3,'normalMinCosine':mins,'minCrossLengthM2':min(areas),'nonManifoldWeldEdges':sum(v!=2 for v in edges.values()),'duplicateFaces':sum(v>1 for v in faces.values()),'components':components}
  triangles[name]=[(pos[idx[k]],pos[idx[k+1]],pos[idx[k+2]]) for k in range(0,len(idx),3)]
  total+=len(idx)//3
 return b,j,bounds(allxyz),roles,total,bad,triangles
def ray_hits(tris,x,y):
 hit=[]
 for a,b,c in tris:
  den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
  if abs(den)<1e-12:continue
  u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den
  v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den
  if min(u,v,1-u-v)>=-1e-9:hit.append(u*a[2]+v*b[2]+(1-u-v)*c[2])
 return sorted(set(round(z,4) for z in hit))


for lod,maxtris in [('near',2000),('mid',1200),('far',1000)]:
 f=next(root.glob('*-'+lod+'.glb'));b,j,box,roles,count,bad,triangles=parse(f)
 exp=[[-350,350],[-400,400],[0,850]]
 err=max(abs(v-w)for a,e in zip(box,exp)for v,w in zip(a,e))
 rail=roles['SUS430_rail_1p2mm_reference']['components'];feet=roles['SUS304_adjuster_reference']['components']
 sides={s:sorted([c for c in rail if (sum(c[0])/2<0)==(s<0)],key=lambda c:c[2][0]) for s in [-1,1]}
 rayrows=[]
 for s,cs in sides.items():
  for k,c in enumerate(cs):
   z=220+85*k;x=-270 if s<0 else 100
   hits=[ray_hits(triangles['SUS430_rail_1p2mm_reference'],x,y) for y in [-330,0,310]]
   good=all(any(abs(t-z)<.002 for t in h) and any(abs(t-(z-1.2))<.002 for t in h) for h in hits)
   rayrows.append(dict(side=s,level=k+1,componentBoundsMm=c,sourcePitchMm=85,sourcePitchExact=abs(c[2][0]-(z-1.2))<.002,raySupportProxyGood=good,rayX=x,rayYs=[-330,0,310]))
 pads=[c for c in feet if abs(c[2][0])<.001]
 centers=sorted([[(c[i][0]+c[i][1])/2 for i in [0,1]] for c in pads])
 footCenters=[[-298,-334],[-298,348],[298,-334],[298,348]]
 top=roles['SUS430_No4_top_reference']['components'];body=roles['SUS430_No4_body_reference']['components']
 topRays=[ray_hits(triangles['SUS430_No4_top_reference'],x,y) for x in [-250,0,250] for y in [-250,0,250]]
 allfaces=collections.Counter()
 for name,ts in triangles.items():
  for tri in ts:
   allfaces[tuple(sorted(tuple(round(v*1000) for v in p) for p in tri))]+=1
 checks={'sourceEnvelope1um':err<=.001,'triangleBudget':count<=maxtris,'nondegenerate':not bad,'positiveNormals':all(v['normalMinCosine']>.999 for v in roles.values()),'manifoldWeldPerMaterial':all(v['nonManifoldWeldEdges']==0 for v in roles.values()),'noExactDuplicateFacesWithinOrAcrossMaterials':all(v==1 for v in allfaces.values()),'fourIndependentMaterialRolesPlusBody':len(roles)==5,'sevenPairedContinuousAngleRails':len(rail)==14 and all(len(x)==7 for x in sides.values()),'exact85PitchAndInferredHorizontalLipRay':all(r['sourcePitchExact'] and r['raySupportProxyGood'] for r in rayrows),'explicitInferred720DepthAndUnscaled45x20RailSection':all(abs((c[0][1]-c[0][0])-45)<.001 and abs((c[1][1]-c[1][0])-720)<.001 and abs((c[2][1]-c[2][0])-20)<.001 for c in rail),'emptyRackCenterNoRailOrTray':not ray_hits(triangles['SUS430_rail_1p2mm_reference'],-85,0),'feetFourCentersExact':len(pads)==4 and centers==footCenters,'feet150mmAndBody660mm':max(c[2][1] for c in feet)==150 and min(c[2][0] for c in body)==150 and max(c[2][1] for c in body)==810,'topCap40mmAndSourceT1p2':len(top)==1 and top[0][2]==[810,850] and all(any(abs(z-848.8)<.002 for z in h) and any(abs(z-850)<.002 for z in h) for h in topRays)}
 result.append(dict(lod=lod,sha256=hashlib.sha256(b).hexdigest(),bytes=len(b),triangles=count,draws=5,boundsMm=box,maxErrorMm=err,checks=checks,roles=roles,footCentersMm=centers,railWitness=rayrows,topThicknessRayWitness=topRays,bad=bad,staticTrayHorizontalOverlapReferenceMm=34,staticTray600DepthAssumedRail720=True))
oldPath=pathlib.Path('/tmp/mbk4m-ref/raw-v2-receipt.json');assert hashlib.sha256(oldPath.read_bytes()).hexdigest()=='1178929cfa1ed05e01050faf61b8aed8f9f80672b36f161a4d6dd4010458e735';old=json.loads(oldPath.read_text());assert old['terminal']=='PASS_MBK4M_04184_RAW_REFERENCE_ONLY_NOT_ADOPTED'
for r,a in zip(result,old['rows']):
 assert r['lod']==a['lod']
 rolecounts=lambda v:{k:len(q['components']) for k,q in v['roles'].items()}
 rb=r['roles']['SUS430_rail_1p2mm_reference']['components'];ab=a['roles']['SUS430_rail_1p2mm_reference']['components']
 def shape(rows):return sorted([tuple(round(c[i][1]-c[i][0],3)for i in [0,2])for c in rows])
 r['checks']['distinct5MvsExactPrior4MRaw']=r['sha256']!=a['sha256'] and r['triangles']==a['triangles'] and rolecounts(r)==rolecounts(a) and shape(rb)==shape(ab) and abs((r['boundsMm'][1][1]-r['boundsMm'][1][0])-(a['boundsMm'][1][1]-a['boundsMm'][1][0])-100)<.001 and all(abs((q[1][1]-q[1][0])-620)<.001 for q in ab)
 r['distinct4MReferenceSHA']=a['sha256']
print(json.dumps({'terminal':'PASS_MBK5M_04186_RAW_REFERENCE_ONLY_NOT_ADOPTED' if all(all(r['checks'].values())for r in result) else 'HOLD_RAW_GATE','rows':result,'scope':'04186 distinct D800 source envelope/height partitions, W596/D682 foot pitch, T1.2 sheet/rail geometry, seven paired rails 85 pitch, empty rack. Absolute rail FL, foot diameter/orientation, opening/rail length and horizontal overlap inferred. No tray support/load, mounting, heat, assembly, visual or registry admission.'},indent=2))
sys.exit(0 if all(all(r['checks'].values())for r in result) else 1)
