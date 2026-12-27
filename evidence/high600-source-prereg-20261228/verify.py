"""High600 independent raw geometry/UV/sRGB verification. --static no Blender."""
import sys,math,json,struct,hashlib,collections,itertools,io
from pathlib import Path
from PIL import Image
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE))
from geometry import ID,LODS,MATS,FAR_WOOD_SRGB,build,stats,sub,cross,dot,uv_for
from texture import atlas
assert hashlib.sha256((HERE/'geometry.py').read_bytes()).hexdigest()=='b11f2d650c65de5f2083128ee0a2a952df60c67385feca6f54776293d4ab52ce'
assert hashlib.sha256((HERE/'texture.py').read_bytes()).hexdigest()=='316df6669a13e1794fdb27c4658b1d54ef56b0a3db4890a0d612fe499eff82ae'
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
 R={}
 allT=[t for ts in comps.values()for t in ts]
 for x in (-250,0,250):
  for z in (100,300,500,700,950):
   h=role_ray(allT,1,x,z);assert_hits(h,[268,286]);R[f'open_staff_customer_panel_{x}_{z}']=h
 for y in (-250,0,250):
  for x in (-250,0,250):
   h=role_ray(allT,2,x,y);assert_hits(h,[994,1012]);R[f'empty_to_top_{x}_{y}']=h
 for y in (-250,0,250):
  for z in (100,500,950):
   h=role_ray(allT,0,y,z);assert_hits(h,[-300,-282,282,300]);R[f'inner_width_{y}_{z}']=h
 for y,v in [(-200,[-300,-282,282,300]),(0,[]),(200,[-300,-282,282,300])]:
  h=role_ray(allT,0,y,10);assert_hits(h,v);R[f'lower_side_relief_{y}']=h
 for i,(x,y)in enumerate((x,y)for x in (-291,291)for y in (-260,260)):
  h=role_ray(comps[f'adjuster_{i}_ref'],2,x,y);assert_hits(h,[0,5]);R[f'foot_{i}']=h
 return R
def raw(path,lod):
 b=path.read_bytes();assert b[:4]==b'glTF' and struct.unpack_from('<II',b,4)==(2,len(b)) and len(b)<=1048576
 n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a;d=json.loads(b[20:20+n]);m,t=struct.unpack_from('<II',b,20+n);assert t==0x004e4942 and 28+n+m==len(b);data=b[28+n:]
 assert not d.get('animations')and set(x['name']for x in d['materials'])==set(MATS)and len(d['materials'])==2
 assert any(x.get('extras',{}).get('assetId')==ID and x.get('extras',{}).get('lod')==lod for x in d['nodes'])
 def acc(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];assert not a.get('sparse')
  fm='<'+{5126:'f',5123:'H',5125:'I',5121:'B'}[a['componentType']]*{'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']];sz=struct.calcsize(fm);stride=v.get('byteStride',sz);o=v.get('byteOffset',0)+a.get('byteOffset',0)
  return [struct.unpack_from(fm,data,o+k*stride)for k in range(a['count'])]
 def srgb(x):
  v=x/255;return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
 groups={};uvgroups={};nnmin=1.;texreceipt=None
 for node in d['nodes']:
  assert node.get('translation',[0,0,0])==[0,0,0]and node.get('rotation',[0,0,0,1])==[0,0,0,1]and node.get('scale',[1,1,1])==[1,1,1]and 'matrix'not in node
  if 'mesh'not in node:continue
  for p in d['meshes'][node['mesh']]['primitives']:
   mat=d['materials'][p['material']];name=mat['name'];assert name not in groups
   hasUV=name=='rustic_laminate'and lod!='far';expectedAttrs={'POSITION','NORMAL','TEXCOORD_0'}if hasUV else{'POSITION','NORMAL'}
   assert p.get('mode',4)==4 and set(p['attributes'])==expectedAttrs and 'indices'in p
   color,metal,rough=MATS[name]
   if name=='rustic_laminate'and lod=='far':color=(*[srgb(v)for v in FAR_WOOD_SRGB],1.)
   pbr=mat['pbrMetallicRoughness'];assert all(abs(x-y)<1e-5 for x,y in zip(pbr.get('baseColorFactor',[1,1,1,1]),color)) and abs(pbr.get('metallicFactor',1)-metal)<1e-5 and abs(pbr.get('roughnessFactor',1)-rough)<1e-5 and not any(mat.get('emissiveFactor',[0,0,0]))and mat.get('alphaMode','OPAQUE')=='OPAQUE'
   assert not(pbr.get('metallicRoughnessTexture')or mat.get('normalTexture')or mat.get('emissiveTexture')or mat.get('occlusionTexture'))
   if hasUV:
    assert len(d['textures'])==len(d['images'])==1
    ref=pbr['baseColorTexture'];assert ref.get('texCoord',0)==0 and not ref.get('extensions')
    tx=d['textures'][ref['index']];i=d['images'][tx['source']];assert i.get('mimeType')=='image/png' and 'uri' not in i
    bv=d['bufferViews'][i['bufferView']];o=bv.get('byteOffset',0);png=data[o:o+bv['byteLength']]
    im=Image.open(io.BytesIO(png));ex=Image.open(io.BytesIO(atlas(lod)));assert im.size==ex.size and im.convert('RGB').tobytes()==ex.convert('RGB').tobytes()
    if 'A'in im.getbands():assert im.getchannel('A').getextrema()==(255,255)
    texreceipt={'embeddedBytes':len(png),'embeddedSHA':hashlib.sha256(png).hexdigest(),'sourcePNG_SHA':hashlib.sha256(atlas(lod)).hexdigest(),'decodedRGBExact':True,'size':im.size}
   else:assert not pbr.get('baseColorTexture')
   v=[(x*1000,-z*1000,y*1000)for x,y,z in acc(p['attributes']['POSITION'])];nn=[(x,-z,y)for x,y,z in acc(p['attributes']['NORMAL'])];ix=[x[0]for x in acc(p['indices'])];assert len(ix)%3==0 and len(v)==len(nn) and max(ix)<len(v)
   uvs=acc(p['attributes']['TEXCOORD_0'])if hasUV else None
   if hasUV:assert len(uvs)==len(v)
   tt=[];ut=[]
   for i in range(0,len(ix),3):
    ids=ix[i:i+3];a,b,c=[v[k]for k in ids];q=cross(sub(b,a),sub(c,a));ln=math.sqrt(dot(q,q));assert ln>1e-9
    for k in ids:
     val=dot(q,nn[k])/(ln*math.sqrt(dot(nn[k],nn[k])));assert val>=.999,(name,val);nnmin=min(nnmin,val)
    tt.append((a,b,c));ut.append([uvs[k]for k in ids]if hasUV else None)
   groups[name]=tt;uvgroups[name]=ut
 assert set(groups)==set(MATS)
 if lod=='far':assert not d.get('textures')and not d.get('images')and texreceipt is None
 else:assert texreceipt is not None
 return groups,uvgroups,nnmin,texreceipt
