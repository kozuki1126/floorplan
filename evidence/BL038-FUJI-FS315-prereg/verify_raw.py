#!/usr/bin/env python3
"""Independent raw GLB parser/FS315 static dimension and visual shape verifier. No generator or Blender import."""
import collections,hashlib,json,math,struct,sys
from pathlib import Path
P=Path(sys.argv[1]);ID='fujiimpulse-fs315-off-rest-reference'
EXPECTED={
'near':{'base_shell':160,'rubber_feet':576,'rear_body':172,'work_table':80,'pressure_carrier':400,'upper_pad':80,'lower_sheet_proxy':80,'control_face':80,'timer_knob':192,'status_lens_off':96},
'mid':{'base_shell':96,'rubber_feet':288,'rear_body':140,'work_table':48,'pressure_carrier':240,'upper_pad':48,'lower_sheet_proxy':48,'control_face':48,'timer_knob':96,'status_lens_off':48},
'far':{'base_shell':64,'rubber_feet':192,'rear_body':124,'work_table':32,'pressure_carrier':160,'upper_pad':32,'lower_sheet_proxy':32,'control_face':32,'timer_knob':64,'status_lens_off':32}}
def H(b):return hashlib.sha256(b).hexdigest()
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def norm(a):return math.sqrt(dot(a,a))
def bounds(tt):return [min(v[k]for t in tt for v in t)for k in range(3)]+[max(v[k]for t in tt for v in t)for k in range(3)]
def eq(a,b,tol=.025):return len(a)==len(b)and all(abs(x-y)<=tol for x,y in zip(a,b))
def center(b,k):return (b[k]+b[k+3])/2
def components(tt):
 keys=[tuple(tuple(round(v*1000)for v in p)for p in t)for t in tt];E=collections.defaultdict(list);adj=collections.defaultdict(set)
 assert len(set(tuple(sorted(k))for k in keys))==len(keys)
 for j,k in enumerate(keys):
  assert len(set(k))==3
  for a,b in zip(k,k[1:]+k[:1]):E[tuple(sorted((a,b)))].append((j,a,b))
 for edge,L in E.items():
  assert len(L)==2 and L[0][1:]==L[1][1:][::-1],('nonmanifold/winding',edge,L)
  a,b=L[0][0],L[1][0];adj[a].add(b);adj[b].add(a)
 left=set(range(len(tt)));out=[]
 while left:
  q=[left.pop()];seen=[q[0]]
  while q:
   a=q.pop()
   for b in adj[a]&left:left.remove(b);q.append(b);seen.append(b)
  ts=[tt[i]for i in seen];bb=bounds(ts);o=tuple(bb[k]for k in range(3))
  vol=sum(dot(sub(t[0],o),cross(sub(t[1],o),sub(t[2],o)))/6 for t in ts)
  assert vol>1e-6;out.append({'triangleCount':len(ts),'boundsMm':bb,'signedVolumeMm3':vol})
 return out
def first(tt,o,d):
 hits=[]
 for a,b,c in tt:
  e1=sub(b,a);e2=sub(c,a);h=cross(d,e2);det=dot(e1,h)
  if abs(det)<1e-8:continue
  v=sub(o,a);u=dot(v,h)/det
  if u<-1e-7 or u>1+1e-7:continue
  q=cross(v,e1);w=dot(d,q)/det
  if w<-1e-7 or u+w>1+1e-7:continue
  t=dot(e2,q)/det
  if t>=0:hits.append(t)
 return min(hits)if hits else None
