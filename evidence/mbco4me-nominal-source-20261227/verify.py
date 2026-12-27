"""Independent raw GLB audit of serialized geometry, not a visual/operation approval.
No Blender, renderer, source photos or app registration. Use only after raw build.
"""
import json,struct,math,sys,hashlib
from pathlib import Path
ASSET='maruzen-mbco-4me-standard-nominal-reference-UNADOPTED'
CAP={'near':12000,'mid':3000,'far':500}
MATS={'Exterior_stainless_proxy','Interior_stainless_proxy','Ruby_panel_proxy','Dark_static_hardware','Door_glass_proxy'}
def read(p):
 b=p.read_bytes();assert len(b)<=1048576 and b[:4]==b'glTF'
 ver,n=struct.unpack_from('<II',b,4);assert ver==2 and n==len(b)
 k,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a
 d=json.loads(b[20:20+k]);off=20+k;k2,t2=struct.unpack_from('<II',b,off);assert t2==0x004e4942
 raw=b[off+8:off+8+k2]
 assert not d.get('images') and not d.get('textures') and not d.get('animations') and not d.get('skins')
 assert all('uri'not in z for z in d['buffers'])
 def accessor(j):
  a=d['accessors'][j];v=d['bufferViews'][a['bufferView']]
  code={5126:'f',5125:'I',5123:'H',5121:'B'}[a['componentType']]
  n={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]
  f='<'+code*n;m=struct.calcsize(f);s=v.get('byteStride',m);o=v.get('byteOffset',0)+a.get('byteOffset',0)
  assert not a.get('sparse')
  return [struct.unpack_from(f,raw,o+i*s)for i in range(a['count'])]
 # Strict source exporter identity, all baked coordinates; no surprise scene graph transforms.
 # GLTF Y-up axes [X, Z, -Y] mapping from Blender millimetres.
 geom={};roles={};tri=0
 for nd in d['nodes']:
  assert 'mesh' in nd and not nd.get('children')
  assert nd.get('translation',[0,0,0])==[0,0,0]
  assert nd.get('rotation',[0,0,0,1])==[0,0,0,1]
  assert nd.get('scale',[1,1,1])==[1,1,1] and 'matrix'not in nd
  assert nd.get('extras',{}).get('assetId')==ASSET
  rs=json.loads(nd['extras']['sourceRoles_JSON'])
  for pr in d['meshes'][nd['mesh']]['primitives']:
   assert pr.get('mode',4)==4
   name=d['materials'][pr['material']]['name'];assert name not in geom and name in MATS
   v=[(x*1000,-z*1000,y*1000)for x,y,z in accessor(pr['attributes']['POSITION'])]
   ix=[q[0]for q in accessor(pr['indices'])];assert len(ix)%3==0 and max(ix)<len(v)
   assert all(math.isfinite(q)for w in v for q in w)
   geom[name]=(v,ix);roles[name]=rs;tri+=len(ix)//3
 assert set(geom)==MATS and len(d['materials'])==5
 flat=[r for r in roles.values()for r in r];assert len(set(flat))==len(flat)
 mat=next(m for m in d['materials']if m['name']=='Door_glass_proxy')
 assert .75<=mat['extensions']['KHR_materials_transmission']['transmissionFactor']<=1
 return b,d,geom,roles,tri
def ray(geom,mat,x,z):
 # front axis -Y -> +Y; independent barycentric intersection with triangles in XZ.
 v,ix=geom[mat];hits=[]
 for i in range(0,len(ix),3):
  a,b,c=[v[j]for j in ix[i:i+3]];px=b[0]-a[0];pz=b[2]-a[2];qx=c[0]-a[0];qz=c[2]-a[2]
  det=px*qz-pz*qx
  if abs(det)<1e-6:continue
  u=((x-a[0])*qz-(z-a[2])*qx)/det;w=(px*(z-a[2])-pz*(x-a[0]))/det
  if u>=-1e-7 and w>=-1e-7 and u+w<=1+1e-7:hits.append(a[1]+u*(b[1]-a[1])+w*(c[1]-a[1]))
 return sorted(set(round(y,3)for y in hits))
def span(geom,mat=None):
 v=[q for vs,ix in (geom.values()if mat is None else [geom[mat]])for q in vs]
 return [[min(w[i]for w in v),max(w[i]for w in v)]for i in range(3)]
def same(a,b,tol=.05):return all(abs(x-y)<=tol for x,y in zip(a,b)) and len(a)==len(b)
out=[]
for lod,cap in CAP.items():
 p=Path(sys.argv[1])/(ASSET+'-'+lod+'.glb');b,d,g,r,tri=read(p)
 assert tri<=cap
 # Raw projected preview bounds, NOT source certified occupied dimensions.
 box=span(g);assert all(same(a,z)for a,z in zip(box,[[-350,350.4],[-388,350],[0,635]])),(lod,box)
 # Nominal geometry subset independently verifies source width/depth/base/height anchors.
 e=span(g,'Exterior_stainless_proxy')
 assert same(e[0],[-350,350]) and e[1][0]<=-349.95 and e[1][1]>=349.95
 # Front double closed glazing: two planes of each pane; nonopaque material.
 assert same(ray(g,'Door_glass_proxy',-110.7,303.4),[-347,-344,-329,-326]),lod
 assert same(ray(g,'Ruby_panel_proxy',220.5,502.1),[-350,-320]),lod
 assert same(ray(g,'Exterior_stainless_proxy',-330.2,303.4)[:2],[-350,-320]),lod
 # Distinct black handle front x167 represents static customer-facing lever.
 h=ray(g,'Dark_static_hardware',166.8,272.2);assert h and abs(h[0]+388)<.05,lod
 # Four distinct empty rails on each chamber side visible behind then back liner; no tray.
 rr=[]
 for z in (153.1,239.1,325.1,411.1):
  for x in(-292.2,142.2):
   hs=ray(g,'Interior_stainless_proxy',x,z);assert hs and abs(hs[0]+309)<.05,(lod,x,z,hs)
   rr.append([x,z,hs])
 assert sum(q.startswith('empty_rail_')for q in r['Interior_stainless_proxy'])==8
 assert all(not any(w in q.lower()for w in ('food','motor','powercord','moving','tray_panel','brandlogo'))for rs in r.values()for q in rs)
 out.append(dict(lod=lod,triangles=tri,materials=5,projectedPreviewBoundsMm=box,rawRailRays=rr,dualGlassRay=ray(g,'Door_glass_proxy',-110.7,303.4),handleFrontRay=h,sha256=hashlib.sha256(b).hexdigest(),bytes=len(b),roleNames=r,scope='nominal provisional; exact occupied geometry/visual/operation HOLD'))
print(json.dumps(dict(terminal='PASS_NOMINAL_REFERENCE_RAW_ONLY_NOT_ADOPTED',records=out),indent=2))
