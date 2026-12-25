# Independent read-only KZ BL004 exact Far raw GLB CPU audit; no rendering.
import pathlib,struct,json,hashlib,math,sys
p=pathlib.Path(sys.argv[1]);b=p.read_bytes();sha=hashlib.sha256(b).hexdigest();checks={}
def ck(k,v):checks[k]=bool(v)
ck('raw registered bytes exact',sha=='f48ddae2314eb708f4b21d6e6efef4bae4f31b1bb3c8fa9894f8363ff3b70bba' and len(b)==22296)
if not checks['raw registered bytes exact']:print(json.dumps({'pass':False,'checks':checks}));sys.exit(1)
magic,version,length=struct.unpack_from('<4sII',b);n,kind=struct.unpack_from('<I4s',b,12);j=json.loads(b[20:20+n]);off=20+n;bl,bt=struct.unpack_from('<I4s',b,off);data=b[off+8:off+8+bl]
ck('complete GLB2 JSON/BIN',magic==b'glTF' and version==2 and length==len(b) and kind==b'JSON' and bt==b'BIN\0' and off+8+bl==len(b))
ck('inline one buffer no texture/image/animation/skin/controller',len(j['buffers'])==1 and j['buffers'][0].get('uri') is None and j['buffers'][0]['byteLength']<=len(data) and not any(j.get(k)for k in ('images','textures','animations','skins','cameras','extensionsUsed','extensionsRequired')))
roles={'Dark slit marks and static adjusters':(168,320,[.045,.048,.050],.68,.04),'Opaque solid resin board':(12,24,[.84,.85,.82],.66,.01),'Powder coated steel frame and stages':(100,192,[.78,.79,.77],.54,.08),'Stage edge and panel retainer':(60,120,[.69,.70,.67],.60,.08)}
ck('root and nodes rigid identity',len(j['nodes'])==5 and len(j['scenes'])==1 and j['scenes'][0]['nodes']==[4] and sorted(j['nodes'][4]['children'])==[0,1,2,3] and all(not any(k in x for k in ('matrix','translation','rotation','scale','skin','camera','weights'))for x in j['nodes']))
def read(i,typ,comp,fmt):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert a['type']==typ and a['componentType']==comp and v['buffer']==0 and not a.get('normalized') and a.get('sparse') is None
 n=struct.calcsize(fmt);stride=v.get('byteStride',n);s=v.get('byteOffset',0)+a.get('byteOffset',0);assert stride>=n and s+(a['count']-1)*stride+n<=v.get('byteOffset',0)+v['byteLength']<=len(data)
 return [struct.unpack_from(fmt,data,s+k*stride)for k in range(a['count'])]
