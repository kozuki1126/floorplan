"""KZ W626 standalone one bay. Source and actual component oriented-triangle and ray audit."""
import sys,math,json,struct,hashlib,collections,itertools
from pathlib import Path
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE))
from geometry import ID,LODS,MATS,build,stats,sub,cross,dot,mat_for
assert hashlib.sha256((HERE/'geometry.py').read_bytes()).hexdigest()=='b37eb170fa31b60af0357ee9426f39c669cdb7036a63a234ca4dacb24cef98ad'
def cyclic(ids):return min(tuple(ids[i:]+ids[:i])for i in range(3))
def role_ray(ts,axis,u,v):
 ij=[i for i in range(3)if i!=axis];out=[]
 for a,b,c in ts:
  p=(b[ij[0]]-a[ij[0]],b[ij[1]]-a[ij[1]]);q=(c[ij[0]]-a[ij[0]],c[ij[1]]-a[ij[1]]);d=p[0]*q[1]-p[1]*q[0]
  if abs(d)<1e-9:continue
  x=u-a[ij[0]];y=v-a[ij[1]];s=(x*q[1]-y*q[0])/d;t=(p[0]*y-p[1]*x)/d
  if s>=-1e-7 and t>=-1e-7 and s+t<=1+1e-7:out.append(a[axis]+s*(b[axis]-a[axis])+t*(c[axis]-a[axis]))
 # Same face two triangles, strict distinct ray crossings in mm.
 out.sort();r=[]
 for x in out:
  if not r or abs(x-r[-1])>.001:r.append(x)
 return r
def assert_hits(a,b,tol=.001):
 assert len(a)==len(b) and all(abs(x-y)<=tol for x,y in zip(a,b)),(a,b)
def source_rays(lod,co):
 R={}
 def ray(k,role,axis,u,v,expect):
  z=role_ray(co[role],axis,u,v);assert_hits(z,expect);R[k]=z
 # Actual uninterrupted solid panel, no perforation/net.
 for x in (-200,0,200):
  for z in (200,600,1100):ray(f'board_solid_{x}_{z}','solid_resin_board',1,x,z,[-4,4])
 # Exactly two source-standard D400 deck slabs with top FL110, no additional shelf.
 for face,y0,y1 in [('F',-438,-38),('R',38,438)]:
  for x in (-200,0,200):
   for y in (y0+10,(y0+y1)/2,y1-10):ray(f'deck_{face}_{x}_{y}','stage_'+face,2,x,y,[92,110])
  ray('deck_no_central_'+face,'stage_'+face,2,0,0,[])
 for side,x in [('L',-300),('R',300)]:
  ray('post_width_'+side,'post_'+side,0,0,500,[x-13,x+13])
  ray('post_depth_'+side,'post_'+side,1,x,500,[-40,40])
  ray('cap_'+side,'cap_'+side,2,x,0,[1195,1200])
  for face,y in [('F',-414),('R',414)]:ray('foot_'+side+face,'adjuster_'+side+face,2,x,y,[0,10])
 # All near/mid opaque markers: exact source-family nominal pitch but NOT holes.
 pitch=LODS[lod][1];marks=[k for k in co if k.startswith('slot_visual_')]
 assert len(marks)=={'near':336,'mid':168,'far':0}[lod]
 if pitch:
  for side,x in [('L',-300),('R',300)]:
   for face,lo,hi in [('F',-40.22,-40.10),('R',40.10,40.22)]:
    for row,xx in [('a',x-6),('b',x+6)]:
     for z in range(144,1170,pitch):
      key=f'slot_visual_{side}{face}{row}_{z}';ray(key,key,1,xx,z+8,[lo,hi])
 # Explicit raw role bounds and positive AABB intersection checks across all parts.
 boxes={k:[list(map(min,zip(*[p for t in tt for p in t]))),list(map(max,zip(*[p for t in tt for p in t])))]for k,tt in co.items()}
 values=list(boxes.items())
 for i,(an,a)in enumerate(values):
  for bn,b in values[:i]:
   ov=[min(a[1][k],b[1][k])-max(a[0][k],b[0][k])for k in range(3)]
   assert min(ov)<=.001,(an,bn,ov)
 return R
