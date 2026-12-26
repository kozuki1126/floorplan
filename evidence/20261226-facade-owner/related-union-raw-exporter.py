"""Isolated t120 related front-shell candidate GLB from exact legacy public raw, not normal export.
Retained nodes/meshes/materials/accessors/binary prefix unchanged; only related99 leaf mesh nodes removed/replaced.
"""
import argparse,hashlib,json,struct,math,collections
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--legacy',type=Path,required=True);p.add_argument('--plan',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
H=lambda b:hashlib.sha256(b).hexdigest()
planRaw=a.plan.read_bytes();assert H(planRaw)=='83fef8822aeb604639ccb97ad3bf8511c19c65d9320fe22ed4bd1d96075a1d4e';m=json.loads(planRaw)
assert m['status']=='PASS_T120_ISOLATED_RELATED_FRONT_SHELL_UNION_PLAN_ONLY' and m['geometryAdmission'] is False
raw=a.legacy.read_bytes();assert H(raw)==m['legacyGlbSha']=='5a307cc36b3ac1c744d65dd03f8cb38f90a1065213fd1d695aac3bc6eefab38b'
n,k=struct.unpack_from('<II',raw,12);assert k==0x4e4f534a;j=json.loads(raw[20:20+n]);size,k=struct.unpack_from('<II',raw,20+n);assert k==0x004e4942 and 28+n+size==len(raw);bin=raw[28+n:]
assert H(bin)==m['legacyBinSha'] and not set(j)&{'animations','skins','cameras'}
old=json.loads(json.dumps(j));nodes=old['nodes'];world={};root=old['scenes'][old.get('scene',0)]['nodes'];assert root==[0]
I=(1.,0.,0.,0.,0.,1.,0.,0.,0.,0.,1.,0.,0.,0.,0.,1.)
def mul(a,b):return tuple(sum(a[k*4+r]*b[c*4+k]for k in range(4))for c in range(4)for r in range(4))
def matrix(n):
 if 'matrix'in n:
  assert not set(n)&{'translation','rotation','scale'} and len(n['matrix'])==16
  return tuple(n['matrix'])
 x,y,z,w=n.get('rotation',[0,0,0,1]);sx,sy,sz=n.get('scale',[1,1,1]);tx,ty,tz=n.get('translation',[0,0,0]);assert abs(x*x+y*y+z*z+w*w-1)<1e-5
 return ((1-2*y*y-2*z*z)*sx,(2*x*y+2*z*w)*sx,(2*x*z-2*y*w)*sx,0,(2*x*y-2*z*w)*sy,(1-2*x*x-2*z*z)*sy,(2*y*z+2*x*w)*sy,0,(2*x*z+2*y*w)*sz,(2*y*z-2*x*w)*sz,(1-2*x*x-2*y*y)*sz,0,tx,ty,tz,1)
def apply(m,p):return tuple(sum(m[k*4+i]*p[k]for k in range(3))+m[12+i]for i in range(3))
def tick(x):
 r=round(x*10000);assert abs(x*10000-r)<.03,(x,r);return r
def det(a,b,c):return a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])

def visit(i,p):
 assert i not in world;world[i]=mul(p,matrix(nodes[i]))
 for c in nodes[i].get('children',[]):visit(c,world[i])
visit(0,I);assert len(world)==len(nodes)
def get(i):
 x=old['accessors'][i];assert not x.get('sparse');v=old['bufferViews'][x['bufferView']];assert v.get('buffer',0)==0
 typ={5126:'f',5125:'I',5123:'H',5121:'B'}[x['componentType']];w={'SCALAR':1,'VEC2':2,'VEC3':3}[x['type']];sz=struct.calcsize('<'+typ)*w;stride=v.get('byteStride',sz);off=v.get('byteOffset',0)+x.get('byteOffset',0)
 assert stride>=sz and off+(x['count']-1)*stride+sz<=len(bin)
 return [struct.unpack_from('<'+typ*w,bin,off+k*stride)for k in range(x['count'])]
