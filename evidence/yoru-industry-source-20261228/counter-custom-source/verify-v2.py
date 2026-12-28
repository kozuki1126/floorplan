"""Independent GLB parse/geometry/UV/material/ray QA, no Blender. Source static or actual."""
import sys,math,json,struct,hashlib,collections,io
from pathlib import Path
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE))
from geometry import ID,LODS,MATS,FAR,build,triangles,preflight,sub,cross,dot,srgb,uv
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(HERE/'geometry.py')=='fba8e1e4faeab418ffdbfce5b417758006090ab712d4d10eeaad95708273ea6c'
PINS={'near':'b32acb233c12f585db537449ab46044c2ffea66ab48098dcc1f8b098d6bfee80','mid':'757a6d6989c9931b475fbe74294c7207db501a4ddea09bf8a6301e9e0b7e9ca7'}
BAY_CENTERS=[-1300,-660,-20,620,1260]
FIN_CENTERS=[-1620,-980,-340,300,940,1620]
def axis_hits(ts,axis,u,v):
 ij=[k for k in range(3)if k!=axis];out=[]
 for a,b,c in ts:
  p=(b[ij[0]]-a[ij[0]],b[ij[1]]-a[ij[1]]);q=(c[ij[0]]-a[ij[0]],c[ij[1]]-a[ij[1]])
  d=p[0]*q[1]-p[1]*q[0]
  if abs(d)<1e-12:continue
  x=u-a[ij[0]];y=v-a[ij[1]];s=(x*q[1]-y*q[0])/d;t=(p[0]*y-p[1]*x)/d
  if s>=-1e-8 and t>=-1e-8 and s+t<=1+1e-8:out.append(a[axis]+s*(b[axis]-a[axis])+t*(c[axis]-a[axis]))
 r=[]
 for h in sorted(out):
  if not r or abs(h-r[-1])>.01:r.append(h)
 return r
def rays(groups,roles=None):
 # Independent fixed source-space coordinates; no source build-generated rays.
 allT=[t for ts in groups.values()for t in ts];result={}
 def check(k,ts,ax,u,v,expect):
  h=axis_hits(ts,ax,u,v);assert len(h)==len(expect)and all(abs(a-b)<=.01 for a,b in zip(h,expect)),(k,h,expect);result[k]=h
 for i,x in enumerate(BAY_CENTERS):
  for z in (100,500,800):
   check('bay%d_front_%d'%(i,z),allT,1,x,z,[-300,-50])
  for y in (0,150,275):
   check('bay%d_top_void_%d'%(i,y),allT,2,x,y,[872,900])
  check('bay%d_rear_floor'%i,allT,2,x,-150,[0,872,900])
 for i,x in enumerate(FIN_CENTERS):
  for z in (100,500,800):
   check('fin%d_front_%d'%(i,z),allT,1,x,z,[-300,-50,300])
  check('fin%d_floor'%i,allT,2,x,150,[0,872,900])
 check('authored_splice_top',groups['top_splice_reference'],2,0.,0.,[900])
 for x in (-.5,.5):
  check('splice_outside_%s'%x,groups['top_splice_reference'],2,x,0.,[])
 return result
def pkey(p):return tuple(round(x,2)for x in p)
def ckey(a):return min(tuple(a[i:]+a[:i])for i in range(3))
def static(lod):
 G=collections.defaultdict(list)
 for role,v,f in build(lod):
  for mat,tr in triangles(v,f):G[mat].append(tr)
 return dict(preflight(lod),rayCount=len(rays(G)),rays=rays(G))