def raw(path,lod):
 b=path.read_bytes();assert b[:4]==b'glTF' and struct.unpack_from('<II',b,4)==(2,len(b)) and len(b)<=1048576
 n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a;d=json.loads(b[20:20+n]);m,t=struct.unpack_from('<II',b,20+n);assert t==0x004e4942 and 28+n+m==len(b);data=b[28+n:]
 assert not d.get('textures')and not d.get('images')and not d.get('animations')
 assert set(x['name']for x in d['materials'])==set(MATS) and len(d['materials'])==4
 assert any(x.get('extras',{}).get('assetId')==ID and x.get('extras',{}).get('lod')==lod for x in d['nodes'])
 def acc(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];assert not a.get('sparse')
  fm='<'+{5126:'f',5123:'H',5125:'I',5121:'B'}[a['componentType']]*{'SCALAR':1,'VEC3':3}[a['type']];sz=struct.calcsize(fm);stride=v.get('byteStride',sz);o=v.get('byteOffset',0)+a.get('byteOffset',0)
  return [struct.unpack_from(fm,data,o+k*stride)for k in range(a['count'])]
 groups={};nnmin=1.
 for node in d['nodes']:
  assert node.get('translation',[0,0,0])==[0,0,0]and node.get('rotation',[0,0,0,1])==[0,0,0,1]and node.get('scale',[1,1,1])==[1,1,1] and 'matrix'not in node
  if 'mesh'not in node:continue
  for p in d['meshes'][node['mesh']]['primitives']:
   assert p.get('mode',4)==4 and set(p['attributes'])=={'POSITION','NORMAL'} and 'indices'in p
   mat=d['materials'][p['material']];name=mat['name'];assert name not in groups
   color,metal,rough=MATS[name];pbr=mat['pbrMetallicRoughness'];assert all(abs(x-y)<1e-5 for x,y in zip(pbr['baseColorFactor'],color)) and abs(pbr.get('metallicFactor',1)-metal)<1e-5 and abs(pbr.get('roughnessFactor',1)-rough)<1e-5 and not any(mat.get('emissiveFactor',[0,0,0]))
   assert mat.get('alphaMode','OPAQUE')=='OPAQUE'
   v=[(x*1000,-z*1000,y*1000)for x,y,z in acc(p['attributes']['POSITION'])];nn=[(x,-z,y)for x,y,z in acc(p['attributes']['NORMAL'])];ix=[x[0]for x in acc(p['indices'])];assert len(ix)%3==0 and len(v)==len(nn) and max(ix)<len(v)
   tt=[]
   for i in range(0,len(ix),3):
    ids=ix[i:i+3];a,b,c=[v[k]for k in ids];q=cross(sub(b,a),sub(c,a));ln=math.sqrt(dot(q,q));assert ln>1e-9
    for k in ids:
     val=dot(q,nn[k])/(ln*math.sqrt(dot(nn[k],nn[k])));assert val>=.999,(name,val);nnmin=min(nnmin,val)
    tt.append((a,b,c))
   groups[name]=tt
 assert set(groups)==set(MATS)
 return groups,nnmin
