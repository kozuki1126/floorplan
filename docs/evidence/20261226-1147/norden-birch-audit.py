"""Independent raw GLB audit NORDEN birch 804.238.83 one-leaf static.
No Blender import/renderer/bounds metadata reliance. Execute after generate permission.
python verify_norden_birch.py GENERATED_DIR
"""
from pathlib import Path
import argparse,struct,hashlib,json,math
import numpy as np
p=argparse.ArgumentParser();p.add_argument('dir',type=Path);a=p.parse_args()
ASSET='ikea-norden-80423883-birch-one-leaf-reference';OUT=a.dir/'independent-raw-audit.json';assert not OUT.exists()
r=json.loads((a.dir/'generator-receipt.json').read_text());assert r['assetId']==ASSET and r['status']=='GENERATOR_PASS_PENDING_INDEPENDENT_RAW'
caps={'near':12000,'mid':3000,'far':500};expectedM={'solid_birch_panel_proxy','solid_birch_underframe_drawer_proxy','birch_plywood_side_proxy','fiberboard_bottom_proxy','hardware_neutral_proxy'}
def sha(b):return hashlib.sha256(b).hexdigest()
def load(lod):
 path=a.dir/(ASSET+'-'+lod+'.glb');b=path.read_bytes()
 magic,v,total,n,jt=struct.unpack_from('<5I',b);assert(magic,v,total,jt)==(0x46546c67,2,len(b),0x4e4f534a)
 j=json.loads(b[20:20+n]);ln,bt=struct.unpack_from('<2I',b,20+n);assert bt==0x004e4942 and len(b)==28+n+ln;buf=b[28+n:]
 assert not j.get('images')and not j.get('textures') and len(j['buffers'])==1 and 'uri'not in j['buffers'][0]
 assert j['scene']==0 and len(j['scenes'])==1 and all(not any(k in node for k in ('translation','rotation','scale','matrix','skin','camera'))for node in j['nodes'])
 assert any(node.get('extras',{}).get('assetId')==ASSET and node.get('extras',{}).get('lod')==lod for node in j['nodes'])
 def read(i,typ,arity,component):
  q=j['accessors'][i];bv=j['bufferViews'][q['bufferView']];assert q['type']==typ and not q.get('sparse') and not q.get('normalized') and q['componentType']in component and bv['buffer']==0
  dt=np.dtype({5126:'<f4',5123:'<u2',5125:'<u4'}[q['componentType']]);start=bv.get('byteOffset',0)+q.get('byteOffset',0);size=dt.itemsize*arity*q['count'];assert start>=0 and start+size<=len(buf) and size+q.get('byteOffset',0)<=bv['byteLength'] and bv.get('byteStride',dt.itemsize*arity)==dt.itemsize*arity
  return np.frombuffer(buf,dtype=dt,count=q['count']*arity,offset=start).reshape(-1,arity)
 T=[];allv=[];names=[];draws=0;roles={};normalsOk=True
 for mesh in j['meshes']:
  for prim in mesh['primitives']:
   draws+=1;assert prim.get('mode',4)==4 and set(prim['attributes'])=={'POSITION','NORMAL'}
   role=j['materials'][prim['material']]['name'];assert role in expectedM and role not in roles
   m=j['materials'][prim['material']];assert m.get('alphaMode','OPAQUE')=='OPAQUE' and m.get('pbrMetallicRoughness',{}).get('baseColorTexture')is None
   v=read(prim['attributes']['POSITION'],'VEC3',3,[5126]).astype(float);nrm=read(prim['attributes']['NORMAL'],'VEC3',3,[5126]).astype(float);ix=read(prim['indices'],'SCALAR',1,[5123,5125]).ravel()
   assert len(v)==len(nrm) and np.isfinite(v).all() and np.isfinite(nrm).all() and len(ix)%3==0 and ix.max()<len(v)
   normalsOk &= bool(np.all(abs(np.linalg.norm(nrm,axis=1)-1)<.001))
   v=v[:,[0,2,1]]*np.array([1000,-1000,1000]);tri=v[ix.reshape(-1,3)]
   assert np.all(np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)>1e-6)
   allv.extend(v);T.extend(tri);names.extend([role]*len(tri));roles[role]=int(len(tri))
 arr=np.array(allv);T=np.array(T);names=np.array(names)
 return b,T,names,arr,draws,roles,normalsOk