def actual(path,lod):
 from PIL import Image
 b=path.read_bytes();blobBytes=len(b);assert b[:4]==b'glTF' and struct.unpack_from('<II',b,4)==(2,len(b)) and len(b)<=1048576
 n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a;d=json.loads(b[20:20+n]);m,t=struct.unpack_from('<II',b,20+n);assert t==0x004e4942 and 28+n+m==len(b);data=b[28+n:]
 assert not d.get('animations')and not d.get('skins')and not d.get('cameras')and not d.get('extensionsUsed')
 assert len(d['buffers'])==1 and 'uri' not in d['buffers'][0]
 assert len(d['materials'])==3 and set(x['name']for x in d['materials'])==set(MATS)
 assert len(d['meshes'])==3 and len(d['nodes'])==4
 roots=[x for x in d['nodes'] if x.get('extras',{}).get('assetId')==ID];assert len(roots)==1
 e=roots[0]['extras'];assert e['lod']==lod and e['nominalMm']==[3300,600,900] and e['topThicknessMm']==28 and e['planningGapRetained'] and not e['productionRegistered'] and len(roots[0]['children'])==3
 def acc(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];assert not a.get('sparse') and v['buffer']==0
  fm='<'+{5126:'f',5123:'H',5125:'I',5121:'B'}[a['componentType']]*{'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
  sz=struct.calcsize(fm);stride=v.get('byteStride',sz);o=v.get('byteOffset',0)+a.get('byteOffset',0)
  assert o+(a['count']-1)*stride+sz<=v.get('byteOffset',0)+v['byteLength']
  return [struct.unpack_from(fm,data,o+k*stride)for k in range(a['count'])]
 expected=collections.defaultdict(dict)
 for role,v,f in build(lod):
  for mat,tr in triangles(v,f):
   ky=ckey([pkey(p)for p in tr]);assert ky not in expected[mat]
   expected[mat][ky]=(role,tr)
 groups={};byrole=collections.defaultdict(list);coord=0.;normal=1.;uvmax=0.;tex={}
 for node in d['nodes']:
  assert node.get('translation',[0,0,0])==[0,0,0]and node.get('rotation',[0,0,0,1])==[0,0,0,1]and node.get('scale',[1,1,1])==[1,1,1]and 'matrix'not in node
  if 'mesh'not in node:continue
  pp=d['meshes'][node['mesh']]['primitives'];assert len(pp)==1
  p=pp[0];mat=d['materials'][p['material']];name=mat['name'];assert name not in groups
  hasUV=name in FAR and lod!='far';assert p.get('mode',4)==4 and set(p['attributes'])==({'POSITION','NORMAL','TEXCOORD_0'}if hasUV else{'POSITION','NORMAL'})
  pbr=mat['pbrMetallicRoughness'];color,metal,rough=MATS[name]
  if lod=='far' and name in FAR:color=(*[srgb(x)for x in FAR[name]],1.)
  assert all(abs(x-y)<1e-5 for x,y in zip(pbr.get('baseColorFactor',[1,1,1,1]),color)) and abs(pbr.get('metallicFactor',1)-metal)<1e-5 and abs(pbr.get('roughnessFactor',1)-rough)<1e-5
  assert mat.get('alphaMode','OPAQUE')=='OPAQUE' and not any(mat.get('emissiveFactor',[0,0,0])) and not mat.get('extensions') and not mat.get('normalTexture') and not pbr.get('metallicRoughnessTexture')
  if hasUV:
   assert len(d['images'])==1;ref=pbr['baseColorTexture'];assert ref.get('texCoord',0)==0 and not ref.get('extensions')
   tx=d['textures'][ref['index']];i=d['images'][tx['source']];assert i.get('mimeType')=='image/png' and 'uri'not in i
   bv=d['bufferViews'][i['bufferView']];o=bv.get('byteOffset',0);png=data[o:o+bv['byteLength']]
   source=path.parent/(lod+'-source.png');assert sha(source)==PINS[lod]
   a=Image.open(io.BytesIO(png));c=Image.open(source);assert a.size==c.size and a.convert('RGB').tobytes()==c.convert('RGB').tobytes()
   if 'A'in a.getbands():assert a.getchannel('A').getextrema()==(255,255)
   tex[name]={'embeddedSHA256':hashlib.sha256(png).hexdigest(),'sourceSHA256':sha(source),'RGBExact':True,'size':a.size}
  else:assert not pbr.get('baseColorTexture')
  v=[(x*1000,-z*1000,y*1000)for x,y,z in acc(p['attributes']['POSITION'])];nn=[(x,-z,y)for x,y,z in acc(p['attributes']['NORMAL'])];ix=[a[0]for a in acc(p['indices'])];assert len(ix)%3==0 and len(v)==len(nn) and max(ix)<len(v)
  uu=acc(p['attributes']['TEXCOORD_0'])if hasUV else None
  if hasUV:assert len(uu)==len(v)
  tt=[]
  for k in range(0,len(ix),3):
   ids=ix[k:k+3];tr=tuple(v[i]for i in ids);a,b,c=tr
   assert all(math.isfinite(x)for p in tr for x in p)
   ky=ckey([pkey(p)for p in tr]);assert ky in expected[name],(name,ky)
   role,ex=expected[name].pop(ky)
   q=cross(sub(b,a),sub(c,a));ln=math.sqrt(dot(q,q));assert ln>1e-9
   for i,p in zip(ids,tr):
    ep=min(ex,key=lambda x:math.dist(x,p));delta=math.dist(ep,p);assert delta<=.001;coord=max(coord,delta)
    nd=dot(q,nn[i])/(ln*math.sqrt(dot(nn[i],nn[i])));assert nd>=.999 and abs(math.sqrt(dot(nn[i],nn[i]))-1)<1e-4;normal=min(normal,nd)
    if hasUV:
     u,w=uv(role,ex,ep);actual=uu[i];de=max(abs(actual[0]-u),abs(actual[1]-(1-w)));assert de<=1e-5,(role,actual,(u,1-w));uvmax=max(uvmax,de)
   tt.append(tr);byrole[role].append(tr)
  groups[name]=tt
 assert set(groups)==set(MATS) and all(not e for e in expected.values())
 assert (len(tex)==2 and tex['wood_top_original']==tex['wood_support_original'])if lod!='far' else not tex and not d.get('textures')and not d.get('images')
 # Raw independently close each component with welded positions, check positive double-precision volume.
 for role,tt in byrole.items():
  E=collections.Counter();W=collections.Counter();pts=[p for tr in tt for p in tr];ref=tuple(math.fsum(p[i]for p in pts)/len(pts)for i in range(3))
  vol=math.fsum(dot(sub(a,ref),cross(sub(b,ref),sub(c,ref)))for a,b,c in tt)/6;assert vol>0
  for a,b,c in tt:
   for p,q in ((a,b),(b,c),(c,a)):
    p,q=pkey(p),pkey(q);key=tuple(sorted((p,q)));E[key]+=1;W[key]+=1 if p<q else -1
  assert all(n==2 and W[k]==0 for k,n in E.items()),role
  sv=preflight(lod)['volumeByRoleMm3'][role];assert abs(vol-sv)/sv<1e-5,(role,vol,sv)
 vs=[p for ts in groups.values()for tr in ts for p in tr];bb=[list(map(min,zip(*vs))),list(map(max,zip(*vs)))];want=[[-1650,-300,0],[1650,300,900]]
 assert all(abs(a-b)<=.1 for p,q in zip(bb,want)for a,b in zip(p,q))
 R=rays(groups)
 return dict(lod=lod,sha256=sha(path),bytes=blobBytes,triangles=sum(map(len,groups.values())),components=len(byrole),draws=len(groups),bboxMm=bb,coordDeltaMaxMm=coord,normalDotMin=normal,uvDeltaMax=uvmax,texture=tex,rayCount=len(R),rays=R,sourceOnly=True,sku=None,price=None,registered=False,nativePlaced=False,supportVerified=False,operationVerified=False,installationVerified=False)
if __name__=='__main__':
 a=sys.argv[1:]
 if a==['--static']:
  print(json.dumps(dict(terminal='PASS_STATIC_YORU_CUSTOM_CONCEPT_ONLY',results=[static(l)for l in LODS]),indent=2));sys.exit(0)
 assert len(a)==1;out=Path(a[0]);target=out/'verified.json';assert not target.exists()
 R=[actual(out/(lod+'.glb'),lod)for lod in LODS]
 g=json.loads((out/'generation.json').read_text());assert len(g)==3
 for r,x in zip(R,g):
  assert x['lod']==r['lod'] and x['glbSHA256']==r['sha256'] and x['glbBytes']==r['bytes'] and x['triangles']==r['triangles'] and x['brand'] is x['sku'] is x['price'] is None and x['blendSHA256']==sha(out/(r['lod']+'.blend'))
 result=dict(terminal='PASS_RAW_YORU_CUSTOM_COUNTER_CONCEPT_ONLY_NOT_VISUAL_NOT_PLACED',results=R)
 target.write_text(json.dumps(result,indent=2)+'\n')
 print(result['terminal'],[(r['lod'],r['triangles'],r['rayCount'])for r in R],flush=True)