def match_expected(lod,groups):
 plan=build(lod);out=collections.defaultdict(list);mx=0.
 for mat,tt in groups.items():
  expected=[(c['name'],tr)for c in plan if True for tr in c['triangles'] if mat_for(c,tr)==mat]
  pts=sorted({p for _,tr in expected for p in tr});lookup={p:i for i,p in enumerate(pts)};buckets=collections.defaultdict(list)
  for i,p in enumerate(pts):buckets[tuple(math.floor(x*100)for x in p)].append(i)
  bykey={}
  for name,tr in expected:
   key=cyclic([lookup[x]for x in tr]);assert key not in bykey,(name,key);bykey[key]=name
  for tr in tt:
   ids=[]
   for p in tr:
    cell=tuple(math.floor(x*100)for x in p);cand=[i for shift in itertools.product((-1,0,1),repeat=3)for i in buckets[tuple(a+b for a,b in zip(cell,shift))] if math.dist(p,pts[i])<=.001]
    assert len(cand)==1,(mat,p,cand);ids.append(cand[0]);mx=max(mx,math.dist(p,pts[cand[0]]))
   key=cyclic(ids);assert key in bykey,(mat,key);out[bykey.pop(key)].append(tr)
  assert not bykey,mat
 assert set(out)=={x['name']for x in plan}
 # Independently weld actual component to mapped vertices, opposite directed
 # edge winding and positive volume with local reference to avoid cancellation.
 for name,tt in out.items():
  E=collections.Counter();W=collections.Counter()
  # Raw float coordinates for shared vertices are identical at GLB precision.
  vs=[p for tr in tt for p in tr];ref=tuple(math.fsum(p[i]for p in vs)/len(vs)for i in range(3))
  vol=math.fsum(dot(sub(a,ref),cross(sub(b,ref),sub(c,ref)))for a,b,c in tt)/6;assert vol>0
  for a,b,c in tt:
   for p,q in ((a,b),(b,c),(c,a)):
    key=tuple(sorted((p,q)));E[key]+=1;W[key]+=1 if p<q else -1
  assert all(n==2 and W[k]==0 for k,n in E.items()),name
 return dict(out),mx
def run(mode):
 records=[]
 for lod in LODS:
  plan=build(lod);st=stats(lod);expected={x['name']:x['triangles']for x in plan};rays=source_rays(lod,expected)
  row=dict(lod=lod,triangles=st['triangles'],materials=sorted(MATS),bbox=st['bbox'],componentCount=st['components'],referenceRayCount=len(rays),referenceRays=rays,stageCount=2,slotMarkers=st['slitMarkers'],positiveAabbOverlap=0)
  if mode!='--static':
   p=Path(mode)/(ID+'-'+lod+'.glb');groups,nmin=raw(p,lod);co,mx=match_expected(lod,groups);rays=source_rays(lod,co)
   vs=[v for tt in co.values()for tr in tt for v in tr];lo=list(map(min,zip(*vs)));hi=list(map(max,zip(*vs)));assert all(abs(a-b)<=.001 for a,b in zip(lo+hi,[-313,-438,0,313,438,1200]))
   meta=json.loads(p.with_suffix('.json').read_text());assert meta['glbSHA']==hashlib.sha256(p.read_bytes()).hexdigest() and meta['sourceSKU']=='61-535-27-1'and meta['standalone'] and meta['noOptionalShelfLinkEndcap'] and meta['sourceWDH']==[626,876,1200]and meta['sourceSlitCentreMm']==588 and meta['sourceDeckDepthMm']==400 and meta['sourceDeckFLMm']==110 and meta['actualPrice']is None and meta['actualInstalledEnvelope']is None and not meta['manufacturerSupportVerified']
   row.update(actualGLBSHA=meta['glbSHA'],actualBytes=p.stat().st_size,actualTriangleCount=sum(len(x)for x in groups.values()),actualDraws=len(groups),rawOrientedTrianglesExactMapped=True,maxVertexErrorMm=mx,minimumNormalDot=nmin,actualRays=rays)
  records.append(row)
 return dict(terminal='PASS_STATIC_KZ626_BOARD_GEOMETRY_RAYS_ONLY_NOT_BLENDER'if mode=='--static'else'PASS_RAW_KZ626_STANDALONE_BOARD_REFERENCE_ONLY_NOT_VISUAL_OR_ADOPTED',source='Store Express 61-535-27-1 official W626 D876 H1200, 2 D400 decks FL110; family 26x80 post, inner slit centres588',records=records,scope='Standalone one-bay empty board reference, no actual perforation/optional shelf/connection/endcap/load/support/installation or budget/visual approval.')
if __name__=='__main__':print(json.dumps(run(sys.argv[1]),indent=2))