datum=m['levelDatumTicks']/10000
def source_coord(v):return tick(4-v[0]),tick(v[1]-datum),tick(v[2]-6)
oldrows={x['id']:x for x in m['oldShellRows']}
# Recover the old UV affine map on every actual original box plane, from BIN, not guessed dimensions.
maps={}
for rid,row in oldrows.items():
 i=row['nodeIndex'];node=nodes[i];prim=old['meshes'][node['mesh']]['primitives'][0];assert prim['material']==row['materialIndex'] and prim.get('mode',4)==4 and 'indices'in prim
 pts=[source_coord(apply(world[i],v))for v in get(prim['attributes']['POSITION'])];uv=get(prim['attributes']['TEXCOORD_0']);ind=[v[0]for v in get(prim['indices'])];assert len(pts)==len(uv) and len(ind)==36
 for axis in range(3):
  for sign in (-1,1):
   plane=row['box'][axis*2+(sign>0)];tris=[ind[k:k+3]for k in range(0,len(ind),3)if all(pts[v][axis]==plane for v in ind[k:k+3])]
   assert len(tris)==2;u,v=(axis+1)%3,(axis+2)%3
   p0,p1,p2=[pts[x]for x in tris[0]];t0,t1,t2=[uv[x]for x in tris[0]]
   x1,y1=p1[u]-p0[u],p1[v]-p0[v];x2,y2=p2[u]-p0[u],p2[v]-p0[v];det=x1*y2-y1*x2;assert det
   def eval_uv(p,p0=p0,t0=t0,t1=t1,t2=t2,x1=x1,y1=y1,x2=x2,y2=y2,det=det,u=u,v=v):
    x,y=p[u]-p0[u],p[v]-p0[v];a=(x*y2-y*x2)/det;b=(x1*y-y1*x)/det
    return tuple(t0[k]+a*(t1[k]-t0[k])+b*(t2[k]-t0[k])for k in range(2))
   assert all(max(abs(a-b)for a,b in zip(eval_uv(pts[k]),uv[k]))<1e-6 for tri in tris for k in tri)
   maps[(rid,axis,sign)]=(plane,eval_uv)
removed=set(m['replacementScope']['removedMeshNodeIndices']);assert len(removed)==99
assert all('mesh'in nodes[i] and not nodes[i].get('children')for i in removed)
keep=[i for i in range(len(nodes))if i not in removed];remap={i:k for k,i in enumerate(keep)}
newNodes=[]
for i in keep:
 node=json.loads(json.dumps(nodes[i]))
 if 'children'in node:node['children']=[remap[x]for x in node['children']if x not in removed]
 newNodes.append(node)
