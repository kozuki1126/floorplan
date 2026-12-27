"""Square S145 independent exterior-reference verification. --static performs all plan rays.
Actual raw verification uses original source meshes only, no renderer.
"""
import sys,math,json,struct,hashlib,collections,itertools
from pathlib import Path
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE))
from geometry import ID,LODS,MATS,build,stats,sub,cross,dot,mat_for,rz
assert hashlib.sha256((HERE/'geometry.py').read_bytes()).hexdigest()=='75ae2dfe4a7d8544bb746e3e953fcecf2bca2b866f71d51ed7ddba654bfc805e'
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
def source_rays(lod,comps):
 R={};body=comps['upper_white_shell_blind_recesses'];lower=comps['lower_gray_footprint_ref'];border=comps['black_screen_border'];glass=comps['inactive_screen_glass'];receipt=comps['receipt_exit_visual_cue_only']
 # Independent geometric role rays. Exact source outer envelope, other positions authored.
 for x,y in ((0,0),(-20,0),(20,0),(0,-45),(0,45)):
  for k,ts,z in [('lower',lower,[0,7]),('body',body,[7,rz(y)]),('border',border,[rz(y),rz(y)+.45]),('screen',glass,[rz(y)+.45,rz(y)+.70])]:
   v=role_ray(ts,2,x,y);assert_hits(v,z);R[f'{k}_{x}_{y}']=v
 for x in (-20,0,20):
  v=role_ray(body,1,x,12);assert_hits(v,[-67.6,71.1]);R[f'card_blind_{x}']=v
  v=role_ray(body,1,x,15);assert_hits(v,[-71.1,71.1]);R[f'front_outside_slot_{x}']=v
 for x in (-33.5,33.5):
  v=role_ray(body,1,x,12);assert_hits(v,[-71.1,71.1]);R[f'card_side_solid_{x}']=v
 for x,y in ((0,65.2),(-20,65.2),(20,65.2)):
  v=role_ray(receipt,2,x,y);assert_hits(v,[rz(y),rz(y)+.25]);R[f'receipt_cue_{x}']=v
 if lod!='far':
  v=role_ray(body,0,48,11);assert_hits(v,[-41.6,43.2]);R['port_blind']=v
  v=role_ray(body,0,-49,11);assert_hits(v,[-42.0,43.2]);R['power_recess']=v
  v=role_ray(comps['power_button_closed_visual_ref'],0,-49,11);assert_hits(v,[-43.1,-42.15]);R['power_visual_button']=v
 else:
  for y in (48,-49):
   v=role_ray(body,0,y,11);assert_hits(v,[-43.2,43.2]);R[f'far_side_solid_{y}']=v
 # Prove separated layered surfaces in sloped-height coordinate, not overlapping AABB.
 for k,ts,lo,hi in [('border',border,0,.45),('glass',glass,.45,.70),('receipt',receipt,0,.25)]:
  q=[p[2]-rz(p[1])for tr in ts for p in tr];assert abs(min(q)-lo)<=.001 and abs(max(q)-hi)<=.001,(k,min(q),max(q))
 # Actual source-model active diagonal (aspect inferred from photo, not manufacturer ratio).
 gv=[p for tr in glass for p in tr];w=max(p[0]for p in gv)-min(p[0]for p in gv);dy=max(p[1]for p in gv)-min(p[1]for p in gv)
 d=math.hypot(w,dy*math.sqrt(1+((63.5-21.5)/142.2)**2));assert abs(d-139.7)<.001
 return R
def raw(path,lod):
 b=path.read_bytes();assert b[:4]==b'glTF' and struct.unpack_from('<II',b,4)==(2,len(b)) and len(b)<=1048576
 n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a;d=json.loads(b[20:20+n]);m,t=struct.unpack_from('<II',b,20+n);assert t==0x004e4942 and 28+n+m==len(b);data=b[28+n:]
 assert not d.get('textures')and not d.get('images')and not d.get('animations')
 assert set(x['name']for x in d['materials'])==set(MATS) and len(d['materials'])==5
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
  c=build(lod);st=stats(lod);expected={x['name']:x['triangles']for x in c};rs=source_rays(lod,expected)
  row=dict(lod=lod,triangles=st['triangles'],materials=sorted(MATS),bbox=st['bbox'],componentCount=st['componentCount'],referenceRayCount=len(rs),referenceRays=rs,staticLayerContactAndRecessSeparation=True)
  if mode!='--static':
   p=Path(mode)/(ID+'-'+lod+'.glb');groups,nmin=raw(p,lod);co,mx=match_expected(lod,groups);rays=source_rays(lod,co)
   v=[p for tt in co.values()for tr in tt for p in tr];lo=list(map(min,zip(*v)));hi=list(map(max,zip(*v)));assert all(abs(a-b)<=.001 for a,b in zip(lo+hi,[-43.2,-71.1,0,43.2,71.1,63.5]))
   meta=json.loads((p.with_suffix('.json')).read_text());assert meta['glbSHA']==hashlib.sha256(p.read_bytes()).hexdigest()and meta['sourceModelIdentifier']=='S145' and meta['offNoUI'] and meta['noMountWirePayment'] and meta['sourceWDH']==[86.4,142.2,63.5] and meta['sourceDisplayDiagonalMm']==139.7 and meta['actualMountedEnvelope'] is None and meta['actualPrice']is None and not meta['manufacturerSupportVerified']
   row.update(actualGLBSHA=meta['glbSHA'],actualBytes=p.stat().st_size,actualTriangleCount=sum(len(x)for x in groups.values()),actualDraws=len(groups),rawOrientedTrianglesExactMapped=True,maxVertexErrorMm=mx,minimumNormalDot=nmin,actualRays=rays)
  records.append(row)
 return dict(terminal='PASS_STATIC_SQUARE_S145_GEOMETRY_RAYS_ONLY_NOT_BLENDER'if mode=='--static'else'PASS_RAW_SQUARE_S145_OFF_EXTERIOR_REFERENCE_ONLY_NOT_VISUAL_OR_ADOPTED',sourceDrawing='Square Terminal Japan current generation1 v2 S145 official nominal + photo-derived silhouette',records=records,scope='No electronics, card path, receipt mechanism, support, mount, payment, price, visual or installation certification')
if __name__=='__main__':print(json.dumps(run(sys.argv[1]),indent=2))