def parse(lod):
 f=P/f'{ID}-{lod}.glb';raw=f.read_bytes();assert raw[:4]==b'glTF'and struct.unpack_from('<II',raw,4)==(2,len(raw))and len(raw)<=1048576
 n,t=struct.unpack_from('<II',raw,12);assert t==0x4e4f534a;j=json.loads(raw[20:20+n]);n2,t=struct.unpack_from('<II',raw,20+n);assert t==0x004e4942 and 28+n+n2==len(raw);buf=raw[28+n:]
 assert not j.get('images')and not j.get('textures')and not j.get('animations')and all('uri'not in b for b in j['buffers'])
 assert len(j['nodes'])==11 and len(j['meshes'])==10
 for nd in j['nodes']:assert not any(k in nd for k in ('matrix','translation','scale','rotation')),nd
 roots=j['scenes'][j.get('scene',0)]['nodes'];assert len(roots)==1
 e=j['nodes'][roots[0]]['extras'];ex={'assetId':ID,'sku':'FS-315','lod':lod,'sourceEdition':'2026.08 Ver7.09.1J','nominalTableAttachedMm':[365,376,198],'workTablePlanReferenceMm':[317,180],'sourceBaseDepthMm':240,'sourceSealLengthMm':300,'sourceSealWidthsMm':[5,2],'sourceTableRestReference':True,'offNoBagNoCord':True,'tableAngleAndHousingDimensionsEstimated':True,'noSupportOrOperationAdmission':True};assert all(e[k]==v for k,v in ex.items())
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert not a.get('sparse')and v['buffer']==0
  fmt={5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']];k={'SCALAR':1,'VEC3':3}[a['type']];n=struct.calcsize('<'+fmt*k)
  off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',n);assert off+(a['count']-1)*stride+n<=v.get('byteOffset',0)+v['byteLength']<=len(buf)
  return [struct.unpack_from('<'+fmt*k,buf,off+stride*i)for i in range(a['count'])]
 per={};mn=1
 for mesh in j['meshes']:
  assert len(mesh['primitives'])==1;q=mesh['primitives'][0];assert q.get('mode',4)==4
  mat=j['materials'][q['material']];name=mat['name'];assert name in EXPECTED[lod]and name not in per
  assert mat.get('alphaMode','OPAQUE')=='OPAQUE'and mat['pbrMetallicRoughness']['baseColorFactor'][-1]==1
  pp=[(1000*x,-1000*z,1000*y)for x,y,z in acc(q['attributes']['POSITION'])];nn=[(x,-z,y)for x,y,z in acc(q['attributes']['NORMAL'])];assert len(pp)==len(nn)and all(math.isfinite(x)for v in pp+nn for x in v)
  ids=[x[0]for x in acc(q['indices'])];assert len(ids)%3==0 and all(0<=i<len(pp)for i in ids);tris=[]
  for i in range(0,len(ids),3):
   a,b,c=ids[i:i+3];ff=(pp[a],pp[b],pp[c]);v=cross(sub(ff[1],ff[0]),sub(ff[2],ff[0]));L=norm(v);assert L>1e-5
   for k in (a,b,c):x=dot(v,nn[k])/(L*norm(nn[k]));mn=min(mn,x);assert x>.999,(lod,name,x)
   tris.append(ff)
  per[name]=tris
 assert {k:len(v)for k,v in per.items()}==EXPECTED[lod]
 return raw,per,mn
def verify(lod):
 raw,per,mn=parse(lod);bb={k:bounds(v)for k,v in per.items()};cc={k:components(v)for k,v in per.items()}
 counts={k:1 for k in per};counts.update({'rubber_feet':4,'rear_body':4,'pressure_carrier':5})
 assert {k:len(v)for k,v in cc.items()}==counts
 alltt=[t for v in per.values()for t in v];ext=bounds(alltt);assert eq(ext,[-182.5,0,0,182.5,376,198])
 assert eq([bb['base_shell'][1],bb['base_shell'][4],bb['base_shell'][4]-bb['base_shell'][1]],[136,376,240])
 assert eq(bb['work_table'],[-158.5,0,91,158.5,180,118.4])
 assert eq([bb['work_table'][3]-bb['work_table'][0],bb['work_table'][4]-bb['work_table'][1]],[317,180])
 assert eq([bb['lower_sheet_proxy'][0],bb['lower_sheet_proxy'][3],bb['lower_sheet_proxy'][5],bb['upper_pad'][2]],[-150,150,125,139])
 # All FL contacts are the four illustrative feet, never a native host.
 rays=[]
 def ray(role,o,d,expected,tol=.025):
  tt=alltt if role=='all' else per[role];t=first(tt,o,d);rays.append({'role':role,'originMm':o,'direction':d,'firstMm':t,'expectedMm':expected})
  if expected is None:assert t is None,(role,o,t)
  else:assert t is not None and abs(t-expected)<=tol,(role,o,t,expected)
 for xx in (-147,147):
  for yy in (159,352):ray('all',(xx,yy,-5),(0,0,1),5)
 ray('rubber_feet',(0,256,-5),(0,0,1),None)
 for xx in (-100,0,100):
  ray('work_table',(xx,90,0),(0,0,1),98.2)
  ray('work_table',(xx,90,200),(0,0,-1),88.8)
  ray('lower_sheet_proxy',(xx,180,100),(0,0,1),19)
  ray('upper_pad',(xx,175,130),(0,0,1),9)
  # Forward approach into illustrated separation between upper and lower visible parts;
  # no obstruction in y0..200 at three sample stations; not a seal or hand-clearance gate.
  t=first(alltt,(xx,-10,132),(0,1,0));assert t is None or t>210,(xx,t)
  rays.append({'role':'all','originMm':[xx,-10,132],'direction':[0,1,0],'firstMm':t,'expected':'none before y200'})
 ray('work_table',(160,90,0),(0,0,1),None)
 ray('lower_sheet_proxy',(151,180,100),(0,0,1),None)
 ray('upper_pad',(162,175,130),(0,0,1),None)
 return {'lod':lod,'sha256':H(raw),'bytes':len(raw),'triangles':sum(map(len,per.values())),'draws':len(per),'boundsMm':ext,'normalMinCosine':mn,'roles':bb,'components':cc,'rays':rays,'scope':'Raw source extents and isolated visual component proofs only. Adjacent body components may overlap internally; no physical joint, mechanism or clearance certification.'}
m=json.loads((P/'manifest.json').read_text());assert m['terminal']=='FUJI_FS315_GENERATION_ONLY'
rows=[verify(l)for l in ('near','mid','far')]
for a,b in zip(rows,m['rows']):
 assert a['lod']==b['lod']and a['sha256']==b['glb']['sha256']and a['bytes']==b['glb']['bytes']and a['triangles']==b['triangles']and a['draws']==b['draws']
print(json.dumps({'terminal':'FUJI_FS315_RAW_OFF_REST_REFERENCE_PASS_ONLY','assetId':ID,'scope':'Source dimensions and explicit visual model rest approximation; no native fixture/support, fit, output/heat, seal operation or electrical/physical certification.','lods':rows},indent=2))