def match_expected(lod,groups,uvgroups):
 plan=build(lod);out=collections.defaultdict(list);mx=0.
 for mat,tt in groups.items():
  expected=[(c['name'],tr)for c in plan if c['material']==mat for tr in c['triangles']]
  pts=sorted({p for _,tr in expected for p in tr});lookup={p:i for i,p in enumerate(pts)};buckets=collections.defaultdict(list)
  for i,p in enumerate(pts):buckets[tuple(math.floor(x*100)for x in p)].append(i)
  bykey={}
  for name,tr in expected:
   key=cyclic([lookup[x]for x in tr]);assert key not in bykey,(name,key);bykey[key]=(name,tr)
  for tr,uv in zip(tt,uvgroups[mat]):
   ids=[]
   for p in tr:
    cell=tuple(math.floor(x*100)for x in p);cand=[i for shift in itertools.product((-1,0,1),repeat=3)for i in buckets[tuple(a+b for a,b in zip(cell,shift))] if math.dist(p,pts[i])<=.001]
    assert len(cand)==1,(mat,p,cand);ids.append(cand[0]);mx=max(mx,math.dist(p,pts[cand[0]]))
   key=cyclic(ids);assert key in bykey,(mat,key);name,ex=bykey.pop(key);out[name].append(tr)
   if uv is not None:
    for j,i in enumerate(ids):
     eu,ev=uv_for(name,ex,pts[i]);assert abs(uv[j][0]-eu)<1e-6 and abs(uv[j][1]-(1-ev))<1e-6,(name,uv[j],(eu,1-ev))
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
  row=dict(lod=lod,triangles=st['triangles'],bbox=st['bbox'],componentCount=st['componentCount'],referenceRayCount=len(rs),referenceRays=rs,staticNoPositiveComponentBoxOverlap=True)
  if mode!='--static':
   p=Path(mode)/(ID+'-'+lod+'.glb');groups,uvs,nmin,tex=raw(p,lod);co,mx=match_expected(lod,groups,uvs);rays=source_rays(lod,co)
   v=[p for tt in co.values()for tr in tt for p in tr];lo=list(map(min,zip(*v)));hi=list(map(max,zip(*v)));assert all(abs(a-b)<=.001 for a,b in zip(lo+hi,[-300,-300,0,300,300,1012]))
   meta=json.loads((p.with_suffix('.json')).read_text());assert meta['glbSHA']==hashlib.sha256(p.read_bytes()).hexdigest()and meta['emptyStraightModule'] and meta['sourceNominalMm']==[600,600,1012]and meta['sourceInsideMm']==[564,568,993]and meta['actualShelfCount']==0 and meta['actualInstalledEnvelope'] is None and meta['actualPrice']is None and not meta['manufacturerSupportVerified']
   row.update(actualGLBSHA=meta['glbSHA'],actualBytes=p.stat().st_size,actualTriangleCount=sum(len(x)for x in groups.values()),actualDraws=len(groups),rawOrientedTrianglesExactMapped=True,maxVertexErrorMm=mx,minimumNormalDot=nmin,actualRays=rays,rawUVExactMapped=(lod!='far'),texture=tex)
  records.append(row)
 return dict(terminal='PASS_STATIC_HIGH600_GEOMETRY_RAYS_ONLY_NOT_BLENDER'if mode=='--static'else'PASS_RAW_HIGH600_EMPTY_REFERENCE_ONLY_NOT_VISUAL_OR_ADOPTED',source='61-828-82-4 rustic 2026.12 product / assembly 250509',records=records,scope='No actual load, support, connection, operation, price, installation, finish certification or app placement')
if __name__=='__main__':print(json.dumps(run(sys.argv[1]),indent=2))