def sub(a,b):return tuple(v-w for v,w in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
near=lambda a,b,tol=.00005:abs(a-b)<=tol
vertices=[];tri=[];out={};normalcos=[]
for m in j['meshes']:
 name=m['name'];assert name in roles and name not in out and len(m['primitives'])==1
 q=m['primitives'][0];mat=j['materials'][q['material']];r=mat['pbrMetallicRoughness'];ntri,nvert,rgb,rough,metal=roles[name]
 v=read(q['attributes']['POSITION'],'VEC3',5126,'<fff');norm=read(q['attributes']['NORMAL'],'VEC3',5126,'<fff');idx=[x[0]for x in read(q['indices'],'SCALAR',5123,'<H')]
 ck(name+' exact role topology',q.get('mode',4)==4 and set(q['attributes'])=={'POSITION','NORMAL'} and not q.get('targets') and len(v)==len(norm)==nvert and len(idx)==3*ntri and all(0<=x<len(v)for x in idx))
 ck(name+' original PBR material',mat['name']==name and mat['doubleSided'] and mat.get('alphaMode','OPAQUE')=='OPAQUE' and r['baseColorFactor'][3]==1 and all(near(x,y,1e-6)for x,y in zip(r['baseColorFactor'][:3],rgb)) and near(r['roughnessFactor'],rough,1e-6) and near(r['metallicFactor'],metal,1e-6) and not any('Texture'in k for k in list(mat)+list(r)))
 ck(name+' finite unit normals',all(math.isfinite(x)for p in v+norm for x in p)and all(near(math.hypot(*p),1,1e-5)for p in norm))
 minimum=1
 for k in range(0,len(idx),3):
  i0,i1,i2=idx[k:k+3];a,c,d=v[i0],v[i1],v[i2];n=cross(sub(c,a),sub(d,a));length=math.hypot(*n)
  assert length>1e-12
  for vi in (i0,i1,i2):minimum=min(minimum,dot(n,norm[vi])/length)
  tri.append((name,a,c,d))
 normalcos.append(minimum);ck(name+' winding/normal cosine',minimum>.9999);vertices+=v
 out[name]={'triangles':ntri,'vertices':nvert,'normalMinCosine':minimum,'pbr':r}
ck('four roles total340tri',set(out)==set(roles)and len(tri)==340)
lo=[min(p[k]for p in vertices)for k in range(3)];hi=[max(p[k]for p in vertices)for k in range(3)]
ck('original support-centered W926 D478 H1200 FL0',all(near(x,y)for x,y in zip(lo,[-.463,0,-.239]))and all(near(x,y)for x,y in zip(hi,[.463,1.2,.239])))
def ray(origin,direction,filter_name=None):
 best=None
 for name,a,b,c in tri:
  if filter_name is not None and name!=filter_name:continue
  e1,e2=sub(b,a),sub(c,a);q=cross(direction,e2);det=dot(e1,q)
  if abs(det)<1e-12:continue
  iv=1/det;s=sub(origin,a);u=dot(s,q)*iv
  if u< -1e-8 or u>1+1e-8:continue
  v=dot(direction,cross(s,e1))*iv
  if v< -1e-8 or u+v>1+1e-8:continue
  t=dot(e2,cross(s,e1))*iv
  if t>0 and (best is None or t<best[0]):best=(t,name,[origin[k]+t*direction[k]for k in range(3)])
 return best
front=[ray((x,y,.5),(0,0,-1)) for x in (-.27,.037,.27) for y in (.3,.673,1.06)]
rear=[ray((x,y,-.5),(0,0,1)) for x in (-.27,.037,.27) for y in (.3,.673,1.06)]
stage=[ray((x,1.5,z),(0,-1,0))for x in(-.3,.037,.3)for z in(-.12,.037,.18)]
ck('opaque board real front/rear 8mm reference',all(r and r[1]=='Opaque solid resin board' and near(r[2][2],-.195)for r in front)and all(r and r[1]=='Opaque solid resin board' and near(r[2][2],-.203)for r in rear))
ck('real stage FL110 and no upper shelf in nine source rays',all(r and near(r[2][1],.11)for r in stage))
stage_vertices=[p for name,a,b,c in tri for p in(a,b,c)if name in ('Powder coated steel frame and stages','Stage edge and panel retainer')and near(p[1],.11,1e-6)]
# Explicit source stage geometry: front edge +239, back edge -161,
# isolated 400mm nominal depth at FL110 in stage material vertices.
ck('stage actual source depth endpoints',any(near(p[2],-.161)for p in stage_vertices)and any(near(p[2],.239)for p in stage_vertices))
result={'scope':'original BL004 Far triangle geometry/roles; named static stage and solid board, no physical fixing/load/operation/material optical approval','sha256':sha,'bytes':len(b),'roles':out,'boundsM':[lo,hi],'frontBoardRays':front,'rearBoardRays':rear,'stageRays':stage,'checks':checks,'pass':all(checks.values())}
print(json.dumps(result,ensure_ascii=False,indent=2));sys.exit(0 if result['pass']else 1)