j['nodes']=newNodes
for scene in j['scenes']:scene['nodes']=[remap[i]for i in scene['nodes']]
levelIndices=[i for i in keep if nodes[i].get('extras',{}).get('levelId')==m['identity']['levelId'] and nodes[i].get('extras',{}).get('levelElevation')==datum]
assert len(levelIndices)==1;level=remap[levelIndices[0]]
assert world[levelIndices[0]]==(1.,0.,0.,0.,0.,1.,0.,0.,0.,0.,1.,0.,0.,datum,0.,1.)
rootNode=j['nodes'][remap[0]];rootNode['name']='IsolatedT120RelatedFrontShellReference_NOT_NORMAL_EXPORT'
rootNode['extras']={'scope':'isolated-t120-related-front-shell-union-v2','referenceOnly':True,'geometryAdmission':False,'normalFacadeUnchanged':True,'actualM12HoldUnchanged':True,'legacySourceGlbSha':H(raw),'planSha':H(planRaw),'units':'meters','combinedRolesMustRemainVisible':True,'originalOutsideRawExactGateStillHold':True}
groupIndex=len(j['nodes']);j['nodes'].append({'name':'RelatedFrontShellExposedUnion','extras':{'scope':'related-front-shell-only','combinedRolesMustRemainVisible':True},'children':[]});j['nodes'][level].setdefault('children',[]).append(groupIndex)
mat=m['sourceWallMaterial'];rgb=[int(mat['baseColor'][i:i+2],16)/255 for i in (1,3,5)];linear=lambda v:v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
authIndex=len(j['materials']);j['materials'].append({'name':'ReferenceAuthoredWallSourceColor','pbrMetallicRoughness':{'baseColorFactor':[linear(v)for v in rgb]+[1.0],'metallicFactor':mat['metalness'],'roughnessFactor':mat['roughness']},'extras':{'sourceMaterialId':mat['id'],'scope':'source-design-color-only-not-optical-pbr','materialCertification':False}})
buf=bytearray(bin)
def accessor(values,typ,component,fmt,target,withMin=False):
 w={'SCALAR':1,'VEC2':2,'VEC3':3}[typ];off=(len(buf)+3)&~3;buf.extend(b'\0'*(off-len(buf)))
 flat=[v for x in values for v in (x if isinstance(x,(tuple,list))else [x])];assert len(flat)==w*len(values) and all(math.isfinite(v)for v in flat)
 data=struct.pack('<'+fmt*len(flat),*flat);buf.extend(data);vi=len(j['bufferViews']);j['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(data),'target':target})
 acc={'bufferView':vi,'componentType':component,'count':len(values),'type':typ}
 if withMin:
  actual=[struct.unpack_from('<'+fmt*w,data,z*struct.calcsize('<'+fmt*w))for z in range(len(values))];acc.update(min=[min(v[k]for v in actual)for k in range(w)],max=[max(v[k]for v in actual)for k in range(w)])
 ai=len(j['accessors']);j['accessors'].append(acc);return ai
groups=collections.defaultdict(list)
for f in m['faces']:groups[(f['sourceRole'],f['sourceId'],f['materialIndex'])].append(f)
records=[]
for (role,rid,mi),faces in sorted(groups.items(),key=lambda x:(x[0][0],x[0][1])):
 verts=[];normals=[];uvs=[];indices=[];uvOld=uvNew=0
 for f in faces:
  axis,sign=f['axis'],f['sign'];quad=f['localTicks'];p0=len(verts);normal=[0.,0.,0.];normal[axis]=float(sign);normal[0]*=-1 # local S reverses scene X
  if role!='authored-body':
   plane,fn=maps[(rid,axis,sign)];uvOld+=all(v[axis]==plane for v in quad);uvNew+=not all(v[axis]==plane for v in quad)
  for v in quad:
   pos=(4-v[0]/10000,v[1]/10000,6+v[2]/10000);verts.append(pos);normals.append(tuple(normal))
   uvs.append(fn(v)if role!='authored-body'else(v[0]/10000,v[1]/10000))
  # S reversal changes handedness; reverse both triangles.
  indices.extend([p0,p0+2,p0+1,p0,p0+3,p0+2])
 material=authIndex if mi is None else mi
 ai=accessor(verts,'VEC3',5126,'f',34962,True);ni=accessor(normals,'VEC3',5126,'f',34962);ui=accessor(uvs,'VEC2',5126,'f',34962);ii=accessor(indices,'SCALAR',5125,'I',34963)
 mid=len(j['meshes']);j['meshes'].append({'name':'RelatedUnion:'+rid,'primitives':[{'attributes':{'POSITION':ai,'NORMAL':ni,'TEXCOORD_0':ui},'indices':ii,'material':material,'mode':4}]})
 idx=len(j['nodes']);j['nodes'].append({'name':'RelatedUnion:'+rid,'mesh':mid,'extras':{'scope':'isolated-related-front-shell-union-v2','sourceId':rid,'sourceRole':role,'sourceMaterialIndex':mi,'combinedRolesMustRemainVisible':True,'originalPlaneUvFaces':uvOld,'newSeamUvFaces':uvNew}});j['nodes'][groupIndex]['children'].append(idx)
 records.append({'nodeIndex':idx,'sourceId':rid,'sourceRole':role,'materialIndex':material,'faces':len(faces),'originalPlaneUvFaces':uvOld,'newSeamUvFaces':uvNew})
j['buffers'][0]['byteLength']=len(buf)
for name in ('meshes','accessors','bufferViews','materials','textures','images','samplers'):
 assert j[name][:len(old[name])]==old[name]
assert bytes(buf[:len(bin)])==bin
jsonbytes=json.dumps(j,ensure_ascii=False,separators=(',',':')).encode();jsonbytes+=b' '*((-len(jsonbytes))%4);buf.extend(b'\0'*((-len(buf))%4))
out=struct.pack('<III',0x46546c67,2,12+8+len(jsonbytes)+8+len(buf))+struct.pack('<II',len(jsonbytes),0x4e4f534a)+jsonbytes+struct.pack('<II',len(buf),0x004e4942)+buf
a.out.mkdir(exist_ok=False,parents=True)
(a.out/'isolated-t120-related-front-shell-reference.glb').write_bytes(out)
(a.out/'export-receipt.json').write_text(json.dumps({'status':'ISOLATED_T120_REFERENCE_GLB_RAW_AUDIT_PENDING','geometryAdmission':False,'normalFacadeUnchanged':True,'actualM12HoldUnchanged':True,'originalOutsideRawExactGateStillHold':True,'sourceSha':H(raw),'planSha':H(planRaw),'outputSha':H(out),'outputBytes':len(out),'legacyBinPrefixSha':H(bin),'preservedMeshOldToNew':{str(i):remap[i]for i in m['replacementScope']['preservedMeshNodeIndices']},'removedMeshNodeIndices':sorted(removed),'newGroupIndex':groupIndex,'newMeshes':records,'newAuthoredMaterialIndex':authIndex,'oldAllMeshMaterialAccessorTablesPrefixExact':True},indent=2))
print('ISOLATED_T120_REFERENCE_GLB_RAW_AUDIT_PENDING',len(out),H(out),len(records),sum(x['faces']for x in records))