# Raw first-hit intersection along axis, no expected vertices or sampler-derived marks.
def hits(T,N,o,d,role=None):
 o=np.asarray(o,float);d=np.asarray(d,float);assert abs(np.linalg.norm(d)-1)<1e-9
 ids=np.arange(len(T))if role is None else np.where(N==role)[0];t=T[ids];A=t[:,0];E1=t[:,1]-A;E2=t[:,2]-A;P=np.cross(d,E2);det=np.sum(E1*P,1);delta=o-A
 with np.errstate(divide='ignore',invalid='ignore'):
  u=np.sum(delta*P,1)/det;q=np.cross(delta,E1);v=q@d/det;s=np.sum(E2*q,1)/det
 ok=(abs(det)>1e-10)&(u>=-1e-7)&(v>=-1e-7)&(u+v<=1+1e-7)&(s>1e-7)
 return np.sort(s[ok])
def hit_at(T,N,o,d,dist,role,tol=.12):
 h=hits(T,N,o,d,role);return len(h)>0 and np.any(abs(h-dist)<=tol)
def any_range(T,N,o,d,lo,hi,role):
 h=hits(T,N,o,d,role);return np.any((h>=lo)&(h<=hi))
rows=[]
for lod in ('near','mid','far'):
 b,T,N,v,draws,roles,normals=load(lod);lo=v.min(0);hi=v.max(0)
 expected=next(x for x in r['rows']if x['lod']==lod);assert sha(b)==expected['sha256']
 checks={'exactNominalAndAnchor':np.max(abs(lo-[-445,-400,0]))<.1 and np.max(abs(hi-[445,400,740]))<.1,'triangles':len(T)<=caps[lod],'draws':draws<=5,'bytes':len(b)<=1048576,'normals':normals,'sourceScope':True}
 panels='solid_birch_panel_proxy';wood='solid_birch_underframe_drawer_proxy'
 # Raw representative panel surfaces and gap; positive and negative rays.
 checks['threePanelFaces']=bool(hit_at(T,N,[200,0,800],[0,0,-1],60,panels)and hit_at(T,N,[-310,0,800],[0,0,-1],60,panels)and hit_at(T,N,[-500,0,400],[1,0,0],55,panels))
 checks['openLeafSeamNegative']=not any_range(T,N,[-212,0,800],[0,0,-1],59,87,panels)
 # Six ground feet, deployed/stowed distinct; not support verification.
 feet=[(x,y)for x in (-376,-244)for y in (-350,350)]+[(320,350),(-405,183)]
 checks['sixStaticFeet']=all(hit_at(T,N,[x,y,-10],[0,0,1],10,wood)for x,y in feet)
 # True notch void in front 16mm of each of six independent drawer slabs.
 notch=[]
 for side in (-1,1):
  for z0 in (96,286,476):
   outer=[-310,side*400,z0+168];d=[0,-side,0]
   empty=not any_range(T,N,outer,d,52,70,wood)
   adjacent=hit_at(T,N,[-342,side*400,z0+168],d,53,wood)
   below=hit_at(T,N,[-310,side*400,z0+148],d,53,wood)
   notch.append({'side':side,'FLbaseMm':z0,'centerUOpeningVoid':bool(empty),'adjacentFrontHit':bool(adjacent),'belowOpeningFrontHit':bool(below)})
 checks['sixTrueNotches']=all(x['centerUOpeningVoid']and x['adjacentFrontHit']and x['belowOpeningFrontHit']for x in notch)
 # Birthing-specific underside stiffeners. Far retains all four but small
 # stops/hidden drawer boxes and fasteners not represented.
 checks['fourUndersideBattens']=all(hit_at(T,N,[100,y,680],[0,0,1],18,wood)and hit_at(T,N,[-400,y,400],[-1,0,0],3,wood)for y in (-230,230))
 if lod!='far':
  checks['twoStops']=bool(hit_at(T,N,[320,350,691],[0,0,1],23,wood)and hit_at(T,N,[-400,350,320],[-1,0,0],3,wood)) # first ray starts within stop; top exit
  checks['fiveSeparatedMaterialClasses']=set(roles)==expectedM
 else:
  checks['explicitFarNoHiddenDrawerMaterials']=set(roles)=={panels,wood}
 row={'lod':lod,'sha256':sha(b),'bytes':len(b),'rawTriangles':len(T),'rawDraws':draws,'roles':roles,'boundsMm':[lo.tolist(),hi.tolist()],'notchRays':notch,'checks':{k:bool(v)for k,v in checks.items()}}
 rows.append(row)
 result={'status':'PASS_RAW_STATIC_REFERENCE_ONLY'if len(rows)==3 and all(all(x['checks'].values())for x in rows) else 'HOLD_RAW_STATIC_REFERENCE','scope':'nominal envelope/raw geometry/6 true U notches/estimated parts only; no product engineering, hinge movement, stability, support, manufacturer/JIS certification, appearance or app registration','rows':rows}
 OUT.write_text(json.dumps(result,indent=2)+'\n')
 if not all(checks.values()):raise RuntimeError(str(checks))
print(json.dumps(result,indent=2))
