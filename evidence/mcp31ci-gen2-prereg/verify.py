"""MCP31CI BK JP closed/off static body. Exact source geometry map and rays, no function."""
import sys,math,json,struct,hashlib,collections,itertools
from pathlib import Path
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE))
from geometry import ID,LODS,MATS,build,stats,sub,cross,dot,mat_for
assert hashlib.sha256((HERE/'geometry.py').read_bytes()).hexdigest()=='54367800969124fe2cfe791315cb3731809b993a05a33b06d5146a24c83b1202'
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
 ray('base_contact','recessed_gray_base',2,0,0,[0,15])
 ray('base_inset_depth','recessed_gray_base',1,0,5,[-67,67])
 ray('base_inset_width','recessed_gray_base',0,0,5,[-63,63])
 ray('cover_closed','closed_front_cover',1,0,50,[-70,-58])
 ray('body_back','lower_shell_back',1,0,50,[-57.8,70])
 ray('lever_left','lever_static_left',1,-50,94,[-70,-58])
 ray('mid_cover_right','cover_static_front_mid',1,0,94,[-70,-58])
 for x in (-25,0,40):
  ray('outlet_recess_'+str(x),'paper_outlet_backwall',1,x,103,[-61.5,70])
  ray('outlet_no_left_'+str(x),'paper_outlet_left_jamb',1,x,103,[])
  ray('outlet_no_right_'+str(x),'paper_outlet_right_jamb',1,x,103,[])
 ray('outlet_left_jamb','paper_outlet_left_jamb',1,-50,103,[-70,-61.7])
 ray('outlet_right_jamb','paper_outlet_right_jamb',1,55,103,[-70,-61.7])
 ray('off_panel_inset','off_panel_face',1,0,116,[-69.8,-69.15])
 ray('panel_back','header_panel_back',1,0,116,[-68.9,70])
 ray('top_cap','top_cap',2,0,0,[122,124.8])
 ray('top_inset','inset_top_panel',2,0,0,[124.9,125])
 for name,x in [('power_button',42),('feed_button',26)]:ray(name,name,1,x,116,[-70,-69.82])
 if lod!='far':
  for name,x in [('power_lens',-25),('network_lens',-12)]:ray(name,name,1,x,116,[-70,-69.82])
 else:assert 'power_lens'not in co and 'network_lens'not in co
 assert not any('bluetooth' in k or 'mechanism' in k for k in co)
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
 assert not d.get('textures')and not d.get('images')and not d.get('animations') and not any('uri' in b for b in d['buffers'])
 assert set(x['name']for x in d['materials'])==set(MATS) and len(d['materials'])==5
 e=[x['extras']for x in d['nodes'] if x.get('extras',{}).get('assetId')==ID];assert len(e)==1 and e[0]['lod']==lod and e[0]['componentOnly'] is True and all(e[0][k] is False for k in ('floorPlaceable','supportVerified','functionVerified','applicationIntegrated'))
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
  row=dict(lod=lod,triangles=st['triangles'],materials=sorted(MATS),bbox=st['bbox'],componentCount=st['componentCount'],referenceRayCount=len(rays),referenceRays=rays,frontEjectReference=True,closed=True,off=True,positiveAabbOverlap=0)
  if mode!='--static':
   p=Path(mode)/(ID+'-'+lod+'.glb');groups,nmin=raw(p,lod);co,mx=match_expected(lod,groups);rays=source_rays(lod,co)
   vs=[v for tt in co.values()for tr in tt for v in tr];lo=list(map(min,zip(*vs)));hi=list(map(max,zip(*vs)));assert all(abs(a-b)<=.001 for a,b in zip(lo+hi,[-66,-70,0,66,70,125]))
   meta=json.loads(p.with_suffix('.json').read_text());assert meta['glbSHA']==hashlib.sha256(p.read_bytes()).hexdigest() and meta['sourceSKU']=='MCP31CI BK JP' and meta['sourceWDH']==[132,140,125] and meta['sourcePriceTaxInclusiveReferenceYen']==52030 and meta['sourcePaperNominalWidthMm']==80 and meta['sourceOptionalPaperGuideWidthMm']==58 and all(meta[k] is True for k in ('closed','off','frontEject','componentOnly')) and all(meta[k] is False for k in ('bluetooth','floorPlaceable','supportVerified','functionVerified','applicationIntegrated')) and meta['actualPrice'] is None and meta['actualInstalledEnvelope'] is None
   row.update(actualGLBSHA=meta['glbSHA'],actualBytes=p.stat().st_size,actualTriangleCount=sum(len(x)for x in groups.values()),actualDraws=len(groups),rawOrientedTrianglesExactMapped=True,maxVertexErrorMm=mx,minimumNormalDot=nmin,actualRays=rays)
  records.append(row)
 return dict(terminal='PASS_STATIC_MCP31CI_CLOSED_OFF_RAYS_NOT_BLENDER'if mode=='--static'else'PASS_RAW_MCP31CI_CLOSED_OFF_REFERENCE_ONLY_NOT_VISUAL_OR_ADOPTED',source='Star Micronics mC-Print3 Gen2 MCP31CI BK JP W132 D140 H125; front eject; non Bluetooth; approximate source-visible exterior',records=records,scope='OFF closed exterior reference; no printing mechanism, ports, cable/cover movement, support, installation, runtime, estimate or visual acceptance.')
if __name__=='__main__':print(json.dumps(run(sys.argv[1]),indent=2))
